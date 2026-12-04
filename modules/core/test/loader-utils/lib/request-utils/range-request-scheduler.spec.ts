// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import {
  RangeRequestScheduler,
  RequestScheduler,
  createRangeStats,
  getRangeStats
} from '@loaders.gl/core/loader-utils';
import {expect, test, vi} from 'vitest';
import {advanceTimersAndFlush, createDeferred, withFakeTimers} from '@loaders.gl/test-utils/vitest';
const BYTES = new Uint8Array(256).map((_, index) => index);
test('RangeRequestScheduler#merges ranges within coalesceMaxGapBytes', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, coalesceMaxGapBytes: 8});
    const fetches: {
      offset: number;
      length: number;
    }[] = [];
    const fetchRange = async (offset: number, length: number) => {
      fetches.push({offset, length});
      return BYTES.buffer.slice(offset, offset + length);
    };
    const firstTilePromise = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange
    });
    const secondTilePromise = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 16,
      length: 4,
      fetchRange
    });

    await advanceTimersAndFlush();

    const [firstTile, secondTile] = await Promise.all([firstTilePromise, secondTilePromise]);
    expect(fetches, 'requests one merged range').toEqual([{offset: 10, length: 10}]);
    expect(Array.from(new Uint8Array(firstTile)), 'returns first range').toEqual([10, 11, 12, 13]);
    expect(Array.from(new Uint8Array(secondTile)), 'returns second range').toEqual([
      16, 17, 18, 19
    ]);
  });
});
test('RangeRequestScheduler#stats and events describe coalesced ranges', async () => {
  await withFakeTimers(async () => {
    const stats = createRangeStats('range-request-scheduler-test');
    const events: {
      type: string;
      logicalRequestCount?: number;
      transportRequestCount?: number;
    }[] = [];
    const scheduler = new RangeRequestScheduler({
      coalesceDelayMs: 0,
      coalesceMaxGapBytes: 8,
      stats,
      onEvent: event => events.push(event)
    });
    const fetchRange = async (offset: number, length: number) => ({
      arrayBuffer: BYTES.buffer.slice(offset, offset + length),
      status: 206,
      transportBytes: length
    });
    const firstRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange
    });
    const secondRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 16,
      length: 4,
      fetchRange
    });

    await advanceTimersAndFlush();
    await Promise.all([firstRequest, secondRequest]);

    expect(stats.get('Logical Range Requests').count, 'counts logical requests').toBe(2);
    expect(stats.get('Range Request Batches').count, 'counts batches').toBe(1);
    expect(stats.get('Transport Ranges Created').count, 'counts merged transport ranges').toBe(1);
    expect(stats.get('Coalesced Logical Ranges').count, 'counts coalesced logical ranges').toBe(1);
    expect(
      stats.get('Range Transport Requests Completed').count,
      'counts completed transport requests'
    ).toBe(1);
    expect(stats.get('Range Overfetch Bytes').count, 'counts over-fetched gap bytes').toBe(2);
    const rangeStats = getRangeStats(stats);
    expect(rangeStats, 'reads typed RangeStats from probe.gl Stats').toEqual({
      logicalRanges: 2,
      rangeBatches: 1,
      transportRanges: 1,
      completedTransportRanges: 1,
      coalescedRanges: 1,
      requestedBytes: 8,
      transportBytes: 10,
      responseBytes: 10,
      networkTimeMs: rangeStats.networkTimeMs,
      overfetchBytes: 2,
      failedTransportRanges: 0,
      abortedLogicalRanges: 0,
      fullResponseFallbacks: 0
    });
    expect(rangeStats.networkTimeMs, 'records aggregate transport time').toBeGreaterThanOrEqual(0);
    expect(
      events.some(event => event.type === 'batch' && event.logicalRequestCount === 2),
      'emits batch event'
    ).toBeTruthy();
    expect(
      events.some(event => event.type === 'batch' && event.transportRequestCount === 1),
      'emits merged transport request count'
    ).toBeTruthy();
    expect(
      events.some(event => event.type === 'response'),
      'emits response event'
    ).toBeTruthy();
  });
});
test.each([
  {coalesceMaxGapBytes: 2, coalesceMaxBytes: 10, expected: [{offset: 10, length: 10}]},
  {
    coalesceMaxGapBytes: 1,
    coalesceMaxBytes: 10,
    expected: [
      {offset: 10, length: 4},
      {offset: 16, length: 4}
    ]
  },
  {
    coalesceMaxGapBytes: 2,
    coalesceMaxBytes: 9,
    expected: [
      {offset: 10, length: 4},
      {offset: 16, length: 4}
    ]
  }
])(
  'RangeRequestScheduler limits coalescing to a $coalesceMaxGapBytes-byte gap and $coalesceMaxBytes-byte span',
  async ({coalesceMaxGapBytes, coalesceMaxBytes, expected}) => {
    await withFakeTimers(async () => {
      const scheduler = new RangeRequestScheduler({
        coalesceDelayMs: 0,
        coalesceMaxGapBytes,
        coalesceMaxBytes
      });
      const fetches: {
        offset: number;
        length: number;
      }[] = [];
      const fetchRange = async (offset: number, length: number) => {
        fetches.push({offset, length});
        return BYTES.buffer.slice(offset, offset + length);
      };

      const firstRequest = scheduler.scheduleRequest({
        sourceId: 'source',
        offset: 10,
        length: 4,
        fetchRange
      });
      const secondRequest = scheduler.scheduleRequest({
        sourceId: 'source',
        offset: 16,
        length: 4,
        fetchRange
      });

      await advanceTimersAndFlush();
      await Promise.all([firstRequest, secondRequest]);

      expect(fetches).toEqual(expected);
    });
  }
);
test('RangeRequestScheduler#fetch sends merged HTTP range and preserves headers', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, coalesceMaxGapBytes: 8});
    const isolationKey = {};
    const fetches: {
      url: string;
      authorization: string | null;
      range: string | null;
    }[] = [];
    const fetchRange = async (url: string, options?: RequestInit) => {
      const headers = new Headers(options?.headers);
      fetches.push({
        url,
        authorization: headers.get('Authorization'),
        range: headers.get('Range')
      });
      return new Response(BYTES.buffer.slice(10, 20), {
        status: 206,
        headers: {'Content-Range': 'bytes 10-19/256'}
      });
    };
    const firstTilePromise = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 10,
      length: 4,
      isolationKey,
      fetch: fetchRange,
      fetchOptions: {headers: {Authorization: 'Bearer token'}}
    });
    const secondTilePromise = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 16,
      length: 4,
      isolationKey,
      fetch: fetchRange,
      fetchOptions: {headers: {Authorization: 'Bearer token'}}
    });

    await advanceTimersAndFlush();

    const [firstTile, secondTile] = await Promise.all([firstTilePromise, secondTilePromise]);
    expect(fetches, 'requests one merged HTTP range and preserves caller headers').toEqual([
      {
        url: 'https://example.com/archive.pmtiles',
        authorization: 'Bearer token',
        range: 'bytes=10-19'
      }
    ]);
    expect(Array.from(new Uint8Array(firstTile)), 'returns first range').toEqual([10, 11, 12, 13]);
    expect(Array.from(new Uint8Array(secondTile)), 'returns second range').toEqual([
      16, 17, 18, 19
    ]);
  });
});
test('RangeRequestScheduler#fetch isolates request contexts by default', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, coalesceMaxGapBytes: 8});
    const authorizations: (string | null)[] = [];
    const fetch = async (_url: string, options?: RequestInit) => {
      authorizations.push(new Headers(options?.headers).get('Authorization'));
      const range = new Headers(options?.headers).get('Range');
      const match = range?.match(/^bytes=(\d+)-(\d+)$/);
      if (!match) {
        throw new Error('Missing test range');
      }
      const offset = Number(match[1]);
      const endOffset = Number(match[2]);
      return new Response(BYTES.buffer.slice(offset, endOffset + 1), {status: 206});
    };
    const firstRequest = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 10,
      length: 4,
      fetch,
      fetchOptions: {headers: {Authorization: 'Bearer first'}}
    });
    const secondRequest = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 16,
      length: 4,
      fetch,
      fetchOptions: {headers: {Authorization: 'Bearer second'}}
    });

    await advanceTimersAndFlush();
    await Promise.all([firstRequest, secondRequest]);

    expect(authorizations.sort(), 'does not share transport contexts without opt-in').toEqual([
      'Bearer first',
      'Bearer second'
    ]);
    expect(getRangeStats(scheduler.stats).transportRanges, 'creates two transport requests').toBe(
      2
    );
  });
});
test('RangeRequestScheduler#fetch preserves the offset-zero 416 clamp fallback', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    let fetchCount = 0;
    const request = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 0,
      length: 64,
      fetch: async () => {
        fetchCount++;
        if (fetchCount === 1) {
          return new Response(null, {
            status: 416,
            headers: {'Content-Range': 'bytes */32'}
          });
        }
        return new Response(BYTES.buffer.slice(0, 32), {status: 206});
      }
    });

    await advanceTimersAndFlush();
    const result = await request;

    expect(result.byteLength, 'returns the server-reported shorter object').toBe(32);
    expect(fetchCount, 'retries using the object length').toBe(2);
    expect(getRangeStats(scheduler.stats).fullResponseFallbacks, 'records the fallback').toBe(1);
  });
});
test('RangeRequestScheduler#fetch accepts an HTTP range clamped at end of file', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 250,
      length: 16,
      fetch: async () =>
        new Response(BYTES.buffer.slice(250), {
          status: 206,
          headers: {'Content-Range': 'bytes 250-255/256'}
        })
    });

    await advanceTimersAndFlush();
    const result = await request;
    expect(result.byteLength, 'returns the bytes available before EOF').toBe(6);
  });
});
test('RangeRequestScheduler#fetch validates Content-Range against the request and body', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 10,
      length: 4,
      fetch: async () =>
        new Response(BYTES.buffer.slice(10, 14), {
          status: 206,
          headers: {'Content-Range': 'bytes 11-14/256'}
        })
    });
    const rejection = expect(request, 'rejects a mismatched Content-Range').rejects.toThrow(
      /does not match requested range/
    );

    await advanceTimersAndFlush();
    await rejection;
  });
});
test('RangeRequestScheduler#fetch rejects ignored range responses', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.fetch({
      url: 'https://example.com/archive.pmtiles',
      offset: 0,
      length: 4,
      fetch: async () => new Response(BYTES.buffer, {status: 200})
    });
    const rejection = expect(request, 'rejects 200 full responses').rejects.toThrow(
      /server returned 200 instead of 206/
    );

    await advanceTimersAndFlush();
    await rejection;
    expect(
      getRangeStats(scheduler.stats).failedTransportRanges,
      'counts the failed transport range'
    ).toBe(1);
  });
});
test('RangeRequestScheduler#keeps distant ranges separate', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, coalesceMaxGapBytes: 8});
    const fetches: {
      offset: number;
      length: number;
    }[] = [];
    const fetchRange = async (offset: number, length: number) => {
      fetches.push({offset, length});
      return BYTES.buffer.slice(offset, offset + length);
    };
    const firstRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange
    });
    const secondRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 100,
      length: 4,
      fetchRange
    });

    await advanceTimersAndFlush();
    await Promise.all([firstRequest, secondRequest]);

    expect(fetches, 'requests separate ranges').toEqual([
      {offset: 10, length: 4},
      {offset: 100, length: 4}
    ]);
  });
});
test('RangeRequestScheduler coalesces queued reads without waiting by default', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler();
    const fetchRange = vi.fn(async (offset: number, length: number) =>
      BYTES.buffer.slice(offset, offset + length)
    );
    const firstRead = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 1,
      fetchRange
    });
    const secondRead = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 2,
      length: 1,
      fetchRange
    });

    expect(fetchRange).not.toHaveBeenCalled();
    await advanceTimersAndFlush();
    expect(fetchRange).toHaveBeenCalledExactlyOnceWith(0, 3, expect.any(AbortSignal));
    await Promise.all([firstRead, secondRead]);
  });
});
test('RangeRequestScheduler#coalesceDelayMs delays fetch', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 20});
    let fetchCount = 0;
    const fetchRange = async (offset: number, length: number) => {
      fetchCount++;
      return BYTES.buffer.slice(offset, offset + length);
    };
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 1,
      fetchRange
    });

    await advanceTimersAndFlush();
    expect(fetchCount, 'does not fetch immediately').toBe(0);

    await advanceTimersAndFlush(20);
    await request;

    expect(fetchCount, 'fetches after delay').toBe(1);
  });
});
test('RangeRequestScheduler#abort before flush rejects one child request', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 20});
    const abortController = new AbortController();
    const fetchRange = async (offset: number, length: number) =>
      BYTES.buffer.slice(offset, offset + length);
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 1,
      signal: abortController.signal,
      fetchRange
    });

    abortController.abort();
    const rejection = expect(request, 'rejects aborted request').rejects.toThrow(/aborted/i);

    await advanceTimersAndFlush(20);
    await rejection;
  });
});
test('RangeRequestScheduler#zero-length ranges do not call the transport', async () => {
  const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
  let fetchCount = 0;
  const result = await scheduler.scheduleRequest({
    sourceId: 'source',
    offset: 10,
    length: 0,
    fetchRange: async () => {
      fetchCount++;
      return new ArrayBuffer(0);
    }
  });

  expect(result.byteLength, 'returns an empty buffer').toBe(0);
  expect(fetchCount, 'does not call the transport').toBe(0);
  expect(getRangeStats(scheduler.stats).logicalRanges, 'does not queue a logical range').toBe(0);
});
test('RangeRequestScheduler#rejects a short merged response', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange: async () => new ArrayBuffer(3)
    });
    const rejection = expect(request, 'rejects the short response').rejects.toThrow(
      /returned 3 bytes; expected 4/
    );

    await advanceTimersAndFlush();
    await rejection;
    expect(getRangeStats(scheduler.stats).failedTransportRanges, 'counts the failure').toBe(1);
  });
});
test('RangeRequestScheduler#accepts a short response clamped at a declared end of file', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 250,
      length: 16,
      fetchRange: async () => ({
        arrayBuffer: BYTES.buffer.slice(250),
        sourceByteLength: BYTES.byteLength
      })
    });

    await advanceTimersAndFlush();
    const result = await request;
    expect(result.byteLength, 'returns the bytes available before EOF').toBe(6);
  });
});
test('RangeRequestScheduler#rejects a short response not ending at the declared source length', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange: async () => ({
        arrayBuffer: new ArrayBuffer(3),
        sourceByteLength: 256
      })
    });
    const rejection = expect(
      request,
      'rejects an incorrectly marked short response'
    ).rejects.toThrow(/returned 3 bytes; expected 4/);

    await advanceTimersAndFlush();
    await rejection;
  });
});
test('RangeRequestScheduler#rejects an oversized nonzero full-response result', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange: async () => ({
        arrayBuffer: BYTES.buffer.slice(0, 20),
        fullResponse: true
      })
    });
    const rejection = expect(request, 'rejects an ambiguous full-object response').rejects.toThrow(
      /returned 20 bytes; expected 4/
    );

    await advanceTimersAndFlush();
    await rejection;
  });
});
test('RangeRequestScheduler#diagnostic callback errors do not affect reads or telemetry', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({
      coalesceDelayMs: 0,
      onEvent: () => {
        throw new Error('diagnostic failure');
      }
    });
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 10,
      length: 4,
      fetchRange: async () => BYTES.buffer.slice(10, 14)
    });

    await advanceTimersAndFlush();
    const result = await request;
    expect(result.byteLength, 'still resolves the transport result').toBe(4);

    const rangeStats = getRangeStats(scheduler.stats);
    expect(rangeStats.completedTransportRanges, 'records one successful transport').toBe(1);
    expect(rangeStats.failedTransportRanges, 'does not record a diagnostic failure').toBe(0);
  });
});
test('RangeRequestScheduler#counts an in-flight abort', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const abortController = new AbortController();
    const request = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 4,
      signal: abortController.signal,
      fetchRange: async (_offset, _length, signal) =>
        await new Promise<ArrayBuffer>((_resolve, reject) => {
          signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Request aborted', 'AbortError')),
            {once: true}
          );
        })
    });

    await advanceTimersAndFlush();
    abortController.abort();
    await expect(request, 'rejects the in-flight request').rejects.toThrow(/aborted/i);

    const rangeStats = getRangeStats(scheduler.stats);
    expect(rangeStats.abortedLogicalRanges, 'counts the aborted logical request').toBe(1);
    expect(
      rangeStats.failedTransportRanges,
      'expected cancellation is not a transport failure'
    ).toBe(0);
  });
});
test('RangeRequestScheduler#settles coalesced aborts without poisoning active siblings', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
    const firstAbortController = new AbortController();
    const secondAbortController = new AbortController();
    let transportAbortCount = 0;
    const fetchRange = async (_offset: number, _length: number, signal?: AbortSignal) =>
      await new Promise<ArrayBuffer>((_resolve, reject) => {
        signal?.addEventListener(
          'abort',
          () => {
            transportAbortCount++;
            reject(new DOMException('Request aborted', 'AbortError'));
          },
          {once: true}
        );
      });
    const firstRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 4,
      signal: firstAbortController.signal,
      fetchRange
    });
    const secondRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 4,
      length: 4,
      signal: secondAbortController.signal,
      fetchRange
    });

    await advanceTimersAndFlush();
    const firstRejection = expect(firstRequest, 'rejects the first child promptly').rejects.toThrow(
      /aborted/i
    );
    firstAbortController.abort();
    await firstRejection;
    expect(transportAbortCount, 'keeps transport alive for the active sibling').toBe(0);
    expect(getRangeStats(scheduler.stats).abortedLogicalRanges, 'tracks the first abort once').toBe(
      1
    );

    const secondRejection = expect(
      secondRequest,
      'rejects the final child promptly'
    ).rejects.toThrow(/aborted/i);
    secondAbortController.abort();
    await secondRejection;
    expect(transportAbortCount, 'aborts transport after all children cancel').toBe(1);
    expect(getRangeStats(scheduler.stats).abortedLogicalRanges, 'tracks each abort once').toBe(2);
  });
});

test('RangeRequestScheduler#new arrivals preserve the first range batching deadline', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 10});
    const fetches: number[] = [];
    const fetchRange = async (offset: number, length: number) => {
      fetches.push(offset);
      return BYTES.buffer.slice(offset, offset + length);
    };
    const firstRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 1,
      fetchRange
    });
    await advanceTimersAndFlush(5);
    const secondRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 1,
      length: 1,
      fetchRange
    });
    await advanceTimersAndFlush(4);
    expect(fetches).toEqual([]);
    await advanceTimersAndFlush(1);
    expect(fetches).toEqual([0]);
    expect(await firstRequest).toEqual(BYTES.buffer.slice(0, 1));
    expect(await secondRequest).toEqual(BYTES.buffer.slice(1, 2));
  });
});

test('RangeRequestScheduler#completion preserves a later batch deadline', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 10});
    const firstTransport = createDeferred<ArrayBuffer>();
    const fetches: number[] = [];
    const fetchRange = async (offset: number, length: number) => {
      fetches.push(offset);
      return offset === 0 ? firstTransport.promise : BYTES.buffer.slice(offset, offset + length);
    };
    const firstRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 1,
      fetchRange
    });
    await advanceTimersAndFlush(10);
    const secondRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 1,
      length: 1,
      fetchRange
    });
    await advanceTimersAndFlush(5);
    firstTransport.resolve(BYTES.buffer.slice(0, 1));
    await firstRequest;
    await advanceTimersAndFlush(4);
    expect(fetches, 'completion does not flush early').toEqual([0]);
    await advanceTimersAndFlush(1);
    expect(fetches, 'completion does not postpone the batch').toEqual([0, 1]);
    await secondRequest;
  });
});

test('RangeRequestScheduler#later batches start while an earlier transport is pending', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 10});
    const firstTransport = createDeferred<ArrayBuffer>();
    const fetches: number[] = [];
    const fetchRange = async (offset: number, length: number) => {
      fetches.push(offset);
      return offset === 0 ? firstTransport.promise : BYTES.buffer.slice(offset, offset + length);
    };
    const firstRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 1,
      fetchRange
    });
    scheduler.flush();
    await advanceTimersAndFlush(5);
    const secondRequest = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 1,
      length: 1,
      fetchRange
    });
    await advanceTimersAndFlush(5);
    expect(fetches, 'manual flush cancelled the old timer').toEqual([0]);
    await advanceTimersAndFlush(5);
    expect(fetches, 'new batch proceeds without waiting for the old transport').toEqual([0, 1]);
    await secondRequest;
    firstTransport.resolve(BYTES.buffer.slice(0, 1));
    await firstRequest;
    await advanceTimersAndFlush(10);
    expect(fetches, 'completion does not issue another transport').toEqual([0, 1]);
  });
});

test('range scheduler bounds transport concurrency and rejects queue/range overflow', async () => {
  const scheduler = new RangeRequestScheduler({
    coalesceDelayMs: 0,
    maxConcurrency: 1,
    maxQueueSize: 2,
    maxRangeBytes: 4
  });
  let active = 0;
  let maximumActive = 0;
  const completions: (() => void)[] = [];
  const fetchRange = async (_offset: number, length: number) => {
    active++;
    maximumActive = Math.max(maximumActive, active);
    await new Promise<void>(resolve => completions.push(resolve));
    active--;
    return new ArrayBuffer(length);
  };
  const first = scheduler.scheduleRequest({sourceId: 'first', offset: 0, length: 4, fetchRange});
  const second = scheduler.scheduleRequest({sourceId: 'second', offset: 0, length: 4, fetchRange});
  await expect(
    scheduler.scheduleRequest({sourceId: 'overflow', offset: 0, length: 1, fetchRange})
  ).rejects.toThrow('queue');
  scheduler.flush();
  expect(active).toBe(1);
  completions.shift()!();
  await first;
  await Promise.resolve();
  await Promise.resolve();
  completions.shift()!();
  await second;
  expect(maximumActive).toBe(1);
  await expect(
    scheduler.scheduleRequest({sourceId: 'large', offset: 0, length: 5, fetchRange})
  ).rejects.toThrow('oversized');
});

test('range scheduler prunes canceled queued groups and disposes owned work', async () => {
  const scheduler = new RangeRequestScheduler({
    coalesceDelayMs: 0,
    maxConcurrency: 1,
    maxQueueSize: 2
  });
  const active = createDeferred<ArrayBuffer>();
  const first = scheduler.scheduleRequest({
    sourceId: 'active',
    offset: 0,
    length: 1,
    fetchRange: () => active.promise
  });
  scheduler.flush();
  let transfers = 0;
  for (let index = 0; index < 20; index++) {
    const controller = new AbortController();
    const queued = scheduler.scheduleRequest({
      sourceId: 'queued',
      offset: index,
      length: 1,
      signal: controller.signal,
      fetchRange: async () => {
        transfers++;
        return new ArrayBuffer(1);
      }
    });
    scheduler.flush();
    controller.abort();
    await expect(queued).rejects.toMatchObject({name: 'AbortError'});
  }
  expect(transfers).toBe(0);
  expect((scheduler as any).transportQueue).toHaveLength(0);
  const canceled = expect(first).rejects.toMatchObject({name: 'AbortError'});
  scheduler.finalize();
  await canceled;
  active.resolve(new ArrayBuffer(1));
  await expect(
    scheduler.scheduleRequest({
      sourceId: 'disposed',
      offset: 0,
      length: 1,
      fetchRange: async () => new ArrayBuffer(1)
    })
  ).rejects.toThrow('finalized');
});

test('RangeRequestScheduler total budget includes merged gaps and rejects before transport', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({
      coalesceDelayMs: 0,
      coalesceMaxGapBytes: 8,
      maxTotalBytes: 4
    });
    let transports = 0;
    const fetchRange = async (_offset: number, length: number) => {
      transports++;
      return new ArrayBuffer(length);
    };
    const first = scheduler.scheduleRequest({sourceId: 'source', offset: 0, length: 2, fetchRange});
    const second = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 4,
      length: 2,
      fetchRange
    });
    const rejectedFirst = expect(first).rejects.toThrow('total byte limit');
    const rejectedSecond = expect(second).rejects.toThrow('total byte limit');
    await advanceTimersAndFlush();
    await Promise.all([rejectedFirst, rejectedSecond]);
    expect(transports).toBe(0);
    scheduler.finalize();
  });
});

test('RangeRequestScheduler concurrent transports share a lifetime budget across sources and batches', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({
      coalesceDelayMs: 0,
      maxConcurrency: 2,
      maxTotalBytes: 6
    });
    const firstTransport = createDeferred<ArrayBuffer>();
    let transports = 0;
    const fetchRange = () => {
      transports++;
      return firstTransport.promise;
    };
    const first = scheduler.scheduleRequest({sourceId: 'a', offset: 0, length: 4, fetchRange});
    const second = scheduler.scheduleRequest({sourceId: 'b', offset: 0, length: 4, fetchRange});
    const rejected = expect(second).rejects.toThrow('total byte limit');
    await advanceTimersAndFlush();
    await rejected;
    expect(transports).toBe(1);
    firstTransport.resolve(new ArrayBuffer(4));
    await first;
    const last = scheduler.scheduleRequest({
      sourceId: 'b',
      offset: 8,
      length: 2,
      fetchRange: async () => new ArrayBuffer(2)
    });
    await advanceTimersAndFlush();
    expect((await last).byteLength).toBe(2);
    const over = scheduler.scheduleRequest({sourceId: 'c', offset: 0, length: 1, fetchRange});
    const rejectedOver = expect(over).rejects.toThrow('total byte limit');
    await advanceTimersAndFlush();
    await rejectedOver;
    expect(transports).toBe(1);
    scheduler.finalize();
  });
});

test('RangeRequestScheduler retains failed transport reservations', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, maxTotalBytes: 4});
    const first = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 4,
      fetchRange: async () => {
        throw new Error('transport failed');
      }
    });
    const failed = expect(first).rejects.toThrow('transport failed');
    await advanceTimersAndFlush();
    await failed;
    const retry = scheduler.scheduleRequest({
      sourceId: 'source',
      offset: 0,
      length: 4,
      fetchRange: async () => new ArrayBuffer(4)
    });
    const rejected = expect(retry).rejects.toThrow('total byte limit');
    await advanceTimersAndFlush();
    await rejected;
    scheduler.finalize();
  });
});

test('RangeRequestScheduler validates the total-byte budget', () => {
  for (const maxTotalBytes of [0, -1, NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1])
    expect(() => new RangeRequestScheduler({maxTotalBytes})).toThrow('positive integers');
});

test('RangeRequestScheduler charges overlapping coalesced ranges once and retains its budget when stats reset', async () => {
  const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, maxTotalBytes: 4});
  const fetchRange = async (_offset: number, length: number) => new ArrayBuffer(length);
  const first = scheduler.scheduleRequest({sourceId: 'source', offset: 0, length: 4, fetchRange});
  const overlap = scheduler.scheduleRequest({sourceId: 'source', offset: 2, length: 2, fetchRange});
  scheduler.flush();
  expect((await first).byteLength).toBe(4);
  expect((await overlap).byteLength).toBe(2);
  expect(getRangeStats(scheduler.stats).transportBytes).toBe(4);
  scheduler.stats.reset();
  const over = scheduler.scheduleRequest({sourceId: 'source', offset: 8, length: 1, fetchRange});
  const rejected = expect(over).rejects.toThrow('total byte limit');
  scheduler.flush();
  await rejected;
  scheduler.finalize();
});

test.each(['before', 'after'] as const)(
  'RangeRequestScheduler cancellation %s transport start preserves lifetime accounting',
  async phase => {
    const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, maxTotalBytes: 4});
    let transfers = 0;
    const fetchRange = async (_offset: number, length: number) => {
      transfers++;
      return new ArrayBuffer(length);
    };
    const controller = new AbortController();
    const first = scheduler.scheduleRequest({
      sourceId: 'a',
      offset: 0,
      length: 4,
      signal: controller.signal,
      fetchRange
    });
    const canceled = expect(first).rejects.toMatchObject({name: 'AbortError'});
    if (phase === 'after') scheduler.flush();
    expect(transfers).toBe(phase === 'after' ? 1 : 0);
    controller.abort();
    await canceled;
    const second = scheduler.scheduleRequest({sourceId: 'b', offset: 0, length: 4, fetchRange});
    const completion =
      phase === 'after'
        ? expect(second).rejects.toThrow('total byte limit')
        : expect(second).resolves.toHaveProperty('byteLength', 4);
    scheduler.flush();
    await completion;
    expect(transfers).toBe(1);
    scheduler.finalize();
  }
);

test('RangeRequestScheduler shares a slot with general work and coalesces before taking it', async () => {
  await withFakeTimers(async () => {
    const requestScheduler = new RequestScheduler({maxConcurrency: 1});
    const scheduler = new RangeRequestScheduler({requestScheduler});
    const holdSlot = createDeferred<void>();
    const generalRequest = requestScheduler.scheduleTask(() => holdSlot.promise);
    await advanceTimersAndFlush();

    const fetchRange = vi.fn(async (offset: number, length: number) =>
      BYTES.buffer.slice(offset, offset + length)
    );
    const left = scheduler.scheduleRequest({sourceId: 'file', offset: 1, length: 2, fetchRange});
    const right = scheduler.scheduleRequest({sourceId: 'file', offset: 3, length: 2, fetchRange});
    scheduler.flush();
    await advanceTimersAndFlush();
    expect(fetchRange).not.toHaveBeenCalled();

    holdSlot.resolve();
    await generalRequest;
    await advanceTimersAndFlush();
    const result = await Promise.all([left, right]);
    expect(fetchRange).toHaveBeenCalledExactlyOnceWith(1, 4, expect.any(AbortSignal));
    expect(result.map(buffer => new Uint8Array(buffer))).toEqual([
      BYTES.slice(1, 3),
      BYTES.slice(3, 5)
    ]);
    expect(requestScheduler.activeRequestCount).toBe(0);
  });
});

test('RangeRequestScheduler does not charge the budget for cancellation before a shared slot opens', async () => {
  await withFakeTimers(async () => {
    const requestScheduler = new RequestScheduler({maxConcurrency: 1});
    const scheduler = new RangeRequestScheduler({requestScheduler, maxTotalBytes: 4});
    const holdSlot = createDeferred<void>();
    const generalRequest = requestScheduler.scheduleTask(() => holdSlot.promise);
    await advanceTimersAndFlush();

    const fetchRange = vi.fn(async (_offset: number, length: number) => new ArrayBuffer(length));
    const controller = new AbortController();
    const aborted = scheduler.scheduleRequest({
      sourceId: 'file',
      offset: 0,
      length: 4,
      signal: controller.signal,
      fetchRange
    });
    scheduler.flush();
    controller.abort();
    await expect(aborted).rejects.toBe(controller.signal.reason);

    holdSlot.resolve();
    await generalRequest;
    const next = scheduler.scheduleRequest({sourceId: 'file', offset: 4, length: 4, fetchRange});
    scheduler.flush();
    await advanceTimersAndFlush();
    await expect(next).resolves.toEqual(new ArrayBuffer(4));
    expect(fetchRange).toHaveBeenCalledExactlyOnceWith(4, 4, expect.any(AbortSignal));
  });
});

test('RangeRequestScheduler shrinks a merged range when a reader aborts before a shared slot opens', async () => {
  await withFakeTimers(async () => {
    const requestScheduler = new RequestScheduler({maxConcurrency: 1});
    const scheduler = new RangeRequestScheduler({requestScheduler, maxTotalBytes: 2});
    const holdSlot = createDeferred<void>();
    const generalRequest = requestScheduler.scheduleTask(() => holdSlot.promise);
    await advanceTimersAndFlush();

    const fetchRange = vi.fn(async (offset: number, length: number) =>
      BYTES.buffer.slice(offset, offset + length)
    );
    const controller = new AbortController();
    const aborted = scheduler.scheduleRequest({
      sourceId: 'file',
      offset: 0,
      length: 2,
      signal: controller.signal,
      fetchRange
    });
    const surviving = scheduler.scheduleRequest({
      sourceId: 'file',
      offset: 4,
      length: 2,
      fetchRange
    });
    scheduler.flush();
    expect(fetchRange).not.toHaveBeenCalled();
    controller.abort();
    await expect(aborted).rejects.toBe(controller.signal.reason);

    holdSlot.resolve();
    await generalRequest;
    await advanceTimersAndFlush();
    expect(new Uint8Array(await surviving)).toEqual(BYTES.slice(4, 6));
    expect(fetchRange).toHaveBeenCalledExactlyOnceWith(4, 2, expect.any(AbortSignal));
  });
});

test('one range scheduler shares one slot between a merged transfer and an ordinary task', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({maxConcurrency: 1});
    const response = createDeferred<ArrayBuffer>();
    const fetchRange = vi.fn(() => response.promise);
    const readFirst = scheduler.scheduleRequest({
      sourceId: 'file',
      offset: 1,
      length: 2,
      fetchRange
    });
    const readSecond = scheduler.scheduleRequest({
      sourceId: 'file',
      offset: 3,
      length: 2,
      fetchRange
    });
    scheduler.flush();

    const ordinaryTask = vi.fn(async () => 'done');
    const ordinary = scheduler.scheduleTask(ordinaryTask);
    await advanceTimersAndFlush();
    expect(fetchRange).toHaveBeenCalledExactlyOnceWith(1, 4, expect.any(AbortSignal));
    expect(scheduler.activeRequestCount).toBe(1);
    expect(ordinaryTask).not.toHaveBeenCalled();

    response.resolve(BYTES.slice(1, 5).buffer);
    const reads = await Promise.all([readFirst, readSecond]);
    expect(reads.map(bytes => new Uint8Array(bytes))).toEqual([
      BYTES.slice(1, 3),
      BYTES.slice(3, 5)
    ]);
    await advanceTimersAndFlush();
    await expect(ordinary).resolves.toBe('done');
    expect(scheduler.activeRequestCount).toBe(0);
  });
});

test('RangeRequestScheduler finalizes ordinary tasks without releasing an active slot early', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RangeRequestScheduler({maxConcurrency: 1});
    const response = createDeferred<void>();
    const activeTask = vi.fn((_signal?: AbortSignal) => response.promise);
    const active = scheduler.scheduleTask(activeTask);
    await advanceTimersAndFlush();
    const signal = activeTask.mock.calls[0][0];
    expect(signal?.aborted).toBe(false);

    const queuedTask = vi.fn(async () => 'done');
    const queued = scheduler.scheduleTask(queuedTask);
    scheduler.finalize();
    const activeRejected = expect(active).rejects.toMatchObject({name: 'AbortError'});
    await expect(queued).rejects.toMatchObject({name: 'AbortError'});
    await expect(scheduler.scheduleTask(queuedTask)).rejects.toThrow(
      'Range scheduler is finalized'
    );
    expect(queuedTask).not.toHaveBeenCalled();
    expect(signal?.aborted).toBe(true);
    expect(scheduler.activeRequestCount).toBe(1);

    response.resolve();
    await activeRejected;
    expect(scheduler.activeRequestCount).toBe(0);
  });
});

test('finalizing a shared range scheduler aborts a borrowed transport', async () => {
  await withFakeTimers(async () => {
    const owner = new RangeRequestScheduler({maxConcurrency: 1});
    const borrower = new RangeRequestScheduler({requestScheduler: owner});
    const response = createDeferred<ArrayBuffer>();
    const fetchRange = vi.fn(async (_offset: number, _length: number, signal: AbortSignal) => {
      signal.addEventListener('abort', () => response.reject(signal.reason), {once: true});
      return await response.promise;
    });
    const pending = borrower.scheduleRequest({sourceId: 'file', offset: 0, length: 4, fetchRange});
    // Observe the rejection even if a failed assertion takes the cleanup path.
    const result = pending.catch((error: unknown) => error);
    try {
      borrower.flush();
      await advanceTimersAndFlush();
      expect(fetchRange).toHaveBeenCalledTimes(1);
      expect(owner.activeRequestCount).toBe(1);

      owner.finalize();
      expect(fetchRange.mock.calls[0][2].aborted).toBe(true);
      expect(await result).toMatchObject({name: 'AbortError'});
      expect(owner.activeRequestCount).toBe(0);
      expect(borrower.activeRequestCount).toBe(0);
    } finally {
      response.resolve(new ArrayBuffer(4));
      borrower.finalize();
      owner.finalize();
      await result;
    }
  });
});

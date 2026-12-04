// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {
  HttpFile,
  ScheduledReadableFile,
  RangeRequestScheduler,
  getRangeStats,
  type HttpFileFetch
} from '@loaders.gl/core/loader-utils';

const DATA = Uint8Array.from({length: 32}, (_, index) => index);
const URL = 'https://example.com/data.parquet';

test('HttpFile#legacy response preserves identity headers and empty-range semantics', async () => {
  const file = await HttpFile.open(URL, {
    byteLength: DATA.length,
    etag: '"version-1"',
    lastModified: 'Mon, 01 Jan 2024 00:00:00 GMT',
    fetch: async (_url, options) =>
      createRangeResponse(options, {
        etag: '"version-1"',
        lastModified: 'Mon, 01 Jan 2024 00:00:00 GMT'
      })
  });
  expect(file.bigsize).toBe(32n);
  const response = await file.fetchRange(4n, 3);
  expect(response.status).toBe(206);
  expect(response.headers.get('Content-Range')).toBe('bytes 4-6/32');
  expect(response.headers.get('ETag')).toBe('"version-1"');
  expect(response.headers.get('Last-Modified')).toBe('Mon, 01 Jan 2024 00:00:00 GMT');
  expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([4, 5, 6]);
  const empty = await file.fetchRange(32, 0);
  expect(empty.headers.has('Content-Range')).toBe(false);
  expect((await empty.arrayBuffer()).byteLength).toBe(0);
  await file.close();
  await expect(file.read()).rejects.toThrow('closed');
  await expect(file.open()).rejects.toThrow('closed');
  await expect(file.stat()).rejects.toThrow('closed');
});

test.each([
  [-1, 1, 'offset'],
  [0.5, 1, 'offset'],
  [Number.MAX_SAFE_INTEGER + 1, 0, 'offset'],
  [0, -1, 'length'],
  [0, 0.5, 'length'],
  [31, 2, 'beyond']
])('HttpFile#rejects invalid range (%s, %s)', async (offset, length, message) => {
  const fetch = vi.fn();
  const file = new HttpFile(URL, {byteLength: 32, etag: '"known"', fetch});
  await expect(file.read(offset, length)).rejects.toThrow(message);
  expect(fetch).not.toHaveBeenCalled();
});

test('HttpFile#pre-aborted operations do not fetch and count cancellation once per operation', async () => {
  const fetch = vi.fn();
  const file = new HttpFile(URL, {fetch});
  expect(file.size).toBe(0);
  expect(file.bigsize).toBe(0n);
  const controller = new AbortController();
  controller.abort();
  await expect(file.open(controller.signal)).rejects.toMatchObject({name: 'AbortError'});
  await expect(file.read(0, 1, controller.signal)).rejects.toMatchObject({name: 'AbortError'});
  expect(fetch).not.toHaveBeenCalled();
  expect(file.getTelemetry().abortCount).toBe(2);
});

test('HttpFile#failed shared identity discovery can be retried', async () => {
  let attempts = 0;
  const file = new HttpFile(URL, {
    fetch: async (_url, options) => {
      attempts++;
      if (attempts === 1) throw new Error('temporary probe failure');
      return createRangeResponse(options);
    }
  });
  await expect(file.open()).rejects.toThrow('temporary probe failure');
  expect(file.getTelemetry().errorCount).toBe(1);
  await file.open();
  expect(file.size).toBe(32);
  expect(attempts).toBe(2);
});

test('HttpFile#cancellable identity wait propagates discovery failure to every caller', async () => {
  let rejectProbe!: (error: Error) => void;
  const file = new HttpFile(URL, {
    fetch: () =>
      new Promise((_resolve, reject) => {
        rejectProbe = reject;
      })
  });
  const first = file.open(new AbortController().signal);
  const second = file.open(new AbortController().signal);
  const assertions = Promise.all([
    expect(first).rejects.toThrow('shared probe failure'),
    expect(second).rejects.toThrow('shared probe failure')
  ]);
  rejectProbe(new Error('shared probe failure'));
  await assertions;
  expect(file.getTelemetry().errorCount).toBe(1);
});

test('HttpFile#open recognizes an empty 416 identity probe', async () => {
  let requestedRange: string | null = null;
  const file = await HttpFile.open(URL, {
    fetch: async (_url, options) => {
      requestedRange = new Headers(options?.headers).get('Range');
      return new Response(null, {
        status: 416,
        headers: {
          'Content-Range': 'bytes */0',
          ETag: '"empty-version"'
        }
      });
    }
  });

  expect(requestedRange, 'probes the first byte').toBe('bytes=0-0');
  expect(file.getIdentitySnapshot(), 'pins the empty object identity').toEqual({
    byteLength: 0,
    etag: '"empty-version"',
    lastModified: undefined
  });
  await expect(file.stat(), 'reports an empty file').resolves.toMatchObject({size: 0, bigsize: 0n});
  await expect(file.read(0, 0), 'serves an empty read without another request').resolves.toEqual(
    new ArrayBuffer(0)
  );
  expect(file.getTelemetry(), 'counts only the identity probe').toMatchObject({
    requestedBytes: 1,
    downloadedBytes: 0,
    requestCount: 1,
    errorCount: 0
  });
});

test('HttpFile preserves exact and suffix read semantics on an initially empty object', async () => {
  const requestedRanges: string[] = [];
  const fetch: HttpFileFetch = async (_url, options) => {
    requestedRanges.push(new Headers(options?.headers).get('Range')!);
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */0'}});
  };

  const exactFile = new HttpFile(URL, {fetch});
  await expect(exactFile.read(0, 1)).rejects.toThrow(/extends beyond the end/);
  await expect(exactFile.stat()).resolves.toMatchObject({size: 0});

  const suffixFile = new HttpFile(URL, {fetch});
  await expect(suffixFile.readSuffix(4)).resolves.toEqual(new ArrayBuffer(0));
  await expect(suffixFile.stat()).resolves.toMatchObject({size: 0});
  expect(requestedRanges).toEqual(['bytes=0-0', 'bytes=-4']);
});

test('HttpFile#open pins identity and reports frozen transport telemetry', async () => {
  const requests: RequestInit[] = [];
  const fetch: HttpFileFetch = async (_url, options) => {
    requests.push(options || {});
    return createRangeResponse(options, {
      etag: '"version-1"',
      lastModified: 'Mon, 01 Jan 2024 00:00:00 GMT'
    });
  };

  const file = await HttpFile.open(URL, {
    fetch,
    fetchOptions: {headers: {Authorization: 'Bearer token'}}
  });
  expect(file.getIdentitySnapshot(), 'pins response identity').toEqual({
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    lastModified: 'Mon, 01 Jan 2024 00:00:00 GMT'
  });
  expect(Object.isFrozen(file.getIdentitySnapshot()), 'freezes response identity').toBeTruthy();
  expect(file.size, 'sets the synchronous byte length').toBe(DATA.byteLength);

  const bytes = await file.read(4, 3);
  expect(Array.from(new Uint8Array(bytes)), 'returns the exact requested bytes').toEqual([4, 5, 6]);
  expect(
    requests.map(request => new Headers(request.headers).get('Range')),
    'uses one-byte discovery and exact data ranges'
  ).toEqual(['bytes=0-0', 'bytes=4-6']);
  expect(
    requests.every(request => new Headers(request.headers).get('Authorization') === 'Bearer token'),
    'preserves caller headers'
  ).toBeTruthy();

  const telemetry = file.getTelemetry();
  expect(telemetry, 'reports transport counters').toMatchObject({
    requestedBytes: 4,
    downloadedBytes: 4,
    requestCount: 2,
    abortCount: 0,
    errorCount: 0
  });
  expect(telemetry.networkTimeMs, 'reports network time').toBeGreaterThanOrEqual(0);
  expect(Object.isFrozen(telemetry), 'freezes telemetry snapshots').toBeTruthy();
});

test('HttpFile#known identity avoids an opening probe and enforces strict validators', async () => {
  let requestCount = 0;
  const fetch: HttpFileFetch = async (_url, options) => {
    requestCount++;
    return createRangeResponse(options, {
      etag: '"manifest-version"',
      lastModified: 'Tue, 02 Jan 2024 00:00:00 GMT'
    });
  };
  const file = await HttpFile.open(URL, {
    fetch,
    byteLength: DATA.byteLength,
    etag: '"manifest-version"',
    lastModified: 'Tue, 02 Jan 2024 00:00:00 GMT',
    consistency: 'strict'
  });

  expect(requestCount, 'does not probe a complete supplied identity').toBe(0);
  await file.read(8, 4);
  expect(requestCount, 'performs only the requested data fetch').toBe(1);
});

test('HttpFile#strict consistency rejects missing validators before consuming the body', async () => {
  let cancelCount = 0;
  const filePromise = HttpFile.open(URL, {
    consistency: 'strict',
    fetch: async (_url, options) =>
      createCancelableResponse(options, {}, () => {
        cancelCount++;
      })
  });

  await expect(filePromise, 'rejects a response without a validator').rejects.toThrow(
    /does not provide an ETag or Last-Modified/
  );
  expect(cancelCount, 'cancels the untrusted response body').toBe(1);
});

test('HttpFile#best-effort consistency accepts a stable length without validators', async () => {
  const file = await HttpFile.open(URL, {
    consistency: 'best-effort',
    fetch: async (_url, options) => createRangeResponse(options)
  });

  expect(file.getIdentitySnapshot(), 'pins the available identity').toEqual({
    byteLength: DATA.byteLength,
    etag: undefined,
    lastModified: undefined
  });
  expect(Array.from(new Uint8Array(await file.read(1, 2))), 'supports later reads').toEqual([1, 2]);
});

test('HttpFile#rejects changed validators before consuming the response body', async () => {
  let etag = '"version-1"';
  let cancelCount = 0;
  let requestCount = 0;
  const file = await HttpFile.open(URL, {
    fetch: async (_url, options) => {
      requestCount++;
      if (requestCount === 1) {
        return createRangeResponse(options, {etag});
      }
      return createCancelableResponse(options, {etag}, () => {
        cancelCount++;
      });
    }
  });
  etag = '"version-2"';

  await expect(file.read(4, 2), 'rejects the changed object').rejects.toThrow(/ETag changed/);
  expect(cancelCount, 'cancels the changed response body').toBe(1);
  expect(file.getTelemetry(), 'does not count an unconsumed response body').toMatchObject({
    requestedBytes: 3,
    downloadedBytes: 1,
    requestCount: 2,
    errorCount: 1
  });
});

test('HttpFile#uses Last-Modified when ETag is unavailable', async () => {
  let lastModified = 'Mon, 01 Jan 2024 00:00:00 GMT';
  const file = await HttpFile.open(URL, {
    consistency: 'strict',
    fetch: async (_url, options) => createRangeResponse(options, {lastModified})
  });
  lastModified = 'Tue, 02 Jan 2024 00:00:00 GMT';

  await expect(file.read(2, 2), 'rejects a changed Last-Modified value').rejects.toThrow(
    /Last-Modified value changed/
  );
});

test('HttpFile#checks Last-Modified when a best-effort response omits the pinned ETag', async () => {
  let requestCount = 0;
  const file = await HttpFile.open(URL, {
    consistency: 'best-effort',
    fetch: async (_url, options) => {
      requestCount++;
      return createRangeResponse(
        options,
        requestCount === 1
          ? {
              etag: '"version-1"',
              lastModified: 'Mon, 01 Jan 2024 00:00:00 GMT'
            }
          : {lastModified: 'Tue, 02 Jan 2024 00:00:00 GMT'}
      );
    }
  });

  await expect(file.read(2, 2), 'rejects the changed fallback validator').rejects.toThrow(
    /Last-Modified value changed/
  );
});

test('HttpFile#rejects ignored and malformed range responses', async () => {
  let ignoredBodyCancelCount = 0;
  const ignoredRange = HttpFile.open(URL, {
    fetch: async () =>
      createCancelableRawResponse(200, {}, () => {
        ignoredBodyCancelCount++;
      })
  });
  await expect(ignoredRange, 'rejects an ignored Range header').rejects.toThrow(
    /expected 206, received 200/
  );
  expect(ignoredBodyCancelCount, 'cancels the ignored full response').toBe(1);

  let malformedBodyCancelCount = 0;
  const malformedRange = HttpFile.open(URL, {
    fetch: async () =>
      createCancelableRawResponse(206, {'Content-Range': 'invalid'}, () => {
        malformedBodyCancelCount++;
      })
  });
  await expect(malformedRange, 'rejects malformed Content-Range').rejects.toThrow(
    /invalid Content-Range/
  );
  expect(malformedBodyCancelCount, 'cancels the malformed response').toBe(1);

  let mismatchedBodyCancelCount = 0;
  const mismatchedFile = await HttpFile.open(URL, {
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    fetch: async () =>
      createCancelableRawResponse(
        206,
        {
          'Content-Range': `bytes 5-6/${DATA.byteLength}`,
          ETag: '"version-1"'
        },
        () => {
          mismatchedBodyCancelCount++;
        }
      )
  });
  await expect(mismatchedFile.read(4, 2), 'rejects a mismatched Content-Range').rejects.toThrow(
    /does not match the requested range/
  );
  expect(mismatchedBodyCancelCount, 'cancels the mismatched response').toBe(1);
});

test('HttpFile#rejects short response bodies', async () => {
  const file = await HttpFile.open(URL, {
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    fetch: async (_url, options) => {
      const {offset, length} = getRequestedRange(options);
      return new Response(DATA.slice(offset, offset + length - 1), {
        status: 206,
        headers: {
          'Content-Range': `bytes ${offset}-${offset + length - 1}/${DATA.byteLength}`,
          ETag: '"version-1"'
        }
      });
    }
  });

  await expect(file.read(4, 3), 'rejects a short body').rejects.toThrow(
    /contained 2 bytes; expected 3/
  );
  expect(file.getTelemetry(), 'counts downloaded bytes and the error').toMatchObject({
    requestedBytes: 3,
    downloadedBytes: 2,
    requestCount: 1,
    errorCount: 1
  });
});

test('HttpFile#read aborts an in-flight request and remains observable', async () => {
  let markStarted: () => void = () => {};
  const started = new Promise<void>(resolve => {
    markStarted = resolve;
  });
  const file = await HttpFile.open(URL, {
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    fetch: async (_url, options) => {
      markStarted();
      return await new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Request aborted', 'AbortError')),
          {once: true}
        );
      });
    }
  });
  const abortController = new AbortController();
  const readPromise = file.read(0, 4, abortController.signal);
  await started;
  abortController.abort();

  await expect(readPromise, 'rejects the cancelled read').rejects.toThrow(/aborted/i);
  expect(file.getTelemetry(), 'counts the transport and cancellation once').toMatchObject({
    requestedBytes: 4,
    downloadedBytes: 0,
    requestCount: 1,
    abortCount: 1,
    errorCount: 0
  });
});

test('HttpFile cancels the first range body and lets another reader discover identity', async () => {
  const requests: string[] = [];
  const controller = new AbortController();
  const bodyStarted = Promise.withResolvers<void>();
  const file = new HttpFile(URL, {
    fetch: async (_url, options) => {
      const range = new Headers(options?.headers).get('Range')!;
      requests.push(range);
      if (range !== 'bytes=4-19') {
        return createRangeResponse(options);
      }

      const response = new Response(null, {
        status: 206,
        headers: {'Content-Range': 'bytes 4-19/32'}
      });
      vi.spyOn(response, 'arrayBuffer').mockImplementation(() => {
        const body = Promise.withResolvers<ArrayBuffer>();
        const signal = options?.signal;
        signal?.addEventListener('abort', () => body.reject(signal.reason), {once: true});
        bodyStarted.resolve();
        return body.promise;
      });
      return response;
    }
  });

  const firstRead = file.read(4, 16, controller.signal);
  await bodyStarted.promise;
  const secondRead = file.read(20, 4);
  const cancelled = expect(firstRead).rejects.toMatchObject({name: 'AbortError'});
  controller.abort();
  await cancelled;
  expect(new Uint8Array(await secondRead)).toEqual(DATA.slice(20, 24));
  expect(requests).toEqual(['bytes=4-19', 'bytes=0-0', 'bytes=20-23']);
  expect(file.getTelemetry()).toMatchObject({abortCount: 1, downloadedBytes: 5});
});

test('HttpFile#read honors the persistent fetch-options signal after opening', async () => {
  let markStarted: () => void = () => {};
  const started = new Promise<void>(resolve => {
    markStarted = resolve;
  });
  const abortController = new AbortController();
  const file = await HttpFile.open(URL, {
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    fetchOptions: {signal: abortController.signal},
    fetch: async (_url, options) => {
      markStarted();
      return await new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Request aborted', 'AbortError')),
          {once: true}
        );
      });
    }
  });
  const readPromise = file.read(0, 4);
  await started;
  abortController.abort();

  await expect(readPromise, 'rejects when the persistent signal aborts').rejects.toThrow(
    /aborted/i
  );
  expect(file.getTelemetry(), 'counts the persistent cancellation').toMatchObject({
    requestedBytes: 4,
    downloadedBytes: 0,
    requestCount: 1,
    abortCount: 1,
    errorCount: 0
  });
});

test('HttpFile#concurrent callers cancel identity waits independently', async () => {
  let markProbeStarted: () => void = () => {};
  let probeOptions: RequestInit | undefined;
  const probeStarted = new Promise<void>(resolve => {
    markProbeStarted = resolve;
  });
  let releaseProbe: (response: Response) => void = () => {};
  const fetch: HttpFileFetch = async (_url, options) => {
    probeOptions = options;
    markProbeStarted();
    return await new Promise<Response>(resolve => {
      releaseProbe = resolve;
    });
  };
  const file = new HttpFile(URL, {fetch});
  const firstAbortController = new AbortController();
  const secondAbortController = new AbortController();
  const firstOpen = file.open(firstAbortController.signal);
  const secondOpen = file.open(secondAbortController.signal);

  await probeStarted;
  firstAbortController.abort();
  await expect(firstOpen, 'cancels only the first caller').rejects.toThrow(/aborted/i);
  expect(probeOptions?.signal?.aborted, 'keeps the shared probe alive').toBeFalsy();

  releaseProbe(
    createRangeResponse(probeOptions, {
      etag: '"version-1"'
    })
  );
  await expect(secondOpen, 'allows the second caller to finish').resolves.toBe(file);
  expect(file.getIdentitySnapshot(), 'caches the completed shared probe').toEqual({
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    lastModified: undefined
  });
  expect(file.getTelemetry(), 'counts one probe and one cancelled waiter').toMatchObject({
    requestedBytes: 1,
    downloadedBytes: 1,
    requestCount: 1,
    abortCount: 1,
    errorCount: 0
  });
});

test('ScheduledReadableFile#shared scheduler isolates request contexts', async () => {
  const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0, coalesceMaxGapBytes: 32});
  const authorizations: (string | null)[] = [];
  const fetch: HttpFileFetch = async (_url, options) => {
    authorizations.push(new Headers(options?.headers).get('Authorization'));
    return createRangeResponse(options, {etag: '"version-1"'});
  };
  const firstFile = new ScheduledReadableFile(
    await HttpFile.open(URL, {
      fetch,
      fetchOptions: {headers: {Authorization: 'Bearer first'}},
      byteLength: DATA.byteLength,
      etag: '"version-1"'
    }),
    {scheduler}
  );
  const secondFile = new ScheduledReadableFile(
    await HttpFile.open(URL, {
      fetch,
      fetchOptions: {headers: {Authorization: 'Bearer second'}},
      byteLength: DATA.byteLength,
      etag: '"version-1"'
    }),
    {scheduler}
  );

  await Promise.all([firstFile.read(0, 2), secondFile.read(4, 2)]);
  expect(authorizations.sort(), 'preserves both authentication contexts').toEqual([
    'Bearer first',
    'Bearer second'
  ]);
  expect(
    getRangeStats(scheduler.stats).transportRanges,
    'does not coalesce requests across isolated files'
  ).toBe(2);
});

function createRangeResponse(
  options?: RequestInit,
  identity: {etag?: string; lastModified?: string} = {}
): Response {
  const {offset, length} = getRequestedRange(options);
  const headers = new Headers({
    'Content-Range': `bytes ${offset}-${offset + length - 1}/${DATA.byteLength}`
  });
  if (identity.etag) {
    headers.set('ETag', identity.etag);
  }
  if (identity.lastModified) {
    headers.set('Last-Modified', identity.lastModified);
  }
  return new Response(DATA.slice(offset, offset + length), {status: 206, headers});
}

function createCancelableResponse(
  options: RequestInit | undefined,
  identity: {etag?: string; lastModified?: string},
  onCancel: () => void
): Response {
  const {offset, length} = getRequestedRange(options);
  const headers: Record<string, string> = {
    'Content-Range': `bytes ${offset}-${offset + length - 1}/${DATA.byteLength}`
  };
  if (identity.etag) {
    headers.ETag = identity.etag;
  }
  if (identity.lastModified) {
    headers['Last-Modified'] = identity.lastModified;
  }
  return createCancelableRawResponse(206, headers, onCancel);
}

function createCancelableRawResponse(
  status: number,
  headers: HeadersInit,
  onCancel: () => void
): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(Uint8Array.of(0));
    },
    cancel() {
      onCancel();
    }
  });
  return new Response(body, {status, headers});
}

function getRequestedRange(options?: RequestInit): {offset: number; length: number} {
  const range = new Headers(options?.headers).get('Range');
  const match = range?.match(/^bytes=(\d+)-(\d+)$/);
  if (!match) {
    throw new Error(`Invalid test Range header: ${range}`);
  }
  const offset = Number(match[1]);
  return {offset, length: Number(match[2]) - offset + 1};
}

test.each([true, false])('HttpFile#hidden Content-Range with known size %s', async knownSize => {
  let headRequests = 0;
  const file = await HttpFile.open(URL, {
    byteLength: knownSize ? DATA.length : undefined,
    fetch: async (_url, options) => {
      if (options?.method === 'HEAD') {
        headRequests++;
        expect(new Headers(options.headers).has('Range')).toBe(false);
        return new Response(null, {headers: {'Content-Length': String(DATA.length)}});
      }
      const response = createRangeResponse(options);
      response.headers.delete('Content-Range');
      return response;
    }
  });
  expect(file.size).toBe(DATA.length);
  expect(new Uint8Array(await file.read(8, 4))).toEqual(DATA.slice(8, 12));
  expect(new Uint8Array(await file.read(20, 3))).toEqual(DATA.slice(20, 23));
  expect(headRequests).toBe(knownSize ? 0 : 1);
  await file.close();
});

test.each([2, 4])('HttpFile#hidden range rejects %s bytes when expecting 3', async byteLength => {
  const file = new HttpFile(URL, {
    byteLength: DATA.length,
    etag: '"known"',
    fetch: async () => new Response(new Uint8Array(byteLength), {status: 206})
  });
  await expect(file.read(4, 3)).rejects.toThrow(/expected 3/);
});

test.each([
  null,
  '',
  'garbage',
  '0',
  '9007199254740992'
])('HttpFile#hidden range requires valid HEAD size %s', async contentLength => {
  await expect(
    HttpFile.open(URL, {
      fetch: async (_url, options) =>
        options?.method === 'HEAD'
          ? new Response(null, {
              headers: contentLength === null ? {} : {'Content-Length': contentLength}
            })
          : new Response(new Uint8Array(1), {status: 206})
    })
  ).rejects.toThrow(/HEAD did not provide a valid file length/);
});

test.each([
  'strict',
  'best-effort'
] as const)('HttpFile#hidden size with explicit Last-Modified and %s consistency', async consistency => {
  const lastModified = 'Tue, 02 Jan 2024 00:00:00 GMT';
  let cancelled = false;
  const file = await HttpFile.open(URL, {
    consistency,
    byteLength: DATA.length,
    lastModified,
    fetch: async (_url, options) => {
      const response =
        consistency === 'strict'
          ? createCancelableResponse(options, {lastModified}, () => {
              cancelled = true;
            })
          : createRangeResponse(options, {lastModified});
      response.headers.delete('Content-Range');
      return response;
    }
  });
  expect(file.getTelemetry().requestCount).toBe(0);
  const read = file.read(4, 3);
  if (consistency === 'strict') {
    await expect(read).rejects.toMatchObject({
      code: 'HTTP_FILE_IDENTITY',
      message: expect.stringContaining('Content-Range')
    });
    expect(cancelled).toBe(true);
  } else {
    await expect(read).resolves.toHaveProperty('byteLength', 3);
  }
  expect(file.getTelemetry().requestCount).toBe(1);
  await file.close();
});

test('HttpFile#unsatisfiable data read reports its HTTP status', async () => {
  const file = new HttpFile(URL, {
    byteLength: DATA.length,
    etag: '"old"',
    fetch: async () => new Response(null, {status: 416})
  });
  await expect(file.read(4, 3)).rejects.toMatchObject({status: 416});
  await file.close();
});

test('HttpFile#hidden ranges retain strict validator checks', async () => {
  const file = new HttpFile(URL, {
    byteLength: DATA.length,
    etag: '"known"',
    consistency: 'strict',
    fetch: async () => new Response(new Uint8Array(3), {status: 206})
  });
  await expect(file.read(4, 3)).rejects.toThrow(/missing the pinned ETag/);
});

test('HttpFile#HEAD failure cancels the pending range body', async () => {
  let cancelled = false;
  await expect(
    HttpFile.open(URL, {
      fetch: async (_url, options) => {
        if (options?.method === 'HEAD') throw new Error('HEAD unavailable');
        return new Response(
          new ReadableStream({
            cancel() {
              cancelled = true;
            }
          }),
          {status: 206}
        );
      }
    })
  ).rejects.toThrow('HEAD unavailable');
  expect(cancelled).toBe(true);
});

test('HttpFile#HEAD and range validators must agree', async () => {
  await expect(
    HttpFile.open(URL, {
      fetch: async (_url, options) =>
        options?.method === 'HEAD'
          ? new Response(null, {headers: {'Content-Length': '32', ETag: '"new"'}})
          : new Response(new Uint8Array(1), {status: 206, headers: {ETag: '"old"'}})
    })
  ).rejects.toThrow(/ETag changed/);
});

test('ScheduledReadableFile merges nearby reads while direct HTTP reads stay exact', async () => {
  const ranges: (string | null)[] = [];
  const file = await HttpFile.open(URL, {
    byteLength: DATA.byteLength,
    etag: '"version-1"',
    fetch: async (_url, options) => {
      ranges.push(new Headers(options?.headers).get('Range'));
      return createRangeResponse(options, {etag: '"version-1"'});
    }
  });
  const scheduled = new ScheduledReadableFile(file);
  try {
    await Promise.all([file.read(0, 2), file.read(4, 2)]);
    const [first, second] = await Promise.all([scheduled.read(0, 2), scheduled.read(4, 2)]);
    expect(ranges).toEqual(['bytes=0-1', 'bytes=4-5', 'bytes=0-5']);
    expect(new Uint8Array(first)).toEqual(DATA.slice(0, 2));
    expect(new Uint8Array(second)).toEqual(DATA.slice(4, 6));
    expect(scheduled.handle).toBe(file.handle);
    expect(scheduled.size).toBe(DATA.byteLength);
    expect(scheduled.bigsize).toBe(BigInt(DATA.byteLength));
    expect(await scheduled.stat()).toEqual(await file.stat());
  } finally {
    await scheduled.close();
  }
  await expect(scheduled.read(0, 1)).rejects.toThrow(/abort/i);
  await expect(file.read(0, 1)).rejects.toThrow(/closed/i);
});

test('ScheduledReadableFile rejects an out-of-bounds lazy read without failing a valid neighbor', async () => {
  const fetch = vi.fn(async (_url: string, options?: RequestInit) =>
    createRangeResponse(options, {etag: '"version-1"'})
  );
  const scheduled = new ScheduledReadableFile(new HttpFile(URL, {fetch}));
  try {
    const [valid, invalid] = await Promise.allSettled([
      scheduled.read(28, 4),
      scheduled.read(30, 4)
    ]);
    expect(valid).toEqual({status: 'fulfilled', value: DATA.slice(28).buffer});
    expect(invalid).toEqual({
      status: 'rejected',
      reason: expect.objectContaining({message: expect.stringContaining('end of the file')})
    });
    expect(
      fetch.mock.calls.map(([, options]) => new Headers(options?.headers).get('Range'))
    ).toEqual(['bytes=0-0', 'bytes=28-31']);
  } finally {
    await scheduled.close();
  }
});

test('HttpFile reads a clamped suffix and pins the identity before subsequent reads', async () => {
  const requests: (string | null)[] = [];
  const file = new HttpFile(URL, {
    fetch: async (_url, options) => {
      const range = new Headers(options?.headers).get('Range');
      requests.push(range);
      if (range === 'bytes=-64') {
        return new Response(DATA, {
          status: 206,
          headers: {'Content-Range': 'bytes 0-31/32', ETag: '"version-1"'}
        });
      }
      return createRangeResponse(options, {etag: '"version-1"'});
    }
  });
  try {
    expect(new Uint8Array(await file.readSuffix(64))).toEqual(DATA);
    expect(file.getIdentitySnapshot()?.etag).toBe('"version-1"');
    expect(new Uint8Array(await file.readSuffix(4))).toEqual(DATA.slice(-4));
    expect(requests).toEqual(['bytes=-64', 'bytes=28-31']);
  } finally {
    await file.close();
  }
});

test('HttpFile rejects a suffix response without visible Content-Range', async () => {
  const file = new HttpFile(URL, {
    fetch: async () => new Response(DATA, {status: 206})
  });
  try {
    await expect(file.readSuffix(4)).rejects.toThrow(/Content-Range/);
    expect(file.getIdentitySnapshot()).toBeNull();
  } finally {
    await file.close();
  }
});

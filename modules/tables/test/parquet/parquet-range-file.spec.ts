// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {expect, test} from 'vitest';
import {RangeRequestScheduler} from '@loaders.gl/core/loader-utils';
import {ParquetRangeFile} from '../../src/parquet/lib/sources/parquet-range-file';

test('Parquet reads hidden ranges with a single HEAD size probe', async () => {
  const bytes = Uint8Array.from({length: 32}, (_, index) => index);
  let headRequests = 0;
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    fetch: async (_url, options) => {
      if (options?.method === 'HEAD') {
        headRequests++;
        expect(new Headers(options.headers).has('Range')).toBe(false);
        return new Response(null, {headers: {'Content-Length': '32'}});
      }
      const [, start, end] = /bytes=(\d+)-(\d+)/.exec(new Headers(options?.headers).get('Range')!)!;
      return new Response(bytes.slice(Number(start), Number(end) + 1), {status: 206});
    }
  });
  await file.open();
  expect(file.size).toBe(32);
  expect(file.bigsize).toBe(32n);
  expect(await file.stat()).toEqual({size: 32, bigsize: 32n, isDirectory: false});
  await expect(file.read(31, 2)).rejects.toThrow(/exceeds the object length/);
  expect(new Uint8Array(await file.read(8, 4))).toEqual(bytes.slice(8, 12));
  expect(headRequests).toBe(1);
  await file.close();
  await expect(file.stat()).rejects.toThrow(/closed/);
});

test.each([2, 5])('Parquet hidden ranges reject an opening body of %s bytes', async length => {
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    fetch: async (_url, options) => options?.method === 'HEAD'
      ? new Response(null, {headers: {'Content-Length': '32'}})
      : new Response(new Uint8Array(length), {status: 206})
  });
  await expect(file.open()).rejects.toThrow(/expected 4/);
});

test.each(['', 'invalid', 'bytes 1-4/32'])('Parquet still rejects visible invalid range %s', async range => {
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    fetch: async () => new Response(new Uint8Array(4), {status: 206, headers: {'Content-Range': range}})
  });
  await expect(file.open()).rejects.toThrow(/Content-Range|does not match/);
});

test.each([null, '', 'bad', '0', '9007199254740992'])('Parquet rejects invalid HEAD size %s', async contentLength => {
  let cancelled = false;
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    fetch: async (_url, options) => options?.method === 'HEAD'
      ? new Response(null, {headers: contentLength === null ? {} : {'Content-Length': contentLength}})
      : new Response(new ReadableStream({cancel() {cancelled = true;}}), {status: 206})
  });
  await expect(file.open()).rejects.toThrow(/HEAD did not provide a valid file length/);
  expect(cancelled).toBe(true);
});

test.each(['ETag', 'Last-Modified'])('Parquet hidden ranges avoid automatic preflight headers but validate %s', async validator => {
  let currentVersion = validator === 'ETag' ? '"v1"' : 'Mon, 01 Jan 2024 00:00:00 GMT';
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    fetch: async (_url, options) => {
      const headers = new Headers(options?.headers);
      expect(headers.has('If-Match')).toBe(false);
      expect(headers.has('If-Unmodified-Since')).toBe(false);
      // The object is larger than the tail prefetch, so reads near the start use the network.
      if (options?.method === 'HEAD') return new Response(null, {headers: {'Content-Length': '100000', [validator]: currentVersion}});
      const [, start, end] = /bytes=(\d+)-(\d+)/.exec(headers.get('Range')!)!;
      return new Response(new Uint8Array(Number(end) - Number(start) + 1), {status: 206, headers: {[validator]: currentVersion}});
    }
  });
  await file.open();
  expect((await file.read(8, 4)).byteLength).toBe(4);
  currentVersion = validator === 'ETag' ? '"v2"' : 'Tue, 02 Jan 2024 00:00:00 GMT';
  await expect(file.read(20, 4)).rejects.toThrow(/changed/);
  await file.close();
});


test('Parquet forwards the original transport error in telemetry', async () => {
  const failure = new Error('connection lost');
  const errors: unknown[] = [];
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    fetch: async () => {throw failure;},
    onTelemetry: event => {if (event.failedRangeRequestCount) errors.push(event.error);}
  });
  await expect(file.open()).rejects.toBe(failure);
  expect(errors).toEqual([failure]);
});

test.each([
  {supportsSuffixRangeRequests: false, expectedRequests: ['bytes=0-3'], responseBytes: [4]},
  {supportsSuffixRangeRequests: true, expectedRequests: [], responseBytes: []}
])('Parquet opening reads honor a shared scheduler budget ($supportsSuffixRangeRequests)', async ({
  supportsSuffixRangeRequests,
  expectedRequests,
  responseBytes
}) => {
  const requests: string[] = [];
  const responses: number[] = [];
  const scheduler = new RangeRequestScheduler({
    maxTotalBytes: 4,
    onEvent: event => {
      if (event.type === 'response') responses.push(event.responseBytes ?? 0);
    }
  });
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    supportsSuffixRangeRequests,
    rangeRequestScheduler: scheduler,
    footerPrefetchBytes: 8,
    fetch: async (_url, options) => {
      requests.push(new Headers(options?.headers).get('Range')!);
      return new Response(new Uint8Array(4), {
        status: 206,
        headers: {'Content-Range': 'bytes 0-3/32'}
      });
    }
  });
  try {
    await expect(file.open()).rejects.toThrow(/total byte limit exceeded/);
    expect(requests).toEqual(expectedRequests);
    expect(responses).toEqual(responseBytes);
  } finally {
    await file.close();
    scheduler.finalize();
  }
});

test('Parquet reuses a short suffix response for the header', async () => {
  const bytes = Uint8Array.of(80, 65, 82, 49, 1, 2, 3, 4);
  const requests: string[] = [];
  const file = new ParquetRangeFile('https://example.invalid/data.parquet', {
    supportsSuffixRangeRequests: true,
    rangeRequestScheduler: {maxTotalBytes: 16},
    footerPrefetchBytes: 16,
    fetch: async (_url, options) => {
      requests.push(new Headers(options?.headers).get('Range')!);
      return new Response(bytes, {
        status: 206,
        headers: {'Content-Range': 'bytes 0-7/8'}
      });
    }
  });
  try {
    await file.open();
    expect(new Uint8Array(await file.read(0, 4))).toEqual(bytes.slice(0, 4));
    expect(requests).toEqual(['bytes=-16']);
  } finally {
    await file.close();
  }
});

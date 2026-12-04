// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {beforeAll, describe, expect, test} from 'vitest';

import {createDataSource, encode, isBrowser} from '@loaders.gl/core';
import {RequestScheduler} from '@loaders.gl/core/loader-utils';
import type {ObjectRowTable} from '@loaders.gl/core/schema';
import {ParquetLoader, type ParquetBatch, type ParquetSourceLoaderOptions} from '@loaders.gl/tables/parquet';
import {ParquetSource, ParquetWriter} from '@loaders.gl/tables/parquet/bundled';

import {createParquetFooterSignature} from '../../src/parquet/lib/parquet-encryption';
import {decodeFileMetadata, serializeThrift} from '../../src/parquet/parquetjs/utils/read-utils';
import {getParquetFooterBytes, trimParquetFooter} from './test-utils/trim-parquet-footer';

const REMOTE_URL = 'https://example.com/data/footer.parquet';
const ETAG = '"fixture-v1"';

type RangeRequest = {
  /** Inclusive first requested byte. */
  start: number;
  /** Inclusive last requested byte. */
  end: number;
};

/** Three-row-group fixture with a large column the reads below never request. */
let fixture: ArrayBuffer;
/** Bare serialized `FileMetaData` of the fixture. */
let footer: Uint8Array;
/** First byte of the fixture's footer, i.e. where the tail starts. */
let footerOffset: number;

beforeAll(async () => {
  fixture = await encode(
    {
      shape: 'object-row-table',
      schema: {
        fields: [
          {name: 'x', type: 'int32', nullable: false},
          {name: 'y', type: 'int32', nullable: false},
          {name: 'source_id', type: 'utf8', nullable: false},
          {name: 'ignored_payload', type: 'utf8', nullable: false}
        ],
        metadata: {}
      },
      data: Array.from({length: 6}, (_, index) => ({
        x: index,
        y: 100 + index,
        source_id: `source-${index}`,
        ignored_payload: String(index).repeat(4096)
      }))
    } satisfies ObjectRowTable,
    ParquetWriter,
    {parquet: {rowGroupSize: 2}}
  );
  footer = getParquetFooterBytes(fixture);
  footerOffset = fixture.byteLength - 8 - footer.byteLength;
});

describe('ParquetSource supplied footer', () => {
  test('opens with a full footer without footer, tail or probe requests', async () => {
    const reference = await createRemoteSource(createRangeFetch());
    const referenceMetadata = await reference.getMetadata();
    await reference.close();

    for (const suppliedFooter of [footer, appendTrailer(footer), footer.slice().buffer]) {
      const requests: RangeRequest[] = [];
      const source = await createRemoteSource(createRangeFetch({requests}), {
        footer: suppliedFooter,
        fileByteLength: fixture.byteLength,
        objectVersion: {etag: ETAG}
      });
      const metadata = await source.getMetadata();
      expect(requests, 'opening issues no request').toEqual([]);
      expect(metadata).toEqual(referenceMetadata);

      const batches = await collect(source.read({rowGroups: [1], columns: ['x', 'source_id']}));
      expect(getValues(batches, 'x')).toEqual([2, 3]);
      expect(requests.length).toBeGreaterThan(0);
      expect(
        requests.every(request => request.end < footerOffset && request.start > 0),
        'reads only column-chunk bytes, never the header or tail'
      ).toBe(true);
      await source.close();
    }
  });

  test('probes once and pins the ETag when only fileByteLength is supplied', async () => {
    const requests: RangeRequest[] = [];
    let etag = ETAG;
    const scheduledLengths: number[] = [];
    const requestScheduler = new RequestScheduler({maxConcurrency: 1});
    const fetch = createRangeFetch({requests, getEtag: () => etag});
    const source = (await createDataSource(REMOTE_URL, ParquetLoader, {
      core: {
        fetch: (url: string, options?: RequestInit) => {
          expect(requestScheduler.activeRequestCount).toBe(1);
          return fetch(url, options);
        },
        worker: false,
        supportsSuffixRangeRequests: true,
        rangeRequestScheduler: {
          requestScheduler,
          onEvent(event) {
            if (event.type === 'request') scheduledLengths.push(event.length ?? 0);
          }
        }
      },
      parquet: {footer, fileByteLength: fixture.byteLength}
    })) as ParquetSource;
    await source.getMetadata();
    expect(scheduledLengths).toEqual([1]);
    expect(requests, 'one-byte identity probe at the start of the object').toEqual([
      {start: 0, end: 0}
    ]);
    expect(getValues(await collect(source.read({rowGroups: [0], columns: ['x']})), 'x')).toEqual([
      0, 1
    ]);

    etag = '"fixture-v2"';
    await expect(collect(source.read({rowGroups: [2], columns: ['x']}))).rejects.toThrow(
      /stale footer.*ETag changed/
    );
    await source.close();
  });

  test('probes only the object length when fileByteLength is omitted', async () => {
    const requests: RangeRequest[] = [];
    const source = await createRemoteSource(createRangeFetch({requests}), {footer});
    const metadata = await source.getMetadata();
    expect(requests, 'one-byte identity probe at the start of the object').toEqual([
      {start: 0, end: 0}
    ]);
    expect(metadata.fileByteLength).toBe(fixture.byteLength);
    expect(metadata.objectVersion?.etag).toBe(ETAG);
    await source.close();
  });

  test('reads selected row groups through a trimmed footer without statistics', async () => {
    const trimmedFooter = trimParquetFooter(footer, {
      columns: ['x', 'source_id'],
      stripStatistics: true
    });
    const {metadata: decodedFooter} = decodeFileMetadata(trimmedFooter);
    expect(trimmedFooter.byteLength).toBeLessThan(footer.byteLength);
    expect(
      decodedFooter.row_groups.every(rowGroup =>
        rowGroup.columns.every(columnChunk => !columnChunk.meta_data?.statistics)
      )
    ).toBe(true);

    const reference = await createRemoteSource(createRangeFetch());
    const readOptions = {rowGroups: [2, 0], columns: ['x', 'source_id']};
    const expected = await collect(reference.read(readOptions));
    await reference.close();

    const requests: RangeRequest[] = [];
    const source = await createRemoteSource(createRangeFetch({requests}), {
      footer: trimmedFooter,
      fileByteLength: fixture.byteLength,
      objectVersion: {etag: ETAG}
    });
    const metadata = await source.getMetadata();
    expect(requests).toEqual([]);
    expect(metadata.schema.fields.map(field => field.name)).toEqual(['x', 'source_id']);
    expect(metadata.rowCount).toBe(6);

    const batches = await collect(source.read(readOptions));
    expect(getValues(batches, 'x')).toEqual(getValues(expected, 'x'));
    expect(getValues(batches, 'source_id')).toEqual(getValues(expected, 'source_id'));
    expect(getValues(batches, 'x')).toEqual([4, 5, 0, 1]);

    await expect(collect(source.read({rowGroups: [0], columns: ['y']}))).rejects.toThrow(
      'Parquet column not found: y'
    );
    await source.close();
  });

  test('rejects a trimmed footer whose row groups omit a schema column', async () => {
    const {metadata: decodedFooter} = decodeFileMetadata(
      trimParquetFooter(footer, {columns: ['x', 'y']})
    );
    decodedFooter.row_groups[1].columns = decodedFooter.row_groups[1].columns.filter(
      columnChunk => columnChunk.meta_data?.path_in_schema[0] !== 'y'
    );
    const source = await createRemoteSource(createRangeFetch(), {
      footer: serializeThrift(decodedFooter),
      fileByteLength: fixture.byteLength
    });
    await expect(source.getMetadata()).rejects.toThrow(
      'Invalid supplied Parquet footer: row group 1 is missing column chunks for y'
    );
    await source.close();
  });

  test.each([
    {exposeTotal: true, extraBytes: 0, outcome: 'read'},
    {exposeTotal: true, extraBytes: 1, outcome: 'length changed'},
    {exposeTotal: false, extraBytes: 1, outcome: 'Content-Range'}
  ])('checks a Last-Modified-only footer against the object length ($outcome)', async ({
    exposeTotal, extraBytes, outcome
  }) => {
    const lastModified = 'Thu, 03 Dec 2026 12:34:56 GMT';
    const requests: RangeRequest[] = [];
    const object = new Uint8Array(fixture.byteLength + extraBytes);
    object.set(new Uint8Array(fixture));
    const fetch = createRangeFetch({object: object.buffer, requests});
    const source = await createRemoteSource(async (url, options) => {
      const response = await fetch(url, options);
      response.headers.delete('ETag');
      response.headers.set('Last-Modified', lastModified);
      if (!exposeTotal) response.headers.delete('Content-Range');
      return response;
    }, {footer, fileByteLength: fixture.byteLength, objectVersion: {lastModified}});
    try {
      await source.getMetadata();
      expect(requests).toHaveLength(0);
      const read = collect(source.read({rowGroups: [0], columns: ['x']}));
      if (outcome === 'read') {
        expect(getValues(await read, 'x')).toEqual([0, 1]);
      } else {
        await expect(read).rejects.toThrow(outcome);
      }
      expect(requests).toHaveLength(1);
    } finally {
      await source.close();
    }
  });

  test('keeps best-effort reads when the probe discovers Last-Modified', async () => {
    const requests: RangeRequest[] = [];
    const fetch = createRangeFetch({requests});
    const source = await createRemoteSource(async (url, options) => {
      const response = await fetch(url, options);
      response.headers.delete('ETag');
      response.headers.delete('Content-Range');
      response.headers.set('Last-Modified', 'Thu, 03 Dec 2026 12:34:56 GMT');
      return response;
    }, {footer, fileByteLength: fixture.byteLength});
    try {
      await source.getMetadata();
      expect(requests).toEqual([{start: 0, end: 0}]);
      expect(getValues(await collect(source.read({rowGroups: [0], columns: ['x']})), 'x')).toEqual([0, 1]);
      expect(requests).toHaveLength(2);
    } finally {
      await source.close();
    }
  });

  test('rejects a response missing the supplied footer ETag', async () => {
    const fetch = createRangeFetch();
    const source = await createRemoteSource(async (url, options) => {
      const response = await fetch(url, options);
      response.headers.delete('ETag');
      return response;
    }, {footer, fileByteLength: fixture.byteLength, objectVersion: {etag: ETAG}});
    await expect(collect(source.read({columns: ['x']}))).rejects.toThrow(/missing the pinned ETag/);
    await source.close();
  });

  test('decodes a supplied footer on the worker', async () => {
    if (!isBrowser) {
      return;
    }
    const source = (await createDataSource(REMOTE_URL, [ParquetLoader], {
      core: {fetch: createRangeFetch(), worker: true, reuseWorkers: false, _workerType: 'test'},
      parquet: {
        footer,
        fileByteLength: fixture.byteLength,
        objectVersion: {etag: ETAG}
      }
    })) as ParquetSource;
    const batches = await collect(source.read({rowGroups: [1], columns: ['source_id', 'x']}));
    expect(getValues(batches, 'source_id')).toEqual(['source-2', 'source-3']);
    await source.close();
  });

  test.each([
    ['ETag', {objectVersion: {etag: '"fixture-v0"'}}, /stale footer.*ETag changed/],
    ['length', {objectVersion: {etag: ETAG}, lengthDelta: 16}, /stale footer.*length changed/]
  ])('rejects a stale footer when the %s disagrees', async (_name, stale, message) => {
    const requests: RangeRequest[] = [];
    const source = await createRemoteSource(createRangeFetch({requests}), {
      footer,
      fileByteLength: fixture.byteLength + (stale.lengthDelta ?? 0),
      objectVersion: stale.objectVersion
    });
    await source.getMetadata();
    expect(requests).toEqual([]);
    await expect(collect(source.read({rowGroups: [0], columns: ['x']}))).rejects.toThrow(message);
    expect(requests.every(request => request.end < footerOffset)).toBe(true);
    await source.close();
  });

  test('reports a 416 from a shorter object as a stale footer', async () => {
    const source = await createRemoteSource(createRangeFetch({object: fixture.slice(0, 64)}), {
      footer,
      fileByteLength: fixture.byteLength,
      objectVersion: {etag: ETAG}
    });
    await source.getMetadata();
    await expect(collect(source.read({rowGroups: [2], columns: ['x']}))).rejects.toThrow(
      /stale footer.*received 416/
    );
    await source.close();
  });

  test('accepts a footer for Blob input and checks its length', async () => {
    const blob = new Blob([fixture]);
    const source = (await createDataSource(blob, [ParquetLoader], {
      core: {worker: false},
      parquet: {footer, fileByteLength: fixture.byteLength}
    })) as ParquetSource;
    expect((await source.getSchema()).fields.map(field => field.name)).toEqual([
      'x',
      'y',
      'source_id',
      'ignored_payload'
    ]);
    expect(getValues(await collect(source.read({rowGroups: [1]})), 'x')).toEqual([2, 3]);
    await source.close();

    const staleSource = (await createDataSource(blob, [ParquetLoader], {
      core: {worker: false},
      parquet: {footer, fileByteLength: fixture.byteLength - 1}
    })) as ParquetSource;
    await expect(staleSource.getMetadata()).rejects.toThrow(/stale footer/);
    await staleSource.close();
  });

  test('reads footer-key encrypted columns from a supplied signed plaintext footer', async () => {
    const key = new TextEncoder().encode('0123456789abcdef');
    const keyMetadata = new TextEncoder().encode('test-footer-key');
    const fileUnique = Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8);
    const keyRetriever = () => key;
    const bytes = await encode({
      shape: 'object-row-table',
      schema: {fields: [
        {name: 'value', type: 'int32', nullable: false},
        {name: 'label', type: 'int32', nullable: false}
      ], metadata: {}},
      data: [{value: 42, label: 7}]
    } satisfies ObjectRowTable, ParquetWriter, {
      core: {worker: false},
      parquet: {
        encryption: {fileUnique, keyMetadata, keyRetriever, encryptColumns: {value: true}},
        footerSignature: {fileUnique, keyMetadata, keyRetriever}
      }
    });
    const suppliedFooter = getParquetFooterBytes(bytes);
    const chunk = decodeFileMetadata(suppliedFooter).metadata.row_groups[0].columns[0];
    expect(chunk.meta_data).toBeUndefined();
    expect(chunk.crypto_metadata?.ENCRYPTION_WITH_FOOTER_KEY).toBeDefined();
    const source = (await createDataSource(new Blob([bytes]), ParquetLoader, {
      core: {worker: false}, parquet: {footer: suppliedFooter, keyRetriever}
    })) as ParquetSource;
    try {
      expect(getValues(await collect(source.read({columns: ['value']})), 'value')).toEqual([42]);
    } finally {
      await source.close();
    }
    // Keep the physical order [value, 1], which differs from JavaScript object key order.
    const {metadata} = decodeFileMetadata(suppliedFooter);
    metadata.schema[2].name = '1';
    metadata.row_groups[0].columns[1].meta_data!.path_in_schema = ['1'];
    const renamedBytes = serializeThrift(metadata);
    const signature = await createParquetFooterSignature(renamedBytes, {fileUnique, keyMetadata, keyRetriever});
    const signedFooter = new Uint8Array(renamedBytes.length + signature.length);
    signedFooter.set(renamedBytes);
    signedFooter.set(signature, renamedBytes.length);
    const renamed = (await createDataSource(new Blob([bytes]), ParquetLoader, {
      core: {worker: false},
      parquet: {footer: signedFooter, keyRetriever}
    })) as ParquetSource;
    try {
      const batches = await collect(renamed.read({columns: ['value', '1']}));
      expect(getValues(batches, 'value')).toEqual([42]);
      expect(getValues(batches, '1')).toEqual([7]);
    } finally {
      await renamed.close();
    }

    // Re-encoded manifests cannot use an unsigned projection of encrypted chunks.
    const unsigned = (await createDataSource(new Blob([bytes]), ParquetLoader, {
      core: {worker: false}, parquet: {footer: renamedBytes, keyRetriever, verifyFooterSignature: false}
    })) as ParquetSource;
    try {
      await expect(unsigned.getMetadata()).rejects.toThrow(/original signed footer/);
    } finally {
      await unsigned.close();
    }

  });

  test('rejects malformed and encrypted footers', async () => {
    const truncated = await createRemoteSource(createRangeFetch(), {
      footer: footer.subarray(0, 16),
      fileByteLength: fixture.byteLength
    });
    await expect(truncated.getMetadata()).rejects.toThrow(/Invalid supplied Parquet footer/);
    await truncated.close();

    const encryptedTrailer = appendTrailer(footer);
    encryptedTrailer.set(new TextEncoder().encode('PARE'), encryptedTrailer.byteLength - 4);
    const encrypted = await createRemoteSource(createRangeFetch(), {
      footer: encryptedTrailer,
      fileByteLength: fixture.byteLength
    });
    await expect(encrypted.getMetadata()).rejects.toThrow(/encrypted \(PARE\) footer/);
    await encrypted.close();
  });
});

/** Creates a remote source whose requests all go through the supplied fetch. */
async function createRemoteSource(
  fetch: (url: string, options?: RequestInit) => Promise<Response>,
  parquet: ParquetSourceLoaderOptions['parquet'] = {}
): Promise<ParquetSource> {
  return (await createDataSource(REMOTE_URL, [ParquetLoader], {
    core: {fetch, worker: false, supportsSuffixRangeRequests: Boolean(parquet?.footer)},
    parquet
  })) as ParquetSource;
}

/** Creates a byte-range fetch over the fixture that records every request. */
function createRangeFetch(
  options: {requests?: RangeRequest[]; getEtag?: () => string; object?: ArrayBuffer} = {}
): (url: string, requestOptions?: RequestInit) => Promise<Response> {
  return async (_url: string, requestOptions: RequestInit = {}) => {
    const object = options.object ?? fixture;
    const range = new Headers(requestOptions.headers).get('Range');
    const match = range?.match(/^bytes=(\d+)-(\d+)$/);
    if (!match) {
      throw new Error(`Unexpected Range header: ${range}`);
    }
    const start = Number(match[1]);
    const end = Math.min(Number(match[2]), object.byteLength - 1);
    options.requests?.push({start, end: Number(match[2])});
    const etag = options.getEtag?.() ?? ETAG;
    if (start >= object.byteLength) {
      return new Response(null, {
        status: 416,
        headers: {'Content-Range': `bytes */${object.byteLength}`, ETag: etag}
      });
    }
    return new Response(object.slice(start, end + 1), {
      status: 206,
      headers: {'Content-Range': `bytes ${start}-${end}/${object.byteLength}`, ETag: etag}
    });
  };
}

/** Appends the 4-byte little-endian length and `PAR1` magic to a bare footer. */
function appendTrailer(bareFooter: Uint8Array): Uint8Array {
  const withTrailer = new Uint8Array(bareFooter.byteLength + 8);
  withTrailer.set(bareFooter);
  new DataView(withTrailer.buffer).setUint32(bareFooter.byteLength, bareFooter.byteLength, true);
  withTrailer.set(new TextEncoder().encode('PAR1'), bareFooter.byteLength + 4);
  return withTrailer;
}

/** Collects every batch of one source read. */
async function collect(batches: AsyncIterable<ParquetBatch>): Promise<ParquetBatch[]> {
  const result: ParquetBatch[] = [];
  for await (const batch of batches) {
    result.push(batch);
  }
  return result;
}

/** Returns one column's values across batches. */
function getValues(batches: ParquetBatch[], column: string): unknown[] {
  return batches.flatMap(batch => Array.from(batch.getChild(column)?.toArray() || []));
}

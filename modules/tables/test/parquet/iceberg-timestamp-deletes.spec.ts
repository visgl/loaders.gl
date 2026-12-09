// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import * as arrow from 'apache-arrow';
import {AvroWriter} from '@loaders.gl/tables/avro/bundled';
import {IcebergTableSource} from '../../src/parquet/iceberg-table-source';
import {parseAvro} from '../../src/avro/lib/parsers/parse-avro';
import {
  describeTimestampType,
  encodeAvroLongFixture,
  encodeParquetFixture,
  getTimestampCounts,
  parquetTimestampMicros
} from '../timestamp-fixtures';

/** Microsecond count named by the equality delete. */
const DELETED = 9_007_199_254_740_993n;
/** Adjacent count that a JavaScript number cannot tell apart from `DELETED`. */
const ADJACENT = 9_007_199_254_740_992n;

/** Iceberg Avro encoding of `timestamptz` (adjust-to-utc true) or `timestamp` (false). */
function icebergTimestampField(name: string, fieldId: number, adjustToUtc: boolean) {
  return {
    name,
    'field-id': fieldId,
    type: {type: 'long', logicalType: 'timestamp-micros', 'adjust-to-utc': adjustToUtc}
  };
}

/** Parquet data file: ids 1, 2 and 3 with adjacent instants and local timestamps. */
function encodeDataFile(): Promise<ArrayBuffer> {
  return encodeParquetFixture(
    {
      id: {type: 'INT32'},
      ts: parquetTimestampMicros(true),
      local_ts: parquetTimestampMicros(false)
    } as never,
    [
      {id: 1, ts: ADJACENT, local_ts: ADJACENT},
      {id: 2, ts: DELETED, local_ts: DELETED},
      {id: 3, ts: -1n, local_ts: -1n}
    ]
  );
}

/** Encodes Avro records with an explicit schema. */
function encodeAvro(table: arrow.Table, schema: unknown): Promise<ArrayBuffer> {
  return AvroWriter.encode(table, {avro: {schema: schema as never}});
}

/** Encodes fixture bytes as a fetchable in-memory data URL. */
function createDataUrl(data: ArrayBuffer): string {
  let binary = '';
  for (const value of new Uint8Array(data)) binary += String.fromCharCode(value);
  return `data:application/octet-stream;base64,${btoa(binary)}`;
}

/**
 * Scans a one-file Iceberg table with one equality delete file and returns the kept rows.
 * `schemaFields` are the Iceberg table schema fields.
 */
async function scanWithEqualityDelete(
  deleteFile: ArrayBuffer,
  equalityFieldId: number,
  schemaFields: {id: number; name: string; type?: string}[]
): Promise<arrow.Table> {
  const manifestListUrl = 'https://example.com/table/metadata/snap-1.avro';
  const dataManifestUrl = 'https://example.com/table/metadata/data-manifest.avro';
  const deleteManifestUrl = 'https://example.com/table/metadata/delete-manifest.avro';
  const deleteFileUrl = 'https://example.com/table/deletes/equality.avro';
  const dataFile = await encodeDataFile();
  const dataFileUrl = createDataUrl(dataFile);
  const manifestEntrySchema = (deleteEntry: boolean) => ({
    type: 'record',
    name: deleteEntry ? 'DeleteManifestEntry' : 'DataManifestEntry',
    fields: [
      {name: 'status', type: 'int'},
      {
        name: 'data_file',
        type: {
          type: 'record',
          name: deleteEntry ? 'DeleteFile' : 'DataFile',
          fields: [
            {name: 'file_path', type: 'string'},
            {name: 'file_format', type: 'string'},
            ...(deleteEntry
              ? [
                  {name: 'content', type: 'int'},
                  {name: 'equality_ids', type: {type: 'array', items: 'int'}}
                ]
              : [])
          ]
        }
      }
    ]
  });
  const responses = new Map<string, ArrayBuffer>([
    [
      manifestListUrl,
      await encodeAvro(
        arrow.tableFromArrays({
          manifest_path: [dataManifestUrl, deleteManifestUrl],
          content: Int32Array.of(0, 1)
        }),
        {
          type: 'record',
          name: 'ManifestFile',
          fields: [
            {name: 'manifest_path', type: 'string'},
            {name: 'content', type: 'int'}
          ]
        }
      )
    ],
    [
      dataManifestUrl,
      await encodeAvro(
        arrow.tableFromJSON([
          {status: 1, data_file: {file_path: dataFileUrl, file_format: 'PARQUET'}}
        ]),
        manifestEntrySchema(false)
      )
    ],
    [
      deleteManifestUrl,
      await encodeAvro(
        arrow.tableFromJSON([
          {
            status: 1,
            data_file: {
              file_path: deleteFileUrl,
              file_format: 'AVRO',
              content: 2,
              equality_ids: [equalityFieldId]
            }
          }
        ]),
        manifestEntrySchema(true)
      )
    ],
    [deleteFileUrl, deleteFile]
  ]);
  const metadataUrl = `data:application/json,${encodeURIComponent(
    JSON.stringify({
      'format-version': 2,
      location: 'https://example.com/table/',
      'current-snapshot-id': 1,
      'current-schema-id': 1,
      schemas: [{'schema-id': 1, fields: schemaFields}],
      snapshots: [{'snapshot-id': 1, 'manifest-list': manifestListUrl}]
    })
  )}`;
  const source = new IcebergTableSource(metadataUrl, {core: {worker: false}});
  const defaultFetch = source.fetch;
  source.fetch = async (url, options) => {
    if (url === metadataUrl) return defaultFetch(url, options);
    const body = responses.get(url);
    return body ? new Response(body) : new Response(null, {status: 404});
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url !== dataFileUrl) return originalFetch(input, init);
    const match = /^bytes=(\d+)-(\d+)$/.exec(new Headers(init?.headers).get('range') || '');
    if (!match) return new Response(dataFile);
    const start = Number(match[1]);
    const end = Math.min(Number(match[2]), dataFile.byteLength - 1);
    return new Response(dataFile.slice(start, end + 1), {
      status: 206,
      headers: {'Content-Range': `bytes ${start}-${end}/${dataFile.byteLength}`}
    });
  };
  try {
    const batches: arrow.RecordBatch[] = [];
    for await (const batch of source.scan({applyDeletes: true})) batches.push(batch);
    return new arrow.Table(batches);
  } finally {
    globalThis.fetch = originalFetch;
    await source.close();
  }
}

/** Iceberg table schema with typed timestamp fields. */
const TYPED_SCHEMA = [
  {id: 1, name: 'id', type: 'int'},
  {id: 2, name: 'ts', type: 'timestamptz'},
  {id: 3, name: 'local_ts', type: 'timestamp'}
];

/** Checks the kept rows and that their timestamps keep their types and exact counts. */
function expectKeptRows(table: arrow.Table, ids: number[], counts: bigint[]): void {
  expect(Array.from(table.getChild('id')!.toArray())).toEqual(ids);
  expect(describeTimestampType(table.getChild('ts')?.type)).toBe('MICROSECOND UTC');
  expect(describeTimestampType(table.getChild('local_ts')?.type)).toBe('MICROSECOND no timezone');
  expect(getTimestampCounts(table.getChild('ts'))).toEqual(counts);
  expect(getTimestampCounts(table.getChild('local_ts'))).toEqual(counts);
}

test('Iceberg equality deletes match timestamptz microseconds exactly', async () => {
  const deleteSchema = [icebergTimestampField('ts', 2, true)];
  const deleteFile = encodeAvroLongFixture(deleteSchema, [[DELETED]]);
  const deleteTable = await parseAvro(deleteFile);
  const roundTrips = {
    'hand-encoded Avro': deleteFile,
    'AvroWriter with the Iceberg schema': await encodeAvro(deleteTable, {
      type: 'record',
      name: 'EqualityDelete',
      fields: deleteSchema
    }),
    'AvroWriter with a derived schema': await AvroWriter.encode(deleteTable)
  };
  for (const [name, bytes] of Object.entries(roundTrips)) {
    const table = await scanWithEqualityDelete(bytes, 2, TYPED_SCHEMA);
    expect({name, ids: Array.from(table.getChild('id')!.toArray())}).toEqual({name, ids: [1, 3]});
    expectKeptRows(table, [1, 3], [ADJACENT, -1n]);
  }
});

test('Iceberg equality deletes match local timestamps by their Iceberg type', async () => {
  // Iceberg encodes `timestamp` as Avro timestamp-micros with adjust-to-utc false.
  const deleteSchema = [icebergTimestampField('local_ts', 3, false)];
  const deleteFile = encodeAvroLongFixture(deleteSchema, [[DELETED]]);
  for (const bytes of [
    deleteFile,
    await encodeAvro(await parseAvro(deleteFile), {
      type: 'record',
      name: 'EqualityDelete',
      fields: deleteSchema
    })
  ]) {
    expectKeptRows(await scanWithEqualityDelete(bytes, 3, TYPED_SCHEMA), [1, 3], [ADJACENT, -1n]);
  }
});

test('Iceberg equality deletes never match an instant to a local timestamp', async () => {
  // Without an Iceberg type, the Avro instant and the local Parquet column stay distinct.
  const deleteFile = encodeAvroLongFixture(
    [{name: 'local_ts', type: {type: 'long', logicalType: 'timestamp-micros'}}],
    [[DELETED]]
  );
  const untypedSchema = TYPED_SCHEMA.map(({id, name}) => ({id, name}));
  expectKeptRows(
    await scanWithEqualityDelete(deleteFile, 3, untypedSchema),
    [1, 2, 3],
    [ADJACENT, DELETED, -1n]
  );
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {parseAvro, parseAvroInBatches} from '../../src/avro/lib/parsers/parse-avro';
import {encodeAvroLongFixture, getTimestampCounts} from '../timestamp-fixtures';

/** Microsecond counts with sub-millisecond remainders, pre-epoch values, a null and 64-bit limits. */
const MICROSECONDS = [
  1_700_000_000_123_456n,
  null,
  -1n,
  -1_500n,
  -1_000_001n,
  0n,
  9_007_199_254_740_993n,
  -9_223_372_036_854_775_808n,
  9_223_372_036_854_775_807n
];
const TIMESTAMP_MICROS = {type: 'long', logicalType: 'timestamp-micros'};

/** Encodes the shared fixture as an OCF file with one row per block. */
function encodeFixture(): ArrayBuffer {
  return encodeAvroLongFixture(
    [{name: 'time', type: ['null', TIMESTAMP_MICROS]}],
    MICROSECONDS.map(value => [value]),
    1
  );
}

/**
 * Checks the Arrow type, timezone and exact microsecond counts of a column. Avro
 * `timestamp-micros` is an instant, so it reads with timezone UTC.
 */
function expectMicroseconds(
  column: arrow.Vector | null,
  values: (bigint | null)[],
  timezone: string | null = 'UTC'
): void {
  expect(column?.type).toBeInstanceOf(arrow.Timestamp);
  expect((column?.type as arrow.Timestamp).unit).toBe(arrow.TimeUnit.MICROSECOND);
  expect((column?.type as arrow.Timestamp).timezone ?? null).toBe(timezone);
  expect(getTimestampCounts(column!)).toEqual(values);
}

test.each([
  'number',
  'bigint'
] as const)('Avro timestamp-micros round-trips exact microseconds (longType=%s)', async longType => {
  const table = await parseAvro(encodeFixture(), {longType});
  expectMicroseconds(table.getChild('time'), MICROSECONDS);
  // Arrow reads timestamps as epoch milliseconds, keeping the microseconds as a fraction.
  expect(table.getChild('time')!.get(0)).toBe(1_700_000_000_123.456);
  expect(table.getChild('time')!.get(3)).toBe(-1.5);
});

test('Avro timestamp-micros keeps its type and values across batch boundaries', async () => {
  const batches: arrow.Table[] = [];
  for await (const batch of parseAvroInBatches(encodeFixture(), 2)) batches.push(batch);
  expect(batches).toHaveLength(5);
  for (const batch of batches) {
    expect((batch.getChild('time')!.type as arrow.Timestamp).unit).toBe(arrow.TimeUnit.MICROSECOND);
  }
  expectMicroseconds(batches[0].concat(...batches.slice(1)).getChild('time'), MICROSECONDS);
});

/** Schema of the nested fixture: a timestamp in a record, an array and a map. */
const NESTED_SCHEMA = {
  type: 'record',
  name: 'Nested',
  fields: [
    {
      name: 'record',
      type: {type: 'record', name: 'Child', fields: [{name: 'time', type: TIMESTAMP_MICROS}]}
    },
    {name: 'list', type: {type: 'array', items: TIMESTAMP_MICROS}},
    {name: 'map', type: {type: 'map', values: ['null', TIMESTAMP_MICROS]}}
  ]
};

/** Builds the nested fixture table from decoded Avro rows. */
async function createNestedFixture(): Promise<arrow.Table> {
  const {createAvroTable} = await import('../../src/avro/lib/parsers/create-avro-table');
  const map = new Map([
    ['first', -1_500n],
    ['second', null]
  ]);
  return createAvroTable([{record: {time: -1_500n}, list: [1_001n], map}], NESTED_SCHEMA);
}

/** Checks the nested fixture's timestamps by type, timezone and exact counts. */
function expectNestedFixture(table: arrow.Table): void {
  expectMicroseconds(table.getChild('record')!.getChildAt(0), [-1_500n]);
  expectMicroseconds(table.getChild('list')!.getChildAt(0), [1_001n]);
  expectMicroseconds(table.getChild('map')!.getChildAt(0)!.getChildAt(1), [-1_500n, null]);
}

test('Avro timestamp-micros stays exact inside records, arrays, and maps', async () => {
  expectNestedFixture(await createNestedFixture());
});

test('Avro resolves timestamp-micros reader defaults and plain long projections', async () => {
  const readerSchema = {
    type: 'record',
    // Schema resolution matches records by name, so the reader uses the fixture's name.
    name: 'TimestampFixture',
    fields: [
      {name: 'time', type: ['null', 'long']},
      {name: 'added', type: TIMESTAMP_MICROS, default: 1_234_567}
    ]
  };
  const table = await parseAvro(encodeFixture(), {readerSchema});
  expect(table.getChild('time')!.type).toBeInstanceOf(arrow.Float64);
  expect(table.getChild('time')!.get(0)).toBe(1_700_000_000_123_456);
  expectMicroseconds(
    table.getChild('added'),
    MICROSECONDS.map(() => 1_234_567n)
  );
});

test('Avro decodes timestamp-millis, time-micros and local-timestamp-micros', async () => {
  const output = encodeAvroLongFixture(
    [
      {name: 'millis', type: {type: 'long', logicalType: 'timestamp-millis'}},
      {name: 'time', type: {type: 'long', logicalType: 'time-micros'}},
      {name: 'local', type: {type: 'long', logicalType: 'local-timestamp-micros'}}
    ],
    [[1_234n, 42_000n, 1_234_567n]]
  );
  const table = await parseAvro(output);
  expect(table.getChild('millis')!.type).toBeInstanceOf(arrow.TimestampMillisecond);
  expect(table.getChild('millis')!.get(0)).toBe(1_234);
  expect(table.getChild('time')!.type).toBeInstanceOf(arrow.Float64);
  expect(table.getChild('time')!.get(0)).toBe(42_000);
  expectMicroseconds(table.getChild('local'), [1_234_567n], null);
});

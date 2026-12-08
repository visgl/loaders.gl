// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {AvroWriter} from '../../src/avro/avro-writer';
import {parseAvro, parseAvroInBatches} from '../../src/avro/lib/parsers/parse-avro';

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
const SCHEMA = {
  type: 'record',
  name: 'Event',
  fields: [{name: 'time', type: ['null', TIMESTAMP_MICROS]}]
};

/** Builds an Arrow timestamp vector from exact stored counts. */
function makeTimestampVector(
  values: (bigint | null)[],
  type: arrow.Timestamp = new arrow.TimestampMicrosecond()
): arrow.Vector {
  const nullBitmap = new Uint8Array(Math.ceil(values.length / 8));
  values.forEach((value, index) => {
    if (value !== null) nullBitmap[index >> 3] |= 1 << (index & 7);
  });
  return arrow.makeVector(
    arrow.makeData({
      type,
      length: values.length,
      nullCount: values.filter(value => value === null).length,
      nullBitmap,
      data: BigInt64Array.from(values, value => value ?? 0n)
    })
  );
}

/** Reads stored timestamp counts without converting through JavaScript numbers. */
function getTimestampStorage(column: arrow.Vector): (bigint | null)[] {
  return column.data.flatMap(data =>
    Array.from({length: data.length}, (_, index) =>
      data.getValid(index) ? (data.values[index] as bigint) : null
    )
  );
}

/** Encodes the shared fixture as an OCF file with one row per block. */
async function encodeFixture(): Promise<ArrayBuffer> {
  return AvroWriter.encode(new arrow.Table({time: makeTimestampVector(MICROSECONDS)}), {
    avro: {schema: SCHEMA, blockSize: 1}
  });
}

/** Checks the Arrow type and the exact microsecond counts of a column. */
function expectMicroseconds(column: arrow.Vector | null, values: (bigint | null)[]): void {
  expect(column?.type).toBeInstanceOf(arrow.Timestamp);
  expect((column?.type as arrow.Timestamp).unit).toBe(arrow.TimeUnit.MICROSECOND);
  expect(getTimestampStorage(column!)).toEqual(values);
}

test.each([
  'number',
  'bigint'
] as const)('Avro timestamp-micros round-trips exact microseconds (longType=%s)', async longType => {
  const table = await parseAvro(await encodeFixture(), {longType});
  expectMicroseconds(table.getChild('time'), MICROSECONDS);
  // Arrow reads timestamps as epoch milliseconds, keeping the microseconds as a fraction.
  expect(table.getChild('time')!.get(0)).toBe(1_700_000_000_123.456);
  expect(table.getChild('time')!.get(3)).toBe(-1.5);
});

test('Avro timestamp-micros keeps its type and values across batch boundaries', async () => {
  const batches: arrow.Table[] = [];
  for await (const batch of parseAvroInBatches(await encodeFixture(), 2)) batches.push(batch);
  expect(batches).toHaveLength(5);
  for (const batch of batches) {
    expect((batch.getChild('time')!.type as arrow.Timestamp).unit).toBe(arrow.TimeUnit.MICROSECOND);
  }
  expectMicroseconds(batches[0].concat(...batches.slice(1)).getChild('time'), MICROSECONDS);
});

test('Avro timestamp-micros stays exact inside records, arrays, and maps', async () => {
  const {createAvroTable} = await import('../../src/avro/lib/parsers/create-avro-table');
  const map = new Map([
    ['first', -1_500n],
    ['second', null]
  ]);
  const table = createAvroTable([{record: {time: -1_500n}, list: [1_001n], map}], {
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
  });
  expectMicroseconds(table.getChild('record')!.getChildAt(0), [-1_500n]);
  expectMicroseconds(table.getChild('list')!.getChildAt(0), [1_001n]);
  expectMicroseconds(table.getChild('map')!.getChildAt(0)!.getChildAt(1), [-1_500n, null]);
});

test('AvroWriter converts Arrow timestamps inside struct columns', async () => {
  const microseconds = [1_700_000_000_123_456n, -1_500n, null, 0n];
  const milliseconds = [1_700_000_000_123n, -2n, null, 0n];
  const childType = (name: string) => ({name, type: ['null', TIMESTAMP_MICROS]});
  const schema = {
    type: 'record',
    name: 'Outer',
    fields: [
      {
        name: 'record',
        type: [
          'null',
          {
            type: 'record',
            name: 'Inner',
            fields: [
              childType('micros'),
              childType('fromMillis'),
              {name: 'wrapped', type: {type: TIMESTAMP_MICROS}},
              {name: 'label', type: 'string'}
            ]
          }
        ]
      }
    ]
  };
  const micros = makeTimestampVector(microseconds).data[0];
  const wrapped = makeTimestampVector(microseconds.map(value => value ?? 0n)).data[0];
  const fromMillis = makeTimestampVector(milliseconds, new arrow.TimestampMillisecond()).data[0];
  const label = arrow.vectorFromArray(['a', 'b', 'c', 'd'], new arrow.Utf8()).data[0];
  const structType = new arrow.Struct([
    new arrow.Field('micros', micros.type, true),
    new arrow.Field('fromMillis', fromMillis.type, true),
    new arrow.Field('wrapped', wrapped.type, true),
    new arrow.Field('label', new arrow.Utf8(), true)
  ]);
  const record = arrow.makeVector(
    arrow.makeData({
      type: structType,
      length: 4,
      nullCount: 1,
      nullBitmap: Uint8Array.of(0b0111),
      children: [micros, fromMillis, wrapped, label]
    })
  );
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({record}), {avro: {schema}})
  );
  const column = table.getChild('record')!;
  expect([0, 1, 2, 3].map(index => column.isValid(index))).toEqual([true, true, true, false]);
  // The null struct row reads back with null children.
  expectMicroseconds(column.getChild('micros'), [1_700_000_000_123_456n, -1_500n, null, null]);
  expectMicroseconds(column.getChild('fromMillis'), [1_700_000_000_123_000n, -2_000n, null, null]);
  expectMicroseconds(column.getChild('wrapped'), [1_700_000_000_123_456n, -1_500n, 0n, null]);
  expect(Array.from(column.getChild('label')!)).toEqual(['a', 'b', 'c', null]);
});

test('Avro resolves timestamp-micros reader defaults and plain long projections', async () => {
  const readerSchema = {
    type: 'record',
    name: 'Event',
    fields: [
      {name: 'time', type: ['null', 'long']},
      {name: 'added', type: TIMESTAMP_MICROS, default: 1_234_567}
    ]
  };
  const table = await parseAvro(await encodeFixture(), {readerSchema});
  expect(table.getChild('time')!.type).toBeInstanceOf(arrow.Float64);
  expect(table.getChild('time')!.get(0)).toBe(1_700_000_000_123_456);
  expectMicroseconds(
    table.getChild('added'),
    MICROSECONDS.map(() => 1_234_567n)
  );
});

test('AvroWriter converts Arrow timestamps to the units of Avro timestamp types', async () => {
  const values = [1_700_000_000_123_456n, -1_500n, null];
  const schema = {
    type: 'record',
    name: 'Times',
    fields: [
      {name: 'millis', type: ['null', {type: 'long', logicalType: 'timestamp-millis'}]},
      {name: 'micros', type: ['null', TIMESTAMP_MICROS]},
      {name: 'nanos', type: ['null', {type: 'long', logicalType: 'timestamp-nanos'}]},
      {name: 'localMicros', type: ['null', {type: 'long', logicalType: 'local-timestamp-micros'}]},
      {name: 'localNanos', type: ['null', {type: 'long', logicalType: 'local-timestamp-nanos'}]},
      {name: 'fromMillis', type: ['null', TIMESTAMP_MICROS]}
    ]
  };
  const column = makeTimestampVector(values);
  const millisecondColumn = makeTimestampVector(
    [1_700_000_000_123n, -2n, null],
    new arrow.TimestampMillisecond()
  );
  const output = await AvroWriter.encode(
    new arrow.Table({
      millis: column,
      micros: column,
      nanos: column,
      localMicros: column,
      localNanos: column,
      fromMillis: millisecondColumn
    }),
    {avro: {schema}}
  );
  const table = await parseAvro(output, {longType: 'bigint'});

  expect(table.getChild('millis')!.type).toBeInstanceOf(arrow.TimestampMillisecond);
  expect(Array.from(table.getChild('millis')!)).toEqual([1_700_000_000_123, -2, null]);
  expectMicroseconds(table.getChild('micros'), values);
  expect(Array.from(table.getChild('nanos')!)).toEqual([
    1_700_000_000_123_456_000n,
    -1_500_000n,
    null
  ]);
  expect(Array.from(table.getChild('localMicros')!)).toEqual(values);
  expect(Array.from(table.getChild('localNanos')!)).toEqual([
    1_700_000_000_123_456_000n,
    -1_500_000n,
    null
  ]);
  expectMicroseconds(table.getChild('fromMillis'), [1_700_000_000_123_000n, -2_000n, null]);
});

test('Avro keeps timestamp-millis, time-micros and local-timestamp-micros decoding', async () => {
  const schema = {
    type: 'record',
    name: 'Times',
    fields: [
      {name: 'millis', type: {type: 'long', logicalType: 'timestamp-millis'}},
      {name: 'time', type: {type: 'long', logicalType: 'time-micros'}},
      {name: 'local', type: {type: 'long', logicalType: 'local-timestamp-micros'}}
    ]
  };
  const output = await AvroWriter.encode(
    arrow.tableFromArrays({millis: [new Date(1_234)], time: [42_000], local: [1_234_567]}),
    {avro: {schema}}
  );
  const table = await parseAvro(output);
  expect(table.getChild('millis')!.type).toBeInstanceOf(arrow.TimestampMillisecond);
  expect(table.getChild('millis')!.get(0)).toBe(1_234);
  expect(table.getChild('time')!.type).toBeInstanceOf(arrow.Float64);
  expect(table.getChild('time')!.get(0)).toBe(42_000);
  expect(table.getChild('local')!.type).toBeInstanceOf(arrow.Float64);
  expect(table.getChild('local')!.get(0)).toBe(1_234_567);
});

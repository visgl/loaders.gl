// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {AvroWriter} from '../../src/avro/avro-writer';
import {parseAvro, parseAvroInBatches} from '../../src/avro/lib/parsers/parse-avro';
import {
  describeTimestampType,
  getTimestampCounts,
  makeTimestampVector
} from '../timestamp-fixtures';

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

/** Encodes the shared fixture as an OCF file with one row per block. */
async function encodeFixture(): Promise<ArrayBuffer> {
  return AvroWriter.encode(new arrow.Table({time: makeTimestampVector(MICROSECONDS)}), {
    avro: {schema: SCHEMA, blockSize: 1}
  });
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

test('AvroWriter round-trips the nested records, arrays, and maps fixture exactly', async () => {
  const output = await AvroWriter.encode(await createNestedFixture(), {
    avro: {schema: NESTED_SCHEMA}
  });
  expectNestedFixture(await parseAvro(output));
});

test('AvroWriter selects the union branch of a timestamp from its Arrow type', async () => {
  const time = makeTimestampVector([1_001n, 1_000n, null], new arrow.TimestampMicrosecond('UTC'));
  for (const union of [
    [TIMESTAMP_MICROS, 'string'],
    ['null', 'string', TIMESTAMP_MICROS]
  ]) {
    const schema = {type: 'record', name: 'Union', fields: [{name: 'time', type: union}]};
    const values = union.includes('null') ? [1_001n, 1_000n, null] : [1_001n, 1_000n];
    const table = await parseAvro(
      await AvroWriter.encode(new arrow.Table({time: time.slice(0, values.length)}), {
        avro: {schema}
      })
    );
    expect(Array.from(table.getChild('time')!)).toEqual(values);
  }
});

/** Encodes a long as the zigzag varint bytes Avro writes. */
function encodeAvroLong(value: bigint): number[] {
  let zigzag = value >= 0n ? value << 1n : (-value << 1n) - 1n;
  const bytes: number[] = [];
  while (zigzag > 0x7fn) {
    bytes.push(Number(zigzag & 0x7fn) | 0x80);
    zigzag >>= 7n;
  }
  bytes.push(Number(zigzag));
  return bytes;
}

const LOCAL_TIMESTAMP_MICROS = {type: 'long', logicalType: 'local-timestamp-micros'};
const TIMESTAMP_MILLIS = {type: 'long', logicalType: 'timestamp-millis'};
const TIMESTAMP_NANOS = {type: 'long', logicalType: 'timestamp-nanos'};

test.each([
  {
    name: 'an instant skips a local branch',
    union: ['null', LOCAL_TIMESTAMP_MICROS, TIMESTAMP_MICROS],
    type: new arrow.TimestampMicrosecond('UTC'),
    branch: 2,
    count: 1_001n
  },
  {
    name: 'a local value skips an instant branch',
    union: ['null', TIMESTAMP_MICROS, LOCAL_TIMESTAMP_MICROS],
    type: new arrow.TimestampMicrosecond(),
    branch: 2,
    count: 1_001n
  },
  {
    name: 'a local value falls back to an instant branch',
    union: ['null', TIMESTAMP_MICROS, 'string'],
    type: new arrow.TimestampMicrosecond(),
    branch: 1,
    count: 1_001n
  },
  {
    name: 'the same unit comes before a coarser unit',
    union: ['null', TIMESTAMP_MILLIS, TIMESTAMP_MICROS],
    type: new arrow.TimestampMicrosecond('UTC'),
    branch: 2,
    count: 1_001n
  },
  {
    name: 'a finer unit comes before a coarser unit',
    union: ['null', TIMESTAMP_MILLIS, TIMESTAMP_NANOS],
    type: new arrow.TimestampMicrosecond('UTC'),
    branch: 2,
    count: 1_001_000n
  }
])('AvroWriter chooses timestamp union branches by kind and unit: $name', async testCase => {
  const schema = {type: 'record', name: 'Union', fields: [{name: 'time', type: testCase.union}]};
  const output = await AvroWriter.encode(
    new arrow.Table({time: makeTimestampVector([1_001n], testCase.type)}),
    {avro: {schema, encoding: 'raw'}}
  );
  // A raw record holds the union branch index followed by the stored count.
  expect(Array.from(new Uint8Array(output))).toEqual([
    ...encodeAvroLong(BigInt(testCase.branch)),
    ...encodeAvroLong(testCase.count)
  ]);
});

test('AvroWriter rejects scaled timestamps outside the Avro long range', async () => {
  const schema = {
    type: 'record',
    name: 'Nanos',
    fields: [{name: 'time', type: {type: 'long', logicalType: 'timestamp-nanos'}}]
  };
  await expect(
    AvroWriter.encode(new arrow.Table({time: makeTimestampVector([9_223_372_036_854_776n])}), {
      avro: {schema}
    })
  ).rejects.toThrow(
    'AvroWriter cannot convert field "time" from microseconds to nanoseconds: 9223372036854776 overflows an Avro long'
  );
  // The largest count that fits still writes exactly.
  const table = await parseAvro(
    await AvroWriter.encode(
      new arrow.Table({time: makeTimestampVector([9_223_372_036_854_775n])}),
      {
        avro: {schema}
      }
    ),
    {longType: 'bigint'}
  );
  expect(describeTimestampType(table.getChild('time')?.type)).toBe('NANOSECOND UTC');
  expect(getTimestampCounts(table.getChild('time'))).toEqual([9_223_372_036_854_775_000n]);
});

test('AvroWriter narrows timestamp units only when the conversion is exact', async () => {
  const schema = {
    type: 'record',
    name: 'Millis',
    fields: [{name: 'time', type: {type: 'long', logicalType: 'timestamp-millis'}}]
  };
  for (const [count, error] of [
    [-1n, '-1'],
    [1_001n, '1001']
  ] as const) {
    await expect(
      AvroWriter.encode(new arrow.Table({time: makeTimestampVector([count])}), {avro: {schema}})
    ).rejects.toThrow(
      `AvroWriter cannot convert field "time" from microseconds to milliseconds without losing precision: ${error}`
    );
  }
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({time: makeTimestampVector([-2_000n, 1_000n])}), {
      avro: {schema}
    })
  );
  expect(getTimestampCounts(table.getChild('time')!)).toEqual([-2n, 1n]);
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
              {name: 'label', type: 'string'},
              childType('micros'),
              childType('fromMillis'),
              {name: 'wrapped', type: {type: TIMESTAMP_MICROS}}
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

/**
 * Builds one Arrow map chunk with string keys from row entry offsets and a value child. The
 * entries end at the last offset, so keys and values past it belong to no row.
 */
function makeMapData(keys: string[], values: arrow.Data, offsets: number[], valid: boolean[]) {
  const entriesType = new arrow.Struct([
    new arrow.Field('key', new arrow.Utf8(), false),
    new arrow.Field('value', values.type, true)
  ]);
  const entries = arrow.makeData({
    type: entriesType,
    length: offsets[offsets.length - 1],
    children: [arrow.vectorFromArray(keys, new arrow.Utf8()).data[0], values]
  });
  const nullBitmap = new Uint8Array(Math.ceil(valid.length / 8));
  valid.forEach((isValid, index) => {
    if (isValid) nullBitmap[index >> 3] |= 1 << (index & 7);
  });
  return arrow.makeData({
    type: new arrow.Map_(new arrow.Field('entries', entriesType, false)),
    length: valid.length,
    nullCount: valid.filter(isValid => !isValid).length,
    nullBitmap,
    valueOffsets: Int32Array.from(offsets),
    child: entries
  });
}

/** Reads map rows back as plain objects of exact microsecond counts. */
function getMapMicroseconds(column: arrow.Vector): (Record<string, bigint | null> | null)[] {
  return column.data.flatMap(data => {
    const [keyData, valueData] = data.children[0].children;
    const keys = Array.from(arrow.makeVector(keyData));
    const values = getTimestampCounts(arrow.makeVector(valueData));
    return Array.from({length: data.length}, (_, index) => {
      if (!data.getValid(index)) return null;
      const begin = data.valueOffsets[index];
      const entryKeys = keys.slice(begin, data.valueOffsets[index + 1]);
      return Object.fromEntries(entryKeys.map((key, offset) => [key, values[begin + offset]]));
    });
  });
}

test('AvroWriter converts Arrow timestamps inside map columns', async () => {
  const schema = {
    type: 'record',
    name: 'Maps',
    fields: [
      {name: 'micros', type: ['null', {type: 'map', values: ['null', TIMESTAMP_MICROS]}]},
      {name: 'fromMillis', type: {type: 'map', values: TIMESTAMP_MICROS}},
      {
        name: 'record',
        type: {
          type: 'record',
          name: 'Holder',
          fields: [{name: 'map', type: {type: 'map', values: TIMESTAMP_MICROS}}]
        }
      }
    ]
  };
  // Two chunks, the second sliced so its offsets index an unsliced entries child. The table
  // splits the other columns at the same row, so their second chunks are slices too.
  const micros = new arrow.Vector([
    makeMapData(
      ['a', 'b', 'c'],
      makeTimestampVector([1_700_000_000_123_456n, null, -1_500n]).data[0],
      [0, 2, 2, 3],
      [true, false, true]
    ),
    makeMapData(
      ['skipped', 'd'],
      makeTimestampVector([7n, -1_000_001n]).data[0],
      [0, 1, 2],
      [true, true]
    ).slice(1, 1)
  ]);
  const fromMillis = arrow.makeVector(
    makeMapData(
      ['a', 'b', 'c', 'd'],
      makeTimestampVector([1_700_000_000_123n, -2n, 0n, 5n], new arrow.TimestampMillisecond())
        .data[0],
      [0, 1, 2, 3, 4],
      [true, true, true, true]
    )
  );
  const map = makeMapData(
    ['a', 'b', 'c'],
    makeTimestampVector([-1n, 1_001n, 9_007_199_254_740_993n]).data[0],
    [0, 1, 1, 3, 3],
    [true, true, true, true]
  );
  const record = arrow.makeVector(
    arrow.makeData({
      type: new arrow.Struct([new arrow.Field('map', map.type, false)]),
      length: 4,
      children: [map]
    })
  );
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({micros, fromMillis, record}), {avro: {schema}})
  );

  expect(getMapMicroseconds(table.getChild('micros')!)).toEqual([
    {a: 1_700_000_000_123_456n, b: null},
    null,
    {c: -1_500n},
    {d: -1_000_001n}
  ]);
  expect(getMapMicroseconds(table.getChild('fromMillis')!)).toEqual([
    {a: 1_700_000_000_123_000n},
    {b: -2_000n},
    {c: 0n},
    {d: 5_000n}
  ]);
  expect(getMapMicroseconds(table.getChild('record')!.getChild('map')!)).toEqual([
    {a: -1n},
    {},
    {b: 1_001n, c: 9_007_199_254_740_993n},
    {}
  ]);
});

// Arrow allows child data longer than its parent, so each chunk must be read on its own.
test('AvroWriter reads struct chunks whose children are longer than the struct', async () => {
  const makeStructData = (milliseconds: bigint[], length: number) =>
    arrow.makeData({
      type: new arrow.Struct([new arrow.Field('time', new arrow.TimestampMillisecond(), true)]),
      length,
      children: [makeTimestampVector(milliseconds, new arrow.TimestampMillisecond()).data[0]]
    });
  const record = new arrow.Vector([makeStructData([1n, 2n, 99n], 2), makeStructData([3n], 1)]);
  const schema = {
    type: 'record',
    name: 'Outer',
    fields: [
      {
        name: 'record',
        type: {
          type: 'record',
          name: 'Inner',
          fields: [{name: 'time', type: {type: 'long', logicalType: 'timestamp-millis'}}]
        }
      }
    ]
  };
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({record}), {avro: {schema}})
  );
  expect(Array.from(table.getChild('record')!.getChild('time')!)).toEqual([1, 2, 3]);
});

test('AvroWriter reads map chunks whose entries children are longer than the entries', async () => {
  const map = new arrow.Vector([
    makeMapData(
      ['a', 'b', 'unused'],
      makeTimestampVector([1n, 2n, 99n]).data[0],
      [0, 1, 2],
      [true, true]
    ),
    makeMapData(['c'], makeTimestampVector([3n]).data[0], [0, 1], [true])
  ]);
  const schema = {
    type: 'record',
    name: 'Maps',
    fields: [{name: 'map', type: {type: 'map', values: TIMESTAMP_MICROS}}]
  };
  const table = await parseAvro(await AvroWriter.encode(new arrow.Table({map}), {avro: {schema}}));
  expect(getMapMicroseconds(table.getChild('map')!)).toEqual([{a: 1n}, {b: 2n}, {c: 3n}]);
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
  // Every value is a whole number of milliseconds, so each conversion is exact.
  const values = [1_700_000_000_123_000n, -2_000n, null];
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
  const nanoseconds = [1_700_000_000_123_000_000n, -2_000_000n, null];
  expect(describeTimestampType(table.getChild('nanos')?.type)).toBe('NANOSECOND UTC');
  expect(getTimestampCounts(table.getChild('nanos'))).toEqual(nanoseconds);
  expectMicroseconds(table.getChild('localMicros'), values, null);
  expect(describeTimestampType(table.getChild('localNanos')?.type)).toBe('NANOSECOND no timezone');
  expect(getTimestampCounts(table.getChild('localNanos'))).toEqual(nanoseconds);
  expectMicroseconds(table.getChild('fromMillis'), [1_700_000_000_123_000n, -2_000n, null]);
});

test('Avro decodes timestamp-millis, time-micros and local-timestamp-micros', async () => {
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
  expectMicroseconds(table.getChild('local'), [1_234_567n], null);
});

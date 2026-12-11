// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {AvroWriter} from '../../src/avro/avro-writer';
import {parseAvro, parseAvroInBatches} from '../../src/avro/lib/parsers/parse-avro';
import {
  TIMESTAMP_COUNTS,
  describeTimestampType,
  encodeAvroLongFixture,
  getTimestampCounts,
  makeTimestampVector,
  nullableAvroLong
} from '../timestamp-fixtures';

/** Avro fields for one instant and one local microsecond timestamp. */
const INSTANT_FIELDS = [
  {name: 'instant', type: nullableAvroLong('timestamp-micros')},
  {name: 'local', type: nullableAvroLong('local-timestamp-micros')}
];

/** Reads every batch of an Avro file. */
async function readBatches(bytes: ArrayBuffer, batchSize: number): Promise<arrow.Table[]> {
  const batches: arrow.Table[] = [];
  for await (const batch of parseAvroInBatches(bytes, batchSize)) batches.push(batch);
  return batches;
}

/** Reads the items of each list row as exact counts. */
function getListCounts(column: arrow.Vector): ((bigint | null)[] | null)[] {
  return column.data.flatMap(data =>
    Array.from({length: data.length}, (_, row) => {
      if (!data.getValid(row)) return null;
      const items = data.children[0];
      const values: (bigint | null)[] = [];
      for (let index = data.valueOffsets[row]; index < data.valueOffsets[row + 1]; index++) {
        values.push(items.getValid(index) ? (items.values[index] as bigint) : null);
      }
      return values;
    })
  );
}

/** Builds a nullable list vector of timestamps from rows of exact counts. */
function makeTimestampListVector(
  rows: ((bigint | null)[] | null)[],
  type: arrow.Timestamp
): arrow.Vector<arrow.List<arrow.Timestamp>> {
  const items = makeTimestampVector(
    rows.flatMap(row => row ?? []),
    type
  ).data[0];
  const valueOffsets = new Int32Array(rows.length + 1);
  rows.forEach((row, index) => {
    valueOffsets[index + 1] = valueOffsets[index] + (row?.length ?? 0);
  });
  const nullBitmap = new Uint8Array(Math.ceil(rows.length / 8));
  rows.forEach((row, index) => {
    if (row) nullBitmap[index >> 3] |= 1 << (index & 7);
  });
  return arrow.makeVector(
    arrow.makeData({
      type: new arrow.List(new arrow.Field('item', type, true)),
      length: rows.length,
      nullCount: rows.filter(row => !row).length,
      nullBitmap,
      valueOffsets,
      child: items
    })
  );
}

test('Avro chooses timestamp types from the schema, even for empty and all-null files', async () => {
  const files = {
    values: encodeAvroLongFixture(
      INSTANT_FIELDS,
      TIMESTAMP_COUNTS.map(value => [value, value])
    ),
    empty: encodeAvroLongFixture(INSTANT_FIELDS, []),
    allNull: encodeAvroLongFixture(INSTANT_FIELDS, [
      [null, null],
      [null, null]
    ])
  };
  for (const [name, bytes] of Object.entries(files)) {
    const table = await parseAvro(bytes);
    expect(`${name}: ${describeTimestampType(table.getChild('instant')?.type)}`).toBe(
      `${name}: MICROSECOND UTC`
    );
    expect(`${name}: ${describeTimestampType(table.getChild('local')?.type)}`).toBe(
      `${name}: MICROSECOND no timezone`
    );
  }
  const values = await parseAvro(files.values);
  expect(getTimestampCounts(values.getChild('instant'))).toEqual(TIMESTAMP_COUNTS);
  expect(getTimestampCounts(values.getChild('local'))).toEqual(TIMESTAMP_COUNTS);
});

test('Avro keeps timestamp types when the first batch is all null', async () => {
  const counts = [null, null, ...TIMESTAMP_COUNTS];
  const batches = await readBatches(
    encodeAvroLongFixture(
      INSTANT_FIELDS,
      counts.map(value => [value, value])
    ),
    2
  );
  expect(batches.map(batch => describeTimestampType(batch.getChild('instant')?.type))).toEqual(
    batches.map(() => 'MICROSECOND UTC')
  );
  expect(batches.map(batch => describeTimestampType(batch.getChild('local')?.type))).toEqual(
    batches.map(() => 'MICROSECOND no timezone')
  );
  expect(batches.flatMap(batch => getTimestampCounts(batch.getChild('instant')))).toEqual(counts);
});

test('AvroWriter round-trips nullable timestamp lists, maps and records exactly', async () => {
  const instant = new arrow.TimestampMicrosecond('UTC');
  const listRows = [[-1n, null, 9_007_199_254_740_993n], null, [], [9_007_199_254_740_992n]];
  const list = makeTimestampListVector(listRows, instant);
  const recordTime = makeTimestampVector(TIMESTAMP_COUNTS, instant);
  const record = arrow.makeVector(
    arrow.makeData({
      type: new arrow.Struct([
        new arrow.Field('time', instant, true),
        new arrow.Field('times', list.type, true)
      ]),
      length: 4,
      nullCount: 1,
      nullBitmap: Uint8Array.of(0b1011),
      children: [recordTime.data[0], list.data[0]]
    })
  );
  const mapValues = makeTimestampVector([9_007_199_254_740_993n, null, -1n]).data[0];
  const map = arrow.makeVector(
    arrow.makeData({
      type: new arrow.Map_(
        new arrow.Field(
          'entries',
          new arrow.Struct([
            new arrow.Field('key', new arrow.Utf8(), false),
            new arrow.Field('value', mapValues.type, true)
          ]),
          false
        )
      ),
      length: 4,
      nullCount: 1,
      nullBitmap: Uint8Array.of(0b1101),
      valueOffsets: Int32Array.of(0, 2, 2, 2, 3),
      child: arrow.makeData({
        type: new arrow.Struct([
          new arrow.Field('key', new arrow.Utf8(), false),
          new arrow.Field('value', mapValues.type, true)
        ]),
        length: 3,
        children: [arrow.vectorFromArray(['a', 'b', 'c'], new arrow.Utf8()).data[0], mapValues]
      })
    })
  );
  const timestampMicros = {type: 'long', logicalType: 'timestamp-micros'};
  const localMicros = {type: 'long', logicalType: 'local-timestamp-micros'};
  const timestampList = {type: 'array', items: ['null', timestampMicros]};
  const schema = {
    type: 'record',
    name: 'Nested',
    fields: [
      {name: 'list', type: ['null', timestampList]},
      {name: 'map', type: ['null', {type: 'map', values: ['null', localMicros]}]},
      {
        name: 'record',
        type: [
          'null',
          {
            type: 'record',
            name: 'Child',
            fields: [
              {name: 'time', type: ['null', timestampMicros]},
              {name: 'times', type: ['null', timestampList]}
            ]
          }
        ]
      }
    ]
  };
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({list, map, record}), {avro: {schema}})
  );

  expect(describeTimestampType((table.getChild('list')!.type as arrow.List).valueType)).toBe(
    'MICROSECOND UTC'
  );
  expect(getListCounts(table.getChild('list')!)).toEqual(listRows);
  const mapType = table.getChild('map')!.type as arrow.Map_;
  expect(describeTimestampType(mapType.valueType)).toBe('MICROSECOND no timezone');
  expect(
    getTimestampCounts(arrow.makeVector(table.getChild('map')!.data[0].children[0].children[1]))
  ).toEqual([9_007_199_254_740_993n, null, -1n]);
  expect([0, 1, 2, 3].map(index => table.getChild('map')!.isValid(index))).toEqual([
    true,
    false,
    true,
    true
  ]);
  const recordColumn = table.getChild('record')!;
  expect(getTimestampCounts(recordColumn.getChild('time'))).toEqual([
    -1n,
    9_007_199_254_740_992n,
    null,
    null
  ]);
  expect(getListCounts(recordColumn.getChild('times')!)).toEqual([
    listRows[0],
    null,
    null,
    listRows[3]
  ]);
});

test('AvroWriter reads sliced timestamp and list chunks from their offsets', async () => {
  const instant = new arrow.TimestampMicrosecond('UTC');
  const time = makeTimestampVector([7n, ...TIMESTAMP_COUNTS], instant).slice(1);
  const list = makeTimestampListVector(
    [[7n], [-1n], [9_007_199_254_740_992n, 9_007_199_254_740_993n], null, []],
    instant
  ).slice(1);
  expect(time.data[0].offset).toBe(1);
  expect(list.data[0].offset).toBe(1);
  const timestampMicros = {type: 'long', logicalType: 'timestamp-micros'};
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({time, list}), {
      avro: {
        schema: {
          type: 'record',
          name: 'Sliced',
          fields: [
            {name: 'time', type: ['null', timestampMicros]},
            {name: 'list', type: ['null', {type: 'array', items: timestampMicros}]}
          ]
        }
      }
    })
  );
  expect(getTimestampCounts(table.getChild('time'))).toEqual(TIMESTAMP_COUNTS);
  expect(getListCounts(table.getChild('list')!)).toEqual([
    [-1n],
    [9_007_199_254_740_992n, 9_007_199_254_740_993n],
    null,
    []
  ]);
});

test('AvroWriter writes fixed-size timestamp lists as Avro arrays', async () => {
  const instant = new arrow.TimestampMicrosecond('UTC');
  const items = makeTimestampVector(
    [9_007_199_254_740_992n, 9_007_199_254_740_993n, -1n, null, 0n, 0n],
    instant
  ).data[0];
  const pairs = arrow
    .makeVector(
      arrow.makeData({
        type: new arrow.FixedSizeList(2, new arrow.Field('item', instant, true)),
        length: 3,
        nullCount: 1,
        nullBitmap: Uint8Array.of(0b011),
        child: items
      })
    )
    .slice(1);
  const timestampMicros = {type: 'long', logicalType: 'timestamp-micros'};
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({pairs}), {
      avro: {
        schema: {
          type: 'record',
          name: 'Pairs',
          fields: [
            {name: 'pairs', type: ['null', {type: 'array', items: ['null', timestampMicros]}]}
          ]
        }
      }
    })
  );
  expect(getListCounts(table.getChild('pairs')!)).toEqual([[-1n, null], null]);
});

test('AvroWriter writes large timestamp lists from their 64-bit offsets', async () => {
  const instant = new arrow.TimestampMicrosecond('UTC');
  const items = makeTimestampVector([9_007_199_254_740_993n, -1n, 1_001n], instant).data[0];
  const lists = arrow.makeVector(
    arrow.makeData({
      type: new arrow.LargeList(new arrow.Field('item', instant, true)),
      length: 3,
      nullCount: 1,
      nullBitmap: Uint8Array.of(0b101),
      valueOffsets: BigInt64Array.of(0n, 2n, 2n, 3n),
      child: items
    })
  );
  const timestampMicros = {type: 'long', logicalType: 'timestamp-micros'};
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({lists}), {
      avro: {
        schema: {
          type: 'record',
          name: 'Lists',
          fields: [{name: 'lists', type: ['null', {type: 'array', items: timestampMicros}]}]
        }
      }
    })
  );
  expect(getListCounts(table.getChild('lists')!)).toEqual([
    [9_007_199_254_740_993n, -1n],
    null,
    [1_001n]
  ]);
});

test('AvroWriter writes list values of an Arrow union column read with Vector.get()', async () => {
  // An Arrow union column has no exact reader, so its rows come from Vector.get(), which returns
  // a vector for a list row.
  const list = new arrow.List(new arrow.Field('item', new arrow.Int32(), true));
  const type = new arrow.DenseUnion(
    [0, 1],
    [new arrow.Field('text', new arrow.Utf8(), true), new arrow.Field('ids', list, true)]
  );
  const schema = {
    type: 'record',
    name: 'Ids',
    fields: [{name: 'ids', type: ['null', 'string', {type: 'array', items: 'int'}]}]
  };
  const encodeRow = async (value: string | number[]): Promise<number[]> => {
    const builder = arrow.makeBuilder({
      type,
      valueToChildTypeId: (_builder: unknown, item: unknown) => (typeof item === 'string' ? 0 : 1)
    });
    builder.append(value as never);
    const ids = builder.finish().toVector();
    const output = await AvroWriter.encode(new arrow.Table({ids}), {
      avro: {encoding: 'raw', schema}
    });
    return Array.from(new Uint8Array(output));
  };
  // Zigzag varints: branch 1 with the string "a", and branch 2 with one block of the items 1, 2.
  expect(await encodeRow('a')).toEqual([2, 2, 0x61]);
  expect(await encodeRow([1, 2])).toEqual([4, 4, 2, 4, 0]);
});

test('AvroWriter writes list values in multi-branch unions', async () => {
  // A union with several non-null branches picks the array branch from the Arrow list type.
  const table = await parseAvro(
    await AvroWriter.encode(arrow.tableFromJSON([{ids: [1, 2]}, {ids: [3]}]), {
      avro: {
        schema: {
          type: 'record',
          name: 'Ids',
          fields: [{name: 'ids', type: ['null', 'string', {type: 'array', items: 'long'}]}]
        }
      }
    })
  );
  expect(table.toArray().map(row => Array.from(row.ids as Iterable<number>))).toEqual([
    [1, 2],
    [3]
  ]);
});

test('AvroWriter writes an all-null first batch and keeps later counts exact', async () => {
  const instant = new arrow.TimestampMicrosecond('UTC');
  const table = new arrow.Table([
    new arrow.RecordBatch({time: makeTimestampVector([null, null], instant).data[0]}),
    new arrow.RecordBatch({time: makeTimestampVector(TIMESTAMP_COUNTS, instant).data[0]})
  ]);
  const output = await AvroWriter.encode(table, {
    avro: {
      schema: {
        type: 'record',
        name: 'Batches',
        fields: [{name: 'time', type: nullableAvroLong('timestamp-micros')}]
      },
      blockSize: 1
    }
  });
  const batches = await readBatches(output, 2);
  expect(batches.map(batch => describeTimestampType(batch.getChild('time')?.type))).toEqual(
    batches.map(() => 'MICROSECOND UTC')
  );
  expect(batches.flatMap(batch => getTimestampCounts(batch.getChild('time')))).toEqual([
    null,
    null,
    ...TIMESTAMP_COUNTS
  ]);
});

test('AvroWriter rejects timestamp conversions that overflow or lose precision', async () => {
  const instant = new arrow.TimestampMicrosecond('UTC');
  const encode = (column: arrow.Vector, items: unknown) =>
    AvroWriter.encode(
      new arrow.Table({
        events: arrow.makeVector(
          arrow.makeData({
            type: new arrow.Struct([new arrow.Field('times', column.type, true)]),
            length: column.length,
            children: [column.data[0]]
          })
        )
      }),
      {
        avro: {
          schema: {
            type: 'record',
            name: 'Outer',
            fields: [
              {
                name: 'events',
                type: {
                  type: 'record',
                  name: 'Events',
                  fields: [{name: 'times', type: {type: 'array', items}}]
                }
              }
            ]
          }
        }
      }
    );

  await expect(
    encode(makeTimestampListVector([[1_000n, 1_700_000_000_123_456n]], instant), {
      type: 'long',
      logicalType: 'timestamp-millis'
    })
  ).rejects.toThrow(
    'AvroWriter cannot convert field "events.times.items" from microseconds to milliseconds without losing precision: 1700000000123456'
  );
  await expect(
    encode(makeTimestampListVector([[9_300_000_000_000_000n]], instant), {
      type: 'long',
      logicalType: 'timestamp-nanos'
    })
  ).rejects.toThrow(
    'AvroWriter cannot convert field "events.times.items" from microseconds to nanoseconds: 9300000000000000 overflows an Avro long'
  );
  // Whole milliseconds convert exactly.
  const exact = await parseAvro(
    await encode(makeTimestampListVector([[1_000n, -2_000n]], instant), {
      type: 'long',
      logicalType: 'timestamp-millis'
    })
  );
  const times = exact.getChild('events')!.getChild('times')!;
  expect(getListCounts(times)).toEqual([[1n, -2n]]);
});

test('AvroWriter keeps instants and local timestamps apart', async () => {
  const schema = (logicalType: string) => ({
    type: 'record',
    name: 'Times',
    fields: [{name: 'time', type: nullableAvroLong(logicalType)}]
  });
  const instant = makeTimestampVector(TIMESTAMP_COUNTS, new arrow.TimestampMicrosecond('UTC'));
  await expect(
    AvroWriter.encode(new arrow.Table({time: instant}), {
      avro: {schema: schema('local-timestamp-micros')}
    })
  ).rejects.toThrow(
    'AvroWriter cannot write instant field "time" (timezone UTC) as Avro local-timestamp-micros'
  );

  // Without a schema, the timezone decides between instant and local Avro types. Derived
  // fields are not nullable, so these columns hold no nulls.
  const counts = TIMESTAMP_COUNTS.slice(0, 3);
  const derived = await parseAvro(
    await AvroWriter.encode(
      new arrow.Table({
        instant: makeTimestampVector(counts, new arrow.TimestampMicrosecond('UTC')),
        local: makeTimestampVector(counts),
        seconds: makeTimestampVector([-1n, 0n, 1n], new arrow.TimestampSecond('UTC'))
      })
    )
  );
  expect(describeTimestampType(derived.getChild('instant')?.type)).toBe('MICROSECOND UTC');
  expect(describeTimestampType(derived.getChild('local')?.type)).toBe('MICROSECOND no timezone');
  expect(describeTimestampType(derived.getChild('seconds')?.type)).toBe('MILLISECOND UTC');
  expect(getTimestampCounts(derived.getChild('instant'))).toEqual(counts);
  expect(getTimestampCounts(derived.getChild('local'))).toEqual(counts);
  expect(getTimestampCounts(derived.getChild('seconds'))).toEqual([-1_000n, 0n, 1_000n]);

  // Arrow infers Timestamp<MILLISECOND> for dates, which convert exactly to local microseconds.
  const dates = await parseAvro(
    await AvroWriter.encode(arrow.tableFromArrays({time: [new Date(1_234)]}), {
      avro: {schema: schema('local-timestamp-micros')}
    })
  );
  expect(getTimestampCounts(dates.getChild('time'))).toEqual([1_234_000n]);
});

test.each(
  [
    {type: new arrow.TimestampSecond(), unit: 'MILLISECOND', scale: 1_000n},
    {type: new arrow.TimestampSecond('UTC'), unit: 'MILLISECOND', scale: 1_000n},
    {type: new arrow.TimestampMillisecond(), unit: 'MILLISECOND', scale: 1n},
    {type: new arrow.TimestampMillisecond('UTC'), unit: 'MILLISECOND', scale: 1n},
    {type: new arrow.TimestampNanosecond(), unit: 'NANOSECOND', scale: 1n},
    {type: new arrow.TimestampNanosecond('UTC'), unit: 'NANOSECOND', scale: 1n}
  ].map(testCase => ({...testCase, name: describeTimestampType(testCase.type)}))
)('AvroWriter derived schemas read back $name timestamps exactly', async ({type, unit, scale}) => {
  // Avro has no seconds, so second counts are written as exact milliseconds. Derived fields
  // are not nullable, so the column holds no nulls.
  const counts = [-1n, 9_007_199_254_740_993n];
  const table = await parseAvro(
    await AvroWriter.encode(new arrow.Table({time: makeTimestampVector(counts, type)}))
  );
  expect(describeTimestampType(table.getChild('time')?.type)).toBe(
    `${unit} ${type.timezone ?? 'no timezone'}`
  );
  expect(getTimestampCounts(table.getChild('time'))).toEqual(counts.map(count => count * scale));
});

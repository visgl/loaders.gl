// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {AvroWriter} from '../../src/avro/avro-writer';
import {parseAvro, parseAvroInBatches} from '../../src/avro/lib/parsers/parse-avro';
import {
  AVRO_TIMESTAMP_TYPES,
  SLICED_TIMESTAMP_COUNTS,
  TIMESTAMP_COUNTS,
  describeTimestampType,
  encodeAvroLongFixture,
  getTimestampCounts,
  makeSlicedTimestampTable,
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

test.each(AVRO_TIMESTAMP_TYPES)('Avro reads $logicalType as $arrowType with exact counts', async ({
  logicalType,
  arrowType
}) => {
  const table = await parseAvro(
    encodeAvroLongFixture(
      [{name: 'time', type: nullableAvroLong(logicalType)}],
      TIMESTAMP_COUNTS.map(count => [count])
    )
  );
  expect(describeTimestampType(table.getChild('time')?.type)).toBe(arrowType);
  expect(getTimestampCounts(table.getChild('time'))).toEqual(TIMESTAMP_COUNTS);
});

test('Avro reads dates as millisecond timestamps without a timezone', async () => {
  const table = await parseAvro(
    encodeAvroLongFixture(
      [{name: 'day', type: ['null', {type: 'int', logicalType: 'date'}]}],
      [[-1n], [19_000n], [null]]
    )
  );
  expect(describeTimestampType(table.getChild('day')?.type)).toBe('MILLISECOND no timezone');
  expect(getTimestampCounts(table.getChild('day'))).toEqual([
    -86_400_000n,
    1_641_600_000_000n,
    null
  ]);
});

test.each(
  AVRO_TIMESTAMP_TYPES
)('AvroWriter writes Avro-read $logicalType values back with exact counts', async ({
  logicalType,
  arrowType
}) => {
  const fields = [{name: 'time', type: nullableAvroLong(logicalType)}];
  const table = await parseAvro(
    encodeAvroLongFixture(
      fields,
      TIMESTAMP_COUNTS.map(count => [count])
    )
  );
  // The writer takes the schema the reader read, so every unit matches its Arrow column.
  const output = await AvroWriter.encode(table, {
    avro: {schema: {type: 'record', name: 'TimestampFixture', fields: fields as never}}
  });
  const reread = await parseAvro(output);
  expect(describeTimestampType(reread.getChild('time')?.type)).toBe(arrowType);
  expect(getTimestampCounts(reread.getChild('time'))).toEqual(TIMESTAMP_COUNTS);
});

/** Writes one Arrow column with an explicit Avro field type and reads it back. */
async function writeAndReadAvroField(column: arrow.Vector, type: unknown): Promise<arrow.Table> {
  const schema = {type: 'record', name: 'TimestampFixture', fields: [{name: 'time', type}]};
  return await parseAvro(
    await AvroWriter.encode(new arrow.Table({time: column}), {avro: {schema: schema as never}})
  );
}

test('AvroWriter converts a timestamp column of another unit through epoch milliseconds', async () => {
  const time = makeTimestampVector(
    [1_700_000_000_123_000n, -1_000n, null],
    new arrow.TimestampMicrosecond('UTC')
  );
  const table = await writeAndReadAvroField(time, nullableAvroLong('timestamp-millis'));
  expect(describeTimestampType(table.getChild('time')?.type)).toBe('MILLISECOND UTC');
  expect(getTimestampCounts(table.getChild('time'))).toEqual([1_700_000_000_123n, -1n, null]);
});

test('AvroWriter writes exact counts to a wrapped Avro timestamp type', async () => {
  const time = makeTimestampVector(TIMESTAMP_COUNTS, new arrow.TimestampMicrosecond('UTC'));
  const table = await writeAndReadAvroField(time, [
    'null',
    {type: {type: 'long', logicalType: 'timestamp-micros'}}
  ]);
  expect(describeTimestampType(table.getChild('time')?.type)).toBe('MICROSECOND UTC');
  expect(getTimestampCounts(table.getChild('time'))).toEqual(TIMESTAMP_COUNTS);
});

test.each([
  'raw',
  'single-object'
] as const)('AvroWriter %s encoding writes exact same-unit timestamp counts', async encoding => {
  const schema = {
    type: 'record',
    name: 'TimestampFixture',
    fields: [{name: 'time', type: nullableAvroLong('timestamp-micros')}]
  };
  const time = makeTimestampVector([9_007_199_254_740_993n], new arrow.TimestampMicrosecond('UTC'));
  const bytes = await AvroWriter.encode(new arrow.Table({time}), {
    avro: {schema: schema as never, encoding}
  });
  const table = await parseAvro(bytes, {encoding, schema: schema as never});
  expect(getTimestampCounts(table.getChild('time'))).toEqual([9_007_199_254_740_993n]);
});

/** Record schema with one nullable `timestamp-micros` field. */
const MICROS_RECORD_SCHEMA = {
  type: 'record',
  name: 'TimestampFixture',
  fields: [{name: 'time', type: nullableAvroLong('timestamp-micros')}]
};

test('AvroWriter writes same-unit counts from a sliced, chunked column', async () => {
  const table = makeSlicedTimestampTable(new arrow.TimestampMicrosecond('UTC'));
  // The slice keeps an offset in the first chunk and ends in the second.
  expect(table.getChild('time')?.data.map(data => data.offset)).toEqual([1, 0]);
  const bytes = await AvroWriter.encode(table, {avro: {schema: MICROS_RECORD_SCHEMA as never}});
  const reread = await parseAvro(bytes);
  expect(getTimestampCounts(reread.getChild('time'))).toEqual(SLICED_TIMESTAMP_COUNTS);
});

test.each([
  'raw',
  'single-object'
] as const)('AvroWriter %s encoding writes the count of each sliced row', async encoding => {
  const schema = MICROS_RECORD_SCHEMA as never;
  const table = makeSlicedTimestampTable(new arrow.TimestampMicrosecond('UTC'));
  const counts: (bigint | null)[] = [];
  for (let row = 0; row < table.numRows; row++) {
    const bytes = await AvroWriter.encode(table.slice(row, row + 1), {avro: {schema, encoding}});
    counts.push(
      ...getTimestampCounts((await parseAvro(bytes, {encoding, schema})).getChild('time'))
    );
  }
  expect(counts).toEqual(SLICED_TIMESTAMP_COUNTS);
});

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

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {ParquetJSLoaderWithParser as ParquetJSLoader} from '../../../../website/src/alternate-loaders/parquet/parquet-js-loader';
import * as arrow from 'apache-arrow';
import {encode, load} from '@loaders.gl/core';
import {BlobFile} from '@loaders.gl/core/loader-utils';
import {ParquetWriter} from '@loaders.gl/tables/parquet/bundled';
import {ParquetReader} from '../../src/parquet/parquetjs/parser/parquet-reader';
import type {ObjectRowTable} from '@loaders.gl/core/schema';
import {expect, test} from 'vitest';
import {parseAvro} from '../../src/avro/lib/parsers/parse-avro';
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

const TIMESTAMP_NANOS = 1_700_000_000_123_456_789n;
const TIME_NANOS = 43_200_123_456_789n;
const UINT64_MAXIMUM = 18_446_744_073_709_551_615n;
const DECIMAL256_VALUE = 1_234_567_890_123_456_789_012_345_678_901_234_567_890n;

test('ParquetJS logical types round-trip into exact Arrow vectors', async () => {
  const input: ObjectRowTable = {
    shape: 'object-row-table',
    schema: {
      fields: [
        {name: 'unsigned8', type: 'uint8', nullable: false},
        {name: 'unsigned64', type: 'uint64', nullable: false},
        {name: 'timeNanos', type: 'time-nanosecond', nullable: false},
        {name: 'timestampNanos', type: 'timestamp-nanosecond', nullable: false},
        {
          name: 'decimal',
          type: {type: 'decimal', bitWidth: 128, precision: 18, scale: 3},
          nullable: false
        },
        {
          name: 'decimal256',
          type: {type: 'decimal', bitWidth: 256, precision: 40, scale: 0},
          nullable: false
        },
        {name: 'half', type: 'float16', nullable: false},
        {name: 'date', type: 'date-day', nullable: false}
      ],
      metadata: {}
    },
    data: [
      {
        unsigned8: 255,
        unsigned64: UINT64_MAXIMUM,
        timeNanos: TIME_NANOS,
        timestampNanos: TIMESTAMP_NANOS,
        decimal: 12_345.678,
        decimal256: DECIMAL256_VALUE,
        half: 1.0006,
        date: -1
      }
    ]
  };

  const parquetBuffer = await encode(input, ParquetWriter, {worker: false});
  const output = await load(parquetBuffer, ParquetJSLoader, {
    core: {worker: false},
    parquet: {shape: 'arrow'}
  });

  expect(output).toHaveProperty('numRows');
  if (!('numRows' in output)) return;

  const fields = output.schema.fields;
  expect(fields.map(field => field.type.constructor)).toEqual([
    arrow.Uint8,
    arrow.Uint64,
    arrow.TimeNanosecond,
    arrow.TimestampNanosecond,
    arrow.Decimal,
    arrow.Decimal,
    arrow.Float16,
    arrow.DateDay
  ]);
  expect(output.getChild('unsigned8')?.get(0)).toBe(255);
  expect(output.getChild('unsigned64')?.get(0)).toBe(UINT64_MAXIMUM);
  expect(output.getChild('timeNanos')?.data[0].values[0]).toBe(TIME_NANOS);
  expect(output.getChild('timestampNanos')?.data[0].values[0]).toBe(TIMESTAMP_NANOS);
  expect(output.getChild('decimal')?.data[0].values[0]).toBe(12_345_678);
  expect(output.getChild('decimal')?.type).toMatchObject({precision: 18, scale: 3, bitWidth: 128});
  expect(readArrowDecimalValue(output.getChild('decimal256')!, 256)).toBe(DECIMAL256_VALUE);
  expect(output.getChild('decimal256')?.type).toMatchObject({
    precision: 40,
    scale: 0,
    bitWidth: 256
  });
  expect(output.getChild('half')?.get(0)).toBe(1.0009765625);
  expect(output.getChild('date')?.get(0)).toBe(-86_400_000);

  const metadata = await new ParquetReader(new BlobFile(parquetBuffer)).getFileMetadata();
  const timeNanosSchema = metadata.schema.find(field => field.name === 'timeNanos');
  const timestampNanosSchema = metadata.schema.find(field => field.name === 'timestampNanos');
  expect(timeNanosSchema?.logicalType?.TIME?.isAdjustedToUTC).toBe(true);
  expect(timestampNanosSchema?.logicalType?.TIMESTAMP?.isAdjustedToUTC).toBe(true);
});

test('ParquetWriter writes a timestamp with a timezone as it writes one without', async () => {
  const input: ObjectRowTable = {
    shape: 'object-row-table',
    schema: {
      fields: [
        {name: 'instant', type: {type: 'timestamp', unit: 'nanosecond', timezone: 'UTC'}},
        {name: 'local', type: 'timestamp-nanosecond'}
      ],
      metadata: {}
    },
    data: [{instant: TIMESTAMP_NANOS, local: TIMESTAMP_NANOS}]
  };

  const parquetBuffer = await encode(input, ParquetWriter, {worker: false});
  const metadata = await new ParquetReader(new BlobFile(parquetBuffer)).getFileMetadata();
  const {name: _instantName, ...instantSchema} = metadata.schema.find(
    field => field.name === 'instant'
  )!;
  const {name: _localName, ...localSchema} = metadata.schema.find(
    field => field.name === 'local'
  )!;
  expect(instantSchema).toEqual(localSchema);
  expect(instantSchema.logicalType?.TIMESTAMP?.isAdjustedToUTC).toBe(true);

  const output = await load(parquetBuffer, ParquetJSLoader, {
    core: {worker: false},
    parquet: {shape: 'arrow'}
  });
  expect(output).toHaveProperty('numRows');
  if (!('numRows' in output)) return;
  expect(output.getChild('instant')?.data[0].values[0]).toBe(TIMESTAMP_NANOS);
});

/** Writes an Arrow table with ParquetWriter and reads it back as Arrow. */
async function writeAndReadParquet(table: arrow.Table): Promise<arrow.Table> {
  const parquetBuffer = await encode(table, ParquetWriter, {worker: false});
  return (await load(parquetBuffer, ParquetJSLoader, {
    core: {worker: false},
    parquet: {shape: 'arrow'}
  })) as arrow.Table;
}

test.each(AVRO_TIMESTAMP_TYPES)(
  'ParquetWriter writes Avro-read $logicalType values with exact counts',
  async ({logicalType, arrowType}) => {
    const table = await parseAvro(
      encodeAvroLongFixture(
        [{name: 'time', type: nullableAvroLong(logicalType)}],
        TIMESTAMP_COUNTS.map(count => [count])
      )
    );
    const output = await writeAndReadParquet(table);
    // Compare units only: this Parquet reader returns no timezone.
    expect(describeTimestampType(output.getChild('time')?.type).split(' ')[0]).toBe(
      arrowType.split(' ')[0]
    );
    expect(getTimestampCounts(output.getChild('time'))).toEqual(TIMESTAMP_COUNTS);
  }
);

test('ParquetWriter writes Arrow seconds as exact milliseconds', async () => {
  const time = makeTimestampVector([-1n, 1_700_000_000n, null], new arrow.TimestampSecond('UTC'));
  const output = await writeAndReadParquet(new arrow.Table({time}));
  expect(describeTimestampType(output.getChild('time')?.type)).toBe('MILLISECOND no timezone');
  expect(getTimestampCounts(output.getChild('time'))).toEqual([-1_000n, 1_700_000_000_000n, null]);
});

test('ParquetWriter rejects seconds that overflow Int64 milliseconds', async () => {
  const time = makeTimestampVector(
    [9_300_000_000_000_000n, null],
    new arrow.TimestampSecond('UTC')
  );
  await expect(encode(new arrow.Table({time}), ParquetWriter, {worker: false})).rejects.toThrow(
    '9300000000000000 seconds overflow Int64 milliseconds'
  );
});

test('ParquetWriter ignores overflowing seconds in null slots', async () => {
  const time = makeTimestampVector([5n, null, -1n], new arrow.TimestampSecond());
  // A null slot may hold any value, so its count must not fail the write.
  (time.data[0].values as BigInt64Array)[1] = 9_300_000_000_000_000n;
  const output = await writeAndReadParquet(new arrow.Table({time}));
  expect(getTimestampCounts(output.getChild('time'))).toEqual([5_000n, null, -1_000n]);
});

test('ParquetWriter ignores overflowing seconds in null slots of a sliced column', async () => {
  const time = makeTimestampVector([5n, null, -1n], new arrow.TimestampSecond());
  (time.data[0].values as BigInt64Array)[1] = 9_300_000_000_000_000n;
  const output = await writeAndReadParquet(new arrow.Table({time}).slice(1));
  expect(getTimestampCounts(output.getChild('time'))).toEqual([null, -1_000n]);
});

test.each([
  {unit: 'microsecond', type: new arrow.TimestampMicrosecond('UTC'), scale: 1n},
  {unit: 'second', type: new arrow.TimestampSecond('UTC'), scale: 1000n}
])('ParquetWriter writes exact counts from a sliced, chunked $unit column', async ({
  type,
  scale
}) => {
  const output = await writeAndReadParquet(makeSlicedTimestampTable(type));
  expect(getTimestampCounts(output.getChild('time'))).toEqual(
    SLICED_TIMESTAMP_COUNTS.map(count => (count === null ? null : count * scale))
  );
});

test('ParquetWriter writes timestamps inside struct columns as exact counts', async () => {
  // Whole milliseconds: this Parquet reader converts nested timestamps through Date.
  const time = makeTimestampVector(
    [1_700_000_000_123_000n, -2_000n, null],
    new arrow.TimestampMicrosecond('UTC')
  ).data[0];
  const record = arrow.makeVector(
    arrow.makeData({
      type: new arrow.Struct([new arrow.Field('time', time.type, true)]),
      length: 3,
      children: [time]
    })
  );
  const output = await writeAndReadParquet(new arrow.Table({record}));
  expect(getTimestampCounts(output.getChild('record')?.getChildAt(0))).toEqual([
    1_700_000_000_123_000n,
    -2_000n,
    null
  ]);
});

/** Reads one little-endian signed Arrow Decimal128/256 value from its word buffer. */
function readArrowDecimalValue(vector: arrow.Vector, bitWidth: 128 | 256): bigint {
  const words = vector.data[0].values as Uint32Array;
  let unsignedValue = 0n;
  for (let wordIndex = bitWidth / 32 - 1; wordIndex >= 0; wordIndex--) {
    unsignedValue = (unsignedValue << 32n) | BigInt(words[wordIndex]);
  }
  return BigInt.asIntN(bitWidth, unsignedValue);
}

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

/** Reads one little-endian signed Arrow Decimal128/256 value from its word buffer. */
function readArrowDecimalValue(vector: arrow.Vector, bitWidth: 128 | 256): bigint {
  const words = vector.data[0].values as Uint32Array;
  let unsignedValue = 0n;
  for (let wordIndex = bitWidth / 32 - 1; wordIndex >= 0; wordIndex--) {
    unsignedValue = (unsignedValue << 32n) | BigInt(words[wordIndex]);
  }
  return BigInt.asIntN(bitWidth, unsignedValue);
}

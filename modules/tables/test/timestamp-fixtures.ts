// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {ParquetEncoder} from '../src/parquet/parquetjs/encoder/parquet-encoder';
import {ParquetSchema} from '../src/parquet/parquetjs/schema/schema';
import type {SchemaDefinition} from '../src/parquet/parquetjs/schema/declare';

/**
 * Microsecond counts around 2^53: the two large values are adjacent counts that a JavaScript
 * number cannot tell apart, and -1 is one microsecond before the epoch.
 */
export const TIMESTAMP_COUNTS: (bigint | null)[] = [
  -1n,
  9_007_199_254_740_992n,
  9_007_199_254_740_993n,
  null
];

/** Avro field type for a nullable long with a logical type. */
export function nullableAvroLong(logicalType: string): unknown[] {
  return ['null', {type: 'long', logicalType}];
}

/**
 * Encodes rows of nullable longs as an Avro object container file with one block, written by
 * hand from the Avro 1.12 specification so reader tests do not depend on the AvroWriter.
 */
export function encodeAvroLongFixture(
  fields: {name: string; type: unknown}[],
  rows: (bigint | null)[][]
): ArrayBuffer {
  const schema = {type: 'record', name: 'TimestampFixture', fields};
  const sync = new Uint8Array(16).fill(7);
  const bytes: number[] = [0x4f, 0x62, 0x6a, 0x01];
  writeLong(bytes, 1n);
  writeBytes(bytes, new TextEncoder().encode('avro.schema'));
  writeBytes(bytes, new TextEncoder().encode(JSON.stringify(schema)));
  writeLong(bytes, 0n);
  bytes.push(...sync);
  if (rows.length) {
    const block: number[] = [];
    for (const row of rows) {
      fields.forEach((field, index) => {
        const value = row[index];
        if (Array.isArray(field.type)) {
          // Union branch index: 0 is null, 1 is the long.
          writeLong(block, value === null ? 0n : 1n);
        }
        if (value !== null) writeLong(block, value);
      });
    }
    writeLong(bytes, BigInt(rows.length));
    writeLong(bytes, BigInt(block.length));
    bytes.push(...block, ...sync);
  }
  return Uint8Array.from(bytes).buffer;
}

/** Writes an Avro long as a zig-zag variable-length integer. */
function writeLong(bytes: number[], value: bigint): void {
  let zigZag = value >= 0n ? value * 2n : -value * 2n - 1n;
  while (zigZag >= 0x80n) {
    bytes.push(Number(zigZag & 0x7fn) | 0x80);
    zigZag >>= 7n;
  }
  bytes.push(Number(zigZag));
}

/** Writes Avro bytes: a length followed by the bytes. */
function writeBytes(bytes: number[], value: Uint8Array): void {
  writeLong(bytes, BigInt(value.length));
  bytes.push(...value);
}

/** Parquet field definition of an optional INT64 TIMESTAMP(MICROS) column. */
export function parquetTimestampMicros(isAdjustedToUTC: boolean) {
  return {
    type: 'INT64',
    optional: true,
    logicalType: {type: 'TIMESTAMP', unit: 'MICROS', isAdjustedToUTC}
  } as const;
}

/** Writes rows to a Parquet file in memory with the parquetjs encoder. */
export async function encodeParquetFixture(
  schemaDefinition: SchemaDefinition,
  rows: Record<string, unknown>[]
): Promise<ArrayBuffer> {
  const chunks: Uint8Array[] = [];
  const output = {
    write(chunk: Uint8Array, callback: (error?: Error) => void) {
      chunks.push(chunk.slice());
      callback();
    },
    close(callback: (error?: Error) => void) {
      callback();
    }
  };
  const encoder = await ParquetEncoder.openStream(
    new ParquetSchema(schemaDefinition),
    output as never
  );
  for (const row of rows) await encoder.appendRow(row);
  await encoder.close();
  const bytes = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes.buffer;
}

/** Reads stored timestamp counts without converting them through JavaScript numbers. */
export function getTimestampCounts(column: arrow.Vector | null | undefined): (bigint | null)[] {
  if (!column) throw new Error('Missing timestamp column');
  return column.data.flatMap(data =>
    Array.from({length: data.length}, (_, index) =>
      data.getValid(index) ? (data.values[index] as bigint) : null
    )
  );
}

/** Builds an Arrow timestamp vector from exact stored counts. */
export function makeTimestampVector(
  values: (bigint | null)[],
  type: arrow.Timestamp = new arrow.TimestampMicrosecond()
): arrow.Vector<arrow.Timestamp> {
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

/** Describes a timestamp type as its unit and timezone, which tests compare across formats. */
export function describeTimestampType(type: arrow.DataType | undefined): string {
  if (!(type instanceof arrow.Timestamp)) return `not a timestamp: ${String(type)}`;
  return `${arrow.TimeUnit[type.unit]} ${type.timezone ?? 'no timezone'}`;
}

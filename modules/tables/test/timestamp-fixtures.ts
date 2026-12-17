// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';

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

/** Every Avro timestamp logical type, with the Arrow type it reads as. */
export const AVRO_TIMESTAMP_TYPES = [
  {logicalType: 'timestamp-millis', arrowType: 'MILLISECOND UTC'},
  {logicalType: 'timestamp-micros', arrowType: 'MICROSECOND UTC'},
  {logicalType: 'timestamp-nanos', arrowType: 'NANOSECOND UTC'},
  {logicalType: 'local-timestamp-millis', arrowType: 'MILLISECOND no timezone'},
  {logicalType: 'local-timestamp-micros', arrowType: 'MICROSECOND no timezone'},
  {logicalType: 'local-timestamp-nanos', arrowType: 'NANOSECOND no timezone'}
] as const;

/** Avro field type for a nullable long with a logical type. */
export function nullableAvroLong(logicalType: string): unknown[] {
  return ['null', {type: 'long', logicalType}];
}

/**
 * Encodes rows of longs and nullable longs as an Avro object container file, written by hand
 * from the Avro 1.12 specification so reader tests do not depend on the AvroWriter. All rows go
 * in one block unless `rowsPerBlock` splits them.
 */
export function encodeAvroLongFixture(
  fields: {name: string; type: unknown}[],
  rows: (bigint | null)[][],
  rowsPerBlock: number = Math.max(rows.length, 1)
): ArrayBuffer {
  const schema = {type: 'record', name: 'TimestampFixture', fields};
  const sync = new Uint8Array(16).fill(7);
  const bytes: number[] = [0x4f, 0x62, 0x6a, 0x01];
  writeLong(bytes, 1n);
  writeBytes(bytes, new TextEncoder().encode('avro.schema'));
  writeBytes(bytes, new TextEncoder().encode(JSON.stringify(schema)));
  writeLong(bytes, 0n);
  bytes.push(...sync);
  for (let start = 0; start < rows.length; start += rowsPerBlock) {
    const blockRows = rows.slice(start, start + rowsPerBlock);
    const block: number[] = [];
    for (const row of blockRows) {
      fields.forEach((field, index) => {
        const value = row[index];
        if (Array.isArray(field.type)) {
          // Union branch index: 0 is null, 1 is the long.
          writeLong(block, value === null ? 0n : 1n);
        }
        if (value !== null) writeLong(block, value);
      });
    }
    writeLong(bytes, BigInt(blockRows.length));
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

/** Counts of `makeSlicedTimestampTable`: rows 1 to 5 of its two chunks. */
export const SLICED_TIMESTAMP_COUNTS: (bigint | null)[] = [
  null,
  9_007_199_254_740_993n,
  -1n,
  null,
  9_007_199_254_740_992n
];

/**
 * Builds a two-chunk timestamp table and slices it, as `Table.slice` does, so the first chunk
 * keeps a non-zero offset and the rows cross the chunk boundary.
 */
export function makeSlicedTimestampTable(type: arrow.Timestamp): arrow.Table {
  const first = makeTimestampVector([1n, null, 9_007_199_254_740_993n, -1n], type);
  const second = makeTimestampVector([null, 9_007_199_254_740_992n, 7n], type);
  return new arrow.Table({time: first.concat(second)}).slice(1, 6);
}

/** Describes a timestamp type as its unit and timezone, which tests compare across formats. */
export function describeTimestampType(type: arrow.DataType | undefined): string {
  if (!(type instanceof arrow.Timestamp)) return `not a timestamp: ${String(type)}`;
  return `${arrow.TimeUnit[type.unit]} ${type.timezone ?? 'no timezone'}`;
}

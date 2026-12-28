// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  BufferType,
  DataType,
  RecordBatch,
  Schema as ArrowSchema,
  Struct,
  Table as ArrowTable,
  TimeUnit,
  tableToIPC
} from 'apache-arrow';
import type {Data} from 'apache-arrow';
import {encodeArrayBufferToBase64} from '@loaders.gl/core/loader-utils';
import type {ObjectRowTable} from '@loaders.gl/core/schema';
import {isNativeWriterTable} from '../arrow/table-writer-input';
import type {TableWriterInput, TableWriterBatch} from '../arrow/table-writer-input';
import type {WriterWithEncoder} from '@loaders.gl/core/loader-utils';
import {convertArrowToSchema, convertTable, deduceTableSchema} from '@loaders.gl/core/schema-utils';

import {getTimestampStorageType} from '../lib/arrow-timestamp-storage';
import {normalizeParquetOptions} from './lib/utils/normalize-parquet-options';
import {encodeTableToParquetJs} from './lib/encoders/encode-table-to-parquet-js';
import {
  DEFAULT_PARQUET_WRITER_OPTIONS,
  PARQUET_WRITER_METADATA,
  type ParquetWriterOptions
} from './parquet-writer-types';

/** Parquet writer with its encoder loaded. */
export const ParquetWriterWithEncoder = {
  ...PARQUET_WRITER_METADATA,
  /** Encodes a native Arrow table or a schema-bearing row table as Parquet. */
  async encode(input: TableWriterInput, options?: ParquetWriterOptions) {
    const objectRowTable = isNativeWriterTable(input)
      ? {
          shape: 'object-row-table' as const,
          schema: convertArrowToSchema(input.schema),
          data: Array.from(getTimestampCountTable(input), row => row.toJSON())
        }
      : (convertTable(
          {...input, schema: input.schema || deduceTableSchema(input)},
          'object-row-table'
        ) as ObjectRowTable);
    const table = {
      ...objectRowTable,
      schema: {...objectRowTable.schema!, metadata: {...objectRowTable.schema?.metadata}}
    };
    if (isNativeWriterTable(input)) {
      // Avoid nesting an earlier Parquet footer schema during repeated read/write cycles.
      const metadata = new Map(input.schema.metadata);
      metadata.delete('ARROW:schema');
      const schema = new ArrowSchema(
        input.schema.fields,
        metadata,
        input.schema.dictionaries,
        input.schema.metadataVersion
      );
      const schemaBytes = tableToIPC(new ArrowTable(schema), 'stream');
      table.schema.metadata['ARROW:schema'] = encodeArrayBufferToBase64(schemaBytes.slice().buffer);
    }
    return await encodeTableToParquetJs(
      table,
      objectRowTable,
      normalizeParquetOptions(options, DEFAULT_PARQUET_WRITER_OPTIONS)
    );
  }
} as const satisfies WriterWithEncoder<TableWriterInput, TableWriterBatch, ParquetWriterOptions>;

/**
 * Views every timestamp, including nested ones, as its stored Int64 count, so rows carry exact
 * counts in the unit of the Parquet column instead of the epoch milliseconds that `Vector.get()`
 * returns. Parquet has no seconds unit, so seconds widen to milliseconds, as Arrow C++ does.
 */
function getTimestampCountTable(table: ArrowTable): ArrowTable {
  const type = new Struct(table.schema.fields);
  // The storage type of a struct is a struct.
  const storageType = getTimestampStorageType(type) as Struct;
  if (storageType === type) return table;
  const schema = new ArrowSchema(storageType.children, table.schema.metadata);
  return new ArrowTable(
    schema,
    table.batches.map(
      batch =>
        new RecordBatch(schema, getTimestampCountData(batch.data, storageType) as Data<Struct>)
    )
  );
}

/**
 * Views data with its `getTimestampStorageType` type, sharing buffers except for widened seconds.
 */
function getTimestampCountData(data: Data, storageType: DataType): Data {
  if (storageType === data.type) return data;
  const children = data.children.map((child, index) =>
    getTimestampCountData(child, storageType.children[index].type)
  );
  if (DataType.isTimestamp(data.type) && data.type.unit === TimeUnit.SECOND) {
    const buffers = data.buffers;
    buffers[BufferType.DATA] = getMillisecondCounts(data);
    return data.clone(storageType, data.offset, data.length, data.nullCount, buffers, children);
  }
  // Omitted buffers default to the existing ones.
  return data.clone(storageType, data.offset, data.length, data.nullCount, undefined, children);
}

/** Converts second counts to millisecond counts, rejecting counts that overflow Int64. */
function getMillisecondCounts(data: Data): BigInt64Array {
  const seconds = data.values as BigInt64Array;
  const milliseconds = new BigInt64Array(seconds.length);
  for (let index = 0; index < seconds.length; index++) {
    const count = seconds[index] * 1000n;
    if (BigInt.asIntN(64, count) !== count && index < data.length && data.getValid(index)) {
      throw new Error(`ParquetWriter: ${seconds[index]} seconds overflow Int64 milliseconds`);
    }
    milliseconds[index] = BigInt.asIntN(64, count);
  }
  return milliseconds;
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {FileMetaData} from '../../../src/parquet/parquetjs/parquet-thrift';
import {
  decodeFileMetadata,
  serializeThrift
} from '../../../src/parquet/parquetjs/utils/read-utils';
import {readUInt32LE} from '../../../src/parquet/parquetjs/utils/binary-utils';

/** Options for building a trimmed Parquet footer in tests. */
export type TrimParquetFooterOptions = {
  /** Top-level columns to keep. Defaults to every column. */
  columns?: readonly string[];
  /** Remove optional `statistics`, `encoding_stats` and `size_statistics`. Defaults to false. */
  stripStatistics?: boolean;
};

/** Returns the serialized `FileMetaData` bytes (no length or magic) of a complete Parquet file. */
export function getParquetFooterBytes(file: ArrayBuffer): Uint8Array {
  const bytes = new Uint8Array(file);
  const metadataSize = readUInt32LE(bytes, bytes.byteLength - 8);
  return bytes.slice(bytes.byteLength - 8 - metadataSize, bytes.byteLength - 8);
}

/**
 * Re-encodes a Parquet footer that only describes the selected top-level columns, using the
 * package's own Thrift decoder and encoder.
 */
export function trimParquetFooter(
  footer: Uint8Array,
  options: TrimParquetFooterOptions = {}
): Uint8Array {
  const {metadata} = decodeFileMetadata(footer);
  trimParquetFileMetadata(metadata, options);
  return serializeThrift(metadata);
}

/** Trims decoded file metadata in place. */
export function trimParquetFileMetadata(
  metadata: FileMetaData,
  options: TrimParquetFooterOptions = {}
): void {
  const root = metadata.schema[0];
  const keptNames = new Set(options.columns ?? []);
  const keepAll = !options.columns;

  // Walk the depth-first schema list one top-level subtree at a time.
  const keptSchema = [root];
  const keptLeafOrdinals: number[] = [];
  const foundNames = new Set<string>();
  let schemaIndex = 1;
  let leafOrdinal = 0;
  let keptChildren = 0;
  for (let childIndex = 0; childIndex < (root.num_children ?? 0); childIndex++) {
    const subtreeEnd = getSubtreeEnd(metadata, schemaIndex);
    const subtree = metadata.schema.slice(schemaIndex, subtreeEnd);
    const leafCount = subtree.filter(element => !element.num_children).length;
    const keep = keepAll || keptNames.has(subtree[0].name);
    if (keep) {
      foundNames.add(subtree[0].name);
      keptChildren++;
      keptSchema.push(...subtree);
      for (let leaf = 0; leaf < leafCount; leaf++) keptLeafOrdinals.push(leafOrdinal + leaf);
    }
    leafOrdinal += leafCount;
    schemaIndex = subtreeEnd;
  }
  for (const name of keptNames) {
    if (!foundNames.has(name)) throw new Error(`Parquet column not found: ${name}`);
  }
  root.num_children = keptChildren;
  metadata.schema = keptSchema;

  const leafOrdinalMap = new Map(keptLeafOrdinals.map((oldOrdinal, index) => [oldOrdinal, index]));
  if (metadata.column_orders) {
    metadata.column_orders = keptLeafOrdinals.map(ordinal => metadata.column_orders![ordinal]);
  }
  for (const rowGroup of metadata.row_groups) {
    rowGroup.columns = rowGroup.columns.filter(columnChunk =>
      keepAll ? true : keptNames.has(columnChunk.meta_data!.path_in_schema[0])
    );
    if (rowGroup.sorting_columns) {
      const sortingColumns = rowGroup.sorting_columns.filter(column =>
        leafOrdinalMap.has(column.column_idx)
      );
      for (const column of sortingColumns) column.column_idx = leafOrdinalMap.get(column.column_idx)!;
      rowGroup.sorting_columns = sortingColumns.length ? sortingColumns : undefined;
    }
    if (options.stripStatistics) {
      for (const columnChunk of rowGroup.columns) {
        const columnMetadata = columnChunk.meta_data!;
        columnMetadata.statistics = undefined;
        columnMetadata.encoding_stats = undefined;
        columnMetadata.size_statistics = undefined;
      }
    }
  }
}

/** Returns the exclusive end index of the schema subtree that starts at `index`. */
function getSubtreeEnd(metadata: FileMetaData, index: number): number {
  let remaining = 1;
  let cursor = index;
  while (remaining > 0) {
    remaining += (metadata.schema[cursor].num_children ?? 0) - 1;
    cursor++;
  }
  return cursor;
}

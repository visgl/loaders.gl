// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Schema, Table} from 'apache-arrow';
import {SWMMLoader, type SWMMLoaderOptions} from './swmm-loader-types';
import {parseSWMMInp} from './lib/parse-swmm-inp';
import type {SWMMTableName, SWMMTables} from './swmm-types';

/** Tables that carry the CRS in their schema metadata. */
const CRS_TABLE_NAMES: SWMMTableName[] = ['nodes', 'edges', 'subcatchments'];

/** Schema metadata key that holds the CRS. */
const CRS_METADATA_KEY = 'swmm:crs';

/** Returns a copy of the table with the CRS added to the schema metadata. */
function addCRSMetadata(table: Table, crs: string): Table {
  const metadata = new Map(table.schema.metadata);
  metadata.set(CRS_METADATA_KEY, crs);
  const schema = new Schema(table.schema.fields, metadata, table.schema.dictionaries);
  return new Table(schema, table.batches);
}

/** Parses SWMM `.inp` text and applies the loader options. */
function parseSWMMText(text: string, options?: SWMMLoaderOptions): SWMMTables {
  const result = parseSWMMInp(text);
  const crs = options?.swmm?.crs;
  if (!crs) {
    return result;
  }
  return {
    ...result,
    tables: result.tables.map(entry =>
      CRS_TABLE_NAMES.includes(entry.name)
        ? {...entry, table: addCRSMetadata(entry.table, crs)}
        : entry
    )
  };
}

/** Decodes UTF-8 binary input to text. */
function decodeText(data: ArrayBuffer): string {
  return new TextDecoder().decode(data);
}

/** Parser-bearing loader for synchronous and asynchronous SWMM `.inp` parsing. */
export const SWMMLoaderWithParser = {
  ...SWMMLoader,
  parse: async (data: ArrayBuffer, options?: SWMMLoaderOptions) =>
    parseSWMMText(decodeText(data), options),
  parseSync: (data: ArrayBuffer, options?: SWMMLoaderOptions) =>
    parseSWMMText(decodeText(data), options),
  parseTextSync: (data: string, options?: SWMMLoaderOptions) => parseSWMMText(data, options)
};

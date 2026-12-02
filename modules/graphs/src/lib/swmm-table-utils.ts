// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table} from 'apache-arrow';
import type {SWMMOutputTableName, SWMMOutputTables, SWMMTableName, SWMMTables} from '../swmm-types';

/**
 * Returns one named table from the tables that `SWMMLoader` returns for a `.inp` file.
 * @param tables Parsed SWMM input tables.
 * @param name Name of the table, for example `nodes` or `edges`.
 * @throws If the table is absent.
 */
export function getSWMMTable(tables: SWMMTables, name: SWMMTableName): Table {
  const entry = tables.tables.find(candidate => candidate.name === name);
  if (!entry) {
    throw new Error(`SWMM table not found: ${name}`);
  }
  return entry.table;
}

/**
 * Returns one named table from the tables that `SWMMOutputLoader` returns for a `.out` file.
 * @param tables Parsed SWMM output tables.
 * @param name Name of the table, for example `nodeResults` or `times`.
 * @throws If the table is absent.
 */
export function getSWMMOutputTable(tables: SWMMOutputTables, name: SWMMOutputTableName): Table {
  const entry = tables.tables.find(candidate => candidate.name === name);
  if (!entry) {
    throw new Error(`SWMM output table not found: ${name}`);
  }
  return entry.table;
}

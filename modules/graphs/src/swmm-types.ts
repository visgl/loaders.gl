// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type * as arrow from 'apache-arrow';

/** Name of a table that the SWMM `.inp` parser produces. */
export type SWMMTableName =
  | 'nodes'
  | 'edges'
  | 'subcatchments'
  | 'raingages'
  | 'timeseries'
  | 'options'
  | 'unparsed';

/** Named Arrow tables that the SWMM `.inp` parser produces. */
export type SWMMTables = {
  /** Shape tag of a named-table collection. */
  shape: 'tables';
  /** Named tables, in a fixed order. */
  tables: {name: SWMMTableName; table: arrow.Table}[];
};

/** Name of a table that the SWMM binary `.out` parser produces. */
export type SWMMOutputTableName =
  | 'metadata'
  | 'times'
  | 'subcatchmentResults'
  | 'nodeResults'
  | 'linkResults'
  | 'systemResults';

/**
 * Named Arrow tables that the SWMM binary `.out` parser produces.
 * Each result table has one row per object. Each variable is a
 * `FixedSizeList<Float32>` column with one value per reporting period.
 *
 * - Period `t` of a list is row `t` of the `times` table. Both have `periodCount` entries.
 *   Row `t` of `times` is the end of period `t`: the report start date plus `t + 1` report steps.
 * - The `id` column holds the SWMM object name. It joins to the `id` column of the `nodes`,
 *   `edges` and `subcatchments` tables of the `.inp` file. Join by `id`, not by row:
 *   the `.out` file has only the objects that the `[REPORT]` section selects.
 * - The list size is the period count of the run. Tables from two runs with different
 *   period counts have different Arrow list types and cannot be concatenated directly.
 */
export type SWMMOutputTables = {
  /** Shape tag of a named-table collection. */
  shape: 'tables';
  /** Named result tables, in file-section order. */
  tables: {name: SWMMOutputTableName; table: arrow.Table}[];
};

/** Options for the SWMM binary `.out` parser. */
export type SWMMOutputOptions = {
  /**
   * Variables to read per object category. An omitted category reads all variables.
   * Unknown variable names throw an error.
   */
  variables?: {
    /** Subcatchment variables, for example `runoff` or `pollutant:TSS`. */
    subcatchment?: string[];
    /** Node variables, for example `depth` or `flooding`. */
    node?: string[];
    /** Link variables, for example `flow` or `capacity`. */
    link?: string[];
  };
};

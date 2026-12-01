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

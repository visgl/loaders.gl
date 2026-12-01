// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {fetchFile, load} from '@loaders.gl/core';
import {
  getSWMMOutputTable,
  getSWMMTable,
  SWMMLoader,
  SWMMOutputLoader,
  type SWMMOutputTables
} from '@loaders.gl/graphs/swmm';
import type * as arrow from 'apache-arrow';
import proj4 from 'proj4';

/**
 * Coordinate reference system of the model coordinates: NAD83 / UTM zone 14N in US survey feet
 * (EPSG:32164). The City of Sioux Falls Storm map service uses the same system.
 */
export const MODEL_CRS = 'EPSG:32164';

/**
 * proj4 definition of {@link MODEL_CRS} with a NAD83 to WGS84 datum shift.
 * The shift is the inverse of the Esri transformation 108190 `WGS_1984_(ITRF00)_To_NAD_1983`,
 * which the city map service applies when a query asks for `outSR=4326`.
 * Without the shift, the positions move by approximately 1 m.
 */
export const MODEL_CRS_DEFINITION =
  '+proj=utm +zone=14 +ellps=GRS80 +towgs84=-0.9956,1.9013,0.5215,0.025915,0.009426,0.011599,0.00062 +units=us-ft +no_defs';

/** Metres in one US survey foot. The model elevations, depths and sizes are in US survey feet. */
export const METERS_PER_FOOT = 1200 / 3937;

/** A storm scenario of the example model. All scenarios share the same network. */
export type ScenarioName = '2yr' | '10yr';

/** Storm scenarios that the example can show, the main run first. */
export const SCENARIOS: {name: ScenarioName; label: string}[] = [
  {name: '2yr', label: '2-year storm (main)'},
  {name: '10yr', label: '10-year storm'}
];

/** Contents of `terrain.json`: the extent and encoding of `terrain.png`. */
export type TerrainMetadata = {
  /** West, south, east, north in WGS84 degrees. */
  bounds: [number, number, number, number];
  /** Image width in pixels. */
  width: number;
  /** Image height in pixels. */
  height: number;
  /** Elevation encoding of the image pixels. */
  encoding: 'terrarium';
  /** Lowest elevation in the image, in metres (NAVD88). */
  minElevation: number;
  /** Highest elevation in the image, in metres (NAVD88). */
  maxElevation: number;
  /** Description of the elevation source. */
  source: string;
};

/** A SWMM model, its run results and the helpers to place it on a map. */
export type SWMMModel = {
  /** Scenario of the run results. */
  scenario: ScenarioName;
  /** Junctions and outfalls (`nodes` table of the `.inp` file). */
  nodes: arrow.Table;
  /** Conduits (`edges` table of the `.inp` file). */
  edges: arrow.Table;
  /** Subcatchments with polygons (`subcatchments` table of the `.inp` file). */
  subcatchments: arrow.Table;
  /** Run results (all tables of the `.out` file). */
  results: SWMMOutputTables;
  /** Time of each reporting period, in milliseconds since 1970-01-01 UTC. */
  times: number[];
  /** Extent and elevation range of the terrain image. */
  terrain: TerrainMetadata;
  /** Converts model coordinates (US survey feet) to WGS84 longitude and latitude. */
  toLngLat: (x: number, y: number) => [number, number];
};

/** Creates the converter from model coordinates to WGS84 longitude and latitude. */
export function createModelProjection(): (x: number, y: number) => [number, number] {
  const projection = proj4(MODEL_CRS_DEFINITION, 'EPSG:4326');
  return (x: number, y: number) => {
    const [longitude, latitude] = projection.forward([x, y]);
    return [longitude, latitude];
  };
}

/** Adds a slash to the end of a base URL when it has none. */
function getDirectoryUrl(baseUrl: string): string {
  return baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
}

/** Loads `terrain.json`. */
async function loadTerrainMetadata(url: string): Promise<TerrainMetadata> {
  const response = await fetchFile(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }
  return (await response.json()) as TerrainMetadata;
}

/**
 * Loads the example model of one scenario: the `.inp` network, the `.out` results and the
 * terrain metadata.
 * @param baseUrl URL or path of the folder that holds the example data files.
 * @param scenario Storm scenario to load.
 */
export async function loadModel(
  baseUrl: string,
  scenario: ScenarioName = '2yr'
): Promise<SWMMModel> {
  const directoryUrl = getDirectoryUrl(baseUrl);
  const [inputTables, results, terrain] = await Promise.all([
    load(`${directoryUrl}siouxfalls-${scenario}.inp`, SWMMLoader, {
      swmm: {crs: MODEL_CRS}
    }),
    load(`${directoryUrl}siouxfalls-${scenario}.out`, SWMMOutputLoader),
    loadTerrainMetadata(`${directoryUrl}terrain.json`)
  ]);

  const timeColumn = getSWMMOutputTable(results, 'times').getChild('time');
  const times = Array.from({length: timeColumn?.length ?? 0}, (_, index) =>
    Number(timeColumn?.get(index))
  );

  return {
    scenario,
    nodes: getSWMMTable(inputTables, 'nodes'),
    edges: getSWMMTable(inputTables, 'edges'),
    subcatchments: getSWMMTable(inputTables, 'subcatchments'),
    results,
    times,
    terrain,
    toLngLat: createModelProjection()
  };
}

/** Returns the values of a per-period result column for each period, for one row. */
export function getResultSeries(table: arrow.Table, variable: string, row: number): Float32Array {
  const column = table.getChild(variable);
  if (!column) {
    throw new Error(`SWMM result variable not found: ${variable}`);
  }
  // A FixedSizeList value is an Arrow Vector; copy it to a typed array.
  return (column.get(row) as arrow.Vector<arrow.Float32>).toArray() as Float32Array;
}

/**
 * Returns the values of a per-period result column for all rows, as one array.
 * The value of row `row` at period `period` is at index `row * periodCount + period`.
 */
export function getResultValues(table: arrow.Table, variable: string): Float32Array {
  const column = table.getChild(variable);
  if (!column) {
    throw new Error(`SWMM result variable not found: ${variable}`);
  }
  const rows = Array.from({length: table.numRows}, (_, row) =>
    getResultSeries(table, variable, row)
  );
  const periodCount = rows[0]?.length ?? 0;
  const values = new Float32Array(table.numRows * periodCount);
  rows.forEach((series, row) => values.set(series, row * periodCount));
  return values;
}

/** Returns the system rainfall intensity of each period, in inches per hour. */
export function getRainfall(model: SWMMModel): Float32Array {
  return getResultSeries(getSWMMOutputTable(model.results, 'systemResults'), 'rainfall', 0);
}

/** Returns the period in which the system flooding rate is highest. */
export function getPeakFloodingPeriod(model: SWMMModel): number {
  const flooding = getResultSeries(
    getSWMMOutputTable(model.results, 'systemResults'),
    'flooding',
    0
  );
  let peakPeriod = 0;
  for (let period = 1; period < flooding.length; period++) {
    if (flooding[period] > flooding[peakPeriod]) {
      peakPeriod = period;
    }
  }
  return peakPeriod;
}

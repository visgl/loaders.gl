// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright vis.gl contributors

import type {Loader, LoaderOptions} from '@loaders.gl/core/loader-utils';
import type {GeoArrowEncodingPreference} from '@loaders.gl/core/schema';
// import type {MVTOptions} from './lib/types';
import {MVTFormat} from './mvt-format';
import {deserializeMVTWorkerResult, serializeMVTWorkerResult} from './lib/mvt-worker-transport';

// __VERSION__ is injected by babel-plugin-version-inline
// @ts-ignore TS2304: Cannot find name '__VERSION__'.
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'latest';

export type MVTLoaderOptions = LoaderOptions & {
  /** Preferred encoding for Arrow geometry output. */
  geoarrow?: {encodingPreference?: GeoArrowEncodingPreference};
  mvt?: {
    /** Shape of returned data */
    shape?: 'geojson-table' | 'columnar-table' | 'binary-geometry' | 'arrow';
    /** `wgs84`: coordinates in long, lat (`tileIndex` must be provided. `local` coordinates are `0-1` from tile origin */
    coordinates?: 'wgs84' | 'local';
    /** An object containing tile index values (`x`, `y`, `z`) to reproject features' coordinates into WGS84. Mandatory with `wgs84` coordinates option. */
    tileIndex?: {x: number; y: number; z: number};
    /** If provided, stored the layer name of each feature is added to `feature.properties[layerProperty]`. */
    layerProperty?: string | number | null;
    /** Include source-layer provenance outside feature properties for GeoJSON output. */
    sourceLayer?: boolean;
    /** layer filter. If provided, only features belonging to the named layers will be included, otherwise features from all layers are returned. */
    layers?: string[];
    /** Override the URL to the worker bundle (by default loads from unpkg.com) */
    workerUrl?: string;
    /** Preferred encoding for Arrow geometry output. */
    geoarrow?: {encodingPreference?: GeoArrowEncodingPreference};
  };
};

/** Preloads the parser-bearing MVT loader implementation. */
async function preload() {
  const {MVTLoaderWithParser} = await import('./mvt-loader-with-parser');
  return MVTLoaderWithParser;
}

/** Metadata-only loader for the Mapbox Vector Tile format. */
export const MVTLoader = {
  defaultShape: 'arrow',
  supportsNativeArrow: true,
  /** Matches input for source selection. */
  testURL: (url: string): boolean => /\.(?:mvt|pbf)(?:$|[?#])|\{(?:z|x|y|-y)\}/i.test(url),
  fromUrl: true,
  fromBlob: false,
  type: 'mvt',
  ...MVTFormat,
  dataType: null as any,
  batchType: null as never,
  version: VERSION,
  worker: true,
  workerReusable: true,
  workerSourceNode: 'mvt/workers/mvt-worker-node.ts',
  options: {
    mvt: {
      shape: 'arrow',
      coordinates: 'local',
      layerProperty: 'layerName',
      sourceLayer: false,
      layers: undefined!,
      tileIndex: undefined!
    }
  },
  serializeWorkerResult: serializeMVTWorkerResult,
  deserializeWorkerResult: deserializeMVTWorkerResult,
  preload,
  binary: true
} as const satisfies Loader<
  any, // BinaryFeatureCollection | GeoJSONTable | Feature<Geometry, GeoJsonProperties>,
  never,
  MVTLoaderOptions
>;

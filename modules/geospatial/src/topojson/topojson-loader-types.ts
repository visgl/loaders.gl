// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table as ArrowTable} from 'apache-arrow';
import type {Loader, LoaderOptions} from '@loaders.gl/core/loader-utils';
import type {
  GeoArrowEncodingPreference,
  GeoJSONTable,
  ObjectRowTable
} from '@loaders.gl/core/schema';
import {TopoJSONFormat} from './topojson-format';
import {
  DEFAULT_TOPOJSON_MAX_COORDINATES,
  DEFAULT_TOPOJSON_MAX_INPUT_BYTES,
  DEFAULT_TOPOJSON_MAX_NESTING_DEPTH,
  DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES
} from './topojson-limits';

/**
 * Version of the loader. `__VERSION__` is injected by babel-plugin-version-inline.
 */
// @ts-ignore TS2304: Cannot find name '__VERSION__'.
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'latest';

/** Options for `TopoJSONLoader`. */
export type TopoJSONLoaderOptions = LoaderOptions & {
  /** Preferred encoding for Arrow geometry output. */
  geoarrow?: {encodingPreference?: GeoArrowEncodingPreference};
  /** TopoJSON-specific options. */
  topojson?: {
    /** Shape of the returned table. The default is `'arrow'`. */
    shape?: 'arrow' | 'geojson-table' | 'object-row-table';
    /**
     * Names of the topology objects to convert, in output order.
     * When not set, the loader converts all objects.
     */
    objects?: string[];
    /**
     * When set, each feature gets a property with this name that holds the name of its
     * topology object. This value replaces a property with the same name.
     */
    objectNameProperty?: string;
    /**
     * Maximum size of the input, in bytes. For text input, the loader counts characters.
     * The loader stops with an error before it decodes a larger input. The default is 256 MiB.
     */
    maxInputBytes?: number;
    /**
     * Maximum number of coordinate values in the output. A 2D position has two values.
     * Shared arcs can make the output much larger than the input. The default is 50 million.
     */
    maxCoordinates?: number;
    /**
     * Maximum nesting depth of `GeometryCollection` objects and of property values.
     * The default is 64.
     */
    maxNestingDepth?: number;
    /**
     * Maximum number of distinct property names over all features. Each name becomes one table
     * column. The name from `objectNameProperty` counts. The default is 1024.
     */
    maxPropertyNames?: number;
    /**
     * Preferred encoding for Arrow geometry output. The top-level `geoarrow` option has
     * priority over this option.
     */
    geoarrow?: {encodingPreference?: GeoArrowEncodingPreference};
  };
};

/** Preloads the parser-bearing TopoJSON loader implementation. */
async function preloadTopoJSONLoader() {
  const {TopoJSONLoaderWithParser} = await import('@loaders.gl/geospatial/topojson/parser');
  return TopoJSONLoaderWithParser;
}

/** Metadata-only loader for TopoJSON topologies. */
export const TopoJSONLoader = {
  supportsNativeArrow: true,
  defaultShape: 'arrow',
  dataType: null as unknown as ObjectRowTable | GeoJSONTable | ArrowTable,
  batchType: null as never,

  ...TopoJSONFormat,
  version: VERSION,
  options: {
    topojson: {
      shape: 'arrow',
      objects: undefined,
      objectNameProperty: undefined,
      maxInputBytes: DEFAULT_TOPOJSON_MAX_INPUT_BYTES,
      maxCoordinates: DEFAULT_TOPOJSON_MAX_COORDINATES,
      maxNestingDepth: DEFAULT_TOPOJSON_MAX_NESTING_DEPTH,
      maxPropertyNames: DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES
    }
  },
  preload: preloadTopoJSONLoader
} as const satisfies Loader<
  ObjectRowTable | GeoJSONTable | ArrowTable,
  never,
  TopoJSONLoaderOptions
>;

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {TileGrid, TileGridMatrix} from '@loaders.gl/core/loader-utils';
import {validateTileGrid} from '@loaders.gl/core/loader-utils/tile-grid';
import {getCRSAuthorityAxisOrder, type ReadonlyCRSDefinition} from '@math.gl/geospatial/crs';
import {
  getServiceCRSAbbreviatedAxisOrder,
  getServiceCRSAxisOrder,
  hasWestingAndSouthingAxes,
  type ServiceCRSAxisOrder
} from '../../../crs-utils';
import {
  createTileGrid,
  createTileGridMatrix,
  getMetersPerUnit,
  getScaleDenominatorResolution,
  validateMetersPerUnit
} from '../../tile-grid';

/**
 * A CRS reference in an OGC TileMatrixSet 2.0 document: a URI or URN string, or an object with a
 * `uri`. Embedded WKT and PROJJSON definitions can accompany the identifier.
 */
export type OGCTileMatrixSetCRS = string | {uri?: string; wkt?: unknown; referenceSystem?: unknown};

/** One tile matrix of an OGC TileMatrixSet 2.0 document (OGC 17-083r4). */
export type OGCTileMatrix = {
  /** Matrix identifier used in tile requests. */
  id: string;
  /** Scale denominator, using the OGC 0.28 mm pixel. */
  scaleDenominator?: number;
  /** CRS units per pixel; preferred over `scaleDenominator` when present. */
  cellSize?: number;
  /** Matrix corner that `pointOfOrigin` locates; defaults to top-left. */
  cornerOfOrigin?: 'topLeft' | 'bottomLeft';
  /** Origin in the CRS axis order given by `orderedAxes`. */
  pointOfOrigin?: number[];
  /** Tile width in pixels. */
  tileWidth?: number;
  /** Tile height in pixels. */
  tileHeight?: number;
  /** Matrix width in tiles. */
  matrixWidth?: number;
  /** Matrix height in tiles. */
  matrixHeight?: number;
  /** Coalesced row bands in native row numbering; complete geometry validates their bounds. */
  variableMatrixWidths?: readonly import('@math.gl/geospatial/tiles').VariableMatrixWidth[];
};

/** An OGC TileMatrixSet 2.0 JSON document (OGC 17-083r4). */
export type OGCTileMatrixSet = {
  /** Tile matrix set identifier, such as `WebMercatorQuad`. */
  id?: string;
  /** Human-readable title. */
  title?: string;
  /** Registry URI of a well-known tile matrix set. */
  uri?: string;
  /** Coordinate reference system of every matrix. */
  crs?: OGCTileMatrixSetCRS;
  /** CRS axis names in the order used by `pointOfOrigin`, such as `['Lat', 'Lon']`. */
  orderedAxes?: string[];
  /** Tile matrices, ordered from coarsest to finest. */
  tileMatrices: OGCTileMatrix[];
};

/** Options for converting an OGC TileMatrixSet to a tile grid. */
export type OGCTileMatrixSetOptions = {
  /**
   * Length of one CRS unit in meters, used to convert scale denominators of matrices without a
   * `cellSize`. CRS84, the built-in EPSG geographic CRSs and Web Mercator use their built-in units.
   */
  metersPerUnit?: number | null;
  /**
   * Overrides the tuple order from `orderedAxes`, the embedded definition or the CRS identifier.
   * Westing and southing signs still follow the native CRS.
   */
  axisOrder?: ServiceCRSAxisOrder;
};

/**
 * Converts an OGC TileMatrixSet 2.0 JSON document to the shared tile-grid shape. Origins are
 * returned in XY order with their `cornerOfOrigin`; `cellSize` is used when present, and a scale
 * denominator is converted only when the CRS unit is known. For known EPSG westing/southing
 * CRSs, XY is east-positive and north-positive. Negate both coordinates to recover native
 * westing and southing, then apply the CRS tuple order.
 */
export function convertOGCTileMatrixSetToTileGrid(
  tileMatrixSet: OGCTileMatrixSet,
  options: OGCTileMatrixSetOptions = {}
): TileGrid {
  if (!Array.isArray(tileMatrixSet?.tileMatrices)) {
    throw new Error('OGC TileMatrixSet requires a tileMatrices array');
  }
  validateMetersPerUnit(options.metersPerUnit, 'OGC TileMatrixSet');
  const crs = getCRSIdentifier(tileMatrixSet.crs);
  const crsDefinition = getEmbeddedCRSDefinition(tileMatrixSet.crs);
  const metersPerUnit = getMetersPerUnit(crs, options.metersPerUnit);
  const swapAxes =
    (options.axisOrder || getAxisOrder(tileMatrixSet.orderedAxes, crs, crsDefinition)) === 'yx';
  const reverseAxes = hasWestingAndSouthingAxes(crs);
  const matrices = tileMatrixSet.tileMatrices.map(matrix =>
    toTileGridMatrix(matrix, swapAxes, reverseAxes, metersPerUnit)
  );
  if (new Set(matrices.map(matrix => matrix.id)).size !== matrices.length) {
    throw new Error('OGC TileMatrixSet requires unique tile matrix identifiers');
  }
  const grid = createTileGrid(crs, matrices);
  if (reverseAxes) grid.nativeAxesWestingSouthing = true;
  if (crsDefinition !== undefined) grid.crsDefinition = crsDefinition;
  if (matrices.some(matrix => matrix.variableMatrixWidths?.length)) validateTileGrid(grid);
  return grid;
}

/** Converts one tile matrix, keeping only the fields the document provides. */
function toTileGridMatrix(
  matrix: OGCTileMatrix,
  swapAxes: boolean,
  reverseAxes: boolean,
  metersPerUnit: number | undefined
): TileGridMatrix {
  if (typeof matrix?.id !== 'string' || !matrix.id) {
    throw new Error('OGC TileMatrixSet tile matrices require a string id');
  }
  if (matrix.variableMatrixWidths !== undefined && !Array.isArray(matrix.variableMatrixWidths)) {
    throw new Error('OGC TileMatrixSet variableMatrixWidths require an array');
  }
  if (
    matrix.cellSize !== undefined &&
    (!Number.isFinite(matrix.cellSize) || matrix.cellSize <= 0)
  ) {
    throw new Error('OGC TileMatrixSet cellSize must be a positive finite number');
  }
  if (
    matrix.cornerOfOrigin !== undefined &&
    !['topleft', 'bottomleft'].includes(String(matrix.cornerOfOrigin).toLowerCase())
  ) {
    throw new Error('OGC TileMatrixSet cornerOfOrigin must be topLeft or bottomLeft');
  }
  if ((matrix.matrixWidth === undefined) !== (matrix.matrixHeight === undefined)) {
    throw new Error(
      'OGC TileMatrixSet matrix dimensions require both matrixWidth and matrixHeight'
    );
  }
  return createTileGridMatrix({
    id: matrix.id,
    resolution:
      Number.isFinite(matrix.cellSize) && matrix.cellSize! > 0
        ? matrix.cellSize
        : getScaleDenominatorResolution(matrix.scaleDenominator, metersPerUnit),
    point: matrix.pointOfOrigin,
    swapAxes,
    reverseAxes,
    cornerOfOrigin: matrix.cornerOfOrigin,
    tileWidth: matrix.tileWidth,
    tileHeight: matrix.tileHeight,
    matrixWidth: matrix.matrixWidth,
    matrixHeight: matrix.matrixHeight,
    variableMatrixWidths: matrix.variableMatrixWidths
  });
}

/** Returns the CRS URI or URN, or undefined for an embedded definition. */
function getCRSIdentifier(crs: OGCTileMatrixSetCRS | undefined): string | undefined {
  if (typeof crs === 'string') return crs;
  return typeof crs?.uri === 'string' ? crs.uri : undefined;
}

/** Reads an embedded WKT or PROJJSON definition without replacing the service identifier. */
function getEmbeddedCRSDefinition(
  crs: OGCTileMatrixSetCRS | undefined
): ReadonlyCRSDefinition | undefined {
  if (!crs || typeof crs !== 'object') return undefined;
  if (typeof crs.wkt === 'string' && crs.wkt.trim()) return crs.wkt;
  for (const definition of [crs.wkt, crs.referenceSystem]) {
    if (
      definition &&
      typeof definition === 'object' &&
      'type' in definition &&
      typeof definition.type === 'string' &&
      !Array.isArray(definition)
    ) {
      return definition as ReadonlyCRSDefinition;
    }
  }
  return undefined;
}

/**
 * First-axis names that put the north-south coordinate first, e.g. `Lat`, `Geodetic_latitude`,
 * `φ`, `N`. Unless the CRS defines the abbreviation differently, `Y` is read as north-south.
 */
const Y_FIRST_AXIS_NAME =
  /^(geodetic[\s_]+)?(lat|latitude|n|north|northing|s|south|southing|y|φ)(?![a-z])/i;

/**
 * Returns the axis order of `pointOfOrigin`. Declared `orderedAxes` win: a first axis naming
 * latitude, northing or southing means the point is written Y first. Axis abbreviations use the
 * CRS meaning when known. Without declared axes, try the embedded definition first and then
 * the shared service rule for the identifier.
 */
function getAxisOrder(
  orderedAxes: string[] | undefined,
  crs: string | undefined,
  crsDefinition?: ReadonlyCRSDefinition
): ServiceCRSAxisOrder {
  const firstAxis = orderedAxes?.[0];
  if (typeof firstAxis === 'string') {
    const axisName = firstAxis.trim();
    return (
      getServiceCRSAbbreviatedAxisOrder(crs, axisName) ??
      (Y_FIRST_AXIS_NAME.test(axisName) ? 'yx' : 'xy')
    );
  }
  return (crsDefinition && getCRSAuthorityAxisOrder(crsDefinition)) || getServiceCRSAxisOrder(crs);
}

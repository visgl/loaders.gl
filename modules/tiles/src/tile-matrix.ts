// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  getTileBounds,
  getTileIndex,
  getTileRanges,
  selectTileMatrix
} from '@math.gl/geospatial/tiles';
import type {TileMatrixBounds, TileMatrixLimits, TileMatrixSet} from '@math.gl/geospatial/tiles';
import type {NonGeoBoundingBox, TileIndex} from './tileset-2d/types';
import {resolveTileGridTile, validateTileGrid} from '@loaders.gl/core/loader-utils/tile-grid';
import type {Tileset2DAdapter, Tileset2DTraversalContext} from './tileset-2d/adapter';
import {
  getTileMatrixCullBoundingBox,
  getTileMatrixCullProjection
} from './tile-matrix-cull-bounding-box';
import type {GetTileDataParameters} from '@loaders.gl/core/loader-utils';

/** Renderer-independent view frame, already expressed in the grid's canonical X/Y coordinates. */
export type TileMatrixViewFrame = {
  /** Exact grid CRS identifier; no identifier equivalence or reprojection is inferred. */
  crs: string;
  /** Ordered finite [minimumX, minimumY, maximumX, maximumY] extent in grid coordinates. */
  extent: TileMatrixBounds;
  /** Positive coordinate units per pixel; both axes must meet this target. */
  resolution: number;
};

/** The geometry and coverage subset of TileGrid needed for selection. */
export type TileMatrixSelectionGrid = {
  /** Complete native geometry; absence is rejected rather than inferred from partial fields. */
  tileMatrixSet?: TileMatrixSet;
  /** Optional inclusive per-matrix coverage; an empty list means no available tiles. */
  limits?: readonly (TileMatrixLimits & {
    /** Native matrix identifier addressed by this coverage rectangle. */
    tileMatrix: string;
  })[];
};

/** A native tile request; its Cartesian bbox stays in crs, including for geographic grids. */
export type TileMatrixTile = {
  /** Native column/row and compatibility z equal to the selected matrix's array position. */
  index: TileIndex;
  /** Stable source/grid-scoped identifier, independent of numeric z or matrix ordering. */
  id: string;
  /** Required native matrix identifier; numeric index.z is not a substitute. */
  tileMatrix: string;
  /** Cartesian native-coordinate bounds, with no automatic geographic reinterpretation. */
  bbox: NonGeoBoundingBox;
  /** Native CRS of bbox; this is not necessarily a longitude/latitude bounding box. */
  crs: string;
  /** The selected level's logical width and height in pixels. */
  tileSize: readonly [number, number];
};

/** Resource budget for an eager fixed-frame selection. */
export type TileMatrixSelectionOptions = {
  /** Maximum tiles returned, default 4096. Oversized selections throw before allocation. */
  maximumTileCount?: number;
};

/**
 * Selects regular or coalesced-grid tiles for an explicit native-CRS frame, with source coverage applied.
 * Uses math.gl's coarsest level meeting the target, or its finest available fallback. z is the
 * matrix's array index for compatibility; tileMatrix is authoritative. Cache ids encode the CRS,
 * native matrix id and column/row, and are scoped to this source/grid, not globally unique.
 * Returns an empty array outside the grid or available coverage. Partial geometry, mismatched CRS identifiers and invalid coverage reject rather than approximating XYZ.
 * This does not infer parents, transform a viewport, reproject content or configure a renderer.
 */
export function selectTileMatrixTiles(
  grid: TileMatrixSelectionGrid,
  frame: TileMatrixViewFrame,
  options: TileMatrixSelectionOptions = {}
): TileMatrixTile[] {
  const {matrixSet, maximumTileCount} = validateTileMatrixSelection(grid, frame, options);
  const selectedMatrix = selectTileMatrix(matrixSet, frame.resolution);
  const coverage = new Map<string, NonNullable<TileMatrixSelectionGrid['limits']>[number]>();
  for (const limit of grid.limits ?? []) {
    coverage.set(limit.tileMatrix, limit);
  }
  if (!selectedMatrix || (grid.limits !== undefined && !coverage.has(selectedMatrix.id))) return [];
  const ranges = getTileRanges(selectedMatrix, frame.extent, coverage.get(selectedMatrix.id));
  let tileCount = 0;
  for (const range of ranges) {
    const width = (range.maxTileColumn - range.minTileColumn) / range.columnStep + 1;
    const height = range.maxTileRow - range.minTileRow + 1;
    if (width > (maximumTileCount - tileCount) / height)
      throw new RangeError('Tile selection exceeds maximumTileCount.');
    tileCount += width * height;
  }
  const matrixIndex = matrixSet.matrices.indexOf(selectedMatrix);
  const tiles: TileMatrixTile[] = [];
  for (const range of ranges) {
    for (let row = range.minTileRow; row <= range.maxTileRow; row++) {
      for (
        let column = range.minTileColumn;
        column <= range.maxTileColumn;
        column += range.columnStep
      ) {
        const [left, bottom, right, top] = getTileBounds(selectedMatrix, column, row);
        tiles.push({
          index: {x: column, y: row, z: matrixIndex},
          tileMatrix: selectedMatrix.id,
          id: JSON.stringify([matrixSet.crs, selectedMatrix.id, column, row]),
          bbox: {left, bottom, right, top},
          crs: matrixSet.crs,
          tileSize: [selectedMatrix.tileSize[0], selectedMatrix.tileSize[1]]
        } satisfies TileMatrixTile & GetTileDataParameters);
      }
    }
  }
  return tiles;
}

/** Validates selection inputs before clipping or restricting levels, without mutating them. */
function validateTileMatrixSelection(
  grid: TileMatrixSelectionGrid,
  frame: TileMatrixViewFrame,
  options: TileMatrixSelectionOptions
): {matrixSet: TileMatrixSet; maximumTileCount: number} {
  const matrixSet = grid.tileMatrixSet;
  if (!matrixSet || !matrixSet.crs || frame.crs !== matrixSet.crs) {
    throw new Error('Tile selection requires complete geometry and a frame in the exact grid CRS.');
  }
  validateTileMatrixExtent(frame.extent);
  if (!Number.isFinite(frame.resolution) || frame.resolution <= 0) {
    throw new RangeError('Tile frame resolution must be positive and finite.');
  }
  const maximumTileCount = options.maximumTileCount ?? 4096;
  if (!Number.isSafeInteger(maximumTileCount) || maximumTileCount < 0) {
    throw new RangeError('maximumTileCount must be a nonnegative safe integer.');
  }
  validateTileGrid(grid);
  return {matrixSet, maximumTileCount};
}

/** Validates a native X/Y extent, including the zero-area point-query case. */
function validateTileMatrixExtent(extent: readonly number[]): void {
  if (
    !Array.isArray(extent) ||
    extent.length !== 4 ||
    !Array.from(extent).every(Number.isFinite) ||
    extent[0] > extent[2] ||
    extent[1] > extent[3]
  ) {
    throw new RangeError('Tile frame extent must be finite and ordered.');
  }
}

/** A no-op 4x4 model transform; frames already describe coordinates in the native grid CRS. */
function isIdentityTileMatrixTransform(matrix: readonly number[]): boolean {
  return (
    matrix.length === 16 &&
    Array.from(matrix).every((value, index) => value === (index % 5 === 0 ? 1 : 0))
  );
}

/** Clips one frame against an explicit native extent without inventing overlap at a touched edge. */
function clipTileMatrixFrame(
  frame: TileMatrixViewFrame,
  extent: readonly number[]
): TileMatrixViewFrame | null {
  validateTileMatrixExtent(extent);
  const clipped: TileMatrixBounds = [
    Math.max(frame.extent[0], extent[0]),
    Math.max(frame.extent[1], extent[1]),
    Math.min(frame.extent[2], extent[2]),
    Math.min(frame.extent[3], extent[3])
  ];
  for (let axis = 0; axis < 2; axis++) {
    if (
      clipped[axis] > clipped[axis + 2] ||
      (clipped[axis] === clipped[axis + 2] &&
        frame.extent[axis] !== frame.extent[axis + 2] &&
        extent[axis] !== extent[axis + 2])
    )
      return null;
  }
  return {...frame, extent: clipped};
}

/** Options for an explicit native-frame Tileset2D traversal adapter. */
export type TileMatrixTileset2DAdapterOptions = TileMatrixSelectionOptions & {
  /**
   * Caller-owned content namespace. Change it when source, grid geometry or content dimensions
   * change; identical values intentionally share cache identity within a tileset.
   */
  cacheNamespace: string;
  /**
   * Behavior below minZoom when no explicit traversal extent limits tile requests.
   * 'clamp' selects the minimum allowed level (default). 'skip' returns no tiles.
   */
  underzoom?: 'clamp' | 'skip';
  /**
   * Converts a position in the grid CRS to [longitude, latitude] for tile outlines and culling
   * bounds. Supply a synchronous converter, for example `converter.WGS84.to` from a math.gl CRS
   * descriptor. It must be continuous and one-to-one on each tile. Return null where it fails;
   * the adapter then gives no outline or culling bounds for that tile. The culling bounds hook
   * also treats a thrown error as a failure.
   */
  toLngLat?: (position: readonly [number, number]) => [number, number] | number[] | null;
};

/**
 * Adapts complete TileMatrix geometry to the shared Tileset2D cache using native-CRS frames.
 * `z` is the level from coarse to fine, ordered by descending horizontal resolution with ties
 * in source order. `minZoom` and `maxZoom` use these ranks. `tileMatrix` is the native ID.
 * A tile's parent is the available tile at the next coarser level that contains its center.
 * The caller supplies viewport conversion and a namespace covering source identity, grid version
 * and content dimensions.
 * Treat grid metadata as immutable for the lifetime of this adapter; replace the adapter and
 * namespace when the grid or content changes. This does not configure a deck.gl renderer.
 */
export function createTileMatrixTileset2DAdapter(
  grid: TileMatrixSelectionGrid,
  options: TileMatrixTileset2DAdapterOptions
): Tileset2DAdapter<TileMatrixViewFrame> {
  if (!grid.tileMatrixSet) throw new Error('TileMatrix traversal requires complete geometry.');
  validateTileGrid(grid);
  const {cacheNamespace, maximumTileCount, toLngLat} = options;
  if (typeof cacheNamespace !== 'string' || !cacheNamespace.trim()) {
    throw new RangeError('TileMatrix traversal requires a nonempty cache namespace.');
  }
  if (toLngLat !== undefined && typeof toLngLat !== 'function') {
    throw new TypeError('TileMatrix traversal requires toLngLat to be a function.');
  }
  const matrixSet = grid.tileMatrixSet;
  const levels = [...matrixSet.matrices].sort(
    (first, second) => second.resolution - first.resolution
  );
  const rankById = new Map(levels.map((matrix, rank) => [matrix.id, rank]));
  /** Resolves coverage and native identity, including canonical coalesced aliases. */
  function resolveMatrixIndex(index: TileIndex) {
    if (!index.tileMatrix)
      throw new RangeError('TileMatrix traversal requires a native matrix ID.');
    const rank = rankById.get(index.tileMatrix);
    if (rank === undefined) throw new RangeError(`Unknown tile matrix "${index.tileMatrix}"`);
    const resolved = resolveTileGridTile(grid, {...index, tileMatrix: index.tileMatrix});
    if (!resolved) throw new RangeError('Tile is outside the matrix or advertised coverage.');
    return {matrix: levels[rank], rank, resolved};
  }
  const adapter: Tileset2DAdapter<TileMatrixViewFrame> = {
    useSourceExtent: false,
    validateExtent: validateTileMatrixExtent,
    getTileIndices: (context: Tileset2DTraversalContext<TileMatrixViewFrame>) => {
      validateTileMatrixSelection(grid, context.viewState, {maximumTileCount});
      if (context.zRange != null)
        throw new Error(
          'TileMatrix traversal requires an elevation-aware native frame; zRange is not supported.'
        );
      for (const transform of [context.modelMatrix, context.modelMatrixInverse]) {
        if (transform && !isIdentityTileMatrixTransform(transform)) {
          throw new Error(
            'TileMatrix traversal requires an already-transformed native frame; model matrices are not supported.'
          );
        }
      }
      const zoomOffset = context.zoomOffset ?? 0;
      if (!Number.isInteger(zoomOffset)) throw new RangeError('zoomOffset must be an integer.');
      const resolution = context.viewState.resolution / 2 ** zoomOffset;
      if (!Number.isFinite(resolution) || resolution <= 0)
        throw new RangeError('zoomOffset produces an invalid frame resolution.');
      for (const level of [context.minZoom, context.maxZoom]) {
        if (level !== undefined && !Number.isFinite(level))
          throw new RangeError('Matrix level limits must be finite.');
      }
      const minimumLevel = Math.max(0, Math.ceil(context.minZoom ?? 0));
      const maximumLevel = Math.min(
        levels.length - 1,
        Math.floor(context.maxZoom ?? levels.length - 1)
      );
      // Compare the unrestricted native rank before filtering to the allowed levels.
      // A bounded extent can safely request a subset at the minimum level.
      if (options.underzoom === 'skip' && !context.extent && minimumLevel > 0) {
        const matrix = selectTileMatrix(matrixSet, resolution);
        if (!matrix || rankById.get(matrix.id)! < minimumLevel) return [];
      }
      const frame = context.extent
        ? clipTileMatrixFrame(context.viewState, context.extent)
        : context.viewState;
      if (!frame) return [];
      // Selection breaks ties on effective (larger-axis) resolution in source order.
      const matrices = matrixSet.matrices.filter(matrix => {
        const rank = rankById.get(matrix.id)!;
        return rank >= minimumLevel && rank <= maximumLevel;
      });
      const identifiers = new Set(matrices.map(matrix => matrix.id));
      const selectedGrid = {
        tileMatrixSet: {...matrixSet, matrices},
        ...(grid.limits === undefined
          ? {}
          : {limits: grid.limits.filter(limit => identifiers.has(limit.tileMatrix))})
      };
      return selectTileMatrixTiles(selectedGrid, {...frame, resolution}, {maximumTileCount}).map(
        tile => ({
          ...tile.index,
          z: rankById.get(tile.tileMatrix)!,
          tileMatrix: tile.tileMatrix
        })
      );
    },
    resolveTileIndex: index => {
      const {matrix, rank, resolved} = resolveMatrixIndex(index);
      return {...index, x: resolved.x, z: rank, tileMatrix: matrix.id};
    },
    getTileId: index => {
      const {matrix, resolved} = resolveMatrixIndex(index);
      return JSON.stringify([cacheNamespace, matrixSet.crs, matrix.id, resolved.x, resolved.y]);
    },
    getTileBoundingBox: (_context, index) => {
      const {matrix, resolved} = resolveMatrixIndex(index);
      const [left, bottom, right, top] = getTileBounds(matrix, resolved.x, resolved.y);
      return {left, bottom, right, top};
    },
    getTileMetadata: (_context, index) => {
      const {matrix} = resolveMatrixIndex(index);
      return {tileMatrix: matrix.id, crs: matrixSet.crs, tileSize: matrix.tileSize};
    },
    /**
     * Selects the tile at the next coarser level that contains the fine tile's center.
     * In a nested grid, each fine tile fits inside one coarse tile, so its parent covers it.
     * In a non-nested grid, placeholder coverage is best effort. Any part of the fine tile
     * outside its parent has no placeholder from refinement until the fine tile loads.
     */
    getParentIndex: index => {
      const {matrix, rank, resolved} = resolveMatrixIndex(index);
      const parentMatrix = levels[rank - 1];
      if (!parentMatrix) return null;
      const [left, bottom, right, top] = getTileBounds(matrix, resolved.x, resolved.y);
      const parent = getTileIndex(parentMatrix, [left / 2 + right / 2, bottom / 2 + top / 2]);
      if (!parent) return null;
      const [x, y] = parent;
      return resolveTileGridTile(grid, {x, y, z: rank - 1, tileMatrix: parentMatrix.id});
    }
  };
  if (toLngLat) {
    adapter.getTileOutline = (_context, index) => {
      const {matrix, resolved} = resolveMatrixIndex(index);
      const [left, bottom, right, top] = getTileBounds(matrix, resolved.x, resolved.y);
      const corners: [number, number][] = [
        [left, bottom],
        [right, bottom],
        [right, top],
        [left, top]
      ];
      const outline: number[][] = [];
      for (const [edge, start] of corners.entries()) {
        const end = corners[(edge + 1) % corners.length];
        for (let segment = 0; segment < 4; segment++) {
          const fraction = segment / 4;
          let position;
          try {
            position = toLngLat([
              start[0] + (end[0] - start[0]) * fraction,
              start[1] + (end[1] - start[1]) * fraction
            ]);
          } catch {
            return null;
          }
          if (!position || !Number.isFinite(position[0]) || !Number.isFinite(position[1]))
            return null;
          outline.push([position[0], position[1]]);
        }
      }
      return outline;
    };
    // Geographic, Web Mercator and known polar stereographic CRSs have an exact box.
    const cullProjection = getTileMatrixCullProjection(matrixSet.crs);
    /**
     * Returns a geographic box that contains the whole tile, for hard culling. The box is exact
     * for a geographic (EPSG:4326, CRS84), Web Mercator or known polar stereographic CRS. For
     * any other CRS, and where the conversion fails or does not match the CRS, it returns null:
     * no conservative bound is known, so a consumer must not cull the tile.
     */
    adapter.getTileCullBoundingBox = (_context, index) => {
      const {matrix, resolved} = resolveMatrixIndex(index);
      return getTileMatrixCullBoundingBox(
        getTileBounds(matrix, resolved.x, resolved.y),
        toLngLat,
        cullProjection
      );
    };
  }
  return adapter;
}

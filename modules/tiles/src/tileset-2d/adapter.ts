// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Bounds, GeoBoundingBox, TileBoundingBox, TileIndex, ZRange} from './types';

/** Traversal inputs required by a {@link Tileset2DAdapter}. */
export type Tileset2DTraversalContext<ViewStateT> = {
  /** Consumer-defined view state used by the adapter. */
  viewState: ViewStateT;
  /** Tile size in pixels. */
  tileSize: number;
  /** Bounding box limiting tile generation. */
  extent?: Bounds | null;
  /** Minimum zoom level to request. */
  minZoom?: number;
  /** Maximum zoom level to request. */
  maxZoom?: number;
  /** Integer zoom offset applied during tile selection. */
  zoomOffset?: number;
  /** Minimum view zoom at which the adapter should select tiles. */
  visibleMinZoom?: number | null;
  /** Maximum view zoom at which the adapter should select tiles. */
  visibleMaxZoom?: number | null;
  /** Elevation range used during geospatial tile selection. */
  zRange?: ZRange | null;
  /** Optional model matrix applied by the surrounding layer stack. */
  modelMatrix?: readonly number[] | null;
  /** Inverse of the current model matrix. */
  modelMatrixInverse?: readonly number[] | null;
};

/** Minimal tile metadata inputs required by a {@link Tileset2DAdapter}. */
export type Tileset2DTileContext<ViewStateT> = {
  /** Consumer-defined view state used by the adapter. */
  viewState: ViewStateT;
  /** Tile size in pixels. */
  tileSize: number;
};

/** Adapter used by {@link Tileset2D} to compute traversal and tile bounds. */
export type Tileset2DAdapter<ViewStateT> = {
  /** Whether a source's geographic metadata bounding box can be used as traversal extent. */
  useSourceExtent?: boolean;
  /** Validates a caller-supplied extent before traversal. */
  validateExtent?: (extent: readonly number[]) => void;
  /** Returns tile indices that should be selected for one traversal context. */
  getTileIndices: (context: Tileset2DTraversalContext<ViewStateT>) => TileIndex[];
  /** Normalizes an index before cache lookup and source loading. */
  resolveTileIndex?: (index: TileIndex) => TileIndex;
  /** Returns a source/grid-scoped cache ID; omitted uses the legacy XYZ ID. */
  getTileId?: (index: TileIndex) => string;
  /** Returns a finite coarse-to-fine rank for ordering and parent traversal. Defaults to index.z. */
  getTileZoom?: (index: TileIndex) => number;
  /**
   * Returns a single parent, or null when no parent relationship is known.
   * In a nested TileMatrix grid, each fine tile fits inside one coarse tile, so its parent
   * covers it. In a non-nested TileMatrix grid, the parent is the coarse tile that contains
   * the fine tile's center. Placeholder coverage is best effort. Any part of the fine tile
   * outside its parent has no placeholder from refinement until the fine tile loads.
   */
  getParentIndex?: (index: TileIndex) => TileIndex | null;
  /** Returns native metadata carried to the tile header and source request. */
  getTileMetadata?: (
    context: Tileset2DTileContext<ViewStateT>,
    index: TileIndex
  ) => {
    /** Native matrix identifier. */
    tileMatrix?: string;
    /** Native CRS identifier. */
    crs?: string;
    /** Logical tile dimensions in pixels. */
    tileSize?: readonly [number, number];
  };
  /** Returns the structured bounding box for one tile index. */
  getTileBoundingBox: (
    context: Tileset2DTileContext<ViewStateT>,
    index: TileIndex
  ) => TileBoundingBox;
  /**
   * Returns an approximate ring of [longitude, latitude] positions, or null when unavailable.
   * Stored on Tile2D for prioritization. Samples may miss curved edges, so never cull with them.
   */
  getTileOutline?: (
    context: Tileset2DTileContext<ViewStateT>,
    index: TileIndex
  ) => number[][] | null;
  /**
   * Returns a geographic box that contains the whole tile, or null when unavailable. deck.gl
   * culls tiles outside this box in geospatial views. `west > east` or `east > 180` marks a box
   * that crosses the antimeridian. A box 360 degrees or more wide matches all longitudes.
   * Stored on Tile2D separately from native bounds and source request parameters.
   */
  getTileCullBoundingBox?: (
    context: Tileset2DTileContext<ViewStateT>,
    index: TileIndex
  ) => GeoBoundingBox | null;
};

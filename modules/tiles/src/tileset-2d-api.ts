// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

export type {Bounds} from './tileset-2d/types';
export type {GeoBoundingBox} from './tileset-2d/types';
export type {NonGeoBoundingBox} from './tileset-2d/types';
export type {TileBoundingBox} from './tileset-2d/types';
export type {TileIndex} from './tileset-2d/types';
export type {TileLoadProps} from './tileset-2d/types';
export type {ZRange} from './tileset-2d/types';
export type {Tileset2DAdapter} from './tileset-2d/adapter';
export type {Tileset2DTileContext} from './tileset-2d/adapter';
export type {Tileset2DTraversalContext} from './tileset-2d/adapter';
export type {RefinementStrategy} from './tileset-2d/tileset-2d';
export type {RefinementStrategyFunction} from './tileset-2d/tileset-2d';
export type {Tileset2DBaseProps} from './tileset-2d/tileset-2d';
export type {
  Tileset2DViewOptions,
  Tileset2DConsumerOptions,
  Tileset2DCoverageOptions
} from './tileset-2d/tileset-2d';
export type {Tileset2DProps} from './tileset-2d/tileset-2d';
export type {Tile2DListener} from './tileset-2d/tileset-2d';
export type {
  Tile2DHeader,
  Tile2DContentState,
  Tile2DRequest,
  Tile2DRequestScheduler
} from './tileset-2d/tile-2d';
export {Tile2D} from './tileset-2d/tile-2d';
export {Tileset2D} from './tileset-2d/tileset-2d';
export {STRATEGY_DEFAULT} from './tileset-2d/tileset-2d';
export {STRATEGY_NEVER} from './tileset-2d/tileset-2d';
export {STRATEGY_REPLACE} from './tileset-2d/tileset-2d';
export {selectTileMatrixTiles} from './tile-matrix';
export {createTileMatrixTileset2DAdapter} from './tile-matrix';
export type {TileMatrixViewFrame} from './tile-matrix';
export type {TileMatrixTile} from './tile-matrix';
export type {TileMatrixSelectionOptions} from './tile-matrix';
export type {TileMatrixTileset2DAdapterOptions} from './tile-matrix';
export type {TileMatrixSelectionGrid} from './tile-matrix';

export {Tile2DCache, type Tile2DCacheOptions} from './tileset-2d/tile-2d-cache';

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

export type {
  Bounds,
  GeoBoundingBox,
  NonGeoBoundingBox,
  TileBoundingBox,
  TileIndex,
  TileLoadProps,
  ZRange
} from './types';
export type {
  Tileset2DAdapter,
  Tileset2DTileContext,
  Tileset2DTraversalContext
} from './adapter';
export type {
  Tile2DHeader,
  Tile2DContentState,
  Tile2DRequest,
  Tile2DRequestScheduler
} from './tile-2d';
export {Tile2D} from './tile-2d';
export type {
  RefinementStrategy,
  RefinementStrategyFunction,
  Tileset2DBaseProps,
  Tileset2DViewOptions,
  Tileset2DConsumerOptions,
  Tileset2DCoverageOptions,
  Tileset2DProps,
  Tile2DListener
} from './tileset-2d';
export {
  Tileset2D,
  STRATEGY_DEFAULT,
  STRATEGY_NEVER,
  STRATEGY_REPLACE
} from './tileset-2d';

export {Tile2DCache, type Tile2DCacheOptions} from './tile-2d-cache';

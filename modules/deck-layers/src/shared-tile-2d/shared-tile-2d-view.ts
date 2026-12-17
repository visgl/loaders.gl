// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Viewport} from '@deck.gl/core';
import {Matrix4, equals} from '@math.gl/core/matrix';
import {type NumericArray} from '@math.gl/core/types';
import {
  STRATEGY_DEFAULT,
  STRATEGY_NEVER,
  STRATEGY_REPLACE,
  Tile2D,
  type Tileset2D
} from '@loaders.gl/tiles/tileset-2d';
import {getCullBounds, transformBox} from './deck-tileset-adapter';

const TILE_STATE_VISITED = 1;
const TILE_STATE_VISIBLE = 2;

const STRATEGIES = {
  [STRATEGY_DEFAULT]: updateTileStateDefault,
  [STRATEGY_REPLACE]: updateTileStateReplace,
  [STRATEGY_NEVER]: () => {}
};

type TileViewState = {
  isSelected: boolean;
  isVisible: boolean;
  state: number;
};

/** Per-viewport traversal state for the deck-facing shared tile layer. */
export class SharedTile2DView<DataT = any> {
  /** Unique consumer identifier used by the shared tileset cache. */
  readonly id = Symbol('tile-2d-view');

  private _tileset: Tileset2D<DataT, Viewport>;
  private _selectedTiles: Tile2D<DataT>[] | null = null;
  private _frameNumber = 0;
  private _viewport: Viewport | null = null;
  private _zRange: [number, number] | null = null;
  private _modelMatrix = new Matrix4();
  private _modelMatrixInverse = new Matrix4();
  private _state = new Map<Tile2D<DataT>, TileViewState>();

  /** Creates a viewport-specific view of a shared tileset. */
  constructor(tileset: Tileset2D<DataT, Viewport>) {
    this._tileset = tileset;
    this._tileset.attachConsumer(this.id);
  }

  /** Releases this view and detaches it from the shared tileset. */
  finalize(): void {
    this._tileset.detachConsumer(this.id);
    this._selectedTiles = null;
    this._state.clear();
  }

  /** Tiles selected for the last viewport update. */
  get selectedTiles(): Tile2D<DataT>[] | null {
    return this._selectedTiles;
  }

  /** Indicates whether all selected tiles are fully loaded for this view. */
  get isLoaded(): boolean {
    return this._selectedTiles !== null && this._selectedTiles.every(tile => tile.isSettled);
  }

  /** Indicates whether any selected tile needs to be re-requested. */
  get needsReload(): boolean {
    return this._selectedTiles !== null && this._selectedTiles.some(tile => tile.needsReload);
  }

  /** Updates tile selection and visibility for a viewport and returns the current frame number. */
  update(
    viewport: Viewport,
    {
      zRange,
      modelMatrix
    }: {
      zRange: [number, number] | null;
      modelMatrix: NumericArray | null;
    } = {zRange: null, modelMatrix: null}
  ): number {
    const modelMatrixAsMatrix4 = modelMatrix ? new Matrix4(modelMatrix) : new Matrix4();
    const isModelMatrixNew = !modelMatrixAsMatrix4.equals(this._modelMatrix);

    if (
      !this._viewport ||
      !viewport.equals(this._viewport) ||
      !equals(this._zRange, zRange) ||
      isModelMatrixNew
    ) {
      if (isModelMatrixNew) {
        this._modelMatrixInverse = modelMatrixAsMatrix4.clone().invert();
        this._modelMatrix = modelMatrixAsMatrix4;
      }
      this._viewport = viewport;
      this._zRange = zRange;
      const tileIndices = this._tileset.getTileIndices({
        viewState: viewport,
        maxZoom: this._tileset.maxZoom,
        minZoom: this._tileset.minZoom,
        zRange,
        modelMatrix: this._modelMatrix,
        modelMatrixInverse: this._modelMatrixInverse
      });
      this._selectedTiles = tileIndices.map(index => this._tileset.getTile(index, true));
      this._tileset.prepareTiles();
    } else if (this.needsReload) {
      this._selectedTiles = (this._selectedTiles || []).map(tile =>
        this._tileset.getTile(tile.index, true)
      );
      this._tileset.prepareTiles();
    }

    const changed = this._updateTileStates();
    this._tileset.updateConsumer(this.id, this._selectedTiles || [], this._getVisibleTiles());

    if (changed) {
      this._frameNumber++;
    }
    return this._frameNumber;
  }

  /** Tests whether a tile should render in the current viewport and culling rectangle. */
  isTileVisible(
    tile: Tile2D<DataT>,
    cullRect?: {x: number; y: number; width: number; height: number},
    modelMatrix?: Matrix4 | null
  ): boolean {
    const state = this._state.get(tile);
    if (!state?.isVisible) {
      return false;
    }

    if (!cullRect || !this._viewport) {
      return true;
    }
    const boundsArray = getCullBounds({
      viewport: this._viewport,
      z: this._zRange,
      cullRect
    });
    return boundsArray.some(bounds => this._tileOverlapsBounds(tile, bounds, modelMatrix));
  }

  private _getVisibleTiles(): Tile2D<DataT>[] {
    const result: Tile2D<DataT>[] = [];
    for (const tile of this._tileset.tiles) {
      if (this._state.get(tile)?.isVisible) {
        result.push(tile);
      }
    }
    return result;
  }

  private _updateTileStates(): boolean {
    const refinementStrategy = this._tileset.refinementStrategy || STRATEGY_DEFAULT;
    const allTiles = this._tileset.tiles;
    const previousVisibility = new Map<Tile2D<DataT>, boolean>();

    for (const tile of allTiles) {
      const existing = this._state.get(tile);
      previousVisibility.set(tile, existing?.isVisible || false);
      this._state.set(tile, {isSelected: false, isVisible: false, state: 0});
    }

    for (const tile of this._selectedTiles || []) {
      const state = this._state.get(tile) || {isSelected: false, isVisible: false, state: 0};
      state.isSelected = true;
      state.isVisible = true;
      this._state.set(tile, state);
    }

    if (typeof refinementStrategy === 'function') {
      refinementStrategy(allTiles.slice(), (tile, isVisible) => {
        const state = getTileState(this._state, tile);
        state.isVisible = isVisible;
      });
    } else {
      STRATEGIES[refinementStrategy](allTiles, this._state);
    }

    let changed = false;
    for (const tile of allTiles) {
      const state = this._state.get(tile);
      if (state && state.isVisible !== previousVisibility.get(tile)) {
        changed = true;
      }
    }
    return changed;
  }

  private _tileOverlapsBounds(
    tile: Tile2D<DataT>,
    [minX, minY, maxX, maxY]: [number, number, number, number],
    modelMatrix?: Matrix4 | null
  ): boolean {
    const bbox = this._getTileBoundingBox(tile, modelMatrix);
    if ('west' in bbox) {
      return bbox.west < maxX && bbox.east > minX && bbox.south < maxY && bbox.north > minY;
    }
    const y0 = Math.min(bbox.top, bbox.bottom);
    const y1 = Math.max(bbox.top, bbox.bottom);
    return bbox.left < maxX && bbox.right > minX && y0 < maxY && y1 > minY;
  }

  private _getTileBoundingBox(tile: Tile2D<DataT>, modelMatrix?: Matrix4 | null) {
    const {bbox} = tile;
    if ('west' in bbox || !modelMatrix || Matrix4.IDENTITY.equals(modelMatrix)) {
      return bbox;
    }
    const [left, top, right, bottom] = transformBox(
      [bbox.left, bbox.top, bbox.right, bbox.bottom],
      modelMatrix
    );
    return {left, top, right, bottom};
  }
}

function updateTileStateDefault(allTiles: readonly Tile2D[], stateMap: Map<Tile2D, TileViewState>) {
  for (const tile of allTiles) {
    getTileState(stateMap, tile).state = 0;
  }
  for (const tile of allTiles) {
    if (getTileState(stateMap, tile).isSelected && !getPlaceholderInAncestors(tile, stateMap)) {
      getPlaceholderInChildren(tile, stateMap);
    }
  }
  for (const tile of allTiles) {
    const state = getTileState(stateMap, tile);
    state.isVisible = Boolean(state.state & TILE_STATE_VISIBLE);
  }
}

function updateTileStateReplace(allTiles: readonly Tile2D[], stateMap: Map<Tile2D, TileViewState>) {
  for (const tile of allTiles) {
    getTileState(stateMap, tile).state = 0;
  }
  for (const tile of allTiles) {
    if (getTileState(stateMap, tile).isSelected) {
      getPlaceholderInAncestors(tile, stateMap);
    }
  }
  const sortedTiles = Array.from(allTiles).sort((tile1, tile2) => tile1.zoom - tile2.zoom);
  for (const tile of sortedTiles) {
    const tileState = getTileState(stateMap, tile);
    tileState.isVisible = Boolean(tileState.state & TILE_STATE_VISIBLE);

    if (tile.children && (tileState.isVisible || tileState.state & TILE_STATE_VISITED)) {
      for (const child of tile.children) {
        getTileState(stateMap, child).state = TILE_STATE_VISITED;
      }
    } else if (tileState.isSelected) {
      getPlaceholderInChildren(tile, stateMap);
    }
  }
}

function getPlaceholderInAncestors(
  startTile: Tile2D,
  stateMap: Map<Tile2D, TileViewState>
): boolean {
  // A selected tile with usable content no longer needs a coarser placeholder.
  if (startTile.contentReady || startTile.content) {
    getTileState(stateMap, startTile).state |= TILE_STATE_VISIBLE;
    return true;
  }

  let tile: Tile2D | null = startTile;
  while (tile?.parent) {
    tile = tile.parent;
    const state = getTileState(stateMap, tile);
    state.state |= TILE_STATE_VISIBLE | TILE_STATE_VISITED;
    if (tile.contentReady || tile.content) {
      return true;
    }
  }
  return false;
}

function getPlaceholderInChildren(tile: Tile2D, stateMap: Map<Tile2D, TileViewState>): void {
  const state = getTileState(stateMap, tile);
  state.state |= TILE_STATE_VISIBLE | TILE_STATE_VISITED;

  if (!tile.children || !tile.children.length || tile.contentReady || tile.content) {
    return;
  }

  for (const child of tile.children) {
    const childState = getTileState(stateMap, child);
    if (!(childState.state & TILE_STATE_VISITED)) {
      getPlaceholderInChildren(child, stateMap);
    }
  }
}

function getTileState(stateMap: Map<Tile2D, TileViewState>, tile: Tile2D): TileViewState {
  let tileState = stateMap.get(tile);
  if (!tileState) {
    tileState = {isSelected: false, isVisible: false, state: 0};
    stateMap.set(tile, tileState);
  }
  return tileState;
}

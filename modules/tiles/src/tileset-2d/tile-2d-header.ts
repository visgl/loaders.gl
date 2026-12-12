// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/* eslint-env browser */
import type {RequestScheduler} from '@loaders.gl/core/loader-utils';
import type {TileBoundingBox, TileIndex, TileLoadProps} from './types';

/** Parameters used by {@link Tile2DHeader.loadData}. */
export type Tile2DLoadDataProps<DataT = any> = {
  /** Shared request scheduler for throttling tile fetches. */
  requestScheduler: Pick<RequestScheduler, 'scheduleRequest'>;
  /** Re-evaluated while queued. Lower values run first. */
  getPriority?: () => number;
  /** Application-provided tile data loader. */
  getData: (props: TileLoadProps) => Promise<DataT | null> | DataT | null;
  /** Callback fired after tile content resolves successfully. */
  onLoad: (tile: Tile2DHeader<DataT>) => void;
  /** Callback fired when canceled or superseded work returns a non-null payload. */
  onDiscard?: (content: DataT, tile: Tile2DHeader<DataT>) => void;
  /** Callback fired after tile content fails to load. */
  onError: (error: any, tile: Tile2DHeader<DataT>) => void;
};

/** Shared tile cache entry used by {@link Tileset2D}. */
export class Tile2DHeader<DataT = any> {
  /** x/y/z tile coordinate. */
  index: TileIndex;
  /** Closest cached ancestor tile in the current tree. */
  parent: Tile2DHeader | null;
  /** Cached child tiles beneath this tile. */
  children: Tile2DHeader[] | null;
  /** Loaded tile payload. */
  content: DataT | null;
  /** Cached tile load error, if the last request failed. */
  error: Error | null;
  /** Stable tile cache id. */
  id!: string;
  /** Resolved zoom level for the tile. */
  zoom!: number;
  /** Native tile matrix identifier, when the traversal adapter supplies it. */
  tileMatrix?: string;
  /** Native tile CRS, when the traversal adapter supplies it. */
  crs?: string;
  /** Logical pixel dimensions, when the traversal adapter supplies them. */
  tileSize?: readonly [number, number];
  /** Optional application data associated with the tile. */
  userData?: Record<string, any>;
  /** Bounds represented as `[[minX, minY], [maxX, maxY]]` for loaders.gl compatibility. */
  boundingBox!: [min: number[], max: number[]];

  private _abortController: AbortController | null;
  private _loader: Promise<void> | undefined;
  private _loaderId: number;
  private _isLoaded: boolean;
  private _isCancelled: boolean;
  private _needsReload: boolean;
  private _bbox!: TileBoundingBox;

  /** Creates a tile header for a specific tile index. */
  constructor(index: TileIndex) {
    this.index = index;
    this.parent = null;
    this.children = [];
    this.content = null;
    this.error = null;
    this._loader = undefined;
    this._abortController = null;
    this._loaderId = 0;
    this._isLoaded = false;
    this._isCancelled = false;
    this._needsReload = false;
  }

  /** Structured bounds for the tile in the active coordinate system. */
  get bbox(): TileBoundingBox {
    return this._bbox;
  }

  /** Initializes the tile bounds once during tile creation. */
  set bbox(value: TileBoundingBox) {
    if (this._bbox) {
      return;
    }

    this._bbox = value;
    if ('west' in value) {
      this.boundingBox = [
        [value.west, value.south],
        [value.east, value.north]
      ];
    } else {
      this.boundingBox = [
        [Math.min(value.left, value.right), Math.min(value.top, value.bottom)],
        [Math.max(value.left, value.right), Math.max(value.top, value.bottom)]
      ];
    }
  }

  /** Resolves to loaded content while a request is in flight, otherwise returns cached content. */
  get data(): Promise<DataT | null> | DataT | null {
    const loader = this._loader;
    if (!this._isCancelled && loader !== undefined) {
      return loader.then(() => this.data);
    }
    return this.content;
  }

  /** Indicates whether tile content is available and up to date. */
  get isLoaded(): boolean {
    return this._isLoaded && !this._needsReload;
  }

  /** Indicates whether a tile request is currently in flight. */
  get isLoading(): boolean {
    return Boolean(this._loader) && !this._isCancelled;
  }

  /** Indicates whether the tile is cached in a failed state. */
  get hasError(): boolean {
    return Boolean(this.error);
  }

  /** Indicates whether the tile should be requested again. */
  get needsReload(): boolean {
    return this._needsReload || this._isCancelled;
  }

  /** Estimated byte size of the cached payload. */
  get byteLength(): number {
    const result = this.content ? (this.content as any).byteLength : 0;
    return Number.isFinite(result) ? result : 0;
  }

  /** Internal request pipeline used by {@link loadData}. */
  private async _loadData({
    getData,
    requestScheduler,
    getPriority,
    onLoad,
    onDiscard,
    onError
  }: Tile2DLoadDataProps<DataT>): Promise<void> {
    /** Publishes only the current, uncanceled request's content or error. */
    const completeLoad = (tileData: DataT | null, error: unknown, loaderId: number): void => {
      if (loaderId !== this._loaderId || this._isCancelled) {
        if (tileData != null && !error) onDiscard?.(tileData, this);
        return;
      }

      this._loader = undefined;
      this.content = tileData;
      this.error = error ? normalizeTileError(error) : null;

      this._isLoaded = true;
      this._isCancelled = false;

      if (error) {
        onError(error, this);
        return;
      }
      onLoad(this);
    };

    const {index, id, bbox, userData, zoom, tileMatrix, crs, tileSize} = this;
    const loaderId = this._loaderId;

    this._abortController = new AbortController();
    const {signal} = this._abortController;
    // Reloads must not reuse the scheduler token of an aborted request for this tile.
    let requestToken;
    try {
      requestToken = await requestScheduler.scheduleRequest({tile: this, loaderId}, () =>
        loaderId === this._loaderId && !this._isCancelled ? (getPriority?.() ?? 1) : -1
      );
    } catch (error) {
      // A custom scheduler may reject admission before loadData assigns this._loader.
      await Promise.resolve();
      completeLoad(null, error, loaderId);
      return;
    }

    if (this._isCancelled || loaderId !== this._loaderId) {
      requestToken?.done();
      return;
    }
    if (!requestToken) {
      this._isCancelled = true;
      return;
    }

    let tileData: DataT | null = null;
    let error;
    try {
      tileData = await getData({
        index,
        id,
        bbox,
        userData,
        zoom,
        signal,
        tileMatrix,
        crs,
        tileSize
      });
    } catch (err) {
      error = err || true;
    } finally {
      requestToken.done();
    }

    completeLoad(tileData, error, loaderId);
  }

  /** Loads tile data through the shared scheduler. */
  loadData(opts: Tile2DLoadDataProps<DataT>): Promise<void> {
    this._isLoaded = false;
    this._isCancelled = false;
    this._needsReload = false;
    this.error = null;
    this._loaderId++;
    this._loader = this._loadData(opts);
    return this._loader;
  }

  /** Marks the tile stale so it is refreshed on the next traversal. */
  setNeedsReload(): void {
    if (this.isLoading) {
      this.abort();
      this._loader = undefined;
    }
    this._needsReload = true;
  }

  /** Cancels a request and invalidates its result even if the loader ignores the abort signal. */
  abort(): void {
    if (this.isLoaded) {
      return;
    }
    this._isCancelled = true;
    this._loaderId++;
    this._loader = undefined;
    this._abortController?.abort();
  }
}

/** Normalizes arbitrary thrown values to `Error` instances for tile cache bookkeeping. */
function normalizeTileError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }
  if (typeof error === 'string') {
    return new Error(error);
  }
  return new Error('Tile request failed');
}

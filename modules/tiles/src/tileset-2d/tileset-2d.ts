// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  RequestScheduler,
  type TileSource,
  type TileSourceMetadata
} from '@loaders.gl/core/loader-utils';
import {Stats} from 'probe.gl/stats';
import {Tile2DCache, type Tile2DCacheStore} from './tile-2d-cache';
import {
  Tile2D,
  type Tile2DHeader,
  type Tile2DRequestScheduler,
  cancelTileLoad,
  loadTileContent,
  resetTileLinks,
  linkTile
} from './tile-2d';
import type {Tileset2DAdapter, Tileset2DTileContext} from './adapter';
import type {TileIndex, TileLoadProps, ZRange} from './types';

/** Never show ancestor or descendant placeholder tiles. */
export const STRATEGY_NEVER = 'never';
/** Prefer non-overlapping loaded tiles while replacements stream in. */
export const STRATEGY_REPLACE = 'no-overlap';
/** Prefer the best currently available loaded ancestor or descendant tiles. */
export const STRATEGY_DEFAULT = 'best-available';

/**
 * Function form of a refinement strategy.
 *
 * The callback receives the current cached tiles and a visibility setter that can be used
 * to control placeholder visibility for individual tiles.
 */
export type RefinementStrategyFunction = (
  tiles: Tile2D[],
  setVisible: (tile: Tile2D, isVisible: boolean) => void
) => void;

/** Strategy controlling how parent and child placeholder tiles are displayed while content loads. */
export type RefinementStrategy =
  | typeof STRATEGY_NEVER
  | typeof STRATEGY_REPLACE
  | typeof STRATEGY_DEFAULT
  | RefinementStrategyFunction;

/** Per-view traversal inputs shared by active selection and destination preloading. */
export type Tileset2DViewOptions<ViewStateT = unknown> = {
  /** View state interpreted by the adapter. */
  viewState: ViewStateT;
  /** Maximum source level. */
  maxZoom?: number;
  /** Minimum source level. */
  minZoom?: number;
  /** Elevation range for this traversal. */
  zRange: ZRange | null;
  /** Transform from layer coordinates to world coordinates. */
  modelMatrix?: readonly number[] | null;
  /** Inverse transform for this view. */
  modelMatrixInverse?: readonly number[] | null;
};

/** Core configuration shared by all {@link Tileset2D} instances. */
export type Tileset2DBaseProps<DataT = any, ViewStateT = unknown> = {
  /** Callback used to load tile payloads. */
  getTileData: (props: TileLoadProps) => Promise<DataT | null> | DataT | null;
  /** Adapter used to compute tile traversal and tile metadata. */
  adapter?: Tileset2DAdapter<ViewStateT> | null;
  /** Bounding box limiting tile generation. */
  extent?: number[] | null;
  /** Tile size in pixels. */
  tileSize?: number;
  /** Maximum zoom level to request. */
  maxZoom?: number | null;
  /** Minimum zoom level to request. */
  minZoom?: number | null;
  /** Tile-count high-water mark, default 100; selected and visible tiles remain retained. */
  maxCacheSize?: number | null;
  /** Byte high-water mark; selected and visible tiles can exceed this limit. */
  maxCacheByteSize?: number | null;
  /** Placeholder refinement strategy. */
  refinementStrategy?: RefinementStrategy;
  /** Elevation range used by geospatial tile selection. */
  zRange?: ZRange | null;
  /** Optional shared request scheduler. Pass null to restore local scheduling. */
  requestScheduler?: Tile2DRequestScheduler<DataT> | null;
  /** Maximum concurrent tile requests with local scheduling, and pruning threshold. */
  maxRequests?: number;
  /** Debounce interval applied before issuing queued requests. */
  debounceTime?: number;
  /** Integer zoom offset applied when choosing tile levels. */
  zoomOffset?: number;
  /** Minimum view zoom at which the adapter should select tiles. */
  visibleMinZoom?: number | null;
  /** Maximum view zoom at which the adapter should select tiles. */
  visibleMaxZoom?: number | null;
  /** Callback fired when a tile loads successfully. */
  onTileLoad?: (tile: Tile2D<DataT>) => void;
  /** Callback for a late payload discarded after cancellation or supersession. */
  onTileDiscard?: (tile: Tile2D<DataT>, content: DataT) => void;
  /** Callback fired when a tile is evicted from cache. */
  onTileUnload?: (tile: Tile2D<DataT>) => void;
  /** Callback fired when a tile request fails. */
  onTileError?: (err: any, tile: Tile2D<DataT>) => void;
};

/** Options for creating a shared tile cache that can be reused by multiple layers and views. */
export type Tileset2DProps<DataT = any, ViewStateT = unknown> = Omit<
  Tileset2DBaseProps<DataT, ViewStateT>,
  'getTileData'
> & {
  /** Optional tile loader used when not sourcing data from a loaders.gl TileSource. */
  getTileData?: (props: TileLoadProps) => Promise<DataT | null> | DataT | null;
  /** Exclusive cache supplied at construction. Its limits override the shorthand options. */
  cache?: Tile2DCache<DataT>;
  /** Source supplying metadata and tile payloads. Takes precedence over tileSource. */
  source?: TileSource | null;
  /** Compatibility alias for source. */
  tileSource?: TileSource | null;
};

/** Subscription callbacks emitted by {@link Tileset2D}. */
export type Tile2DListener<DataT = any> = {
  /** Fired after a tile loads successfully. */
  onTileLoad?: (tile: Tile2D<DataT>) => void;
  /** Fired after a tile request fails. */
  onTileError?: (error: any, tile: Tile2D<DataT>) => void;
  /** Fired when canceled or superseded work returns a non-null payload. */
  onTileDiscard?: (tile: Tile2D<DataT>, content: DataT) => void;
  /** Fired after a tile is evicted from cache. */
  onTileUnload?: (tile: Tile2D<DataT>) => void;
  /** Fired when metadata or effective configuration changes. */
  onUpdate?: () => void;
  /** Fired when asynchronous metadata initialization fails. */
  onError?: (error: Error) => void;
  /** Fired after counters refresh; synchronous tile requests are coalesced into one microtask. */
  onStatsChange?: (stats: Stats) => void;
};

/** Coarse levels requested for one view, in the same units as getTileZoom. */
export type Tileset2DCoverageOptions = {
  /** Lowest level for immediate parent requests and the preferred coarse ancestor. */
  coverageZoom: number;
  /** Optional last-resort level at or below coverageZoom. Defaults to coverageZoom. */
  fallbackZoom?: number;
};

/** Optional requests a view retains in addition to its selected and visible tiles. */
export type Tileset2DConsumerOptions<DataT = any> = {
  /** Loaded or requested fallback tiles mapped to nonnegative priority ranks. */
  coverageTiles?: ReadonlyMap<Tile2D<DataT>, number>;
  /** Destination indices in preferred request order. */
  preloadIndices?: readonly TileIndex[];
};

type ConsumerState<DataT = any> = {
  selectedTiles: Set<Tile2D<DataT>>;
  visibleTiles: Set<Tile2D<DataT>>;
  /** Fallback tiles ranked by consumer preference. */
  coverage: Map<Tile2D<DataT>, number>;
  /** Destination tiles ranked in traversal order. */
  preloads: Map<Tile2D<DataT>, number>;
};

const DEFAULT_TILESET2D_PROPS: Omit<Required<Tileset2DProps>, 'getTileData' | 'cache'> = {
  adapter: null,
  extent: null,
  tileSize: 512,
  maxZoom: null,
  minZoom: null,
  maxCacheSize: 100,
  maxCacheByteSize: null,
  refinementStrategy: STRATEGY_DEFAULT,
  zRange: null,
  requestScheduler: null,
  maxRequests: 6,
  debounceTime: 0,
  zoomOffset: 0,
  visibleMinZoom: null,
  visibleMaxZoom: null,
  onTileLoad: () => {},
  onTileDiscard: () => {},
  onTileUnload: () => {},
  onTileError: () => {},
  source: null,
  tileSource: null
};

/** Shared tile cache and loading engine for one or more consumers. */
export class Tileset2D<DataT = any, ViewStateT = unknown> {
  /** Live counters describing shared tileset state. */
  readonly stats: Stats;
  /** Cached metadata returned by the backing TileSource, if any. */
  sourceMetadata: TileSourceMetadata | null = null;

  protected opts: Required<Tileset2DProps<DataT, ViewStateT>>;

  /** Revision observed by views that reuse the last traversal while stationary. */
  private _traversalRevision = 0;
  private _requestScheduler: Tile2DRequestScheduler<DataT>;
  /** Cache bound to this tileset until finalization. */
  readonly cache: Tile2DCache<DataT>;
  /** Storage for this attachment only. */
  private readonly _cache: Tile2DCacheStore<DataT>;
  /** Finalization releases the exclusive cache attachment. */
  private _finalized = false;
  private _dirty: boolean;
  private _tiles: readonly Tile2D<DataT>[];

  private _unloadedTileCount: number;
  private _listeners = new Set<Tile2DListener<DataT>>();
  private _consumers = new Map<symbol, ConsumerState<DataT>>();
  private _baseOpts: Partial<Tileset2DProps<DataT, ViewStateT>> = {};
  private _sourceMetadataOverrides: Partial<Tileset2DProps<DataT, ViewStateT>> = {};
  private _maxZoom?: number;
  private _minZoom?: number;
  private _lastTileContext: Tileset2DTileContext<ViewStateT> | null = null;
  /** Whether a tile-request statistics notification is pending. */
  private _statsUpdateScheduled = false;
  /** Invalidates pending metadata initialization when the tileset is finalized. */
  private _lifecycleVersion = 0;
  /** Invalidates metadata requests when the source changes. */
  private _sourceMetadataGeneration = 0;

  /** Creates a tileset from either `getTileData` or a loaders.gl `TileSource`. */
  constructor(opts: Tileset2DProps<DataT, ViewStateT>) {
    this.stats = new Stats({
      id: 'Tileset2D',
      stats: [
        {name: 'Tiles In Cache'},
        {name: 'Cache Size'},
        {name: 'Visible Tiles'},
        {name: 'Selected Tiles'},
        {name: 'Loading Tiles'},
        {name: 'Unloaded Tiles'},
        {name: 'Consumers'}
      ]
    });
    this.opts = {
      ...DEFAULT_TILESET2D_PROPS,
      ...opts,
      getTileData: opts.getTileData || (() => null),
      tileSource: opts.source !== undefined ? opts.source : opts.tileSource
    } as Required<Tileset2DProps<DataT, ViewStateT>>;

    this._requestScheduler = this._createRequestScheduler();

    this._tiles = Object.freeze([]);
    this._dirty = false;

    this._unloadedTileCount = 0;

    if (!this.opts.tileSource && !opts.getTileData) {
      throw new Error('Tileset2D requires either `getTileData` or `source`.');
    }

    this.cache =
      opts.cache ??
      new Tile2DCache<DataT>({
        maxEntries: opts.maxCacheSize ?? 100,
        maxBytes: opts.maxCacheByteSize ?? Infinity
      });
    this._cache = this.cache._attachTileset({
      trim: () => {
        this._resizeCache();
        this._updateStats();
      },
      clear: () => {
        this._clearTileCache(this.opts.onTileUnload);
        this._notifyUpdate();
      }
    });
    this.setOptions(opts);
    this._updateStats();

    if (this.opts.tileSource) {
      this._initializeTileSource(this.opts.tileSource).catch(() => {});
    }
  }

  /** Convenience factory for wrapping a loaders.gl `TileSource`. */
  static fromTileSource<DataT = any, ViewStateT = unknown>(
    tileSource: TileSource,
    opts: Omit<Tileset2DProps<DataT, ViewStateT>, 'source' | 'tileSource' | 'getTileData'> = {}
  ): Tileset2D<DataT, ViewStateT> {
    return new Tileset2D<DataT, ViewStateT>({...opts, source: tileSource});
  }

  /** Changes when a view must recompute its selection even if the viewport has not moved. */
  get traversalRevision(): number {
    return this._traversalRevision;
  }

  /** Current backing source, or null for callback-based loading. */
  get source(): TileSource | null {
    return this.opts.tileSource ?? null;
  }

  /**
   * Frozen list from the latest cache synchronization, ordered by zoom rank.
   * Reads reuse the array until the next rebuild. Tile contents and links remain live.
   */
  get tiles(): readonly Tile2D<DataT>[] {
    return this._tiles;
  }

  /** Estimated byte size of all tile content currently retained in cache. */
  get cacheByteSize(): number {
    return this._cache.byteLength;
  }

  /** Union of tiles selected by all attached consumers. */
  get selectedTiles(): Tile2D<DataT>[] {
    return Array.from(this._getSelectedTilesUnion());
  }

  /** Union of tiles contributing to the visible result across all consumers and views. */
  get visibleTiles(): Tile2D<DataT>[] {
    const union = this._getVisibleTilesUnion();
    for (const tile of this._getSelectedTilesUnion()) {
      union.add(tile);
    }
    return Array.from(union);
  }

  /** Tiles currently loading anywhere in the shared cache. */
  get loadingTiles(): Tile2D<DataT>[] {
    return Array.from(this._cache.getTiles()).filter(tile => tile.contentState === 'loading');
  }

  /** Pending, canceled, or stale cached tiles; settled failures are excluded until reloaded. */
  get unloadedTiles(): Tile2D<DataT>[] {
    return Array.from(this._cache.getTiles()).filter(tile => !tile.isSettled);
  }

  /** Maximum resolved zoom level after applying metadata and explicit options. */
  get maxZoom(): number | undefined {
    return this._maxZoom;
  }

  /** Minimum resolved zoom level after applying metadata and explicit options. */
  get minZoom(): number | undefined {
    return this._minZoom;
  }

  /** Active refinement strategy for placeholder handling. */
  get refinementStrategy(): RefinementStrategy {
    return this.opts.refinementStrategy || STRATEGY_DEFAULT;
  }

  /** Adapter currently used for traversal and tile metadata. */
  get adapter(): Tileset2DAdapter<ViewStateT> | null {
    return this.opts.adapter;
  }

  /** Subscribes to tileset lifecycle events. */
  subscribe(listener: Tile2DListener<DataT>): () => void {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  /** Registers a consumer so cache pruning can account for its selected tiles. */
  attachConsumer(id: symbol): void {
    this._consumers.set(id, {
      selectedTiles: new Set(),
      visibleTiles: new Set(),
      coverage: new Map(),
      preloads: new Map()
    });
    this._updateStats();
  }

  /** Unregisters a consumer and prunes unused requests and tiles. */
  detachConsumer(id: symbol): void {
    const previous = this._consumers.get(id);
    this._consumers.delete(id);
    this._pruneRequests(previous);
    this._resizeCache();
    this._updateStats();
  }

  /** Uses caller-owned scheduling when supplied, otherwise applies the local limits. */
  private _createRequestScheduler(): Tile2DRequestScheduler<DataT> {
    return (
      this.opts.requestScheduler ??
      new RequestScheduler({
        throttleRequests: this.opts.maxRequests > 0 || this.opts.debounceTime > 0,
        maxConcurrency: this.opts.maxRequests,
        debounceTimeMs: this.opts.debounceTime
      })
    );
  }

  /** Merge caller options or replace the entire set while retaining the construction-time cache. */
  setOptions(
    opts: Partial<Tileset2DProps<DataT, ViewStateT>>,
    {
      replace = false
    }: {
      /** Drop omitted caller options, restoring source metadata and defaults. */
      replace?: boolean;
    } = {}
  ): void {
    if (opts.cache !== undefined && opts.cache !== this.cache) {
      throw new Error('Tile2DCache must be supplied at construction');
    }
    if (opts.source !== undefined) opts = {...opts, tileSource: opts.source};
    const next = replace ? {...opts} : {...this._baseOpts, ...opts};
    if (!next.tileSource && !next.getTileData) {
      throw new Error('Tileset2D requires either `getTileData` or `source`.');
    }
    if (this.opts.cache) {
      next.cache = this.cache;
    } else {
      delete next.cache;
      this._cache.setLimits({
        maxEntries: next.maxCacheSize ?? 100,
        maxBytes: next.maxCacheByteSize ?? Infinity
      });
    }
    const previous = this.opts;
    // Traversal passes explicit zoom bounds even when they match source metadata.
    const explicitBoundsChanged =
      'minZoom' in this._baseOpts !== 'minZoom' in next ||
      'maxZoom' in this._baseOpts !== 'maxZoom' in next ||
      'extent' in this._baseOpts !== 'extent' in next;
    this._baseOpts = next;
    const sourceChanged = (previous.tileSource ?? null) !== (next.tileSource ?? null);
    const adapterChanged = (previous.adapter ?? null) !== (next.adapter ?? null);
    if (sourceChanged) {
      this._sourceMetadataGeneration++;
      this.sourceMetadata = null;
      this._sourceMetadataOverrides = {};
    }
    this._applyResolvedOptions();
    if (
      previous.requestScheduler !== this.opts.requestScheduler ||
      previous.maxRequests !== this.opts.maxRequests ||
      previous.debounceTime !== this.opts.debounceTime
    ) {
      this._requestScheduler = this._createRequestScheduler();
    }
    const geometryChanged = adapterChanged || previous.tileSize !== this.opts.tileSize;
    if (sourceChanged || geometryChanged) {
      this._clearTileCache(previous.onTileUnload);
    }
    if (sourceChanged && this.opts.tileSource) {
      this._initializeTileSource(this.opts.tileSource).catch(() => {});
    }
    if (
      sourceChanged ||
      geometryChanged ||
      explicitBoundsChanged ||
      previous.extent !== this.opts.extent ||
      previous.minZoom !== this.opts.minZoom ||
      previous.maxZoom !== this.opts.maxZoom ||
      previous.visibleMinZoom !== this.opts.visibleMinZoom ||
      previous.visibleMaxZoom !== this.opts.visibleMaxZoom ||
      previous.zoomOffset !== this.opts.zoomOffset ||
      previous.zRange !== this.opts.zRange ||
      previous.refinementStrategy !== this.opts.refinementStrategy
    ) {
      this._notifyUpdate();
    }
  }

  /** Aborts pending requests, clears consumers, and notifies listeners about unloaded tiles. */
  finalize(): void {
    if (this._finalized) return;
    this._finalized = true;
    this._lifecycleVersion++;
    const tiles = [...this._cache.getTiles()];
    this._cache.resetStorage();
    this.cache._detachTileset(this._cache);
    this._tiles = Object.freeze([]);
    this._consumers.clear();

    for (const tile of tiles) {
      this._handleTileUnload(tile);
    }
    this._unloadedTileCount = 0;
    this._updateStats();
  }

  /** Marks a cached tile stale for the next traversal, retaining its current payload. */
  invalidateTile(tile: Tile2D<DataT>): void {
    if (this._cache.peekTile(tile.id) !== tile) return;
    if (tile.contentState === 'loading') this.stats.get('Loading Tiles').decrementCount();
    cancelTileLoad(tile, true);
    this._scheduleStatsUpdate();
  }

  /** Marks selected and visible fallback tiles stale and drops unused cached tiles. */
  reloadAll(): void {
    const selectedTiles = this._getSelectedTilesUnion();
    const visibleTiles = this._getVisibleTilesUnion();
    for (const tile of this._cache.getTiles()) {
      const id = tile.id;
      if (!selectedTiles.has(tile) && !visibleTiles.has(tile)) {
        this._cache.removeTile(id);
        this._handleTileUnload(tile);
        this._dirty = true;
      } else {
        this.invalidateTile(tile);
      }
    }
    this.prepareTiles();
    this._updateStats();
  }

  /**
   * Replaces a consumer's selection, visible placeholders and optional speculative requests.
   * Coverage maps fallback tiles to ranks. Destination indices load in the supplied order.
   * Omit either option to release that group for this consumer.
   */
  updateConsumer(
    id: symbol,
    selectedTiles: readonly Tile2D<DataT>[],
    visibleTiles: readonly Tile2D<DataT>[],
    {coverageTiles, preloadIndices = []}: Tileset2DConsumerOptions<DataT> = {}
  ): void {
    const previous = this._consumers.get(id);
    const consumer: ConsumerState<DataT> = {
      selectedTiles: new Set(selectedTiles),
      visibleTiles: new Set(visibleTiles),
      coverage: new Map(coverageTiles),
      preloads: new Map()
    };
    this._consumers.set(id, consumer);
    if (preloadIndices.length) this._preloadTiles(consumer, preloadIndices);
    this._pruneRequests(previous);
    this._resizeCache();
    this._updateStats();
  }

  /**
   * Request immediate parents and specified coarse ancestors, keeping the best rank per tile.
   * Call before prepareTiles and pass the result as coverageTiles to updateConsumer.
   * Use the first ancestor at or below each coarse target. Selection and visibility remain under the caller's control.
   */
  getCoverageTiles(
    selectedTiles: readonly Tile2D<DataT>[],
    {coverageZoom, fallbackZoom = coverageZoom}: Tileset2DCoverageOptions
  ): Map<Tile2D<DataT>, number> {
    if (
      !Number.isFinite(coverageZoom) ||
      !Number.isFinite(fallbackZoom) ||
      fallbackZoom > coverageZoom
    ) {
      throw new RangeError('Expected finite levels with fallbackZoom <= coverageZoom.');
    }
    const minimum = this._getMinimumTileZoom();
    const maximum = this._maxZoom ?? Infinity;
    const coverage = Math.max(minimum, Math.min(maximum, coverageZoom));
    const fallback = Math.max(minimum, Math.min(maximum, fallbackZoom));
    const selectedIds = new Set(selectedTiles.map(tile => tile.id));
    const candidates = new Map<string, {index: TileIndex; rank: number}>();

    for (const tile of selectedTiles) {
      let index = tile.index;
      let zoom = tile.zoom;
      let immediate = true;
      while (zoom > fallback) {
        const parent = this._getResolvedParent(index, zoom, minimum);
        if (!parent) break;
        index = parent.index;
        const parentZoom = parent.zoom;
        // Detect crossings so sparse hierarchies and fractional targets retain coverage.
        let rank: number | null = null;
        if (immediate && parentZoom >= coverage) {
          rank = 0;
        } else if (zoom > coverage && parentZoom <= coverage) {
          rank = 1;
        } else if (parentZoom <= fallback) {
          rank = 2;
        }
        zoom = parentZoom;
        immediate = false;
        if (rank === null || zoom > maximum) continue;
        const id = this.getTileId(index);
        if (!selectedIds.has(id) && rank < (candidates.get(id)?.rank ?? Infinity)) {
          candidates.set(id, {index, rank});
        }
      }
    }

    // Start higher priority loads first, even before the consumer registers its ranks.
    const tiles = new Map<Tile2D<DataT>, number>();
    for (const {index, rank} of [...candidates.values()].sort((a, b) => a.rank - b.rank)) {
      tiles.set(this.getTile(index, true), rank);
    }
    return tiles;
  }

  /** Rebuilds parent/child links if the cache changed since the last traversal. */
  prepareTiles(): void {
    if (this._dirty) {
      this._rebuildTree();
      this._syncTiles();
      this._dirty = false;
    }
  }

  /** Select destination indices while preserving the active view used to derive tile metadata. */
  getPreloadIndices(context: Tileset2DViewOptions<ViewStateT>): TileIndex[] {
    const activeContext = this._lastTileContext;
    try {
      return this.getTileIndices(context);
    } finally {
      this._lastTileContext = activeContext;
    }
  }

  /** Returns tile indices needed to cover a viewport. */
  getTileIndices({
    viewState,
    maxZoom,
    minZoom,
    zRange,
    modelMatrix,
    modelMatrixInverse
  }: Tileset2DViewOptions<ViewStateT>): TileIndex[] {
    const {adapter, tileSize, extent, zoomOffset} = this.opts;
    if (!adapter) {
      throw new Error('Tileset2D requires an adapter before tile traversal can be used.');
    }
    const traversalExtent =
      adapter.useSourceExtent === false && !('extent' in this._baseOpts) ? null : extent;
    if (traversalExtent) adapter.validateExtent?.(traversalExtent);
    this._lastTileContext = {viewState, tileSize};
    return adapter.getTileIndices({
      viewState,
      maxZoom: maxZoom ?? ('maxZoom' in this._baseOpts ? this._maxZoom : undefined),
      minZoom: minZoom ?? ('minZoom' in this._baseOpts ? this._minZoom : undefined),
      zRange,
      tileSize,
      extent: normalizeBounds(traversalExtent),
      modelMatrix,
      modelMatrixInverse,
      zoomOffset,
      visibleMinZoom: this.opts.visibleMinZoom,
      visibleMaxZoom: this.opts.visibleMaxZoom
    });
  }

  /** Returns the stable cache id for a tile index. */
  getTileId(index: TileIndex): string {
    return this.opts.adapter?.getTileId?.(index) ?? `${index.x}-${index.y}-${index.z}`;
  }

  /** Returns the zoom level represented by a tile index. */
  getTileZoom(index: TileIndex): number {
    const zoom = this.opts.adapter?.getTileZoom?.(index) ?? index.z;
    if (!Number.isFinite(zoom)) throw new RangeError('Tile zoom must be finite.');
    return zoom;
  }

  /** Returns derived metadata used to initialize a tile header. */
  getTileMetadata(index: TileIndex): Omit<Tile2DHeader, 'index' | 'id' | 'zoom'> {
    if (!this._lastTileContext) {
      throw new Error('Tileset2D metadata requested before traversal context was set.');
    }
    if (!this.opts.adapter) {
      throw new Error('Tileset2D requires an adapter before tile metadata can be derived.');
    }
    return {
      ...this.opts.adapter.getTileMetadata?.(this._lastTileContext, index),
      bbox: this.opts.adapter.getTileBoundingBox(this._lastTileContext, index)
    };
  }

  /** Returns the parent tile index in the quadtree. */
  getParentIndex(index: TileIndex): TileIndex | null {
    if (this.opts.adapter?.getParentIndex) return this.opts.adapter.getParentIndex(index);
    return {x: Math.floor(index.x / 2), y: Math.floor(index.y / 2), z: index.z - 1};
  }

  /**
   * Returns a cached tile, updating its LRU recency, and optionally creates and loads it.
   * Cache/loading counters update immediately; request statistics notifications are coalesced.
   */
  getTile(index: TileIndex, create: true): Tile2D<DataT>;
  getTile(index: TileIndex, create?: false): Tile2D<DataT> | undefined;
  getTile(index: TileIndex, create?: boolean): Tile2D<DataT> | undefined {
    if (this._finalized && create) throw new Error('Cannot load tiles after finalization');
    index = this.opts.adapter?.resolveTileIndex?.(index) ?? index;
    const id = this.getTileId(index);
    let tile = this._cache.peekTile(id);
    let needsReload = false;

    if (!tile && create) {
      const metadata = this.getTileMetadata(index);
      const {adapter} = this.opts;
      const context = this._lastTileContext!;
      tile = new Tile2D<DataT>(
        {
          ...metadata,
          index,
          id,
          zoom: this.getTileZoom(index)
        },
        {
          outline: adapter?.getTileOutline?.(context, index),
          cullBoundingBox: adapter?.getTileCullBoundingBox?.(context, index)
        }
      );
      needsReload = true;
      this._dirty = true;
      this._cache.touchTile(tile);
      this._setStatCount('Tiles In Cache', this._cache.size);
      this._scheduleStatsUpdate();
    } else if (tile) {
      needsReload = tile.needsReload;
      this._cache.touchTile(tile);
    }

    if (tile && needsReload && create) {
      const onTileDiscard = this.opts.onTileDiscard;
      loadTileContent(tile, {
        getData: this.opts.getTileData,
        requestScheduler: this._requestScheduler,
        getPriority: () => this.getTileRequestPriority(tile),
        onLoad: this._handleTileLoad.bind(this),
        onDiscard: (content, discardedTile) => {
          onTileDiscard?.(discardedTile, content);
          for (const listener of this._listeners) listener.onTileDiscard?.(discardedTile, content);
        },
        onError: this._handleTileError.bind(this)
      }).catch(() => {});
      this.stats.get('Loading Tiles').incrementCount();
      this._scheduleStatsUpdate();
    }

    return tile;
  }

  /** Loads metadata from a TileSource and reapplies derived option overrides. */
  private async _initializeTileSource(tileSource: TileSource): Promise<void> {
    const lifecycleVersion = this._lifecycleVersion;
    const sourceGeneration = this._sourceMetadataGeneration;
    try {
      const metadata = await tileSource.getMetadata();
      if (
        lifecycleVersion !== this._lifecycleVersion ||
        sourceGeneration !== this._sourceMetadataGeneration ||
        tileSource !== this.opts.tileSource
      ) {
        return;
      }
      this.sourceMetadata = metadata;
      this._sourceMetadataOverrides = this._getMetadataOverrides(this.sourceMetadata);
      this._applyResolvedOptions();
      this._notifyUpdate();
    } catch (error: any) {
      if (
        lifecycleVersion !== this._lifecycleVersion ||
        sourceGeneration !== this._sourceMetadataGeneration ||
        tileSource !== this.opts.tileSource
      ) {
        return;
      }
      const normalizedError =
        error instanceof Error ? error : new Error(`TileSource metadata error: ${String(error)}`);
      this._notifyError(normalizedError);
    }
  }

  /** Resolves defaults, metadata overrides, and caller options into runtime settings. */
  private _applyResolvedOptions(): void {
    const resolvedOpts = {
      ...DEFAULT_TILESET2D_PROPS,
      ...this._sourceMetadataOverrides,
      ...this._baseOpts
    } as Required<Tileset2DProps<DataT, ViewStateT>>;

    resolvedOpts.source = resolvedOpts.tileSource;
    if (resolvedOpts.tileSource) {
      const tileSource = resolvedOpts.tileSource;
      resolvedOpts.getTileData = (loadProps: TileLoadProps) =>
        tileSource.getTileData(loadProps) as Promise<DataT | null> | DataT | null;
    }

    this.opts = resolvedOpts;
    this._maxZoom =
      typeof this.opts.maxZoom === 'number' && Number.isFinite(this.opts.maxZoom)
        ? Math.floor(this.opts.maxZoom)
        : undefined;
    this._minZoom =
      typeof this.opts.minZoom === 'number' && Number.isFinite(this.opts.minZoom)
        ? Math.ceil(this.opts.minZoom)
        : undefined;
  }

  /** Maps TileSource metadata into supported tileset options. */
  private _getMetadataOverrides(
    metadata: TileSourceMetadata | null
  ): Partial<Tileset2DProps<DataT, ViewStateT>> {
    if (!metadata) {
      return {};
    }
    const overrides: Partial<Tileset2DProps<DataT, ViewStateT>> = {};
    if (Number.isFinite(metadata.minZoom)) {
      overrides.minZoom = metadata.minZoom;
    }
    if (Number.isFinite(metadata.maxZoom)) {
      overrides.maxZoom = metadata.maxZoom;
    }
    if (metadata.boundingBox) {
      overrides.extent = [
        metadata.boundingBox[0][0],
        metadata.boundingBox[0][1],
        metadata.boundingBox[1][0],
        metadata.boundingBox[1][1]
      ];
    }
    return overrides;
  }

  /** Handles successful tile loads. */
  private _handleTileLoad(tile: Tile2D<DataT>): void {
    const lifecycleVersion = this._lifecycleVersion;
    if (this._cache.peekTile(tile.id) !== tile) {
      return;
    }
    this._cache.updateTileBytes(tile);
    this.opts.onTileLoad?.(tile);
    if (this._cache.peekTile(tile.id) !== tile) {
      return;
    }
    this._resizeCache();
    this._updateStats();
    for (const listener of this._listeners) {
      if (lifecycleVersion !== this._lifecycleVersion) {
        return;
      }
      listener.onTileLoad?.(tile);
    }
  }

  /** Handles tile load failures. */
  private _handleTileError(error: any, tile: Tile2D<DataT>): void {
    const lifecycleVersion = this._lifecycleVersion;
    if (this._cache.peekTile(tile.id) !== tile) {
      return;
    }
    this._cache.updateTileBytes(tile);
    this.opts.onTileError?.(error, tile);
    if (this._cache.peekTile(tile.id) !== tile) {
      return;
    }
    this._resizeCache();
    this._updateStats();
    for (const listener of this._listeners) {
      if (lifecycleVersion !== this._lifecycleVersion) {
        return;
      }
      listener.onTileError?.(error, tile);
    }
  }

  /** Handles tile eviction from cache. */
  private _handleTileUnload(
    tile: Tile2D<DataT>,
    onTileUnload: (tile: Tile2D<DataT>) => void = this.opts.onTileUnload
  ): void {
    cancelTileLoad(tile);
    for (const consumer of this._consumers.values()) {
      consumer.coverage.delete(tile);
      consumer.preloads.delete(tile);
    }
    this._unloadedTileCount++;
    onTileUnload?.(tile);
    for (const listener of this._listeners) {
      listener.onTileUnload?.(tile);
    }
  }

  /** Notifies listeners that metadata or effective options changed. */
  private _notifyUpdate(): void {
    this._traversalRevision++;
    for (const listener of this._listeners) {
      listener.onUpdate?.();
    }
  }

  /** Notifies listeners about asynchronous metadata errors. */
  private _notifyError(error: Error): void {
    for (const listener of this._listeners) {
      listener.onError?.(error);
    }
  }

  /** Coalesces tile-request notifications without scanning the cache per requested tile. */
  private _scheduleStatsUpdate(): void {
    if (this._statsUpdateScheduled) {
      return;
    }
    this._statsUpdateScheduled = true;
    queueMicrotask(() => {
      if (this._statsUpdateScheduled) {
        this._updateStats();
      }
    });
  }

  /** Recomputes absolute counters and publishes a consistent batch snapshot. */
  private _updateStats(): void {
    this._statsUpdateScheduled = false;
    this._setStatCount('Tiles In Cache', this._cache.size);
    this._setStatCount('Cache Size', this.cacheByteSize);
    this._setStatCount('Visible Tiles', this.visibleTiles.length);
    this._setStatCount('Selected Tiles', this.selectedTiles.length);
    this._setStatCount('Loading Tiles', this.loadingTiles.length);
    this._setStatCount('Unloaded Tiles', this._unloadedTileCount);
    this._setStatCount('Consumers', this._consumers.size);

    for (const listener of this._listeners) {
      listener.onStatsChange?.(this.stats);
    }
  }

  /** Writes an absolute count into a probe.gl stat. */
  private _setStatCount(name: string, value: number): void {
    this.stats.get(name).reset().addCount(value);
  }

  /** Returns the union of selected tiles across all consumers. */
  private _getSelectedTilesUnion(): Set<Tile2D<DataT>> {
    const union = new Set<Tile2D<DataT>>();
    for (const consumer of this._consumers.values()) {
      for (const tile of consumer.selectedTiles) {
        union.add(tile);
      }
    }
    return union;
  }

  /** Returns the union of visible tiles across all consumers. */
  private _getVisibleTilesUnion(): Set<Tile2D<DataT>> {
    const union = new Set<Tile2D<DataT>>();
    for (const consumer of this._consumers.values()) {
      for (const tile of consumer.visibleTiles) {
        union.add(tile);
      }
    }
    return union;
  }

  /** Collects only live requests. An evicted tile cannot reserve a slot for a later load. */
  private _retainedTiles(kind: 'coverage' | 'preloads'): Set<Tile2D<DataT>> {
    const tiles = new Set<Tile2D<DataT>>();
    for (const consumer of this._consumers.values()) {
      for (const tile of consumer[kind].keys()) {
        if (this._cache.peekTile(tile.id) === tile) tiles.add(tile);
      }
    }
    return tiles;
  }

  /** Reserves space for current views and coverage before admitting speculative loads. */
  private _preloadTiles(consumer: ConsumerState<DataT>, indices: readonly TileIndex[]): void {
    const retained = new Set([
      ...this._getSelectedTilesUnion(),
      ...this._getVisibleTilesUnion(),
      ...this._retainedTiles('coverage'),
      ...this._retainedTiles('preloads')
    ]);
    const {maxEntries, maxBytes, largestTileBytes} = this._cache;
    // Reserve for pending loads using the largest observed payload. Until the first
    // measurement, allow only one speculative request across all consumers.
    let remaining = maxBytes;
    if (Number.isFinite(maxBytes)) {
      for (const tile of retained) {
        remaining -=
          tile.contentState === 'loading'
            ? Math.max(tile.byteLength, largestTileBytes ?? 0)
            : tile.byteLength;
      }
      if (largestTileBytes === null) {
        for (const tile of this._retainedTiles('preloads')) {
          if (tile.contentState === 'loading') remaining = 0;
        }
      }
    }
    for (const index of indices) {
      const resolved = this.opts.adapter?.resolveTileIndex?.(index) ?? index;
      const cached = this._cache.peekTile(this.getTileId(resolved));
      if (cached && consumer.preloads.has(cached)) continue;
      if (!cached || !retained.has(cached)) {
        if (retained.size >= maxEntries) continue;
        if (Number.isFinite(maxBytes)) {
          const cost = cached?.isSettled ? cached.byteLength : (largestTileBytes ?? maxBytes);
          if (remaining <= 0 || cost > remaining) continue;
          remaining -= cost;
        }
      }
      const tile = this.getTile(index, true);
      retained.add(tile);
      consumer.preloads.set(tile, consumer.preloads.size);
    }
  }

  /** Returns the current scheduling rank. Lower values run first across all consumers. */
  getTileRequestPriority(tile: Tile2D<DataT>): number {
    let preload = Infinity;
    let coverage = Infinity;
    let current = false;
    for (const consumer of this._consumers.values()) {
      preload = Math.min(preload, consumer.preloads.get(tile) ?? Infinity);
      coverage = Math.min(coverage, consumer.coverage.get(tile) ?? Infinity);
      current ||= consumer.selectedTiles.has(tile) || consumer.visibleTiles.has(tile);
    }
    if (Number.isFinite(preload)) return preload / (preload + 1);
    return current || !Number.isFinite(coverage) ? 1 : 2 + Math.max(0, coverage);
  }

  /** Cancels low-priority requests when consumers no longer need them. */
  private _pruneRequests(previous?: ConsumerState<DataT>): void {
    const {maxRequests = 0} = this.opts;
    const selectedTiles = this._getSelectedTilesUnion();
    const visibleTiles = this._getVisibleTilesUnion();
    const coverage = this._retainedTiles('coverage');
    const preloads = this._retainedTiles('preloads');
    const abortCandidates: Tile2D<DataT>[] = [];
    let ongoingRequestCount = 0;

    for (const tile of this._cache.getTiles()) {
      if (tile.contentState === 'loading') {
        ongoingRequestCount++;
        if (
          !selectedTiles.has(tile) &&
          !visibleTiles.has(tile) &&
          !coverage.has(tile) &&
          !preloads.has(tile)
        ) {
          if (previous?.preloads.has(tile) || previous?.coverage.has(tile)) {
            cancelTileLoad(tile);
            ongoingRequestCount--;
          } else {
            abortCandidates.push(tile);
          }
        }
      }
    }

    while (maxRequests > 0 && ongoingRequestCount > maxRequests && abortCandidates.length > 0) {
      const tile = abortCandidates.shift();
      if (tile) {
        cancelTileLoad(tile);
      }
      ongoingRequestCount--;
    }
  }

  /** Clears source-dependent cache entries and consumer selections when identity changes. */
  private _clearTileCache(onTileUnload: (tile: Tile2D<DataT>) => void): void {
    const discardedTiles = Array.from(this._cache.getTiles());
    this._cache.resetStorage();
    this._tiles = Object.freeze([]);

    this._lastTileContext = null;
    this._dirty = false;
    for (const consumer of this._consumers.values()) {
      consumer.selectedTiles.clear();
      consumer.visibleTiles.clear();
      consumer.coverage.clear();
      consumer.preloads.clear();
    }
    for (const tile of discardedTiles) {
      this._handleTileUnload(tile, onTileUnload);
    }
    this._updateStats();
  }

  /** Rebuilds parent and child links for all cached tiles. */
  private _rebuildTree(): void {
    for (const tile of this._cache.getTiles()) {
      resetTileLinks(tile);
    }
    for (const tile of this._cache.getTiles()) {
      linkTile(tile, this._getNearestAncestor(tile));
    }
  }

  /** Updates the sorted tile list used by traversal and rendering. */
  private _syncTiles(): void {
    const tiles = Array.from(this._cache.getTiles());
    tiles.sort((tile1, tile2) => tile1.zoom - tile2.zoom);
    this._tiles = Object.freeze(tiles);
  }

  /** Evicts unused cached tiles when configured cache limits are exceeded. */
  private _resizeCache(): void {
    if (this._cache.isOverBudget()) {
      const pinned = new Set(this.visibleTiles);
      const coverage = this._retainedTiles('coverage');
      const preloads = this._retainedTiles('preloads');
      this._cache.evictTiles(
        tile => {
          if (pinned.has(tile)) return Infinity;
          if (coverage.has(tile)) return 2;
          return preloads.has(tile) ? 1 - this.getTileRequestPriority(tile) : 0;
        },
        tile => {
          this._dirty = true;
          this._handleTileUnload(tile);
        }
      );
    }

    if (this._dirty) {
      this._rebuildTree();
      this._syncTiles();
      this._dirty = false;
    }
  }

  /** Custom ranks can extend below zero. XYZ traversal defaults to a root at level zero. */
  private _getMinimumTileZoom(): number {
    return this._minZoom ?? (this.opts.adapter?.getTileZoom ? -Infinity : 0);
  }

  /** Resolve aliases before comparing ranks or looking up an ancestor in the cache. */
  private _getResolvedParent(
    index: TileIndex,
    zoom: number,
    minimum: number
  ): {index: TileIndex; zoom: number} | null {
    const {adapter} = this.opts;
    if (!adapter?.getParentIndex && adapter?.getTileZoom && index.z <= 0) return null;
    const parent = this.getParentIndex(index);
    if (!parent) return null;
    const resolved = adapter?.resolveTileIndex?.(parent) ?? parent;
    const parentZoom = this.getTileZoom(resolved);
    if (parentZoom >= zoom) {
      throw new RangeError('A tile parent must have a lower level index.');
    }
    return parentZoom < minimum ? null : {index: resolved, zoom: parentZoom};
  }

  /** Finds the nearest cached ancestor tile for placeholder rendering. */
  private _getNearestAncestor(tile: Tile2D<DataT>): Tile2D<DataT> | null {
    const minimum = this._getMinimumTileZoom();
    let index = tile.index;
    let zoom = tile.zoom;
    while (zoom > minimum) {
      const parent = this._getResolvedParent(index, zoom, minimum);
      if (!parent) return null;
      index = parent.index;
      zoom = parent.zoom;
      const cached = this._cache.peekTile(this.getTileId(index));
      if (cached) return cached;
    }
    return null;
  }
}

function normalizeBounds(extent: number[] | null | undefined) {
  return extent && extent.length === 4 ? (extent as [number, number, number, number]) : undefined;
}

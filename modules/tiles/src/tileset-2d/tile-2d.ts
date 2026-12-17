// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/* eslint-env browser */
import type {GeoBoundingBox, TileBoundingBox, TileIndex, TileLoadProps} from './types';

/** One scheduler admission. Reloading a tile creates a fresh handle and signal. */
export type Tile2DRequest<DataT = any> = {
  /** Shared tile whose payload is requested. */
  readonly tile: Tile2D<DataT>;
  /** Aborted when this request is canceled or superseded. */
  readonly signal: AbortSignal;
};

/** Minimal interface implemented by RequestScheduler and tile-aware schedulers. */
export interface Tile2DRequestScheduler<DataT = any> {
  /** Return null to cancel, or a token that is released after loading. */
  scheduleRequest(
    request: Tile2DRequest<DataT>,
    getPriority: (request: Tile2DRequest<DataT>) => number
  ): Promise<{done: () => void} | null>;
}

/** Internal options for loading tile content. */
type Tile2DLoadDataProps<DataT = any> = {
  /** Shared request scheduler for throttling tile fetches. */
  requestScheduler: Tile2DRequestScheduler<DataT>;
  /** Re-evaluated while queued. Lower values run first. */
  getPriority?: () => number;
  /** Application-provided tile data loader. */
  getData: (props: TileLoadProps) => Promise<DataT | null> | DataT | null;
  /** Callback fired after tile content resolves successfully. */
  onLoad: (tile: Tile2D<DataT>) => void;
  /** Callback fired when canceled or superseded work returns a non-null payload. */
  onDiscard?: (content: DataT, tile: Tile2D<DataT>) => void;
  /** Callback fired after tile content fails to load. */
  onError: (error: any, tile: Tile2D<DataT>) => void;
};

/** Lifecycle of a 2D tile payload. Empty responses are ready, errors are failed. */
export type Tile2DContentState = 'unloaded' | 'loading' | 'ready' | 'expired' | 'failed';

/** Identity and adapter metadata for a tile, independent of its current payload. */
export type Tile2DHeader = Readonly<Omit<TileLoadProps, 'signal'> & {zoom: number}>;

/** Only the tileset implementation can update a tile's request and tree links. */
const state = Symbol('tileState');

/** Stable cache entry shared by all views of a tileset. */
export class Tile2D<DataT = any> {
  /** Mutable lifecycle state, private to this module. */
  readonly [state] = {
    content: null as DataT | null,
    contentState: 'unloaded' as Tile2DContentState,
    error: null as Error | null,
    controller: null as AbortController | null,
    loader: undefined as Promise<void> | undefined,
    parent: null as Tile2D<DataT> | null,
    children: [] as Tile2D<DataT>[]
  };

  /** Stable cache identifier. */
  readonly id: string;
  /** Native tile coordinates. */
  readonly index: TileIndex;
  /** Resolved level of detail. */
  readonly zoom: number;
  /** Structured tile bounds. */
  readonly bbox: TileBoundingBox;
  /** Approximate longitude/latitude ring for prioritization. Unsuitable for hard culling. */
  readonly outline?: number[][] | null;
  /** Conservative geographic bounds. Missing or null bounds cannot exclude a tile. */
  readonly cullBoundingBox?: GeoBoundingBox | null;
  /** Native matrix identifier. */
  readonly tileMatrix?: string;
  /** Native coordinate reference system. */
  readonly crs?: string;
  /** Logical dimensions in pixels. */
  readonly tileSize?: readonly [number, number];
  /** Application metadata. */
  readonly userData?: Record<string, any>;
  /** Bounds as minimum and maximum coordinates. */
  readonly boundingBox: [min: number[], max: number[]];

  /** Creates a tile from the resolved index and adapter metadata. */
  constructor(
    readonly header: Tile2DHeader,
    geometry?: Pick<Tile2D<DataT>, 'outline' | 'cullBoundingBox'>
  ) {
    this.outline = geometry?.outline;
    this.cullBoundingBox = geometry?.cullBoundingBox;
    const {bbox} = header;
    this.id = header.id;
    this.index = header.index;
    this.zoom = header.zoom;
    this.bbox = bbox;
    this.tileMatrix = header.tileMatrix;
    this.crs = header.crs;
    this.tileSize = header.tileSize;
    this.userData = header.userData;
    this.boundingBox =
      'west' in bbox
        ? [
            [bbox.west, bbox.south],
            [bbox.east, bbox.north]
          ]
        : [
            [Math.min(bbox.left, bbox.right), Math.min(bbox.top, bbox.bottom)],
            [Math.max(bbox.left, bbox.right), Math.max(bbox.top, bbox.bottom)]
          ];
  }

  /** Closest cached ancestor. */
  get parent(): Tile2D<DataT> | null {
    return this[state].parent;
  }

  /** Cached descendants linked directly to this tile. */
  get children(): readonly Tile2D<DataT>[] {
    return this[state].children;
  }

  /** Current payload, retained while a replacement is loading. */
  get content(): DataT | null {
    return this[state].content;
  }

  /** Current request state. */
  get contentState(): Tile2DContentState {
    return this[state].contentState;
  }

  /** Last request failure, cleared on retry. */
  get error(): Error | null {
    return this[state].error;
  }

  /** Whether the latest request succeeded, including an empty response. */
  get contentReady(): boolean {
    return this.contentState === 'ready';
  }

  /** Whether the latest request has succeeded or failed. */
  get isSettled(): boolean {
    return this.contentReady || this.contentState === 'failed';
  }

  /** Whether traversal should request fresh content. */
  get needsReload(): boolean {
    return this.contentState === 'expired' || this.contentState === 'unloaded';
  }

  /** Waits for pending work, including replacement requests, and returns the available payload. */
  async whenReady(): Promise<DataT | null> {
    while (this[state].loader) await this[state].loader;
    return this.content;
  }

  /** Estimated byte size of the cached payload. */
  get byteLength(): number {
    const bytes = (this.content as any)?.byteLength;
    return Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  }
}

/** Clears old links before the tileset rebuilds its hierarchy. */
export function resetTileLinks(tile: Tile2D): void {
  tile[state].parent = null;
  tile[state].children.length = 0;
}

/** Links a cached tile to its nearest ancestor. */
export function linkTile(tile: Tile2D, parent: Tile2D | null): void {
  tile[state].parent = parent;
  parent?.[state].children.push(tile);
}

/** Cancels pending work, optionally invalidating an already settled result. */
export function cancelTileLoad(tile: Tile2D, invalidate = false): void {
  const current = tile[state];
  if (!invalidate && !current.controller) return;
  const controller = current.controller;
  current.controller = null;
  current.loader = undefined;
  current.contentState = invalidate || current.content !== null ? 'expired' : 'unloaded';
  controller?.abort();
}

/** Starts a request with a unique scheduler token for each generation. */
export function loadTileContent<DataT>(
  tile: Tile2D<DataT>,
  options: Tile2DLoadDataProps<DataT>
): Promise<void> {
  const current = tile[state];
  const controller = new AbortController();
  current.controller = controller;
  current.contentState = 'loading';
  current.error = null;
  current.loader = requestTileContent(tile, controller.signal, options);
  return current.loader;
}

/** Publishes only the result of the active request. */
async function requestTileContent<DataT>(
  tile: Tile2D<DataT>,
  signal: AbortSignal,
  {getData, requestScheduler, getPriority, onLoad, onDiscard, onError}: Tile2DLoadDataProps<DataT>
): Promise<void> {
  const current = tile[state];
  let content: DataT | null = null;
  let failure: Error | null = null;
  try {
    const token = await requestScheduler.scheduleRequest({tile, signal}, () =>
      signal.aborted ? -1 : (getPriority?.() ?? 1)
    );
    if (signal.aborted) {
      token?.done();
      return;
    }
    if (!token) {
      cancelTileLoad(tile);
      return;
    }
    try {
      content = await getData({...tile.header, signal});
    } finally {
      token.done();
    }
  } catch (error) {
    // A synchronous scheduler failure can precede assignment of the loader promise.
    await Promise.resolve();
    failure = normalizeTileError(error);
  }
  if (signal.aborted) {
    if (content != null) onDiscard?.(content, tile);
    return;
  }
  current.controller = null;
  current.loader = undefined;
  current.content = content;
  current.error = failure;
  current.contentState = failure ? 'failed' : 'ready';
  if (failure) onError(failure, tile);
  else onLoad(tile);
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

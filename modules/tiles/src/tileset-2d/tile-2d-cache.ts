// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Tile2DHeader} from './tile-2d-header';

/** High-water marks for one tile working set. Required tiles may exceed either limit. */
export type Tile2DCacheOptions = {
  /** Maximum entry count. Defaults to 100. */
  maxEntries?: number;
  /** Maximum estimated payload bytes. Defaults to unlimited. */
  maxBytes?: number;
};

/** Validates cache budgets before any attached state changes. */
function validateLimit(value: number, name: string): number {
  if (value !== Infinity && (!Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError(`${name} must be a nonnegative integer or Infinity`);
  }
  return value;
}

/** Single storage and accounting record for a tile. */
type Entry<DataT> = {
  /** Header owning the decoded payload. */
  tile: Tile2DHeader<DataT>;
  /** Bytes last charged for this entry. */
  bytes: number;
};

/** Internal storage for one attachment. A former owner cannot access a later attachment. */
export class Tile2DCacheStore<DataT> {
  /** Insertion order doubles as LRU order. */
  private readonly entries = new Map<string, Entry<DataT>>();
  /** Bytes charged for completed loads. */
  byteLength = 0;
  /** Conservative estimate for outstanding requests on this source. */
  largestTileBytes = 0;
  /** Entry high-water mark. */
  maxEntries = 100;
  /** Byte high-water mark. */
  maxBytes = Infinity;

  /** Sets both limits atomically. */
  setLimits({maxEntries = 100, maxBytes = Infinity}: Tile2DCacheOptions): void {
    const count = validateLimit(maxEntries, 'maxEntries');
    this.maxBytes = validateLimit(maxBytes, 'maxBytes');
    this.maxEntries = count;
  }

  /** Number of resident headers. */
  get size(): number {
    return this.entries.size;
  }

  /** Looks up a header without changing its eviction order. */
  get(id: string): Tile2DHeader<DataT> | undefined {
    return this.entries.get(id)?.tile;
  }

  /** Iterates in eviction order without touching entries. */
  *values(): IterableIterator<Tile2DHeader<DataT>> {
    for (const entry of this.entries.values()) yield entry.tile;
  }

  /** Inserts a new header or moves an existing header to the most recently used position. */
  touch(tile: Tile2DHeader<DataT>): void {
    const entry = this.entries.get(tile.id) ?? {tile, bytes: 0};
    this.entries.delete(tile.id);
    this.entries.set(tile.id, entry);
  }

  /** Charges only the change in payload size after a load or reload. */
  updateBytes(tile: Tile2DHeader<DataT>): void {
    const entry = this.entries.get(tile.id);
    if (entry?.tile !== tile) return;
    const bytes = tile.byteLength;
    this.byteLength += bytes - entry.bytes;
    entry.bytes = bytes;
    this.largestTileBytes = Math.max(this.largestTileBytes, bytes);
  }

  /** Releases a single entry and its last recorded charge. */
  delete(id: string): void {
    const entry = this.entries.get(id);
    if (entry) {
      this.byteLength -= entry.bytes;
      this.entries.delete(id);
    }
  }

  /** Drops every entry before the owner runs disposal callbacks. */
  clear(): void {
    this.entries.clear();
    this.byteLength = 0;
    this.largestTileBytes = 0;
  }

  /** Tests both high-water marks. */
  get overBudget(): boolean {
    return this.size > this.maxEntries || this.byteLength > this.maxBytes;
  }

  /** Evicts in ascending retention order with LRU as the tie breaker. Infinity pins an entry. */
  trim(
    rank: (tile: Tile2DHeader<DataT>) => number,
    unload: (tile: Tile2DHeader<DataT>) => void
  ): void {
    if (!this.overBudget) return;
    let available = this.maxBytes;
    const candidates: Array<Entry<DataT> & {rank: number}> = [];
    for (const {tile, bytes} of this.entries.values()) {
      const priority = rank(tile);
      if (priority === Infinity) available -= bytes;
      else candidates.push({tile, bytes, rank: priority});
    }
    // A payload that cannot fit beside pinned content must leave before it displaces useful peers.
    for (const candidate of candidates) {
      if (candidate.bytes > available) candidate.rank = -1;
    }
    candidates.sort((a, b) => a.rank - b.rank);
    for (const {tile} of candidates) {
      if (!this.overBudget) break;
      if (this.get(tile.id) !== tile) continue;
      this.delete(tile.id);
      unload(tile);
    }
  }
}

/** Decoded tile working set. Each instance can be attached to one live Tileset2D. */
export class Tile2DCache<DataT = any> {
  /** Storage for the current attachment. */
  private store = new Tile2DCacheStore<DataT>();
  /** Owner callbacks keep view state and disposal synchronized with public operations. */
  private owner?: {trim: () => void; clear: () => void};

  /** Creates an empty cache with optional entry and byte limits. */
  constructor(options: Tile2DCacheOptions = {}) {
    this.store.setLimits(options);
  }

  /** Number of resident entries, including pending loads. */
  get size(): number {
    return this.store.size;
  }
  /** Estimated retained payload bytes. */
  get byteLength(): number {
    return this.store.byteLength;
  }
  /** Entry budget. */
  get maxEntries(): number {
    return this.store.maxEntries;
  }
  /** Byte budget. */
  get maxBytes(): number {
    return this.store.maxBytes;
  }
  /** Looks up a tile and refreshes its recency. */
  get(id: string): Tile2DHeader<DataT> | undefined {
    const tile = this.store.get(id);
    if (tile) this.store.touch(tile);
    return tile;
  }
  /** Checks membership without changing eviction order. */
  has(id: string): boolean {
    return this.store.get(id) !== undefined;
  }
  /** Iterates from least to most recently used. */
  values(): IterableIterator<Tile2DHeader<DataT>> {
    return this.store.values();
  }
  /** Evicts eligible entries until within both budgets. */
  trim(): void {
    this.owner?.trim();
  }
  /** Releases all entries, including current selections, and cancels outstanding loads. */
  clear(): void {
    this.owner?.clear();
  }

  /** @internal Binds an exclusive owner and returns its storage. */
  _attach(owner: {trim: () => void; clear: () => void}): Tile2DCacheStore<DataT> {
    if (this.owner) throw new Error('Tile2DCache is already attached to a Tileset2D');
    this.owner = owner;
    return this.store;
  }

  /** @internal Severs the previous attachment before callbacks can reuse the cache. */
  _detach(store: Tile2DCacheStore<DataT>): void {
    if (this.store !== store) return;
    this.owner = undefined;
    this.store = new Tile2DCacheStore<DataT>();
    this.store.setLimits(store);
  }
}

import {RequestCache, RequestScheduler} from '@loaders.gl/core/loader-utils';
import {expect, test} from 'vitest';
import {
  Tile2D,
  Tile2DCache,
  type Tile2DRequest,
  Tileset2D,
  type Tileset2DAdapter,
  type TileLoadProps
} from '@loaders.gl/tiles/tileset-2d';
const TEST_ADAPTER: Tileset2DAdapter<null> = {
  getTileIndices: () => [
    {x: 0, y: 0, z: 0},
    {x: 1, y: 0, z: 0}
  ],
  getTileBoundingBox: (_context, index) => ({
    west: index.x,
    south: index.y,
    east: index.x + 1,
    north: index.y + 1
  })
};
test('Tileset2D#applies TileSource metadata overrides', async () => {
  const tileset = Tileset2D.fromTileSource(
    {
      async getMetadata() {
        return {
          minZoom: 2,
          maxZoom: 5,
          boundingBox: [
            [1, 2],
            [3, 4]
          ]
        };
      },
      async getTileData() {
        return [];
      }
    } as any,
    {adapter: TEST_ADAPTER}
  );
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(tileset.minZoom).toBe(2);
  expect(tileset.maxZoom).toBe(5);
  const indices = tileset.getTileIndices({viewState: null, zRange: null});
  expect(indices.length).toBe(2);
  tileset.finalize();
});
test('Tileset2D#tracks consumer visibility unions', async () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: async () => ({byteLength: 1})
  });
  const indices = tileset.getTileIndices({viewState: null, zRange: null});
  const firstTile = tileset.getTile(indices[0], true);
  const secondTile = tileset.getTile(indices[1], true);
  await Promise.all([firstTile.whenReady(), secondTile.whenReady()]);
  tileset.prepareTiles();
  const firstConsumer = Symbol('first');
  const secondConsumer = Symbol('second');
  tileset.attachConsumer(firstConsumer);
  tileset.attachConsumer(secondConsumer);
  tileset.updateConsumer(firstConsumer, [firstTile], [firstTile]);
  tileset.updateConsumer(secondConsumer, [secondTile], []);
  expect(tileset.selectedTiles.length).toBe(2);
  expect(tileset.visibleTiles.length).toBe(2);
  tileset.detachConsumer(secondConsumer);
  expect(tileset.selectedTiles.length).toBe(1);
  expect(tileset.visibleTiles.length).toBe(1);
  tileset.finalize();
});
test('Tileset2D#reloadAll keeps selected tiles and drops unused cached tiles', async () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: async ({id}) => ({id, byteLength: 1})
  });
  const indices = tileset.getTileIndices({viewState: null, zRange: null});
  const firstTile = tileset.getTile(indices[0], true);
  const secondTile = tileset.getTile(indices[1], true);
  await Promise.all([firstTile.whenReady(), secondTile.whenReady()]);
  tileset.prepareTiles();
  const consumerId = Symbol('consumer');
  tileset.attachConsumer(consumerId);
  tileset.updateConsumer(consumerId, [firstTile], [firstTile]);
  tileset.reloadAll();
  expect(tileset.getTile(firstTile.index)).toBeTruthy();
  expect(tileset.getTile(firstTile.index)?.needsReload).toBeTruthy();
  expect(tileset.getTile(secondTile.index)).toBeFalsy();
  expect(
    tileset.tiles.some(tile => tile.id === secondTile.id),
    'removed tiles no longer remain in the prepared tile list'
  ).toBeFalsy();
  tileset.finalize();
});
test('Tileset2D#setOptions recreates the request scheduler when throttling changes', () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: async () => null,
    maxRequests: 4,
    debounceTime: 0
  });
  const initialScheduler = (tileset as any)._requestScheduler;
  tileset.setOptions({maxRequests: 2});
  const updatedScheduler = (tileset as any)._requestScheduler;
  expect(updatedScheduler, 'scheduler recreated for maxRequests updates').not.toBe(
    initialScheduler
  );
  tileset.setOptions({tileSize: 512});
  expect(
    (tileset as any)._requestScheduler,
    'scheduler is reused when throttling options are unchanged'
  ).toBe(updatedScheduler);
  tileset.setOptions({debounceTime: 10});
  expect(
    (tileset as any)._requestScheduler,
    'scheduler recreated for debounceTime updates'
  ).not.toBe(updatedScheduler);
  tileset.finalize();
});
test('Tileset2D#caches failed tiles until reloadAll', async () => {
  let requestCount = 0;
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: async () => {
      requestCount++;
      throw new Error('boom');
    }
  });
  const [firstIndex] = tileset.getTileIndices({viewState: null, zRange: null});
  const failedTile = tileset.getTile(firstIndex, true);
  await failedTile.whenReady();
  expect(requestCount, 'first request failed once').toBe(1);
  expect(failedTile.contentState === 'failed', 'failed tile stores its error').toBeTruthy();
  expect(failedTile.error?.message, 'failed tile stores the error message').toBe('boom');
  expect(failedTile.content, 'failed tile keeps null content').toBe(null);
  const cachedTile = tileset.getTile(firstIndex, true);
  await cachedTile.whenReady();
  expect(requestCount, 'cached failed tile is not re-requested immediately').toBe(1);
  expect(cachedTile.contentState === 'failed', 'cached failed tile remains failed').toBeTruthy();
  tileset.reloadAll();
  const reloadedTile = tileset.getTile(firstIndex, true);
  await reloadedTile.whenReady();
  expect(requestCount, 'reloadAll allows failed tiles to be requested again').toBe(2);
  tileset.finalize();
});

test('Tileset2D validates traversal setup and derives tile identity metadata', () => {
  expect(() => new Tileset2D({} as any)).toThrow('requires either');
  const withoutAdapter = new Tileset2D({getTileData: () => null});
  expect(() => withoutAdapter.getTileIndices({viewState: null, zRange: null})).toThrow(
    'requires an adapter'
  );
  expect(() => withoutAdapter.getTileMetadata({x: 0, y: 0, z: 0})).toThrow(
    'before traversal context'
  );
  withoutAdapter.finalize();

  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: () => null,
    minZoom: 1.2,
    maxZoom: 4.8,
    extent: [1, 2, 3]
  });
  expect(tileset.minZoom).toBe(2);
  expect(tileset.maxZoom).toBe(4);
  expect(tileset.refinementStrategy).toBe('best-available');
  expect(tileset.adapter).toBe(TEST_ADAPTER);
  expect(tileset.getTileId({x: 2, y: 3, z: 4})).toBe('2-3-4');
  expect(tileset.getTileZoom({x: 2, y: 3, z: 4})).toBe(4);
  expect(tileset.getParentIndex({x: 3, y: 5, z: 4})).toEqual({x: 1, y: 2, z: 3});
  tileset.getTileIndices({viewState: null, zRange: null});
  expect(tileset.getTileMetadata({x: 2, y: 3, z: 4})).toEqual({
    bbox: {west: 2, south: 3, east: 3, north: 4}
  });
  expect(tileset.getTile({x: 9, y: 9, z: 9})).toBeUndefined();
  tileset.finalize();
});

test('Tileset2D emits listener callbacks and honors explicit metadata overrides', async () => {
  const events: string[] = [];
  const tileset = Tileset2D.fromTileSource(
    {
      async getMetadata() {
        return {
          minZoom: 2,
          maxZoom: 9,
          boundingBox: [
            [1, 2],
            [3, 4]
          ]
        };
      },
      async getTileData() {
        return {byteLength: 5};
      }
    } as any,
    {adapter: TEST_ADAPTER, minZoom: 4, maxCacheSize: 0}
  );
  const unsubscribe = tileset.subscribe({
    onUpdate: () => events.push('update'),
    onTileLoad: () => events.push('load'),
    onTileUnload: () => events.push('unload'),
    onTileError: () => events.push('tile-error'),
    onError: () => events.push('source-error'),
    onStatsChange: () => events.push('stats')
  });
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(tileset.minZoom).toBe(4);
  expect(tileset.maxZoom).toBe(9);
  expect(events).toContain('update');

  const [index] = tileset.getTileIndices({viewState: null, zRange: null});
  const tile = tileset.getTile(index, true);
  await tile.whenReady();
  expect(events).toContain('load');
  (tileset as any)._resizeCache();
  expect(events).toContain('unload');
  unsubscribe();
  const eventCount = events.length;
  (tileset as any)._notifyUpdate();
  expect(events).toHaveLength(eventCount);
  tileset.finalize();
});

test('Tileset2D reports non-Error metadata failures and rebuilds ancestor links', async () => {
  const errors: Error[] = [];
  const failingTileset = Tileset2D.fromTileSource(
    {
      async getMetadata() {
        throw 'offline';
      },
      getTileData() {
        return null;
      }
    } as any,
    {adapter: TEST_ADAPTER}
  );
  failingTileset.subscribe({onError: error => errors.push(error)});
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(errors[0].message).toContain('offline');
  expect((failingTileset as any)._getMetadataOverrides(null)).toEqual({});
  failingTileset.finalize();

  const tileset = new Tileset2D({adapter: TEST_ADAPTER, getTileData: () => ({byteLength: 1})});
  tileset.getTileIndices({viewState: null, zRange: null});
  const parent = tileset.getTile({x: 0, y: 0, z: 0}, true);
  const child = tileset.getTile({x: 1, y: 1, z: 1}, true);
  const grandchild = tileset.getTile({x: 3, y: 3, z: 2}, true);
  await Promise.all([parent.whenReady(), child.whenReady(), grandchild.whenReady()]);
  tileset.prepareTiles();
  expect(child.parent).toBe(parent);
  expect(grandchild.parent).toBe(child);
  expect(tileset.tiles.map(tile => tile.zoom)).toEqual([0, 1, 2]);
  expect(tileset.cacheByteSize).toBe(3);
  expect(tileset.unloadedTiles).toHaveLength(0);
  tileset.finalize();
  expect(tileset.tiles).toEqual([]);
  expect(tileset.cacheByteSize).toBe(0);
});

test('Tileset2D shares a scheduler across consumers and ranks destinations before coverage', async () => {
  const scheduler = new RequestScheduler({maxConcurrency: 1});
  const order: number[] = [];
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    requestScheduler: scheduler,
    getTileData: ({index}) => {
      order.push(index.x);
      return {byteLength: 1};
    }
  });
  const second = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: () => {
      order.push(10);
      return null;
    }
  });
  second.setOptions({requestScheduler: scheduler});
  second.setOptions({maxRequests: 8, debounceTime: 1});
  const [current, ancestor] = tileset.getTileIndices({viewState: null, zRange: null});
  second.getTileIndices({viewState: null, zRange: null});
  const fallback = tileset.getTile(ancestor, true);
  const selected = tileset.getTile(current, true);
  const other = second.getTile(current, true);
  const view = Symbol();
  const destination = {...current, x: 2};
  tileset.updateConsumer(view, [selected], [], {
    coverageTiles: new Map([[fallback, 0]]),
    preloadIndices: [destination, destination]
  });
  expect(tileset.selectedTiles).toEqual([selected]);
  expect(tileset.visibleTiles).toEqual([selected]);
  await Promise.all([
    fallback.whenReady(),
    selected.whenReady(),
    other.whenReady(),
    tileset.getTile(destination)!.whenReady()
  ]);
  expect(order).toEqual([2, 0, 10, 1]);
  expect(scheduler.activeRequestCount).toBe(0);
  tileset.finalize();
  second.finalize();
});

test('Tileset2D limits destination retention and releases only the last consumer’s requests', async () => {
  const loaded: number[] = [];
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    maxCacheSize: 3,
    maxRequests: 1,
    getTileData: ({index}) => {
      loaded.push(index.x);
      return {byteLength: 1};
    }
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  const selected = tileset.getTile(a, true);
  const fallback = tileset.getTile(b, true);
  const first = Symbol();
  const second = Symbol();
  const targets = [
    {...a, x: 2},
    {...a, x: 3}
  ];
  tileset.updateConsumer(first, [selected], [], {
    coverageTiles: new Map([[fallback, 0]]),
    preloadIndices: targets
  });
  const destination = tileset.getTile(targets[0])!;
  expect(destination.contentState === 'loading').toBe(true);
  expect(tileset.getTile(targets[1])).toBeUndefined();
  tileset.updateConsumer(second, [selected], [], {preloadIndices: targets});
  tileset.detachConsumer(first);
  expect(destination.contentState === 'loading').toBe(true);
  tileset.updateConsumer(second, [selected], []);
  await selected.whenReady();
  expect(loaded).toEqual([0]);
  expect(destination.contentState === 'loading').toBe(false);
  tileset.finalize();
});

test('Tileset2D zero byte budgets skip speculative loads and stale coverage does not reserve slots', () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    maxCacheSize: 1,
    maxCacheByteSize: 0,
    getTileData: () => null
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  const current = tileset.getTile(a, true);
  const coverage = tileset.getTile(b, true);
  const view = Symbol();
  const target = {...a, x: 2};
  tileset.updateConsumer(view, [current], [], {coverageTiles: new Map([[coverage, 0]])});
  expect(tileset.getTile(b)).toBeUndefined();
  tileset.setOptions({maxCacheSize: 2});
  const moving = Symbol();
  tileset.updateConsumer(moving, [], [], {preloadIndices: [target]});
  expect(tileset.getTile(target)).toBeUndefined();
  tileset.setOptions({maxCacheByteSize: null});
  tileset.updateConsumer(moving, [], [], {preloadIndices: [target]});
  expect(tileset.getTile(target)).toBeDefined();
  tileset.finalize();
});

test('Tileset2D restores local scheduling after a shared scheduler is removed', async () => {
  let calls = 0;
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    requestScheduler: {
      async scheduleRequest(handle, getPriority) {
        calls++;
        expect(getPriority?.(handle)).toBe(1);
        return {done: () => {}};
      }
    },
    getTileData: () => []
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  await tileset.getTile(a, true).whenReady();
  tileset.setOptions({requestScheduler: null});
  await tileset.getTile(b, true).whenReady();
  expect(calls).toBe(1);
  tileset.finalize();
});

test('Tileset2D keeps higher-ranked destinations as another view claims cache slots', () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    maxCacheSize: 4,
    getTileData: () => null
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  const selected = tileset.getTile(a, true);
  const fallback = tileset.getTile(b, true);
  const targets = [
    {...a, x: 2},
    {...a, x: 3}
  ];
  tileset.updateConsumer(Symbol(), [selected], [], {
    coverageTiles: new Map([[fallback, 0]]),
    preloadIndices: targets
  });
  const other = tileset.getTile({...a, x: 4}, true);
  tileset.updateConsumer(Symbol(), [other], []);
  expect(tileset.getTile(targets[1])).toBeUndefined();
  expect(tileset.getTile(targets[0])).toBeDefined();
  expect(tileset.getTile(b)).toBe(fallback);
  expect(tileset.tiles).toHaveLength(4);
  tileset.finalize();
});

test('Tileset2D reports scheduler rejection and can retry through the local queue', async () => {
  const error = new Error('scheduler unavailable');
  const failures: Error[] = [];
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    requestScheduler: {
      scheduleRequest() {
        throw error;
      }
    },
    getTileData: () => [1],
    onTileError: failure => failures.push(failure)
  });
  const [index] = tileset.getTileIndices({viewState: null, zRange: null});
  const tile = tileset.getTile(index, true);
  await tile.whenReady();
  expect(failures).toEqual([error]);
  expect(tile.contentState === 'loading').toBe(false);
  tileset.setOptions({requestScheduler: null});
  tileset.invalidateTile(tile);
  await tileset.getTile(index, true).whenReady();
  expect(tile.content).toEqual([1]);
  tileset.finalize();
});

test('a source request cache survives one tileset finalizing during a shared load', async () => {
  const cache = new RequestCache<number[]>({maxEntries: 2});
  let starts = 0;
  let finish!: (data: number[]) => void;
  const pending = new Promise<number[]>(resolve => {
    finish = resolve;
  });
  const options = {
    adapter: TEST_ADAPTER,
    maxRequests: 0,
    getTileData: ({id, signal}: TileLoadProps) =>
      cache.getOrLoad(
        id,
        async requestSignal => {
          starts++;
          const data = await pending;
          expect(requestSignal.aborted).toBe(false);
          return data;
        },
        signal
      )
  };
  const first = new Tileset2D(options);
  const second = new Tileset2D(options);
  const [index] = first.getTileIndices({viewState: null, zRange: null});
  second.getTileIndices({viewState: null, zRange: null});
  first.getTile(index, true);
  const tile = second.getTile(index, true);
  await Promise.resolve();
  expect(cache.pendingSize).toBe(1);
  first.finalize();
  finish([42]);
  await tile.whenReady();
  expect(tile.content).toEqual([42]);
  expect(starts).toBe(1);
  second.finalize();
  expect(cache.size).toBe(1);
  cache.clear();
});

test('source takes precedence and either name can replace it', async () => {
  const source = {getMetadata: async () => ({}), getTileData: async () => [1]} as any;
  const other = {...source, getTileData: async () => [2]};
  const tileset = new Tileset2D({source, tileSource: other, adapter: TEST_ADAPTER});
  const [index] = tileset.getTileIndices({viewState: null, zRange: null});
  expect(await tileset.getTile(index, true).whenReady()).toEqual([1]);
  tileset.setOptions({tileSource: other});
  expect(tileset.source).toBe(other);
  expect(tileset.tiles).toHaveLength(0);
  tileset.getTileIndices({viewState: null, zRange: null});
  expect(await tileset.getTile(index, true).whenReady()).toEqual([2]);
  tileset.setOptions({source});
  expect(tileset.source).toBe(source);
  tileset.finalize();
});

test('destination admission reserves bytes across consumers and evicts oversized arrivals', async () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    maxCacheSize: 5,
    maxCacheByteSize: 12,
    getTileData: ({index}) => ({byteLength: index.x === 3 ? 10 : 4})
  });
  const [index] = tileset.getTileIndices({viewState: null, zRange: null});
  const selected = tileset.getTile(index, true);
  const first = Symbol();
  const second = Symbol();
  const targets = [1, 2, 3].map(x => ({...index, x}));
  tileset.updateConsumer(first, [selected], [], {preloadIndices: targets});
  tileset.updateConsumer(second, [], [], {preloadIndices: targets.slice(1)});
  expect(tileset.cache.getStats().size).toBe(2);
  await Promise.all([selected.whenReady(), tileset.getTile(targets[0])!.whenReady()]);
  tileset.updateConsumer(second, [], [], {preloadIndices: targets.slice(1)});
  expect(tileset.getTile(targets[2])).toBeUndefined();
  await tileset.getTile(targets[1])!.whenReady();
  expect(tileset.cache.getStats().byteLength).toBe(12);
  tileset.updateConsumer(second, [], [], {preloadIndices: [targets[2]]});
  await tileset.getTile(targets[2])!.whenReady();
  expect(tileset.getTile(targets[2])).toBeUndefined();
  expect(tileset.cache.getStats().byteLength).toBe(12);
  expect(tileset.getTile(targets[0])).toBeDefined();
  expect(tileset.getTile(targets[1])).toBeDefined();
  expect(tileset.selectedTiles).toEqual([selected]);
  tileset.updateConsumer(second, [], [], {preloadIndices: [targets[2]]});
  expect(tileset.getTile(targets[2])).toBeUndefined();
  tileset.finalize();
});

test('Tile2D separates stable metadata, empty success and failed reloads', async () => {
  let attempt = 0;
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    getTileData: () => {
      if (++attempt === 1) return new Uint8Array(3);
      if (attempt === 2) throw new Error('offline');
      return null;
    }
  });
  const [index] = tileset.getTileIndices({viewState: null, zRange: null});
  const tile = tileset.getTile(index, true);
  expect(tile).toBeInstanceOf(Tile2D);
  const {header} = tile;
  expect(header).toMatchObject({index, id: tile.id, zoom: tile.zoom, bbox: tile.bbox});
  expect(tile.contentState).toBe('loading');
  const payload = await tile.whenReady();
  expect(tile.whenReady()).toBeInstanceOf(Promise);
  expect(tile.contentReady).toBe(true);
  expect(Reflect.set(tile, 'content', null)).toBe(false);
  expect(tileset.cacheByteSize).toBe(3);
  tileset.invalidateTile(tile);
  expect(tile.contentState).toBe('expired');
  expect(tileset.getTile(index, true)).toBe(tile);
  expect(tile.content).toBe(payload);
  expect(await tile.whenReady()).toBeNull();
  expect(tile.contentState).toBe('failed');
  expect(tile.contentReady).toBe(false);
  expect(tile.isSettled).toBe(true);
  expect(tile.error?.message).toBe('offline');
  expect(tileset.cacheByteSize).toBe(0);
  tileset.invalidateTile(tile);
  expect(await tileset.getTile(index, true).whenReady()).toBeNull();
  expect(tile.header).toBe(header);
  expect(tile.contentState).toBe('ready');
  expect(tile.error).toBeNull();
  tileset.finalize();
});

test.each([
  {byteLength: 0},
  {}
])('settled zero-cost tiles release the first preload reservation (%j)', async payload => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    maxCacheSize: 3,
    maxCacheByteSize: 12,
    getTileData: () => payload
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  const second = Symbol();
  const targets = [b, {...b, x: 2}, {...b, x: 3}];
  tileset.updateConsumer(Symbol(), [], [], {preloadIndices: [a]});
  tileset.updateConsumer(second, [], [], {preloadIndices: targets});
  expect(tileset.getTile(b)).toBeUndefined();
  await tileset.getTile(a)!.whenReady();
  tileset.updateConsumer(second, [], [], {preloadIndices: targets});
  expect(tileset.getTile(b)).toBeDefined();
  expect(tileset.getTile(targets[1])).toBeDefined();
  expect(tileset.getTile(targets[2])).toBeUndefined();
  await Promise.all(tileset.tiles.map(tile => tile.whenReady()));
  expect(tileset.cacheByteSize).toBe(0);
  tileset.finalize();
});

test('a failed first preload releases its slot without establishing a size estimate', async () => {
  const tileset = new Tileset2D({
    adapter: TEST_ADAPTER,
    maxCacheByteSize: 12,
    getTileData: () => {
      throw new Error('offline');
    }
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  const c = {...b, x: 2};
  tileset.updateConsumer(Symbol(), [], [], {preloadIndices: [a]});
  await tileset.getTile(a)!.whenReady();
  expect(tileset.getTile(a)?.contentState).toBe('failed');
  tileset.updateConsumer(Symbol(), [], [], {preloadIndices: [b, c]});
  expect(tileset.getTile(b)).toBeDefined();
  expect(tileset.getTile(c)).toBeUndefined();
  tileset.finalize();
});

test('replacing options restores source defaults for stationary views and retains the attached cache', async () => {
  const source = {
    getMetadata: async () => ({
      minZoom: 2,
      boundingBox: [
        [0, 1],
        [2, 3]
      ]
    }),
    getTileData: () => null
  } as any;
  const cache = new Tile2DCache({maxEntries: 7});
  const contexts: any[] = [];
  const adapter: Tileset2DAdapter<null> = {
    ...TEST_ADAPTER,
    getTileIndices: context => {
      contexts.push(context);
      return [];
    }
  };
  const tileset = new Tileset2D({
    source,
    adapter,
    cache,
    minZoom: 4,
    visibleMinZoom: 3,
    visibleMaxZoom: 8,
    extent: [1, 2, 3, 4]
  });
  const initial = tileset.traversalRevision;
  const updates: number[] = [];
  tileset.subscribe({onUpdate: () => updates.push(tileset.traversalRevision)});
  await Promise.resolve();
  expect(tileset.traversalRevision).toBe(initial + 1);
  tileset.getTileIndices({viewState: null, zRange: null});
  expect(contexts[0]).toMatchObject({
    visibleMinZoom: 3,
    visibleMaxZoom: 8,
    extent: [1, 2, 3, 4],
    minZoom: 4
  });
  tileset.setOptions({source, adapter}, {replace: true});
  expect(tileset.minZoom).toBe(2);
  tileset.getTileIndices({viewState: null, zRange: null, minZoom: tileset.minZoom});
  expect(contexts[1]).toMatchObject({
    visibleMinZoom: null,
    visibleMaxZoom: null,
    extent: [0, 1, 2, 3],
    minZoom: 2
  });
  tileset.setOptions({maxCacheSize: 1, maxRequests: 4});
  expect(cache.getStats().maxEntries).toBe(7);
  expect(updates).toEqual([initial + 1, initial + 2]);
  tileset.cache.clearTiles();
  expect(updates.at(-1)).toBe(initial + 3);
  tileset.finalize();
});

test('replacement validates before mutation and drops omitted cache and scheduler overrides', async () => {
  const requests: Tile2DRequest<number[]>[] = [];
  const getTileData = () => [1];
  const tileset = new Tileset2D<number[], null>({
    adapter: TEST_ADAPTER,
    getTileData,
    maxCacheSize: 3,
    requestScheduler: {
      async scheduleRequest(request, priority) {
        requests.push(request);
        expect(priority(request)).toBe(1);
        return {done: () => {}};
      }
    }
  });
  const [a, b] = tileset.getTileIndices({viewState: null, zRange: null});
  expect(() => tileset.setOptions({}, {replace: true})).toThrow(/getTileData/);
  expect(tileset.cache.getStats().maxEntries).toBe(3);
  const tile = tileset.getTile(a, true);
  expect(requests[0].tile).toBe(tile);
  tileset.invalidateTile(tile);
  expect(requests[0].signal.aborted).toBe(true);
  await tileset.getTile(a, true).whenReady();
  expect(requests[1].signal.aborted).toBe(false);
  tileset.setOptions({adapter: TEST_ADAPTER, getTileData}, {replace: true});
  expect(tileset.cache.getStats().maxEntries).toBe(100);
  await tileset.getTile(b, true).whenReady();
  expect(requests).toHaveLength(2);
  tileset.setOptions({tileSize: 256});
  expect(tileset.getTile(a)).toBeUndefined();
  tileset.finalize();
});

test('destination traversal preserves active bounds and exposes scheduling ranks', () => {
  const tileset = new Tileset2D<number[], number>({
    adapter: {
      getTileIndices: ({viewState}) => {
        if (viewState < 0) throw new Error('bad destination');
        return [{x: viewState, y: 0, z: 2}];
      },
      getTileBoundingBox: ({viewState}) => ({
        west: viewState,
        east: viewState + 1,
        north: 1,
        south: 0
      })
    },
    getTileData: () => [1]
  });
  const [index] = tileset.getTileIndices({viewState: 1, zRange: null});
  const preloadIndices = tileset.getPreloadIndices({viewState: 2, zRange: null});
  expect(tileset.getTileMetadata(index).bbox).toMatchObject({west: 1});
  expect(() => tileset.getPreloadIndices({viewState: -1, zRange: null})).toThrow('bad destination');
  const active = tileset.getTile(index, true);
  expect(active.bbox).toMatchObject({west: 1});
  tileset.updateConsumer(Symbol(), [active], [], {preloadIndices});
  const destination = tileset.getTile(preloadIndices[0])!;
  expect(tileset.getTileRequestPriority(destination)).toBeLessThan(
    tileset.getTileRequestPriority(active)
  );
  tileset.finalize();
});

test.each([
  'minZoom',
  'maxZoom'
] as const)('stationary views observe explicit %s matching metadata', async key => {
  const source = {getMetadata: async () => ({[key]: 2}), getTileData: () => null} as any;
  const bounds: Array<number | undefined> = [];
  const adapter: Tileset2DAdapter<null> = {
    ...TEST_ADAPTER,
    getTileIndices(context) {
      bounds.push(context[key]);
      return [];
    }
  };
  const tileset = new Tileset2D({source, adapter, [key]: 2});
  await Promise.resolve();
  const revision = tileset.traversalRevision;
  const updates: number[] = [];
  tileset.subscribe({onUpdate: () => updates.push(tileset.traversalRevision)});
  const view = {viewState: null, zRange: null};
  tileset.getTileIndices(view);
  tileset.setOptions({source, adapter}, {replace: true});
  expect(tileset[key]).toBe(2);
  tileset.getTileIndices(view);
  tileset.setOptions({[key]: 2});
  tileset.getTileIndices(view);
  tileset.setOptions({[key]: 2});
  expect(bounds).toEqual([2, undefined, 2]);
  expect(updates).toEqual([revision + 1, revision + 2]);
  tileset.finalize();
});

test('Tileset2D#orders parents by adapter rank while preserving source coordinates', async () => {
  const root = {x: 0, y: 0, z: 10};
  const child = {x: 0, y: 0, z: 8};
  const requests: TileLoadProps[] = [];
  const tileset = new Tileset2D({
    adapter: {
      ...TEST_ADAPTER,
      getTileIndices: () => [child, root],
      getTileZoom: index => 10 - index.z,
      getParentIndex: index => (index.z === 10 ? null : {...index, z: index.z + 1})
    },
    getTileData: props => {
      requests.push(props);
      return [];
    }
  });
  const [fine, coarse] = tileset
    .getTileIndices({viewState: null, zRange: null})
    .map(index => tileset.getTile(index, true));
  await Promise.all([fine.whenReady(), coarse.whenReady()]);
  tileset.prepareTiles();
  expect(fine.parent).toBe(coarse);
  expect(coarse.zoom).toBe(0);
  expect(fine.zoom).toBe(2);
  expect(requests).toContainEqual(expect.objectContaining({index: child, zoom: 2}));
  tileset.finalize();
});

test('Tileset2D#rejects a non-finite adapter rank before scheduling', () => {
  const tileset = new Tileset2D({
    adapter: {...TEST_ADAPTER, getTileZoom: () => NaN},
    getTileData: () => []
  });
  const [index] = tileset.getTileIndices({viewState: null, zRange: null});
  expect(() => tileset.getTile(index, true)).toThrow('Tile zoom must be finite');
  tileset.finalize();
});

test('Tileset2D#links and requests canonical ancestors below custom rank zero', () => {
  const tileset = new Tileset2D({
    adapter: {
      ...TEST_ADAPTER,
      resolveTileIndex: index => ({...index, x: 0}),
      getTileZoom: index => index.z - 2,
      getParentIndex: index => (index.z === 0 ? null : {x: 1, y: 0, z: index.z - 1})
    },
    getTileData: () => []
  });
  tileset.getTileIndices({viewState: null, zRange: null});
  const root = tileset.getTile({x: 0, y: 0, z: 0}, true);
  const child = tileset.getTile({x: 0, y: 0, z: 2}, true);
  tileset.prepareTiles();
  expect(child.parent).toBe(root);
  const coverage = tileset.getCoverageTiles([child], {coverageZoom: -2});
  expect([...coverage].map(([tile, rank]) => [tile.zoom, rank])).toEqual([
    [-1, 0],
    [-2, 1]
  ]);
  expect(coverage.get(root)).toBe(1);
  tileset.finalize();
});

test('Tileset2D#respects an explicit minimum across sparse custom ranks', () => {
  const tileset = new Tileset2D({
    minZoom: -1,
    adapter: {
      ...TEST_ADAPTER,
      getTileZoom: index => index.z - 2,
      getParentIndex: index => (index.z === 0 ? null : {x: 0, y: 0, z: 0})
    },
    getTileData: () => []
  });
  tileset.getTileIndices({viewState: null, zRange: null});
  tileset.getTile({x: 0, y: 0, z: 0}, true);
  const child = tileset.getTile({x: 0, y: 0, z: 2}, true);
  tileset.prepareTiles();
  expect(child.parent).toBeNull();
  expect(tileset.getCoverageTiles([child], {coverageZoom: -2}).size).toBe(0);
  tileset.finalize();
});

test('Tileset2D#stops default XYZ parents at the native root with shifted ranks', () => {
  const tileset = new Tileset2D({
    adapter: {...TEST_ADAPTER, getTileZoom: index => index.z - 2},
    getTileData: () => []
  });
  tileset.getTileIndices({viewState: null, zRange: null});
  const child = tileset.getTile({x: 0, y: 0, z: 1}, true);
  const coverage = tileset.getCoverageTiles([child], {coverageZoom: -4});
  expect([...coverage.keys()].map(tile => tile.index.z)).toEqual([0]);
  tileset.prepareTiles();
  expect(child.parent?.zoom).toBe(-2);
  tileset.finalize();
});

test('Tileset2D#publishes stable frozen membership while tile contents load', async () => {
  const tileset = new Tileset2D({adapter: TEST_ADAPTER, getTileData: ({id}) => id});
  expect(Object.isFrozen(tileset.tiles)).toBe(true);
  tileset.getTileIndices({viewState: null, zRange: null});
  const child = tileset.getTile({x: 0, y: 0, z: 1}, true);
  tileset.prepareTiles();
  const initial = tileset.tiles;
  expect(initial).toBe(tileset.tiles);
  expect(child.contentState).toBe('loading');
  await child.whenReady();
  expect(tileset.tiles).toBe(initial);
  expect(initial[0].content).toBe(child.id);

  const root = tileset.getTile({x: 0, y: 0, z: 0}, true);
  tileset.prepareTiles();
  const current = tileset.tiles;
  expect(current).not.toBe(initial);
  expect(initial).toEqual([child]);
  expect(current).toEqual([root, child]);
  expect(Object.isFrozen(current)).toBe(true);
  expect(() => Array.prototype.reverse.call(current)).toThrow(TypeError);
  expect(current.slice().reverse()).toEqual([child, root]);
  expect(tileset.tiles).toEqual([root, child]);
  const view = Symbol();
  tileset.attachConsumer(view);
  tileset.updateConsumer(view, current, current);
  tileset.cache.clearTiles();
  expect(tileset.tiles).toHaveLength(0);
  expect(Object.isFrozen(tileset.tiles)).toBe(true);
  expect(current).toHaveLength(2);
  tileset.finalize();
  expect(Object.isFrozen(tileset.tiles)).toBe(true);
});

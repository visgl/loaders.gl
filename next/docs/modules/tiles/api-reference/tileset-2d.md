Tiles module · 2D runtime

# Tileset2D

A shared runtime for source-backed 2D tile loading, separating reusable fetched content from per-view selection and visibility state.

[Tiles module](https://loaders.gl/next/docs/modules/tiles.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/tiles.md)[MVT source](https://loaders.gl/next/docs/modules/tiles/mvt/api-reference/mvt-source.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/tiles/mvt/api-reference/mvt-source.md)[Using sources](https://loaders.gl/next/docs/developer-guide/using-sources.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/developer-guide/using-sources.md)

The 2D runtime

## Reuse tile content without sharing view state.

Tileset2D lets multiple consumers share fetched tiles while keeping their own viewport selection, visibility, and traversal state.

01

Content

Shared cache entries and request results

02

View

Per-consumer selection and visibility

03

Requests

Bounded concurrent tile loading

04

Source

Direct callbacks or a TileSource adapter

Detailed guide

## Tileset2D reference

The sections below document construction, source integration, cache limits, zoom range, and lifecycle callbacks.

`Tileset2D` is the shared runtime for source-backed 2D tile loading in loaders.gl.

It separates:

* shared tile cache entries and request scheduling
* per-view tile selection and visibility state

That lets multiple consumers reuse the same fetched tile content without duplicating requests or overwriting each other's traversal state.

## Usage[​](#usage "Direct link to Usage")

```
import {Tileset2D} from '@loaders.gl/tiles/tileset-2d';



const tileset = new Tileset2D({

  getTileData: async ({index, signal}) => fetchTile(index, signal),

  minZoom: 0,

  maxZoom: 14

});
```

You can also construct it directly from a loaders.gl `TileSource`.

```
import {Tileset2D, Tile2DCache} from '@loaders.gl/tiles/tileset-2d';



const tileset = new Tileset2D({

  source,

  adapter,

  requestScheduler,

  cache: new Tile2DCache({maxEntries: 500, maxBytes: 256 * 1024 * 1024})

});
```

When constructed from a `TileSource`, `Tileset2D` loads source metadata once and adopts:

* `minZoom`
* `maxZoom`
* `boundingBox` as `extent`

Explicit constructor options still take precedence. For complete regular or coalesced TileMatrix sets, pass the explicit [native-frame TileMatrix adapter](https://loaders.gl/next/docs/modules/tiles/api-reference/tile-matrix.md#tilematrix-traversal-in-tileset2d). The adapter carries native matrix identity and rectangular tile dimensions through the cache and source request. Replacing a source or adapter clears source-dependent cache and selections.

## Constructor[​](#constructor "Direct link to Constructor")

```
new Tileset2D(options)
```

Key options:

* `getTileData`: async tile loader
* `minZoom` / `maxZoom`: requested zoom range
* `extent`: optional bounding box limit
* `tileSize`: tile size in pixels
* `maxCacheSize`: tile-count high-water mark, default `100`
* `maxCacheByteSize`: retained-byte high-water mark, unlimited by default
* `requestScheduler` accepts a shared `RequestScheduler` or an object implementing its `scheduleRequest` method. Set it to `null` to restore the local scheduler. Changes apply to future requests. Each load passes a distinct `Tile2DRequest` containing the shared `tile` and its request-specific `signal`. A custom `Tile2DRequestScheduler` can use that signal to detect cancellation.
* `maxRequests` limits local concurrency and controls pruning of unused requests. A shared scheduler owns its concurrency and debounce settings.
* `debounceTime`: request scheduling debounce in milliseconds
* `zoomOffset`: integer zoom adjustment
* `onTileLoad`: callback after a tile loads successfully
* `onTileUnload`: callback after a tile is evicted
* `onTileDiscard`: callback with the tile and discarded content when an aborted or superseded request nevertheless succeeds. Use the content argument to release resources; `tile.content` may already contain a newer result. The callback configured when the request started owns that result. No automatic disposal occurs if no callback is provided.
* `onTileError`: callback after a tile load fails

## Properties[​](#properties "Direct link to Properties")

* `traversalRevision`: changes when options affecting traversal, source metadata or a cache clear invalidate the previous selection
* `tiles`: frozen array of cached tiles in coarse-to-fine order
* `selectedTiles`: selected tiles across attached views
* `visibleTiles`: visible tiles across attached views
* `loadingTiles`: cache entries with in-flight requests
* `unloadedTiles`: pending, canceled or stale tiles
* `stats`: live counters for cache and consumer state

Reading `tileset.tiles` reuses the same array until the tileset rebuilds the list. After adding tiles with `getTile(index, true)`, call `prepareTiles()` and read `tileset.tiles` again. An earlier array keeps its membership and order. Its tile objects still reflect loading, invalidation and changes to parent links.

```
const coarseFirst = tileset.tiles;

const fineFirst = coarseFirst.slice().reverse();
```

## Methods[​](#methods "Direct link to Methods")

* `attachConsumer(id)`: register a consumer identified by a symbol
* `updateConsumer(id, selectedTiles, visibleTiles, options?)`: update a consumer's retained tiles
* `detachConsumer(id)`: remove a consumer and prune unused requests and cache entries
* `getTileIndices(context)`: select indices through the configured traversal adapter
* `getPreloadIndices(context)`: compute destination indices while preserving the active view for tile metadata
* `getTileRequestPriority(tile)`: read the current request priority across views. Lower values run first.
* `getTile(index, create?)`: access a tile, optionally creating and loading it
* `invalidateTile(tile)`: mark one cached tile stale and cancel its pending request
* `prepareTiles()`: rebuild cached parent/child links and the sorted `tiles` list
* `setOptions(options, {replace}?)`: merge runtime options by default. Use `replace: true` for a complete configuration.
* `reloadAll()`: mark selected and visible fallback tiles stale and evict unused entries
* `subscribe(listener)`: observe tile and metadata events
* `finalize()`: abort requests and clear the cache

## Tile2DCache[​](#tile2dcache "Direct link to Tile2DCache")

Pass `source` or use the existing `tileSource` alias or `Tileset2D.fromTileSource(source, options)`. When both names occur in the same call, `source` wins.

Each tileset has one `tileset.cache`. Supply it at construction to replace the default storage. Its `maxEntries` and `maxBytes` override the `maxCacheSize` and `maxCacheByteSize` shorthands. The defaults are 100 entries and unlimited bytes. Share the tileset among views. Calling `finalize()` empties and detaches its cache so a new tileset can use it.

* `getStats()` returns a snapshot of `size`, `byteLength`, `maxEntries` and `maxBytes`. Pending tiles count toward the entry limit.
* `getTile(id)` refreshes recency. `hasTile(id)` and `getTiles()` inspect entries without refreshing them.
* `trimToBudget()` evicts eligible entries to meet the limits. Selected tiles and visible placeholders stay resident.
* `clearTiles()` clears all selections, aborts pending loads and releases every entry. Traverse again before requesting tiles.

## Retention and ownership[​](#retention-and-ownership "Direct link to Retention and ownership")

Each consumer reports its selected tiles and visible fallback tiles. Tiles retained by any consumer are protected from eviction, so the cache can exceed either high-water mark while all entries are needed. Unretained tiles are evicted in least-recently-used order. Accessing a tile through `getTile` updates its recency; rebuilding parent/child relationships does not.

`reloadAll()` preserves selected tiles and visible ancestors or descendants used as fallbacks, including their existing content, and marks them for loading on the next `getTile(index, true)` call. Eviction aborts pending requests. Results from canceled requests are ignored even when the source does not honor its abort signal.

Consumers should call `detachConsumer()` when removed. Only the owner of the shared tileset should call `finalize()`. Finalization clears all consumers and suppresses late tile and metadata results; it does not finalize the externally supplied `TileSource`.

## Statistics and notifications[​](#statistics-and-notifications "Direct link to Statistics and notifications")

The `stats` property is a probe.gl `Stats` object with these counters:

| Counter          | Meaning                                                                               |
| ---------------- | ------------------------------------------------------------------------------------- |
| `Tiles In Cache` | Number of cached entries, including pending and failed tiles                          |
| `Cache Size`     | Estimated bytes of retained content                                                   |
| `Selected Tiles` | Unique selected tiles across consumers, including unloaded tiles                      |
| `Visible Tiles`  | Unique selected and visible fallback tiles across consumers, including unloaded tiles |
| `Loading Tiles`  | Entries with queued or active requests                                                |
| `Unloaded Tiles` | Cumulative evictions since construction or finalization                               |
| `Consumers`      | Number of registered consumers                                                        |

`Unloaded Tiles` counts evictions; it is different from the `unloadedTiles` property. Failed requests are settled entries and are excluded from `unloadedTiles` until marked stale by a reload.

Subscribe with `subscribe({onStatsChange})` and call the returned function to unsubscribe. Direct tile requests update cache and loading counts immediately; synchronous request notifications are coalesced into one microtask. Consumer updates, reload, detach, load/error completion, and finalization publish refreshed counters. Eviction emits `onTileUnload` for each removed tile, then publishes one consistent statistics snapshot for the batch. Read batch totals in `onStatsChange` rather than in individual unload callbacks.

## Updating a stationary view[​](#updating-a-stationary-view "Direct link to Updating a stationary view")

When reusing a selection, compare `traversalRevision` with the value saved at the previous traversal. Subscribe to `onUpdate` to schedule work while the view is stationary. A change to the scheduler alone leaves the selection valid.

```
tileset.setOptions({source, adapter, visibleMinZoom: 2}, {replace: true});

const selected = tileset.getTileIndices({viewState, zRange: null});

const preloadIndices = tileset.getPreloadIndices({viewState: destination, zRange: null});

const selectedTiles = selected.map(index => tileset.getTile(index, true));

tileset.updateConsumer(viewId, selectedTiles, selectedTiles, {preloadIndices});
```

Replacement must include a source or `getTileData`. Omitted options return to defaults or source metadata. A cache supplied at construction stays attached with its own limits. Changing the adapter, source or tile size clears tiles whose identity or bounds may have changed.

Both selection methods accept `Tileset2DViewOptions`. The adapter receives `visibleMinZoom` and `visibleMaxZoom` as optional view visibility limits, independent of the source levels. The adapter decides how to interpret zoom. Select the active view before preloading so the tileset can derive metadata for newly created tiles.

## Tile2D[​](#tile2d "Direct link to Tile2D")

Each cached `Tile2D` has a stable `header` with the resolved index, ID, zoom, bounds and adapter metadata. Views share the tile and track selection and visibility independently.

```
const tile = tileset.getTile(index, true);

const current = tile.content; // Available immediately, even during a refresh

const result = await tile.whenReady();

if (tile.contentState === 'failed') console.warn(tile.error);
```

`whenReady()` waits for pending work and returns the available payload. It never starts a request. Read `contentState` to distinguish a successful empty response from a failure.

| State      | Meaning                                              |
| ---------- | ---------------------------------------------------- |
| `unloaded` | No current request or payload                        |
| `loading`  | Queued or fetching, possibly with a previous payload |
| `ready`    | Successful response, including `null`                |
| `expired`  | Marked for refresh                                   |
| `failed`   | Cached failure with an `error` and null content      |

`contentReady` indicates success. `isSettled` includes failed requests so a view can finish loading even if a tile fails. To retry a failed tile, call `tileset.invalidateTile(tile)` then `tileset.getTile(tile.index, true)`. The tile retains its identity until eviction.

## Traversal adapter and native identity[​](#traversal-adapter-and-native-identity "Direct link to Traversal adapter and native identity")

`Tileset2DAdapter` keeps selection independent from the shared cache and from any one viewport implementation. Its required `getTileIndices(context)` and `getTileBoundingBox(context, index)` retain the deck.gl-community-style traversal contract. The optional hooks extend that contract:

* `useSourceExtent: false` prevents a source's geographic metadata bounds from being mistaken for a native projected extent. `validateExtent(extent)` can reject unsupported explicit extents.
* `resolveTileIndex(index)` canonicalizes an index before cache lookup and source loading.
* `getTileId(index)` returns a stable source/grid-scoped cache key.
* `getTileZoom(index)` supplies a finite coarse-to-fine rank for `tile.zoom`, sorting and parent traversal. It defaults to `index.z`. Supply `getParentIndex` for custom hierarchies. The native index passed to the source stays unchanged. Custom ranks can be negative. Without a minimum, a custom hierarchy must return `null` at its root. The default XYZ parent stops at native level 0.
* `getTileMetadata(context, index)` supplies `tileMatrix`, `crs` and logical `[width, height]`. These fields are retained on the tile header and passed to `getTileData`.
* `getParentIndex(index)` returns an established parent or `null`. A returned parent must have a lower zoom rank; a non-decreasing parent throws rather than looping forever. With the TileMatrix adapter, the single parent is the coarse tile that contains the fine tile's center. In a nested grid, each fine tile fits inside one coarse tile, so its parent covers the full tile. In a non-nested grid, placeholder coverage is best effort. Any part of the fine tile outside that parent has no placeholder from refinement until the fine tile loads, even if another overlapping coarse tile is cached.
* `getTileOutline(context, index)` supplies `tile.outline`, a sampled geographic ring for request priority. Curved edges may extend beyond the samples. Never use this ring for hard culling.
* `getTileCullBoundingBox(context, index)` supplies `tile.cullBoundingBox`, a geographic box containing the whole tile. A missing or null box cannot exclude a tile. `west > east` or `east > 180` indicates an antimeridian crossing. Widths of at least 360° cover all longitudes.

Geometry hooks run when a tile is created. Their results must be stable across views sharing the cache. They leave `tile.bbox` in native coordinates and stay out of source requests.

When these hooks are omitted, identity and parents retain their existing XYZ behavior. Custom non-quadtree adapters should explicitly return `null` for an unknown parent. Changing the source or adapter clears cache entries and consumer selections, aborts pending requests, and prevents late metadata from the previous source from replacing the new metadata. Consumers must reselect.

For an example of these hooks in a native-frame integration, see the [TileMatrix adapter](https://loaders.gl/next/docs/modules/tiles/api-reference/tile-matrix.md#tilematrix-traversal-in-tileset2d).

## Sharing request slots and retaining fallback tiles[​](#sharing-request-slots-and-retaining-fallback-tiles "Direct link to Sharing request slots and retaining fallback tiles")

```
import {RequestScheduler} from '@loaders.gl/core/loader-utils';



const requestScheduler = new RequestScheduler({maxConcurrency: 8});

imagery.setOptions({requestScheduler});

elevation.setOptions({requestScheduler});
```

After traversal, pass a map of fallback tiles to nonnegative ranks as `coverageTiles` and an ordered list of destination tile indices as `preloadIndices`. Lower ranks run first. The scheduler prioritizes destinations, then ordinary requests, then coverage. These extra tiles do not change selection or visibility. Pass only the first three arguments on the next update to release both groups. Other consumers retain their own requests.

Selected and visible tiles take precedence over speculative loads. Coverage takes precedence over destinations during eviction. With a finite byte budget, one destination can load before the first successful response. A missing or zero `byteLength` counts as zero bytes. The entry limit still applies. Subsequent updates reserve the largest observed payload size for each pending request. When data arrives, the cache uses actual byte lengths and evicts lower-priority entries as needed. Clearing the cache or replacing the source resets the estimate.

### getCoverageTiles(selectedTiles, options)[​](#getcoveragetilesselectedtiles-options "Direct link to getCoverageTiles(selectedTiles, options)")

Call this optional method after selecting tiles and before `prepareTiles()`. It starts loads and returns a map you can pass directly to `updateConsumer`. The view chooses its levels. For example, a selected tile at level 9 requests its parent at 8 (rank 0), coverage at 6 (rank 1) and a last-resort fallback at 4 (rank 2).

```
const coverageTiles = tileset.getCoverageTiles(selectedTiles, {

  coverageZoom: 6,

  fallbackZoom: 4

});

tileset.prepareTiles();

tileset.updateConsumer(viewId, selectedTiles, visibleTiles, {

  coverageTiles,

  preloadIndices: destinationIndices

});
```

Only immediate parents at or above `coverageZoom` receive rank 0. Omit `fallbackZoom` to request a single coarse level. Both levels must be finite, with `fallbackZoom <= coverageZoom`. Targets are clamped to the configured zoom limits. The default minimum of 0 applies to standard XYZ ranks. Each coarse target uses the first ancestor at or below that level, within the source zoom limits. For example, a 9 → 5 → 3 hierarchy with targets 6 and 4 uses levels 5 and 3. Fractional targets work the same way. Traversal follows the adapter hierarchy and stops at a null parent. Shared ancestors receive their best rank and selected tiles are excluded. You can also supply your own map.

```
tileset.updateConsumer(viewId, selectedTiles, visibleTiles, {

  coverageTiles: new Map([[parentTile, 0]])

});
```

## Sharing request results across tilesets[​](#sharing-request-results-across-tilesets "Direct link to Sharing request results across tilesets")

Use a single tileset for views that share a tile hierarchy. For independent tilesets that read the same immutable data, compose a source-scoped `RequestCache` with `getTileData`. Each tileset keeps its own tiles and eviction policy.

```
import {RequestCache} from '@loaders.gl/core/loader-utils';

import {Tileset2D, type TileLoadProps} from '@loaders.gl/tiles/tileset-2d';



const cache = new RequestCache<ArrayBuffer>({maxEntries: 128});

const getTileData = ({id, index, signal}: TileLoadProps) =>

  cache.getOrLoad(id, sharedSignal => fetchTileBytes(index, sharedSignal), signal);



const first = new Tileset2D({adapter, getTileData});

const second = new Tileset2D({adapter, getTileData});
```

Use a separate cache per source and revision, or include the source, revision and decoding options in the key. Pass the cache's signal to the transport so one view can cancel without interrupting other readers. The owner invalidates stale entries before `reloadAll()` and clears the request cache after its last user releases it. Only share payloads that remain valid when another consumer unloads its tile.

A scheduler attached to the tileset covers the full tile load. If the source already acquires a slot from the same scheduler, attach it at the source only. Nested requests can otherwise wait for a slot held by their own outer request.

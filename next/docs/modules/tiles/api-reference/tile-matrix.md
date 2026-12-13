# TileMatrix frame selection

`selectTileMatrixTiles` selects tiles from complete `TileGrid.tileMatrixSet` geometry using an explicit frame in that grid's CRS. Its `TileMatrixSelectionGrid` type describes only the geometry and coverage fields it reads; existing `TileGrid` objects are structurally compatible. It is available from the lightweight `@loaders.gl/tiles/tile-matrix` subpath and the tiles package root.

```
import {selectTileMatrixTiles} from '@loaders.gl/tiles/tile-matrix';



const metadata = await source.getMetadata();

if (!metadata.tileGrid?.tileMatrixSet) throw new Error('Complete grid geometry is required');

const tiles = selectTileMatrixTiles(metadata.tileGrid, {

  crs: metadata.tileGrid.tileMatrixSet.crs,

  extent: [500000, 5198976, 501024, 5200000],

  resolution: 2

});

for (const tile of tiles) {

  await source.getTileData({...tile, signal});

}
```

The extent is `[minimumX, minimumY, maximumX, maximumY]` in native coordinates. Resolution is coordinate units per pixel, not necessarily metres or degrees. The caller must first convert any viewport frame into these units; this function performs no reprojection or CRS equivalence lookup. The CRS string must exactly match `tileMatrixSet.crs`. Partial grid metadata is rejected. Extents do not wrap across the antimeridian; split a wrapping frame into ordered extents before selecting.

## Selection and coverage[​](#selection-and-coverage "Direct link to Selection and coverage")

The selector uses math.gl's coarsest matrix whose resolution meets the target, falling back to the finest available matrix when all levels are coarser. For anisotropic pixels, both axes must meet the target. Array order and identifiers do not determine resolution. Equal-resolution ties retain math.gl's first-matrix policy. Coverage does not change the selected level: a selected level omitted from a present limits list returns no tiles.

Extent queries use math.gl's half-open edge rules and support top-left or bottom-left origins, per-level rectangular tile sizes and independent X/Y resolutions. `grid.limits` clips the selected range. An omitted limits list means unrestricted coverage; an empty list means no available tiles. Unknown/duplicate matrix IDs in limits and invalid inclusive rectangles reject. The output is ordered by native row, then column. A frame outside geometry or coverage returns an empty array.

`options.maximumTileCount` bounds eager allocation, default 4096. An oversized selection throws before creating its tile array; it is not silently truncated or replaced by a coarser level. A caller can choose a coarser frame or a different explicit budget. Budget values must be nonnegative safe integers.

## Native request identity[​](#native-request-identity "Direct link to Native request identity")

Each result has:

| Field        | Meaning                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------- |
| `tileMatrix` | Authoritative native matrix ID, passed at the top level of `getTileData`.                |
| `index`      | Native column/row, plus numeric `z` equal to the matrix's array index for compatibility. |
| `id`         | Unambiguous JSON encoding of CRS, matrix ID, column and row. Scoped to this source/grid. |
| `bbox`       | Cartesian `{left, bottom, right, top}` in the grid CRS, even for a geographic grid.      |
| `crs`        | The exact native CRS identifier.                                                         |
| `tileSize`   | Logical `[width, height]` pixels from the selected level.                                |

Use `tileMatrix`, not `index.z`, to address the service. IDs remain stable when the matrix array is reordered, but are not global keys across services or revised grid definitions. Applications remain responsible for cache scoping/invalidation and request concurrency. Pass an abort signal when loading the selected requests; selection itself is synchronous and does not fetch content.

## Current scope and example[​](#current-scope-and-example "Direct link to Current scope and example")

The fixed-frame selector accepts a renderer-independent native frame. The adapter below connects it to the loaders.gl `Tileset2D` shared cache. A viewport integration and compatible renderer supply and interpret the frame, bounds and per-axis tile dimensions.

Regular and variable-width/coalesced rows are supported through math.gl's row-band ranges. Columns advance by each band's coalescence factor; the selector emits each canonical tile once. Limits remain in base-grid coordinates. A tile is available when any of its base-column aliases is covered, so its returned canonical column can precede `minTileColumn`. Bounds cover the whole coalesced footprint while `tileSize` retains the declared pixel dimensions. Level selection uses nominal resolution; the tile budget counts canonical tiles across all bands before allocation.

Complete geometry is not a promise that a renderer supports the grid. The default XYZ renderer explicitly rejects coalesced grids. See [shared grid validation](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/tile-grid.md) for diagnostics and canonical request resolution.

The runnable [fixed-frame example](https://github.com/visgl/loaders.gl/tree/master/examples-experimental/tile-matrix-fixed-frame) uses an illustrative UTM31 grid and the actual OGC source with an offline transport. Its integration test asserts exact native request URLs, limits and cancellation-signal forwarding, without a live service. See also [tile matrix concepts](https://loaders.gl/next/docs/developer-guide/tile-matrices.md).

## TileMatrix traversal in `Tileset2D`[​](#tilematrix-traversal-in-tileset2d "Direct link to tilematrix-traversal-in-tileset2d")

`createTileMatrixTileset2DAdapter(grid, options)` connects the fixed-frame selector to the shared [`Tileset2D`](https://loaders.gl/next/docs/modules/tiles/api-reference/tileset-2d.md) cache. It accepts complete regular or coalesced geometry and an explicit native-CRS frame. It retains opaque matrix IDs, source coverage, canonical aliases, native bounds, CRS and per-level logical tile dimensions. `z` is the level from coarse to fine, ordered by descending horizontal resolution (`matrix.resolution`). Ties keep source order. `tileMatrix` is the native ID. A tile's parent is the tile at the next coarser level that contains its center. If the center falls outside that matrix or the containing tile is outside advertised coverage, the adapter returns `null` for the parent.

In a nested grid, each fine tile fits inside a single coarse tile, so its parent covers the full tile. In a non-nested grid, refinement uses the center-containing parent for best-effort placeholder coverage. Any part of the fine tile outside that parent has no placeholder from refinement until the fine tile loads, even if another overlapping coarse tile is cached.

```
import {Tileset2D, createTileMatrixTileset2DAdapter} from '@loaders.gl/tiles/tileset-2d';



const metadata = await tileSource.getMetadata();

if (!metadata.tileGrid) throw new Error('Source has no tile grid');

const adapter = createTileMatrixTileset2DAdapter(metadata.tileGrid, {

  cacheNamespace: 'source-version:style:time',

  maximumTileCount: 4096

});

const tileset = Tileset2D.fromTileSource(tileSource, {adapter});

const indices = tileset.getTileIndices({

  viewState: {crs: 'EPSG:32631', extent: [500000, 5199000, 501000, 5200000], resolution: 2},

  zRange: null

});

const consumer = Symbol('native-frame');

tileset.attachConsumer(consumer);

const tiles = indices.map(index => tileset.getTile(index, true));

tileset.updateConsumer(consumer, tiles, tiles);

const payloads = await Promise.all(tiles.map(tile => tile.whenReady()));

// Detach when this consumer no longer needs the tiles.

tileset.detachConsumer(consumer);
```

Use the **exact** CRS identifier from the source grid. `cacheNamespace` identifies the source, grid version and content dimensions such as style, time and band selection. Change it and replace the adapter when those change. Treat the grid as immutable while the adapter is in use. A source or adapter change clears cached tiles and consumer selections so old content cannot be reused. The namespace is caller-owned and is not a globally unique identifier by itself.

The adapter selects from the native frame and `grid.limits`. An explicitly supplied `extent` clips the frame in the grid CRS. Source metadata's geographic `boundingBox` is not used as a native extent, because it may be in a different CRS. Explicit `minZoom` and `maxZoom` restrict the coarse-to-fine ranks. An integer `zoomOffset` scales the target resolution by `2 ** -zoomOffset`, including for irregular level spacing.

By default, the adapter clamps an underzoomed view to the minimum allowed rank. Set `underzoom: 'skip'` in `createTileMatrixTileset2DAdapter` to avoid requesting a large number of fine tiles when the view is zoomed out. The adapter compares the native rank after applying `zoomOffset` and returns an empty selection before enumerating tiles. An explicit traversal `extent` keeps the bounded selection at the allowed rank. The view frame itself always has an extent.

A frame must already account for the relevant viewport and layer transform. Identity model matrices are accepted; non-identity matrices and non-null elevation ranges throw instead of silently producing an incorrect selection. A viewport integration must produce a conservative native frame for transformed or elevated views before calling the adapter. Numeric `z` remains a compatibility array index for direct calls to `selectTileMatrixTiles` as described above.

Supply `toLngLat` to add the `getTileOutline` and `getTileCullBoundingBox` hooks for deck.gl. The adapter is synchronous, so the caller provides a synchronous conversion from the grid CRS to `[longitude, latitude]`, such as `converter.WGS84.to` from a math.gl CRS descriptor. The conversion must be continuous and one-to-one on each tile. It returns `null` where it fails.

`getTileOutline` is an approximate ring for request priority. It samples four segments per tile edge and returns a 16-position ring without a repeated closing point. It returns `null` if a position cannot be converted to finite longitude and latitude. A curved projected edge can bulge past the ring, so the ring can be smaller than the tile.

`getTileCullBoundingBox` returns a box `{west, south, east, north}` for hard culling. It returns a box only when the box provably contains the whole tile, else `null`. A `null` box means that no conservative bound is known, so a consumer must not cull the tile. A sampled search over an arbitrary `toLngLat` cannot prove containment, so the hook does not use one. The CRS identifier of the TileMatrixSet selects the path. Grid coordinates are in canonical X/Y order (x east, y north):

* Geographic: `EPSG:4326`, `CRS:84`, `OGC:CRS84` and their OGC URI and URN forms. The box is the native rectangle, with x as longitude and latitudes clamped to \[-90, 90].
* Web Mercator: EPSG 3857, 3785, 900913, 102100 and 102113. Longitude is linear in x and latitude increases with y, so the inverse of the corners gives the exact box.
* Polar stereographic: EPSG 3031, 3411, 3412, 3413, 3976, 3995, 3996, 5041, 5042, 32661 and 32761, or a PROJ string with `+proj=stere +lat_0=90` or `+lat_0=-90`, or `+proj=ups`, in meters without `+axis`. Latitude is monotone in the distance from the pole. The pole clamped into the tile gives the poleward latitude, and the corners give the other bounds. A tile that contains the pole covers all longitudes and extends to the pole. `toLngLat` must convert the grid position of the pole to latitude +/-90 (within 1e-7 degrees), else the hook returns `null`.
* Any other CRS, including PROJ strings for geographic or Web Mercator grids: the hook returns `null`.

The geographic and Web Mercator boxes come from the CRS definition. The hook converts the four corners with `toLngLat` and returns `null` if a corner differs from the closed form by more than 1e-7 degrees. This check finds a swapped axis order or a wrong CRS identifier. It does not prove that `toLngLat` is the inverse of the CRS between the corners. Each side of a box gets a pad of 1e-10 degrees for floating-point noise. If the tile crosses the antimeridian, `east` is larger than 180. The hook also returns `null` if the conversion returns `null`, a non-finite value or a latitude outside \[-90, 90], or throws, at a position that it converts. The cost is 4 to 6 conversions per tile.

With `toLngLat`, `Tileset2D` stores both results as `tile.outline` and `tile.cullBoundingBox`. The source still receives the native `tile.bbox`. Omit `toLngLat` to skip geographic conversion.

## Support by source[​](#support-by-source "Direct link to Support by source")

Fixed-frame selection needs complete matrix geometry. Use the source’s native read API for the selected matrix, row, and column. Raster storage tiles and chunks use [`readRasterTile`](https://loaders.gl/next/docs/developer-guide/tile-matrices.md#geopackage-payloads-and-geotiff-storage-tiles), while encoded tile services use their tile request API. A tile that falls inside the advertised grid can still be empty.

| Source                               | Grid metadata and fixed-frame selection                                                                                                                      | Native read                                                                                         | Traversal and renderer support                                                                                                                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OGC API Tiles                        | Configured or discovered TileMatrixSet. Complete sets support selection, including advertised coalesced rows and limits.                                     | `getTileData` using the native matrix ID, row and canonical column.                                 | The offline UTM example verifies loaders.gl `Tileset2D` traversal and request identity. Projected deck.gl rendering is tracked in [deck.gl #11339](https://github.com/visgl/deck.gl/pull/11339) and [#11329](https://github.com/visgl/deck.gl/pull/11329). |
| WMTS                                 | Advertised matrix sets. Selection is available for complete geometry with known CRS, resolution and dimensions.                                              | WMTS GetTile by matrix, row and column.                                                             | The native adapter accepts complete geometry. Renderer support depends on the matrix and renderer.                                                                                                                                                         |
| ArcGIS cached map and image services | Per-level metadata from the cache description. Missing geometry is reported as partial.                                                                      | Cached service tile lookup using the source's native level and tile coordinates.                    | Complete grids can use the native adapter. Projected rendering depends on the consumer.                                                                                                                                                                    |
| GeoPackage tile tables               | Explicit table metadata can describe complete grids, including rectangular tiles and unequal X/Y resolutions.                                                | Explicit table and tile coordinates through `GeoPackageSource.getTile`. Missing rows return `null`. | Select against the table grid, then read the selected coordinates from that table. Rendering is application-owned.                                                                                                                                         |
| GeoTIFF and COG                      | Eligible tiled IFDs and overviews with complete georeferencing.                                                                                              | `readRasterTile` for a supported IFD tile.                                                          | The native adapter can address complete grids. The community raster layer's viewport-based reads are a separate path.                                                                                                                                      |
| Spatial Zarr and OME-Zarr            | Eligible spatial levels with complete, axis-aligned chunk geometry.                                                                                          | `readRasterTile` for a supported spatial chunk; select bands and non-spatial dimensions as needed.  | The native adapter can address complete grids. The community raster layer's viewport-based reads are a separate path.                                                                                                                                      |
| XYZ, MVT/TileJSON and PMTiles        | Complete Web Mercator grid where the source establishes XYZ addressing and a zoom range. Other metadata may be partial.                                      | Encoded tiles or container range reads through the source.                                          | Use conventional XYZ traversal and rendering for compatible grids.                                                                                                                                                                                         |
| Generated table vector tiles         | The tiler uses Web Mercator XYZ and numeric native matrix IDs. Where a source publishes complete `tileGrid` metadata, it can also use fixed-frame selection. | `getTileData` returns derived vector tile content.                                                  | Standard XYZ vector consumers can render compatible output.                                                                                                                                                                                                |

See the [shared TileGrid reference](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/tile-grid.md) for the distinction between partial metadata and complete geometry. Downstream shared-cache qualification is tracked in [deck.gl-community #943](https://github.com/visgl/deck.gl-community/issues/943).

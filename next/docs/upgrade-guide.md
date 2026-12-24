Upgrade guide

# Upgrade the parts your application uses.

Update package imports first, then check the source APIs, output shapes, and codecs you depend on.

[What’s new](https://loaders.gl/next/docs/whats-new.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/whats-new.md)

## Updating from 5.0.0[​](#updating-from-500 "Direct link to Updating from 5.0.0")

`Tileset2D.tiles` is now a frozen, read-only array. Use `tileset.tiles.slice().sort(compare)` instead of `tileset.tiles.sort(compare)`. Functions that only read the list can accept `readonly Tile2D[]`. The individual tiles still update as content loads.

In [Tileset2D](https://loaders.gl/next/docs/modules/tiles/api-reference/tileset-2d.md), replace the runtime `Tile2DHeader<T>` with `Tile2D<T>`. `Tile2DHeader` now describes only `tile.header`.

* Replace `tile.data` with `tile.content` for synchronous access or `await tile.whenReady()` to wait.
* Replace `tile.isLoaded` with `tile.isSettled` for completion or `tile.contentReady` for success. Use `tile.contentState` for loading and failure checks.
* Replace `tile.setNeedsReload()` with `tileset.invalidateTile(tile)`. The tileset handles loading and cancellation. Use `tileset.getTile(index, true)` to request content and configure `getTileData` on the tileset. Direct `loadData`, `abort`, `Tile2DLoadDataProps` and assignment to `tile.content` are no longer supported.

To retain HTTP range coalescing, wrap `HttpFile` in `ScheduledReadableFile`. Move `rangeScheduler` to the wrapper’s `scheduler` option and `rangeSchedulerProps` to `schedulerProps`. Direct `HttpFile.read()` calls issue their exact ranges. See [ScheduledReadableFile](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/scheduled-readable-file.md).

`GLBLoader` returns native Arrow tables and record batches. Replace reads of the former `glb.json` property with `getGLBJSONBytes(table)` from `@loaders.gl/scene/glb` followed by UTF-8 decoding and JSON parsing. Read raw BIN bytes from the table's `chunkData` column, using `chunkType` and `chunkIndex` to identify the chunk. Use `GLTFLoader` for the decoded scene.

Format packages now expose their loaders through subpaths. Replace a package-root loader import with `@loaders.gl/<package>/<format>`. For eager parsing, writers, and direct source construction, use `@loaders.gl/<package>/<format>/bundled`. Both paths export loaders under their ordinary names. The core framework is available at `@loaders.gl/core/api`, and tileset traversal at `@loaders.gl/tiles-3d/tileset`. Existing core root imports remain supported. Image utilities such as `getBinaryImageMetadata` now use `@loaders.gl/images/api`. The `@loaders.gl/images/gl-extensions` subpath was removed. Texture levels still carry the numeric WebGL `format` when available. Use the level’s `textureFormat` for renderer capability checks, or use WebGL context and extension constants for numeric comparisons.

`@loaders.gl/ogc` now sends latitude or northing first for more CRSs. Before, only the exact string `EPSG:4326` was flipped. Now the WMS 1.3.0 `BBOX`, the WMTS `TopLeftCorner`, the WFS 1.1.0/2.0.0 `BBOX`, the OGC API Features `bbox`, and an OGC TileMatrixSet `pointOfOrigin` without `orderedAxes` use the authority axis order of a built-in table of EPSG CRSs. The table has geographic CRSs such as EPSG:4258 and EPSG:4269, and projected CRSs with northing first such as EPSG:3035 and EPSG:3006. Lower-case codes, EPSG URNs, EPSG URIs and versioned EPSG identifiers also use the table. If your code swapped the coordinates for one of these CRSs before it called the source, remove that swap. To keep the old order, set `axisOrder: 'xy'` in the `wms`, `wmts`, `wfs` or `'ogc-api'` options, or pass `axisOrder` to `convertOGCTileMatrixSetToTileGrid`. On `WMSImageSource`, `flipCRS = []` no longer disables the flip for table CRSs such as EPSG:4326: use `wms.axisOrder: 'xy'`.

Some helper results also change:

* `normalizeServiceCRS` returns `'CRS:84'` for `OGC:CRS84` and for the CRS84 URN and URI forms. Before, it returned them in upper case.
* `normalizeServiceCRS` returns `IAU:<code>` and `ESRI:<code>` for IAU and ESRI URNs, not `EPSG:<code>`.
* The built-in unit rule (internal `getServiceCRSMetersPerUnit`) gives degrees for the CRS84 URN and URI forms, for the built-in EPSG geographic CRSs (for example EPSG:4258) and for versioned EPSG:4326 identifiers. So WMTS and OGC TileMatrixSet grids in these CRSs now get resolutions from their scale denominators, and the unit wins over `metersPerUnit`.

`GLTFLoader` now bakes `KHR_texture_transform` rotations in the direction the extension defines, `u' = cos(rotation) * u + sin(rotation) * v` and `v' = -sin(rotation) * u + cos(rotation) * v`. Before, it turned the UVs the opposite way, so every rotated texture was turned the wrong way. Offsets and scales are unchanged. If your code negated `rotation` to make up for this, remove that.

`encodeI3SMeshLayer` and `encodeI3SMeshLayerWithDraco` now bake `material.baseColorTexture.transform.rotation` in the same direction, so SLPK output from the tile converter turns a rotated source texture the way 3D Tiles output does. Before, the writer turned the UVs the opposite way. Offsets and scales are unchanged. If your code negated `rotation` before it called the writer, remove that.

Remove `json.backend` from JSON loading options. `JSONLoader` and `JSONTableLoader` use one streaming parser. Replace imports of the experimental `FastJSONLoader` with `JSONLoader`. The previous backends are retained as website comparison loaders.

The Arrow query, execution, and worker helpers moved from `@loaders.gl/core/query` to focused subpaths.

| Symbol                                                                        | Subpath under `@loaders.gl/core` |
| ----------------------------------------------------------------------------- | -------------------------------- |
| `queryArrowTable`, `explainArrowTableQuery`, `ARROW_TABLE_QUERY_CAPABILITIES` | `/query/arrow-query`             |
| `projectArrowTable`, `filterArrowTable`                                       | `/query/arrow-execution`         |
| `createArrowQueryWorker`, `queryArrowTableInWorker`                           | `/query/arrow-query-worker`      |

[`Tile3D.header`](https://loaders.gl/next/docs/modules/tiles-3d/api-reference/tile-3d.md#header-object) is deprecated. Use `tile.id`, `tile.contentUrls` and `tile.metadata` for identity, resolved URLs and tile metadata. For I3S, replace `tile.header.attributeUrls` with `getI3STileAttributeInfo(tile)?.attributeUrls` from `@loaders.gl/tiles-3d/api`. Existing source-specific header reads continue to work.

Update existing `@loaders.gl/tiles-3d` root imports as follows.

| Symbol                             | Import                                  |
| ---------------------------------- | --------------------------------------- |
| `Tileset3D`, `Tile3D`, `TILE_TYPE` | `@loaders.gl/tiles-3d/tileset`          |
| `Tiles3DSource`                    | `@loaders.gl/tiles-3d/3d-tiles/bundled` |
| `I3SSource`                        | `@loaders.gl/tiles-3d/i3s/bundled`      |

Update downstream packages that import these symbols before adopting this release. An existing `^5.0.0` dependency range can select a release with these import changes.

For table formats, use the following subpaths.

| Loaders                                                                             | Subpath under `@loaders.gl/tables` |
| ----------------------------------------------------------------------------------- | ---------------------------------- |
| `CSVLoader`                                                                         | `/csv`                             |
| `AvroLoader`, `AvroSchemaLoader`                                                    | `/avro`                            |
| `ArrowLoader`, `GeoArrowLoader`                                                     | `/arrow`                           |
| `JSONLoader`, `JSONTableLoader`, `NDJSONLoader`, `GeoJSONLoader`, `NDGeoJSONLoader` | `/json`                            |
| `LanceLoader`                                                                       | `/lance`                           |
| `ORCLoader`                                                                         | `/orc`                             |
| `ParquetLoader`, `GeoParquetLoader`                                                 | `/parquet`                         |

For eager Parquet parsers, writers, and sources, use `@loaders.gl/tables/parquet/bundled`. The bundled entry point exports the parser-bearing loaders as `ParquetLoader` and `GeoParquetLoader`. Use these loaders, their sources, and the bundled writer for Parquet I/O. Arrow conversion utilities live in `@loaders.gl/core/schema-utils`.

## Upgrading to v5.0[​](#upgrading-to-v50 "Direct link to Upgrading to v5.0")

This section covers upgrades from stable loaders.gl 4.x to 5.0. Update all loaders.gl dependencies together and regenerate your lockfile. See [What's New](https://loaders.gl/next/docs/whats-new.md#v50) for new features.

### Arrow query results[​](#arrow-query-results "Direct link to Arrow query results")

Relational Arrow queries use math.gl’s Arrow result types. Read `COUNT` fields as Arrow `Int64` values (JavaScript `bigint`). An empty ungrouped aggregate yields one row with `COUNT` equal to `0n` and `NULL` in aggregates such as `SUM` and `AVG`. A zero divisor in a portable `divide` expression produces `NULL`.

Arrow temporal predicates use storage units. Use epoch days for numeric `Date32` literals and a `bigint` in the column unit for `Timestamp` literals. A JavaScript `Date` is converted to the column unit, including its UTC day for `Date32`.

Direct and streaming Arrow predicates follow math.gl's operand restrictions. For predicates on `LargeUtf8` or `LargeBinary`, use a standard-width column when the offsets fit. Convert `Float16` to `Float32` on runtimes without `Float16Array`. Compare `FixedSizeBinary` values against literals of the column's declared byte width.

### Package and import migrations[​](#package-and-import-migrations "Direct link to Package and import migrations")

Install the grouped npm package and use its format subpath. For example, replace `@loaders.gl/csv` with `@loaders.gl/tables/csv`.

The v4 packages are still on npm, and installing one without a version gives you 4.x. A v4 loader passed to v5 APIs, or to a library built on v5 such as deck.gl 10, installs without a warning and fails at run time with messages that don't name the version. For example, the v4 `MVTLoader` fails each tile with `mvt options required`, the v4 `LASLoader` throws `buf.slice is not a function`, and the v4 `Tiles3DLoader` cannot load its Draco decoder. Replace every import in the table below, and check that `npm ls @loaders.gl/core` lists only 5.x.

| v4 packages                                                           | v5 entry points                                                                                                       |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `arrow`, `csv`, `json`, `parquet`                                     | [`@loaders.gl/tables`](https://loaders.gl/next/docs/modules/tables.md) with the matching format suffix           |
| `geoarrow` utilities                                                  | [`@loaders.gl/core/geoarrow`](https://loaders.gl/next/docs/modules/core/geoarrow.md)                             |
| `bson`, `xml`                                                         | [`@loaders.gl/documents`](https://loaders.gl/next/docs/modules/documents.md) with the matching format suffix     |
| `flatgeobuf`, `geopackage`, `kml`, `shapefile`, `wkt`                 | [`@loaders.gl/geospatial`](https://loaders.gl/next/docs/modules/geospatial.md) with the matching format suffix   |
| `las`, `pcd`, `ply`                                                   | [`@loaders.gl/pointclouds`](https://loaders.gl/next/docs/modules/pointclouds.md) with the matching format suffix |
| `draco`, `gltf`, `obj`                                                | [`@loaders.gl/scene`](https://loaders.gl/next/docs/modules/scene.md) with the matching format suffix             |
| `geotiff`, `lerc`, `terrain`                                          | [`@loaders.gl/raster`](https://loaders.gl/next/docs/modules/raster.md) with the matching format suffix           |
| `netcdf`, `zarr`                                                      | [`@loaders.gl/scientific`](https://loaders.gl/next/docs/modules/scientific.md) with the matching format suffix   |
| `3d-tiles`, `copc`, `i3s`, `potree`                                   | [`@loaders.gl/tiles-3d`](https://loaders.gl/next/docs/modules/tiles-3d.md) with the matching format suffix       |
| `mlt`, `mvt`, `pmtiles`                                               | [`@loaders.gl/tiles`](https://loaders.gl/next/docs/modules/tiles.md) with the matching format suffix             |
| `textures`, `video`                                                   | [`@loaders.gl/images/texture`](https://loaders.gl/next/docs/modules/images.md), `@loaders.gl/images/video`       |
| `wms`                                                                 | [`@loaders.gl/ogc/wms`](https://loaders.gl/next/docs/modules/ogc/wms.md)                                         |
| `zip`                                                                 | [`@loaders.gl/archives/zip`](https://loaders.gl/next/docs/modules/archives/zip.md)                               |
| `loader-utils`, `polyfills`, `schema`, `schema-utils`, `worker-utils` | [`@loaders.gl/core`](https://loaders.gl/next/docs/modules/core.md) with the matching suffix                      |

The GeoArrow IPC loader and writer are available from `@loaders.gl/tables/geoarrow`.

### Format entry points[​](#format-entry-points "Direct link to Format entry points")

* Use format loaders with `load()` or `parse()`. For `parseSync()`, use the parser-bearing loader from the format's `/bundled` entry point where available, such as `@loaders.gl/tables/csv/bundled`.
* Rebuild custom workers and update hard-coded worker and WASM URLs to the owning package. Install optional decoder peers for the formats you use.
* Format loaders start their workers from a URL relative to the package, such as `new URL('../csv-worker.js', import.meta.url)`. Vite's dev server pre-bundles dependencies and breaks that URL, and parsing fails with a message such as `Failed to load worker tables:csv (#1 of 1) from built-in worker factory`. Production builds are not affected. In development, list the format packages you use in `optimizeDeps.exclude`, for example `['@loaders.gl/tables', '@loaders.gl/scene']`, or set `core: {worker: false}`.
* Excel loading and the deprecated compressed-texture writer were removed. Convert Excel input to a supported table format before loading it.

### Loader outputs[​](#loader-outputs "Direct link to Loader outputs")

* Table loaders return native Apache Arrow `Table` objects and batch iterators yield `RecordBatch` objects. Replace wrapper access such as `result.data` or `batch.recordBatch` with the returned value. See the [table guide](https://loaders.gl/next/docs/modules/core/schema/table-guide.md#native-apache-arrow-output).
* Choose a format's `shape: 'arrow'` option in place of a dedicated Arrow loader variant. For GeoJSON object rows, use `geojson.shape: 'geojson-table'`.
* GraphML and DOT default to Arrow node and edge tables. Set the format's `shape: 'plain-graph-data'` to keep reading `graph.nodes` and `graph.edges`.
* CSV defaults to an Arrow table. Set `csv: {shape: 'object-row-table'}` to keep reading `result.data` as an array of row objects, for example as a deck.gl layer's `data`.
* OBJ, PLY and PCD default to Mesh Arrow tables, and LAS and LAZ to Arrow point tables. Set `obj.shape`, `ply.shape`, `pcd.shape` or `las.shape` to `'mesh'` to keep reading `mesh.attributes`. Renderers that expect mesh objects need this option, such as deck.gl's `SimpleMeshLayer` and `PointCloudLayer`.

### Shared options under `core`[​](#shared-options-under-core "Direct link to shared-options-under-core")

Options shared by all loaders moved under `core`, for example `core: {fetch, worker}` in place of a top-level `fetch` or `worker`. A top-level shared option is ignored without a warning, so a `fetch: {headers}` that carries an API key sends no headers. See [Core options](https://loaders.gl/next/docs/modules/core/api-reference/loader-options.md#core-options).

### Tile converter defaults to v5[​](#tile-converter-defaults-to-v5 "Direct link to Tile converter defaults to v5")

The `tile-converter` CLI and the package root now use the v5 engine. The `tile-converter-v4` command and `@loaders.gl/tile-converter/v4` export were removed. If you still need the legacy workflow, use a [previous release](https://loaders.gl/next/docs/modules/tile-converter/cli-reference/tile-converter.md). See the [v5 CLI reference](https://loaders.gl/next/docs/modules/tile-converter/cli-reference/tile-converter-v5.md) for the new options and supported inputs.

### Worker task runtime[​](#worker-task-runtime "Direct link to Worker task runtime")

Task scheduling and worker execution moved to [`@math.gl/tasks`](https://math.gl/docs/modules/tasks). Use [Core worker utilities](https://loaders.gl/next/docs/modules/core/worker-utils.md) for loader-specific worker processing. Replace direct worker-pool controls with a task runner and use `destroyWorkerTasks()` to shut down loader-managed requests.

### Native BSON value contract[​](#native-bson-value-contract "Direct link to Native BSON value contract")

Update callers that depended on MongoDB wrapper instances. The [BSON format reference](https://loaders.gl/next/docs/modules/documents/bson/formats/bson.md) documents the native value representation.

## Upgrading to v4.5[​](#upgrading-to-v45 "Direct link to Upgrading to v4.5")

Supply `zstd-codec` through `options.modules` when decoding SPZ. Install `texture-compressor` explicitly if you use the experimental compressed texture writer.

## Upgrading to v4.4[​](#upgrading-to-v44 "Direct link to Upgrading to v4.4")

Texture levels distinguish WebGL `format` from GPU `textureFormat`. Pass `basis.supportedTextureFormats` when selecting a Basis target automatically. Supply decoder libraries through `options.modules` in place of `libraryPath`. Parquet byte array columns return `Uint8Array`.

## Upgrading to v4.3[​](#upgrading-to-v43 "Direct link to Upgrading to v4.3")

Move shared loader options to `options.core`. Replace deprecated file providers with `HttpFile`, `BlobFile`, `NodeFile`, or `ArrayBufferFile`. Use `tileIndex.z` in place of `tileIndex.zoom` in source implementations.

## Upgrading to v4.2[​](#upgrading-to-v42 "Direct link to Upgrading to v4.2")

Custom loaders can declare `dataType` and `batchType` for return-type inference.

## Upgrading to v4.1[​](#upgrading-to-v41 "Direct link to Upgrading to v4.1")

WKB loaders default to `geojson-geometry`. Set `wkb.shape: 'binary-geometry'` for binary output. Replace the old `geometry` shape with `geojson-geometry`.

## Upgrading to v4.0[​](#upgrading-to-v40 "Direct link to Upgrading to v4.0")

Use Node.js 18 or later. Import the Node polyfills before calling loader functions. Review typed loader results where the new types surface assumptions about data shapes.

## Upgrading to v3.4[​](#upgrading-to-v34 "Direct link to Upgrading to v3.4")

Use `crs` in place of `srs` in WMS requests. Read `layers`, `geographicBoundingBox`, and `boundingBoxes` from WMS capabilities.

## Upgrading to v3.2[​](#upgrading-to-v32 "Direct link to Upgrading to v3.2")

GeoPackage defaults to tables. Set `gis.format: 'geojson'` for the previous mapping of table names to feature arrays.

## Upgrading to v3.0[​](#upgrading-to-v30 "Direct link to Upgrading to v3.0")

Use a supported Node version and evergreen browsers for the module build. Check worker concurrency settings if the lower defaults affect your application.

## Upgrading to v2.3[​](#upgrading-to-v23 "Direct link to Upgrading to v2.3")

Await `selectLoader()` or use `selectLoaderSync()`. Move fetch settings into `options.fetch`. Replace `KMLAsGeoJsonLoader` with `KMLLoader` and `gis.format: 'geojson'`.

## Upgrading to v2.2[​](#upgrading-to-v22 "Direct link to Upgrading to v2.2")

Replace `_selectLoader` with `selectLoader` and use async `parseInBatches()` in place of `parseInBatchesSync()`.

## Upgrading to v2.1[​](#upgrading-to-v21 "Direct link to Upgrading to v2.1")

Replace `getStreamIterator` with `makeStreamIterator` and `contatenateAsyncIterator` with `concatenateChunksAsync`.

## Upgrading to v2.0[​](#upgrading-to-v20 "Direct link to Upgrading to v2.0")

Nest format-specific options under each loader's option key. Custom loader objects must provide `parse`. Review the glTF output shape if your code used the parser object.

## Upgrading from v1.2 to v1.3[​](#upgrading-from-v12-to-v13 "Direct link to Upgrading from v1.2 to v1.3")

Set `gltf.parserVersion: 2` to opt into the updated glTF output before v2.

## Upgrading from v1.0 to v1.1[​](#upgrading-from-v10-to-v11 "Direct link to Upgrading from v1.0 to v1.1")

Load the Node polyfills before using `fetchFile`, `TextEncoder`, or `TextDecoder` in Node.

## v1.0[​](#v10 "Direct link to v1.0")

Initial release.

See the [v4.5.4 guide](https://github.com/visgl/loaders.gl/blob/v4.5.4/docs/upgrade-guide.md) for the full historical migration details.

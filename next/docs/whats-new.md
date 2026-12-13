What's new

# From cloud data to visualization.

loaders.gl 5 brings catalog discovery, columnar queries, raster access, and tile authoring into one data toolkit.

[Upgrade guide](https://loaders.gl/next/docs/upgrade-guide.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/upgrade-guide.md)[Try the examples](https://loaders.gl/next/examples)

<!-- -->

[ ↗](https://loaders.gl/next/examples)

## v5.0[​](#v50 "Direct link to v5.0")

loaders.gl 5 organizes loaders, writers, and sources by data family. Install a package and import the format you use. See the [Upgrade Guide](https://loaders.gl/next/docs/upgrade-guide.md#upgrading-to-v50) for stable v4 migrations.

* **ArcGIS tile availability.** [MapServer](https://loaders.gl/next/docs/modules/arcgis/arcgis-map-server.md#checking-cached-tile-availability) and [VectorTileServer](https://loaders.gl/next/docs/modules/arcgis/arcgis-vector-tile-server.md#checking-vector-tile-availability) can check a batch of tile addresses before requesting payloads.
* **CSV export.** [CSVWriter](https://loaders.gl/next/docs/modules/tables/csv/api-reference/csv-writer.md) supports opt-in, precision-preserving ISO timestamp output. Table encoding helpers accept native Arrow tables with inferred writer types.
* **Cloud and table data.** [Table sources](https://loaders.gl/next/docs/modules/tables.md) support column and row selection across Parquet, Arrow, and lakehouse formats. [Core queries](https://loaders.gl/next/docs/modules/core/query.md) push supported filters and projections to the source. [SQL](https://loaders.gl/next/docs/modules/sql.md) provides an opt-in DuckDB integration. A remote `ParquetSource` discovers object identity with the four-byte header and can prefetch a configurable footer range. Sources on compatible hosts can opt into suffix ranges.
* **Parquet footers from a manifest.** [ParquetSource](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/parquet-source.md#opening-with-a-supplied-footer) accepts a serialized footer with the file length and version, opens without reading the file's footer or tail, and rejects a stale footer.
* **I3S attributes.** [`getI3STileAttributeInfo(tile)`](https://loaders.gl/next/docs/modules/tiles-3d/api-reference/tile-3d.md#i3s-attribute-resources) returns attribute URLs, storage descriptors and fields without fetching data.
* **Raster and scientific data.** [Raster](https://loaders.gl/next/docs/modules/raster.md) supports range reads and terrain meshes. [Scientific](https://loaders.gl/next/docs/modules/scientific.md) groups multidimensional arrays and VTK, NRRD, and PDB formats.
* **EPA SWMM models.** [`SWMMLoader`](https://loaders.gl/next/docs/modules/graphs/api-reference/swmm-loader.md) reads EPA SWMM `.inp` input files into Arrow tables of nodes, edges, subcatchments, rain gauges, time series and options. The node and edge tables start with the columns of the other graph loaders, with directed edges and a typed `attributes` Struct. [`SWMMOutputLoader`](https://loaders.gl/next/docs/modules/graphs/api-reference/swmm-output-loader.md) reads the binary `.out` results of a SWMM run into Arrow tables with one time series column per variable.
* **TopoJSON.** [`TopoJSONLoader`](https://loaders.gl/next/docs/modules/geospatial/topojson.md) reads TopoJSON topologies, with or without quantized and delta-encoded arcs. It returns Arrow, GeoJSON, or object-row tables.
* **FITS images.** [`FITSLoader`](https://loaders.gl/next/docs/modules/scientific/fits.md) reads FITS headers and images, including GZIP tile-compressed images. `getFITSWCS` returns the linear world coordinate system of an image.
* **GeoZarr pyramids.** [GeoZarrRasterSource](https://loaders.gl/next/docs/modules/scientific/zarr/api-reference/geo-zarr-loader.md) opens xarray level groups, preserves CF CRS definitions, reads CF nodata with optional Zarr fill values, and selects native overviews by viewport. Pass `zarr.store` to read GeoZarr metadata and chunks through a custom Zarrita store. Zarr sources cache encoded chunks, and GeoZarr reuses decoded chunks across overlapping raster windows. GeoZarr bounds in-flight chunk selections per window and returns row-major pixels for arrays with a transpose codec.
* **GPU raster styling.** [RasterSourceLayer](https://loaders.gl/next/docs/modules/raster/api-reference/raster-source-layer.md) can render single-band rasters on WebGL2 and WebGPU with CPU-matched default colors, per-raster percentile stretching, and texel picking. Set `valueRange` for a fixed stretch.
* **Projected raster sources.** RasterSourceLayer renders supported projected CRSs, including UTM, in MapView and GlobeView with either CPU or GPU styling.
* **GeoTIFF transparency.** `RasterSourceLayer` honors alpha bands in RGB and grayscale GeoTIFFs, and shows tagged 8-bit RGB as stored. Grayscale with alpha uses CPU rendering.
* **Read-only tile lists.** [Tileset2D](https://loaders.gl/next/docs/modules/tiles/api-reference/tileset-2d.md#properties) protects shared tile order with a frozen array that is reused between rebuilds.
* **Ranked ancestor coverage.** [Tileset2D.getCoverageTiles](https://loaders.gl/next/docs/modules/tiles/api-reference/tileset-2d.md#getcoveragetilesselectedtiles-options) requests shared parents and coarse fallback tiles at levels chosen by each view.
* **Shared 2D tile requests.** [Tileset2D](https://loaders.gl/next/docs/modules/tiles/api-reference/tileset-2d.md) accepts a `source`, a shared request scheduler and a dedicated `Tile2DCache` with entry and byte limits. The new `Tile2D` class separates header metadata, content and request state. Views can retain ranked fallback tiles, preload a destination without changing the active traversal and detect option changes via `traversalRevision`. Adapters can supply a custom zoom rank, a geographic outline for prioritization and conservative culling bounds alongside native tile coordinates.
* **Native raster tiles (experimental).** Discover GeoTIFF and GeoZarr matrices readable with the default bands through `nativeTileMatrixIds`. `readRasterTile` reads a storage tile or spatial chunk at its exact overview with edge padding and validity masks. The source validates explicit band selections against the requested matrix.
* **3D content and tiles.** [Scene](https://loaders.gl/next/docs/modules/scene.md) groups glTF, Draco, and mesh formats. [Tile Converter](https://loaders.gl/next/docs/modules/tile-converter.md) defaults to the v5 engine. The [TileMatrix adapter](https://loaders.gl/next/docs/modules/tiles/api-reference/tile-matrix.md) adds coarse-to-fine levels, center-based parents, and optional geographic outlines and conservative culling boxes for deck.gl. The `TraversalViewport` type now requires `getFrustumPlanes()` for 3D Tiles culling.
* **Arrow GLB loading.** [GLBLoader](https://loaders.gl/next/docs/modules/scene/gltf/api-reference/glb-loader.md) returns raw chunk bytes or completed GLB v2 and v3 bufferViews as Arrow. The asynchronous APIs can transfer results from a worker. `GLBSource` reads selected ranges from seekable files. [GLTFLoader](https://loaders.gl/next/docs/modules/scene/gltf/api-reference/gltf-loader.md) can start image decoding during a GLB v2 download with `gltf.streamGLB: true`.
* 🧪 **Satellite orbit elements (experimental).** [`OMMLoader`](https://loaders.gl/next/docs/modules/scientific/omm/api-reference/omm-loader.md) reads the SGP4 subset of CCSDS OMM in JSON and KVN. It validates GP metadata and epoch dates. In KVN, it accepts metadata and data delimiters and skips optional blocks such as covariance. [`TLELoader`](https://loaders.gl/next/docs/modules/scientific/tle/api-reference/tle-loader.md) reads two-line element sets. Both return one table schema with the OMM keyword names.
* 🧪 **Vessel and aircraft positions.** [`AISLoader`](https://loaders.gl/next/docs/modules/scientific/ais/api-reference/ais-loader.md) reads NMEA maritime reports, and [`ADSBLoader`](https://loaders.gl/next/docs/modules/scientific/adsb/api-reference/adsb-loader.md) reads aircraft state snapshots. Both return Arrow or object-row tables.
* 🧪 **Transit schedules.** [`GTFSLoader`](https://loaders.gl/next/docs/modules/scientific/gtfs/api-reference/gtfs-loader.md) reads GTFS Schedule ZIP feeds as typed tables, stop points, and route shapes.
* 🧪 **Realtime transit.** [`GTFSRealtimeLoader`](https://loaders.gl/next/docs/modules/scientific/gtfs-realtime/api-reference/gtfs-realtime-loader.md) reads GTFS Realtime snapshots as vehicle tables or decoded feeds with duplicate trip IDs, platform assignments, alerts, and realtime shapes, stops, and trip modifications.
* **Service CRS identifiers and axis order.** [OGC sources](https://loaders.gl/next/docs/modules/ogc/wms/api-reference/crs-and-tile-grids.md) read EPSG codes, EPSG URNs and URIs (also versioned), and all CRS84 spellings. WMS 1.3.0, WMTS, WFS, OGC API Features and OGC API Tiles use the authority axis order for a built-in table of latitude-first and northing-first EPSG CRSs, such as EPSG:4258 and EPSG:3035. Set `axisOrder` to override it. For OGC API Features, the override applies only when the request includes `bbox-crs`. CRS84 WMTS matrix sets get degree resolutions. IAU and ESRI codes keep their authority. WMS layers merge inherited CRS lists. WMS 1.1.1 capabilities accept repeated `<SRS>` elements and whitespace-separated identifiers within a single `<SRS>` element.
* **Documents and images.** [Documents](https://loaders.gl/next/docs/modules/documents.md) groups text and structured formats. [Images](https://loaders.gl/next/docs/modules/images.md) adds OpenEXR, color lookup tables, and measured lighting profiles.
* **Optional implementations.** Use metadata loaders with `load()` and `parse()`. Import a format's bundled loader when you need its parser immediately, such as with `parseSync()`.

## v4.5[​](#v45 "Direct link to v4.5")

Added Gaussian splat loaders, Chrome Trace parsing, experimental TypeScript Parquet, and Mapbox and MapLibre style loading.

## v4.4[​](#v44 "Direct link to v4.4")

Added MapLibre Tile support and unified texture outputs, including Radiance HDR.

## v4.3[​](#v43 "Direct link to v4.3")

Improved loader type inference and introduced typed source and range request interfaces.

## v4.2[​](#v42 "Direct link to v4.2")

Improved loader object typing and moved the website examples to deck.gl v9.

## v4.1[​](#v41 "Direct link to v4.1")

Added GeoArrow loading and required Apache Arrow 15 or later.

## v4.0[​](#v40 "Direct link to v4.0")

Added typed loaders, more writers, file format documentation, and support for Node.js 18 and 20.

## v3.4[​](#v34 "Direct link to v3.4")

Moved the documentation to Docusaurus and upgraded to TypeScript 5.

## v3.3[​](#v33 "Direct link to v3.3")

Added official Vite support and moved most examples to Vite.

## v3.2[​](#v32 "Direct link to v3.2")

Added support for the recommended Arrow file and stream MIME types.

## v3.1[​](#v31 "Direct link to v3.1")

Added KTX2 support to BasisLoader and introduced KTX2BasisWriter.

## v3.0[​](#v30 "Direct link to v3.0")

Improved TypeScript support and expanded typed loaders and options.

## v2.3[​](#v23 "Direct link to v2.3")

Added Shapefile loading, more compression codecs, and binary geospatial output.

## v2.2[​](#v22 "Direct link to v2.2")

Published TypeScript declarations for packages with public functions and classes.

## v2.1[​](#v21 "Direct link to v2.1")

Expanded geospatial loaders and 3D content support.

## v2.0[​](#v20 "Direct link to v2.0")

Added loader-specific options, composite loaders, and dynamic loading of heavy decoders.

## v1.3[​](#v13 "Direct link to v1.3")

Improved 3D Tiles support and the glTF 2 parser.

## v1.2[​](#v12 "Direct link to v1.2")

Added binary file auto-detection and improved Arrow support in Node.

## v1.1[​](#v11 "Direct link to v1.1")

Introduced GLTFLoader and early 3D Tiles support.

## v1.0[​](#v10 "Direct link to v1.0")

Initial release.

See the [changelog](https://github.com/visgl/loaders.gl/blob/master/CHANGELOG.md) for release-by-release details.

Parquet module · geospatial loader

[GeoParquet](https://loaders.gl/next/docs/modules/tables/parquet/formats/geoparquet.md)

# GeoParquetLoader

Read GeoParquet files into Arrow tables by default while preserving the metadata that describes geometry columns, coordinate systems, and encodings.

[GeoParquet format](https://loaders.gl/next/docs/modules/tables/parquet/formats/geoparquet.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/tables/parquet/formats/geoparquet.md)[ParquetLoader](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/parquet-loader.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/parquet-loader.md)[Parquet module](https://loaders.gl/next/docs/modules/tables/parquet.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/tables/parquet.md)

GeoParquetLoader map exampleEnter fullscreen

⛶ Explore fullscreen

[GeoParquet](https://loaders.gl/next/docs/modules/tables/parquet/formats/geoparquet.md)[Try It](https://loaders.gl/next/examples/geospatial/geoparquet)[Overview](https://loaders.gl/next/docs/modules/tables/parquet/formats/parquet.md)[Format](https://loaders.gl/next/docs/modules/tables/parquet/format.md)[GeoParquet](https://loaders.gl/next/docs/modules/tables/parquet/formats/geoparquet.md)[ParquetLoader](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/parquet-loader.md)[GeoParquetLoader](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/geoparquet-loader.md)[ParquetWriter](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/parquet-writer.md)

What it preserves

## Keep the table and the spatial meaning together.

GeoParquetLoader exposes the data in a familiar table shape while carrying GeoParquet and GeoArrow metadata through the read boundary.

01

Default

Arrow table with geospatial metadata

02

Rows

Object-row table with parquet.shape: 'object-row-table'

03

Geometry

Supported encodings mapped to GeoArrow fields

04

Metadata

GeoParquet schema metadata preserved

Detailed guide

## GeoParquetLoader reference

The sections below document usage, output shapes, metadata handling, and Parquet options.

`GeoParquetLoader` loads GeoParquet files into native Apache Arrow `Table` objects by default. Set `parquet.shape: 'object-row-table'` for GeoJSON feature output.

Import the metadata loader from `@loaders.gl/tables/parquet` to defer the parser. Use `@loaders.gl/tables/parquet/bundled` when you need a parser, writer, or source directly.

## Usage[​](#usage "Direct link to Usage")

```
import {load} from '@loaders.gl/core';

import {GeoParquetLoader} from '@loaders.gl/tables/parquet';



const arrowTable = await load(url, GeoParquetLoader);

const geojsonTable = await load(url, GeoParquetLoader, {

  parquet: {shape: 'object-row-table'}

});
```

## Shapes[​](#shapes "Direct link to Shapes")

| Shape              | Output                                        |
| ------------------ | --------------------------------------------- |
| `object-row-table` | loaders.gl GeoJSON feature collection table   |
| `arrow`            | Apache Arrow `Table` with geospatial metadata |

## Geospatial Metadata[​](#geospatial-metadata "Direct link to Geospatial Metadata")

When loading Arrow output, `GeoParquetLoader` preserves GeoParquet schema metadata and annotates compatible geometry fields with GeoArrow field metadata. Geometry column buffers are passed through unchanged.

GeoJSON output supports WKB and all six GeoParquet 1.1 single-geometry encodings (`point`, `linestring`, `polygon`, `multipoint`, `multilinestring`, and `multipolygon`).

For GeoJSON output, `parquet.geometryColumn` selects a geometry column by name. If unset, the loader uses the file's `geo.primary_column`. For native-only Parquet, it selects the sole `GEOMETRY` or `GEOGRAPHY` column automatically. When there are several, set `parquet.geometryColumn` to choose one. If you project columns, include the selected geometry column in the projection.

## Options[​](#options "Direct link to Options")

`GeoParquetLoader` shares the options of [`ParquetLoader`](https://loaders.gl/next/docs/modules/tables/parquet/api-reference/parquet-loader.md). The optional `parquet.geometryColumn` string applies to `GeoParquetLoader` GeoJSON output.

---
title: GeoParquetLoader
description: Read GeoParquet into geospatial tables or Arrow with preserved metadata.
hide_title: true
page_style: designed
---

import {ParquetDocsTabs} from '@site/src/components/docs/parquet-docs-tabs';
import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocLiveExample} from '@site/src/components/docs/doc-live-example';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';
import {ClientExample} from '@site/src/components';

<DocPageHeader
  format="geoparquet"
  eyebrow="Parquet module · geospatial loader"
  title="GeoParquetLoader"
  description="Read GeoParquet files into Arrow tables by default while preserving the metadata that describes geometry columns, coordinate systems, and encodings."
  tone="mint"
  meta={['From v5.0', 'GeoParquet', 'Arrow output']}
  links={[
    {label: 'GeoParquet format', to: '/docs/modules/tables/parquet/formats/geoparquet'},
    {label: 'ParquetLoader', to: '/docs/modules/tables/parquet/api-reference/parquet-loader'},
    {label: 'Parquet module', to: '/docs/modules/tables/parquet'}
  ]}
/>

<DocLiveExample label="GeoParquetLoader map example" height="420px">
  <ClientExample kind="geospatial" format="GeoParquet" parquetLoaderName="geoparquet" />
</DocLiveExample>

<ParquetDocsTabs active="geoparquetloader" />

<DocOrientation
  eyebrow="What it preserves"
  title="Keep the table and the spatial meaning together."
  description="GeoParquetLoader exposes the data in a familiar table shape while carrying GeoParquet and GeoArrow metadata through the read boundary."
  tone="mint"
  items={[
    {label: 'Default', value: 'Arrow table with geospatial metadata'},
    {label: 'Rows', value: "Object-row table with parquet.shape: 'object-row-table'"},
    {label: 'Geometry', value: 'Supported encodings mapped to GeoArrow fields'},
    {label: 'Metadata', value: 'GeoParquet schema metadata preserved'}
  ]}
/>

<ReferenceBoundary
  title="GeoParquetLoader reference"
  description="The sections below document usage, output shapes, metadata handling, and Parquet options."
  tone="mint"
/>

`GeoParquetLoader` loads GeoParquet files into native Apache Arrow `Table` objects by default. Set `parquet.shape: 'object-row-table'` for GeoJSON feature output.

Import the metadata loader from `@loaders.gl/tables/parquet` to defer the parser. Use
`@loaders.gl/tables/parquet/bundled` when you need a parser, writer, or source directly.

## Usage

```typescript
import {load} from '@loaders.gl/core';
import {GeoParquetLoader} from '@loaders.gl/tables/parquet';

const arrowTable = await load(url, GeoParquetLoader);
const geojsonTable = await load(url, GeoParquetLoader, {
  parquet: {shape: 'object-row-table'}
});
```

## Shapes

| Shape              | Output                                          |
| ------------------ | ----------------------------------------------- |
| `object-row-table` | loaders.gl GeoJSON feature collection table     |
| `arrow`      | Apache Arrow `Table` with geospatial metadata |

## Geospatial Metadata

When loading Arrow output, `GeoParquetLoader` preserves GeoParquet schema metadata and annotates compatible geometry fields with GeoArrow field metadata. Geometry column buffers are passed through unchanged.

GeoJSON output supports WKB and all six GeoParquet 1.1 single-geometry encodings (`point`,
`linestring`, `polygon`, `multipoint`, `multilinestring`, and `multipolygon`).

For GeoJSON output, `parquet.geometryColumn` selects a geometry column by name. If unset, the
loader uses the file's `geo.primary_column`. For native-only Parquet, it selects the sole
`GEOMETRY` or `GEOGRAPHY` column automatically. When there are several, set
`parquet.geometryColumn` to choose one. If you project columns, include the selected geometry
column in the projection.

## Options

`GeoParquetLoader` shares the options of [`ParquetLoader`](/docs/modules/tables/parquet/api-reference/parquet-loader).
The optional `parquet.geometryColumn` string applies to `GeoParquetLoader` GeoJSON output.

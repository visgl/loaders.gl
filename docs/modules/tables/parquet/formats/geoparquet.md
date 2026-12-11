---
title: GeoParquet format
description: Store geospatial columns in Parquet with explicit geometry metadata, encodings, and CRS information.
hide_title: true
page_style: designed
---

import {ParquetDocsTabs} from '@site/src/components/docs/parquet-docs-tabs';
import {GeoArrowFlowGraphic} from '@site/src/components/docs/geoarrow-flow-graphic';
import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocLiveExample} from '@site/src/components/docs/doc-live-example';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';
import {ClientExample} from '@site/src/components';

<DocPageHeader
  format="geoparquet"
  eyebrow="Geospatial columnar format"
  title="GeoParquet"
  description="GeoParquet adds geospatial metadata and encoding conventions to Parquet. The result is still a Parquet table, but readers can discover geometry columns, encodings, bounds, and coordinate meaning without a sidecar format."
  tone="cyan"
  meta={['Parquet', 'Geo metadata', 'WKB and GeoArrow encodings']}
  links={[
    {label: 'Parquet format', to: '/docs/modules/tables/parquet/formats/parquet'},
    {label: 'GeoArrow format', to: '/docs/modules/tables/arrow/formats/geoarrow'}
  ]}
/>

## loaders.gl support

| Type | API |
| --- | --- |
| Loader | [`GeoParquetLoader`](../api-reference/geoparquet-loader.md) |
| Source loader | [`ParquetLoader`](../api-reference/parquet-source.md) |
| Writer | [`ParquetWriter`](../api-reference/parquet-writer.md) |

<DocLiveExample label="GeoParquet table map example" height="420px">
  <ClientExample kind="geospatial" format="GeoParquet" />
</DocLiveExample>

<ParquetDocsTabs active="geoparquet" />

<GeoArrowFlowGraphic />

<DocOrientation
  eyebrow="The GeoParquet path"
  title="One table, with spatial meaning attached."
  description="GeoParquet keeps geometry values in typed Parquet columns and records how to interpret them in schema metadata. That makes storage, scan planning, and application conversion part of one inspectable path."
  tone="cyan"
  items={[
    {label: 'Storage', value: 'Parquet columns with GeoParquet metadata'},
    {label: 'Geometry', value: 'WKB, native GeoArrow, and newer logical encodings'},
    {label: 'Meaning', value: 'Primary geometry, bounds, CRS, and epoch metadata'},
    {label: 'Runtime', value: 'Projection, predicates, and Arrow feature tables'}
  ]}
/>

<p className="badges">
  <a href="/docs/developer-guide/common-scan-architecture">
    <img src="https://img.shields.io/badge/Scan-Supported-2f855a.svg?style=flat-square" alt="Scan supported" />
  </a>
</p>

- _[`loaders.gl/parquet`](/docs/modules/tables/parquet)_
- _[geoparquet.org](https://geoparquet.org)_

GeoParquet is a standard for storing geospatial data in Parquet files.

<ReferenceBoundary
  title="GeoParquet metadata and encoding details"
  description="The sections below cover schema metadata, geometry encodings, supported features, CRS behavior, and loaders.gl integration."
  tone="cyan"
/>

See [Coordinate Reference Systems](/docs/developer-guide/coordinate-reference-systems) for the
cross-format CRS model and the distinction between metadata preservation and reprojection.

Standardization is happening at [geoparquet.org](https://geoparquet.org).

A GeoParquet file additionally follows these conventions:

- Geospatial metadata describing any geospatial columns is stored in the Parquet file's schema metadata (as stringified JSON).
- GeoParquet 2.0 geometry columns are root, non-repeated `BYTE_ARRAY` columns containing ISO WKB and annotated with Parquet's native `GEOMETRY` or `GEOGRAPHY` logical type.
- GeoParquet 1.1 also permits single-geometry encodings based on the GeoArrow specification.

## Supported features checklist

| Feature | Read | Write | Comments |
| --- | --- | --- | --- |
| GeoParquet `geo` metadata | ✅ | ✅ | |
| WKB geometry columns | ✅ | ✅ | |
| Parquet `GEOMETRY` and `GEOGRAPHY` logical types | ✅ | ✅ | Reads with or without `geo` metadata. GeoParquet 2.x metadata selects the annotation when writing. |
| `SPHERICAL`, `VINCENTY`, `THOMAS`, `ANDOYER`, and `KARNEY` edges | ✅ | ✅ | |
| XY, XYZ, XYM, and XYZM geometry type codes | ✅ | ✅ | |
| Native row-group bbox and geometry-type statistics | ✅ | ✅ | The writer emits bounds for planar and point-only geography groups. |
| GeoParquet 1.1 single-geometry encodings | ✅ | ✅ | Metadata and layout pass through in Arrow. GeoJSON conversion supports WKB geometry columns. |
| GeoParquet 1.1 `covering.bbox` | ✅ | ✅ | Supports row-group, page, and exact-row filtering on read. The writer preserves supplied metadata. |
| CRS metadata (`PROJJSON`, omitted default, explicit `null`, and coordinate epoch) | ✅ | ✅ | The writer preserves supplied metadata. |
| CRS coordinate transformation | ❌ | ❌ | The loaders preserve CRS metadata. |
| Ring rewinding from `orientation` | ❌ | ❌ | |

## Metadata behavior in Arrow output

When a GeoParquet file is loaded as Arrow:

- the original GeoParquet `geo` JSON, when present, is preserved in `schema.metadata.geo`
- geometry fields receive GeoArrow field metadata when the encoding can be mapped safely
- geometry column buffers/layouts are passed through unchanged

The schema-level `geo` entry retains the original `primary_column`, `geometry_types`, `bbox`,
and `covering` metadata.
For GeoParquet 2.0 and files with only native Parquet geospatial annotations, `ParquetLoader`
and `GeoParquetLoader` expose `GEOMETRY` and `GEOGRAPHY` fields as `geoarrow.wkb`. The logical
type supplies the CRS and edge interpretation. The loaders accept inline PROJJSON and authority
codes such as `EPSG:3857`, resolve `projjson:<key>` from the Parquet file metadata, and preserve
nonzero `srid:<identifier>` values as opaque identifiers. WKT2 strings get the `wkt2:2019` CRS
type. Other CRS strings, such as WKT1 or a URN, are kept with no CRS type. An omitted CRS maps to
`OGC:CRS84`.
`srid:0` and missing or malformed PROJJSON references leave the GeoArrow CRS unset. `GEOMETRY`
uses planar edges, and `GEOGRAPHY` defaults to spherical edges.

For GeoParquet 1.x columns without a native annotation, the `geo` column metadata supplies
the CRS. An omitted CRS maps to `OGC:CRS84`, and `crs: null` leaves the GeoArrow CRS unset.

## Spatial queries

GeoParquet 1.1 defined an optional `covering.bbox` object whose four values are two-level Parquet
schema paths such as `['bbox', 'xmin']`. `ParquetLoader` validates that normative shape and
uses it for spatial row-group statistics, nested page-index pruning, and exact per-row bounding-box
intersection. The bbox struct is fetched as a hidden filter column when it is not projected.

For GeoParquet 2.0, `ParquetSource.read({bbox})` first intersects the query with native
column-chunk geospatial statistics and avoids fetching excluded row groups. Native GEOGRAPHY
statistics and queries may cross the antimeridian. Native statistics are row-group candidate
filters; unlike a 1.1 per-row covering, they do not claim exact geometry intersection.

The TypeScript writer computes native statistics directly from WKB without materializing GeoJSON.
It skips non-finite values independently by dimension, omits Z or M bounds when absent, and emits
the complete unique set of ISO WKB type codes found in each row group.

## Alternatives

GeoParquet is the persistent Parquet representation; GeoArrow defines in-memory Arrow extension
layouts and metadata. loaders.gl preserves both layers and maps between their compatible semantics.

When GeoArrow WKB fields select native `GEOMETRY` or `GEOGRAPHY` annotations, the
TypeScript writer synthesizes GeoParquet 2.0 footer metadata. Explicit GeoParquet
1.1 metadata keeps WKB columns as unannotated binary values.

---
title: DBFLoader
description: Decode the attribute table component of a Shapefile dataset.
hide_title: true
page_style: designed
---

import {ShapefileDocsTabs} from '@site/src/components/docs/shapefile-docs-tabs';
import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  format="shapefile"
  eyebrow="Shapefile module · attribute loader"
  title="DBFLoader"
  description="Decode the legacy dBase attribute table that accompanies Shapefile geometry, with control over the text encoding used for field values."
  tone="orange"
  meta={['From v2.3', 'DBF attributes', 'Encoding-aware']}
  links={[
    {label: 'Shapefile format', to: '/docs/modules/geospatial/shapefile/formats/shapefile'},
    {label: 'ShapefileLoader', to: '/docs/modules/geospatial/shapefile/api-reference/shapefile-loader'},
    {label: 'Shapefile module', to: '/docs/modules/geospatial/shapefile'}
  ]}
/>

<ShapefileDocsTabs active="dbf" />

<DocOrientation
  eyebrow="What it reads"
  title="Keep the attribute table separate when you need it."
  description="DBFLoader handles the fields stored alongside Shapefile geometry. Applications can use it directly for attribute inspection or let ShapefileLoader join it with the geometry component."
  tone="orange"
  items={[
    {label: 'Input', value: 'A `.dbf` dBase attribute file'},
    {label: 'Output', value: 'An Arrow attribute table'},
    {label: 'Encoding', value: 'CPG-guided or explicitly selected'},
    {label: 'Boundary', value: 'Attributes only, without geometry'}
  ]}
/>

<ReferenceBoundary
  title="DBFLoader reference"
  description="The sections below document installation, usage, encoding options, and the relationship to the full Shapefile dataset."
  tone="orange"
/>

A sub loader for the `.dbf` (attributes/properties) file component of a shapefile. This is essentially a loader for the legacy dBase 7 database format.

Note: Most applications will want to use the `ShapefileLoader` instead of this loader.

## Usage

The `DBFLoader` parses feature attributes from the Shapefile format.

```typescript
import {DBFLoader} from '@loaders.gl/geospatial/shapefile';
import {load} from '@loaders.gl/core';

const table = await load(url, DBFLoader, {dbf: {encoding: 'utf8'}});
const rows = await load(url, DBFLoader, {dbf: {encoding: 'utf8', shape: 'rows'}});
```

## Options

- `encoding`: text encoding of DBF file: usually either `utf8`, or `ascii`/`windows-1252`. For Shapefiles, there's often a `.cpg` file designating the encoding used.
- `shape`: defaults to `'arrow'`; set `'rows'`, `'table'`, or `'object-row-table'` for legacy row-oriented output.

## Format Summary

ESRI Shapefiles are a popular file format for storing geospatial vector data.
The format consists of a number of files that must be stored together and with
the same file name. Files with extensions `.shp`, `.shx`, `.dbf` must exist;
additional files with other extensions such as `.prj` and `.cpg` may exist.


## Worker batches

`DBFLoader` supports browser worker parsing and `parseInBatches`. The worker decodes
attributes into Arrow columns for every requested shape. `rows`, `table`, and
`object-row-table` conversion runs on the caller after hydration. Legacy batches retain the
initial DBF header followed by row arrays. Dates remain millisecond timestamps, and empty
dates are `null`.
No Arrow IPC or decoded row objects are returned by the worker.

Set `core.worker: true` to enable workers and `core.worker: false` to use the main thread.
An abort signal or iterator closure releases the worker; already transferred input buffers
remain detached. These prebuilt bundles target browser workers.

---
title: MLTLoader
description: Parse MapLibre Tile payloads into reusable vector-tile data shapes.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';
import {LoaderLiveExample} from '@site/src/components/docs/loader-live-example';

<DocPageHeader
  eyebrow="MLT API · vector tiles"
  title="Decode a compact tile into application data."
  description="MLTLoader parses a MapLibre Tile payload and exposes its feature tables as an Arrow table with GeoArrow geometry by default, with GeoJSON and binary geometry available when requested."
  tone="cyan"
  meta={['From v4.4', 'Binary vector tile', 'Arrow and GeoArrow by default']}
  links={[
    {label: 'MLT module', to: '/docs/modules/tiles/mlt'},
    {label: 'MLT format', to: '/docs/modules/tiles/mlt/formats/mlt'},
    {label: 'MLT source', to: '/docs/modules/tiles/mlt/api-reference/mlt-source'}
  ]}
/>

<LoaderLiveExample />

<DocOrientation
  eyebrow="The MLT loader path"
  title="Decode bytes first. Choose coordinates at the edge."
  description="MLTLoader keeps binary tile decoding separate from tile addressing. The same payload can stay in local tile space for rendering or be converted to WGS84 when the tile index is available."
  tone="cyan"
  items={[
    {label: 'Input', value: 'One MapLibre Tile binary payload'},
    {label: 'Tables', value: 'Named feature tables with geometry and attributes'},
    {label: 'Output', value: 'Arrow table with GeoArrow geometry by default'},
    {label: 'Coordinates', value: 'Local tile space by default; WGS84 is optional'}
  ]}
/>

<ReferenceBoundary
  title="MLTLoader reference"
  description="The sections below document installation, output shapes, coordinate options, tile indexes, and parser behavior."
  tone="cyan"
/>

<p className="badges">
  <img src="https://img.shields.io/badge/From-v4.4-blue.svg?style=flat-square" alt="From-v4.4" />
</p>

Loader for the [MapLibre Tile (MLT)](/docs/modules/tiles/mlt/formats/mlt) geospatial tile format.

| Loader         | Characteristic                                 |
| -------------- | ---------------------------------------------- |
| File Extension | `.mlt`                                         |
| File Type      | Binary                                         |
| File Format    | [MapLibre Tile](/docs/modules/tiles/mlt/formats/mlt) |
| MIME Types     | `application/vnd.maplibre-tile`                |
| Data Format    | [Geometry](/docs/specifications/category-gis)  |
| Data source | `MLTTileSource` |
| Supported APIs | `load`, `parse`, `parseSync`                   |
| Worker Thread  | Not available for this loader                  |

## Installation

```bash
npm install @loaders.gl/tiles
npm install @loaders.gl/core
```

## Usage

```typescript
import {MLTLoader} from '@loaders.gl/tiles/mlt';
import {load} from '@loaders.gl/core';

const tileFeatures = await load(url, MLTLoader);
```

### Geometry in local tile space

By default, `MLTLoader` returns an Arrow table with a WKB-compatible GeoArrow geometry column using
local tile coordinates in `[0, 1]` space:

```typescript
import {MLTLoader} from '@loaders.gl/tiles/mlt';
import {load} from '@loaders.gl/core';

const arrowTable = await load(url, MLTLoader);
```

### Geometry in WGS84

Set `coordinates: 'wgs84'` and provide the tile index to get longitude / latitude coordinates:

```typescript
import {MLTLoader} from '@loaders.gl/tiles/mlt';
import {load} from '@loaders.gl/core';

const geoJSONfeatures = await load(url, MLTLoader, {
  mlt: {
    coordinates: 'wgs84',
    tileIndex: {
      x: tileX,
      y: tileY,
      z: tileZ
    }
  }
});
```

### Output shapes

| `shape` option              | Output                    |
| --------------------------- | ------------------------- |
| `'arrow'` (default)   | Arrow table with GeoArrow geometry |
| `'binary-geometry'`         | binary feature collection  |
| `'geojson-table'`           | `GeoJSONTable`             |

## Options

| Option              | Type                                       | Default     | Description                                                    |
| ------------------- | ------------------------------------------ | ----------- | -------------------------------------------------------------- |
| `mlt.shape`         | `'geojson-table' \| 'binary-geometry' \| 'arrow'` | `arrow` | Output shape |
| `geoarrow.encodingPreference` | `'geoarrow.wkb' \| 'geoarrow.geometry' \| 'optimized'` | `geoarrow.wkb` for Arrow output | Arrow geometry encoding preference |
| `mlt.coordinates`   | `'local' \| 'wgs84'`                       | `local`     | Coordinate system for returned geometries                      |
| `mlt.tileIndex`     | `{x: number, y: number, z: number}`        | N/A         | Required when `coordinates` is `wgs84`                         |
| `mlt.layerProperty` | `string`                                   | `layerName` | Name of layer property added to feature properties             |
| `mlt.layers`        | `string[]`                                 | N/A         | Restrict parsing to specific tile layers                       |

`mlt.tileIndex` is required for WGS84 output.

When `mlt.shape` is `'arrow'` (the default), the decoder writes directly from MLT's decoded
geometry and property columns. It does not materialize an intermediate GeoJSON feature collection. Use
`geoarrow.encodingPreference` to select WKB, dense-union GeoArrow, or the optimized native
GeoArrow encoding.

Each property becomes one Arrow column across all selected layers, with nulls for features that do
not have it:

| MLT values | Arrow column |
| --- | --- |
| Strings | `Utf8` |
| Booleans | `Bool` |
| 32-bit integers, floats and doubles | `Float64` |
| 64-bit integers | `Int64`, or `Uint64` when a value exceeds the signed range. Values are read as `bigint`. |
| Nested values | `Utf8` containing JSON. 64-bit integers inside the JSON are strings. |
| Values without a common exact type, such as a name that is text in one layer and a number in another | `Utf8` |

To preserve the legacy GeoJSON default, set `mlt.shape: 'geojson-table'` explicitly.

## Additional examples

- [loaders.gl MLT website example](/examples/tiles/mlt).
- [MLTLoader](/docs/modules/tiles/mlt/api-reference/mlt-source) for URL tile sets.

## Attribution

`MLTLoader` implements loaders.gl integration, GeoJSON table and binary geometry shaping, and coordinate projection around the [@maplibre/mlt](https://github.com/maplibre/maplibre-tile-spec) decoder and the [MapLibre Tile specification](https://github.com/maplibre/maplibre-tile-spec).

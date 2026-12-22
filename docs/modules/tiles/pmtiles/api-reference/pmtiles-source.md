---
title: PMTilesLoader
description: Read tiles from a PMTiles archive with batched range requests.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  eyebrow="PMTiles source loader"
  title="Read archive tiles without downloading the archive."
  description="`PMTilesLoader` turns a PMTiles archive into a tile source. For remote archives it reads the header and directory with byte ranges, queues nearby tile requests, and coalesces compatible ranges before fetching."
  tone="violet"
  meta={['PMTiles v2 and v3', 'HTTP range requests', 'Tile source']}
  links={[
    {label: 'PMTiles module', to: '/docs/modules/tiles/pmtiles'},
    {label: 'PMTiles format', to: '/docs/modules/tiles/pmtiles/formats/pmtiles'},
    {label: 'Range request guide', to: '/docs/developer-guide/using-range-requests'}
  ]}
/>

<DocOrientation
  eyebrow="The archive path"
  title="Inspect the archive. Find a tile. Fetch only its bytes."
  description="PMTiles keeps a tile pyramid in one archive. The source adds loaders.gl source lifecycle and range scheduling around the format’s header, directory, and tile-content lookups."
  tone="violet"
  items={[
    {label: 'Open', value: 'Remote URL or in-memory PMTiles data'},
    {label: 'Discover', value: 'Header, metadata, and directory entries'},
    {label: 'Request', value: 'One tile or a coordinated batch of tiles'},
    {label: 'Transport', value: 'Merged HTTP ranges with bounded over-fetch'}
  ]}
/>

<p className="badges">
  <img src="https://img.shields.io/badge/From-v4.0-blue.svg?style=flat-square" alt="From-v4.0" />
  <img src="https://img.shields.io/badge/range_requests-From_v5.0-blue.svg?style=flat-square" alt="range requests from v5.0" />
  <img src="https://img.shields.io/badge/range_requests-experimental-yellow.svg?style=flat-square" alt="range requests experimental" />
</p>

The `PMTilesLoader` reads individual tiles from a PMTiles archive file.
For remote URL archives, tile requests are queued briefly and nearby HTTP byte ranges are
coalesced before the archive bytes are fetched.

| Loader         | Characteristic                                   |
| -------------- | ------------------------------------------------ |
| File Extension | `.pmtiles`                                       |
| File Type      | Binary Archive                                   |
| File Format    | [PMTiles](/docs/modules/tiles/pmtiles/formats/pmtiles) |
| Data Format    | Metadata                                         |
| Data source | `PMTilesTileSource` |

## Usage

<ReferenceBoundary
  title="Source and range details"
  description="The reference below covers construction, explicit tile batches, range scheduling options, diagnostics, and server response requirements."
  tone="violet"
/>

```typescript
import {createDataSource} from '@loaders.gl/core';
import {PMTilesLoader} from '@loaders.gl/tiles/pmtiles';

const source = await createDataSource(url, [PMTilesLoader]);
const tile = await source.getTile(...);
```

### Batched tile reads

`getTile()` and `getTileData()` automatically participate in delayed range batching.
Requests made during the same `pmtiles.tileBatchDelayMs` window are started together;
tile-content byte ranges that are close together are fetched as one merged HTTP `Range`
request and then sliced back into per-tile results.

Applications that already know the complete tile set can also call the explicit batch API:

```typescript
const tilePromises = source.getTileDataBatch?.([tileA, tileB, tileC]);
```

See the [using range requests guide](../../../../developer-guide/using-range-requests.md) for the
shared scheduler model and option tradeoffs.

Use `createRangeStats()` and `getRangeStats()` from `@loaders.gl/core/loader-utils` when you need
typed aggregate counters for PMTiles range transport diagnostics.

## Options

See [Source options](/docs/developer-guide/using-sources#options) for shared controls and parser
configuration. PMTiles can delegate to MVT, MLT, or image parsers. `pmtiles.shape` overrides
`mvt.shape` or `mlt.shape`; when omitted, the selected parser's shape is used, falling back to Arrow.

| Option                                | Type      | Default | Description                                                                 |
| ------------------------------------- | --------- | ------- | --------------------------------------------------------------------------- |
| `pmtiles.tileBatchDelayMs` | `number` | `50` | Wait before starting a group of URL tile lookups. |
| `core.rangeRequestScheduler` | `RangeRequestScheduler \| RangeRequestSchedulerProps` | per-source scheduler | Pass a shared scheduler or configure a private one. |
| `pmtiles.includeFormatHeader` | `boolean` | `false` | Add the raw PMTiles header and the raw JSON metadata of the archive to `getMetadata()` as `formatHeader` and `formatMetadata`. The JSON keeps keys that TileJSON parsing drops. |
| `pmtiles.coordinates` | `'wgs84'` or `'local'` | `'wgs84'` | Coordinate space for decoded MVT and MLT positions. |
| `pmtiles.shape`                    | `string`  | `'arrow'` | Output shape for vector tiles: `'arrow'`, `'geojson-table'`, `'binary-geometry'`, or `'columnar-table'` (MVT only). |

For a renderer that positions each tile, request normalized tile-local XY.
The top-left corner is `[0, 0]` and the bottom-right is `[1, 1]`. Buffered
geometry can extend outside this range. The option affects `getVectorTile()`
and vector `getTileData()`. It leaves archive addressing and raster tiles unchanged.

```ts
const source = await createDataSource(url, [PMTilesLoader], {
  pmtiles: {coordinates: 'local', shape: 'geojson-table'}
});
const table = await source.getVectorTile({x: 0, y: 0, z: 0});
const features = table?.features;
```

## Notes

- Blob / in-memory PMTiles archives are read directly and do not add the default network
  batching delay.
- PMTiles metadata, header, and directory handling is still delegated to the `pmtiles` package.
- PMTiles v2 archives may fall back to the package's normal single-tile lookup path.
- PMTiles URL sources expect byte-range fetches to return `206 Partial Content`. If a server
  ignores `Range` and responds with `200 OK`, loaders.gl aborts the fetch and rejects the tile
  request instead of downloading the full archive.

## Canonical XYZ grid

PMTiles archive addressing establishes XYZ level IDs and matrix counts, but does not declare
a geographic CRS. `getMetadata().tileGrid` therefore retains partial native geometry by default.
Set `pmtiles.coordinateReferenceSystem: 'EPSG:3857'` only when the source contract establishes
Web Mercator to obtain a complete `tileMatrixSet`. It uses native zoom IDs and the header range. Its default 256-pixel logical frame can be
changed with `pmtiles.tileSize`; this does not resample raster tiles or change vector quantization.
Header geographic bounds and sparse directory entries remain separate from world matrix geometry.
An advertised level does not guarantee that every tile exists; missing entries return `null`.
Exact `tileMatrix` IDs and the shared native-ID-first/index-fallback rule resolve to native
archive zooms before lookup and vector decoding. Unknown explicit IDs reject.

See the [PMTiles specification](https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md) and [Tile matrices](/docs/developer-guide/tile-matrices).

A tile request's abort signal cancels its metadata wait promptly. Shared metadata discovery
continues for other callers; cancelling one tile does not invalidate their requests.

Native grid metadata preserves PMTiles header zooms through 31. Tile payload lookup retains the
installed PMTiles JavaScript reader's zoom-26 safe-number limit; higher advertised levels do not
prevent metadata discovery or requests at supported lower levels.

Header ranges that cannot form a supported numeric grid retain their native metadata and omit
`tileGrid`; they do not make metadata parsing fail.

---
title: TerrainLoader
description: Reconstruct mesh surfaces from encoded height-map images.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  eyebrow="Terrain module · loader API"
  title="TerrainLoader"
  description="Decode RGB or grayscale elevation images into a renderable mesh or Mesh Arrow table, with control over bounds, error, skirts, and elevation decoding."
  tone="orange"
  meta={['From v1.0', 'Height-map images', 'Mesh / Arrow output']}
  links={[
    {label: 'Terrain module', to: '/docs/modules/raster/terrain'},
    {label: 'Mesh category', to: '/docs/specifications/category-mesh'},
    {label: 'QuantizedMeshLoader', to: '/docs/modules/raster/terrain/api-reference/quantized-mesh-loader'}
  ]}
/>

<DocOrientation
  eyebrow="What it reconstructs"
  title="Turn pixels that encode elevation into a surface."
  description="TerrainLoader interprets image channels as elevation samples, places them within optional geographic bounds, and produces mesh data that can be rendered or passed through a columnar pipeline."
  tone="orange"
  items={[
    {label: 'Input', value: 'RGB, grayscale, or raw terrain images'},
    {label: 'Decode', value: 'Channel scales and elevation offset'},
    {label: 'Output', value: 'Mesh or Mesh Arrow table'},
    {label: 'Detail', value: 'Error tolerance, bounds, and skirts'}
  ]}
/>

<ReferenceBoundary
  title="TerrainLoader reference"
  description="The sections below document supported inputs, output shapes, usage, elevation decoding, and loader options."
  tone="orange"
/>

`TerrainLoader` reconstructs mesh surfaces from height map images, e.g. [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/formats.md), which encodes elevation into R,G,B values. It returns a [Mesh Arrow table](/docs/specifications/category-mesh#mesh-arrow-tables) by default. Set `terrain.shape: 'mesh'` for the legacy [Mesh](/docs/specifications/category-mesh) object.

| Shape         | Output             | Use when                           |
| ------------- | ------------------ | ---------------------------------- |
| `mesh`        | `Mesh`             | You want the legacy mesh object.   |
| `arrow` | `Mesh Arrow table` | You want columnar mesh attributes. |

| Loader                | Characteristic                             |
| --------------------- | ------------------------------------------ |
| File Extension        | `.png`, `.pngraw`                          |
| File Type             | Binary                                     |
| File Format           | Encoded height map                         |
| Data Format           | [Mesh Arrow table](/docs/specifications/category-mesh#mesh-arrow-tables), [Mesh](/docs/specifications/category-mesh) |
| Supported APIs        | `load`, `parse`                            |
| Decoder Type          | Asynchronous                               |
| Worker Thread Support | ✅ Yes                                        |
| Streaming Support     | ❌ No                                         |

## Usage

```typescript
import {TerrainLoader} from '@loaders.gl/raster/terrain';
import {load} from '@loaders.gl/core';

const data = await load(url, TerrainLoader, options);
const table = await load(url, TerrainLoader, {
  worker: false,
  terrain: {...options.terrain, shape: 'arrow'}
});
```

`TerrainLoader` internally decodes heightmap images with [`ImageLoader`](/docs/modules/images/api-reference/image-loader) and then converts them with `getImageData(image)`.

For [Terrarium](https://github.com/tilezen/joerd/blob/master/docs/formats.md) imagery,
including Mapterhorn terrain WebP tiles, use the named preset:

```typescript
import {TERRARIUM_ELEVATION_DECODER} from '@loaders.gl/raster/terrain/heightmap';

const terrain = await load(url, TerrainLoader, {
  terrain: {elevationDecoder: TERRARIUM_ELEVATION_DECODER}
});
```

If you only need elevation samples, use the lightweight
[heightmap utilities](./heightmap.md) instead of reconstructing a mesh.

## Options

| Option                     | Type            | Default   | Description                                                                                                                                   |
| -------------------------- | --------------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `terrain.meshMaxError`     | `number`        | `10`      | Mesh error in meters. The output mesh is in higher resolution (more vertices) if the error is smaller.                                        |
| `terrain.meshMaxSampleTests` | `number` | `max(10,000,000, 32 × padded samples)` | Maximum source-node validation tests per refinement pass. Raise for demanding meshes, or lower to bound work explicitly. |
| `terrain.bounds`           | `array<number>` | `null`    | Bounds of the image to fit x,y coordinates into. In `[minX, minY, maxX, maxY]`. If not supplied, x and y are in pixels relative to the image. |
| `terrain.rowCoordinates` | `number[]` | `undefined` | Precomputed Y coordinates for each grid line, including the bottom edge. Omit for linear interpolation. |
| `terrain.elevationDecoder` | `object`        | See below | See below                                                                                                                                     |
| `terrain.tesselator`       | `string`        | `auto`    | See below                                                                                                                                     |
| `terrain.shape`            | `string`        | `arrow` | Output shape: `'arrow'` or `'mesh'`.                                                                                                  |
| `terrain.skirtHeight`      | `number`        | `null`    | If set, create the skirt for the tile with particular height in meters                                                                        |

### Precomputed row coordinates

For an image of height `h`, supply `h + 1` finite, strictly decreasing values from
`maxY` to `minY` inclusive. Use finite bounds with `minX < maxX`. This option
uses Float64 positions to keep closely spaced vertices distinct. Linear rows
use Float32 positions by default. UVs still follow the source image.

For example, a two-row image crossing the antimeridian from 170°E to 170°W
uses continuous longitudes. Pass these options under `terrain`.

```js
const terrain = {
  bounds: [170, 0, 190, 66.513260443],
  rowCoordinates: [66.513260443, 40.97989807, 0]
};
```

For Web Mercator images, `getWebMercatorImageGrid(bounds, height)` from
`@math.gl/geospatial/web-mercator` computes both values from geographic
bounds and the original image height.

### elevationDecoder

Parameters used to convert a pixel to elevation in meters.
An object containing the following fields:

- `rScaler`: Multiplier of the red channel.
- `gScaler`: Multiplier of the green channel.
- `bScaler`: Multiplier of the blue channel.
- `offset`: Translation of the sum.

Each color channel (r, g, and b) is a number between `[0, 255]`.

For example, the Mapbox terrain service's elevation is [encoded as follows](https://docs.mapbox.com/help/troubleshooting/access-elevation-data/#decode-data):

```
height = -10000 + ((R * 256 * 256 + G * 256 + B) * 0.1)
```

The corresponding `elevationDecoder` is:

```
{
  "rScaler": 6553.6,
  "gScaler": 25.6,
  "bScaler": 0.1,
  "offset": -10000
}
```

The default value of `elevationDecoder` decodes a grayscale image:

```
{
  "rScaler": 1,
  "gScaler": 0,
  "bScaler": 0,
  "offset": 0
}
```

### tesselator

The choices for tesselator are as follows:

`auto`:

- Chooses [Martini](https://github.com/mapbox/martini) if possible (if the image is a square where both height and width are powers of 2), otherwise uses [Delatin](https://github.com/mapbox/delatin) instead, which has no input image limitations.

`martini`:

- Uses the [Martini](https://github.com/mapbox/martini) algorithm for constructing a mesh.
- Only works on square 2^n+1 x 2^n+1 grids.
- Generates a hierarchy of meshes (pick arbitrary detail after a single run)
- Optimized for meshing speed rather than quality.

`delatin`:

- Uses the [Delatin](https://github.com/mapbox/delatin) algorithm for constructing a mesh.
- Works on arbitrary raster grids.
- Generates a single mesh for a particular detail.
- Optimized for quality (as little triangles as possible for a given error).

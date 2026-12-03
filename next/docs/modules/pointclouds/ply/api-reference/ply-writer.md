PLY writer

[PLY](https://loaders.gl/next/docs/modules/pointclouds/ply/formats/ply.md)

# Write common mesh data into ASCII or binary PLY.

`PLYWriter` accepts legacy Mesh objects and Mesh Arrow tables, normalizes their common attributes, and writes ASCII or binary little-endian PLY output for tools and pipelines that speak PLY.

[PLY module](https://loaders.gl/next/docs/modules/pointclouds/ply.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/pointclouds/ply.md)[PLY format](https://loaders.gl/next/docs/modules/pointclouds/ply/formats/ply.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/pointclouds/ply/formats/ply.md)[Mesh category](https://loaders.gl/next/docs/specifications/category-mesh.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/specifications/category-mesh.md)

The PLY writing path

## Normalize the mesh. Emit a file other tools can read.

The writer keeps format delivery separate from the application’s mesh representation, carrying standard vertex attributes and faces into a simple PLY schema.

01

Input

Mesh or Mesh Arrow table

02

Attributes

Position, normal, UV, color, and custom scalars

03

Topology

Indexed or sequential triangle faces

04

Output

ASCII or binary little-endian PLY

[PLY](https://loaders.gl/next/docs/modules/pointclouds/ply/formats/ply.md)[Try It](https://loaders.gl/next/examples/pointclouds/ply)[Overview](https://loaders.gl/next/docs/modules/pointclouds/ply/formats/ply.md)[Format](https://loaders.gl/next/docs/modules/pointclouds/ply/format.md)[PLYLoader](https://loaders.gl/next/docs/modules/pointclouds/ply/api-reference/ply-loader.md)[PLYWriter](https://loaders.gl/next/docs/modules/pointclouds/ply/api-reference/ply-writer.md)[Benchmarks](https://loaders.gl/next/docs/modules/pointclouds/ply/benchmarks.md)

Detailed guide

## PLY output details

The reference below covers accepted mesh shapes, written attributes, faces, and encoding entry points.

![From-v5.0](https://img.shields.io/badge/From-v5.0-blue.svg?style=flat-square)![Status: Experimental](https://img.shields.io/badge/Status-Experimental-orange.svg?style=flat-square)

The `PLYWriter` writes [Mesh](https://loaders.gl/next/docs/specifications/category-mesh.md) or [Mesh Arrow table](https://loaders.gl/next/docs/specifications/category-mesh.md#mesh-arrow-tables) data as ASCII or binary little-endian PLY.

## Usage[​](#usage "Direct link to Usage")

```
import {encode} from '@loaders.gl/core';

import type {Table} from 'apache-arrow';

import type {Mesh} from '@loaders.gl/core/schema';

import {PLYWriter} from '@loaders.gl/pointclouds/ply/bundled';



declare const mesh: Mesh | Table;



const arrayBuffer = await encode(mesh, PLYWriter, {ply: {format: 'binary_little_endian'}});

const text = PLYWriter.encodeTextSync(mesh);
```

## Data Format[​](#data-format "Direct link to Data Format")

`PLYWriter` accepts Mesh Arrow tables and legacy Mesh objects. Legacy Mesh input is normalized through the Mesh Arrow table conversion path before encoding.

The writer requires a `POSITION` attribute. It writes `NORMAL`, `TEXCOORD_0`, and `COLOR_0` attributes when present. One-component custom attributes are written as scalar vertex properties. Indexed meshes are written as PLY faces; non-indexed triangle-list meshes are written as sequential triangle faces.

## Options[​](#options "Direct link to Options")

Set `ply.format` to `'ascii'` (default) or `'binary_little_endian'` for byte output. `encodeTextSync` always returns ASCII PLY.

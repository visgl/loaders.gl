# @loaders.gl/scene

Load scene graphs and meshes from glTF/GLB, OBJ/MTL, OpenUSD and Draco. Install one package and use the format entrypoint appropriate for the asset.

| Format                                                                                                                  | Subpath                                                                  | Description                              |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------- |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md) | [Package root](https://loaders.gl/next/docs/modules/scene/draco.md) | Draco compressed meshes and point clouds |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)    | [`/gltf`](https://loaders.gl/next/docs/modules/scene/gltf.md)       | glTF and GLB                             |
| —                                                                                                                       | [`/colmap`](https://loaders.gl/next/docs/modules/scene/colmap.md)   | Binary COLMAP sparse reconstruction      |

\| — | [`/obj`](https://loaders.gl/next/docs/modules/scene/obj.md) | OBJ and MTL | | [![](/next/images/format-logos/openusd-logo.svg)OpenUSD](https://loaders.gl/next/docs/modules/scene/usd/formats/usd.md) | [`/usd`](https://loaders.gl/next/docs/modules/scene/usd/api-reference/usd-loader.md) | USD text, initial binary crate subset, and stored USDZ |

```
npm install @loaders.gl/core @loaders.gl/scene
```

```
import {parse} from '@loaders.gl/core';

import {GLTFLoader} from '@loaders.gl/scene/gltf';

import {OBJLoader} from '@loaders.gl/scene/obj';

import {USDLoader} from '@loaders.gl/scene/usd';
```

These exports are metadata-only loaders. Async core APIs preload implementations; synchronous APIs need a parser-bearing loader such as `GLTFLoaderWithParser` from `@loaders.gl/scene/gltf`. Writers and advanced glTF APIs remain under their format subpaths. glTF's schemas are available from `@loaders.gl/scene/gltf/schema` and its explicit JSON schema exports.

OBJ's transport helpers come directly from core and do not require the tables package. Draco, images and textures remain independent shared dependencies. See [Modules](https://loaders.gl/next/docs/modules.md) for the complete package map.

Focused parser subpaths load individual implementations. For example, import the implementation from `@loaders.gl/scene/obj/parser`. The format metadata loaders use these subpaths in `preload()`.

## Sources and credits[​](#sources-and-credits "Direct link to Sources and credits")

See the [package source and license inventory](https://github.com/visgl/loaders.gl/blob/master/modules/scene/THIRD-PARTY-NOTICES.md) and the project-wide [Attributions and Credits](https://loaders.gl/next/docs/references-and-credits.md).

## Format guides[​](#format-guides "Direct link to Format guides")

* [STL](https://loaders.gl/next/docs/modules/scene/stl.md)

* [Draco3D](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)

* [MaterialX](https://loaders.gl/next/docs/modules/scene/formats/materialx.md)

* [GLB binary](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)

* [glTF](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)

* [Wavefront OBJ](https://loaders.gl/next/docs/modules/scene/obj/formats/obj.md)

* [OpenUSD](https://loaders.gl/next/docs/modules/scene/usd/formats/usd.md)

## Package exports[​](#package-exports "Direct link to Package exports")

All exported subpaths (<!-- -->47<!-- -->)

These are the package's public exports, including format entry points, parsers, writers, sources, and worker assets.

| Format                                                                                                                       | Import subpath                                   |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
|                                                                                                                              | `@loaders.gl/scene/api`                          |
|                                                                                                                              | `@loaders.gl/scene/colmap`                       |
|                                                                                                                              | `@loaders.gl/scene/colmap/bundled`               |
|                                                                                                                              | `@loaders.gl/scene/colmap/parser`                |
|                                                                                                                              | `@loaders.gl/scene/colmap/source`                |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco`                        |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco-worker-node.js`         |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco-worker.js`              |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco-writer-worker-node.cjs` |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco-writer-worker-node.js`  |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco-writer-worker.js`       |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco/bundled`                |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco/draco3d-parser`         |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco/javascript-parser`      |
| [![](/next/images/format-logos/draco-logo.svg)](https://loaders.gl/next/docs/modules/scene/draco/formats/draco.md)      | `@loaders.gl/scene/draco/wasm-parser`            |
| [![](/next/images/format-logos/gltf-logo.svg)GLB](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)       | `@loaders.gl/scene/glb`                          |
| [![](/next/images/format-logos/gltf-logo.svg)GLB](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)       | `@loaders.gl/scene/glb-worker-node.cjs`          |
| [![](/next/images/format-logos/gltf-logo.svg)GLB](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)       | `@loaders.gl/scene/glb-worker.js`                |
| [![](/next/images/format-logos/gltf-logo.svg)GLB](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)       | `@loaders.gl/scene/glb/bundled`                  |
| [![](/next/images/format-logos/gltf-logo.svg)GLB](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)       | `@loaders.gl/scene/glb/parser`                   |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf`                         |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/bundled`                 |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/gltf-1.schema.json`      |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/gltf-2.1.schema.json`    |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/gltf-2.schema.json`      |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/gltf-all.schema.json`    |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/gltf.schema.json`        |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/mesh-arrow`              |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/parser`                  |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/schema`                  |
| [![](/next/images/format-logos/gltf-logo.svg)](https://loaders.gl/next/docs/modules/scene/gltf/formats/gltf.md)         | `@loaders.gl/scene/gltf/schemas/*`               |
|                                                                                                                              | `@loaders.gl/scene/materialx`                    |
|                                                                                                                              | `@loaders.gl/scene/materialx/bundled`            |
|                                                                                                                              | `@loaders.gl/scene/materialx/parser`             |
|                                                                                                                              | `@loaders.gl/scene/mtl`                          |
|                                                                                                                              | `@loaders.gl/scene/mtl/bundled`                  |
|                                                                                                                              | `@loaders.gl/scene/mtl/parser`                   |
|                                                                                                                              | `@loaders.gl/scene/obj`                          |
|                                                                                                                              | `@loaders.gl/scene/obj-worker.js`                |
|                                                                                                                              | `@loaders.gl/scene/obj/bundled`                  |
|                                                                                                                              | `@loaders.gl/scene/obj/parser`                   |
|                                                                                                                              | `@loaders.gl/scene/stl`                          |
|                                                                                                                              | `@loaders.gl/scene/stl/bundled`                  |
|                                                                                                                              | `@loaders.gl/scene/stl/parser`                   |
| [![](/next/images/format-logos/openusd-logo.svg)OpenUSD](https://loaders.gl/next/docs/modules/scene/usd/formats/usd.md) | `@loaders.gl/scene/usd`                          |
| [![](/next/images/format-logos/openusd-logo.svg)OpenUSD](https://loaders.gl/next/docs/modules/scene/usd/formats/usd.md) | `@loaders.gl/scene/usd/bundled`                  |
| [![](/next/images/format-logos/openusd-logo.svg)OpenUSD](https://loaders.gl/next/docs/modules/scene/usd/formats/usd.md) | `@loaders.gl/scene/usd/parser`                   |

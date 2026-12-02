---
title: GLB binary format
description: Package a glTF scene, buffers, and textures into one binary file.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';
import {ThreeDDataFormatsGraphic} from '@site/src/components/docs/three-d-data-formats-graphic';

<DocPageHeader
  format="glb"
  eyebrow="Binary scene container"
  title="Put a complete glTF scene in one file."
  description="GLB packages the glTF JSON document, binary buffers, and embedded resources into a single binary container. It is the compact delivery form for portable 3D scenes."
  tone="violet"
  meta={['glTF 2.0', 'Single binary file', 'Embedded resources']}
  links={[
    {label: 'glTF module', to: '/docs/modules/scene/gltf'},
    {label: '3D data formats', to: '/docs/developer-guide/3d-data-formats'}
  ]}
/>

## loaders.gl support

| Type | API |
| --- | --- |
| Loader | [`GLBLoader`](../api-reference/glb-loader.md) |
| Writer | [`GLBWriter`](../api-reference/glb-writer.md) |
| Utility | [`glbdump`](../api-reference/glbdump.md) |

<ThreeDDataFormatsGraphic />

<DocOrientation
  eyebrow="The GLB boundary"
  title="Scene structure stays glTF. Delivery becomes one binary."
  description="Applications can use the same scenegraph model whether buffers and images are external in .gltf or packaged into the chunks of a .glb file."
  tone="violet"
  items={[
    {label: 'JSON', value: 'Scene, nodes, meshes, materials, and metadata'},
    {label: 'BIN', value: 'Buffer data referenced by accessors'},
    {label: 'Resources', value: 'Textures and other embedded chunks'},
    {label: 'Next generation', value: 'Draft GLB v3 multiple binary chunks'}
  ]}
/>

- _[`@loaders.gl/scene/gltf`](/docs/modules/scene/gltf)_
- _[GLB specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#glb-file-format-specification)_
- _[Wikipedia article](https://en.wikipedia.org/wiki/GlTF#GLB)_

A GLB file (.glb), which stands for “GL Transmission Format Binary file”. contains a binary representation of a glTF scenegraph packaged into a single binary file.

The GLB file format is a binary form of glTF that includes textures instead of referencing them as external images.

<ReferenceBoundary
  title="GLB structure and version history"
  description="The sections below cover the container layout, GLB versions, multiple binary chunks, and writing behavior."
  tone="violet"
/>

## Version History

GLB was introduced as an extension to glTF 1.0

GLB was incorporated directly into glTF 2.0.

GLB version 3 is being developed for glTF 2.1. In addition to 64-bit file and chunk lengths,
the draft format permits multiple BIN chunks and allows the glTF JSON chunk to follow custom
chunks. The first JSON chunk contains the glTF document.

## GLB 3 Support

Draft GLB 3 support follows the evolving glTF 2.1 specification. **✅ Supported** means the
stated container behavior is implemented; **⚠️ Partial** identifies a supported subset;
**❌ Unsupported** means the behavior is not provided. Scene-feature support is described
separately in the [glTF support table](/docs/modules/scene/gltf/formats/gltf#loadersgl-gltf-feature-coverage).

| Capability | Reading | Writing | Limits |
| --- | --- | --- | --- |
| 64-bit file and chunk lengths | ✅ | ✅ | Lengths must be JavaScript safe integers and fit available memory. |
| Multiple BIN chunks | ✅ | ✅ | Preserves the binary chunks; glTF buffers select them by chunk index. |
| Explicit `buffer.chunk` references | ✅ | ✅ | Resolves BIN references and rejects conflicting `uri` fields. The writer preserves supplied indices; applications must keep them consistent with chunk order. |
| JSON following custom chunks | ✅ | ❌ | The loader uses the first JSON chunk. The writer always emits its JSON chunk first. |
| Custom chunk payloads | ❌ | ✅ | The parser skips unknown payloads while counting their chunk positions. The writer accepts supplied generic `chunks`; unknown payloads are not automatically round-tripped. |
| Classic implicit buffer 0 | ⚠️ | ✅ | Reading requires JSON at chunk 0, BIN at chunk 1, and exactly one URI-less buffer. |
| Zero chunk encoding | ✅ | ✅ | The currently defined encoding is accepted. |
| Nonzero chunk encodings | ❌ | ❌ | Rejected rather than silently interpreted. |
| Lengths beyond `Number.MAX_SAFE_INTEGER` | ❌ | ❌ | Rejected to avoid precision loss. |

## GLB Version 3 Buffer Chunks

GLB v3 aligns each chunk header to an eight-byte boundary relative to the start of the
container. Alignment bytes between chunks are excluded from the declared payload length.

In draft glTF 2.1 JSON, a buffer may use `chunk` instead of `uri` to select a chunk in a
GLB v3 container:

```json
{
  "buffers": [
    {"byteLength": 1024, "chunk": 2},
    {"byteLength": 2048, "chunk": 4}
  ]
}
```

Chunk indices are zero-based positions in the complete GLB chunk sequence. JSON, BIN, and custom
chunks all count toward the index, so `chunk: 2` refers to the third chunk in the file. A buffer
cannot define both `uri` and `chunk`. `GLBLoader` can use these references to emit bufferView
rows from any chunk. `GLTFLoader` scene decoding supports embedded BIN chunks.

For compatibility, a GLB v3 document may omit `chunk` for buffer 0 only when it uses the classic
layout: the JSON chunk is chunk 0, the BIN chunk is chunk 1, and buffer 0 is the only buffer without
a `uri`. GLB versions 1 and 2 retain their existing implicit buffer behavior.

This support follows the Khronos [glTF 2.1 review draft](https://github.com/KhronosGroup/glTF/blob/draft-2.1/specification/2.1/Specification.adoc#chunks-v3)
and may evolve while glTF 2.1 is finalized.

## Writing GLB v3

`GLBWriter` continues to emit GLB v2 by default. Pass `glb: {version: 3}` to opt into the draft
v3 container. The input can provide multiple `binChunks` and optional generic `chunks`; each
buffer's `chunk` index in the JSON remains the application's responsibility and is preserved
unchanged.

```typescript
import {GLBWriter} from '@loaders.gl/scene/gltf/bundled';

const encoded = GLBWriter.encodeSync(glb, {glb: {version: 3}});
```

The v3 writer emits 64-bit lengths and currently supports the defined zero chunk encoding only.
It rejects unsupported encodings and lengths outside JavaScript's safe integer range.

GLB loader

[![](/next/images/format-logos/gltf-logo.svg)GLB](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)

# Open the binary envelope around a glTF asset.

`GLBLoader` parses the GLB container and returns raw JSON and binary chunk bytes as Arrow. Use `GLTFLoader` when the goal is a complete glTF scenegraph; use this lower-level loader when the envelope itself is the data you need.

[glTF module](https://loaders.gl/next/docs/modules/scene/gltf.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/scene/gltf.md)[GLB format](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/scene/gltf/formats/glb.md)[GLTFLoader](https://loaders.gl/next/docs/modules/scene/gltf/api-reference/gltf-loader.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/scene/gltf/api-reference/gltf-loader.md)

The GLB boundary

## Read one binary file. Expose its JSON and byte ranges.

GLB packages a JSON chunk and one or more binary chunks into a single file. The loader preserves chunk offsets and lengths so higher-level code can decide how to interpret them.

01

Input

\`.glb\` binary data

02

Envelope

Header, version, and chunk lengths

03

JSON

Raw UTF-8 payload

04

Binary

Arrow Binary chunk rows

![From-v1.0](https://img.shields.io/badge/From-v1.0-blue.svg?style=flat-square)

The `GLBLoader` parses a GLB binary "envelope" extracting the embedded JSON and binary chunks.

Choose the layer

* Use `GLTFLoader` when the binary envelope contains a glTF scene and linked resources should be resolved for you.
* Use `GLBLoader` when an application needs to inspect, preserve, or reinterpret the JSON and binary chunks directly.

| Input              | Output                        | APIs                                                            |
| ------------------ | ----------------------------- | --------------------------------------------------------------- |
| `.glb` binary data | Arrow table or record batches | `load`, `parse`, `parseSync`, `loadInBatches`, `parseInBatches` |

The chunk layout reads GLB v1 and v2 files and the eight-byte-aligned GLB v3 review draft. The table schema records the container version.

## Load raw chunks[​](#load-raw-chunks "Direct link to Load raw chunks")

`load`, `parse`, and `parseSync` return an Arrow table. The default `glb.layout: 'chunks'` exposes each raw payload as Arrow Binary. Decode the main JSON only when your application needs it.

```
import {load} from '@loaders.gl/core';

import {getGLBJSONBytes, GLBLoader} from '@loaders.gl/scene/glb';



const table = await load(url, GLBLoader);

const bytes = getGLBJSONBytes(table);

const json = bytes ? JSON.parse(new TextDecoder().decode(bytes)) : undefined;
```

`loadInBatches` and `parseInBatches` yield the same columns. A complete JSON payload arrives in one batch. Other payloads arrive in slices of up to 64 KiB. Use the chunk index and slice offset to reassemble a chunk when necessary.

| Column            | Arrow type | Meaning                                                   |
| ----------------- | ---------- | --------------------------------------------------------- |
| `chunkType`       | `Uint32`   | Chunk type. JSON is `0x4e4f534a` and BIN is `0x004e4942`. |
| `chunkIndex`      | `Uint32`   | Zero-based index within the container.                    |
| `chunkOffset`     | `Uint64`   | Offset of this slice relative to its chunk payload.       |
| `chunkByteLength` | `Uint64`   | Declared length of the entire chunk payload.              |
| `chunkData`       | `Binary`   | Raw payload bytes.                                        |

Schema metadata includes `glb.version`, `glb.byteOffset`, and `glb.byteLength`. Atomic chunk tables also identify the main manifest with `glb.jsonChunkIndex`. For `parseSync`, import the parser-bearing loader from `@loaders.gl/scene/glb/bundled`.

## Load completed bufferViews[​](#load-completed-bufferviews "Direct link to Load completed bufferViews")

Use `glb.layout: 'buffer-views'` with a GLB v2 or v3 container. Both APIs return Arrow data with a `Uint32` column named `bufferViewIndex` and a `Binary` column named `data`. They store the UTF-8 manifest as `gltf.json` schema metadata, exposed by `GLB_JSON_METADATA_KEY`.

```
const table = await load(url, GLBLoader, {glb: {layout: 'buffer-views'}});

const batches = await loadInBatches(url, GLBLoader, {glb: {layout: 'buffer-views'}});
```

The atomic table contains embedded bufferViews in index order. With batch loading, a zero-row batch supplies the manifest as soon as it arrives, followed by rows for completed embedded views. Views can arrive out of index order. Views completed by the same input slice can share a batch. GLB v3 views can reference any chunk by index. The stream retains payloads that precede the main JSON so it can emit referenced views once their byte ranges are known. Use the manifest to resolve URI-backed resources.

## Parse on a worker[​](#parse-on-a-worker "Direct link to Parse on a worker")

Asynchronous GLB loading supports workers for both layouts. The worker transfers the Arrow column buffers back to the caller, where they are restored as an Arrow Table or RecordBatch. Use `core.worker: false` to parse on the caller, or `glb.workerUrl` to host a worker bundle yourself. For a custom URL, also set `core.workerInBatches: true` to offload batch parsing. `parseSync` always runs on the caller. A worker may take ownership of an input `ArrayBuffer`. Pass a copy if you need to keep using the original.

Pass `signal: controller.signal` to cancel an outstanding response or batch read. A cancelled read rejects with the abort reason and releases its stream. This also cancels the active worker job.

## Read a local GLB on demand[​](#read-a-local-glb-on-demand "Direct link to Read a local GLB on demand")

`GLBSource` accepts a local `Blob` or an existing seekable `ReadableFile`. Opening reads each chunk header once and skips the payload by its declared length. The source can then read a selected chunk, the raw JSON, or just the byte range of an embedded bufferView.

```
import {GLBSource} from '@loaders.gl/scene/glb/bundled';



const source = await GLBSource.open(file);

const bytes = await source.readBufferView(0);
```

The source indexes GLB v2 and the eight-byte chunk alignment in the [Khronos GLB v3 review draft](https://github.com/KhronosGroup/glTF/blob/draft-2.1/specification/2.1/Specification.adoc#chunks-v3). A glTF 2.1 `buffer.chunk` reference gives an index into that sequence. A seekable reader derives payload offsets by walking the chunk headers. A range-backed `ReadableFile` can also be used, with a separate small read for each header.

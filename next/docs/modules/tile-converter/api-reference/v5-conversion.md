# Tile-converter v5 conversion core

The portable conversion core is available from `@loaders.gl/tile-converter/v5/core`. Format-specific codecs, Arrow mapping and archive packaging are available from `@loaders.gl/tile-converter/v5/adapters`. Both remain inside the tile-converter application; no code or dependencies are moved to the tiles module. The core has no Node.js imports. Input resolution, format codecs, destination writes, and validation are supplied by adapters so the core can run in browser or Node environments.

The current API exports `inspectTileset`, `convertTileset`, and `validateTileset`, together with types for sources, codecs, sinks, diagnostics, progress, and reports. `convertTileset` reads and converts one input resource at a time, awaits each destination write before requesting more output, supports `AbortSignal`, and reports resource and byte totals. Set `maxOutputResourceBytes` to reject an output resource that exceeds the configured per-resource budget. Policy and validation failures use `TileConversionError` with a stable code and associated diagnostics.

```
import {convertTileset} from '@loaders.gl/tile-converter/v5/core';



const report = await convertTileset({

  source,

  codec,

  sink,

  measureInputBytes: resource => resource.byteLength,

  measureOutputBytes: resource => resource.byteLength,

  maxOutputResourceBytes: 16 * 1024 * 1024,

  signal: abortController.signal,

  onProgress: progress => updateProgress(progress)

});
```

This API is experimental. The core provides source adapters and bounded browser sinks; the format adapters provide mesh and point-cloud codecs and archive packaging. Applications still supply input/output integration for other profiles.

See the [conversion support matrix](https://loaders.gl/next/docs/modules/tile-converter/cli-reference/supported-features.md#experimental-v5-conversion-support) for current input/output profiles, browser limits and remaining qualification work.

## Core and format adapters[​](#core-and-format-adapters "Direct link to Core and format adapters")

The core entrypoint exports conversion contracts, inspection, validation, progress, cancellation, resource limits, source-backed traversal, point-cloud traversal, spatial preparation, bounded Blob sinks and manifest-backed sinks. It uses the existing tiles and math dependencies without importing format encoders, Arrow construction or archive writers. Applications initialize sources and supply codecs, sinks and validators.

The adapters entrypoint exports the existing mesh and point-cloud encoders, source mesh extraction, Arrow feature mapping, bounded mesh output sinks and archive packaging. It uses the core's shared functions, types and `TileConversionError`; there is one core implementation per module format.

```
import {convertTileset, createTiles3DConversionSpatialContext} from '@loaders.gl/tile-converter/v5/core';

import {createMeshConversionCodec, createSingleMeshTilesetSink} from '@loaders.gl/tile-converter/v5/adapters';
```

Existing `/v5` and `/v5/browser` imports remain compatible and combine their previous core and adapter exports. The split adds no package dependencies. The original CLI and v4 remain compatible. The experimental Node source and metadata-only CLI below provide the first filesystem integration increment; conversion commands, output sinks and service integration remain separate work. Core and adapters have ESM, CommonJS and TypeScript declaration exports. The app still declares its existing format and Node service dependencies; importing the core isolates its runtime and bundle imports, but does not remove those installation dependencies.

## Conversion budgets and destination recovery[​](#conversion-budgets-and-destination-recovery "Direct link to Conversion budgets and destination recovery")

`convertTileset` accepts per-resource limits and cumulative limits for one run:

| Option                                     | Budget checked                                                 |
| ------------------------------------------ | -------------------------------------------------------------- |
| `maxInputResourceBytes`                    | Measured decoded bytes of each input, before encoding          |
| `maxOutputResourceBytes`                   | Measured bytes of each output after validation, before writing |
| `maxInputBytes` / `maxOutputBytes`         | Sum of measured input/output bytes processed by this run       |
| `maxInputResources` / `maxOutputResources` | Input/output counts, including zero-byte resources             |

All limits default to `Infinity` and accept nonnegative safe integers, including zero. Invalid limits fail before inspection. Invalid byte measurements and unsafe cumulative integer totals fail explicitly. Output counts include every codec output, so they also bound fan-out from a single input. Limits reject the offending resource, close the source/codec iterators, and invoke the sink's existing abort operation. A resumed run's report and budgets include matching resources skipped by a manifest-backed sink.

These gates bound accounted work. Input buffers already exist when input limits are checked; output buffers already exist when output limits are checked. They do not bound source decoding, codec allocations, diagnostic retention, or total peak memory. Applications must also configure source, codec and destination limits.

`createManifestBackedTileConversionSink` accepts an optional `maxResources` cap on unique checkpoint entries, including entries loaded from the store. It rejects new IDs before writing when the cap is reached; matching IDs and repairs do not add entries. The cap bounds the retained checkpoint count, not the store's loading allocations or identifier/fingerprint string lengths.

Applications can opt into checking destination bytes before skipping a checkpoint:

```
const sink = await createManifestBackedTileConversionSink({

  sink: destination,

  manifestStore,

  getResourceId,

  measureResourceBytes,

  fingerprintResource,

  maxResources: 1000,

  verifyResource: async (entry, signal) => {

    // The storage adapter must check both byte length and the content fingerprint.

    return storage.matches(entry.resourceId, entry.byteLength, entry.fingerprint, signal);

  }

});
```

Return `true` only when the stored resource matches the checkpoint. Return `false` when it is missing or differs: the wrapper rewrites it through the application's idempotent destination and persists the checkpoint again. Verification failures propagate and prevent subsequent queued writes and finalization. Cancellation is checked before and after verification. Changed conversion input still fails with `RESOURCE_RESUME_MISMATCH` before checking destination bytes.

Without `verifyResource`, applications retain the existing contract that checkpointed bytes remain intact. Storage owns fingerprint calculation, atomic manifest replacement, idempotent writes and format-specific finalization/recovery. This hook does not provide a filesystem adapter, resume an unfinished ZIP stream, or qualify crash durability.

## Draco mesh output[​](#draco-mesh-output "Direct link to Draco mesh output")

`createMeshConversionCodec` now encodes GLB geometry with lossless Draco Edge Breaker by default, including GLBs packaged as 3TZ by the mesh sinks. Output requires `KHR_draco_mesh_compression` support in the reader and contains no uncompressed geometry fallback. Materials, encoded PNG/JPEG images, samplers and texture transforms are preserved; images are not recompressed. `encodeMeshTile` remains the synchronous uncompressed encoder.

```
const codec = createMeshConversionCodec({

  spatialContext,

  maxPositionError: 0.01,

  // Set draco: false to generate uncompressed GLB geometry instead.

  // dracoLibraryOptions: {useLocalLibraries: true}

});
```

No attribute quantization is enabled. The codec verifies the decoded Float32 positions, uses decoded vertex counts and bounds in the GLB accessors and placement metadata, and retains the existing position-rounding budget. Draco may reorder vertices and triangles or remove unused vertices. Compression is not guaranteed to reduce very small mesh files.

Encoding and verification need both Draco encoder and decoder runtimes. The optional `dracoLibraryOptions` accepts the existing `LoadLibraryOptions` (`modules`, `CDN`, `useLocalLibraries`) for applications that inject runtimes or serve local assets. The default runtime uses the Draco module's CDN configuration. Browser deployments must allow these assets through CORS and content security policy. The browser archive example runs this work inside its conversion worker with bundled encoder/decoder assets; direct codec calls execute in their caller's environment. Module workers evaluate the library wrappers, which must be allowed by the application's content security policy.

`createI3SMeshConversionCodec` also uses lossless Draco Edge Breaker by default. It retains the geographic Float32 rounding/precision budget and verifies oriented triangles, normals, and feature-to-geometry ownership after decompression. Set `draco: false` to retain raw I3S geometry. Pass `dracoLibraryOptions` to supply the full decoder and encoder runtimes; `getDracoLibraryOptions()` from `@loaders.gl/scene/draco` provides application asset URLs. The browser example reuses its bundled full runtime for both archive formats.

Lossy presets, quantization controls, texture compression and broader external-viewer qualification remain follow-up work. Per-resource byte gates do not bound Draco or verification allocations. Degenerate triangles that Draco cannot preserve fail explicitly; use raw output where needed.

## Archive output: 3TZ and SLPK[​](#archive-output-3tz-and-slpk "Direct link to Archive output: 3TZ and SLPK")

Use `createTileConversionArchive` from either v5 entrypoint to package the unmodified files of a successfully finalized browser sink. The selected format requires resources already encoded for that format. `createSingleMeshTilesetArchive` remains the narrower helper for the two files from `createSingleMeshTilesetSink`.

```
import {createTileConversionArchive} from '@loaders.gl/tile-converter/v5/browser';



const archive = await createTileConversionArchive(sink.getFiles(), {

  format: 'slpk', // Use '3tz' for authored 3D Tiles resources instead.

  maxArchiveBytes: 16 * 1024 * 1024

});

const downloadUrl = URL.createObjectURL(archive);

// Save with the selected .slpk or .3tz extension; revoke after the application is done.

URL.revokeObjectURL(downloadUrl);
```

3TZ requires root `tileset.json`. SLPK requires root `3dSceneLayer.json.gz`, I3S node resources and individually compressed resources with the archive path layout; PNG/JPEG stay encoded as images. The format writers own ZIP/index encoding. Selecting `slpk` does not convert a GLB into I3S geometry or generate scene-layer/node metadata. Use the I3S authoring codec and sink below to generate those resources from a supported source mesh. Legacy v4 converters retain their broader I3S/SLPK conversion workflow.

Both outputs use deterministic STORE ZIP32 with populated local headers and final indexes. The budget includes headers/index and is checked before Blob reads. The first SLPK profile supports archives below 2 GiB; 3TZ stays below the ZIP64 sentinel. Both support at most 65,533 resources and canonical ASCII paths. Invalid formats, budgets, or duplicate IDs fail explicitly. The output-size budget is not a peak-memory budget. `encodeTileConversionArchiveInBatches` streams these resources in payload blocks of at most 64 KiB with consumer-controlled backpressure and cooperative cancellation between reads. Applications must await writes, finalize storage only after iteration succeeds and discard partial output on failure. ZIP64 and broader independent-viewer qualification remain future work. The browser example can also interrupt synchronous work by terminating its disposable worker. Applications own input qualification, download UI and object-URL lifetime.

See [SLPKWriter](https://loaders.gl/next/docs/modules/tiles-3d/i3s/api-reference/slpk-writer.md) and [Tiles3DArchiveWriter](https://loaders.gl/next/docs/modules/tiles-3d/3d-tiles/api-reference/tiles-3d-archive-writer.md).

## Original I3S mesh sources[​](#original-i3s-mesh-sources "Direct link to Original I3S mesh sources")

`createI3SMeshTilesetConversionSource` reads selected `3DObject` and `IntegratedMesh` content through the shared camera-independent traversal. Construct a dedicated `Tileset3D` runtime with `i3s.geometryMode: 'source'`, `i3s.decodeTextures: false` and `i3s.useCompressedTextures: false` to select supported PNG/JPEG resources. Source decoding reconstructs absolute Float64 positions from node offsets without per-vertex renderer projection or Float32 placement. Normals retain the store's original vector basis, which the source forwards to both writer codecs. Runtime header/bounds preparation still follows the runtime spatial policy.

```
const source = createI3SMeshTilesetConversionSource(tileset, {

  unloadContent: true,

  // Required for external textures/attributes; own byte limits, archive resolution,

  // authentication and decompression in this reader.

  readExternalResource: readEncodedResource

  // features: {schema, metadataClass, objectIdProperty, maxAttributeBytes}

  // Or getFeatures: applicationOwnedArrowMapper

});

const metadata = await source.inspect();

const spatialContext = createI3SConversionSpatialContext(metadata.spatialReference, {

  targetCrs: 'EPSG:4978'

});

const codec = createMeshConversionCodec({

  spatialContext,

  autoOrigin: true,

  maxPositionError: 0.01

});
```

Use the adapters entrypoint for the source and codec and the core entrypoint for the spatial context. `autoOrigin` chooses the transformed bounds center before Float32 encoding; its default is `false`, preserving existing explicit target origins. Pair this codec with the bounded 3D Tiles sinks and optional 3TZ packaging. The I3S writer codec can also consume these source resources and performs its own geographic rebasing.

The source preserves triangle positions, normals, one UV set, normalized basic PBR factors and one encoded PNG/JPEG base-color texture. It reuses encoded texture bytes loaded with `decodeTextures: false`, or reads a declared texture resource through `readExternalResource`. Legacy singleton texture URLs without a material declaration are treated as base-color maps. Header formats must match the image bytes; explicitly declared wrapping is retained. Image subviews are preserved, source objects are not mutated, and pixels are never decoded or transcoded. Decoded pixel images, extra maps/texture sets, UV regions, vertex colors, additional producer attributes and opaque segmentation fail explicitly.

Nodes with feature IDs or layer attribute declarations require either `features` or `getFeatures` (never both). The `features` option reads standard scalar/string resources in layer declaration order through the same application reader, checks a per-node aggregate encoded byte budget before parsing, and validates complete triangle ownership:

```
const source = createI3SMeshTilesetConversionSource(tileset, {

  unloadContent: true,

  readExternalResource: readEncodedResource,

  features: {

    metadataClass: 'buildings',

    objectIdProperty: 'OBJECTID', // Resource column matching geometry IDs.

    sourceFeatureIdProperty: 'stable_id', // Optional; defaults to objectIdProperty.

    maxAttributeBytes: 1024 * 1024,

    schema: {

      fields: [

        {name: 'feature_id', type: 'uint64', nullable: false},

        {name: 'name', type: 'utf8', nullable: true}

      ]

    }

  }

});
```

`objectIdProperty` maps geometry identifiers to attribute rows even when row order differs. The selected stable-ID property populates `featureIdField` (default `feature_id`); the two selected identifier columns are consumed by the mapping. Every other property must be mapped by name in the explicit Arrow schema. All rows must own geometry and stable IDs must be unique. Signed/unsigned 64-bit properties are decoded as `bigint`; strings preserve Unicode, whitespace, empty strings and nulls. Numeric geometry IDs outside JavaScript's safe-integer range remain rejected, since precision already lost during geometry decoding cannot be recovered from a property resource. I3S output still requires explicit `integer64Encoding: 'decimal-string'` for 64-bit target fields; GLB retains their integer representation.

Custom `getFeatures` remains available for domains/enums, dates, numeric noData/defaults, raw metadata or nonstandard resource layouts. Those semantics are rejected by the initial resource mapper. It does not infer a schema or stringify values. The reader must return uncompressed attribute payloads; archive/authentication/token policy remains application-owned. Cancellation and failed attribute/texture reads close shared traversal without emitting a partial mesh. These resource gates run after reading and do not bound reader/decoder peak allocations.

Source positions retain their declared units, elevation reference and CRS. Supply the desired output and any elevation providers to the shared conversion spatial context so geometry is transformed once. Rendering runtimes should keep the default `geometryMode: 'render'`. This is a bounded source profile, not qualification of every I3S dataset or appearance profile.

## Declared glTF feature schemas[​](#declared-gltf-feature-schemas "Direct link to Declared glTF feature schemas")

For one inline glTF structural-metadata class and property table, derive the mapping from its declarations instead of repeating field types. Set `features` to the class/identifier selection without `schema` to derive the mapping separately for each decoded content:

```
const source = createMeshTilesetConversionSource(runtime, {

  features: {metadataClass: 'building', sourceFeatureIdProperty: 'object_id'}

});
```

For already decoded glTF, the same mapping is available directly:

```
import {createMeshSourceFeatureOptions} from '@loaders.gl/tile-converter/v5/adapters';



const features = createMeshSourceFeatureOptions(decodedGltf, {

  metadataClass: 'building',

  sourceFeatureIdProperty: 'object_id'

});

const source = createMeshTilesetConversionSource(runtime, {features});
```

The caller selects the class and identifier. Scalar widths (including exact int64/uint64), strings and optional/default/noData behavior follow the declared source schema. Omit `sourceFeatureIdProperty` to use uint32 table-row identifiers; choose `featureIdField` if `feature_id` is already a property. Missing optional columns become their declared default or null; missing required columns fail. The qualified mesh profile requires feature rows to own geometry; excessive declared counts fail before default columns allocate. Raw schema/property declarations are retained in Arrow metadata. This is an explicit mapping helper, not value-based inference or a promise that target formats preserve every schema annotation. Destination gates still apply, including I3S decimal-string authorization for 64-bit values. Arrays, enums, vectors, transformed numeric properties, external schemas and multiple property tables require separate mappings.

## Source mesh to I3S/SLPK[​](#source-mesh-to-i3sslpk "Direct link to Source mesh to I3S/SLPK")

`createMeshTilesetConversionSource` connects a source-backed `Tileset3D` runtime to `createI3SMeshConversionCodec` and `createSingleMeshI3SSink`. These APIs are exported from both v5 entrypoints. The initial profile converts static GLB/B3DM primitives from a native, resolved EPSG:4978 source to an I3S 1.7 3D Object layer. Enable decoded glTF loading when constructing the runtime, including `gltf.decompressMeshes: true` for Draco content. Triangle lists and indexed/non-indexed triangle strips are supported; strips become triangle lists with alternating winding before placement and feature mapping. Triangle fans are normalized by the glTF loader. Draco-compressed primitives are normalized to triangle lists before source extraction. Vertex attributes and source buffers remain unchanged. Degenerate strip connectors are retained and advance winding parity. Repeated-index connectors use the first corner's feature row; nondegenerate mixed-feature triangles still fail. Draco output may reject them, so select `draco: false` on the GLB or I3S codec when needed. Points, lines and primitive-restart indices remain unsupported. A root region bounding volume or a supported explicit CRS declaration must establish the ECEF source frame; sphere/box bounds alone do not imply a CRS. Inline tileset metadata may declare that frame using a `STRING` property with semantic `TILESET_CRS_GEOCENTRIC` and value `EPSG:4978`, plus an optional explicit `SCALAR` / `FLOAT64` `TILESET_CRS_COORDINATE_EPOCH` property. The adapter consumes these spatial values only when they match the loader's resolved reference. The selected class must contain only those explicitly populated properties; defaults, arrays, value transforms, entity extras/extensions, external schemas, duplicate semantics, unrelated properties and nonempty `groups` still fail with `MESH_SOURCE_METADATA_UNSUPPORTED`. Tile/content metadata still needs a separate mapping. This does not infer or transform a box/sphere-only source frame. Hierarchy preservation retains its separate dataset-metadata restrictions. See the [CLI declaration example](https://loaders.gl/next/docs/modules/tile-converter/cli-reference/tile-converter-v5.md#native-ecef-source-metadata).

```
import {

  convertTileset,

  createMeshTilesetConversionSource,

  createI3SMeshConversionCodec,

  createSingleMeshI3SSink,

  createTiles3DConversionSpatialContext,

  createTileConversionArchive

} from '@loaders.gl/tile-converter/v5/browser';



const source = createMeshTilesetConversionSource(tileset, {

  unloadContent: true,

  features: {

    metadataClass: 'building',

    sourceFeatureIdProperty: 'source_id',

    featureIdField: 'source_id',

    integer64Encoding: 'decimal-string',

    schema: {fields: [

      {name: 'source_id', type: 'uint64', nullable: false},

      {name: 'label', type: 'utf8', nullable: true}

    ]}

  }

});

const inspection = await source.inspect();

const spatialContext = createTiles3DConversionSpatialContext(inspection.spatialReference!);

const sink = createSingleMeshI3SSink({maxTotalBytes: 16 * 1024 * 1024});

const report = await convertTileset({

  source,

  codec: createI3SMeshConversionCodec({

    spatialContext,

    maxPositionError: 0.001,

    maxResourceBytes: 8 * 1024 * 1024

  }),

  sink,

  measureInputBytes: resource => resource.mesh.attributes.POSITION.value.byteLength,

  measureOutputBytes: resource => Object.values(resource.files).reduce(

    (total, buffer) => total + buffer.byteLength, 0

  )

});

const archive = await createTileConversionArchive(sink.getFiles(), {

  format: 'slpk',

  maxArchiveBytes: 32 * 1024 * 1024

});
```

Omit `features` for unannotated geometry. Feature-bearing inputs require an explicit Arrow schema. The source supports `_BATCHID` with decoded B3DM batch columns or one `EXT_mesh_features` attribute set referencing one decoded `EXT_structural_metadata` table. The declared class, counts, row indices, stable IDs, and geometry association are validated. Missing defaults can be supplied by the decoded class. Untransformed scalar/string noData values restore null (or the declared default), including exact 64-bit sentinels. Enum/array mappings, transformed noData values and 64-bit property transforms require separate qualification. Unmapped properties fail rather than disappearing.

The source applies node placement, the glTF up axis, RTC center, and tile placement once. Absolute positions remain Float64; normals use the inverse transpose of the placement. The codec then applies the shared source-to-ECEF spatial context once. It reports measured position rounding and explicitly authorized 64-bit decimal-string mappings in `report`. The sink exposes files only after successful finalization and clears partial files on abort. `createSingleMeshI3SSink` retains its one-mesh compatibility profile. Use `createI3SMeshSink` for up to 64 mesh placements sharing one feature schema and legacy geometry layout. The codec allocates disjoint generated object IDs across nodes.

The initial source rejects animation, skins, morphs, GPU instancing, mirrored or singular placements, unmapped material/feature extensions, and tileset/group/tile/content metadata that needs its own mapping. Decoded reader cleanup follows shared traversal; the application still owns the runtime, worker, decoder, and archive lifetime. Synchronous encoding cannot be interrupted by an AbortSignal mid-operation; applications can terminate a disposable worker instead. Resource/retained-output/archive caps do not constitute a total peak-memory budget.

Resources can also use the GLB codec and 3D Tiles/3TZ sink. The source retains `TEXCOORD_0` (packed Float32 or normalized Uint8/Uint16) and one embedded PNG/JPEG base-color image from a glTF buffer view or base64 data URI, including declared wrapping/filtering and `KHR_texture_transform` offset/rotation/scale on `TEXCOORD_0`. Load source content with `gltf.excludeExtensions: {KHR_texture_transform: false}` so the adapter receives the original UVs and authored transform. The GLB writer retains the transform as a required extension; conversion does not bake it into UVs. Encoded image bytes are forwarded without pixel decoding or transcoding. Inline images accept `data:image/png;base64,...` or `data:image/jpeg;base64,...`; an optional image `mimeType` must match the URI. Base64 is decoded directly into a typed array without fetching the image; the decoded encoded-image bytes count against the input gates. External image URLs require an injected `readExternalResource` reader on the mesh source. Other data-URI encodings/MIME types, other UV sets, texture-info extensions other than `KHR_texture_transform`, texture/image/sampler extensions and other texture maps are rejected. I3S preserves PNG/JPEG bytes and UVs, bakes the selected UV transform, and maps wrapping. I3S output stores vertex colors as sRGB UInt8 RGBA and rejects explicit texture filtering. GLB feature output supports one inline structural metadata table and one attribute-backed feature set. Scalar integer and float32/float64 columns and UTF-8 strings are supported; exact int64/uint64 values remain binary integers. Nullable scalar/string columns use an unused `noData` sentinel, failing if no collision-free sentinel exists. Nested/boolean/enum columns remain unsupported. Stable IDs must be unique; shared vertices are expanded to preserve triangle ownership through Draco. See [I3S mesh authoring](https://loaders.gl/next/docs/modules/tiles-3d/i3s/api-reference/i3s-mesh-writer.md) for the precise target property/null profile.

For static glTF meshes declaring `KHR_mesh_quantization`, integer POSITION components are read in Float64 through the glTF CPU accessor before the source node transform is applied. Normalized byte and short positions use the glTF component ranges. Unnormalized integers retain their numeric values. Signed normalized byte and short normals are decoded to unit vectors. Quantized UVs that require float storage are decoded while retaining the authored texture transform for the target codec. The same rules apply after meshopt decoding.

### Browser example[​](#browser-example "Direct link to Browser example")

The [tile archive example](https://loaders.gl/next/examples/i3s-slpk) can inspect an explicit 3D Tiles URL, convert selected static mesh contents to SLPK or 3TZ, and preview or download the partial archive. Draco-compressed GLB/B3DM input is decoded with bundled application assets before extraction. `createTileConversionResourceFetcher` shares one aggregate transport budget across selected contents and external buffers/images, forwards cancellation, and cancels response streams on failure. Applications may inject an archive-backed fetcher; the example uses HTTP(S). The conversion error budget applies to the decoded source, rather than qualifying earlier source quantization. The decoded byte gates run after extraction and do not cap decoder allocations. It demonstrates the separate core and adapters entrypoints, required byte/precision budgets, cancellation and explicit profile rejection. See the [example README](https://github.com/visgl/loaders.gl/tree/master/examples/website/i3s-slpk) for limits and supported inputs. The controls accept an explicit JSON `MeshSourceFeatureOptions` or `I3SMeshSourceFeatureOptions` mapping for SLPK or 3TZ output; no schema is inferred. The decoded byte gate charges geometry, encoded base-color image bytes, Arrow columns and triangle associations after extraction. Exact 64-bit decimal-string mappings are reported as diagnostics. Untextured material factors are preserved in both formats; `COLOR_0` is preserved for both 3TZ and SLPK. PNG/JPEG base-color textures and `TEXCOORD_0` are preserved for both formats; I3S bakes UV transforms while GLB retains the extension.

### Partial mesh collections[​](#partial-mesh-collections "Direct link to Partial mesh collections")

`createMeshTilesetSink` (`/v5/adapters`) accepts independent mesh codec outputs with the same ECEF frame and precision requirements as the single-mesh sink. Required options are `maxTotalBytes`, `maxMeshes`, and `geometricError`. It emits deterministic relative GLB resources and a contentless ADD root enclosing every placed leaf. Its geometric error covers the enclosing diagonal; leaf errors retain the supplied source/rounding budget. Unique source placement IDs are required. Final JSON counts toward the retained-output budget; failed conversion aborts all output. Applications own source selection and conservative geometric error. This flat collection does not reproduce a source LOD hierarchy.

The [tile archive example](https://loaders.gl/examples/i3s-slpk) supports up to 64 explicitly selected leaf contents and at most 64 total primitive placements for either archive format, with aggregate input/decoded byte gates. `createI3SMeshSink` requires `maxTotalBytes`, `maxMeshes` (1–64), and `maxResourceBytes`. It rebuilds legacy and paged indices, per-node material/texture references, and enclosing ECEF bounds. The 64th leaf uses a second node page. All nodes must share feature fields and the legacy geometry layout; schema mismatches abort the collection. Directly authored resources must allocate disjoint `objectIdOffset` ranges. Final metadata counts against byte budgets; unfinished/failed sinks expose no files. Source hierarchy/refinement preservation remains separate work.

### Browser worker execution[​](#browser-worker-execution "Direct link to Browser worker execution")

The archive viewer example runs selected-content loading, decoding, conversion and packaging in one disposable module worker per operation. It transfers acknowledged archive chunks one at a time and publishes a completed File/report only after successful finalization. Direct file saving awaits each write before acknowledging the next chunk and commits only after successful completion. Cancel or unmount terminates the worker; failed and canceled operations expose no downloadable archive. Inspection remains on the main thread. This example boundary does not add a public worker API or move the conversion implementation between modules.

Existing transport, decoded-input and retained-output byte gates still apply. Moving work off the main thread does not cap peak decoder/Arrow/packager allocations. Streaming packaging avoids a complete archive buffer in the worker; finalized resources and index metadata remain retained.

### Point-cloud precision and partial 3TZ packages[​](#point-cloud-precision-and-partial-3tz-packages "Direct link to Point-cloud precision and partial 3TZ packages")

`encodePointCloudTileWithMetadata` accepts the same Mesh or Mesh Arrow input as `encodePointCloudTile` and returns `pnts`, the actual `pointCount`, `rtcCenter`, `localBoundingBox`, and `maximumPositionError`. Bounds describe the encoded float32 positions before adding the RTC center. The error is the maximum Euclidean difference between source positions (after decoding quantization) and reconstructed positions. Set `maxPositionError` to a finite nonnegative limit in source units to reject excessive rounding before serialization. Select a nearby `rtcCenter` to preserve precision at large coordinate magnitudes. Source arrays are unchanged; invalid positions, unsupported packed layouts and invalid quantization fail explicitly. The existing byte-only encoder retains its return type and also accepts the optional precision gate.

`encodePointCloudSourceTile`, `encodePointCloudSource` and `convertPointCloudSource` retain this metadata and validate the decoded source's declared point count against the actual encoded rows. No coordinate transformation is implied by encoding a source tile.

`createPointCloudTilesetSink` packages independent PNTS resources as a flat 3D Tiles 1.0 collection. It requires `maxTiles`, `maxTotalBytes`, and an explicit `geometricError` in meters that includes source sampling error and the measured position rounding. Files use `points/0.pnts`, `points/1.pnts`, etc.; source IDs identify placements and never become paths. A contentless ADD root encloses every leaf. Leaf bounds come from the encoded positions plus their RTC center, without glTF axis rotation or a second application of the origin.

The initial profile requires declared EPSG:4978 xyz coordinates in meters with ellipsoidal heights, `cartesian` source coordinates, zero source origin and no additional transform (an explicit identity matrix is accepted). Already transformed EPSG:4978 outputs are also accepted. Pass an explicit `spatialContext` to `convertPointCloudSource` or `encodePointCloudSource` to prepare geographic, projected, or offset content before encoding. Use `createI3SConversionSpatialContext` to declare the decoded source CRS, vertical units, height reference, elevation placement, and target EPSG:4978/ellipsoidal output. `getTileEncodingOptions` receives the prepared target-frame tile, so its RTC center and precision budget use target units. `measureInputBytes` still receives the original decoded tile. The synchronous `encodePointCloudSourceTile` retains its source-coordinate behavior; `transformPointCloudSourceTile` exposes asynchronous spatial preparation separately.

Spatial preparation supports absolute longitude/latitude, longitude/latitude offsets, and Cartesian positions with a finite invertible affine model matrix. Quantized positions are decoded to doubles before placement and reprojection. Source arrays and traversal headers remain unchanged; output content has absolute target positions and measured point bounds. A context that would reapply a source operation to already transformed content, conflicting source metadata, authority y/x order, renderer `default`/`meter-offsets` coordinates, and nonidentity geographic placement fail explicitly. Already transformed ECEF sources may use a native EPSG:4978 context to flatten their renderer-relative placement without a second CRS operation. Point normals require an explicit I3S `normalReferenceFrame`; their placement must be a translation. Register application-owned CRS/grid/geoid resources through `@loaders.gl/tiles`; no spatial resources are fetched implicitly. Epoch-tagged reprojection is rejected with `SPATIAL_EPOCH_UNSUPPORTED`; native epoch metadata is retained. Cancellation is checked after elevation sampling. This sink authors a partial collection; it does not preserve source LOD or automatically remove overlapping parent/descendant point samples. Applications must select independent samples and provide a conservative sampling error. PNTS is a 3D Tiles 1.0 format deprecated in 1.1; modern glTF point output remains follow-up work.

```
import {

  convertPointCloudSource,

  createPointCloudTilesetSink,

  createI3SConversionSpatialContext,

  createTileConversionArchive

} from '@loaders.gl/tile-converter/v5/browser';



// Select independent point samples. Declare metadata for their decoded coordinate frame.

const spatialContext = createI3SConversionSpatialContext(sourceSpatialReference, {

  targetCrs: 'EPSG:4978',

  targetHeightReference: 'ellipsoidal',

  geoidModel: registeredGeoidName // Required only when converting orthometric heights.

});

const sink = createPointCloudTilesetSink({

  maxTiles: 64,

  maxTotalBytes: 32 * 1024 * 1024,

  geometricError: 1

});

await convertPointCloudSource(selectedSource, {

  sink,

  spatialContext,

  measureInputBytes: measureDecodedPointBytes,

  maxInputResourceBytes: 8 * 1024 * 1024,

  maxOutputResourceBytes: 8 * 1024 * 1024,

  getTileEncodingOptions: tile => ({

    rtcCenter: selectEcefRtcCenter(tile),

    maxPositionError: 0.001

  }),

  signal

});

const archive = await createTileConversionArchive(sink.getFiles(), {

  format: '3tz',

  maxArchiveBytes: 40 * 1024 * 1024,

  signal

});
```

Files become visible only after successful finalization and are cleared on abort. The retained byte budget includes the final UTF-8 tileset JSON; `maxTiles` bounds hierarchy metadata. These limits do not bound peak decoding/encoding memory. Use `encodeTileConversionArchiveInBatches` for the existing streaming archive adapter. Reverse I3S PointCloud/SLPK writing and general LAS/COPC/I3S source qualification remain separate work under tranche 7.

### I3S layer-type policy[​](#i3s-layer-type-policy "Direct link to I3S layer-type policy")

I3S sources retain `sourceLayerType` on each mesh resource. The current writer authors **1.7 3DObject** layers. IntegratedMesh input therefore requires an explicit codec option:

```
createI3SMeshConversionCodec({

  spatialContext,

  maxPositionError: 0.01,

  maxResourceBytes: 32 * 1024 * 1024,

  integratedMeshPolicy: 'as-3d-object'

});
```

Without this option the codec throws `I3S_LAYER_TYPE_CHANGE_REQUIRED` before encoding. Authorized changes retain source layer provenance on the output resource and add an `I3S_LAYER_TYPE_CHANGED` warning to the conversion report. Geometry extraction alone does not preserve IntegratedMesh surface-layer semantics or source LOD. The browser example rejects this layer change until the application supplies an explicit policy. I3S 1.8/1.10 writer and independent ArcGIS/Cesium qualification remain open.

### Native CRS and opt-in reprojection[​](#native-crs-and-opt-in-reprojection "Direct link to Native CRS and opt-in reprojection")

Retain native coordinates and CRS metadata when the selected writer and consumer support that CRS. `spatialContext` is optional on point-source conversion; omitting it preserves source coordinates and placement. Mesh codecs accept native contexts as well as explicitly requested transformations. A CRS-aware renderer can consume native data without first projecting every vertex. Rendering policy is separate from archive authoring policy.

When no format height operation or target transform is requested, native contexts retain coordinates, height reference and epoch metadata. Declared non-meter height units and elevation placement still use the shared spatial transformer. Packed positions and matching normals must be finite xyz arrays. I3S origins require three finite values and local offsets must fit float32. Direct and geometry I3S normal APIs use the same declared vector basis. Geographic antimeridian-to-ECEF conformance is covered; reprojection of epoch-tagged coordinates still requires a separately qualified epoch-aware operation.

The current 3D Tiles/3TZ collection sinks require ECEF/ellipsoidal content, and the current I3S writer profile consumes ECEF before writing geographic I3S geometry. Those specific profiles may require an explicit source-to-target operation; they reject incompatible content instead of silently reprojecting it. Broader CRS-preserving writers can be added without changing the conversion core's default behavior.

### Double-precision I3S geometry conversion[​](#double-precision-i3s-geometry-conversion "Direct link to Double-precision I3S geometry conversion")

`createMeshConversionCodec` and `createI3SMeshConversionCodec` also accept an `I3SConversionSpatialContext`. Supply packed **absolute source positions**, reconstructed from any format offsets before calling the codec. The context's `transformGeometryAsync` applies source height units, elevation placement, and horizontal/vertical transformation once, returning absolute Float64 positions and matching normals. It batches asynchronous elevation sampling for positions and normals and leaves float32 rebasing to the destination writer, whose precision gate measures the resulting rounding. `normalReferenceFrame` defaults to `earth-centered`; pass `vertex-reference-frame` for I3S local ENU vectors. I3S normals are mapped into the writer coordinate basis even when positions retain a native projected CRS; retaining the position CRS does not imply retaining the I3S vector representation. Native local or CRS-less geometry retains its vector basis and normalizes normals without constructing a geographic transformer or requiring projection resources.

This supports explicitly selected projected I3S geometry through both mesh writers. `createMeshTilesetConversionSource` continues to extract native ECEF GLB/B3DM content; original I3S source extraction and its selected material/attribute profile are described above. Broader source appearance/metadata and product wiring remain separate increments. CRS accuracy depends on supplied definitions and datum grids; the registered UTM test exercises the static projection path and does not qualify time-dependent datum transformations.

These conversion operations are opt-in authoring work and can run in a conversion worker in browser applications. They do not add per-vertex reprojection to ordinary Tile3D loading. Native rendering should retain tile-local positions and use a separately qualified tile placement/coordinate-origin contract; an application layer's `modelMatrix` must not be repurposed for converter spatial policy. Nonlinear CRS and elevation operations still require an explicit conversion stage; a renderer-only local affine approximation is not an archive accuracy guarantee. Point identity/translation placement avoids per-point matrix allocations.

Earth-centered I3S normals targeting EPSG:4978 are normalized directly, without projecting the corresponding position for every normal. Other vector frames still use their declared basis transformation. This optimization also applies to the existing I3S spatial adapter.

## Nested explicit 3D Tiles input[​](#nested-explicit-3d-tiles-input "Direct link to Nested explicit 3D Tiles input")

`createBrowserTilesetConversionSource` can follow explicit external 3D Tiles 1.0/1.1 documents when an application supplies `maxTilesetDocuments` greater than 1:

```
const source = createBrowserTilesetConversionSource({

  input: 'https://example.com/tileset.json',

  maxInputBytes: 16 * 1024 * 1024,

  maxInputResources: 1000,

  maxTilesetDocuments: 16

});
```

The default is one document, so existing root-only callers continue to reject external JSON. Inspection reads the root document only; `inspection.resources` describes its content declarations. Reading expands nested documents lazily in depth-first order, yielding binary content to the injected codec. JSON is identified from its response type or payload rather than a filename; JSON glTF and implicit tiling remain unsupported.

Limits apply across the entire read: `maxInputBytes` charges all root/nested response bytes and binary payloads; `maxInputResources` counts content declarations, including external JSON references; `maxTilesetDocuments` counts the root and each external placement. Referencing a shared document twice consumes two document reads and retains two placements. The source does not cache or merge them. These limits do not qualify total peak decoder/JSON memory or a maximum count of contentless tile nodes.

Nested output descriptors include `tilesetUrl`, the declaring document's effective URL. `tilePath` indexes tiles within that document; `resourceId` includes the referring placement chain. `transform` composes entry-root placement, referring tile and external root transforms. This follows the [external tileset transform contract](https://docs.ogc.org/cs/22-025r4/22-025r4.html). Dependency URLs resolve relative to each document, including redirects; document query parameters propagate only to resources on the same origin. Active ancestor URLs (ignoring fragments) are rejected as cycles; aliases/redirects are checked against their effective URLs. References with child tiles, conflicting content declarations and non-finite composed transforms fail explicitly. Cancellation/errors cancel active response readers; closing iteration prevents further requests.

Applications supply CORS/authentication and object-identity policies through their fetcher. This is a raw source API; codecs still own content decoding, required metadata mappings and output authoring. It does not preserve source LOD/refinement in a destination, flatten scene metadata or decode instancing/composites.

## Browser I3S conversion example[​](#browser-i3s-conversion-example "Direct link to Browser I3S conversion example")

Use the [inline 3D tile conversion app](https://loaders.gl/next/examples/tiles/3d-tiles-conversion) to inspect, select, convert and download meshes. It shares its compact controls and navigation with the [PMTiles conversion app](https://loaders.gl/next/examples/tiles/pmtiles-authoring). The [archive viewer](https://loaders.gl/next/examples/i3s-slpk) retains the same conversion controls alongside rendering.

The [archive example](https://github.com/visgl/loaders.gl/tree/master/examples/website/i3s-slpk) accepts I3S `3DObject`/`IntegratedMesh` layer URLs and local/remote SLPK files up to 16 MiB for conversion into either partial SLPK or 3TZ. Metadata inspection visits at most 1,000 nodes, without loading geometry/texture/attribute payloads. Select up to 64 leaf mesh nodes explicitly. Conversion reuses the source-coordinate adapter, exact attribute mapping and encoded base-color profile described above, in a disposable worker with streaming download/direct-save output.

For I3S input, the feature JSON also requires `objectIdProperty` and `maxAttributeBytes`. For 3TZ output, declare a conservative geometric error in meters; I3S screen-size LOD metrics cannot be inferred as a metric bound. The output is a flat selected collection, with no source hierarchy/refinement preservation. CRS/height operations must be available explicitly; missing resources are rejected. The example's transport, decoded-resource and output limits remain separate gates and do not claim bounded peak decoder/decompressor memory.

The same controls accept local/remote 3TZ archives containing an explicit root `tileset.json` and supported static GLB/B3DM content. Archive inputs are capped at 16 MiB and use indexed reads, with dependency URLs confined to the archive. Remote inputs require HTTP 206 byte-range responses and CORS-exposed `Content-Range` plus an ETag or Last-Modified validator. The inspected identity is retained across worker reopening; replaced archives fail instead of using stale content declarations. Readers close on success, failure and cancellation. The example also inspects declared **.json external tilesets** up to 32 document placements, including nested documents inside local/remote 3TZ. It loads metadata only during inspection, then converts selected binary contents using their declaring document's metadata, glTF axes, relative URLs and combined placement. Content references without a .json suffix are not probed for external metadata. Implicit tiling remains unsupported. Source topology/refinement is not exported; source geometric error is conservatively scaled by ancestor placement. Selected documents must match the root coordinate epoch; explicit mismatches fail with `MESH_SOURCE_EPOCH_MISMATCH`. A document without a declared CRS inherits the qualified root reference. Epoch-aware transformations remain unsupported.

## Node inspection and raw content reads[​](#node-inspection-and-raw-content-reads "Direct link to Node inspection and raw content reads")

The dedicated `@loaders.gl/tile-converter/v5/node` entrypoint provides `createNodeTilesetConversionSource` for explicit 3D Tiles JSON paths/file URLs, HTTP(S) JSON URLs and local/remote 3TZ archives. It supplies Node I/O to the existing portable traversal:

```
import {inspectTileset} from '@loaders.gl/tile-converter/v5/core';

import {createNodeTilesetConversionSource} from '@loaders.gl/tile-converter/v5/node';



const source = await createNodeTilesetConversionSource({

  input: './dataset.3tz',

  format: '3tz',

  signal: abortController.signal

});

try {

  const inspection = await inspectTileset(source, abortController.signal);

  // source.read(inspection, signal) yields raw Uint8Array contents for your codec.

} finally {

  await source.close();

}
```

`input` is required; `format` defaults to `3d-tiles`. Optional `maxInputBytes` and `maxInputResources` lower the initial 16 MiB / 1,000 content-placement ceilings. `fetcher` injects HTTP(S) transport and is never used as a fallback for local inputs. Response bytes share a lifetime-wide budget. Local physical reads have a separate aggregate budget checked before allocating typed arrays; archive files themselves must also fit that byte ceiling. These budgets do not qualify decoder/decompressor peak memory.

Local dependencies must resolve within the root JSON's real directory, including symlinks. Archive dependencies must stay in the selected archive. The archive index is loaded once; `close()` cancels future I/O and releases its file handle, and is safe to repeat. Use one source sequentially, keep input files unchanged during its lifetime and always close in `finally`, including after cancellation or errors. No directory snapshot/version pin is claimed.

Inspection reads metadata without loading content, validates the existing explicit 1.0/1.1 document profile and preserves ordered placements/transforms. Raw reads do not decode meshes, infer CRS or qualify content formats. Set `maxTilesetDocuments` (up to 32) to enable raw external-document traversal; add `inspectNestedTilesets: true` to inspect declared .json references without fetching binary contents. Implicit tiling remains unsupported. I3S/SLPK use the separate Node source below. Browser and core entrypoints remain free of Node imports.

The [v5 CLI](https://loaders.gl/next/docs/modules/tile-converter/cli-reference/tile-converter-v5.md) exposes this metadata inspection as `tile-converter inspect` and adds bounded selected-mesh `convert` and target-profile `validate` commands. The `tile-converter-v5` name remains an alias for the default command.

The Node entrypoint also exports `convertNodeTileset`:

```
import {convertNodeTileset} from '@loaders.gl/tile-converter/v5/node';



const report = await convertNodeTileset({

  input: './dataset/tileset.json',

  resourceIds: ['tile-root-content-0'],

  outputFormat: '3tz',

  output: './selected.3tz',

  signal: abortController.signal

});
```

Omit `output` for target-profile validation without publishing a destination. `outputFormat` accepts `3d-tiles` (directory), `3tz` and `slpk`. The default `maxOutputBytes` is 32 MiB. Node archive profiles stage encoded resources on disk and accept larger budgets. Directory output retains its 32 MiB ceiling. Service callers supply the existing explicit `features` (3D Tiles) or `i3sFeatures` mapping; the CLI accepts the same scalar/string mapping through a bounded local `--feature-schema` JSON file. Conversion owns and closes the raw Node source before publishing output. It reuses the portable `createSelectedMeshConversionSource`, `SELECTED_MESH_LIMITS`, mesh codecs and sinks. That source accepts an inspected document, explicit `resourceIds`, `signal`, application `dracoLibraryOptions`, optional `fetcher`, confined raw `source`, `features` and a lower `maxInputBytes`. Its owner retains the platform source lifetime. `measureMeshBytes` accounts for decoded geometry, encoded images, feature columns and triangle associations.

### Node I3S and SLPK selection[​](#node-i3s-and-slpk-selection "Direct link to Node I3S and SLPK selection")

`createNodeI3SConversionSource` accepts `format: 'i3s'` for an HTTP(S) layer URL, or `format: 'slpk'` for a local path/file URL or remote archive. It exposes `inspect(signal?)`, `select(inspection, resourceIds, dracoLibraryOptions, features?)` and idempotent `close()`. Use one source sequentially and close it in `finally`. Its transport budget covers metadata, content, textures and attributes; archive size/indexed reads and decoded meshes have separate bounds. Node source options may lower the existing 16 MiB and 1,000-node ceilings.

`convertNodeTileset` owns that lifetime and accepts these same input formats:

```
const report = await convertNodeTileset({

  input: './dataset.slpk',

  format: 'slpk',

  resourceIds: ['1'],

  geometricError: 2, // Explicit meters; required for I3S to 3D Tiles targets.

  outputFormat: '3tz',

  output: './selected.3tz'

});
```

I3S native decoding uses the existing shared CRS/elevation context with EPSG:4978 as target. It never applies renderer projection. No new CRS definitions or epoch operations are supplied. `integratedMeshPolicy: 'as-3d-object'` explicitly authorizes IntegratedMesh to SLPK and reports that layer-type change. Output remains I3S 1.7 3DObject or a partial flat 3D Tiles 1.1 collection. The CLI provides these policies and [feature-schema mapping controls](https://loaders.gl/next/docs/modules/tile-converter/cli-reference/tile-converter-v5.md#feature-schema-controls).

The portable `inspectI3SMeshConversionSource` and `createSelectedI3SMeshConversionSource` accept an injected lifetime-budgeted `fetcher`, `rootUrl`, `signal`, `dracoLibraryOptions` and optional lower byte/node limits. Their owner manages transport lifetime. The browser example uses these same adapters and retains its cloneable inspection/worker contract.

`openTileConversionArchive` accepts an explicit SLPK/3TZ Blob or HTTP(S) descriptor, byte budget, signal and optional fetcher. `createTileConversionArchiveTransport` takes ownership of an already opened `ReadableFile` for Node or injected storage. Both return a confined virtual `rootUrl`, entry `fetcher` and idempotent `close`; the opener also returns a cloneable descriptor with the remote identity for worker reopening. Completed reads and cached lookups reject after close. Remote inputs require exact HTTP 206 ranges and stable validator/length identity, without full-download fallback. Weak or malformed ETags are rejected, even when a Last-Modified header is also present; the Last-Modified fallback requires an absent ETag and a valid Date at least 60 seconds later. Browser servers must expose Date for this fallback. See [HTTP validator semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-8.8.2.2). Budgets do not establish total peak-memory bounds or independent viewer interoperability. Local archive files and remote resources must remain unchanged while used. Node I3S redirects are explicitly rejected; use final URLs.

`selectBrowserTilesetContent` clones a selected document path and returns `tileset`, `contentUrl`, `geometricError` and `isLeaf`. Expanded inspections contain `documents`; resource `documentIndex` selects a placement snapshot. Error calculation stops at the selected tile and includes a conservative linear-transform scale bound. No output LOD tree is claimed.

## Decoded point-cloud authoring[​](#decoded-point-cloud-authoring "Direct link to Decoded point-cloud authoring")

`convertPointCloudToTileset` connects the dynamic point tiler to the v5 PNTS sink. It accepts one loader-produced point `Mesh` or `MeshArrowTable` and emits every input row once across a flat, additive 3D Tiles 1.0 collection. Supply explicit native ECEF (EPSG:4978 XYZ meters with ellipsoidal heights); the helper does not infer or transform a CRS. Per-tile RTC centers retain small offsets at ECEF magnitudes, and `geometricError` must cover measured position reconstruction error.

```
import {createTilesetSpatialReference} from '@loaders.gl/tiles-3d/spatial';

import {convertPointCloudToTileset} from '@loaders.gl/tile-converter/v5/browser';



const result = await convertPointCloudToTileset(decodedPoints, {

  spatialReference: createTilesetSpatialReference({

    sourceCrs: 'EPSG:4978',

    heightReference: 'ellipsoidal',

    coordinateFrame: 'geocentric',

    axisOrder: 'xyz'

  }),

  geometricError: 0.001,

  maxTiles: 1000,

  maxTotalBytes: 64 * 1024 * 1024,

  tiling: {

    maxInputBytes: 64 * 1024 * 1024,

    maxIndexBytes: 16 * 1024 * 1024,

    maxTileBytes: 4 * 1024 * 1024,

    maxNodes: 1000

  },

  archive: {maxArchiveBytes: 80 * 1024 * 1024},

  signal: abortController.signal

});

// result.files contains named PNTS Blobs and tileset.json.

// result.archive is an indexed 3TZ Blob; saving and object URLs belong to the application.
```

Omit `archive` for files only. Indexing, traversal and packaging use the same cancellation signal; the helper closes its private source on success and failure and returns no partial package. The report counts PNTS outputs and gathered Arrow input column buffers. Tileset JSON is included in `maxTotalBytes`; ZIP headers and index are included in `maxArchiveBytes`. These are separate bounds, not a total heap cap. Arrow normalization, source buffers, row indexes, gathered tiles and ZIP serialization can occupy additional memory. Input must remain immutable until the promise settles.

The first authoring profile is in memory and preserves all rows, including terminal-node overflow. It flattens the octree into independent tile placements; it does not preserve octree LOD, provide sampling-error guarantees, ingest batches, or author I3S point layers. PNTS supports `POSITION`, `NORMAL`, `BATCH_ID` and one color attribute. Other attributes fail instead of being silently dropped; explicitly map or remove them before authoring. LAS, COPC, Potree and other loaders may produce compatible decoded points, but their native CRS and additional attributes still require preparation.

### Potree octree authoring[​](#potree-octree-authoring "Direct link to Potree octree authoring")

`convertPointCloudToPotree` connects the same portable tiler to the existing Potree writer. It preserves the connected additive octree addresses and emits each input row exactly once. Supply decoded Mesh/Arrow points already placed in a declared native CRS; origins, model transforms and reprojection must be applied before this call.

```
import {convertPointCloudToPotree} from '@loaders.gl/tile-converter/v5/adapters';



const result = await convertPointCloudToPotree(decodedPoints, {

  projection: 'EPSG:4978',

  maxGatheredBytes: 32 * 1024 * 1024,

  maxOutputBytes: 64 * 1024 * 1024,

  tiling: {nodePointLimit: 10000, maximumDepth: 12, maxNodes: 1000},

  potree: {version: '2.0', scale: [0.001, 0.001, 0.001], maxPositionError: 0.001},

  archive: {maxArchiveBytes: 80 * 1024 * 1024},

  signal: abortController.signal

});

// result.dataset.files contains named bytes, including metadata and hierarchy.

// result.archive is an optional loaders.gl STORE ZIP32 bundle.
```

The projection is written verbatim; it does not validate or transform the coordinates. Version and attribute support follow the [Potree writer](https://loaders.gl/next/docs/modules/tiles-3d/potree/api-reference/potree-writer.md): 1.0–1.8 binary output or 2.0 DEFAULT output. Unsupported attributes and positional rounding outside the chosen version's precision gate fail; no attributes are silently removed. Modern output retains numeric attributes, including exact 64-bit IDs.

Input/index/per-node limits belong to the tiler. `maxGatheredBytes` bounds all retained node attribute buffers; `maxOutputBytes` includes metadata, hierarchy and payloads. The optional ZIP has its own limit and reuses the completed bytes without re-encoding points. The private tiler closes before encoding; failure or cancellation returns no partial dataset. Input must remain immutable until completion.

This is bounded in-memory authoring. Source buffers, gathered nodes, writer temporaries, encoded files and ZIP output are separate allocations, not a peak-heap guarantee. Terminal nodes retain unsampled rows even when they exceed `nodePointLimit`. This initial integration does not qualify scalable sampling/LOD, independent viewers, BROTLI writing, streaming ingestion, or a complete tiled-source assembly workflow.

### Point-cloud files and harvested mesh vertices[​](#point-cloud-files-and-harvested-mesh-vertices "Direct link to Point-cloud files and harvested mesh vertices")

COPC is already a self-contained, range-readable `.copc.laz` file. Potree datasets contain multiple files. `encodePotreeArchive` packages the complete output of `PotreeWriter.encodeDataset` into a deterministic STORE ZIP32 with metadata at the root. This **loaders.gl Potree ZIP convention is not a native Potree archive standard**. The original relative paths are preserved; extracted files remain an ordinary Potree dataset. The writer supports its existing 1.0–1.8 and 2.0 DEFAULT profiles.

```
import {

  encodePotreeArchive,

  openPointCloudFile,

  extractMeshVertices

} from '@loaders.gl/tile-converter/v5/browser';

import {COPCWriter} from '@loaders.gl/tiles-3d/copc/bundled';



// Opt in to one point per stored vertex of already placed triangle geometry.

const points = extractMeshVertices(meshResource.mesh, {

  attributes: [], // Select additional destination-compatible attributes explicitly.

  maxPoints: 100000

});

const potreeZip = await encodePotreeArchive(points, {

  maxArchiveBytes: 32 * 1024 * 1024,

  potree: {

    version: '2.0',

    projection: 'EPSG:4978',

    scale: [0.001, 0.001, 0.001],

    maxPositionError: 0.001,

    maxOutputBytes: 16 * 1024 * 1024

  }

});



// The existing COPC writer produces a native single-file destination.

// Supply a bounded decoded batch, compatible attributes, and an explicit CRS.

const copcFile = new Blob([COPCWriter.encodeSync(points, {

  copc: {scale: [0.001, 0.001, 0.001], offset: [0, 0, 0], colorDepth: 8, wkt: ecefWkt}

})], {type: 'application/octet-stream'});



const opened = await openPointCloudFile(potreeZip, {

  format: 'potree-zip', // Use 'copc' for copcFile or a dropped COPC File.

  maxFileBytes: 32 * 1024 * 1024,

  maxEntries: 1000,

  maxResourceBytes: 4 * 1024 * 1024

});

try {

  const root = await opened.source.getRootTile();

  const content = await opened.source.loadTileContent(root);

  // Traverse children on demand with the existing source APIs.

} finally {

  await opened.close();

}
```

Modern Potree ZIP node reads slice archived ranges without reading all of `octree.bin`. Readers use the shared ZIP32/ZIP64 validator and accept unencrypted STORE entries, including data descriptors and comments, with canonical relative ASCII resource paths. DEFLATE bundles are rejected. Complete reads validate ZIP CRCs; partial ranges cannot. Root `metadata.json` or `cloud.js` is selected only when unambiguous; supply `metadataPath` for a nested dataset. Partial range reads do not validate whole-entry ZIP CRCs. The isolated archive transport never falls back to a network request.

Mesh harvesting preserves repeated/coincident stored vertices, ignores indices, and does not sample triangle surfaces. Selected attributes share the caller's immutable buffers. Unselected attributes, materials and feature associations are intentionally omitted. Use a mesh source adapter first to apply glTF node, up-axis, RTC and tile placement once; harvesting performs no coordinate math. Callers choose source tiles and LOD: collecting every mesh LOD can repeat the same geometry, and harvesting does not deduplicate across resources.

Sources retain their current coordinate policies: Potree 2.0 returns native positions, legacy Potree keeps its projection behavior, and COPC can return positions relative to an origin. Apply the declared origin and explicit CRS operation before writing absolute points into another format. Attribute mapping, LOD sampling and independent viewer qualification remain separate work.

Potree output, final ZIP size, entry count, input file size and individual range limits are separate bounds. They do not bound total heap, COPC decompression or COPC writer temporaries. Potree authoring and COPC writing operate on decoded in-memory inputs; these APIs do not assemble a large source into one output out of core. Applications own downloading Blobs and revoking object URLs.

### Complete explicit hierarchy profile[​](#complete-explicit-hierarchy-profile "Direct link to Complete explicit hierarchy profile")

The default mesh collection remains flat. Opt in with `preserveHierarchy: true` on `createSelectedMeshConversionSource` and pair it with `createMeshHierarchyTilesetSink` from `@loaders.gl/tile-converter/v5/adapters` (also exposed by `v5/browser`). `convertNodeTileset({preserveHierarchy: true, ...})` wires these together for 3D Tiles or 3TZ input and output. Select **every** inspected content placement explicitly. Browser/service callers must inspect with `inspectNestedTilesets: true`; root-only inspection is rejected before decoding. Set `maxTilesetDocuments` above one to inspect declared `.json` external references; the Node wrapper already expands inspection with a default 32-document budget. Each nested `documents` placement records `parentResourceId`, the introducing content placement. Reinspect older nested snapshots that lack this link before requesting hierarchy preservation.

This bounded profile retains original child order, contentless ancestors, parent content, and effective ADD/REPLACE refinement, including inherited child policy. The root must explicitly declare refinement. Each tile retains its own metric geometric error plus the configured position reconstruction allowance. For 3D Tiles 1.1 inputs, error is conservatively scaled by the composed source transform; 1.0 inputs already define error in meters independently of the transform. The dataset error is at least the scaled root error plus that allowance. Extraction bakes original tile/node/RTC/axis placement once; relative output transforms place rebased GLBs in ECEF without applying source transforms a second time. Original matrices and bounding-volume representations are replaced by equivalent placements and boxes enclosing all converted geometry in each subtree. Explicit native CRS metadata, including its epoch, is retained when supplied.

Limits: 32 explicit document placements (including repeats), 256 tiles across the entire tree, 64 selected binary contents and **64 total mesh primitive placements**, existing 16 MiB input and a default 32 MiB output budget. Static multi-primitive meshes and repeated scene-node placements are supported. Each primitive becomes a self-contained GLB with its own supported material and feature mapping, in the original tile’s ordered `contents` list. Ordering follows source content slots, then scene traversal and primitive order. Primitives do not become child tiles, so ADD/REPLACE and LOD stay on the original tile. Extraction streams a `contentPrimitive: {index, last}` descriptor through the codec. The hierarchy sink requires contiguous indices and a final marker for every original content before publishing. Direct codec outputs without a descriptor retain the singleton-content contract. Feature-bearing primitives may share one decoded property table. Extraction retains only rows referenced by that primitive’s triangles, in source row order, and remaps triangle associations to dense output indices. Stable identifiers remain the selected source property (including exact int64/uint64) or the original source row index. Unused vertices do not add output rows. Absent defaults and noData replacements are evaluated only for referenced rows; supplied columns must still match the full declared source count. This avoids duplicating the full Arrow table for every primitive. The per-primitive distinct feature count is validated independently of the table row count, following [EXT\_mesh\_features](https://github.com/CesiumGS/glTF/tree/3d-tiles-next/extensions/2.0/Vendor/EXT_mesh_features). Multiple tables/classes remain unsupported. Ordered 1.1 mesh `contents` arrays retain their tile and declaration order, with a shared origin selected from the first primitive of the first content. The sink rejects different encoded origins within a tile. Bounds enclose every content and child; the existing precision gate rejects distant contents that cannot share a float32 frame within the configured allowance. A one-entry array becomes `content`. External JSON references still require a single `content` with no siblings or source children. 1.0 `contents` arrays, contentless leaves, implicit tiling, tile extensions/metadata, viewer-request volumes and dataset feature metadata require separate profiles and fail explicitly. I3S/SLPK hierarchy is not qualified: screen-size LOD cannot be inferred as meters. Partial selection continues to use the default flat profile. Browser example controls remain on that profile; services may use the shared hierarchy adapters directly. These limits account for retained/output bytes and node counts, not total peak memory. External trees are inlined into one output manifest: each reference becomes a contentless wrapper containing the external document root. Repeated URLs retain distinct placements and IDs. Every document root must explicitly declare its own refinement; it does not inherit the referencing tile's policy. Wrapper errors cover the source reference error and any declared external dataset activation error. Each document's tile errors follow its own 1.0/1.1 rule, using the complete placement chain for 1.1 scaling. Absent CRS declarations inherit the entry frame only when unambiguous; explicit frame/epoch contradictions fail before payload decoding. Declaring-document glTF axes and effective dependency URLs remain scoped to each decoded placement. Unlinked, repeated-parent or unreachable document records, references with source children and inconsistent transforms fail explicitly. Independent viewer qualification, extensionless metadata discovery and larger hierarchies remain open.

## COPC batch output[​](#copc-batch-output "Direct link to COPC batch output")

[Explicit point mapping and COPC output](https://loaders.gl/next/docs/modules/tile-converter/api-reference/point-cloud-copc.md) adds decoded Mesh/Arrow batch authoring with caller-declared CRS, quantization precision, input/output budgets and semantic loss reports. The codec emits one independent COPC file per input batch; whole-dataset assembly remains a separate gate.

COPC Extra Bytes names and descriptions use at most 32 printable ASCII bytes; non-ASCII/control text is rejected before encoding rather than silently changing metadata.

## Conversion profiling[​](#conversion-profiling "Direct link to Conversion profiling")

![From v5.0](https://img.shields.io/badge/From-v5.0-blue.svg?style=flat-square)

Set `profile: true` on `convertTileset` or `convertNodeTileset` to add serializable `report.timings` in milliseconds. Profiling is disabled by default. The portable core measures inspection, source iterator advancement, codec setup/advancement, output validation, awaited writes, finalization and total elapsed time. Generator suspension while downstream output is validated or written is excluded from read/convert timing, so sink backpressure is not counted twice. Timings include awaited work, rather than measuring CPU utilization.

Node reports also include `setupMilliseconds` (transport creation, inspection, selection and decoder setup) and `outputMilliseconds` (archive encoding/validation and destination publication). Node total time covers the `convertNodeTileset` call, including source close. It excludes process/module startup and CLI argument/feature-schema preparation. Portable finalization covers the injected sink; the Node output stage runs afterward. Total may exceed the sum of named stages because orchestration, byte measurement, progress callbacks and cleanup are not separate stages. Completed timings are attached to the returned report only after finalization; failed/cancelled operations reject as before.

Use `tile-converter convert ... --profile` or `validate ... --profile` to include these values in the existing JSON output. The boolean option does not add callback or worker transport requirements. Repeat measurements with identical input, limits, hardware and cache conditions. These timings do not measure peak memory or independently qualify large-dataset throughput; detailed decoder/coordinate/Arrow/compression breakdowns and large-fixture benchmarks remain follow-up work.

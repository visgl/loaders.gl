---
title: LASLoader
description: Parse LAS and LAZ point records into Arrow tables by default, with an explicit mesh compatibility shape.
hide_title: true
page_style: designed
---

import {LasDocsTabs} from '@site/src/components/docs/las-docs-tabs';
import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  format="las"
  eyebrow="LAS loader"
  title="LASLoader"
  description="Read LAS and LAZ records into Arrow columns for analysis, scans, and writers, or request a render-ready mesh compatibility shape when needed."
  tone="blue"
  meta={['LAS / LAZ', 'TypeScript', 'Arrow output']}
  links={[
    {label: 'LAS / LAZ format', to: '/docs/modules/pointclouds/las/formats/las'},
    {label: 'LASWriter', to: '/docs/modules/pointclouds/las/api-reference/las-writer'}
  ]}
/>

<LasDocsTabs active="lasloader" />

<DocOrientation
  eyebrow="One parser, several uses"
  title="Keep only the representation you need."
  description="The same point records can become a legacy point-cloud object or typed columns. Column selection keeps optional fields from expanding the result unnecessarily."
  tone="blue"
  items={[
    {label: 'Default', value: "Mesh Arrow table with shape: 'arrow'"},
    {label: 'Compatibility', value: "PointCloud object with shape: 'mesh'"},
    {label: 'Fields', value: 'Position, color, returns, time, NIR, waveform, and Extra Bytes'},
    {label: 'Variants', value: 'TypeScript, LASzip-compatible, and COPC decoding paths'}
  ]}
/>

<p className="badges">
  <img src="https://img.shields.io/badge/From-v1.0-blue.svg?style=flat-square" alt="From-v1.0" />
</p>

`LASLoader` is the primary, pure TypeScript LAS/LAZ loader. It returns a [Mesh Arrow table](/docs/specifications/category-mesh#mesh-arrow-tables) by default. Set `las.shape: 'mesh'` to return the legacy [PointCloud](/docs/specifications/category-mesh) object for compatibility.

<ReferenceBoundary
  title="LASLoader details"
  description="The sections below cover usage, output shapes, decoder variants, options, streaming, and compatibility."
  tone="blue"
/>

## Usage

```typescript
import {LASLoader} from '@loaders.gl/pointclouds/las';
import {load} from '@loaders.gl/core';

const table = await load(url, LASLoader, {
  las: {
    ...options?.las,
    columns: ['POSITION', 'COLOR_0']
  }
});

const mesh = await load(url, LASLoader, {las: {shape: 'mesh'}});
```

Select another implementation by importing its loader variant instead of setting an option:

```typescript
import {LASCOPCLoaderWithParser as LASCOPCLoader} from '../../../../../website/src/alternate-loaders/las/las-copc-loader';
import {LAZPerfLoaderWithParser as LAZPerfLoader} from '../../../../../website/src/alternate-loaders/las/lazperf-loader';
import {LAZRsLoaderWithParser as LAZRsLoader} from '../../../../../website/src/alternate-loaders/las/laz-rs-loader';

const copcDecodedData = await load(url, LASCOPCLoader, options);
```

## Loader Variants

| Loader variant | Decoder implementation | Packaged worker | Notes |
| --- | --- | --- | --- |
| `LASLoader` | Pure TypeScript | ✅ Yes | Primary implementation with LAS/LAZ streaming support. |
| `LAZPerfLoader` | Vendored laz-perf | ❌ No | Compatibility variant limited to LAS/LAZ through LAS 1.3. |
| `LASCOPCLoader` | laz-perf from the COPC package | ❌ No | Compatibility variant used by existing COPC/LAS paths. |
| `LAZRsLoader` | Rust/WASM laz-rs | ❌ No | Compatibility and parity-testing variant. |

Loader variants are selected by the loader import. There is no runtime backend option.
See [JavaScript and WebAssembly performance](/docs/developer-guide/concepts/javascript-and-wasm-performance)
for the pipeline effects that can let the TypeScript loader outperform a WASM variant, including
selective field decoding, direct typed output, memory copies, and module startup.

## Options

| Option                   | Type                 | Default    | Description                                                                                                                                                      |
| ------------------------ | -------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options.las.shape`      | `string`             | `arrow` | Format of parsed data, e.g: `'mesh'`, `'columnar-table'`, `'arrow'`.                                                                                   |
| `options.las.fp64`       | `boolean`            | `false`    | If `true`, positions are stored in 64-bit floats instead of 32-bit. See [Position precision](#position-precision).                                              |
| `options.las.colorDepth` | `number` or `string` | `8`        | Whether colors encoded using 8 or 16 bits? Can be set to `'auto'`. Note: LAS specification recommends 16 bits.                                                   |
| `options.las.columns`    | `string[]`           | all        | Arrow columns to decode: `POSITION`, `intensity`, `classification`, `synthetic`, `keyPoint`, `withheld`, `overlap`, `COLOR_0`, `GPS_TIME`, `NIR`, `scanAngle`, `userData`, `pointSourceId`, `returnNumber`, `numberOfReturns`, `scannerChannel`, `scanDirectionFlag`, `edgeOfFlightLine`, `WAVEFORM`, and `EXTRA_BYTES`. `POSITION` is always returned; an empty array requests positions only. |
| `options.las.extraBytes` | `'raw'` or `'typed'` | `raw`      | Controls `EXTRA_BYTES` output. `raw` returns the fixed-width byte payload; `typed` returns one `EXTRA_BYTES_<descriptor-name>` numeric Arrow attribute per supported scalar or vector descriptor, applying descriptor scale/offset values per component. Raw Extra Bytes require `EXTRA_BYTES` in `columns`; with `typed` and no `columns` list, Extra Bytes are included by default. 64-bit integer descriptors use exact Arrow Uint64/Int64 values. Nonidentity scale/offset transforms use Float64 and may lose precision; identity transforms preserve BigInt. |
| `options.las.workerUrl`  | `string`             | -          | Overrides the packaged `LASLoader` worker. Supplying a URL for another LAS loader opts that loader into an application-built worker.                            |
| `options.onProgress`     | `function`           | -          | Callback when a new chunk of data is read. Only works on the main thread.                                                                                        |

For streamed LAS/LAZ batches, `core.batchSize` controls the number of points per
batch. Set `core.batchMaxRowsPerSecond` to pace delivery by point count. The
first batch is immediate. The default of zero delivers batches as they become ready.

### Position precision

By default, `LASLoader` stores positions in a `Float32Array`. Float32 has 24 significand bits,
so absolute projected coordinates lose precision. For example, UTM northings near 4.9 million
meters round to 0.5 m steps. When the header bounds show that the Float32 step is larger than
the header scale, `LASLoader` logs a warning once.

For projected or other large coordinates, set `las.fp64: true`. Then subtract an origin from
the positions before you upload them to the GPU.

### Interrupted LAZ writers

`las.recoverMissingChunkTable: true` allows fixed-size LAZ chunks to be read when the LASzip chunk-table pointer equals the point-data offset, the marker left by an interrupted writer. The default remains strict. Recovery uses the header point count and fixed chunk size, verifies all point data, and rejects truncated records and unexpected trailing bytes. Variable-size chunks require their table; malformed existing tables are never bypassed. Recovery cannot restore points that the writer did not finish.

### LASzip compatibility mode

LASzip can store modern LAS 1.4 point formats in legacy records with a `lascompatible` VLR and named Extra Bytes descriptors. `LASLoader` detects this explicit layout and restores classification, extended returns, overlap, scanner channel, scan angle, and NIR in the returned columns. Scan angles use modern 0.006-degree units after reconstruction. Complete and streaming LAS/LAZ parsing apply the same reconstruction, including selected columns.

Set `las.compatibilityMode: 'raw'` to retain the physical legacy column values; the default is `'auto'`. Raw decompression always retains the original point-record bytes. `loaderData` preserves the physical file header and VLRs; `loaderData.metadata.compatibility` identifies the logical modern point format and version. Raw or typed Extra Bytes remain available independently of reconstruction.

## Worker Execution


The primary TypeScript `LASLoader` supports browser workers for atomic parsing and
`parseInBatches`, including LAZ decoding. One worker retains decoder state for the entire
input stream. Results transfer owned Arrow column buffers, including safe copies of retained
binary file metadata. No Arrow IPC encoding is involved. Requested mesh output and color
format conversion run on the caller after column hydration.

```typescript
import {parseInBatches} from '@loaders.gl/core';
import {LASLoader} from '@loaders.gl/pointclouds/las';

const controller = new AbortController();
const batches = await parseInBatches(response, LASLoader, {
  core: {worker: true, batchSize: 10000},
  signal: controller.signal,
  las: {shape: 'arrow'}
});
for await (const batch of batches) {
  consume(batch.data);
}
```

Abort or close the iterator to release its worker. Already transferred input buffers remain
detached. LAZPerf and LAZ-RS implementation subpaths are unchanged and do not gain prebuilt
worker batch support. COPC range/chunk APIs are separate from this full-file stream.


## TypeScript LAZ Streaming

`LASLoader.parseInBatches` consumes compressed LAZ input incrementally. Legacy interleaved PDRF 0-5 chunks can emit complete Arrow batches before the current compressed chunk or file has finished arriving. Layered PDRF 6-10 table parsing emits after the compressed field ranges required by `las.columns` arrive. PDRF 9/10 waveform-reference rows can precede trailing Extra Bytes; raw or typed Extra Bytes are projected directly once their Byte14 layers arrive. Complete-buffer `parse` uses the same direct-column path instead of allocating and reparsing complete raw records. Legacy Point10/GPS/RGB/Byte item versions 1 and 2, WavePacket13 item version 1, and modern item versions 2-4 are supported. Legacy files may use either pointwise compressor 1 (one continuous stream without a chunk table) or chunked compressor 2. Pointwise parsing preserves predictors across batches and releases consumed compressed bytes. `GPS_TIME`, `NIR`, `synthetic`, `keyPoint`, `withheld`, `overlap`, `scanAngle`, `userData`, `pointSourceId`, `returnNumber`, `numberOfReturns`, `scannerChannel`, `scanDirectionFlag`, and `edgeOfFlightLine` are available as typed Arrow columns for records that contain them. Legacy PDRF 0-5 records report `overlap` as zero because that flag was introduced with PDRF 6. `WAVEFORM` exposes PDRF 4/5/9/10 packet references as fixed-width 29-byte rows. `EXTRA_BYTES` exposes raw bytes by default, or descriptor-defined numeric attributes through `las.extraBytes: 'typed'`. Waveform sample payloads are loaded separately through the range APIs below. The raw chunk decoder remains available when complete LAS point records, including currently unexposed fields, are required.

Atomic Arrow parses attach the file header as JSON in `table.schema.metadata.get('loaders.gl.las.header')`. Mesh output exposes the typed metadata at `mesh.loaderData.metadata`. This includes the public header identity and creation fields, raw VLR and EVLR records, Extra Bytes descriptors, waveform packet descriptors, WKT projection records, and GeoTIFF payloads. EVLR payloads are retained when they are present in the supplied complete buffer; streaming batches expose the header before later EVLR data is available.

## Waveform Sample Access

PDRF 4, 5, 9, and 10 store a fixed-width packet reference with each point, while the variable-length sample packet lives in an internal LAS waveform data record or a companion WDP file. The loader keeps the exact uint64 packet offset in the `WAVEFORM` Arrow column. Waveform helpers parse that reference and issue a byte-range read only when samples are requested:

```typescript
import {parseLASWaveformPacketReference, readLASWaveformPacket} from '@loaders.gl/pointclouds/las/api';
import {HttpFile} from '@loaders.gl/core/loader-utils';

const header = JSON.parse(table.schema.metadata.get('loaders.gl.las.header')!, (key, value) =>
  key === 'waveformDataOffset' ? BigInt(value) : value
);
const metadata = header.metadata;
const waveformRow = table.getChild('WAVEFORM')!.get(pointIndex);
const reference = parseLASWaveformPacketReference(Uint8Array.from(waveformRow));

// Use the LAS URL for internal data or the companion WDP URL for external data.
const waveformSource = new HttpFile(waveformUrl);
const packet = await readLASWaveformPacket(waveformSource, reference, metadata);
```

`packet.samples` contains unsigned integer samples and `packet.amplitudes` applies the descriptor's digitizer gain and offset. `readLASWaveformPackets` performs bounded concurrent range reads while preserving reference order. The standard LAS waveform compression type 0 and sample widths from 2 through 32 bits are supported; nonzero waveform compression types are rejected. Packet offsets remain `bigint` throughout.

For layered PDRF 6-10 chunks, omitted intensity, classification, RGB, GPS time, and NIR columns do not allocate output arrays or construct arithmetic decoders for those independent layers. Legacy PDRF 0-5 fields share an interleaved entropy stream, so column selection avoids output allocation and extraction but cannot skip the corresponding entropy decoding.

Legacy point-level progress preserves one interleaved arithmetic decoder and its PDRF 0-5 item predictors across input chunks. The decoder waits for a bounded lookahead before starting another point, so it never commits a partial point and does not replay previously emitted rows. It retains only the current compressed chunk prefix and a small lookahead until the chunk completes. Layered PDRF 6-10 remains chunk-streaming because its independent field ranges must be available before complete rows can be assembled. Variable-size chunk point counts are stored in the LASzip chunk table at EOF, so a forward-only variable-chunk input is buffered until the table is available. See the [LAS/LAZ format implementation limits](/docs/modules/pointclouds/las/formats/las#current-implementation-limits) for supported point formats and remaining limitations.

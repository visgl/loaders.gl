Parquet source

# Parquet sources

Ask a remote table for a bounded result. The source discovers schema and row-group metadata, then reads only the columns and byte ranges needed for a request.

metadatarange readsservices

catalog→metadata

dataset→ranges

many files→one result

[Scan architecture](https://loaders.gl/next/docs/developer-guide/common-scan-architecture.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/developer-guide/common-scan-architecture.md)[Parquet format](https://loaders.gl/next/docs/modules/tables/parquet/formats/parquet.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/tables/parquet/formats/parquet.md)

The Parquet layout

## Read the footer. Fetch the useful ranges.

A Parquet file keeps its directory at the end. A reader can inspect that small suffix, choose columns and row groups, and decode only the ranges that survive planning.

PAR1

row group 0read

idstatusgeometry

row group 1skip

idstatusgeometry

row group 2read

idstatusgeometry

file metadataschema · statistics · page indexes**PAR1**

01**Inspect**footer and schema

→

02**Request**selected ranges

→[03**Arrow batches**typed columns, ready to use ↗](https://loaders.gl/next/docs/developer-guide/apache-arrow.md)

The exact pruning layers depend on the source and indexes, but the application receives the same Arrow-shaped result.

The source contract

## Inspect metadata once, then reuse the plan.

The source caches the footer and schema, accepts table queries, and delegates physical decoding to the Parquet reader. Applications can keep the high-level request independent of the file layout.

01

Discover

Schema, row groups, columns, statistics, and size

02

Plan

Projection, predicates, row-group pruning, and limits

03

Read

Bounded HTTP ranges with cancellation

04

Return

Streaming Arrow record batches

![From-v5.0](https://img.shields.io/badge/From-v5.0-blue.svg?style=flat-square)![Status: Experimental](https://img.shields.io/badge/Status-Experimental-orange.svg?style=flat-square)

`createDataSource()` with `ParquetLoader` creates a reusable `ParquetSource` for metadata, schema, and selective Arrow batch access without downloading an entire remote Parquet object. The source uses bounded HTTP byte ranges, decodes the footer once, and shares the resulting metadata and schema cache across calls and reads. The four-byte header read discovers the remote file's size and validators. By default, the source then prefetches up to 32 KiB from the end of sufficiently large files. Cached trailer and footer bytes avoid further requests, and larger footers fetch only the missing portion. The header and prefetch share the range scheduler's concurrency and byte budget with later reads.

Set `parquet.footerPrefetchBytes` to change the byte budget or set it to zero to disable prefetch. Set `core.supportsSuffixRangeRequests` to request the tail first:

```
const source = await createDataSource(url, ParquetLoader, {

  core: {supportsSuffixRangeRequests: true},

  parquet: {footerPrefetchBytes: 32 * 1024}

});
```

The default is `false`. Enable the option only when both conditions hold.

* The server honors suffix requests such as `Range: bytes=-32768`.
* The client can read `Content-Range` from the response. Parquet uses it to learn the file length and locate the returned bytes.

For cross-origin browser requests, the server must allow `Range` in the CORS preflight and expose `Content-Range` with `Access-Control-Expose-Headers`. With a zero prefetch budget Parquet starts with the header even when suffix requests are enabled.

Detailed guide

## Parquet source details

The sections below document source construction, query options, metadata caching, range reads, and Arrow batch results.

## Usage[​](#usage "Direct link to Usage")

```
import {createDataSource} from '@loaders.gl/core';

import {ParquetLoader} from '@loaders.gl/tables/parquet';



const abortController = new AbortController();

const source = await createDataSource(

  'https://example.com/trips.parquet',

  ParquetLoader,

  {parquet: {headers: {Authorization: 'Bearer token'}}}

);



try {

  const metadata = await source.getMetadata();

  const schema = await source.getSchema();



  for await (const batch of source.read({

    rowGroups: [4, 7, 8],

    columns: ['x', 'y', 'source_id'],

    predicate: {

      op: 'and',

      args: [

        {op: '>=', args: [{property: 'timestamp'}, start]},

        {op: '<', args: [{property: 'timestamp'}, end]}

      ]

    },

    batchSize: 524_288,

    concurrency: 2,

    signal: abortController.signal

  })) {

    console.log(schema, metadata.rowCount, JSON.parse(batch.metadata.get('loaders.gl.parquetProvenance')!).rowOffset, batch);

  }

} finally {

  await source.close();

}
```

Both URL and `Blob` inputs are supported. The root loader is metadata-only; async `createDataSource()` imports its runtime implementation from the package's `parquet-loader` subpath. File access begins when `getSchema()`, `getMetadata()`, `getScanPlan()`, or `read()` is first called.

Applications that need synchronous `createDataSourceSync()` can import the runtime loader explicitly:

```
import {createDataSourceSync} from '@loaders.gl/core';

import {ParquetLoader} from '@loaders.gl/tables/parquet/bundled';



const source = createDataSourceSync(url, [ParquetLoader], {});
```

## Opening with a supplied footer[​](#opening-with-a-supplied-footer "Direct link to Opening with a supplied footer")

An application that already holds a copy of the Parquet footer, for example in a manifest written beside the file, can pass it with the object's length and version. The source then decodes the supplied footer and opens without reading the file's header, footer or tail:

```
const source = await createDataSource(url, ParquetLoader, {

  parquet: {

    footer, // serialized FileMetaData, ArrayBuffer or Uint8Array

    fileByteLength: 497_604_312,

    objectVersion: {etag: '"6f1c…"'}

  }

});

const batches = source.read({rowGroups: [12, 13], columns: ['geometry']});
```

* **Format.** `footer` holds the Thrift-compact `FileMetaData` struct stored at the end of the file. The canonical form is the bare struct. A copy that still ends with the 4-byte little-endian metadata length and the `PAR1` magic is detected and accepted. Encrypted (`PARE`) footers are not supported; a byte-exact plaintext footer of a modular-encrypted file is decoded as usual.
* A trimmed footer for unencrypted data may keep a subset of top-level fields. Preserve row-group order and include one chunk per retained schema leaf in every row group. Optional statistics may be omitted. For encrypted columns, supply the original signed plaintext footer and enable signature verification. Column ordinals are part of the encryption authentication data.
* **Requests.** With `footer`, `fileByteLength` and `objectVersion`, opening issues no request. With only `footer` and `fileByteLength`, or `footer` alone, opening schedules a one-byte probe through `core.rangeRequestScheduler` at the start of the file to pin the object's length and validators. Configure its `requestScheduler` to share network slots for this probe and subsequent column reads. The footer and tail are never read.
* **Identity.** `fileByteLength` and `objectVersion` (`etag` and/or `lastModified`) are checked using Core’s identity checks. When an ETag is supplied, every data response must expose it to the reader. When the caller supplies only Last-Modified as its validator, each range response must expose `Content-Range` so the client can verify the object length even if a replacement has the same timestamp. Cross-origin hosts can expose the header with `Access-Control-Expose-Headers: Content-Range`. A mismatch fails the read with `Parquet object does not match the supplied footer (stale footer?): …` instead of decoding with stale offsets. Nothing reads the real footer to compare.
* **Blob input.** A footer may be supplied for a `Blob`; `fileByteLength`, when given, must equal the Blob's size.
* `ParquetDatasetSource` does not forward these per-object options to its child sources.

## Multi-file datasets[​](#multi-file-datasets "Direct link to Multi-file datasets")

The [Overture GeoParquet browser example](https://loaders.gl/next/examples/geospatial/overture-parquet) demonstrates this API against the live Overture STAC catalog. It discovers the current places release, reads only selected Parquet byte ranges, streams Arrow batches, and renders them directly with deck.gl.

`ParquetDatasetSource` composes a lazy file provider with one selective `ParquetSource` per selected file. The provider may be backed by STAC, a database, an application manifest, or a static array; the Parquet module does not depend on any catalog protocol.

```
import {ParquetDatasetSource} from '@loaders.gl/tables/parquet/bundled';

import {STACSource} from '@loaders.gl/ogc/stac-loader';



const catalog = new STACSource('https://stac.overturemaps.org/catalog.json', {});

const dataset = new ParquetDatasetSource(

  async function* getOvertureFiles(query) {

    for await (const item of catalog.traverse({

      bbox: query.bbox,

      signal: query.signal,

      maxRequests: 500

    })) {

      for (const asset of catalog.getAssets(item, {roles: ['data']})) {

        if (asset.href.endsWith('.parquet')) {

          yield {

            id: `${item.id}/${asset.key}`,

            data: asset.href,

            bbox: item.bbox,

            partitions: {

              theme: String(item.properties.theme),

              type: String(item.properties.type)

            },

            metadata: {stacItemId: item.id}

          };

        }

      }

    }

  },

  {parquetDataset: {fileConcurrency: 4}}

);



for await (const batch of dataset.read({

  bbox: [-71.12, 42.32, -70.98, 42.42],

  partitions: {theme: 'places'},

  columns: ['id', 'names', 'categories', 'geometry'],

  predicate: {op: '=', args: [{property: 'confidence'}, 1]}

})) {

  const provenance = JSON.parse(batch.metadata.get('loaders.gl.parquetProvenance')!);

  console.log(provenance.datasetFileId, provenance.datasetPartitions, batch);

}
```

Call `dataset.getScanPlan(options)` to inspect the common logical query, descriptor pruning, and each retained file's physical Parquet plan before decoding data pages. `dataset.explain(options)` is an alias, and `dataset.scan(options)` is the common scan-architecture alias for `read(options)`.

The dataset source forwards `bbox`, `partitions`, and `signal` to the provider, then conservatively rechecks descriptor bounding boxes and known partition values before opening files. Missing descriptor metadata is never treated as proof that a file cannot match. For files with a valid GeoParquet 1.1 `bbox` covering, the same `bbox` also creates a hidden nested predicate: footer statistics prune row groups, column/offset indexes prune pages, and surviving rows are filtered by exact bounding-box intersection. Files without a supported covering remain conservatively selected.

Selected files decode concurrently, while emitted Arrow batches retain provider order. A one-batch queue per active file applies backpressure, so deterministic output does not require materializing later files in memory. Each batch adds `datasetFileIndex`, `datasetFileId`, `datasetPartitions`, and `datasetFileMetadata` without copying its Arrow buffers. Predicates, projection, batching, range requests, worker decoding, cancellation, and exact row provenance remain the responsibility of each child `ParquetSource`.

Static descriptors must be supplied as a reusable array. Streaming or one-shot iterables belong inside a provider function so every `getSchema()` or `read()` operation receives a fresh collection. Catalog discovery for later files overlaps decoding and consumption of the first selected file.

Files must expose the same field schema by default. Set `parquetDataset.validateSchema` to `false` only when the caller intentionally handles heterogeneous Arrow batches. `getTelemetry()` reports file discovery/pruning counts, emitted rows and batches, and aggregated child-source telemetry.

## API[​](#api "Direct link to API")

### `getSchema(options?): Promise<Schema>`[​](#getschemaoptions-promiseschema "Direct link to getschemaoptions-promiseschema")

Returns the cached Arrow-compatible loaders.gl schema. Compatible GeoParquet metadata is normalized to GeoArrow field metadata in the same way as Arrow output from `ParquetLoader`.

### `getMetadata(options?): Promise<ParquetSourceMetadata>`[​](#getmetadataoptions-promiseparquetsourcemetadata "Direct link to getmetadataoptions-promiseparquetsourcemetadata")

Returns cached plain JavaScript metadata copied from the Parquet footer:

* file byte length, format version, writer, and row count;
* key/value footer metadata;
* row counts, absolute row offsets, and compressed/uncompressed byte lengths for each row group;
* column path, compression, encodings, value count, physical range, byte lengths, data/dictionary page offsets, and optional column/offset index ranges for each column chunk;
* decoded minimum, maximum, null-count, distinct-count, and bound-exactness statistics when supplied by the writer; and
* `ETag` or `Last-Modified` validators captured from remote objects.

Pass `{formatSpecificMetadata: true}` to include the decoded Parquet Thrift footer. Both metadata and schema objects are reused for the lifetime of the source.

### `read(options?): AsyncIterable<RecordBatch>`[​](#readoptions-asynciterablerecordbatch "Direct link to readoptions-asynciterablerecordbatch")

Returns native Apache Arrow RecordBatches. `rowGroups` controls which row groups are fetched and their output order. `columns` prevents unselected column chunks from being requested or decoded. Both selections are validated against the cached footer before row data is read.

Read provenance with `getParquetBatchProvenance(batch)` from `@loaders.gl/tables/parquet/bundled`. It restores BigInt and byte arrays in catalog metadata:

| Property              | Description                                                                         |
| --------------------- | ----------------------------------------------------------------------------------- |
| `sourceId` / `source` | Source URL, file name, or stable Blob label.                                        |
| `sourceUrl`           | Source URL when available.                                                          |
| `rowGroupIndex`       | Zero-based row-group index in the source file.                                      |
| `rowOffset`           | Absolute source-row offset of the first batch row.                                  |
| `rowGroupRowOffset`   | Offset of the first batch row within the row group.                                 |
| `rowCount`            | Number of rows in the batch.                                                        |
| `rowGroupRowIndices`  | Exact row-group-relative indexes when a predicate produces a non-contiguous batch.  |
| `rowIndices`          | Exact absolute source-row indexes when a predicate produces a non-contiguous batch. |

Rows are yielded in the requested row-group order even when `concurrency` allows multiple groups to decode at once. Ending iteration early, aborting `signal`, or calling `close()` cancels outstanding range requests. Network and decode errors are rethrown by the iterator.

By default in browsers, the source fetches selected compressed column chunks on the caller thread, then transfers those exact buffers to a dedicated worker. Decompression, page decoding, column materialization, and Arrow conversion run in that worker. The result uses `@loaders.gl/tables/arrow`'s direct Arrow table transport: Arrow's underlying buffers are transferred and the table is hydrated on the caller thread, without serializing the table to Arrow IPC or constructing an intermediate object for every row. Keeping authenticated range requests on the caller thread preserves custom fetch implementations, cancellation, range scheduling, and object version validation.

When a predicate references columns omitted from the output projection, the worker path performs the same filter-first late materialization as the caller-thread path: predicate columns are decoded and evaluated first, and projected column ranges are fetched and gathered only for row groups with matches. With compatible offset indexes, the exact matching row positions also select which projected data pages to fetch. The final Arrow table retains exact row-group indexes and provenance.

Rows fall back to caller-thread decoding when workers are disabled or unavailable. Nested columns retain their composite values while primitive and logical columns flow through the columnar path.

### `readPages(options?): AsyncIterable<ParquetEncodedPageBatch>`[​](#readpagesoptions-asynciterableparquetencodedpagebatch "Direct link to readpagesoptions-asynciterableparquetencodedpagebatch")

Returns an experimental, transport-neutral representation of encoded Parquet pages without materializing JavaScript values or Arrow arrays. This is intended for deferred CPU decoders and GPU pipelines. loaders.gl still owns footer parsing, range I/O, encrypted-page decryption, CRC checks, row-group pruning, dictionaries, and V1/V2 page framing.

```
for await (const pageBatch of source.readPages({

  columns: ['position', 'category'],

  predicate: {op: '>=', args: [{property: 'timestamp'}, start]},

  preserveCompression: ['LZ4_RAW']

})) {

  gpuDecoder.enqueue(pageBatch);

}
```

Each batch contains one row group's projected columns plus any hidden columns needed by its `residualFilter`. Metadata and Bloom filters prune candidates, but loaders.gl does not claim to have applied the exact predicate or bounding box when it has deliberately deferred value decoding.

Page descriptors identify the physical type, encoding, dictionary scope, compression state, level ranges, and value range. Codecs listed in `preserveCompression` remain compressed for a downstream decoder; all other codecs are inflated while their Parquet value encoding remains untouched. Ordinary `read()` behavior and Arrow results are unchanged, and the Parquet module does not depend on a particular GPU framework.

### `getScanPlan(options?): Promise<ParquetSourceExplain>`[​](#getscanplanoptions-promiseparquetsourceexplain "Direct link to getscanplanoptions-promiseparquetsourceexplain")

Returns the common logical `scan → filter → project → limit` plan together with the physical Parquet row-group plan. The physical section reports retained row-group indexes and separate counts for callback, spatial-statistics, column-statistics, and Bloom-filter pruning. It also reports the number and byte size of Bloom-filter payloads inspected while planning. For indexed files it also reports candidate row ranges, selected versus total pages, pruned rows, and the absolute data-page ranges required by each retained row group. A plan includes `predicate` and `projection` phases when hidden filter columns require late materialization; the predicate phase contains page-index ranges for filter columns and the projection phase contains the complete projected column-chunk ranges actually fetched after matches are known. Planning may therefore read footer, Bloom-filter, column-index, and offset-index ranges, but it does not decode data pages.

`explain(options)` is an alias for `getScanPlan(options)`. `scan(options)` is an alias for `read(options)`, allowing `ParquetSource` and `ParquetDatasetSource` to use the same vocabulary as other common-scan backends.

### `executeScanPlan(plan, options?): AsyncIterable<RecordBatch>`[​](#executescanplanplan-options-asynciterablerecordbatch "Direct link to executescanplanplan-options-asynciterablerecordbatch")

Executes a plan returned by `getScanPlan()` while retaining its selected row-group indexes. This is useful when an application wants to inspect or cache a plan before starting data transfer. Optional projection, predicate, and limit values override the corresponding logical plan values; the physical row-group selection remains fixed by the supplied plan.

### Predicate filtering and page pruning[​](#predicate-filtering-and-page-pruning "Direct link to Predicate filtering and page pruning")

Use the serializable `predicate` option for exact row filtering. Its experimental `op`/`args` expression shape is directionally aligned with [CQL2 JSON](https://docs.ogc.org/is/21-065r2/21-065r2.html#cql2-json), but it is only a small Parquet-focused subset and does not claim CQL2 conformance. Predicates support `=`, `<>`, `<`, `<=`, `>`, `>=`, `in`, and `isNull`, composed with `and`, `or`, and `not`. Comparison and membership predicates do not match null column values. A property can be a top-level column name or an explicit Parquet schema path such as `{property: ['bbox', 'xmin']}`. Filter columns are fetched automatically, but they are omitted from Arrow output unless they also appear in `columns`.

Before fetching column chunks, the source conservatively applies the predicate to footer min, max, and null-count statistics. A row group is pruned only when those statistics prove that it cannot contain a match.

For independently materializable non-repeated leaf columns, including children of structs, the source then reads available Parquet column indexes and offset indexes. Per-page min/max/null statistics produce candidate row ranges, and page locations turn those ranges into actual byte reads for projected and hidden filter columns. Candidate ranges are expanded when columns have different page boundaries, preventing duplicate or misaligned rows. Missing, malformed, repeated, or insufficient indexes fall back to complete selected column chunks. Every candidate row is still evaluated exactly on the caller thread or worker, so page pruning can only improve I/O and cannot change query results.

### GeoParquet spatial pruning[​](#geoparquet-spatial-pruning "Direct link to GeoParquet spatial pruning")

Pass `bbox` to a `ParquetSource` or `ParquetDatasetSource` read to use the primary geometry column's native Parquet geospatial statistics, a GeoParquet 1.1 bounding-box covering, or both. `geometryColumn` selects another geometry column when needed. Native statistics prune whole row groups before column fetches. A 1.1 covering's `xmin`, `ymin`, `xmax`, and `ymax` paths additionally become a hidden nested predicate and are omitted from output unless explicitly projected. The query bbox must use the selected geometry column's coordinate reference system; loaders.gl does not transform query coordinates during source pruning.

```
for await (const batch of source.read({

  bbox: [-71.12, 42.32, -70.98, 42.42],

  columns: ['id', 'geometry']

})) {

  console.log(JSON.parse(batch.metadata.get('loaders.gl.parquetProvenance')!).rowIndices, batch);

}
```

Malformed or missing statistics/coverings fall back conservatively instead of excluding rows. Native GEOGRAPHY statistics support antimeridian-crossing intervals. A covering proves bounding-box intersection, which is an exact filter for points and a conservative candidate filter for lines and polygons; applications requiring geometry-level intersection must still run that spatial operation on the candidates.

```
const batches = source.read({

  columns: ['timestamp', 'value'],

  predicate: {

    op: 'and',

    args: [

      {op: '>=', args: [{property: 'timestamp'}, start]},

      {op: '<', args: [{property: 'timestamp'}, end]},

      {op: 'in', args: [{property: 'status'}, ['valid', 'estimated']]}

    ]

  }

});
```

`rowGroupFilter` remains available for application-specific metadata policies that cannot be serialized. It runs after `rowGroups` and before automatic predicate pruning.

```
const batches = source.read({

  columns: ['timestamp', 'value'],

  rowGroupFilter: rowGroup => {

    const timestamp = rowGroup.columns.find(column => column.path.join('.') === 'timestamp');

    // Missing or malformed statistics are unknown: retain the row group.

    if (timestamp?.statistics?.min === undefined || timestamp.statistics.max === undefined) {

      return true;

    }

    return timestamp.statistics.max >= start && timestamp.statistics.min < end;

  }

});
```

Callbacks are not transferred to workers and do not perform exact row filtering; use `predicate` when the returned rows must satisfy a condition.

## Telemetry[​](#telemetry "Direct link to Telemetry")

`getTelemetry()` returns a cumulative snapshot for the source. `parquet.onTelemetry` additionally receives snapshots after range requests, cache hits, pruning, decoding, Arrow conversion, batches, cancellation, and failures. Exceptions thrown by the callback do not interrupt a read.

```
const source = createDataSourceSync(url, [ParquetLoader], {

  parquet: {

    onTelemetry: event => console.log(event.type, event.telemetry)

  }

});



await Array.fromAsync(source.read());

console.log(source.getTelemetry());
```

The frozen snapshot reports exact transport counts and bytes, range-cache hits, cumulative network/decode/Arrow durations, candidate/pruned/decoded row groups, statistics- and page-index- pruned groups, index blobs read, data pages read/pruned, rows eliminated before page reads, predicate rows tested/matched, emitted batches and rows, retries, cancellations, and failures. `retryCount` remains zero while the source uses its fail-fast range policy.

### `capabilities: ParquetSourceCapabilities`[​](#capabilities-parquetsourcecapabilities "Direct link to capabilities-parquetsourcecapabilities")

The source exposes the frozen `PARQUET_SOURCE_CAPABILITIES` descriptor synchronously, before any network or decoding work starts. It reports support for cached immutable metadata, row-group and column selection, provenance, cancellation, custom range transport, object-version validation, statistics-driven row-group and page-index predicate pushdown, exact predicate filtering, GeoParquet bbox-covering spatial pruning, transport/decode telemetry, package-local assets, and worker-backed selective decoding.

### `close(): Promise<void>`[​](#close-promisevoid "Direct link to close-promisevoid")

Aborts active requests, closes the range-backed file, and permanently closes the source. Calling `close()` more than once is safe.

## Options[​](#options "Direct link to Options")

For shared loading controls and parser configuration, see [Source options](https://loaders.gl/next/docs/developer-guide/using-sources.md#options). The settings below are specific to this source.

Source defaults are configured under `parquet`; `read()` options override those defaults for an individual read.

| Option                                           | Type                                                  | Default                     | Description                                                                                                                                                                                                                |
| ------------------------------------------------ | ----------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.worker`                                    | `boolean`                                             | `true` in browsers          | Runs decompression, decoding, materialization, and Arrow conversion in a worker. Unsupported runtimes fall back to the caller thread.                                                                                      |
| `core.reuseWorkers`                              | `boolean`                                             | `true` in browsers          | Reuses selective source workers between row-group jobs.                                                                                                                                                                    |
| `parquet.headers`                                | `HeadersInit`                                         | `undefined`                 | Headers forwarded to all remote Parquet requests.                                                                                                                                                                          |
| `parquet.footer`                                 | `ArrayBuffer \| Uint8Array`                           | `undefined`                 | Serialized `FileMetaData` decoded instead of reading the file's footer. See [Opening with a supplied footer](#opening-with-a-supplied-footer).                                                                             |
| `parquet.fileByteLength`                         | `number`                                              | `undefined`                 | Expected object length, checked against every response. With `footer` and `objectVersion`, opening issues no request.                                                                                                      |
| `parquet.objectVersion`                          | `ParquetObjectVersion`                                | `undefined`                 | Expected `etag` and/or `lastModified`, checked against every response.                                                                                                                                                     |
| `parquet.preserveBinary`                         | `boolean`                                             | `false`                     | Binary-value policy used by TypeScript-backed column reads.                                                                                                                                                                |
| `parquet.int96AsTimestamp`                       | `boolean`                                             | `false`                     | Decodes legacy INT96 physical values as epoch-nanosecond timestamps in the source schema and batches.                                                                                                                      |
| `parquet.verifyPageChecksums`                    | `boolean`                                             | `false`                     | Verifies CRC-32 page bodies when the file provides page checksums; checksum-enabled reads use the TypeScript path.                                                                                                         |
| `parquet.verifyFooterSignature`                  | `boolean`                                             | `true`                      | Verifies plaintext-footer signatures on modular-encrypted files when a `keyRetriever` is supplied.                                                                                                                         |
| `parquet.keyRetriever`                           | `ParquetKeyRetriever`                                 | `undefined`                 | Resolves keys for modular-encrypted metadata, indexes, Bloom filters, and pages.                                                                                                                                           |
| `parquet.aadPrefix`                              | `Uint8Array`                                          | `undefined`                 | Supplies the AAD prefix for encrypted files that omit it from their crypto metadata.                                                                                                                                       |
| `parquet.onTelemetry`                            | `(event: ParquetTelemetryEvent) => void`              | `undefined`                 | Receives cumulative transport, pruning, decode, and batch telemetry events.                                                                                                                                                |
| `parquet.workerUrl`                              | `string`                                              | package-local worker        | Overrides the selective source worker URL for explicit asset hosting.                                                                                                                                                      |
| `parquet.rowGroups` / `read.rowGroups`           | `number[]`                                            | all row groups              | Row-group indexes to fetch, in output order.                                                                                                                                                                               |
| `parquet.columns` / `read.columns`               | `string[]`                                            | all columns                 | Top-level columns to fetch and decode.                                                                                                                                                                                     |
| `parquet.rowGroupFilter` / `read.rowGroupFilter` | `(rowGroup: ParquetRowGroupMetadata) => boolean`      | keep all                    | Retains candidate row groups before their column chunks are fetched.                                                                                                                                                       |
| `parquet.predicate` / `read.predicate`           | `ParquetPredicate`                                    | `undefined`                 | Prunes impossible row groups using statistics, then exactly filters decoded rows.                                                                                                                                          |
| `parquet.bbox` / `read.bbox`                     | `ParquetBoundingBox`                                  | `undefined`                 | Uses native geospatial statistics and/or a GeoParquet 1.1 covering for conservative spatial pruning.                                                                                                                       |
| `parquet.geometryColumn` / `read.geometryColumn` | `string`                                              | GeoParquet `primary_column` | Selects the geometry column whose native statistics or bbox covering serves `bbox`.                                                                                                                                        |
| `parquet.batchSize` / `read.batchSize`           | `number`                                              | one row group               | Maximum rows per emitted batch.                                                                                                                                                                                            |
| `parquet.concurrency` / `read.concurrency`       | `number`                                              | `1`                         | Maximum row groups decoded concurrently.                                                                                                                                                                                   |
| `read.signal`                                    | `AbortSignal`                                         | `undefined`                 | Cancels this read and its outstanding ranges.                                                                                                                                                                              |
| `core.rangeRequestScheduler`                     | `RangeRequestScheduler \| RangeRequestSchedulerProps` | per-source scheduler        | Pass a shared scheduler or [configure a private one](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/range-request-scheduler.md). Parquet defaults to a zero-byte gap for its private scheduler. |
| `core.supportsSuffixRangeRequests`               | `boolean`                                             | `false`                     | Enables footer-first startup when the host supports suffix ranges and exposes `Content-Range`.                                                                                                                             |

## Package-local WASM[​](#package-local-wasm "Direct link to Package-local WASM")

`@loaders.gl/tables/parquet/wasm` exports `PARQUET_WASM_URL`, a bundler-resolvable URL for the packaged `parquet_wasm_bg.wasm` asset. The raw file is also exported as `@loaders.gl/tables/parquet/parquet_wasm_bg.wasm` for explicit copy or self-hosting workflows. The current `ParquetSource` uses the TypeScript range decoder and does not initialize WASM; these entry points serve the package's WASM loader and writer paths.

## Current limitations[​](#current-limitations "Direct link to Current limitations")

* Range fetching remains on the caller thread so custom fetch implementations and authenticated, version-pinned requests do not cross the worker boundary.
* Node.js decodes on the caller thread; the package only prebuilds the browser source worker.
* Page-index range planning supports non-repeated primitive leaves, including struct children; repeated selections conservatively use complete selected column chunks.
* Bloom-filter range planning supports uncompressed split-block filters for safe equality and `IN` predicates; unsupported or malformed filters are ignored conservatively.

## CORS and byte-range responses[​](#cors-and-byte-range-responses "Direct link to CORS and byte-range responses")

The HTTP reader requires `206 Partial Content` and exactly the requested number of bytes. Visible `Content-Range` headers are validated; malformed or mismatched headers fail. If CORS hides the header, opening makes one `HEAD` request to discover the full file size from `Content-Length`, then reuses that size for later ranges. It does not mistake the partial response length for the file size or download the full file as a fallback. An unavailable total size still prevents opening. Without visible range metadata the reader trusts the server to return the requested offset; visible version validators continue to be checked.

CORS filtering makes the response header invisible to JavaScript; it does not remove the outgoing single-range request. An absent header and a CORS-hidden header are indistinguishable to the reader. Both use this fallback, while an exposed empty or malformed header still fails.

Parquet delegates HTTP requests, size discovery, range validation, response validators, and request scheduling to Core's HttpFile. Its adapter retains the bounded read cache, source telemetry and close-time cancellation. Core uses a one-byte opening probe. No automatic If-Match or If-Unmodified-Since headers are added, avoiding unexpected CORS preflights even when Last-Modified is exposed. Explicit caller headers are preserved. Visible response validators are still checked against the pinned object version.

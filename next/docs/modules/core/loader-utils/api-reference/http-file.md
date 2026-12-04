Remote random access

# Read a cloud object like a local binary file.

`HttpFile` pins the remote object’s length and validators, then exposes exact reads through the `ReadableFile` interface. It makes range-addressable formats usable without downloading the whole object first.

[Loader utilities](https://loaders.gl/next/docs/modules/core/loader-utils.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/core/loader-utils.md)[Range scheduler](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/range-request-scheduler.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/range-request-scheduler.md)[Readable files](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/readable-file.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/readable-file.md)

The remote-file path

## Pin the object. Request a range. Validate the response.

Cloud-native readers depend on exact byte ranges, but remote objects can change or servers can return unexpected responses. \`HttpFile\` keeps identity and transport validation together.

01

Open

Discover length and available validators

02

Read

Issue exact \`Range\` requests for byte intervals

03

Validate

Check status, Content-Range, length, and identity

04

Return

ArrayBuffer through the common ReadableFile contract

![From-v5.0](https://img.shields.io/badge/From-v5.0-blue.svg?style=flat-square)![experimental](https://img.shields.io/badge/experimental-yellow.svg?style=flat-square)

`HttpFile` provides validated random access to a remote object in browsers and Node.js. It sends exact HTTP range requests and pins the object identity (its total byte length and any available `ETag` or `Last-Modified` validators). Later reads compare their response metadata with those pinned values to detect changes to the object.

Detailed guide

## Remote file and consistency details

The reference below covers opening, range reads, headers, validators, consistency modes, telemetry, and failure behavior.

```
import {HttpFile} from '@loaders.gl/core/loader-utils';



const file = await HttpFile.open('https://example.com/data.parquet', {

  consistency: 'strict'

});



const footer = await file.read(file.size - 8, 8);

console.log(new Uint8Array(footer), file.getTelemetry());

await file.close();
```

The server must support byte ranges. A normal request must return `206 Partial Content` with the exact requested body length; `HttpFile` deliberately rejects a `200 OK` full-object fallback. When `Content-Range` is visible, its syntax, offsets and total size are strictly validated. When CORS hides it, the reader accepts an exact-length 206 using the known object size or a one-time `HEAD` request with a valid `Content-Length`. The length of a partial response is never used as the total file size. If neither source provides the total size, opening fails. This fallback trusts the server's 206 status and cannot independently verify the returned offset or detect size changes through a hidden header. Visible validators and consistency settings continue to apply. A malformed or empty visible `Content-Range` never uses the fallback. A valid zero-byte object may respond to the opening probe with `416 Range Not Satisfiable` and `Content-Range: bytes */0`.

## Opening a file[​](#opening-a-file "Direct link to Opening a file")

### CORS header visibility[​](#cors-header-visibility "Direct link to CORS header visibility")

Browsers can send a single explicit `Range: bytes=start-end` in a CORS request without a preflight. If the server does not expose `Content-Range` through `Access-Control-Expose-Headers`, JavaScript sees that response header as absent even when the server sent it. This does not strip the outgoing Range or turn HTTP 206 into a full-file response. The reader cannot distinguish a CORS-hidden header from one the server omitted, so both use the same exact-length 206 fallback described above.

`Content-Length` is CORS-safelisted, but on a partial response it describes only the returned part. Size discovery therefore uses HEAD when a trusted total is not available. Suffix/multiple ranges and conditional request headers may require preflight; this fallback does not bypass failed preflights or relax strict validator requirements.

See [CORS-safelisted request headers](https://developer.mozilla.org/en-US/docs/Glossary/CORS-safelisted_request_header) and [exposed response headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Expose-Headers).

### `HttpFile.open(url, options?, signal?): Promise<HttpFile>`[​](#httpfileopenurl-options-signal-promisehttpfile "Direct link to httpfileopenurl-options-signal-promisehttpfile")

Creates a file and immediately pins its identity. Unless a complete identity is supplied, opening sends `Range: bytes=0-0` to discover the object length, `ETag`, and `Last-Modified` value.

Supplying a known length together with either validator avoids that opening request:

```
const file = await HttpFile.open(url, {

  byteLength: manifest.byteLength,

  etag: manifest.etag,

  consistency: 'strict'

});
```

### `new HttpFile(url, options?)`[​](#new-httpfileurl-options "Direct link to new-httpfileurl-options")

Creates a lazy file. The first call to `open()`, `stat()`, or `read()` discovers and pins the object identity (total byte length and available HTTP validators). A first nonempty read learns those values from its own range response. Concurrent callers can wait for that discovery. Canceling the first read cancels its download. Other callers that are still waiting can discover the file length and validators with a shared one-byte probe.

Prefer the static `HttpFile.open()` form when code needs to use `size` synchronously.

## Options[​](#options "Direct link to Options")

| Option         | Type                                | Default            | Description                                                                                                                                 |
| -------------- | ----------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `fetch`        | `(url, init?) => Promise<Response>` | `globalThis.fetch` | Custom fetch implementation.                                                                                                                |
| `fetchOptions` | `RequestInit`                       | none               | Headers, credentials, and other options copied to every request. `HttpFile` supplies the `GET` method, `Range` header, and combined signal. |
| `byteLength`   | `number`                            | discovered         | Trusted non-negative object length.                                                                                                         |
| `etag`         | `string`                            | discovered         | Trusted object ETag.                                                                                                                        |
| `lastModified` | `string`                            | discovered         | Trusted Last-Modified value.                                                                                                                |
| `consistency`  | `'best-effort' \| 'strict'`         | `'best-effort'`    | Controls how missing validators are handled. Changed visible validators are always rejected.                                                |

`fetchOptions.headers` are preserved except for `Range`, which is set for each read. A signal in `fetchOptions` applies to every request; a signal passed to `open()` or `read()` applies only to that operation.

## Consistency modes[​](#consistency-modes "Direct link to Consistency modes")

### `best-effort`[​](#best-effort "Direct link to best-effort")

Rejects changed validators whenever the server exposes them. It permits a response that omits a previously visible validator, which is useful when a server or CORS policy does not expose headers consistently. If an ETag disappears but both responses expose `Last-Modified`, that fallback must still match.

### `strict`[​](#strict "Direct link to strict")

Requires every response to expose the pinned validator. If no validator was supplied, the opening response must expose either `ETag` or `Last-Modified`.

For cross-origin URLs, expose `Content-Range`, `ETag`, and `Last-Modified` through the server's CORS configuration when strict validation is required.

## Properties[​](#properties "Direct link to Properties")

### `size: number`[​](#size-number "Direct link to size-number")

Pinned object length. A lazy file reports a supplied `byteLength`, or zero until identity discovery has completed.

### `bigsize: bigint`[​](#bigsize-bigint "Direct link to bigsize-bigint")

The same object length represented as a bigint.

### `url: string`[​](#url-string "Direct link to url-string")

Remote object URL. `handle` contains the same value for the `ReadableFile` interface.

## Methods[​](#methods "Direct link to Methods")

### `open(signal?): Promise<this>`[​](#opensignal-promisethis "Direct link to opensignal-promisethis")

Pins the identity of a lazily constructed file. Repeated calls reuse the cached identity.

### `read(offset?, length?, signal?): Promise<ArrayBuffer>`[​](#readoffset-length-signal-promisearraybuffer "Direct link to readoffset-length-signal-promisearraybuffer")

Reads exactly `length` bytes starting at `offset`. Both values must be non-negative safe integers, and the range must not extend past `size`. A zero-length read returns an empty buffer without an HTTP request after identity is known.

Each non-empty response is accepted only when all of the following are true:

* the status is `206`;
* when visible, `Content-Range` exactly matches the requested offsets and pinned object length;
* visible validators are consistent with the pinned identity; and
* the consumed response body contains exactly the requested number of bytes.

### `stat(): Promise<Stat>`[​](#stat-promisestat "Direct link to stat-promisestat")

Returns the pinned `size`, `bigsize`, and `isDirectory: false`. It discovers identity first when the file is lazy.

### `readSuffix(length, signal?): Promise<ArrayBuffer>`[​](#readsuffixlength-signal-promisearraybuffer "Direct link to readsuffixlength-signal-promisearraybuffer")

Reads up to `length` bytes ending at the last byte. For a lazy file, this sends a suffix range and requires a visible `Content-Range` response header to pin the identity. Once the size is known, it uses an ordinary exact range. Cross-origin suffix requests can require a CORS preflight.

### `getIdentitySnapshot(): HttpFileIdentity | null`[​](#getidentitysnapshot-httpfileidentity--null "Direct link to getidentitysnapshot-httpfileidentity--null")

Returns the frozen pinned `{byteLength, etag, lastModified}` object, or `null` before a lazy file has opened.

### `getTelemetry(): HttpFileTelemetry`[​](#gettelemetry-httpfiletelemetry "Direct link to gettelemetry-httpfiletelemetry")

Returns a frozen point-in-time snapshot:

```
type HttpFileTelemetry = {

  requestedBytes: number;

  downloadedBytes: number;

  requestCount: number;

  networkTimeMs: number;

  abortCount: number;

  errorCount: number;

};
```

The counters describe HTTP transfers made by this file, including merged ranges requested by a wrapper.

### `fetchRange(offset, length, signal?): Promise<Response>`[​](#fetchrangeoffset-length-signal-promiseresponse "Direct link to fetchrangeoffset-length-signal-promiseresponse")

Compatibility method for `ReadableFile` consumers that expect a `Response`. New code should prefer `read()`.

### `close(): Promise<void>`[​](#close-promisevoid "Direct link to close-promisevoid")

Prevents new operations. Active requests remain controlled by their per-operation or persistent abort signals.

## Scheduling reads[​](#scheduling-reads "Direct link to Scheduling reads")

Wrap an HTTP file in [ScheduledReadableFile](https://loaders.gl/next/docs/modules/core/loader-utils/api-reference/scheduled-readable-file.md) when nearby reads benefit from coalescing or when several files should share a concurrency budget. Direct HTTP file reads issue their exact ranges.

### Transport telemetry callback[​](#transport-telemetry-callback "Direct link to Transport telemetry callback")

`onTelemetry(snapshot)` receives cumulative transport counters after request completion or failure, including cancellations that finish after a caller stops waiting. Consumers mapping these snapshots to deltas should retain the last reported snapshot to avoid double counting concurrent reads. This is the hook used by Parquet's source telemetry adapter.

## Exact ranges without size discovery[​](#exact-ranges-without-size-discovery "Direct link to Exact ranges without size discovery")

`readRangeResponse(response, offset, length, signal?)` validates and consumes one exact range response for adapters that do not need total file size. It requires HTTP 206, checks visible Content-Range offsets and bounds, tolerates a CORS-hidden header, and rejects short or oversized bodies. It collects at most the requested number of bytes and cancels the reader on overflow, error or abort. Offsets may be bigint; lengths must be positive safe integers. It does not send requests, add headers or discover file size. HDF5 uses this primitive for chunk reads. Use `HttpFile` for file identity and validated HTTP reads.

### Strict response validation[​](#strict-response-validation "Direct link to Strict response validation")

With `consistency: 'strict'` and an explicitly supplied `lastModified` as the sole validator, the server must expose `Content-Range` on range responses. This lets the file verify the object length even when a replacement shares the original timestamp. A hidden range total fails the read without an additional request. Best-effort reads retain their CORS fallback.

Identity validation errors carry `code: 'HTTP_FILE_IDENTITY'`. Unexpected HTTP status errors carry the numeric `status`, including `416` for an unsatisfiable range.

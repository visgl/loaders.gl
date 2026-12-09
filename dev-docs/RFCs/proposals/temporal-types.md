# RFC: Temporal types across loaders and formats

Status: Draft proposal

## Motivation

An Iceberg equality delete can carry an Avro timestamp key for a row stored in Parquet. If one reader rounds to milliseconds, two distinct keys can match. If both retain microseconds but one interprets a local timestamp as UTC, identical counts can describe different things. An exact key needs both the count and its meaning. [Avro precision fix and motivating issue](https://github.com/visgl/loaders.gl/pull/4753)

Use the Arrow field to describe the temporal meaning, unit and timezone, and the Arrow buffers to carry exact values. A loader owns the interpretation of its source schema. Shared Arrow utilities own storage access and unit arithmetic. Applications choose how to present a value in JavaScript. These rules apply to individual records, whole tables, streamed batches and worker transport.

## Mapping source fields to Arrow

Select the field type from the declared schema before decoding rows, including for empty and all-null batches. Preserve the source unit. A writer uses the same mapping in reverse and checks whether the destination can represent the value. [Arrow schema](https://github.com/apache/arrow/blob/main/format/Schema.fbs) · [Avro logical types](https://avro.apache.org/docs/1.12.0/specification/#logical-types) · [Parquet logical types](https://parquet.apache.org/docs/file-format/types/logicaltypes/)

| Meaning | Examples in source formats | Proposed Arrow field |
| --- | --- | --- |
| Calendar date | Avro `date`, Parquet `DATE` | `DateDay` (Date32), signed days from 1970-01-01. Preserve an existing Arrow Date64 field and require a whole day when reading its millisecond count. |
| Time of day | Avro `time-millis` or `time-micros`, Parquet `TIME` | Time32 for seconds or milliseconds, Time64 for microseconds or nanoseconds. Validate the count against one day. Arrow time has no timezone slot. Preserve Parquet's UTC-adjustment flag in field metadata for a reversible write. |
| Instant | Avro `timestamp-{millis,micros,nanos}`, Parquet `TIMESTAMP` with `isAdjustedToUTC=true` | Timestamp in the declared unit with timezone `UTC`. Retain a declared timezone from an Arrow input. Stored counts already refer to the Unix epoch in UTC. |
| Local date and time | Avro `local-timestamp-{millis,micros,nanos}`, Parquet `TIMESTAMP` with `isAdjustedToUTC=false` | Timestamp in the declared unit with timezone unset. Interpret its calendar fields on a timezone-free timeline whose origin is local 1970-01-01 00:00. |
| Elapsed duration | Arrow Duration or a schema declaring elapsed ticks in a fixed unit | Duration in seconds, milliseconds, microseconds or nanoseconds. Preserve signed counts. |
| Calendar interval | Arrow intervals, Avro `duration`, Parquet `INTERVAL` | Preserve native Arrow interval units. Use the lossless struct mapping below for Avro and Parquet triples. Conversion to MonthDayNano scales the millisecond component to nanoseconds exactly. |

Avro and Parquet interval triples have unsigned 32-bit components. Arrow MonthDayNano has signed 32-bit months and days. For formats whose declared domain exceeds the Arrow type, use a struct of three Uint32 fields (`months`, `days`, `milliseconds`) with a logical-interval field annotation by default. This preserves the full domain and a stable schema across batches. An explicit target interval schema may request checked conversion to MonthDayNano. A native Arrow interval written back to either format must have nonnegative, representable components and integral milliseconds.

An Arrow IPC reader preserves the field it receives, including timezone, units and metadata. Schema conversion and worker serialization must carry those properties through reconstruction. For untyped CSV and JSON, temporal parsing requires a declared field or an explicit inference policy. A numeric trace clock measured from process start needs its origin before it can identify an instant. Legacy encodings such as Parquet INT96 need a documented adapter policy when timezone provenance is unavailable.

## JavaScript accessors

Arrow JS already exposes `vector.get(index)`. In the installed Arrow JS 21.2 implementation, timestamp reads produce `number` milliseconds, DateDay reads produce epoch milliseconds, and Time64 and Duration reads produce `bigint` ticks. A timestamp result can contain a fractional millisecond, and distinct stored microseconds can yield the same number. Keep this native behavior available. Writers, equality keys and lossless export should use the exact accessor below. [Arrow JS accessors](https://github.com/apache/arrow-js/blob/main/src/visitor/get.ts)

Proposed public API on `@loaders.gl/core/schema-utils`

```ts
type TimeUnitName = 'second' | 'millisecond' | 'microsecond' | 'nanosecond';

type TemporalValue =
  | {kind: 'date'; days: number}
  | {kind: 'time'; ticks: bigint; unit: TimeUnitName; adjustedToUTC?: boolean}
  | {kind: 'instant'; ticks: bigint; unit: TimeUnitName; timezone: string}
  | {kind: 'localDateTime'; ticks: bigint; unit: TimeUnitName}
  | {kind: 'duration'; ticks: bigint; unit: TimeUnitName}
  | {kind: 'interval'; months: number; days: number; nanoseconds: bigint};

declare function getTemporalValue(
  field: Field,
  vector: Vector,
  rowIndex: number
): TemporalValue | null;

declare function toJavaScriptDate(
  instant: Extract<TemporalValue, {kind: 'instant'}>,
  options?: {rounding?: 'reject' | 'floor' | 'trunc'}
): Date;
```

The field supplies metadata that a standalone vector cannot carry. The accessor validates the field and vector types, returns `null` for a null slot, and throws for an out-of-range index or incompatible field. Counts in 64-bit buffers go directly to `bigint`. Date64 day counts fit safely in a JS number after exact division. Interval components remain independent, including mixed signs where Arrow permits them.

```ts
// events is an Arrow table with a UTC timestamp in microseconds.
const field = events.schema.fields.find(field => field.name === 'eventTime')!;
const value = getTemporalValue(field, events.getChild('eventTime')!, 0);
if (value?.kind === 'instant') {
  // For -1n microsecond, floor gives 1969-12-31T23:59:59.999Z.
  const displayDate = toJavaScriptDate(value, {rounding: 'floor'});
  // Keep the original value for a writer or an exact comparison.
}
```

The default rounding policy rejects a remainder. Explicit floor and truncation differ before the epoch. Date conversion checks the JS Date range before constructing the object. A local date and time requires a caller-supplied zone and a policy for skipped or repeated wall-clock times before it can become an instant. A calendar date can be displayed directly as a date, and a clock time as hours, minutes, seconds and a fraction. Applications with JS Temporal can construct an Instant from exact epoch nanoseconds within its supported range. The base accessor requires only standard integer arithmetic.

## Reader, writer and comparison rules

- Keep format-specific annotations and schema resolution in the format module. For example, Avro chooses a union branch before converting the value. Its plain-long option applies to ordinary integer fields. The temporal mapping determines the representation of annotated fields.
- Put exact temporal leaf reads, construction from counts, and checked scaling in core schema utilities. Preserve Parquet's typed-buffer fast path. A bulk writer can resolve fields once per batch and pass raw counts to the same arithmetic without allocating a JS object per row.
- Traverse lists by offsets, maps by entries, and structs by their selected children. Respect parent validity, chunk boundaries and slices before reading a leaf. This prevents an Arrow list of timestamps from becoming an empty Avro array.
- Use integer multiplication for a finer target unit and checked division for a coarser one. Reject overflow and implicit loss of precision. Include the field path, source unit and target unit in conversion errors. Reject a change between instant and local semantics unless the caller supplies an explicit interpretation.
- Compare instants by exact counts converted to a common unit with unbounded bigint intermediates. A timezone used for display does not change the instant. Compare local timestamps only in their own semantic domain. A calendar month requires an anchor date before it can be compared with an elapsed duration.
- A target format may discard a named display zone even while preserving the instant. Document that loss in the writer's mapping. For Parquet time adjustment and the interval struct annotation, define shared metadata keys before exposing these representations and preserve them through Arrow IPC and workers.

## Binary data from the loader to the GPU

The handoff from loaders.gl is an Arrow RecordBatch with its schema, value buffers, validity bitmaps and child offsets. Avro and Parquet use the same downstream path once decoded. The application selects a column and gives its Arrow field and vector to luma.gl. GPU queries need exact temporal values. Rendering often needs only elapsed time within a visible window. Keep the exact column available for both uses, and materialize a display vector only when a layer requests one. This also lets JS picking use the exact accessor without transferring an entire GPU result back to the CPU.

### Existing luma.gl and deck.gl support

- luma.gl’s `convertArrowTemporalToGPUVector` accepts Arrow Date, Time, Timestamp and Duration scalars or a List of those types. It prepares `float32` or `vertex-list<float32>` values in source units and returns a field carrying the unit, origin and applicable timezone. Callers can supply an explicit origin. It supports WebGPU compute or CPU preparation from an Arrow vector. GPU-resident input requires WebGPU. Its current validation rejects nullable rows and nullable list elements. [Temporal vector implementation](https://github.com/visgl/luma.gl/blob/93e4ba91a4aa279b14416a9e79b63141f50e4194/modules/graph/src/arrow/vectors/arrow-temporal-gpu-vector.ts)
- luma.gl’s GPU Graph already binds named GPU inputs, compiles operations and exposes selected results. Its Arrow table adapter accepts field paths and retains record batch structure. Those are the integration points for the proposed temporal operations below. [GPU Graph API](https://github.com/visgl/luma.gl/blob/93e4ba91a4aa279b14416a9e79b63141f50e4194/docs/packages/graph/api/gpu-graph.md) · [Arrow table adapters](https://github.com/visgl/luma.gl/blob/93e4ba91a4aa279b14416a9e79b63141f50e4194/modules/graph/src/arrow/gpu/arrow-gpu-table-adapters.ts)
- deck.gl’s TripsLayer consumes one Float32 timestamp per path vertex. The proposed WebGPU ArrowTripsLayer accepts an aligned timestamp column, and the Arrow line example already calls luma.gl’s temporal converter for its attribute path. These give us a binary integration target and a conventional layer to test against. [TripsLayer](https://github.com/visgl/deck.gl/blob/97b69e7ddbba7cfc5484eb018fd6d50647ba46b6/docs/api-reference/geo-layers/trips-layer.md) · [ArrowTripsLayer](https://github.com/visgl/deck.gl/blob/97b69e7ddbba7cfc5484eb018fd6d50647ba46b6/modules/proposals/src/layers/arrow-trips-layer.ts) · [Arrow line example](https://github.com/visgl/deck.gl/blob/97b69e7ddbba7cfc5484eb018fd6d50647ba46b6/examples-v10/proposals/shared/arrow/arrow-lines/arrow-line-renderer.ts)

### Proposed GPU Graph operations

Begin with an exact half-open time range filter. Bind a batch of temporal values, its validity and two exact bounds. Produce a selection mask or source-row indices that another graph operation or a layer can consume. Compile once for a field layout and rebind batches and bounds. Use the same comparison primitive later for sorting and joining, with explicit null ordering for sorts and null-key handling for joins.

| Arrow input | Proposed physical GPU view | Operation |
| --- | --- | --- |
| Date32, Time32 | One signed 32-bit lane per value | Validate the semantic kind and compare counts in a common unit. |
| Date64, Time64, Timestamp, Duration | Two 32-bit lanes per signed count, low word first | Equality compares both words. Ordering compares high words as signed, then low words as unsigned. Encode query bounds identically. |
| Interval or logical interval struct | Separate month, day and sub-day components | Support component access and equality. Ordering by elapsed time requires a calendar anchor. |
| List of temporal values | Parent offsets and validity plus child values and validity | Select or project leaves while retaining their parent and vertex indices. |

Carry the logical field alongside the physical binding. Two lanes alone cannot distinguish instants from local timestamps. Normalize compatible units exactly before comparison, with range checks. If a GPU operation lacks a lossless conversion, evaluate it against the original Arrow data using integer arithmetic on the CPU. Upload only the resulting indices or derived attributes. A null fails the range predicate. Apply slice offsets once to each buffer and account for ancestor validity before evaluating a leaf.

Reuse an uploaded batch across graph passes and frames. Keep graph intermediates on the device and pass a retained output to rendering on the same device when its binding usage and layout permit. The producer owns its inputs and the consumer holds the output for the lifetime of the draw. Follow luma.gl’s existing ownership and destruction APIs when a batch is evicted or a layer is finalized. Device upload, repacking, and CPU fallback are explicit costs.

### Proposed deck.gl rendering contract

For a trip with a `List<TimestampMicrosecond(UTC)>` field, select one exact playback origin for the layer and reuse it across batches, tiles and appended data. Pass that origin into the luma.gl converter. Subtract it in integer arithmetic before producing Float32 vertex time. Express `currentTime` relative to the same origin and in the same unit. `trailLength` is a duration and needs only unit conversion. Advancing the clock updates a uniform. Changing the origin requires updating both the attributes and the uniform for the same draw.

For example, with origin `9007199254740992n` microseconds, adjacent stored counts at the origin and one tick later produce vertex times `0` and `1`. Float32 represents every integer offset through 2²⁴ ticks. At microsecond precision this covers about 16.8 seconds on either side of the origin. Select a coarser display unit only when the resulting Float32 spacing meets the layer’s declared error tolerance. For wider spans that require finer resolution, partition draws around nearer origins or use the exact GPU range predicate. Keep the draw origin available for each partition.

Bind prepared buffers through the layer’s supported binary attributes or storage bindings. For paths, preserve vertex offsets and verify that each timestamp list has the same length as its geometry. Until the converter accepts validity, the adapter can omit null paths and split a path at missing timestamps while applying identical splits to geometry. Keep source batch, row and vertex indices so picking retrieves the original time via `getTemporalValue`. A null event must never render at the origin. For scalar events, use the graph selection for exact time filtering and a derived Float32 attribute only for display effects such as fading. On backends without the graph operation, apply the same predicate to Arrow on the CPU and supply ordinary binary layer attributes.

## Adoption and compatibility

1. Add the exact accessor and checked arithmetic in core, and extend the loaders.gl schema conversion to round-trip timestamp timezones. Keep the helpers in the opt-in schema utility entry point. The existing schema converter already distinguishes timestamp units. [Schema conversion implementation](../../../modules/core/src/schema-utils/lib/schema/convert-arrow-schema.ts)
2. Use Avro and Parquet as the first pair. Start with microsecond instants and local timestamps. Make AvroWriter consume exact counts through nullable fields, lists, records, maps and supported unions. Verify both Parquet scalar and nested paths. [Avro PR](https://github.com/visgl/loaders.gl/pull/4753) · [Parquet Arrow reader](../../../modules/tables/src/parquet/lib/parsers/parse-parquet-to-arrow-js.ts)
3. Audit other schema-bearing loaders against the mapping, then add opt-in temporal schemas to text formats where useful. Document changes in field types, inferred schemas and JS row values per loader. Treat changes to existing default output as public API changes and schedule them for a compatible release. The exact accessor can ship independently.
4. In luma.gl, add conformance tests for the existing relative-time converter, then implement the exact GPU Graph range predicate and validity handling. In deck.gl, integrate the shared-origin contract with the proposed ArrowTripsLayer and the binary attribute path. A loaders.gl format module needs no dependency on either renderer.

## Acceptance criteria

- Decode independent Avro and Parquet fixtures containing the same instants at `-1`, `9007199254740992` and `9007199254740993` microseconds. Require matching Arrow type, unit, timezone and exact counts. An equality delete for the last value must retain its neighbor. Repeat with timezone-free local timestamps and verify their distinct field semantics.
- Round-trip through each supported writer, Arrow IPC and worker transport. Compare field metadata, validity and exact values. Include a nullable nested list or map, a sliced chunk with a nonzero offset, and an all-null first batch.
- Test conversion arithmetic once in core at signed limits, pre-epoch rounding boundaries and the JS Date range. Include a narrowing conversion with a remainder, an overflowing upscale, a time at the day boundary and interval components above signed 32-bit range. Keep per-format tests focused on each adapter's interpretation and public entry point.
- Run the same half-open range query on CPU Arrow and WebGPU across adjacent ticks above 2⁵³, negative counts crossing a low-word rollover, nulls, and sliced multi-batch input. Require identical source-row selections. Verify that a local timestamp bound is rejected for an instant field.
- Render a two-batch trip spanning a playback origin with both the WebGPU storage path and the CPU-prepared binary attribute path. Verify aligned vertices, matching visibility at both trail boundaries and the specified display error. Append a third batch without shifting earlier vertices. Pick a visible vertex and recover its exact original tick. Include a missing timestamp between valid vertices and verify the gap in the trail.

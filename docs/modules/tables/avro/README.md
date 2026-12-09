---
title: Avro module
---

# Apache Avro

`@loaders.gl/tables/avro` reads Apache Avro records into Arrow tables and writes Arrow
tables as Avro Object Container Files (OCF).

## Installation and usage

```bash
npm install @loaders.gl/tables @loaders.gl/core
```

```typescript
import {load, encode} from '@loaders.gl/core';
import {AvroLoader} from '@loaders.gl/tables/avro';
import {AvroWriter} from '@loaders.gl/tables/avro/bundled';

const table = await load('records.avro', AvroLoader);
const bytes = await encode(table, AvroWriter);
```

`load` returns an Apache Arrow `Table`, and `loadInBatches` yields Apache Arrow
`RecordBatch` objects.

Avro binary fields without a recognized logical type use Arrow `Binary` for
`bytes` and `FixedSizeBinary` for `fixed`. Each value retains its own length,
including empty byte arrays and nullable values. These types also apply inside
records, arrays, and maps.

Avro `timestamp-millis`, `timestamp-micros` and `timestamp-nanos` values are instants. They use
an Arrow timestamp in the same unit with timezone `UTC`, such as `Timestamp<MICROSECOND, UTC>`.
`local-timestamp-millis`, `local-timestamp-micros` and `local-timestamp-nanos` values use an Arrow
timestamp in the same unit without a timezone. The schema picks the type, so empty and all-null
columns have it too. Every timestamp keeps its exact stored count, whatever the `longType`. Avro
`date` values use `Timestamp<MILLISECOND>`.

`AvroWriter` converts every Arrow timestamp, including those in struct, map and list columns, to
the unit of the Avro timestamp type in the schema. It throws when a conversion would lose
precision or overflow an Avro long, naming the field path and both units. It also throws when a
timestamp with a timezone is written to a `local-timestamp-*` type. A timestamp without a timezone
may be written to a `timestamp-*` type, which reads back with timezone `UTC`. In a union with
several non-null branches, the Arrow type picks the branch: `array` for lists, `map` for maps,
`record` for structs, and for timestamps a branch of the same kind (`timestamp-*` with a timezone,
`local-timestamp-*` without one, falling back to `timestamp-*`), preferring the same unit, then a
finer one.

Without a schema, a timestamp with a timezone is written as `timestamp-*` and one without as
`local-timestamp-*`, in the same unit. Avro has no seconds type, so seconds are written as exact
milliseconds. Avro also has no timezone name, so a timestamp in a named timezone such as
`America/New_York` reads back with timezone `UTC` at the same instant.

## Loader options

Pass these options inside `avro`:

| Option | Description |
| --- | --- |
| `shape` | `'arrow'` |
| `encoding` | `'auto'` detects OCF and single-object encoding; `'raw'` requires an external schema. |
| `schema` | External Avro schema for raw datum or single-object input. |
| `readerSchema` | Reader schema for projection and compatible schema evolution. |
| `longType` | `'number'` by default; use `'bigint'` to preserve large 64-bit integer values. |
| `batchSize` | Maximum rows per batch. |
| `blockIndices` | Optional zero-based OCF block selection. |

For standalone `.avsc` schema parsing, import `AvroSchemaLoaderWithParser` from
`@loaders.gl/tables/avro` and pass it to `load` or `parse`.
The package-root `AvroSchemaLoader` contains metadata only.

See [table representations](/docs/specifications/category-table) and
[streaming loaders](/docs/developer-guide/using-streaming-loaders).

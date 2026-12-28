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

`AvroWriter` writes an Arrow timestamp column as its stored counts when the field's Avro timestamp
type has the same unit, so a table read by `AvroLoader` writes back exactly with the schema it was
read with.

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

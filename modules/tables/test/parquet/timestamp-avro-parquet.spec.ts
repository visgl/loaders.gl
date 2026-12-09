// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import * as arrow from 'apache-arrow';
import {createDataSource, encode, isBrowser, parse} from '@loaders.gl/core';
import {AvroLoaderWithParser} from '@loaders.gl/tables/avro/bundled';
import {ParquetLoader, ParquetSource, ParquetWriter} from '@loaders.gl/tables/parquet/bundled';
import {parseAvro} from '../../src/avro/lib/parsers/parse-avro';
import {
  TIMESTAMP_COUNTS,
  describeTimestampType,
  encodeAvroLongFixture,
  encodeParquetFixture,
  getTimestampCounts,
  makeTimestampVector,
  nullableAvroLong,
  parquetTimestampMicros
} from '../timestamp-fixtures';

/** Avro fixture: an instant column and a local column holding the same counts. */
function encodeAvroTimestamps(): ArrayBuffer {
  return encodeAvroLongFixture(
    [
      {name: 'instant', type: nullableAvroLong('timestamp-micros')},
      {name: 'local', type: nullableAvroLong('local-timestamp-micros')}
    ],
    TIMESTAMP_COUNTS.map(value => [value, value])
  );
}

/** Parquet fixture with the same columns, plus nested timestamps. */
function encodeParquetTimestamps(): Promise<ArrayBuffer> {
  return encodeParquetFixture(
    {
      instant: parquetTimestampMicros(true),
      local: parquetTimestampMicros(false),
      list: {
        optional: true,
        logicalType: {type: 'LIST'},
        fields: {list: {repeated: true, fields: {element: parquetTimestampMicros(true)}}}
      },
      map: {
        optional: true,
        logicalType: {type: 'MAP'},
        fields: {
          key_value: {
            repeated: true,
            fields: {key: {type: 'UTF8'}, value: parquetTimestampMicros(false)}
          }
        }
      },
      record: {optional: true, fields: {time: parquetTimestampMicros(true)}}
    } as never,
    [
      {
        instant: -1n,
        local: -1n,
        list: [-1n, 9_007_199_254_740_993n],
        map: new Map([['a', 9_007_199_254_740_993n]]),
        record: {time: 9_007_199_254_740_993n}
      },
      {
        instant: 9_007_199_254_740_992n,
        local: 9_007_199_254_740_992n,
        list: [null, 9_007_199_254_740_992n],
        map: new Map([['b', null]]),
        record: {time: null}
      },
      {
        instant: 9_007_199_254_740_993n,
        local: 9_007_199_254_740_993n,
        list: null,
        map: null,
        record: null
      },
      {instant: null, local: null, list: [], map: new Map(), record: {time: -1n}}
    ]
  );
}

/** Reads every batch of a Parquet source into one Arrow table. */
async function readParquetSource(
  source: ParquetSource,
  options: Parameters<ParquetSource['read']>[0] = {}
): Promise<arrow.Table> {
  const batches: arrow.RecordBatch[] = [];
  for await (const batch of source.read(options)) batches.push(batch);
  return new arrow.Table(batches);
}

/** Checks that the instant and local columns hold the fixture counts with their semantics. */
function expectInstantAndLocal(table: arrow.Table, counts = TIMESTAMP_COUNTS): void {
  // Arrow IPC, used by worker transport, rebuilds the base Timestamp class.
  expect(arrow.DataType.isTimestamp(table.getChild('instant')?.type)).toBe(true);
  expect(describeTimestampType(table.getChild('instant')?.type)).toBe('MICROSECOND UTC');
  expect(describeTimestampType(table.getChild('local')?.type)).toBe('MICROSECOND no timezone');
  expect(getTimestampCounts(table.getChild('instant'))).toEqual(counts);
  expect(getTimestampCounts(table.getChild('local'))).toEqual(counts);
}

/** Checks nested Parquet timestamps by their stored counts. */
function expectNestedCounts(table: arrow.Table): void {
  const list = table.getChild('list')!;
  expect(describeTimestampType((list.type as arrow.List).valueType)).toBe('MICROSECOND UTC');
  expect(
    list.data.flatMap(data =>
      Array.from({length: data.length}, (_, row) => {
        if (!data.getValid(row)) return null;
        const items = data.children[0];
        const values: (bigint | null)[] = [];
        for (let index = data.valueOffsets[row]; index < data.valueOffsets[row + 1]; index++) {
          values.push(items.getValid(index) ? (items.values[index] as bigint) : null);
        }
        return values;
      })
    )
  ).toEqual([[-1n, 9_007_199_254_740_993n], [null, 9_007_199_254_740_992n], null, []]);

  const mapType = table.getChild('map')!.type as arrow.Map_;
  expect(describeTimestampType(mapType.valueType)).toBe('MICROSECOND no timezone');
  // Batches may share one entries child, so read only the entries their offsets select.
  const mapValues = table.getChild('map')!.data.flatMap(data => {
    const values = data.children[0].children[1];
    const start = data.valueOffsets[0];
    return Array.from({length: data.valueOffsets[data.length] - start}, (_, index) =>
      values.getValid(start + index) ? (values.values[start + index] as bigint) : null
    );
  });
  expect(mapValues).toEqual([9_007_199_254_740_993n, null]);

  const record = table.getChild('record')!;
  expect(describeTimestampType(record.getChild('time')?.type)).toBe('MICROSECOND UTC');
  expect(getTimestampCounts(record.getChild('time'))).toEqual([
    9_007_199_254_740_993n,
    null,
    null,
    -1n
  ]);
}

test('Avro and Parquet read instant and local microseconds as the same Arrow types', async () => {
  const avroBytes = encodeAvroTimestamps();
  const parquetBytes = await encodeParquetTimestamps();

  const avroTables = [
    await parseAvro(avroBytes),
    await parseAvro(avroBytes, {longType: 'bigint'}),
    (await parse(avroBytes, AvroLoaderWithParser, {core: {worker: false}})) as arrow.Table
  ];
  const parquetTable = (await parse(parquetBytes, ParquetLoader, {
    core: {worker: false},
    parquet: {shape: 'arrow'}
  })) as arrow.Table;
  const sourceTable = await readParquetSource(
    new ParquetSource(new Blob([parquetBytes]), {core: {worker: false}} as never)
  );

  for (const table of [...avroTables, parquetTable, sourceTable]) {
    expectInstantAndLocal(table);
  }
  // Same Arrow type, including its unit and timezone, from both formats.
  for (const name of ['instant', 'local']) {
    expect(String(parquetTable.getChild(name)!.type)).toBe(
      String(avroTables[0].getChild(name)!.type)
    );
  }
});

test('Parquet keeps exact timestamp counts inside lists, maps and structs', async () => {
  const bytes = await encodeParquetTimestamps();
  for (const parquet of [{}, {batchSize: 2}]) {
    const table = (await parse(bytes, ParquetLoader, {
      core: {worker: false},
      parquet: {shape: 'arrow', ...parquet}
    })) as arrow.Table;
    expectNestedCounts(table);
  }
  const sourceTable = await readParquetSource(
    new ParquetSource(new Blob([bytes]), {core: {worker: false}} as never)
  );
  expectInstantAndLocal(sourceTable);
  expectNestedCounts(sourceTable);
});

test('ParquetSource timestamp predicates compare dates and return exact counts', async () => {
  const source = new ParquetSource(new Blob([await encodeParquetTimestamps()]), {
    core: {worker: false}
  } as never);
  const table = await readParquetSource(source, {
    columns: ['instant', 'local'],
    predicate: {op: '>', args: [{property: 'instant'}, new Date(0)]}
  });
  expectInstantAndLocal(table, [9_007_199_254_740_992n, 9_007_199_254_740_993n]);
});

test('ParquetSource workers keep timestamp timezones and counts', async () => {
  if (!isBrowser) return;
  const source = (await createDataSource(
    new Blob([await encodeParquetTimestamps()]),
    ParquetLoader,
    {core: {worker: true, reuseWorkers: false, _workerType: 'test'}}
  )) as ParquetSource;
  try {
    const table = await readParquetSource(source);
    expectInstantAndLocal(table);
    expectNestedCounts(table);
  } finally {
    await source.close();
  }
});

test('ParquetWriter writes instants as UTC-adjusted, local timestamps as local, seconds as millis', async () => {
  // ParquetWriter builds rows with Vector.get(), which returns epoch milliseconds, so this uses
  // millisecond columns, whose counts that path writes exactly.
  const counts = [-1n, 1_700_000_000_123n, null];
  const table = new arrow.Table({
    instant: makeTimestampVector(counts, new arrow.TimestampMillisecond('UTC')),
    local: makeTimestampVector(counts, new arrow.TimestampMillisecond()),
    seconds: makeTimestampVector([-1n, 1_700_000_000n, null], new arrow.TimestampSecond('UTC'))
  });
  const output = (await parse(await encode(table, ParquetWriter, {worker: false}), ParquetLoader, {
    core: {worker: false},
    parquet: {shape: 'arrow'}
  })) as arrow.Table;
  expect(describeTimestampType(output.getChild('instant')?.type)).toBe('MILLISECOND UTC');
  expect(describeTimestampType(output.getChild('local')?.type)).toBe('MILLISECOND no timezone');
  expect(getTimestampCounts(output.getChild('instant'))).toEqual(counts);
  expect(getTimestampCounts(output.getChild('local'))).toEqual(counts);
  // Parquet has no seconds unit, so seconds widen exactly to milliseconds.
  expect(describeTimestampType(output.getChild('seconds')?.type)).toBe('MILLISECOND UTC');
  expect(getTimestampCounts(output.getChild('seconds'))).toEqual([-1_000n, 1_700_000_000_000n, null]);
});

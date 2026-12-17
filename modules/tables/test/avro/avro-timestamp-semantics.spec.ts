// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {parseAvro, parseAvroInBatches} from '../../src/avro/lib/parsers/parse-avro';
import {
  TIMESTAMP_COUNTS,
  describeTimestampType,
  encodeAvroLongFixture,
  getTimestampCounts,
  nullableAvroLong
} from '../timestamp-fixtures';

/** Avro fields for one instant and one local microsecond timestamp. */
const INSTANT_FIELDS = [
  {name: 'instant', type: nullableAvroLong('timestamp-micros')},
  {name: 'local', type: nullableAvroLong('local-timestamp-micros')}
];

/** Reads every batch of an Avro file. */
async function readBatches(bytes: ArrayBuffer, batchSize: number): Promise<arrow.Table[]> {
  const batches: arrow.Table[] = [];
  for await (const batch of parseAvroInBatches(bytes, batchSize)) batches.push(batch);
  return batches;
}

test('Avro chooses timestamp types from the schema, even for empty and all-null files', async () => {
  const files = {
    values: encodeAvroLongFixture(
      INSTANT_FIELDS,
      TIMESTAMP_COUNTS.map(value => [value, value])
    ),
    empty: encodeAvroLongFixture(INSTANT_FIELDS, []),
    allNull: encodeAvroLongFixture(INSTANT_FIELDS, [
      [null, null],
      [null, null]
    ])
  };
  for (const [name, bytes] of Object.entries(files)) {
    const table = await parseAvro(bytes);
    expect(`${name}: ${describeTimestampType(table.getChild('instant')?.type)}`).toBe(
      `${name}: MICROSECOND UTC`
    );
    expect(`${name}: ${describeTimestampType(table.getChild('local')?.type)}`).toBe(
      `${name}: MICROSECOND no timezone`
    );
  }
  const values = await parseAvro(files.values);
  expect(getTimestampCounts(values.getChild('instant'))).toEqual(TIMESTAMP_COUNTS);
  expect(getTimestampCounts(values.getChild('local'))).toEqual(TIMESTAMP_COUNTS);
});

test('Avro keeps timestamp types when the first batch is all null', async () => {
  const counts = [null, null, ...TIMESTAMP_COUNTS];
  const batches = await readBatches(
    encodeAvroLongFixture(
      INSTANT_FIELDS,
      counts.map(value => [value, value])
    ),
    2
  );
  expect(batches.map(batch => describeTimestampType(batch.getChild('instant')?.type))).toEqual(
    batches.map(() => 'MICROSECOND UTC')
  );
  expect(batches.map(batch => describeTimestampType(batch.getChild('local')?.type))).toEqual(
    batches.map(() => 'MICROSECOND no timezone')
  );
  expect(batches.flatMap(batch => getTimestampCounts(batch.getChild('instant')))).toEqual(counts);
});

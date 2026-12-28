// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import {expect, test} from 'vitest';
import {
  getTimestampStorageType,
  viewTimestampStorageData
} from '../../src/lib/arrow-timestamp-storage';

test('getTimestampStorageType replaces nested timestamps and keeps field properties', () => {
  const metadata = new Map([['source', 'avro']]);
  const type = new arrow.FixedSizeList(
    2,
    new arrow.Field('item', new arrow.TimestampMicrosecond('UTC'), false, metadata)
  );
  const storageType = getTimestampStorageType(type);
  expect(String(storageType)).toBe(
    String(new arrow.FixedSizeList(2, new arrow.Field('item', new arrow.Int64())))
  );
  expect(storageType.children[0].nullable).toBe(false);
  expect(storageType.children[0].metadata).toEqual(metadata);

  const unchanged = new arrow.FixedSizeList(2, new arrow.Field('item', new arrow.Int32()));
  expect(getTimestampStorageType(unchanged)).toBe(unchanged);
});

test('viewTimestampStorageData views fixed-size list storage as exact timestamps', () => {
  const type = new arrow.FixedSizeList(
    2,
    new arrow.Field('item', new arrow.TimestampMicrosecond('UTC'), true)
  );
  const storage = arrow.vectorFromArray(
    [
      [-1n, 9_007_199_254_740_993n],
      [9_007_199_254_740_992n, 0n]
    ],
    getTimestampStorageType(type)
  ).data[0];
  const data = viewTimestampStorageData(storage, type);
  expect(data.type).toBe(type);
  expect(String(data.children[0].type)).toBe('Timestamp<MICROSECOND, UTC>');
  expect(Array.from(data.children[0].values as BigInt64Array).slice(0, 4)).toEqual([
    -1n,
    9_007_199_254_740_993n,
    9_007_199_254_740_992n,
    0n
  ]);
  // Data that already has the type is returned unchanged.
  expect(viewTimestampStorageData(data, type)).toBe(data);
});

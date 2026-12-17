// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {I3SMeshStatistics} from '../apps/tile-converter/src/v5/i3s-mesh-statistics';

test('I3S layer statistics skip nulls and shared rows without losing empty categories', () => {
  const statistics = new I3SMeshStatistics();
  statistics.add('category', ['building', null, '']);
  statistics.add('category', ['building', 'building'], new Uint8Array([0, 1]));
  expect(statistics.get('category')).toEqual({
    count: 3,
    totalValuesCount: 3,
    mostFrequentValues: [
      {value: 'building', count: 2},
      {value: '', count: 1}
    ]
  });
});

test('I3S layer statistics keep accurate summary values when exact category counts exceed the budget', () => {
  const statistics = new I3SMeshStatistics();
  statistics.add(
    'values',
    Array.from({length: 65}, (_, index) => index)
  );
  statistics.add('values', [65, 66]);
  expect(statistics.get('values')).toMatchObject({count: 67, min: 0, max: 66, sum: 2211});
  expect(statistics.get('values').avg).toBeCloseTo(33);
  expect(statistics.get('values').mostFrequentValues).toBeUndefined();

  statistics.add('labels', ['normal', 'x'.repeat(128 * 1024)]);
  expect(statistics.get('labels')).toEqual({count: 2, totalValuesCount: 2});
});

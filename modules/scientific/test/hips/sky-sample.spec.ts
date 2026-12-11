// SPDX-License-Identifier: MIT
import {expect, test} from 'vitest';
import {tableFromArrays} from 'apache-arrow';
import {SkySample} from '../../../../examples/website/celestial/sky-sample';

test('caps Gaia stars after clipping across the RA seam and later batches', () => {
  const sample = new SkySample(0, 0, 2, 1, 1500);
  const ra = new Float64Array(4096).fill(180);
  const dec = new Float64Array(4096);
  sample.add(tableFromArrays({ra, dec}).batches[0]);
  expect(sample.points).toHaveLength(0);
  ra.fill(359.75);
  dec[0] = 10;
  sample.add(tableFromArrays({ra, dec}).batches[0]);
  expect(sample.points).toHaveLength(1500);
  expect(
    sample.points.every(([longitude, latitude]) => longitude === 359.75 && latitude === 0)
  ).toBe(true);
});

import {countStars} from '../../../../examples/website/celestial/density';
import type {SkyObject} from '../../../../examples/website/celestial/catalog';

test('density bins count each in-frame star exactly once in each projection', () => {
  const stars = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 100],
    [0, 0, 20000]
  ].map(position => ({position}) as SkyObject);
  for (const edgeOn of [false, true]) {
    const {bins, total, maximum} = countStars(stars, edgeOn);
    expect(total).toBe(3);
    expect(maximum).toBe(2);
    expect(bins.reduce((sum, value) => sum + value, 0)).toBe(total);
    expect(bins.filter(Boolean)).toHaveLength(2);
  }
});

// SPDX-License-Identifier: MIT
import {expect, test} from 'vitest';
import {tableFromArrays} from 'apache-arrow';
import {SkySample} from '../../../../examples/website/celestial/sky-sample';
import {countStars} from '../../../../examples/website/celestial/density';
import type {SkyObject} from '../../../../examples/website/celestial/catalog';
import {getHiPSTile} from '../../src/hips';
import {
  coversSkyField,
  coversPartition,
  padSkyField
} from '../../../../examples/website/celestial/sky-coverage';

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

test('Gaia Sky reuses nearby fields across RA zero but rejects stale coverage and finer zooms', () => {
  const field = padSkyField([359, 0, 20, 0.75]);
  expect(coversSkyField(field, [1, 0, 20.000000000000004, 0.75])).toBe(true);
  expect(coversSkyField(field, [15, 0, 20, 0.75])).toBe(false);
  expect(coversSkyField(field, [359, 0, 5, 0.75])).toBe(false);
  expect(coversSkyField(field, [359, 0, 20, 1.5])).toBe(false);
  expect(coversSkyField(field, [179, 0, 20, 0.75])).toBe(false);
});

test('Gaia Sky distinguishes complete HATS cells from clipped edge samples', () => {
  const {pixel} = getHiPSTile(7, 266, -29);
  const url = `/Norder=7/Dir=0/Npix=${pixel}.parquet`;
  expect(coversPartition(url, [266, -29, 20, 1])).toBe(true);
  expect(coversPartition(url, [266, -29, 0.01, 1])).toBe(false);
});

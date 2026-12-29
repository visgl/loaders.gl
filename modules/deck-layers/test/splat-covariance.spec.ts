// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {getCovarianceEllipseAxes} from '../src/splat/splat-covariance';

test('getCovarianceEllipseAxes keeps the major axis of a near-diagonal covariance', () => {
  // In Float64, the largest eigenvalue of this matrix rounds to a value other than covariance00.
  const {axis0} = getCovarianceEllipseAxes(6.065290771386333, 0, 2.9882870320825354);
  expect(Math.abs(axis0[0])).toBeCloseTo(Math.sqrt(6.065290771386333), 12);
  expect(Math.abs(axis0[1])).toBeLessThan(1e-12);
});

test('getCovarianceEllipseAxes gives axes that reconstruct near-diagonal covariances', () => {
  let maximumError = 0;
  for (let index = 0; index < 2000; index++) {
    const major = 1 + ((index * 7919) % 1000) / 10;
    const minor = major * (0.05 + (((index * 104729) % 997) / 997) * 0.9);
    const covariance01 = (((index % 7) - 3) * major * 1e-15) / 3;
    for (const [covariance00, covariance11] of [
      [major, minor],
      [minor, major]
    ]) {
      const {axis0, axis1} = getCovarianceEllipseAxes(covariance00, covariance01, covariance11);
      maximumError = Math.max(
        maximumError,
        Math.abs(axis0[0] ** 2 + axis1[0] ** 2 - covariance00) / major,
        Math.abs(axis0[0] * axis0[1] + axis1[0] * axis1[1] - covariance01) / major,
        Math.abs(axis0[1] ** 2 + axis1[1] ** 2 - covariance11) / major
      );
    }
  }
  expect(maximumError).toBeLessThan(1e-9);
});

test('getCovarianceEllipseAxes handles rotated and circular covariances', () => {
  const rotated = getCovarianceEllipseAxes(5, 3, 5);
  expect(rotated.axis0[0] / rotated.axis0[1]).toBeCloseTo(1, 12);
  expect(rotated.maxAxisPixels).toBeCloseTo(Math.sqrt(8), 12);
  expect(getCovarianceEllipseAxes(4, 0, 4)).toMatchObject({axis0: [2, 0], maxAxisPixels: 2});
});

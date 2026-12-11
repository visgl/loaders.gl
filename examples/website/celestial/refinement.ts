// SPDX-License-Identifier: MIT
import {getHiPSTile, getHiPSTileCorners} from '@loaders.gl/scientific/hips';
import type {SkyObject} from './catalog';

/** Feather the boundary of occupied cells, sharing corner weights across partition seams. */
export function coverageWeights(
  stars: Pick<SkyObject, 'rightAscension' | 'declination'>[],
  order: number
) {
  const corners = new Map<number, string[]>();
  const coverage = new Map<string, number>();
  const pixels = stars.map((star) => {
    const {pixel} = getHiPSTile(order + 6, star.rightAscension, star.declination);
    const parent = Math.floor(pixel / 4096);
    if (!corners.has(parent)) {
      const keys = getHiPSTileCorners({order, pixel: parent}).map(([longitude, latitude]) => {
        const key =
          (Math.abs(latitude) === 90 ? 0 : Math.round(longitude * 1e6) % 360000000) +
          ':' +
          Math.round(latitude * 1e6);
        coverage.set(key, (coverage.get(key) || 0) + 1);
        return key;
      });
      corners.set(parent, keys);
    }
    return pixel;
  });
  return pixels.map((pixel) => {
    let horizontal = 0.5,
      vertical = 0.5;
    for (let bit = 0; bit < 6; bit++) {
      horizontal += ((pixel >> (2 * bit)) & 1) << bit;
      vertical += ((pixel >> (2 * bit + 1)) & 1) << bit;
    }
    horizontal /= 64;
    vertical /= 64;
    const [a, b, c, d] = corners
      .get(Math.floor(pixel / 4096))!
      .map((key) => ((coverage.get(key) || 1) - 1) / 3);
    const weight =
      (a * (1 - horizontal) + b * horizontal) * (1 - vertical) +
      (d * (1 - horizontal) + c * horizontal) * vertical;
    return Math.round(255 * (0.14 + 0.86 * weight));
  });
}

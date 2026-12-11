// SPDX-License-Identifier: MIT
import {describe, expect, test, vi} from 'vitest';
import {getHiPSTile, getHiPSTileCorners, HiPSImageSource} from '../../src/hips';

describe('HiPS NESTED addressing', () => {
  test.each([
    [0, 0, 4],
    [90, 0, 5],
    [180, 0, 6],
    [-90, 0, 7],
    [45, 90, 0],
    [315, -90, 11]
  ])('locates base face at %i, %i', (longitude, latitude, pixel) => {
    expect(getHiPSTile(0, longitude, latitude)).toEqual({order: 0, pixel});
  });
  test('resolves the first polar ring at order 24', () => {
    const north = 4 ** 24 - 1;
    const south = 8 * 4 ** 24;
    expect(getHiPSTileCorners({order: 24, pixel: north})[1][1]).toBeCloseTo(89.99999721158694, 11);
    expect(getHiPSTileCorners({order: 24, pixel: south})[1][1]).toBeCloseTo(-89.99999721158694, 11);
    expect(getHiPSTile(24, 0, 89.9999972).pixel).not.toBe(north);
    expect(getHiPSTile(24, 0, -89.9999972).pixel).not.toBe(south);
  });
  test('retains ancestry at high orders, across the seam and near the poles', () => {
    for (const [longitude, latitude] of [
      [-0.1, 0],
      [12, 89.9],
      [200, -84],
      [95, -20],
      [10.685, 41.269]
    ]) {
      const child = getHiPSTile(24, longitude, latitude);
      expect(Math.floor(child.pixel / 4 ** 16)).toBe(getHiPSTile(8, longitude, latitude).pixel);
    }
    const corners = getHiPSTileCorners({order: 0, pixel: 4});
    expect(corners[0][1]).toBeCloseTo(-41.810315);
    expect(corners[1]).toEqual([45, 0]);
    expect(corners[3]).toEqual([315, 0]);
    expect(() => getHiPSTile(25, 0, 0)).toThrow();
    expect(() => getHiPSTile(1, 0, 91)).toThrow();
    expect(() => getHiPSTileCorners({order: 1, pixel: 48})).toThrow();
  });
});

test('reads survey properties, addresses directory buckets, and handles missing tiles', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        '# header\ndataproduct_type=image\nhips_frame = equatorial\nhips_tile_format=fits jpeg\nhips_order=9\nhips_tile_width=512\nmoc_sky_fraction=1\nobs_title=A=B'
      )
    )
    .mockResolvedValueOnce(new Response('tile'))
    .mockResolvedValueOnce(new Response(null, {status: 404}));
  const source = new HiPSImageSource('https://survey.test////', {core: {fetch}});
  const metadata = await source.getMetadata();
  expect(metadata).toEqual({
    title: 'A=B',
    frame: 'equatorial',
    extension: 'jpg',
    minOrder: 0,
    maxOrder: 9,
    tileWidth: 512,
    skyFraction: 1
  });
  const signal = new AbortController().signal;
  expect(await (await source.getTile({order: 6, pixel: 10302}, metadata, signal))?.text()).toBe(
    'tile'
  );
  expect(fetch.mock.calls[1][0]).toBe('https://survey.test/Norder6/Dir10000/Npix10302.jpg');
  expect(fetch.mock.calls[1][1].signal).toBe(signal);
  expect(await source.getTile({order: 6, pixel: 10302}, metadata)).toBeNull();
  await expect(source.getTile({order: 10, pixel: 0}, metadata)).rejects.toThrow();
});

test.each([
  'dataproduct_type=catalog',
  'dataproduct_type=image\nhips_tile_format=fits',
  'dataproduct_type=image\nhips_tile_format=png\nhips_frame=galactic',
  'dataproduct_type=image\nhips_tile_format=png\nhips_frame=galactic\nhips_order=3\nhips_order_min=4'
])('rejects incompatible survey properties', async properties => {
  const source = new HiPSImageSource('survey', {
    core: {fetch: async () => new Response(properties)}
  });
  await expect(source.getMetadata()).rejects.toThrow();
});

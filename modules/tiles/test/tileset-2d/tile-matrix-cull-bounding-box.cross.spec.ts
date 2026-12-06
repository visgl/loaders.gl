// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {projectionEngine} from '@math.gl/geospatial/projection';
import {createTileMatrixTileset2DAdapter} from '@loaders.gl/tiles/tileset-2d';
import {
  getPolarStereographicPolePosition,
  getTileMatrixCullProjection
} from '../../src/tile-matrix-cull-bounding-box';
import type {
  GeoBoundingBox,
  TileMatrixSelectionGrid,
  TileMatrixViewFrame
} from '@loaders.gl/tiles/tileset-2d';

/** Converts a grid position to [longitude, latitude]. */
type ToLngLat = (position: readonly [number, number]) => [number, number] | number[] | null;

/** South polar stereographic (EPSG:3031). */
const ANTARCTIC_POLAR_STEREOGRAPHIC =
  '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs';
/** North polar stereographic (EPSG:3413). */
const ARCTIC_POLAR_STEREOGRAPHIC =
  '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs';
/** Mercator centered on the antimeridian. */
const PACIFIC_MERCATOR = '+proj=merc +lon_0=180 +datum=WGS84 +units=m +no_defs';
/** UTM zone 33 north (EPSG:32633). */
const UTM_ZONE_33 = '+proj=utm +zone=33 +datum=WGS84 +units=m +no_defs';
/** Half of the Web Mercator world width in meters. */
const WEB_MERCATOR_HALF_WIDTH = 20037508.342789244;
/** Samples on each tile edge for the containment checks. */
const EDGE_SAMPLE_COUNT = 64;
/** Interior grid samples on each axis for the containment checks. */
const INTERIOR_SAMPLE_COUNT = 32;

/** Creates a synchronous converter from a PROJ string to WGS84. */
function createToLngLat(definition: string): ToLngLat {
  const projection = projectionEngine.createProjection({from: definition, to: 'WGS84'});
  return position => projection.projectSync([position[0], position[1]]) as number[];
}

/** Returns the culling box of a one-tile grid with the given native bounds. */
function getCullBoundingBox(
  [left, bottom, right, top]: readonly [number, number, number, number],
  toLngLat: ToLngLat,
  crs = 'test'
): GeoBoundingBox | null {
  const grid: TileMatrixSelectionGrid = {
    tileMatrixSet: {
      crs,
      matrices: [
        {
          id: 'tile',
          resolution: (right - left) / 256,
          origin: [left, bottom],
          cornerOfOrigin: 'bottomLeft',
          tileSize: [256, Math.round((256 * (top - bottom)) / (right - left))],
          matrixSize: [1, 1]
        }
      ]
    }
  };
  const viewState: TileMatrixViewFrame = {
    crs,
    extent: [left, bottom, right, top],
    resolution: (right - left) / 256
  };
  const context = {viewState, tileSize: 256};
  const adapter = createTileMatrixTileset2DAdapter(grid, {cacheNamespace: 'test', toLngLat});
  const [index] = adapter.getTileIndices(context);
  expect(adapter.getTileBoundingBox(context, index)).toEqual({left, bottom, right, top});
  return adapter.getTileCullBoundingBox!(context, index);
}

/** Returns dense samples of the tile edges and of an interior grid. */
function sampleTile(
  [left, bottom, right, top]: readonly [number, number, number, number],
  toLngLat: ToLngLat
): number[][] {
  const positions: [number, number][] = [];
  for (let step = 0; step <= EDGE_SAMPLE_COUNT; step++) {
    const fraction = step / EDGE_SAMPLE_COUNT;
    const x = left + (right - left) * fraction;
    const y = bottom + (top - bottom) * fraction;
    positions.push([x, bottom], [x, top], [left, y], [right, y]);
  }
  for (let column = 1; column < INTERIOR_SAMPLE_COUNT; column++) {
    for (let row = 1; row < INTERIOR_SAMPLE_COUNT; row++) {
      positions.push([
        left + ((right - left) * column) / INTERIOR_SAMPLE_COUNT,
        bottom + ((top - bottom) * row) / INTERIOR_SAMPLE_COUNT
      ]);
    }
  }
  return positions.map(position => toLngLat(position)!);
}

/** Tests a [longitude, latitude] point against a box that can cross the antimeridian. */
function isInsideBox({west, south, east, north}: GeoBoundingBox, [longitude, latitude]: number[]) {
  if (latitude < south || latitude > north) return false;
  const width = east < west ? east + 360 - west : east - west;
  if (width >= 360) return true;
  return (((longitude - west) % 360) + 360) % 360 <= width;
}

/** Expects every dense edge and interior sample of the tile to be inside the box. */
function expectBoxContainsTile(
  box: GeoBoundingBox | null,
  bounds: readonly [number, number, number, number],
  toLngLat: ToLngLat
): GeoBoundingBox {
  expect(box).not.toBeNull();
  const outside = sampleTile(bounds, toLngLat).filter(point => !isInsideBox(box!, point));
  expect(outside).toEqual([]);
  return box!;
}

/** Returns the box width in degrees, unwrapped across the antimeridian. */
function getBoxWidth({west, east}: GeoBoundingBox): number {
  return east < west ? east + 360 - west : east - west;
}

test('culling box contains the curved south edge of an EPSG:3031 tile that the outline misses', () => {
  const toLngLat = createToLngLat(ANTARCTIC_POLAR_STEREOGRAPHIC);
  const bounds = [-600000, 600000, 1400000, 2600000] as const;
  // The repro point is inside the tile, south of every sampled outline vertex.
  const [pointLongitude, pointLatitude] = toLngLat([0, 602000])!;
  expect(pointLongitude).toBeCloseTo(0, 9);
  expect(pointLatitude).toBeCloseTo(-84.463535, 6);
  const box = expectBoxContainsTile(
    getCullBoundingBox(bounds, toLngLat, 'EPSG:3031'),
    bounds,
    toLngLat
  );
  expect(box.south).toBeLessThanOrEqual(-84.481901);
  expect(box.south).toBeGreaterThan(-84.4821);
  expect(isInsideBox(box, [pointLongitude, pointLatitude])).toBe(true);
  expect(getBoxWidth(box)).toBeLessThan(180);
});

test('culling box of a tile that contains the South Pole covers all longitudes', () => {
  const toLngLat = createToLngLat(ANTARCTIC_POLAR_STEREOGRAPHIC);
  for (const bounds of [
    [-1000000, -1000000, 1000000, 1000000],
    [-200000, -1500000, 1800000, 500000],
    // The bottom-left corner is about 1.4 m from the pole, closer than a finite-difference step.
    [-1, -1, 1999999, 1999999],
    [-0.01, -0.01, 999999.99, 999999.99]
  ] as const) {
    const box = expectBoxContainsTile(
      getCullBoundingBox(bounds, toLngLat, 'EPSG:3031'),
      bounds,
      toLngLat
    );
    expect(box.south).toBe(-90);
    expect(box.north).toBeLessThan(-60);
    expect(getBoxWidth(box)).toBeGreaterThanOrEqual(360);
  }
});

test('culling box of a tile that contains the North Pole covers all longitudes', () => {
  const toLngLat = createToLngLat(ARCTIC_POLAR_STEREOGRAPHIC);
  const bounds = [-500000, -700000, 1500000, 1300000] as const;
  const box = expectBoxContainsTile(
    getCullBoundingBox(bounds, toLngLat, 'EPSG:3413'),
    bounds,
    toLngLat
  );
  expect(box.north).toBe(90);
  expect(box.south).toBeGreaterThan(70);
  expect(getBoxWidth(box)).toBeGreaterThanOrEqual(360);
});

/** Expects a point inside the box, or a null box, which keeps the tile. */
function expectBoxContainsPoint(
  box: GeoBoundingBox | null,
  position: readonly [number, number],
  toLngLat: ToLngLat
): void {
  if (box === null) return;
  const point = toLngLat(position)!;
  expect(isInsideBox(box, point), `${position} -> ${point} in ${JSON.stringify(box)}`).toBe(true);
}

test('culling box of a known polar stereographic grid is exact next to the South Pole', () => {
  const toLngLat = createToLngLat(ANTARCTIC_POLAR_STEREOGRAPHIC);
  // The south edge passes 1 mm, 5 cm and 10 cm from the pole. Each point is 2 mm inside the tile.
  for (const edge of [0.001, 0.05, 0.1]) {
    const bounds = [-1026000, edge, 974000, 2000000 + edge] as const;
    for (const crs of ['EPSG:3031', 'http://www.opengis.net/def/crs/EPSG/0/3031']) {
      const box = getCullBoundingBox(bounds, toLngLat, crs);
      expect(box).not.toBeNull();
      expectBoxContainsPoint(box, [0, edge + 0.002], toLngLat);
      // The point of the tile nearest the pole gives the exact south bound.
      expect(box!.south).toBeCloseTo(toLngLat([0, edge])![1], 9);
      expect(box!.south).toBeLessThanOrEqual(toLngLat([0, edge])![1]);
      expectBoxContainsTile(box, bounds, toLngLat);
    }
  }
});

test('culling box of a known polar stereographic grid is exact next to a corner', () => {
  // The poleward latitude extremum is on the edge, 5 cm from the corner.
  const bounds = [-0.05, 0.05, 1999999.95, 2000000.05] as const;
  for (const [definition, crs] of [
    [ANTARCTIC_POLAR_STEREOGRAPHIC, 'EPSG:3031'],
    [ARCTIC_POLAR_STEREOGRAPHIC, 'EPSG:3413'],
    [ARCTIC_POLAR_STEREOGRAPHIC, ARCTIC_POLAR_STEREOGRAPHIC]
  ]) {
    const toLngLat = createToLngLat(definition);
    const box = getCullBoundingBox(bounds, toLngLat, crs);
    expect(box).not.toBeNull();
    expectBoxContainsPoint(box, [0, 0.052], toLngLat);
    expectBoxContainsTile(box, bounds, toLngLat);
  }
});

test('culling box is null for an unknown grid next to a pole', () => {
  const south = createToLngLat(ANTARCTIC_POLAR_STEREOGRAPHIC);
  const north = createToLngLat(ARCTIC_POLAR_STEREOGRAPHIC);
  for (const edge of [0.001, 0.05, 0.1]) {
    expect(getCullBoundingBox([-1026000, edge, 974000, 2000000 + edge], south)).toBeNull();
  }
  const bounds = [-0.05, 0.05, 1999999.95, 2000000.05] as const;
  expect(getCullBoundingBox(bounds, south)).toBeNull();
  expect(getCullBoundingBox(bounds, north)).toBeNull();
});

test('culling box of a geographic tile with an edge on a pole is the native rectangle', () => {
  // A geographic grid: the top edge is the North Pole.
  const box = getCullBoundingBox([0, 80, 10, 90], ([x, y]) => [x, y], 'CRS:84')!;
  expect(box).toEqual({
    west: expect.closeTo(0, 9),
    south: expect.closeTo(80, 9),
    east: expect.closeTo(10, 9),
    north: 90
  });
});

test('polar stereographic CRS identifiers give the grid position of the pole', () => {
  for (const [crs, expected] of [
    ['EPSG:3031', [0, 0]],
    ['epsg::3413', [0, 0]],
    ['urn:ogc:def:crs:EPSG::32761', [2000000, 2000000]],
    ['http://www.opengis.net/def/crs/EPSG/0/5041', [2000000, 2000000]],
    [ARCTIC_POLAR_STEREOGRAPHIC, [0, 0]],
    ['+proj=stere +lat_0=-90 +x_0=100 +y_0=-200 +units=m', [100, -200]],
    ['+proj=ups +south +datum=WGS84', [2000000, 2000000]],
    ['EPSG:3857', null],
    ['test', null],
    ['+proj=stere +lat_0=60', null],
    ['+proj=stere +lat_0=90 +units=km', null],
    ['+proj=stere +lat_0=90 +axis=neu', null],
    ['+proj=stere +lat_0=90 +x_0=east', null]
  ] as const) {
    expect(getPolarStereographicPolePosition(crs), crs).toEqual(expected);
  }
});

test('a polar CRS identifier that does not match the converter gives no culling box', () => {
  // The converter is not polar stereographic, so the pole check fails.
  expect(getCullBoundingBox([10, 20, 18, 24], ([x, y]) => [x, y], 'EPSG:3031')).toBeNull();
});

/** Returns a deterministic pseudo-random generator in [0, 1). */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

test('culling box contains sampled interior points of random tiles near both poles', () => {
  const random = createRandom(4738);
  // Values are multiples of 2^-16 m so that the one-tile grid reproduces the bounds exactly.
  /** Returns a value between 10^minimum and 10^maximum, uniform in the exponent. */
  const getLogUniform = (minimum: number, maximum: number) =>
    Math.max(1, Math.round(10 ** (minimum + (maximum - minimum) * random()) * 65536)) / 65536;
  for (const [definition, crs] of [
    [ANTARCTIC_POLAR_STEREOGRAPHIC, 'EPSG:3031'],
    [ARCTIC_POLAR_STEREOGRAPHIC, 'EPSG:3413']
  ]) {
    const toLngLat = createToLngLat(definition);
    for (let tile = 0; tile < 30; tile++) {
      // The pole is at the native origin. Put it just outside, on or inside the tile.
      const width = getLogUniform(0, 6.5);
      // The one-tile helper needs a whole number of 1/256 widths for the height.
      const height = (width * (128 + Math.floor(256 * random()))) / 256;
      const gapX = (random() < 0.5 ? -1 : 1) * getLogUniform(-4, 1);
      const gapY = (random() < 0.5 ? -1 : 1) * getLogUniform(-4, 1);
      const left = random() < 0.5 ? gapX : gapX - width;
      const bottom = random() < 0.5 ? gapY : gapY - height;
      const bounds = [left, bottom, left + width, bottom + height] as const;
      const box = getCullBoundingBox(bounds, toLngLat, crs);
      // A known polar stereographic grid always gives a box.
      expect(box).not.toBeNull();
      expectBoxContainsTile(box, bounds, toLngLat);
      // Points just inside the native point nearest the pole, where the latitude extremum is.
      const nearestX = Math.min(Math.max(0, left), left + width);
      const nearestY = Math.min(Math.max(0, bottom), bottom + height);
      for (const offset of [1e-3, 1e-2]) {
        const stepX = Math.min(offset, width / 4) * Math.sign(left + width / 2 - nearestX);
        const stepY = Math.min(offset, height / 4) * Math.sign(bottom + height / 2 - nearestY);
        for (const position of [
          [nearestX + stepX, nearestY + stepY],
          [
            nearestX + stepX,
            Math.min(Math.max(0, bottom + stepY / 2), bottom + height + stepY / 2)
          ],
          [Math.min(Math.max(0, left + stepX / 2), left + width + stepX / 2), nearestY + stepY]
        ] as const) {
          expectBoxContainsPoint(box, position, toLngLat);
        }
      }
    }
  }
});

test('culling box crosses the antimeridian when the tile does', () => {
  // A geographic tile from 170 to 190 degrees east.
  const geographicBox = getCullBoundingBox([170, 0, 190, 10], ([x, y]) => [x, y], 'CRS:84')!;
  expect(geographicBox.west > geographicBox.east || geographicBox.east > 180).toBe(true);
  expect(getBoxWidth(geographicBox)).toBeCloseTo(20, 9);

  // An EPSG:3031 tile on the 180th meridian, away from the pole.
  const antarctic = createToLngLat(ANTARCTIC_POLAR_STEREOGRAPHIC);
  const antarcticBounds = [-1000000, -2600000, 1000000, -600000] as const;
  const antarcticBox = expectBoxContainsTile(
    getCullBoundingBox(antarcticBounds, antarctic, 'EPSG:3031'),
    antarcticBounds,
    antarctic
  );
  expect(antarcticBox.west > antarcticBox.east || antarcticBox.east > 180).toBe(true);
  expect(getBoxWidth(antarcticBox)).toBeLessThan(180);
});

/**
 * A smooth one-to-one converter from review. Its edge samples agree with the identity, but each
 * of 16 columns bulges north or south between the samples.
 */
const BULGING_CONVERTER: ToLngLat = ([x, y]) => {
  const k = Math.floor(16 * x);
  return [x, y + (-1) ** k * x * (1 - x) * Math.sin(Math.PI * (16 * x - k))];
};

test('culling box is null for a CRS without a proven bound', () => {
  // The tile contains [0.53125, 1.249023], north of every edge sample.
  const point = BULGING_CONVERTER([0.53125, 1])!;
  expect(point[1]).toBeCloseTo(1.249023, 6);
  for (const crs of ['test', 'EPSG:32633', 'EPSG:3857', 'EPSG:3031']) {
    expect(getCullBoundingBox([0, 0, 1, 1], BULGING_CONVERTER, crs), crs).toBeNull();
  }
  // Curved projections without an exact path.
  const utm = createToLngLat(UTM_ZONE_33);
  expect(getCullBoundingBox([400000, 5000000, 600000, 5200000], utm, 'EPSG:32633')).toBeNull();
  expect(getCullBoundingBox([400000, 5000000, 600000, 5200000], utm, UTM_ZONE_33)).toBeNull();
  const pacific = createToLngLat(PACIFIC_MERCATOR);
  expect(getCullBoundingBox([-500000, 1000000, 500000, 2000000], pacific, 'test')).toBeNull();
  // A polar stereographic converter with an unknown CRS identifier.
  const south = createToLngLat(ANTARCTIC_POLAR_STEREOGRAPHIC);
  expect(getCullBoundingBox([-600000, 600000, 1400000, 2600000], south, 'test')).toBeNull();
});

test('culling box of a geographic grid is the native rectangle in longitude, latitude order', () => {
  const bounds = [10, 20, 18, 24] as const;
  for (const crs of [
    'EPSG:4326',
    'urn:ogc:def:crs:EPSG::4326',
    'http://www.opengis.net/def/crs/EPSG/0/4326',
    'CRS:84',
    'OGC:CRS84',
    'urn:ogc:def:crs:OGC:1.3:CRS84',
    'http://www.opengis.net/def/crs/OGC/1.3/CRS84'
  ]) {
    // Grid coordinates are canonical X/Y, so x is the longitude even for EPSG:4326.
    const box = getCullBoundingBox(bounds, ([x, y]) => [x, y], crs)!;
    expect(box, crs).not.toBeNull();
    expect([box.west, box.south, box.east, box.north].map(value => value.toFixed(9))).toEqual([
      '10.000000000',
      '20.000000000',
      '18.000000000',
      '24.000000000'
    ]);
    expect(box.west).toBeLessThanOrEqual(10);
    expect(box.north).toBeGreaterThanOrEqual(24);
    // A converter in latitude, longitude order does not match the CRS.
    expect(
      getCullBoundingBox(bounds, ([x, y]) => [y, x], crs),
      crs
    ).toBeNull();
  }
});

test('culling box of a Web Mercator tile equals the exact tile bounds', () => {
  const toLngLat = createToLngLat('EPSG:3857');
  const quarter = WEB_MERCATOR_HALF_WIDTH / 2;
  /** Exact inverse Web Mercator latitude in degrees. */
  const getLatitude = (y: number) =>
    (Math.atan(Math.sinh((y / WEB_MERCATOR_HALF_WIDTH) * Math.PI)) * 180) / Math.PI;
  for (const bounds of [
    [0, 0, quarter, quarter],
    [-2 * quarter, quarter, -quarter, 2 * quarter],
    [quarter, -2 * quarter, 2 * quarter, -quarter]
  ] as const) {
    const box = expectBoxContainsTile(
      getCullBoundingBox(bounds, toLngLat, 'EPSG:3857'),
      bounds,
      toLngLat
    );
    const [left, bottom, right, top] = bounds;
    expect(box.west).toBeCloseTo((left / WEB_MERCATOR_HALF_WIDTH) * 180, 9);
    expect(box.east).toBeCloseTo((right / WEB_MERCATOR_HALF_WIDTH) * 180, 9);
    expect(box.south).toBeCloseTo(getLatitude(bottom), 9);
    expect(box.north).toBeCloseTo(getLatitude(top), 9);
    for (const crs of ['EPSG:900913', 'http://www.opengis.net/def/crs/EPSG/0/3857']) {
      expect(getCullBoundingBox(bounds, toLngLat, crs), crs).toEqual(box);
    }
  }
  // A converter that is not Web Mercator fails the corner check.
  expect(getCullBoundingBox([0, 0, quarter, quarter], ([x, y]) => [x, y], 'EPSG:3857')).toBeNull();
});

test('culling box is null when the projection fails anywhere on the tile', () => {
  const bounds = [10, 20, 18, 24] as const;
  const failures: ToLngLat[] = [
    ([x, y]) => (x === 10 ? null : [x, y]),
    ([x, y]) => [x === 18 ? NaN : x, y],
    ([x, y]) => [x, y === 24 ? 91 : y],
    ([x, y]) => {
      if (y === 20) throw new Error('outside projection domain');
      return [x, y];
    }
  ];
  for (const toLngLat of failures) {
    expect(getCullBoundingBox(bounds, toLngLat, 'CRS:84')).toBeNull();
  }
});

test('CRS identifiers select the exact culling box paths', () => {
  for (const [crs, expected] of [
    ['EPSG:4326', {type: 'geographic'}],
    ['ogc:crs84', {type: 'geographic'}],
    ['urn:ogc:def:crs:OGC::CRS84', {type: 'geographic'}],
    ['EPSG:3857', {type: 'web-mercator'}],
    ['EPSG:3785', {type: 'web-mercator'}],
    ['EPSG:900913', {type: 'web-mercator'}],
    ['EPSG:102100', {type: 'web-mercator'}],
    ['EPSG:3031', {type: 'polar-stereographic', polePosition: [0, 0]}],
    ['EPSG:4269', null],
    ['EPSG:32633', null],
    ['+proj=longlat +datum=WGS84', null],
    ['test', null]
  ] as const) {
    expect(getTileMatrixCullProjection(crs), crs).toEqual(expected);
  }
});

test('the culling box hook is present only with a converter', () => {
  const grid: TileMatrixSelectionGrid = {
    tileMatrixSet: {
      crs: 'CRS:84',
      matrices: [
        {
          id: 'native',
          resolution: 1,
          origin: [10, 20],
          cornerOfOrigin: 'bottomLeft',
          tileSize: [8, 4],
          matrixSize: [1, 1]
        }
      ]
    }
  };
  expect(createTileMatrixTileset2DAdapter(grid, {cacheNamespace: 'test'})).not.toHaveProperty(
    'getTileCullBoundingBox'
  );
  expect(
    createTileMatrixTileset2DAdapter(grid, {
      cacheNamespace: 'test',
      toLngLat: position => [...position]
    })
  ).toHaveProperty('getTileCullBoundingBox');
});

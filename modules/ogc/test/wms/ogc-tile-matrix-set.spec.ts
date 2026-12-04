// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {TileSourceAdapter} from '@loaders.gl/core/loader-utils';
import type {OGCTileMatrixSet} from '@loaders.gl/ogc/wms';
import {convertOGCTileMatrixSetToTileGrid} from '@loaders.gl/ogc/wms/api';
import {OGCAPITilesLoader, WMSLoader} from '@loaders.gl/ogc/wms/bundled';
import {getTileBounds} from '@math.gl/geospatial/tiles';

/** The first two levels of the OGC WebMercatorQuad registry entry. */
const WEB_MERCATOR_QUAD: OGCTileMatrixSet = {
  id: 'WebMercatorQuad',
  uri: 'http://www.opengis.net/def/tilematrixset/OGC/1.0/WebMercatorQuad',
  crs: 'http://www.opengis.net/def/crs/EPSG/0/3857',
  orderedAxes: ['X', 'Y'],
  tileMatrices: [
    {
      id: '0',
      scaleDenominator: 559082264.028717,
      cellSize: 156543.033928041,
      cornerOfOrigin: 'topLeft',
      pointOfOrigin: [-20037508.3427892, 20037508.3427892],
      tileWidth: 256,
      tileHeight: 256,
      matrixWidth: 1,
      matrixHeight: 1
    },
    {
      id: '1',
      scaleDenominator: 279541132.014358,
      cellSize: 78271.5169640204,
      cornerOfOrigin: 'topLeft',
      pointOfOrigin: [-20037508.3427892, 20037508.3427892],
      tileWidth: 256,
      tileHeight: 256,
      matrixWidth: 2,
      matrixHeight: 2
    }
  ]
};

/** A UTM grid given only by scale denominators, with a bottom-left origin and a `{uri}` CRS. */
const UTM_BOTTOM_LEFT: OGCTileMatrixSet = {
  id: 'utm18n',
  crs: {uri: 'http://www.opengis.net/def/crs/EPSG/0/32618'},
  tileMatrices: [
    {
      id: 'coarse',
      scaleDenominator: 1000000,
      cornerOfOrigin: 'bottomLeft',
      pointOfOrigin: [200000, 4000000],
      tileWidth: 512,
      tileHeight: 512,
      matrixWidth: 4,
      matrixHeight: 3
    }
  ]
};

test('convertOGCTileMatrixSetToTileGrid converts a well-known matrix set', () => {
  const tileGrid = convertOGCTileMatrixSetToTileGrid(WEB_MERCATOR_QUAD);
  expect(tileGrid.crs).toBe('http://www.opengis.net/def/crs/EPSG/0/3857');
  expect(tileGrid.matrices).toEqual([
    {
      id: '0',
      resolution: 156543.033928041,
      origin: [-20037508.3427892, 20037508.3427892],
      tileSize: [256, 256],
      matrixSize: [1, 1]
    },
    {
      id: '1',
      resolution: 78271.5169640204,
      origin: [-20037508.3427892, 20037508.3427892],
      tileSize: [256, 256],
      matrixSize: [2, 2]
    }
  ]);
  expect(tileGrid.resolutions).toEqual([156543.033928041, 78271.5169640204]);
  expect(tileGrid.matrixIds).toEqual(['0', '1']);
  expect(tileGrid.tileSize).toEqual([256, 256]);
});

test('convertOGCTileMatrixSetToTileGrid returns origins in XY order', () => {
  const geographic = (orderedAxes: string[] | undefined, pointOfOrigin: number[]) =>
    convertOGCTileMatrixSetToTileGrid({
      crs: 'http://www.opengis.net/def/crs/EPSG/0/4326',
      orderedAxes,
      tileMatrices: [{id: '0', cellSize: 0.703125, pointOfOrigin}]
    }).matrices?.[0].origin;

  // Declared axes win over the CRS: latitude first is swapped, longitude first is kept.
  expect(geographic(['Lat', 'Lon'], [90, -180])).toEqual([-180, 90]);
  expect(geographic(['Lon', 'Lat'], [-180, 90])).toEqual([-180, 90]);
  // Without declared axes, the EPSG:4326 service rule applies.
  expect(geographic(undefined, [90, -180])).toEqual([-180, 90]);

  const northingFirst = convertOGCTileMatrixSetToTileGrid({
    crs: 'http://www.opengis.net/def/crs/EPSG/0/3006',
    orderedAxes: ['N', 'E'],
    tileMatrices: [{id: '0', cellSize: 4096, pointOfOrigin: [8500000, -1200000]}]
  });
  expect(northingFirst.matrices?.[0].origin).toEqual([-1200000, 8500000]);

  // Descriptive and south-oriented axis names also put the north-south coordinate first.
  expect(geographic(['Geodetic latitude', 'Geodetic longitude'], [90, -180])).toEqual([-180, 90]);
  expect(geographic(['S', 'W'], [90, -180])).toEqual([-180, 90]);
  expect(geographic(['Geodetic_latitude', 'Geodetic_longitude'], [90, -180])).toEqual([-180, 90]);
  expect(geographic(['φ', 'λ'], [90, -180])).toEqual([-180, 90]);
  expect(geographic(['Easting', 'Northing'], [-180, 90])).toEqual([-180, 90]);
});

test('convertOGCTileMatrixSetToTileGrid keeps a bottom-left corner and needs projected units', () => {
  const withoutUnits = convertOGCTileMatrixSetToTileGrid(UTM_BOTTOM_LEFT);
  expect(withoutUnits.crs).toBe('http://www.opengis.net/def/crs/EPSG/0/32618');
  expect(withoutUnits.matrices?.[0]).toEqual({
    id: 'coarse',
    origin: [200000, 4000000],
    cornerOfOrigin: 'bottomLeft',
    tileSize: [512, 512],
    matrixSize: [4, 3]
  });
  expect(withoutUnits.resolutions).toBeUndefined();
  // The grid-wide origin is documented as top-left, so a bottom-left origin stays per-level.
  expect(withoutUnits.origin).toBeUndefined();

  // Without a resolution the level is incomplete, so there is no usable geometry.
  expect(withoutUnits.tileMatrixSet).toBeUndefined();

  const withUnits = convertOGCTileMatrixSetToTileGrid(UTM_BOTTOM_LEFT, {metersPerUnit: 1});
  expect(withUnits.matrices?.[0].resolution).toBeCloseTo(280);
  expect(withUnits.origin).toBeUndefined();
});

test('convertOGCTileMatrixSetToTileGrid exposes complete levels as a math.gl tile matrix set', () => {
  const {tileMatrixSet} = convertOGCTileMatrixSetToTileGrid(UTM_BOTTOM_LEFT, {metersPerUnit: 1});
  expect(tileMatrixSet?.crs).toBe('http://www.opengis.net/def/crs/EPSG/0/32618');
  const matrix = tileMatrixSet!.matrices[0];
  expect(matrix).toMatchObject({
    id: 'coarse',
    origin: [200000, 4000000],
    cornerOfOrigin: 'bottomLeft',
    tileSize: [512, 512],
    matrixSize: [4, 3]
  });
  // Rows count up from a bottom-left origin: row 1 starts one tile height (512 px x 280 m) north.
  const bounds = getTileBounds(matrix, 0, 1);
  expect(bounds[1]).toBeCloseTo(4000000 + 143360);
  expect(bounds[3]).toBeCloseTo(4000000 + 2 * 143360);

  const webMercator = convertOGCTileMatrixSetToTileGrid(WEB_MERCATOR_QUAD);
  expect(webMercator.tileMatrixSet?.matrices.map(level => level.cornerOfOrigin)).toEqual([
    'topLeft',
    'topLeft'
  ]);
  expect(webMercator.origin).toEqual([-20037508.3427892, 20037508.3427892]);
});

test('convertOGCTileMatrixSetToTileGrid rejects malformed input', () => {
  expect(() =>
    convertOGCTileMatrixSetToTileGrid({id: 'empty'} as unknown as OGCTileMatrixSet)
  ).toThrow('tileMatrices');
  expect(() => convertOGCTileMatrixSetToTileGrid(UTM_BOTTOM_LEFT, {metersPerUnit: -1})).toThrow(
    'metersPerUnit'
  );
  expect(() =>
    convertOGCTileMatrixSetToTileGrid({
      tileMatrices: [{cellSize: 1} as unknown as OGCTileMatrixSet['tileMatrices'][0]]
    })
  ).toThrow('string id');
  // An embedded CRS definition is not interpreted, so no identifier is reported.
  expect(convertOGCTileMatrixSetToTileGrid({crs: {wkt: {}}, tileMatrices: []}).crs).toBeUndefined();
});

test('convertOGCTileMatrixSetToTileGrid reads a bottom-left corner in any letter case', () => {
  const tileGrid = convertOGCTileMatrixSetToTileGrid({
    tileMatrices: [
      {id: '0', cellSize: 1, cornerOfOrigin: 'BottomLeft' as 'bottomLeft', pointOfOrigin: [0, 0]}
    ]
  });
  expect(tileGrid.matrices?.[0].cornerOfOrigin).toBe('bottomLeft');
  expect(tileGrid.origin).toBeUndefined();
});

test('OGCAPITilesSource#getMetadata reports a configured tile matrix set', async () => {
  const landingPageUrl = 'https://example.com/ogcapi';
  const tileMatrixSetUrl = `${landingPageUrl}/tileMatrixSets/WebMercatorQuad`;
  const requestedUrls: string[] = [];
  const source = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileMatrixSet: tileMatrixSetUrl}
  });
  source.fetch = async url => {
    requestedUrls.push(url);
    return new Response(
      JSON.stringify(url === tileMatrixSetUrl ? WEB_MERCATOR_QUAD : {title: 'Demo API'})
    );
  };

  const metadata = await source.getMetadata();
  expect(requestedUrls.sort()).toEqual([landingPageUrl, tileMatrixSetUrl]);
  expect(metadata.tileGrid?.matrixIds).toEqual(['0', '1']);
  // The matrix set is static, so a second call fetches only the landing page.
  await source.getMetadata();
  expect(requestedUrls.filter(url => url === tileMatrixSetUrl)).toHaveLength(1);

  // A relative link resolves against the landing page.
  const relative = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileMatrixSet: 'tileMatrixSets/WebMercatorQuad'}
  });
  relative.fetch = source.fetch;
  expect((await relative.getMetadata()).tileGrid?.matrixIds).toEqual(['0', '1']);

  expect(() =>
    OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {'ogc-api': {metersPerUnit: 0}})
  ).toThrow('metersPerUnit');

  const inline = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileMatrixSet: UTM_BOTTOM_LEFT, metersPerUnit: 1}
  });
  inline.fetch = async () => new Response(JSON.stringify({title: 'Demo API'}));
  expect((await inline.getMetadata()).tileGrid?.resolutions?.[0]).toBeCloseTo(280);

  const unconfigured = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {});
  unconfigured.fetch = async () => new Response(JSON.stringify({title: 'Demo API'}));
  expect((await unconfigured.getMetadata()).tileGrid).toBeUndefined();
});

test('OGCAPITilesSource resolves tile matrix set links like directory paths', async () => {
  const requestUrls = async (landingPageUrl: string, tileMatrixSet: string) => {
    const requestedUrls: string[] = [];
    const source = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
      'ogc-api': {tileMatrixSet}
    });
    source.fetch = async url => {
      requestedUrls.push(url);
      return new Response(
        JSON.stringify(url === landingPageUrl ? {title: 'Demo API'} : WEB_MERCATOR_QUAD)
      );
    };
    await source.getMetadata();
    return requestedUrls.filter(url => url !== landingPageUrl);
  };

  // Path-relative APIs stay relative to the caller's directory, including parent segments.
  for (const [landingPage, matrixLink, expected] of [
    ['api/ogc', 'tileMatrixSets/x', './api/ogc/tileMatrixSets/x'],
    ['../api/ogc', 'tileMatrixSets/x', '../api/ogc/tileMatrixSets/x'],
    ['api/ogc', '../../../matrix.json?key=1#grid', '../matrix.json?key=1#grid'],
    ['api/ogc', '/matrix.json', '/matrix.json'],
    ['__loaders_relative_base__/api', '../matrix.json', './__loaders_relative_base__/matrix.json']
  ]) {
    expect(await requestUrls(landingPage, matrixLink)).toEqual([expected]);
  }
  // A query string on the landing page does not swallow its last path segment.
  expect(
    await requestUrls('https://example.com/ogc?apikey=K', 'tileMatrixSets/WebMercatorQuad')
  ).toEqual(['https://example.com/ogc/tileMatrixSets/WebMercatorQuad']);
  // A relative landing page, such as a same-origin proxy, keeps relative and absolute links working.
  expect(await requestUrls('/proxy/ogc', 'tileMatrixSets/WebMercatorQuad')).toEqual([
    '/proxy/ogc/tileMatrixSets/WebMercatorQuad'
  ]);
  expect(await requestUrls('/proxy/ogc', 'https://tms.example/WebMercatorQuad')).toEqual([
    'https://tms.example/WebMercatorQuad'
  ]);
  expect(await requestUrls('/proxy/ogc', '//tms.example/WebMercatorQuad')).toEqual([
    '//tms.example/WebMercatorQuad'
  ]);
});

test('OGCAPITilesSource retries a failed tile matrix set and follows option changes', async () => {
  const landingPageUrl = 'https://example.com/ogcapi';
  let failNextTileMatrixSet = true;
  const source = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileMatrixSet: `${landingPageUrl}/tileMatrixSets/WebMercatorQuad`}
  });
  const stubFetch: typeof source.fetch = async url => {
    if (url === landingPageUrl) return new Response(JSON.stringify({title: 'Demo API'}));
    if (failNextTileMatrixSet) {
      failNextTileMatrixSet = false;
      return new Response('unavailable', {status: 503});
    }
    return new Response(JSON.stringify(WEB_MERCATOR_QUAD));
  };
  source.fetch = stubFetch;

  await expect(source.getMetadata()).rejects.toThrow('503');
  expect((await source.getMetadata()).tileGrid?.matrixIds).toEqual(['0', '1']);

  source.setProps({'ogc-api': {tileMatrixSet: UTM_BOTTOM_LEFT, metersPerUnit: 1}});
  // setProps() rebuilds the fetch function from options, so stub it again.
  source.fetch = stubFetch;
  expect((await source.getMetadata()).tileGrid?.matrixIds).toEqual(['coarse']);
});

test('OGCAPITilesSource replaces an inline tile matrix set on setProps', async () => {
  const landingPageUrl = 'https://example.com/ogcapi';
  const projected: OGCTileMatrixSet = {
    crs: 'http://www.opengis.net/def/crs/EPSG/0/3857',
    orderedAxes: ['X', 'Y'],
    tileMatrices: [{id: '0', cellSize: 1, pointOfOrigin: [-180, 90]}]
  };
  // No orderedAxes: the EPSG:4326 rule applies, so the latitude-first origin is swapped
  const geographic: OGCTileMatrixSet = {
    crs: 'http://www.opengis.net/def/crs/EPSG/0/4326',
    tileMatrices: [{id: '0', cellSize: 1, pointOfOrigin: [90, -180]}]
  };
  const source = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileMatrixSet: projected}
  });
  const stubFetch: typeof source.fetch = async () =>
    new Response(JSON.stringify({title: 'Demo API'}));
  source.fetch = stubFetch;
  expect((await source.getMetadata()).tileGrid?.origin).toEqual([-180, 90]);

  source.setProps({'ogc-api': {tileMatrixSet: geographic}});
  source.fetch = stubFetch;
  expect(source.options['ogc-api']?.tileMatrixSet).toBe(geographic);
  expect((await source.getMetadata()).tileGrid?.origin).toEqual([-180, 90]);
  expect((await source.getMetadata()).tileGrid?.crs).toBe(
    'http://www.opengis.net/def/crs/EPSG/0/4326'
  );
});

test('OGCAPITilesSource requests tiles by configured matrix identifier', async () => {
  const landingPageUrl = 'https://example.com/ogcapi';
  const tileTemplate = `${landingPageUrl}/tiles/{tileMatrix}/{tileRow}/{tileCol}?z={z}`;
  const nonNumeric = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileTemplate, tileMatrixSet: UTM_BOTTOM_LEFT, metersPerUnit: 1}
  });
  // z selects the matrix by index when no id equals z; {z} stays numeric
  expect(nonNumeric.getTileURL({z: 0, x: 1, y: 2})).toBe(`${landingPageUrl}/tiles/coarse/2/1?z=0`);

  const offset = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {
      tileTemplate,
      tileMatrixSet: {
        tileMatrices: [
          {id: '5', cellSize: 2},
          {id: '6', cellSize: 1}
        ]
      }
    }
  });
  // An id equal to z wins over the array index, as in WMTS
  expect(offset.getTileURL({z: 6, x: 0, y: 0})).toBe(`${landingPageUrl}/tiles/6/0/0?z=6`);
  // An explicit identifier wins over z
  expect(offset.getTileURL({z: 6, x: 0, y: 0, tileMatrix: '5'})).toBe(
    `${landingPageUrl}/tiles/5/0/0?z=6`
  );
  // A matrix the configured set lacks is rejected rather than requested as z
  expect(() => offset.getTileURL({z: 0, x: 0, y: 0, tileMatrix: '7'})).toThrow(
    'Unknown tile matrix "7"'
  );
  expect(() => offset.getTileURL({z: 2, x: 0, y: 0})).toThrow(RangeError);
  // XYZ placeholders retain numeric z, while configured matrix coverage still applies
  const xyz = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {
      tileTemplate: `${landingPageUrl}/xyz/{z}/{x}/{y}`,
      tileMatrixSet: {tileMatrices: [{id: '5', cellSize: 2}]}
    }
  });
  expect(xyz.getTileURL({z: 0, x: 0, y: 0})).toBe(`${landingPageUrl}/xyz/0/0/0`);
  expect(() => xyz.getTileURL({z: 2, x: 0, y: 0})).toThrow('outside advertised coverage');

  // Without a tile matrix set, an explicit identifier is used verbatim
  const unconfigured = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileTemplate, discoverTileMatrixSet: false}
  });
  expect(unconfigured.getTileURL({z: 3, x: 0, y: 0, tileMatrix: 'L03'})).toBe(
    `${landingPageUrl}/tiles/L03/0/0?z=3`
  );
  expect(unconfigured.getTileURL({z: 3, x: 0, y: 0})).toBe(`${landingPageUrl}/tiles/3/0/0?z=3`);

  // A matrix set given by URL is loaded before the tile request
  const tileMatrixSetUrl = `${landingPageUrl}/tileMatrixSets/utm18n`;
  const requestedUrls: string[] = [];
  const byUrl = OGCAPITilesLoader.createDataSourceSync(landingPageUrl, {
    'ogc-api': {tileTemplate, tileMatrixSet: tileMatrixSetUrl, metersPerUnit: 1}
  });
  byUrl.fetch = async url => {
    requestedUrls.push(url);
    return url === tileMatrixSetUrl
      ? new Response(JSON.stringify(UTM_BOTTOM_LEFT))
      : new Response(new ArrayBuffer(4));
  };
  await byUrl.getTile({z: 0, x: 1, y: 2});
  expect(requestedUrls).toEqual([tileMatrixSetUrl, `${landingPageUrl}/tiles/coarse/2/1?z=0`]);
});

test.each([
  undefined,
  0
])('keeps incomplete or invalid tile heights out of geometry: %s', tileHeight => {
  const document = structuredClone(WEB_MERCATOR_QUAD);
  document.tileMatrices[0].tileHeight = tileHeight;
  const grid = convertOGCTileMatrixSetToTileGrid(document);
  expect(grid.tileMatrixSet).toBeUndefined();
  expect(grid.matrices?.[0].tileSize).toEqual(tileHeight === undefined ? undefined : [256, 0]);
});

test('preserves coalesced rows in normalized geometry', () => {
  const document = structuredClone(WEB_MERCATOR_QUAD);
  document.tileMatrices[1].variableMatrixWidths = [{coalesce: 2, minTileRow: 0, maxTileRow: 0}];
  expect(
    convertOGCTileMatrixSetToTileGrid(document).tileMatrixSet?.matrices[1].variableMatrixWidths
  ).toEqual(document.tileMatrices[1].variableMatrixWidths);
  document.tileMatrices[1].variableMatrixWidths = [];
  expect(convertOGCTileMatrixSetToTileGrid(document).tileMatrixSet).toBeDefined();
});

test.each([
  0,
  -1,
  Number.NaN,
  Number.POSITIVE_INFINITY
])('rejects invalid cellSize %s instead of falling back to scale', cellSize => {
  const document = structuredClone(WEB_MERCATOR_QUAD);
  document.tileMatrices[0].cellSize = cellSize;
  expect(() => convertOGCTileMatrixSetToTileGrid(document)).toThrow('cellSize');
});

test('rejects duplicate matrix identifiers and unknown origin corners', () => {
  const document = structuredClone(WEB_MERCATOR_QUAD);
  document.tileMatrices[1].id = '0';
  expect(() => convertOGCTileMatrixSetToTileGrid(document)).toThrow('unique');
  document.tileMatrices[1].id = '1';
  document.tileMatrices[1].cornerOfOrigin = 'sideways' as 'topLeft';
  expect(() => convertOGCTileMatrixSetToTileGrid(document)).toThrow('cornerOfOrigin');
});

test('encodes matrix identifiers as URL components', () => {
  const identifier = 'level/a?b#c%$&';
  const source = OGCAPITilesLoader.createDataSourceSync('https://example.com', {
    'ogc-api': {
      tileTemplate:
        'https://example.com/tiles/{tileMatrix}/{tileRow}/{tileCol}?matrix={tileMatrix}',
      tileMatrixSet: {tileMatrices: [{id: identifier}]}
    }
  });
  expect(source.getTileURL({z: 0, x: 1, y: 2, tileMatrix: identifier})).toBe(
    `https://example.com/tiles/${encodeURIComponent(identifier)}/2/1?matrix=${encodeURIComponent(identifier)}`
  );
});

test('requires URL-configured matrix metadata before resolving a numeric zoom', () => {
  const source = OGCAPITilesLoader.createDataSourceSync('https://example.com', {
    'ogc-api': {
      tileTemplate: 'https://example.com/tiles/{tileMatrix}/{tileRow}/{tileCol}',
      tileMatrixSet: 'https://example.com/matrix-set'
    }
  });
  expect(() => source.getTileURL({z: 0, x: 1, y: 2})).toThrow('has not loaded');
  expect(source.getTileURL({z: 0, x: 1, y: 2, tileMatrix: 'coarse'})).toBe(
    'https://example.com/tiles/coarse/2/1'
  );
});

test.each([
  // Without orderedAxes, the built-in table gives the authority axis order of the CRS.
  ['http://www.opengis.net/def/crs/EPSG/0/3035', [5500000, 2000000], [2000000, 5500000]],
  ['http://www.opengis.net/def/crs/EPSG/0/4258', [72, -35], [-35, 72]],
  ['http://www.opengis.net/def/crs/EPSG/0/25832', [-46000, 9000000], [-46000, 9000000]],
  ['http://www.opengis.net/def/crs/OGC/1.3/CRS84', [-180, 90], [-180, 90]]
])('convertOGCTileMatrixSetToTileGrid without orderedAxes reads %s origins', (crs, point, xy) => {
  const tileGrid = convertOGCTileMatrixSetToTileGrid({
    crs,
    tileMatrices: [{id: '0', cellSize: 1, pointOfOrigin: point}]
  });
  expect(tileGrid.matrices?.[0].origin).toEqual(xy);
});

test('convertOGCTileMatrixSetToTileGrid interprets X/Y abbreviations in the declared CRS', () => {
  const pointOfOrigin = [700000, 500000];
  const tileMatrices = [{id: '0', cellSize: 1, pointOfOrigin}];
  const poland = {
    crs: 'http://www.opengis.net/def/crs/EPSG/0/2180',
    orderedAxes: ['x', 'y'],
    tileMatrices
  };

  expect(convertOGCTileMatrixSetToTileGrid(poland).matrices?.[0].origin).toEqual([500000, 700000]);
  expect(
    convertOGCTileMatrixSetToTileGrid({...poland, orderedAxes: ['y', 'x']}).matrices?.[0].origin
  ).toEqual(pointOfOrigin);
  expect(
    convertOGCTileMatrixSetToTileGrid({...poland, orderedAxes: ['Easting', 'Northing']})
      .matrices?.[0].origin
  ).toEqual(pointOfOrigin);
  expect(convertOGCTileMatrixSetToTileGrid(poland, {axisOrder: 'xy'}).matrices?.[0].origin).toEqual(
    pointOfOrigin
  );

  // The Gauss-Kruger CRS likewise abbreviates northing X, including a versioned identifier.
  expect(
    convertOGCTileMatrixSetToTileGrid({...poland, crs: 'urn:ogc:def:crs:EPSG:9.9:31467'})
      .matrices?.[0].origin
  ).toEqual([500000, 700000]);

  // EPSG:3035 instead abbreviates northing Y; the authority's first-axis order alone is not enough.
  expect(
    convertOGCTileMatrixSetToTileGrid({
      crs: 'EPSG:3035',
      orderedAxes: ['Y', 'X'],
      tileMatrices
    }).matrices?.[0].origin
  ).toEqual([500000, 700000]);
});

test.each([
  21781, 23700, 2176, 2177, 2178, 2179
])('convertOGCTileMatrixSetToTileGrid uses the coordinate system of EPSG:%s', code => {
  const pointOfOrigin = [700000, 500000];
  const tileMatrices = [{id: '0', cellSize: 1, pointOfOrigin}];
  const eastFirst = code === 21781 || code === 23700;
  const orderedAxes = eastFirst ? ['Y', 'X'] : ['x', 'y'];
  const expected = eastFirst ? pointOfOrigin : [500000, 700000];
  const matrixSet = {crs: 'EPSG:' + code, tileMatrices};
  const origin = (axes?: string[]) =>
    convertOGCTileMatrixSetToTileGrid({...matrixSet, orderedAxes: axes}).matrices?.[0].origin;
  expect(origin()).toEqual(expected);
  expect(origin(orderedAxes)).toEqual(expected);
  expect(origin([...orderedAxes].reverse())).toEqual([...expected].reverse());
});

test.each([
  {crs: 'EPSG:5513', point: [300, 100], axes: ['X', 'Y']},
  {crs: 'urn:ogc:def:crs:EPSG::29371', point: [100, 300], axes: ['Y', 'X']},
  {crs: {uri: 'https://www.opengis.net/def/crs/EPSG/0/2046'}, point: [100, 300], axes: ['Y', 'X']},
  {crs: 'EPSG:5017', point: [300, 100], axes: ['P', 'M']}
])('converts westing and southing to east-positive and north-positive tile bounds ($crs)', ({
  crs,
  point,
  axes
}) => {
  for (const cornerOfOrigin of ['topLeft', 'bottomLeft'] as const) {
    const matrixSet = {
      crs,
      tileMatrices: [
        {
          id: '0',
          cellSize: 2,
          pointOfOrigin: point,
          cornerOfOrigin,
          tileWidth: 10,
          tileHeight: 5,
          matrixWidth: 4,
          matrixHeight: 4
        }
      ]
    };
    const reversed = {
      ...matrixSet,
      tileMatrices: [{...matrixSet.tileMatrices[0], pointOfOrigin: [...point].reverse()}]
    };
    for (const grid of [
      convertOGCTileMatrixSetToTileGrid(matrixSet),
      convertOGCTileMatrixSetToTileGrid({...matrixSet, orderedAxes: axes}),
      convertOGCTileMatrixSetToTileGrid({...reversed, orderedAxes: [...axes].reverse()}),
      convertOGCTileMatrixSetToTileGrid(reversed, {axisOrder: axes[0] === 'Y' ? 'yx' : 'xy'})
    ]) {
      const matrix = grid.tileMatrixSet!.matrices[0];
      expect(matrix.origin).toEqual([-100, -300]);
      expect(getTileBounds(matrix, 2, 1)).toEqual(
        cornerOfOrigin === 'topLeft' ? [-60, -320, -40, -310] : [-60, -290, -40, -280]
      );
    }
  }
});

test('convertOGCTileMatrixSetToTileGrid axisOrder overrides orderedAxes and the table', () => {
  const convert = (orderedAxes: string[] | undefined, axisOrder: 'xy' | 'yx') =>
    convertOGCTileMatrixSetToTileGrid(
      {
        crs: 'http://www.opengis.net/def/crs/EPSG/0/3035',
        orderedAxes,
        tileMatrices: [{id: '0', cellSize: 1, pointOfOrigin: [5500000, 2000000]}]
      },
      {axisOrder}
    ).matrices?.[0].origin;
  expect(convert(undefined, 'xy')).toEqual([5500000, 2000000]);
  expect(convert(['Y', 'X'], 'xy')).toEqual([5500000, 2000000]);
  expect(convert(['E', 'N'], 'yx')).toEqual([2000000, 5500000]);
});

test('OGCAPITilesSource passes the axisOrder option to the tile grid', async () => {
  const tileMatrixSet: OGCTileMatrixSet = {
    crs: 'http://www.opengis.net/def/crs/EPSG/0/3035',
    tileMatrices: [
      {
        id: '0',
        cellSize: 4000,
        pointOfOrigin: [5500000, 2000000],
        tileWidth: 256,
        tileHeight: 256,
        matrixWidth: 5,
        matrixHeight: 5
      }
    ]
  };
  const source = OGCAPITilesLoader.createDataSourceSync('https://example.com/ogcapi', {
    'ogc-api': {tileMatrixSet}
  });
  const fetchLandingPage = async () => new Response(JSON.stringify({title: 'Demo API'}));
  source.fetch = fetchLandingPage;
  expect((await source.getMetadata()).tileGrid?.origin).toEqual([2000000, 5500000]);
  source.setProps({'ogc-api': {axisOrder: 'xy'}});
  // setProps() replaces the fetch function.
  source.fetch = fetchLandingPage;
  expect((await source.getMetadata()).tileGrid?.origin).toEqual([5500000, 2000000]);
});

test('TileSourceAdapter restores native westing and southing for WMS BBOX', async () => {
  const grid = convertOGCTileMatrixSetToTileGrid({
    crs: 'EPSG:5513',
    tileMatrices: [
      {
        id: '0',
        cellSize: 2,
        pointOfOrigin: [300, 100],
        tileWidth: 10,
        tileHeight: 5,
        matrixWidth: 4,
        matrixHeight: 4
      }
    ]
  });
  const source = WMSLoader.createDataSourceSync('https://example.com/wms', {});
  const getMap = vi.spyOn(source, 'getMap').mockImplementation(async parameters => {
    const url = new URL(source.getMapURL(parameters));
    expect(url.searchParams.get('CRS')).toBe('EPSG:5513');
    expect(url.searchParams.get('BBOX')).toBe('310,40,320,60');
    return {} as Awaited<ReturnType<typeof source.getMap>>;
  });
  await new TileSourceAdapter(source, grid).getTile({x: 2, y: 1, z: 0, layers: ['x']});
  expect(getMap).toHaveBeenCalledOnce();
});

/** A WKT definition whose declared coordinates are northing, then easting. */
const NORTHING_FIRST_WKT =
  'PROJCRS["Local survey",CS[Cartesian,2],AXIS["Northing",north],AXIS["Easting",east],LENGTHUNIT["foot",0.3048]]';

/** Equivalent axis declaration in PROJJSON. */
const NORTHING_FIRST_PROJJSON = {
  type: 'ProjectedCRS',
  name: 'Local survey',
  coordinate_system: {
    subtype: 'Cartesian',
    axis: [
      {name: 'Northing', abbreviation: 'N', direction: 'north', unit: 'foot'},
      {name: 'Easting', abbreviation: 'E', direction: 'east', unit: 'foot'}
    ]
  }
};

test.each([
  {definition: {wkt: NORTHING_FIRST_WKT}, expected: NORTHING_FIRST_WKT},
  {definition: {wkt: NORTHING_FIRST_PROJJSON}, expected: NORTHING_FIRST_PROJJSON},
  {definition: {referenceSystem: NORTHING_FIRST_PROJJSON}, expected: NORTHING_FIRST_PROJJSON}
])('OGC tile metadata retains a structured definition and uses its declared axes', async ({
  definition,
  expected
}) => {
  const uri = 'https://example.invalid/crs/local-survey';
  const tileMatrixSet: OGCTileMatrixSet = {
    crs: {uri, ...definition},
    tileMatrices: [
      {
        id: 'survey',
        scaleDenominator: 1088.5714285714287,
        pointOfOrigin: [2000, 1000],
        tileWidth: 256,
        tileHeight: 128,
        matrixWidth: 2,
        matrixHeight: 2
      }
    ]
  };
  const source = OGCAPITilesLoader.createDataSourceSync('https://example.invalid/ogc', {
    core: {fetch: async () => Response.json({title: 'Local survey'})},
    'ogc-api': {tileMatrixSet, metersPerUnit: 0.3048}
  });
  const {tileGrid} = await source.getMetadata();
  expect(tileGrid?.crs).toBe(uri);
  expect(tileGrid?.crsDefinition).toEqual(expected);
  const matrix = tileGrid!.tileMatrixSet!.matrices[0];
  expect(matrix.origin).toEqual([1000, 2000]);
  expect(matrix.resolution).toBeCloseTo(1);
  expect(getTileBounds(matrix, 1, 1)).toEqual([
    expect.closeTo(1256),
    expect.closeTo(1744),
    expect.closeTo(1512),
    expect.closeTo(1872)
  ]);

  const identifierless = convertOGCTileMatrixSetToTileGrid({...tileMatrixSet, crs: definition});
  expect(identifierless.crsDefinition).toEqual(expected);
  expect(identifierless.tileMatrixSet).toBeUndefined();
});

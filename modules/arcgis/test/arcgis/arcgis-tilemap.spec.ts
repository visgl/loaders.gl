// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {ArcGISMapTileLoader, ArcGISVectorTileServerLoader} from '@loaders.gl/arcgis/bundled';

const mapURL = 'https://example.com/MapServer?token=abc';
const vectorURL = 'https://example.com/VectorTileServer?token=abc';
const tile = {x: 9, y: 17, z: 5};

test('MapServer batches native levels, handles clipped blocks, and preserves order and duplicates', async () => {
  const source = ArcGISMapTileLoader.createDataSourceSync(mapURL, {
    'arcgis-map-server': {mode: 'cached', metadata: {tileInfo: {lods: [{level: 7}]}}}
  });
  const signal = new AbortController().signal;
  const fetch = vi.fn(async () =>
    Response.json({
      adjusted: true,
      location: {left: 8, top: 16, width: 2, height: 2},
      data: [0, 0, 1, 0]
    })
  );
  source.fetch = fetch;
  const a = {...tile, z: 0};
  const b = {...a, x: 8, tileMatrix: '7'};
  expect(await source.getTileAvailability([a, b, {...a, x: 10}, b], signal)).toEqual([
    false,
    true,
    undefined,
    true
  ]);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith(
    'https://example.com/MapServer/tilemap/7/16/8/8/8?token=abc&f=json',
    {signal}
  );
});

test('MapServer distinguishes missing bundles, unavailable endpoints and malformed blocks', async () => {
  const source = ArcGISMapTileLoader.createDataSourceSync(mapURL, {
    'arcgis-map-server': {mode: 'cached'}
  });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({error: {code: 422}}))
    .mockResolvedValueOnce(new Response(null, {status: 422}))
    .mockResolvedValueOnce(new Response(null, {status: 404}))
    .mockResolvedValueOnce(
      Response.json({location: {left: 32, top: 16, width: 2, height: 1}, data: [0]})
    )
    .mockResolvedValueOnce(
      Response.json({location: {left: 40, top: 16, width: 1, height: 1}, data: [2]})
    );
  source.fetch = fetch;
  expect(
    await source.getTileAvailability([8, 16, 24, 32, 40].map(x => ({...tile, x, y: 16})))
  ).toEqual([false, false, undefined, undefined, undefined]);
  expect(fetch).toHaveBeenCalledTimes(5);
});

test('MapServer avoids probing dynamic exports and templates', async () => {
  for (const options of [
    {mode: 'dynamic' as const},
    {metadata: {}},
    {urlTemplate: 'https://example.com/{z}'}
  ]) {
    const source = ArcGISMapTileLoader.createDataSourceSync(mapURL, {'arcgis-map-server': options});
    const fetch = vi.fn();
    source.fetch = fetch;
    expect(await source.getTileAvailability([tile])).toEqual([undefined]);
    expect(fetch).not.toHaveBeenCalled();
  }
});

test('VectorTileServer reads a single quadtree and leaves external subtrees unknown', async () => {
  const source = ArcGISVectorTileServerLoader.createDataSourceSync(vectorURL, {});
  const fetch = vi.fn(async () => Response.json({index: [[1, 0, 0, 1], 0, 1, 2]}));
  source.fetch = fetch;
  const tiles = [
    [0, 0, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
    [1, 0, 2],
    [1, 1, 2],
    [0, 2, 2],
    [3, 3, 2],
    [4, 0, 2]
  ];
  expect(await source.getTileAvailability(tiles.map(([x, y, z]) => ({x, y, z})))).toEqual([
    true,
    true,
    false,
    true,
    undefined,
    false,
    true,
    false,
    undefined,
    undefined
  ]);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith(
    'https://example.com/VectorTileServer/tilemap?token=abc&f=json',
    {signal: undefined}
  );
});

test.each([
  {status: 422, body: null},
  {status: 200, body: JSON.stringify({error: {code: 422}})}
])('VectorTileServer leaves availability unknown for a tilemap 422 ($status)', async ({
  status,
  body
}) => {
  const source = ArcGISVectorTileServerLoader.createDataSourceSync(vectorURL, {});
  source.fetch = vi.fn(async () => new Response(body, {status}));
  expect(await source.getTileAvailability([tile, {...tile, x: 10}])).toEqual([
    undefined,
    undefined
  ]);
});

test('Tilemap validates inputs, preserves cancellation and reports service failures', async () => {
  const source = ArcGISVectorTileServerLoader.createDataSourceSync(vectorURL, {});
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({error: {code: 498}}))
    .mockResolvedValueOnce(new Response(null, {status: 503}))
    .mockResolvedValueOnce(Response.json({error: {code: 404}}))
    .mockResolvedValueOnce(Response.json({index: [0]}));
  source.fetch = fetch;
  expect(await source.getTileAvailability([])).toEqual([]);
  await expect(source.getTileAvailability([tile], AbortSignal.abort())).rejects.toMatchObject({
    name: 'AbortError'
  });
  await expect(source.getTileAvailability([{...tile, x: -1}])).rejects.toThrow(RangeError);
  await expect(source.getTileAvailability([{...tile, tileMatrix: 'x'}])).rejects.toThrow(
    RangeError
  );
  expect(fetch).not.toHaveBeenCalled();
  await expect(source.getTileAvailability([tile])).rejects.toThrow('498');
  await expect(source.getTileAvailability([tile])).rejects.toThrow('503');
  expect(await source.getTileAvailability([tile])).toEqual([undefined]);
  expect(await source.getTileAvailability([tile])).toEqual([undefined]);
});

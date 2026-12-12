// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {
  fetchExampleData,
  runFixedFrameExample
} from '../../../../examples-experimental/tile-matrix-fixed-frame/example.mjs';

test('fixed UTM frame requests only covered native matrix URLs through the actual OGC source', async () => {
  const fetcher = vi.fn((url: RequestInfo | URL, _options?: RequestInit) => fetchExampleData(url));
  const signal = new AbortController().signal;
  const {tiles, content} = await runFixedFrameExample(fetcher, signal);
  expect(
    tiles.map(tile => ({index: tile.index, matrix: tile.tileMatrix, size: tile.tileSize}))
  ).toEqual([
    {index: {x: 0, y: 1, z: 1}, matrix: 'survey:detail', size: [256, 128]},
    {index: {x: 0, y: 2, z: 1}, matrix: 'survey:detail', size: [256, 128]}
  ]);
  expect(fetcher.mock.calls.map(([url]) => String(url))).toEqual([
    'https://example.invalid/ogc',
    'https://example.invalid/ogc/tiles/survey%3Adetail/1/0',
    'https://example.invalid/ogc/tiles/survey%3Adetail/2/0'
  ]);
  for (const [, options] of fetcher.mock.calls.slice(1)) expect(options?.signal).toBe(signal);
  expect(content.map(buffer => [...new Uint8Array(buffer)])).toEqual([
    [1, 2, 3],
    [1, 2, 3]
  ]);
});

test('shared Tileset2D requests canonical native tiles through the actual OGC source', async () => {
  const {MATRIX_SET, FRAME} = await import(
    '../../../../examples-experimental/tile-matrix-fixed-frame/example.mjs'
  );
  const {OGCAPITilesSource} = await import('@loaders.gl/ogc/wms/bundled');
  const {Tileset2D, createTileMatrixTileset2DAdapter} = await import(
    '@loaders.gl/tiles/tileset-2d'
  );
  const fetcher = vi.fn((url: RequestInfo | URL, _options?: RequestInit) => fetchExampleData(url));
  const source = new OGCAPITilesSource('https://example.invalid/ogc', {
    core: {fetch: fetcher},
    'ogc-api': {
      tileTemplate: 'https://example.invalid/ogc/tiles/{tileMatrix}/{tileRow}/{tileCol}',
      tileMatrixSet: MATRIX_SET,
      tileMatrixSetLimits: [
        {tileMatrix: 'survey:detail', minTileRow: 1, maxTileRow: 2, minTileCol: 1, maxTileCol: 1}
      ]
    }
  });
  const metadata = await source.getMetadata();
  const adapter = createTileMatrixTileset2DAdapter(metadata.tileGrid!, {
    cacheNamespace: 'offline-utm'
  });
  const tileset = Tileset2D.fromTileSource(source, {adapter});
  const indices = tileset.getTileIndices({viewState: FRAME, zRange: null});
  const tiles = indices.map(index => tileset.getTile(index, true));
  const content = await Promise.all(tiles.map(tile => tile.whenReady()));
  const tileRequests = fetcher.mock.calls.filter(([url]) => String(url).includes('/ogc/tiles/'));
  expect(tileRequests.map(([url]) => String(url))).toEqual([
    'https://example.invalid/ogc/tiles/survey%3Adetail/1/0',
    'https://example.invalid/ogc/tiles/survey%3Adetail/2/0'
  ]);
  expect(tiles.map(tile => [tile.tileMatrix, tile.tileSize, tile.parent])).toEqual([
    ['survey:detail', [256, 128], null],
    ['survey:detail', [256, 128], null]
  ]);
  expect(content.map(buffer => [...new Uint8Array(buffer as ArrayBuffer)])).toEqual([
    [1, 2, 3],
    [1, 2, 3]
  ]);
  for (const [, options] of tileRequests) expect(options?.signal).toBeInstanceOf(AbortSignal);
  tileset.finalize();
});

test.each([
  'grid',
  'dimension'
] as const)('projected OGC requests discard late tiles after a %s change', async changed => {
  const {MATRIX_SET, FRAME} = await import(
    '../../../../examples-experimental/tile-matrix-fixed-frame/example.mjs'
  );
  const {OGCAPITilesSource} = await import('@loaders.gl/ogc/wms/bundled');
  const {Tileset2D, createTileMatrixTileset2DAdapter} = await import(
    '@loaders.gl/tiles/tileset-2d'
  );
  const tileTemplate = 'https://example.invalid/ogc/tiles/{tileMatrix}/{tileRow}/{tileCol}';
  let startFirstRequest!: (request: RequestInit) => void;
  let completeFirstRequest!: (response: Response) => void;
  const firstRequest = new Promise<RequestInit>(resolve => {
    startFirstRequest = resolve;
  });
  const delayedResponse = new Promise<Response>(resolve => {
    completeFirstRequest = resolve;
  });
  const tileURLs: string[] = [];
  const fetcher = vi.fn(async (url: RequestInfo | URL, options?: RequestInit) => {
    const requestURL = String(url);
    if (!requestURL.includes('/ogc/tiles/')) return fetchExampleData(url);
    tileURLs.push(requestURL);
    if (tileURLs.length === 1) {
      startFirstRequest(options!);
      return delayedResponse;
    }
    return new Response(new Uint8Array([2]));
  });
  const source = new OGCAPITilesSource('https://example.invalid/ogc', {
    core: {fetch: fetcher},
    'ogc-api': {
      tileTemplate: tileTemplate + '?time=old',
      tileMatrixSet: MATRIX_SET,
      tileMatrixSetLimits: [
        {tileMatrix: 'survey:detail', minTileRow: 1, maxTileRow: 1, minTileCol: 1, maxTileCol: 1}
      ]
    }
  });
  const {tileGrid} = await source.getMetadata();
  const adapter = createTileMatrixTileset2DAdapter(tileGrid!, {cacheNamespace: 'time=old'});
  const tileset = Tileset2D.fromTileSource(source, {adapter});
  const discarded = vi.fn();
  const loaded = vi.fn();
  tileset.subscribe({onTileDiscard: discarded, onTileLoad: loaded});
  try {
    const [oldIndex] = tileset.getTileIndices({viewState: FRAME, zRange: null});
    const oldTile = tileset.getTile(oldIndex, true);
    const oldLoad = oldTile.whenReady();
    const {signal} = await firstRequest;
    tileset.prepareTiles();
    expect(tileset.tiles).toEqual([oldTile]);

    if (changed === 'grid') {
      source.setProps({
        'ogc-api': {
          tileMatrixSet: {
            ...MATRIX_SET,
            tileMatrices: MATRIX_SET.tileMatrices.map(matrix => ({
              ...matrix,
              pointOfOrigin: [matrix.pointOfOrigin[0] + 16, matrix.pointOfOrigin[1]]
            }))
          }
        }
      });
    } else {
      source.setProps({'ogc-api': {tileTemplate: tileTemplate + '?time=new'}});
    }
    const replacementMetadata = await source.getMetadata();
    const replacementAdapter = createTileMatrixTileset2DAdapter(replacementMetadata.tileGrid!, {
      cacheNamespace: changed === 'dimension' ? 'time=new' : 'time=old'
    });
    tileset.setOptions({adapter: replacementAdapter});
    expect(signal?.aborted).toBe(true);
    tileset.prepareTiles();
    expect(tileset.tiles).toEqual([]);

    const [newIndex] = tileset.getTileIndices({viewState: FRAME, zRange: null});
    expect(newIndex).toEqual(oldIndex);
    const newTile = tileset.getTile(newIndex, true);
    expect(newTile).not.toBe(oldTile);
    expect(newTile.bbox).toMatchObject({left: changed === 'grid' ? 500016 : 500000});
    expect(new Uint8Array((await newTile.whenReady()) as ArrayBuffer)).toEqual(new Uint8Array([2]));
    completeFirstRequest(new Response(new Uint8Array([1])));
    await oldLoad;
    expect(discarded).toHaveBeenCalledTimes(1);
    expect(discarded.mock.calls[0][0]).toBe(oldTile);
    expect(loaded).toHaveBeenCalledTimes(1);
    expect(loaded.mock.calls[0][0]).toBe(newTile);
    tileset.prepareTiles();
    expect(tileset.tiles).toEqual([newTile]);
    expect(tileURLs).toEqual([
      'https://example.invalid/ogc/tiles/survey%3Adetail/1/0?time=old',
      'https://example.invalid/ogc/tiles/survey%3Adetail/1/0?time=' +
        (changed === 'dimension' ? 'new' : 'old')
    ]);
  } finally {
    tileset.finalize();
  }
});

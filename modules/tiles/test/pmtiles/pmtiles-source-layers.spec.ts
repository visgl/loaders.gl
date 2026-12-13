// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterEach, describe, expect, test, vi} from 'vitest';
import {PMTiles, type Header} from 'pmtiles';
import {createDataSourceSync} from '@loaders.gl/core';
import {createWebMercatorTileGrid, type CoreAPI} from '@loaders.gl/core/loader-utils';
import {parsePMTilesHeader} from '../../src/pmtiles/lib/parse-pmtiles';
import {PMTilesLoaderWithParser} from '../../src/pmtiles/pmtiles-loader-with-parser';

import {MLTLoader} from '@loaders.gl/tiles/mlt';
import type {MVTLoaderOptions} from '@loaders.gl/tiles/mvt';
import {MVTLoader} from '@loaders.gl/tiles/mvt';
import {PMTilesTileSource, type PMTilesSourceLoaderOptions} from '../../src/pmtiles/pmtiles-source';

/** Creates a valid compact PMTiles header for source metadata tests. */
function createHeader(tileType = 1): Header {
  return {
    specVersion: 3,
    rootDirectoryOffset: 127,
    rootDirectoryLength: 0,
    jsonMetadataOffset: 127,
    jsonMetadataLength: 0,
    leafDirectoryOffset: 127,
    leafDirectoryLength: 0,
    tileDataOffset: 127,
    tileDataLength: 0,
    addressedTilesCount: 0,
    tileEntriesCount: 0,
    tileContentsCount: 0,
    clustered: true,
    internalCompression: 1,
    tileCompression: 1,
    tileType,
    minZoom: 1,
    maxZoom: 8,
    minLon: -10,
    minLat: -5,
    maxLon: 10,
    maxLat: 5,
    centerLon: 0,
    centerLat: 0,
    centerZoom: 4,
    etag: 'test'
  } as Header;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// The MVT and MLT payloads encode the same point at one quarter of the tile width.
test.each([
  ['application/vnd.mapbox-vector-tile', 'Ghl4AQoFcGxhY2UogCASCxIAGAEiBQmAEIAg'],
  ['application/vnd.maplibre-tile', 'GQEFcGxhY2WAIAEEAhACAQEAE0ICBIAQgCA=']
] as const)('PMTiles decodes %s in geographic or tile-local coordinates', async (tileMIMEType, bytes) => {
  vi.spyOn(PMTilesTileSource.prototype, 'getMetadata').mockResolvedValue({tileMIMEType} as Awaited<
    ReturnType<PMTilesTileSource['getMetadata']>
  >);
  const payload = Uint8Array.from(atob(bytes), character => character.charCodeAt(0)).buffer;
  for (const coordinates of [undefined, 'local'] as const) {
    const source = createDataSourceSync(new Blob([]), [PMTilesLoaderWithParser], {
      core: {worker: false},
      pmtiles: {shape: 'geojson-table', ...(coordinates && {coordinates})}
    }) as PMTilesTileSource;
    vi.spyOn(source, 'getTile').mockResolvedValue(payload.slice(0));
    const tile = await source.getVectorTile({x: 0, y: 0, z: 0});
    expect(tile).toMatchObject({
      shape: 'geojson-table',
      features: [{geometry: {type: 'Point', coordinates: coordinates ? [0.25, 0.5] : [-90, 0]}}]
    });
  }
});

test.each([
  ['application/vnd.mapbox-vector-tile', 'mvt', MVTLoader],
  ['application/vnd.maplibre-tile', 'mlt', MLTLoader]
] as const)('PMTiles forwards flat parser options for %s with source shape precedence', async (tileMIMEType, namespace, loader) => {
  vi.spyOn(PMTilesTileSource.prototype, 'getMetadata').mockResolvedValue({tileMIMEType} as Awaited<
    ReturnType<PMTilesTileSource['getMetadata']>
  >);
  const parse = vi.fn(async () => ({shape: 'arrow'}));
  const source = new PMTilesTileSource(
    new Blob([]),
    {
      core: {worker: false},
      pmtiles: {shape: 'arrow'},
      mvt: {shape: 'geojson-table', layers: ['roads']},
      mlt: {shape: 'geojson-table', layers: ['roads']}
    },
    {parse} as unknown as CoreAPI
  );
  vi.spyOn(source, 'getTile').mockResolvedValue(new ArrayBuffer(1));
  await source.getVectorTile({x: 0, y: 0, z: 0});
  expect(parse).toHaveBeenCalledWith(
    expect.any(ArrayBuffer),
    loader,
    expect.objectContaining({
      core: {worker: false},
      [namespace]: expect.objectContaining({
        shape: 'arrow',
        layers: ['roads'],
        tileIndex: {x: 0, y: 0, z: 0}
      })
    })
  );
});

test.each([
  {loadOptions: {mvt: {shape: 'binary-geometry'}}},
  {core: {loadOptions: {mvt: {shape: 'binary-geometry'}}}}
])('createDataSource rejects removed PMTiles option wrappers before fetching', options => {
  expect(() =>
    createDataSourceSync(
      'memory://tiles.pmtiles',
      [PMTilesLoaderWithParser],
      options as unknown as PMTilesSourceLoaderOptions
    )
  ).toThrow('Use core and root loader namespaces directly');
});

test('PMTilesTileSource#getVectorTile falls back to Arrow without overriding inherited shape', async () => {
  const receivedOptions: MVTLoaderOptions[] = [];
  const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
    metadata: Promise.resolve({}),
    options: {pmtiles: {}},
    loadOptions: {mvt: {shape: 'binary-geometry'}},
    coreApi: {
      async parse(_data: unknown, _loader: unknown, options: MVTLoaderOptions) {
        receivedOptions.push(options);
        return {shape: 'binary-geometry'};
      }
    } as unknown as CoreAPI,
    async getTile() {
      return new ArrayBuffer(1);
    }
  }) as PMTilesTileSource;

  await source.getVectorTile({x: 2, y: 1, z: 3});

  expect(receivedOptions[0].mvt?.shape).toBe('binary-geometry');
});

test('PMTilesTileSource#getVectorTile forwards requested layers to the decoder', async () => {
  const receivedOptions: MVTLoaderOptions[] = [];
  const receivedLoaders: unknown[] = [];
  const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
    metadata: Promise.resolve({}),
    options: {pmtiles: {shape: 'arrow'}},
    loadOptions: {mvt: {layerProperty: 'sourceLayer', layers: ['fallback']}},
    coreApi: {
      async parse(_data: unknown, loaders: unknown, options: MVTLoaderOptions) {
        receivedLoaders.push(loaders);
        receivedOptions.push(options);
        return {shape: 'arrow'};
      }
    } as unknown as CoreAPI,
    async getTile() {
      return new ArrayBuffer(1);
    }
  }) as PMTilesTileSource;

  await source.getVectorTile({x: 2, y: 1, z: 3, layers: ['roads']});
  await source.getVectorTile({x: 2, y: 1, z: 3, layers: []});

  expect(receivedOptions[0].mvt).toMatchObject({
    shape: 'arrow',
    coordinates: 'wgs84',
    tileIndex: {x: 2, y: 1, z: 3},
    layerProperty: 'sourceLayer',
    layers: ['roads']
  });
  expect(receivedOptions[1].mvt?.layers).toEqual(['fallback']);
  expect(receivedLoaders).toEqual([MVTLoader, MVTLoader]);
});

test('PMTilesTileSource#getVectorTile uses the MLT decoder for MLT archives', async () => {
  let receivedLoader: unknown;
  let receivedOptions: unknown;
  const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
    options: {pmtiles: {shape: 'arrow'}},
    loadOptions: {mlt: {layers: ['fallback']}},
    mimeType: null,
    metadata: Promise.resolve({tileMIMEType: 'application/vnd.maplibre-tile'}),
    coreApi: {
      async parse(_data: unknown, loaders: unknown, options: unknown) {
        receivedLoader = loaders;
        receivedOptions = options;
        return {shape: 'arrow'};
      }
    } as unknown as CoreAPI,
    async getTile() {
      return new ArrayBuffer(1);
    }
  }) as PMTilesTileSource;

  await source.getVectorTile({x: 2, y: 1, z: 3, layers: ['roads']});

  expect(receivedLoader).toBe(MLTLoader);
  expect(receivedOptions).toMatchObject({
    mlt: {
      shape: 'arrow',
      coordinates: 'wgs84',
      tileIndex: {x: 2, y: 1, z: 3},
      layers: ['roads']
    }
  });
});

test('PMTilesTileSource#getVectorTile rejects columnar-table output for MLT archives', async () => {
  const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
    options: {pmtiles: {shape: 'columnar-table'}},
    loadOptions: {},
    mimeType: null,
    metadata: Promise.resolve({tileMIMEType: 'application/vnd.maplibre-tile'}),
    coreApi: {} as CoreAPI,
    async getTile() {
      return new ArrayBuffer(1);
    }
  }) as PMTilesTileSource;

  await expect(source.getVectorTile({x: 2, y: 1, z: 3, layers: ['roads']})).rejects.toThrow(
    'columnar-table shape is not supported for MLT tiles'
  );
});

describe('PMTilesTileSource runtime paths', () => {
  test('loads schema and normalized metadata', async () => {
    const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
      metadata: Promise.resolve({}),
      options: {attributions: ['enabled'], core: {attributions: ['application']}},
      loadOptions: {},
      pmtiles: {
        getHeader: vi.fn(async () => createHeader()),
        getMetadata: vi.fn(async () => ({name: 'tiles', vector_layers: []}))
      },
      mimeType: null
    }) as PMTilesTileSource;

    await expect(source.getSchema()).resolves.toEqual({fields: [], metadata: {}});
    const metadata = await source.getMetadata();
    expect(metadata).toMatchObject({
      name: 'tiles',
      tileMIMEType: 'application/vnd.mapbox-vector-tile'
    });
    expect(metadata.attributions).toEqual(['application']);
    expect(source.mimeType).toBe('application/vnd.mapbox-vector-tile');
  });

  test('returns tile bytes and reports missing or failed responses', async () => {
    const reportError = vi.fn();
    const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
      metadata: Promise.resolve({}),
      url: 'memory://tiles',
      reportError,
      getZxyBatched: vi
        .fn()
        .mockResolvedValueOnce({data: new Uint8Array([1, 2]).buffer})
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('range failed'))
    }) as any;

    await expect(source.getTile({x: 1, y: 2, z: 3})).resolves.toEqual(
      new Uint8Array([1, 2]).buffer
    );
    await expect(source.getTile({x: 1, y: 2, z: 3})).resolves.toBeNull();
    await expect(source.getTile({x: 1, y: 2, z: 3})).resolves.toBeNull();
    expect(reportError).toHaveBeenCalledTimes(2);
  });

  test('dispatches tile data and batch helpers by MIME type', async () => {
    const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
      metadata: Promise.resolve({tileMIMEType: 'application/vnd.mapbox-vector-tile'}),
      getVectorTile: vi.fn(async parameters => ({kind: 'vector', parameters})),
      getImageTile: vi.fn(async parameters => ({kind: 'image', parameters})),
      getTile: vi.fn(async parameters => parameters)
    }) as any;

    await expect(source.getTileData({index: {x: 1, y: 2, z: 3}})).resolves.toMatchObject({
      kind: 'vector'
    });
    source.metadata = Promise.resolve({tileMIMEType: 'image/png'});
    await expect(source.getTileData({index: {x: 4, y: 5, z: 6}})).resolves.toMatchObject({
      kind: 'image'
    });
    expect(source.getTileBatch([{x: 1, y: 2, z: 3}])).toHaveLength(1);
    expect(source.getTileDataBatch([{index: {x: 1, y: 2, z: 3}}])).toHaveLength(1);
  });

  test('parses image and vector tiles and preserves inherited options', async () => {
    const parse = vi.fn(async (_data, loader, options) => ({loader: loader.id, options}));
    const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
      metadata: Promise.resolve({}),
      options: {pmtiles: {}},
      loadOptions: {mvt: {shape: 'binary-geometry', layers: ['fallback']}},
      coreApi: {parse} as unknown as CoreAPI,
      getTile: vi.fn(async () => new ArrayBuffer(1))
    }) as PMTilesTileSource;

    await expect(source.getImageTile({x: 0, y: 0, z: 0})).resolves.toMatchObject({
      loader: 'imagebitmap'
    });
    const vector = (await source.getVectorTile({x: 2, y: 3, z: 4, layers: 'roads'})) as any;
    expect(vector.options.mvt).toMatchObject({
      shape: 'binary-geometry',
      coordinates: 'wgs84',
      tileIndex: {x: 2, y: 3, z: 4},
      layers: ['roads']
    });
    source.getTile = vi.fn(async () => null);
    await expect(source.getImageTile({x: 0, y: 0, z: 0})).resolves.toBeNull();
    await expect(source.getVectorTile({x: 0, y: 0, z: 0})).resolves.toBeNull();
  });

  test('batches URL requests and directly reads Blob requests', async () => {
    vi.useFakeTimers();
    const getZxy = vi.fn(async (z, x, y) => ({data: new Uint8Array([z, x, y]).buffer}));
    const source = Object.assign(Object.create(PMTilesTileSource.prototype), {
      metadata: Promise.resolve({}),
      data: 'https://example.com/tiles.pmtiles',
      options: {pmtiles: {tileBatchDelayMs: 5}},
      pmtiles: {getZxy},
      pendingTileRequests: [],
      tileBatchTimer: null
    }) as any;
    const first = source.getZxyBatched(1, 2, 3);
    const second = source.getZxyBatched(4, 5, 6);
    expect(getZxy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5);
    await expect(first).resolves.toBeTruthy();
    await expect(second).resolves.toBeTruthy();
    expect(getZxy).toHaveBeenCalledTimes(2);

    source.data = new Blob();
    await expect(source.getZxyBatched(7, 8, 9)).resolves.toBeTruthy();
    expect(getZxy).toHaveBeenLastCalledWith(7, 8, 9, undefined);
  });
});

test('PMTiles resolves native matrix IDs and sparse tiles without changing archive coverage', async () => {
  vi.spyOn(PMTilesTileSource.prototype, 'getMetadata').mockResolvedValue({
    ...parsePMTilesHeader(createHeader(), null),
    tileGrid: createWebMercatorTileGrid(3, 4)
  });
  const source = new PMTilesTileSource(new Blob([]), {});
  const getTile = vi.spyOn(source.pmtiles, 'getZxy').mockResolvedValue(undefined);
  expect(await source.getTile({z: 0, x: 1, y: 2, tileMatrix: '4'})).toBeNull();
  expect(getTile).toHaveBeenCalledWith(4, 1, 2, undefined);
  expect(await source.getTile({z: 4, x: 16, y: 0})).toBeNull();
  expect(getTile).toHaveBeenCalledOnce();
  await expect(source.getTile({z: 0, x: 0, y: 0, tileMatrix: 'missing'})).rejects.toThrow(
    /Unknown/
  );
});

test.each([
  'getTile',
  'getVectorTile',
  'getTileData'
] as const)('PMTiles %s aborts metadata waiting without cancelling the shared read', async method => {
  let finishMetadata!: (metadata: ReturnType<typeof parsePMTilesHeader>) => void;
  const metadata = new Promise<ReturnType<typeof parsePMTilesHeader>>(resolve => {
    finishMetadata = resolve;
  });
  vi.spyOn(PMTilesTileSource.prototype, 'getMetadata').mockReturnValue(metadata);
  const source = new PMTilesTileSource(new Blob([]), {});
  const lookup = vi
    .spyOn(source.pmtiles, 'getZxy')
    .mockResolvedValue({data: new Uint8Array([1]).buffer} as any);
  const controller = new AbortController();
  const parameters =
    method === 'getTileData'
      ? {index: {z: 3, x: 1, y: 2}, signal: controller.signal}
      : {z: 3, x: 1, y: 2, signal: controller.signal};
  const cancelled = source[method](parameters as any);
  const surviving = source.getTile({z: 3, x: 1, y: 2});
  const cancellation = expect(cancelled).rejects.toMatchObject({name: 'AbortError'});
  controller.abort();
  await cancellation;
  expect(lookup).not.toHaveBeenCalled();
  finishMetadata(parsePMTilesHeader(createHeader(), null));
  expect(await surviving).toBeInstanceOf(ArrayBuffer);
  expect(lookup).toHaveBeenCalledOnce();
});

test('PMTiles consumer selects native range and decoder zooms', async () => {
  vi.spyOn(PMTiles.prototype, 'getHeader').mockResolvedValue(createHeader());
  vi.spyOn(PMTiles.prototype, 'getMetadata').mockResolvedValue({});
  const range = vi
    .spyOn(PMTiles.prototype, 'getZxy')
    .mockResolvedValue({data: new ArrayBuffer(16)});
  const parse = vi.fn(async () => ({shape: 'arrow'}));
  const source = new PMTilesTileSource(new Blob([]), {}, {parse} as unknown as CoreAPI);
  const signal = new AbortController().signal;
  await source.getTileData({index: {z: 0, x: 2, y: 1}, tileMatrix: '3', signal});
  expect(range).toHaveBeenCalledWith(3, 2, 1, signal);
  expect(parse).toHaveBeenCalledWith(
    expect.any(ArrayBuffer),
    MVTLoader,
    expect.objectContaining({mvt: expect.objectContaining({tileIndex: {z: 3, x: 2, y: 1}})})
  );
});

test('PMTiles in-flight range cancellation rejects without reporting a missing tile', async () => {
  vi.spyOn(PMTiles.prototype, 'getHeader').mockResolvedValue(createHeader());
  vi.spyOn(PMTiles.prototype, 'getMetadata').mockResolvedValue({});
  let start!: () => void;
  const started = new Promise<void>(resolve => {
    start = resolve;
  });
  vi.spyOn(PMTiles.prototype, 'getZxy').mockImplementation(
    (_zoom, _column, _row, signal) =>
      new Promise((_resolve, reject) => {
        signal!.addEventListener('abort', () => reject(signal!.reason), {once: true});
        start();
      })
  );
  const onError = vi.fn();
  const source = new PMTilesTileSource(new Blob([]), {core: {onError}});
  const controller = new AbortController();
  const request = source.getTileData({index: {z: 3, x: 1, y: 1}, signal: controller.signal});
  const cancellation = expect(request).rejects.toMatchObject({name: 'AbortError'});
  await started;
  controller.abort();
  await cancellation;
  expect(onError).not.toHaveBeenCalled();
});

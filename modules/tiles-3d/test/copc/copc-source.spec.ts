// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import * as arrow from 'apache-arrow';
import {validateWriter} from 'test/common/conformance';
import {createDataSourceSync, encodeSync, fetchFile, parse, isBrowser} from '@loaders.gl/core';
import {COPCLoader, COPCTileSource, COPCWriter} from '@loaders.gl/tiles-3d/copc/bundled';
import {loadCOPCHierarchyPage, loadCOPCNodeData, openCOPC} from '../../src/copc/lib/copc-reader';
import {type COPCRangeReader} from '@loaders.gl/tiles-3d/copc';
import {LASLoader} from '@loaders.gl/pointclouds/las';
import {
  decodeLAZChunk,
  decodeLAZChunkTable,
  RangeRequestScheduler
} from '@loaders.gl/core/loader-utils';
import {
  deduceMeshSchema,
  makeMeshArrowTable,
  convertTableToMesh
} from '@loaders.gl/core/schema-utils';
import {getFloat16Value} from '@loaders.gl/core/schema';

const ELLIPSOID_FILE_PATH = 'modules/tiles-3d/test/copc/data/ellipsoid.copc.laz';
const ELLIPSOID_BROWSER_URL = new URL('./data/ellipsoid.copc.laz', import.meta.url).href;

/** Test surface for the protected progressive range iterator. */
class TestCOPCTileSource extends COPCTileSource {
  /** Replace the byte-range getter after normal source initialization. */
  setRangeGetter(getter: COPCRangeReader): void {
    this._readRange = getter;
  }

  /** Expose ordered range prefetching for focused scheduling tests. */
  readNodeRanges(
    node: {pointCount: number; pointDataOffset: number; pointDataLength: number},
    rangeChunkSize: number,
    rangeConcurrency: number,
    signal?: AbortSignal
  ): AsyncIterable<Uint8Array> {
    return this.loadCOPCNodeRangeChunks(node, rangeChunkSize, rangeConcurrency, signal);
  }

  /** Expose child-key generation for maximum-depth coverage. */
  readChildKeys(tileId: string): string[] {
    return this.getChildKeys(tileId);
  }

  /** Reads through the source's metadata prefix cache. */
  readCachedRange(begin: number, end: number, signal?: AbortSignal): Promise<Uint8Array> {
    return this._readRange(begin, end, signal);
  }
}

test('COPC atomic decoding preserves every selected attribute from progressive decoding', async () => {
  const source = new COPCTileSource(createWorkerCOPCBlob(8), {core: {worker: false}});
  const columns = [
    'POSITION',
    'COLOR_0',
    'NIR',
    'intensity',
    'classification',
    'synthetic',
    'keyPoint',
    'withheld',
    'overlap',
    'GPS_TIME',
    'scanAngle',
    'userData',
    'pointSourceId',
    'returnNumber',
    'numberOfReturns',
    'scannerChannel',
    'scanDirectionFlag',
    'edgeOfFlightLine'
  ] as const;
  try {
    const tile = await source.getRootTile();
    const atomic = await source.loadTileContent(tile, {columns});
    const progressive = source
      .loadTileContentInBatches(tile, {columns, batchSize: 40})
      [Symbol.asyncIterator]();
    const first = await progressive.next();
    expect(first.done).toBe(false);
    expect(first.value.pointCount).toBe(40);
    for (const column of columns) {
      if (column === 'POSITION' || column === 'COLOR_0') {
        expect(readCOPCContentColumn(atomic, column)).toEqual(
          readCOPCContentColumn(first.value, column)
        );
      } else {
        expect(Array.from(atomic!.data.getChild(column)!)).toEqual(
          Array.from(first.value.data.getChild(column)!)
        );
      }
    }
    expect(await progressive.next()).toMatchObject({done: true});
    const values = await source.getPoints({nodeIndex: [0, 0, 0, 0]});
    expect(values!.slice(0, 3)).toEqual([-20, -12, -15]);
    expect(values).toHaveLength(22);
    expect(values!.at(-1)).toBe(0);
  } finally {
    await source.close();
  }
});

test('COPC missing nodes return null and failures release the atomic decode slot', async () => {
  const source = new TestCOPCTileSource(createWorkerCOPCBlob(6), {
    copc: {decodeConcurrency: 1},
    core: {worker: false}
  });
  try {
    const tile = await source.getRootTile();
    expect(await source.loadTileContent({id: '1-1-1-1'})).toBeNull();
    expect(await source.getPoints({nodeIndex: [1, 1, 1, 1]})).toBeNull();
    expect((await source.getTile({x: 0, y: 0, z: 0} as any))!.slice(0, 3)).toEqual([-20, -12, -15]);
    await expect(source.loadTileContent(tile, {columns: ['NIR']})).rejects.toThrow(
      /NIR output requires PDRF 8/
    );
    await expect(source.loadTileContent(tile, {columns: ['EXTRA_BYTES']})).rejects.toThrow(
      /requires an Extra Bytes VLR/
    );
    const content = await source.loadTileContent(tile, {columns: ['POSITION']});
    expect(content!.pointCount).toBe(40);
    expect(content!.data.numCols).toBe(1);
  } finally {
    await source.close();
  }
});

test('COPC metadata prefix reads respect cancellation before and during initialization', async () => {
  const source = new TestCOPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  const controller = new AbortController();
  // The prefix read is shared with initialization; cancellation must not cancel that shared work.
  const read = source.readCachedRange(0, 4, controller.signal);
  controller.abort();
  try {
    await expect(read).rejects.toMatchObject({name: 'AbortError'});
    await source.initialize();
    await expect(source.readCachedRange(0, 4, controller.signal)).rejects.toMatchObject({
      name: 'AbortError'
    });
    expect(new TextDecoder().decode(await source.readCachedRange(0, 4))).toBe('LASF');
  } finally {
    await source.close();
  }
});

test('COPC range scheduling discards bytes cancelled while the fetch is pending', async () => {
  const source = new TestCOPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  const controller = new AbortController();
  try {
    await source.initialize();
    source.setRangeGetter(async () => {
      controller.abort();
      return new Uint8Array([1]);
    });
    await expect(
      source
        .readNodeRanges(
          {pointCount: 1, pointDataOffset: 0, pointDataLength: 1},
          1,
          1,
          controller.signal
        )
        [Symbol.asyncIterator]()
        .next()
    ).rejects.toThrow(/range request was aborted/);
  } finally {
    await source.close();
  }
});

test('COPC transfers the atomic slot to a queued live request after an active failure', async () => {
  const source = new TestCOPCTileSource(createWorkerCOPCBlob(6), {
    copc: {decodeConcurrency: 1},
    core: {worker: false}
  });
  try {
    const tile = await source.getRootTile();
    let rejectRange!: (error: Error) => void;
    let markStarted!: () => void;
    const started = new Promise<void>(resolve => {
      markStarted = resolve;
    });
    const pending = new Promise<Uint8Array>((_resolve, reject) => {
      rejectRange = reject;
    });
    source.setRangeGetter(() => {
      markStarted();
      return pending;
    });
    const active = source.loadTileContent(tile);
    const activeRejection = expect(active).rejects.toThrow('fixture range failed');
    await started;
    const controller = new AbortController();
    const queued = source.loadTileContent(tile, {signal: controller.signal});
    const queuedRejection = expect(queued).rejects.toThrow('fixture range failed');
    rejectRange(new Error('fixture range failed'));
    await Promise.all([activeRejection, queuedRejection]);
    expect(await source.loadTileContent({id: '1-1-1-1'})).toBeNull();
  } finally {
    await source.close();
  }
});

test('COPC schema reports all typed Extra Bytes widths from declared descriptors', async () => {
  const source = new COPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  try {
    const copc = (await source.getMetadata()).formatSpecificMetadata;
    const types = [
      'uint8',
      'int8',
      'uint16',
      'int16',
      'uint32',
      'int32',
      'uint64',
      'int64',
      'float32',
      'float64'
    ];
    const widths = [1, 1, 2, 2, 4, 4, 8, 8, 4, 8];
    copc.header.pointDataRecordLength += widths.reduce((total, width) => total + width, 0);
    copc.extraBytesDescriptors = types.map((name, index) => ({
      dataType: index + 1,
      options: 0,
      name,
      description: '',
      scale: 0,
      offset: 0,
      scales: [0, 0, 0] as [number, number, number],
      offsets: [0, 0, 0] as [number, number, number],
      data: new Uint8Array(192)
    }));
    const schema = await source.getSchema();
    for (const type of types)
      expect(schema.fields).toContainEqual({name: `EXTRA_BYTES_${type}`, type, nullable: false});
  } finally {
    await source.close();
  }
});

test('COPC retains Cartesian positions when a source projection cannot be resolved', async () => {
  const source = new COPCTileSource(createWorkerCOPCBlob(6), {
    copc: {sourceCoordinateSystem: 'EPSG:INVALID'},
    core: {worker: false}
  });
  try {
    const tile = await source.getRootTile();
    const content = await source.loadTileContent(tile, {columns: ['POSITION']});
    expect(content!.coordinateSystem).toBe('cartesian');
    expect(readCOPCContentColumn(content, 'POSITION')!.slice(0, 3)).toEqual([-20, -12, -15]);
  } finally {
    await source.close();
  }
});

test('COPC scans omit batches when all decoded rows fail a residual predicate', async () => {
  const source = new COPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  try {
    const iterator = source.scan({
      columns: ['X'],
      maximumLevel: 0,
      predicate: {op: '>', args: [{property: 'Intensity'}, 65535]},
      batchSize: 7
    });
    expect(await iterator.next()).toMatchObject({done: true});
  } finally {
    await source.close();
  }
});

test('COPC scans every PDRF 8 field and preserves projected tile origins', async () => {
  const source = new COPCTileSource(createWorkerCOPCBlob(8), {
    core: {worker: false},
    copc: {sourceCoordinateSystem: 'EPSG:3857', colorFormat: 'float32'}
  });
  try {
    const metadata = await source.getQueryMetadata();
    const columns = metadata.columns.map(column => column.name);
    expect(columns).toContain('Infrared');
    const batches = [];
    for await (const batch of source.scan({columns, batchSize: 2, maximumLevel: 0}))
      batches.push(batch);
    expect(batches.reduce((count, batch) => count + batch.numRows, 0)).toBe(40);
    expect(batches[0].getChild('Red')?.get(0)).toBe(0);
    expect(batches[0].getChild('Infrared')?.get(1)).toBe(101);
    const tile = await source.getRootTile();
    const content = await source.loadTileContent(tile);
    expect(content!.coordinateSystem).toBe('lnglat-offsets');
    expect(content!.cartographicOrigin).toEqual([0, 0, 0]);
    const position = content!.data.getChild('POSITION')!.get(0)!.toArray();
    expect(position[0]).toBeCloseTo(-0.000179663, 8);
    expect(position[1]).toBeCloseTo(-0.000107798, 8);
    expect(position[2]).toBe(-15);
    expect(content!.data.getChild('POSITION')!.get(0)!.toArray().every(Number.isFinite)).toBe(true);
    expect(await source.scan({limit: 0}).next()).toMatchObject({done: true});
  } finally {
    await source.close();
  }
});

test('COPC hierarchy streaming honors zero-page budgets and cancellation', async () => {
  const source = new COPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  try {
    expect(await source.loadHierarchyInBatches({maxPages: 0}).next()).toMatchObject({done: true});
    const controller = new AbortController();
    controller.abort();
    await expect(source.loadHierarchyInBatches({signal: controller.signal}).next()).rejects.toThrow(
      'hierarchy loading was aborted'
    );
  } finally {
    await source.close();
  }
});

test('COPC progressive range prefetch propagates failures and cancellation', async () => {
  const source = new TestCOPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  try {
    await source.initialize();
    source.setRangeGetter(async () => {
      throw new Error('range failed');
    });
    const node = {pointCount: 1, pointDataOffset: 0, pointDataLength: 10};
    await expect(source.readNodeRanges(node, 1, 2)[Symbol.asyncIterator]().next()).rejects.toThrow(
      'range failed'
    );
    const controller = new AbortController();
    controller.abort();
    await expect(
      source.readNodeRanges(node, 1, 2, controller.signal)[Symbol.asyncIterator]().next()
    ).rejects.toThrow('range request was aborted');
  } finally {
    await source.close();
  }
});

test('COPC source metadata identifies only COPC LAZ URLs', () => {
  expect(COPCLoader.testURL?.('https://example.test/file.COPC.LAZ?key=1')).toBe(true);
  expect(COPCLoader.testURL?.('file.laz')).toBe(false);
});

test('COPCWriter#writer conformance', () => {
  validateWriter(COPCWriter, 'COPCWriter');
});

test('COPCLoader#creates a source through createDataSource', async () => {
  const dataSource = createDataSourceSync(await createEllipsoidSourceData(), [COPCLoader], {
    core: {
      type: 'copc'
    },
    copc: {}
  });

  expect(dataSource).toBeInstanceOf(COPCTileSource);
});

test('COPCLoader uses the caller’s range scheduler for remote reads', async () => {
  const bytes = await (await createEllipsoidBlob()).arrayBuffer();
  const scheduler = new RangeRequestScheduler({coalesceDelayMs: 0});
  const scheduled = vi.spyOn(scheduler, 'scheduleRequest');
  const source = COPCLoader.createDataSourceSync('https://example.invalid/model.copc.laz', {
    core: {
      rangeRequestScheduler: scheduler,
      fetch: async (_url, options) => {
        const range = new Headers(options?.headers).get('Range')!;
        const [, first, last] = /^bytes=(\d+)-(\d+)$/.exec(range)!;
        const start = Number(first);
        const end = Math.min(Number(last), bytes.byteLength - 1);
        return new Response(bytes.slice(start, end + 1), {
          status: 206,
          headers: {'Content-Range': `bytes ${start}-${end}/${bytes.byteLength}`}
        });
      }
    }
  });
  try {
    await source.getMetadata();
    expect(scheduled).toHaveBeenCalled();
  } finally {
    await source.close();
  }
});

test('COPCLoader#conclusively reports common scan support', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  const metadata = await source.getQueryMetadata();

  expect(metadata.queryType).toBe('point-cloud');
  expect(metadata.execution).toEqual({status: 'supported', method: 'scan'});
  await source.close();
});

test('COPCLoader#scans bounded projected Arrow point batches with a global limit', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {
    core: {worker: false}
  });
  const metadata = await source.getQueryMetadata();
  const bounds = metadata.spatial?.bounds;
  expect(bounds).toBeTruthy();
  const batches = [];

  for await (const batch of source.scan({
    columns: ['X', 'Y', 'Z', 'Intensity'],
    predicate: {op: '>=', args: [{property: 'Intensity'}, 0]},
    bounds: {
      minimum: bounds!.minimum as [number, number, number],
      maximum: bounds!.maximum as [number, number, number]
    },
    maximumLevel: 0,
    limit: 25,
    batchSize: 10
  })) {
    batches.push(batch);
  }

  expect(batches.reduce((length, batch) => length + batch.numRows, 0)).toBe(25);
  expect(batches.every(batch => batch.numRows <= 10)).toBe(true);
  expect(batches[0].schema.fields.map(field => field.name)).toEqual(['X', 'Y', 'Z', 'Intensity']);
  for (const batch of batches) {
    for (const columnName of ['X', 'Y', 'Z', 'Intensity']) {
      expect(batch.getChild(columnName)).toBeTruthy();
    }
  }
  await source.close();
});

test('COPCLoader#normalizes boolean predicates and preserves empty projections', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {
    core: {worker: false}
  });
  const batches = [];

  for await (const batch of source.scan({
    columns: [],
    predicate: {op: '=', args: [{property: 'Synthetic'}, false]},
    maximumLevel: 0,
    limit: 2
  })) {
    batches.push(batch);
  }

  expect(batches.map(batch => batch.numRows)).toEqual([2]);
  expect(batches[0].numCols).toBe(0);
  await source.close();
});

test('COPCLoader#validates scan batch size and cancellation', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  const invalidScan = source.scan({batchSize: 0});
  await expect(invalidScan.next()).rejects.toThrow('batchSize');

  const controller = new AbortController();
  controller.abort();
  const cancelledScan = source.scan({signal: controller.signal});
  await expect(cancelledScan.next()).rejects.toMatchObject({name: 'AbortError'});
  await source.close();
});

test('COPCLoader#validates progressive decoding options and unavailable nodes', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  await source.initialize();

  await expect(source.loadTileContentInBatches({id: '1-1-1-1'}).next()).resolves.toMatchObject({
    done: true
  });
  const rootTile = await source.getRootTile();
  for (const options of [
    {batchSize: 0},
    {batchSize: 1.5},
    {rangeChunkSize: 0},
    {rangeConcurrency: 0}
  ]) {
    await expect(source.loadTileContentInBatches(rootTile, options).next()).rejects.toThrow(
      /positive integer/
    );
  }

  await expect(
    source.loadTileContentInBatches(rootTile, {columns: ['NIR']}).next()
  ).rejects.toThrow('COPC NIR output requires PDRF 8');
  await expect(
    source.loadTileContentInBatches(rootTile, {columns: ['EXTRA_BYTES']}).next()
  ).rejects.toThrow('typed Extra Bytes output requires an Extra Bytes VLR');

  const abortController = new AbortController();
  abortController.abort();
  await expect(
    source.loadTileContentInBatches(rootTile, {signal: abortController.signal}).next()
  ).rejects.toThrow('was aborted');
  await source.close();
});

test('COPCLoader#loads normalized root and child tiles', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const childTiles = await source.getChildren(rootTile);

  expect(rootTile.id).toBe('0-0-0-0');
  expect(rootTile.pointCount).toBeGreaterThan(0);
  expect(rootTile.boundingVolume.radius).toBeGreaterThan(0);
  expect(childTiles.length).toBeGreaterThan(0);
  expect(childTiles.every(tile => tile.geometricError < rootTile.geometricError)).toBe(true);

  const grandChildTiles = await source.getChildren(childTiles[0]);
  expect(Array.isArray(grandChildTiles)).toBe(true);
});

test('COPCLoader#loads full point content for a tile', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const childTiles = await source.getChildren(rootTile);
  const tile = childTiles[0] || rootTile;
  const content = await source.loadTileContent(tile);

  expect(content).toBeTruthy();
  expect(content?.data.getChild('POSITION')?.length).toBe(content?.pointCount);
  expect(content!.data.numRows).toBe(content!.pointCount);
  expect(content!.data.schema.metadata.get('topology')).toBe('point-list');
  expect(content!.data.schema.metadata.has('mode')).toBe(false);
  expect(content?.cartographicOrigin.length).toBe(3);
});

test('COPCLoader#loads tile content with TypeScript LAZ decoder', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const content = await source.loadTileContent(rootTile);

  expect(content).toBeTruthy();
  expect(content?.data.getChild('POSITION')?.length).toBe(content?.pointCount);
});

test('COPCLoader#implements the TileSource getTileData contract', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const content = await source.getTileData({
    id: rootTile.id,
    index: {x: rootTile.x, y: rootTile.y, z: rootTile.level},
    bbox: {left: 0, top: 0, right: 0, bottom: 0}
  });

  expect(content).toBeTruthy();
  expect(content!.data.getChild('POSITION')).toBeTruthy();
  expect((content as any)?.pointCount).toBe(rootTile.pointCount);
});

test('COPCLoader#applies selected columns to atomic TypeScript decoding', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {
    core: {worker: false}
  });
  await source.initialize();

  const rootTile = await source.getRootTile();
  const content = await source.loadTileContent(rootTile, {
    columns: ['POSITION', 'COLOR_0', 'intensity', 'classification']
  });

  expect(content?.data.getChild('POSITION')).toBeTruthy();
  expect(content?.data.getChild('COLOR_0')).toBeTruthy();
  expect(content?.data.getChild('intensity')).toBeTruthy();
  expect(content?.data.getChild('classification')).toBeTruthy();
  expect(content?.data.getChild('GPS_TIME')).toBeFalsy();
  expect(content?.data.getChild('scanAngle')).toBeFalsy();
});

test('COPCLoader#float16 converts 16-bit colors for Arrow output', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {
    copc: {colorFormat: 'float16'},
    core: {worker: false}
  });
  await source.initialize();

  const rootTile = await source.getRootTile();
  const content = await source.loadTileContent(rootTile, {columns: ['POSITION', 'COLOR_0']});
  const colors = content!.data.getChild('COLOR_0')!;
  expect(colors.type).toBeInstanceOf(arrow.FixedSizeList);
  expect((colors.type as arrow.FixedSizeList).children[0].type).toBeInstanceOf(arrow.Float16);
  expect(
    content!.data.schema.fields
      .find(field => field.name === 'COLOR_0')!
      .metadata.get('componentType')
  ).toBe('float16');
  const values = colors.data[0].children[0].values;
  expect(getFloat16Value(values, 0)).toBeGreaterThanOrEqual(0);
  expect(getFloat16Value(values, 0)).toBeLessThanOrEqual(1);
});

test('COPCLoader#uses the shared TypeScript LAS worker for atomic nodes', async () => {
  const blob = createWorkerCOPCBlob(7, 16);
  const workerSource = createDataSourceSync(blob, [COPCLoader], {
    copc: {decodeConcurrency: 2},
    core: {worker: true, reuseWorkers: false, _workerType: 'test', type: 'copc'}
  });
  const mainThreadSource = COPCLoader.createDataSourceSync(blob, {core: {worker: false}});
  await Promise.all([workerSource.initialize(), mainThreadSource.initialize()]);
  const rootTile = await workerSource.getRootTile();
  const decodeNodeOnWorker = vi.spyOn(workerSource as any, 'decodeNodeOnWorker');

  const [workerContent, mainThreadContent] = await Promise.all([
    workerSource.loadTileContent(rootTile),
    mainThreadSource.loadTileContent(rootTile)
  ]);

  expect(decodeNodeOnWorker).toHaveBeenCalledOnce();
  expect(await decodeNodeOnWorker.mock.results[0].value).not.toBeNull();
  expect(readCOPCContentColumn(workerContent, 'POSITION')).toEqual(
    readCOPCContentColumn(mainThreadContent, 'POSITION')
  );
  expect(readCOPCContentColumn(workerContent, 'COLOR_0')).toEqual(
    readCOPCContentColumn(mainThreadContent, 'COLOR_0')
  );

  const repeatedContent = await workerSource.loadTileContent(rootTile);
  expect(readCOPCContentColumn(repeatedContent, 'POSITION')).toEqual(
    readCOPCContentColumn(workerContent, 'POSITION')
  );
  expect((await workerSource.getChildren(rootTile)).length).toBeGreaterThan(0);
});

test.each([
  6, 7, 8
] as const)('COPCLoader#worker matches main-thread PDRF %i node decoding', async pointDataRecordFormat => {
  const blob = createWorkerCOPCBlob(pointDataRecordFormat);
  const workerSource = createDataSourceSync(blob, [COPCLoader], {
    copc: {decodeConcurrency: 2},
    core: {worker: true, _workerType: 'test', type: 'copc'}
  });
  const mainThreadSource = COPCLoader.createDataSourceSync(blob, {core: {worker: false}});
  await Promise.all([workerSource.initialize(), mainThreadSource.initialize()]);
  const rootTile = await workerSource.getRootTile();
  const decodeNodeOnWorker = vi.spyOn(workerSource as any, 'decodeNodeOnWorker');
  const [workerContent, mainThreadContent] = await Promise.all([
    workerSource.loadTileContent(rootTile),
    mainThreadSource.loadTileContent(rootTile)
  ]);

  expect(await decodeNodeOnWorker.mock.results[0].value).not.toBeNull();
  expect(readCOPCContentColumn(workerContent, 'POSITION')).toEqual(
    readCOPCContentColumn(mainThreadContent, 'POSITION')
  );
  expect(readCOPCContentColumn(workerContent, 'COLOR_0')).toEqual(
    readCOPCContentColumn(mainThreadContent, 'COLOR_0')
  );
  const repeatedContent = await workerSource.loadTileContent(rootTile);
  expect(readCOPCContentColumn(repeatedContent, 'POSITION')).toEqual(
    readCOPCContentColumn(workerContent, 'POSITION')
  );
});

test('COPCLoader#bounds complete node fetch and decode concurrency', async () => {
  const sourceBytes = new Uint8Array(await (await fetchFile(ELLIPSOID_BROWSER_URL)).arrayBuffer());
  const source = new TestCOPCTileSource(new Blob([sourceBytes]), {
    copc: {decodeConcurrency: 2},
    core: {worker: false}
  });
  await source.initialize();
  const rootTile = await source.getRootTile();
  let activeRequestCount = 0;
  let maximumActiveRequestCount = 0;
  source.setRangeGetter(async (begin, end) => {
    activeRequestCount++;
    maximumActiveRequestCount = Math.max(maximumActiveRequestCount, activeRequestCount);
    await new Promise(resolve => setTimeout(resolve, 10));
    activeRequestCount--;
    return sourceBytes.slice(begin, end);
  });

  const contents = await Promise.all(
    Array.from({length: 5}, () => source.loadTileContent(rootTile))
  );
  expect(maximumActiveRequestCount).toBe(2);
  expect(contents.every(content => content?.pointCount === rootTile.pointCount)).toBe(true);
});

test('COPCLoader#cancels an atomic node queued behind the concurrency bound', async () => {
  const sourceBytes = new Uint8Array(await (await fetchFile(ELLIPSOID_BROWSER_URL)).arrayBuffer());
  const source = new TestCOPCTileSource(new Blob([sourceBytes]), {
    copc: {decodeConcurrency: 1},
    core: {worker: false}
  });
  await source.initialize();
  const rootTile = await source.getRootTile();
  let releaseRange!: () => void;
  let markRangeStarted!: () => void;
  const rangeStarted = new Promise<void>(resolve => {
    markRangeStarted = resolve;
  });
  const rangeReleased = new Promise<void>(resolve => {
    releaseRange = resolve;
  });
  let requestCount = 0;
  source.setRangeGetter(async (begin, end) => {
    requestCount++;
    markRangeStarted();
    await rangeReleased;
    return sourceBytes.slice(begin, end);
  });

  const activeLoad = source.loadTileContent(rootTile);
  await rangeStarted;
  const abortController = new AbortController();
  const queuedLoad = source.loadTileContent(rootTile, {signal: abortController.signal});
  abortController.abort();

  await expect(queuedLoad).rejects.toMatchObject({name: 'AbortError'});
  expect(requestCount).toBe(1);
  releaseRange();
  await expect(activeLoad).resolves.toMatchObject({pointCount: rootTile.pointCount});
});

test('COPCLoader#reports native range cancellation as AbortError', async () => {
  const abortController = new AbortController();
  abortController.abort();
  await expect(
    loadCOPCNodeData(
      async () => new Uint8Array(1),
      {pointCount: 1, pointDataOffset: 0, pointDataLength: 1},
      abortController.signal
    )
  ).rejects.toMatchObject({name: 'AbortError'});
});

test.each([0, 1.5])('COPCLoader#rejects invalid decode concurrency %s', decodeConcurrency => {
  expect(
    () =>
      new TestCOPCTileSource(new Blob(), {
        copc: {decodeConcurrency}
      })
  ).toThrow('COPC decodeConcurrency must be a positive integer');
});

test('COPCLoader#streams TypeScript tile content as Arrow batches', async () => {
  const source = COPCLoader.createDataSourceSync(createWorkerCOPCBlob(7), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const atomicContent = await source.loadTileContent(rootTile);
  const streamedPositions: number[] = [];
  const streamedColors: number[] = [];
  let streamedPointCount = 0;
  let batchCount = 0;

  for await (const batch of source.loadTileContentInBatches(rootTile, {
    batchSize: 13,
    rangeChunkSize: 53,
    rangeConcurrency: 3
  })) {
    const positions = batch.data.getChild('POSITION');
    const colors = batch.data.getChild('COLOR_0');
    batchCount++;
    streamedPointCount += batch.pointCount;
    for (let index = 0; index < batch.pointCount; index++) {
      streamedPositions.push(...(positions?.get(index)?.toArray() || []));
      streamedColors.push(...(colors?.get(index)?.toArray() || []));
    }
  }

  const atomicPositions = atomicContent?.data.getChild('POSITION');
  const atomicColors = atomicContent?.data.getChild('COLOR_0');
  const expectedPositions: number[] = [];
  const expectedColors: number[] = [];
  for (let index = 0; index < rootTile.pointCount; index++) {
    expectedPositions.push(...(atomicPositions?.get(index)?.toArray() || []));
    expectedColors.push(...(atomicColors?.get(index)?.toArray() || []));
  }

  expect(batchCount).toBe(4);
  expect(streamedPointCount).toBe(rootTile.pointCount);
  expect(streamedPositions).toEqual(expectedPositions);
  expect(streamedColors).toEqual(expectedColors);
});

test('COPCLoader#selects progressive point-data columns', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const columns = [
    'POSITION',
    'COLOR_0',
    'intensity',
    'classification',
    'synthetic',
    'keyPoint',
    'withheld',
    'overlap',
    'GPS_TIME',
    'scanAngle',
    'userData',
    'pointSourceId',
    'returnNumber',
    'numberOfReturns',
    'scannerChannel',
    'scanDirectionFlag',
    'edgeOfFlightLine'
  ] as const;
  const batches = source.loadTileContentInBatches(rootTile, {
    batchSize: 127,
    columns,
    rangeChunkSize: 257,
    rangeConcurrency: 2
  });
  let firstBatch;
  for await (const batch of batches) {
    firstBatch = batch;
    break;
  }

  expect(firstBatch).toBeTruthy();
  expect(firstBatch?.data.getChild('POSITION')).toBeTruthy();
  expect(firstBatch?.data.getChild('COLOR_0')).toBeTruthy();
  expect(firstBatch?.data.getChild('intensity')).toBeTruthy();
  expect(firstBatch?.data.getChild('classification')).toBeTruthy();
  expect(firstBatch?.data.getChild('synthetic')).toBeTruthy();
  expect(firstBatch?.data.getChild('keyPoint')).toBeTruthy();
  expect(firstBatch?.data.getChild('withheld')).toBeTruthy();
  expect(firstBatch?.data.getChild('overlap')).toBeTruthy();
  expect(firstBatch?.data.getChild('GPS_TIME')).toBeTruthy();
  expect(firstBatch?.data.getChild('scanAngle')).toBeTruthy();
  expect(firstBatch?.data.getChild('userData')).toBeTruthy();
  expect(firstBatch?.data.getChild('pointSourceId')).toBeTruthy();
  expect(firstBatch?.data.getChild('returnNumber')).toBeTruthy();
  expect(firstBatch?.data.getChild('numberOfReturns')).toBeTruthy();
  expect(firstBatch?.data.getChild('scannerChannel')).toBeTruthy();
  expect(firstBatch?.data.getChild('scanDirectionFlag')).toBeTruthy();
  expect(firstBatch?.data.getChild('edgeOfFlightLine')).toBeTruthy();
});

test('COPCLoader#streams position-only TypeScript tile batches', async () => {
  const source = COPCLoader.createDataSourceSync(createWorkerCOPCBlob(7), {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const atomicContent = await source.loadTileContent(rootTile);
  const atomicPositions = atomicContent?.data.getChild('POSITION');
  const streamedPositions: number[] = [];
  for await (const batch of source.loadTileContentInBatches(rootTile, {
    batchSize: 13,
    columns: ['POSITION'],
    rangeChunkSize: 53
  })) {
    expect(batch.data.getChild('COLOR_0')).toBeFalsy();
    const positions = batch.data.getChild('POSITION');
    for (let index = 0; index < batch.pointCount; index++) {
      streamedPositions.push(...(positions?.get(index)?.toArray() || []));
    }
  }

  const expectedPositions: number[] = [];
  for (let index = 0; index < rootTile.pointCount; index++) {
    expectedPositions.push(...(atomicPositions?.get(index)?.toArray() || []));
  }
  expect(streamedPositions).toEqual(expectedPositions);
});

test('COPCLoader#streams hierarchy pages', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  const batches = [];
  for await (const batch of source.loadHierarchyInBatches({maxPages: 1})) {
    batches.push(batch);
  }

  expect(batches).toHaveLength(1);
  expect(batches[0]?.pageId).toBe('root');
  expect(batches[0]?.nodes['0-0-0-0']).toBeTruthy();
});

test('COPCLoader#handles abandoned prefetched range failures', async () => {
  const source = new TestCOPCTileSource(await createEllipsoidSourceData(), {});
  await source.initialize();
  let requestCount = 0;
  const unhandledRejections: unknown[] = [];
  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    event.preventDefault();
    unhandledRejections.push(event.reason);
  };
  globalThis.addEventListener('unhandledrejection', handleUnhandledRejection);
  source.setRangeGetter(async () => {
    const requestIndex = requestCount++;
    if (requestIndex === 1) {
      throw new Error('prefetched range failed');
    }
    return new Uint8Array([requestIndex]);
  });

  try {
    const iterator = source
      .readNodeRanges({pointCount: 1, pointDataOffset: 0, pointDataLength: 1_000_000_000}, 1, 3)
      [Symbol.asyncIterator]();
    expect(await iterator.next()).toEqual({done: false, value: new Uint8Array([0])});
    expect(requestCount).toBe(3);
    await iterator.return?.();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(unhandledRejections).toEqual([]);
  } finally {
    globalThis.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }
});

test('COPCLoader#does not create children beyond depth 31', async () => {
  const source = new TestCOPCTileSource(await createEllipsoidSourceData(), {});
  await source.initialize();
  expect(source.readChildKeys('31-2147483647-2147483647-2147483647')).toEqual([]);
});

test('COPCLoader#includes typed Extra Bytes dimensions in its schema', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});
  const metadata = await source.getMetadata();
  const copc = metadata.formatSpecificMetadata;
  copc.header.pointDataRecordLength += 1;
  copc.extraBytesDescriptors = [
    {
      dataType: 1,
      options: 0,
      name: 'quality',
      description: '',
      scale: 0,
      offset: 0,
      scales: [0, 0, 0],
      offsets: [0, 0, 0],
      data: new Uint8Array(192)
    }
  ];

  const schema = await source.getSchema();
  expect(schema.fields).toContainEqual({
    name: 'EXTRA_BYTES_quality',
    type: 'uint8',
    nullable: false
  });
});
test('COPCLoader#scans exact 64-bit Extra Bytes with scalar and vector schemas', async () => {
  const file = encodeSync(
    makeMeshArrowTable({
      POSITION: {value: new Float64Array([1, 2, 3, 4, 5, 6, 7, 8, 9]), size: 3}
    }),
    COPCWriter,
    {copc: {pointDataRecordFormat: 6}}
  );
  const source = COPCLoader.createDataSourceSync(new Blob([file]), {core: {worker: false}});
  const root = await source.getRootTile();
  const content = await source.loadTileContent(root);
  expect(content).toBeTruthy();
  const unsigned = new BigUint64Array([0n, 9007199254740993n, (1n << 64n) - 1n]);
  const signed = new BigInt64Array([-(1n << 63n), -9007199254740993n, (1n << 63n) - 1n]);
  const vector = new BigInt64Array([...signed, ...signed, ...signed]);
  const data = makeMeshArrowTable({
    ...convertTableToMesh(content!.data).attributes,
    EXTRA_BYTES_unsigned: {value: unsigned, size: 1},
    EXTRA_BYTES_signed: {value: signed, size: 1},
    EXTRA_BYTES_vector: {value: vector, size: 3}
  });
  const metadata = await source.getMetadata();
  metadata.formatSpecificMetadata.header.pointDataRecordLength += 40;
  metadata.formatSpecificMetadata.extraBytesDescriptors = [
    [7, 'unsigned'],
    [8, 'signed'],
    [28, 'vector']
  ].map(([dataType, name]) => ({
    dataType: Number(dataType),
    options: 0,
    name: String(name),
    description: '',
    scale: 0,
    offset: 0,
    scales: [0, 0, 0] as [number, number, number],
    offsets: [0, 0, 0] as [number, number, number],
    data: new Uint8Array(192)
  }));
  /** Supply the independently tested decoder columns at the scan integration boundary. */
  async function* readInt64Batch() {
    yield {...content!, data};
  }
  const mock = vi.spyOn(source, 'loadTileContentInBatches').mockImplementation(readInt64Batch);
  try {
    const schema = await source.getSchema();
    expect(schema.fields.find(field => field.name === 'EXTRA_BYTES_unsigned')?.type).toBe('uint64');
    expect(schema.fields.find(field => field.name === 'EXTRA_BYTES_signed')?.type).toBe('int64');
    expect(schema.fields.find(field => field.name === 'EXTRA_BYTES_vector')?.type).toEqual({
      type: 'fixed-size-list',
      listSize: 3,
      children: [{name: 'value', type: 'int64'}]
    });
    let scannedPointCount = 0;
    for await (const batch of source.scan({maximumLevel: 0, limit: 3})) {
      scannedPointCount += batch.numRows;
      expect(batch.getChild('EXTRA_BYTES_unsigned')!.toArray()).toEqual(unsigned);
      expect(batch.getChild('EXTRA_BYTES_signed')!.toArray()).toEqual(signed);
      expect(
        Array.from(batch.getChild('EXTRA_BYTES_vector')!, row => [...row.toArray()]).flat()
      ).toEqual([...vector]);
    }
    expect(scannedPointCount).toBe(3);
  } finally {
    mock.mockRestore();
    await source.close();
  }
});

test('COPCLoader#loads tile content from a Blob', async () => {
  const blob = await createEllipsoidBlob();
  const source = COPCLoader.createDataSourceSync(blob, {});
  await source.initialize();

  const rootTile = await source.getRootTile();
  const content = await source.loadTileContent(rootTile);

  expect(content).toBeTruthy();
  expect(content?.data.getChild('POSITION')?.length).toBe(content?.pointCount);
});

test('COPCLoader#derives cartographic view metadata from the dataset', async () => {
  const source = COPCLoader.createDataSourceSync(await createEllipsoidSourceData(), {});

  const metadata = await source.getMetadata();
  const schema = await source.getSchema();
  const firstPoint = await source.getPoints({nodeIndex: [0, 0, 0, 0]});
  const viewState = source.getViewState();

  expect(Array.isArray(metadata.viewState.cartographicCenter)).toBe(true);
  expect(metadata.viewState.zoom).toBeGreaterThan(0);
  expect(metadata.viewState.cartographicCenter).toEqual(viewState.cartographicCenter);
  expect(metadata.formatSpecificMetadata.header.pointDataRecordFormat).toBe(7);
  expect(schema.fields.some(field => field.name === 'ScannerChannel')).toBe(true);
  expect(firstPoint?.length).toBe(schema.fields.length);
});

test('COPCWriter#encodes range-readable octree nodes', async () => {
  const mesh = createCOPCWriterMesh();
  const arrayBuffer = encodeSync(mesh, COPCWriter, {
    copc: {nodePointLimit: 4, maximumDepth: 4, pointDataRecordFormat: 7, scale: [0.01, 0.01, 0.01]}
  });
  const blob = new Blob([arrayBuffer]);
  const ranges: Array<[number, number]> = [];
  const getter = async (begin: number, end: number): Promise<Uint8Array> => {
    ranges.push([begin, end]);
    return new Uint8Array(await blob.slice(begin, end).arrayBuffer());
  };
  const copc = await openCOPC(getter);
  const hierarchy = await loadCOPCHierarchyPage(getter, copc.info.rootHierarchyPage);
  const nodes = Object.values(hierarchy.nodes);
  const rootNode = hierarchy.nodes['0-0-0-0'];

  expect(copc.header.pointDataRecordFormat).toBe(7);
  expect(copc.header.pointCount).toBe(mesh.attributes.POSITION.value.length / 3);
  expect(copc.header.globalEncoding & 16).toBe(16);
  expect(rootNode).toBeTruthy();
  expect(rootNode.pointCount).toBe(4);
  expect(nodes.length).toBeGreaterThan(1);
  expect(nodes.reduce((pointCount, node) => pointCount + node.pointCount, 0)).toBe(
    copc.header.pointCount
  );
  expect(
    ranges.some(
      ([begin, end]) =>
        begin === copc.info.rootHierarchyPage.pageOffset &&
        end - begin === copc.info.rootHierarchyPage.pageLength
    )
  ).toBe(true);

  const pointDataPositions: string[] = [];
  for (const node of nodes) {
    const compressed = await loadCOPCNodeData(getter, node);
    const rawPointData = decodeLAZChunk(compressed, {
      pointCount: node.pointCount,
      pointDataRecordFormat: copc.header.pointDataRecordFormat,
      pointDataRecordLength: copc.header.pointDataRecordLength
    });
    pointDataPositions.push(...readPointPositions(rawPointData, copc.header));
  }
  expect(pointDataPositions.sort()).toEqual(readMeshPositions(mesh).sort());
  const lasData = await parse(arrayBuffer.slice(0), LASLoader, {
    core: {worker: false},
    las: {shape: 'mesh'}
  });
  expect(readFlatPositions(lasData.attributes.POSITION.value).sort()).toEqual(
    readMeshPositions(mesh).sort()
  );

  const dataView = new DataView(arrayBuffer);
  const chunkTableOffset = readUint64(dataView, copc.header.pointDataOffset);
  const chunkCount = dataView.getUint32(chunkTableOffset + 4, true);
  const chunkTable = decodeLAZChunkTable(
    new Uint8Array(
      arrayBuffer,
      chunkTableOffset + 8,
      copc.header.evlrOffset - chunkTableOffset - 8
    ),
    {
      chunkCount,
      pointCount: copc.header.pointCount,
      chunkSize: 0xffffffff,
      variable: true
    }
  );
  expect(chunkCount).toBe(nodes.length);
  expect(chunkTable.reduce((pointCount, chunk) => pointCount + chunk.pointCount, 0)).toBe(
    copc.header.pointCount
  );

  const source = COPCLoader.createDataSourceSync(blob, {});
  await source.initialize();
  const rootTile = await source.getRootTile();
  const childTiles = await source.getChildren(rootTile);
  const content = await source.loadTileContent(childTiles[0] || rootTile);
  expect(childTiles.length).toBeGreaterThan(0);
  expect(content?.pointCount).toBeTruthy();
});

test('COPCWriter writes range-readable hierarchy pages and GPS bounds', async () => {
  const mesh = createCOPCWriterMesh();
  const arrayBuffer = encodeSync(mesh, COPCWriter, {
    copc: {
      nodePointLimit: 2,
      maximumDepth: 6,
      hierarchyPageDepth: 1,
      pointDataRecordFormat: 7,
      scale: [0.01, 0.01, 0.01]
    }
  });
  const blob = new Blob([arrayBuffer]);
  const ranges: Array<[number, number]> = [];
  const getter = async (begin: number, end: number): Promise<Uint8Array> => {
    ranges.push([begin, end]);
    return new Uint8Array(await blob.slice(begin, end).arrayBuffer());
  };
  const copc = await openCOPC(getter);
  const rootHierarchy = await loadCOPCHierarchyPage(getter, copc.info.rootHierarchyPage);
  const hierarchy = await loadCompleteHierarchy(getter, copc.info.rootHierarchyPage);

  expect(hierarchy.pageCount).toBeGreaterThan(1);
  expect(Object.keys(hierarchy.nodes).length).toBeGreaterThan(1);
  expect(Object.values(hierarchy.nodes).reduce((sum, node) => sum + node.pointCount, 0)).toBe(
    mesh.attributes.POSITION.value.length / 3
  );
  expect(copc.info.gpsTimeRange).toEqual([1_000, 1_039]);
  expect(ranges).toContainEqual([
    copc.info.rootHierarchyPage.pageOffset,
    copc.info.rootHierarchyPage.pageOffset + copc.info.rootHierarchyPage.pageLength
  ]);

  const boundarySource = COPCLoader.createDataSourceSync(blob, {});
  await boundarySource.initialize();
  const boundaryPageKey = Object.keys(rootHierarchy.pages)[0];
  expect(boundaryPageKey).toBeTruthy();
  const boundaryNodeIndex = boundaryPageKey.split('-').map(Number) as [
    number,
    number,
    number,
    number
  ];
  const boundaryNode = await boundarySource.getNode({nodeIndex: boundaryNodeIndex});
  expect(boundaryNode?.pointCount).toBeGreaterThan(0);

  const source = COPCLoader.createDataSourceSync(blob, {});
  await source.initialize();
  const pages = [];
  for await (const page of source.loadHierarchyInBatches()) {
    pages.push(page);
  }
  expect(pages).toHaveLength(hierarchy.pageCount);
});

test('COPCWriter#validates organization options', () => {
  const mesh = createCOPCWriterMesh();
  expect(() => encodeSync(mesh, COPCWriter, {copc: {nodePointLimit: 0}})).toThrow(
    /invalid node point limit/
  );
  expect(() => encodeSync(mesh, COPCWriter, {copc: {maximumDepth: 31}})).toThrow(
    /invalid maximum depth/
  );
  expect(() => encodeSync(mesh, COPCWriter, {copc: {hierarchyPageDepth: 0}})).toThrow(
    /invalid hierarchy page depth/
  );
});

test('COPCWriter#defaults to PDRF 6 without colors', async () => {
  const coloredMesh = createCOPCWriterMesh();
  const attributes = {POSITION: coloredMesh.attributes.POSITION};
  const mesh = {
    ...coloredMesh,
    attributes,
    schema: deduceMeshSchema(attributes, {topology: 'point-list', mode: '0'})
  };
  const arrayBuffer = encodeSync(mesh, COPCWriter, {
    copc: {nodePointLimit: 8, wkt: 'LOCAL_CS["loaders.gl test"]'}
  });
  const blob = new Blob([arrayBuffer]);
  const getter = async (begin: number, end: number): Promise<Uint8Array> =>
    new Uint8Array(await blob.slice(begin, end).arrayBuffer());
  const copc = await openCOPC(getter);
  const hierarchy = await loadCOPCHierarchyPage(getter, copc.info.rootHierarchyPage);

  expect(copc.header.pointDataRecordFormat).toBe(6);
  expect(copc.wkt).toBe('LOCAL_CS["loaders.gl test"]');
  expect(hierarchy.nodes['0-0-0-0']).toBeTruthy();
});

test('COPCWriter preserves PDRF 8 NIR values across paged nodes', async () => {
  const baseMesh = createCOPCWriterMesh();
  const pointCount = baseMesh.attributes.POSITION.value.length / 3;
  const nir = Uint16Array.from({length: pointCount}, (_, index) => index * 101);
  const attributes = {...baseMesh.attributes, nir: {value: nir, size: 1}};
  const mesh = {
    ...baseMesh,
    attributes,
    schema: deduceMeshSchema(attributes, {topology: 'point-list', mode: '0'})
  };
  const arrayBuffer = encodeSync(mesh, COPCWriter, {
    copc: {
      nodePointLimit: 2,
      hierarchyPageDepth: 1,
      pointDataRecordFormat: 8,
      scale: [0.01, 0.01, 0.01]
    }
  });
  const getter = async (begin: number, end: number): Promise<Uint8Array> =>
    new Uint8Array(arrayBuffer.slice(begin, end));
  const copc = await openCOPC(getter);
  const hierarchy = await loadCompleteHierarchy(getter, copc.info.rootHierarchyPage);
  const decodedNir: number[] = [];

  for (const node of Object.values(hierarchy.nodes)) {
    const compressed = await loadCOPCNodeData(getter, node);
    const pointData = decodeLAZChunk(compressed, {
      pointCount: node.pointCount,
      pointDataRecordFormat: 8,
      pointDataRecordLength: copc.header.pointDataRecordLength
    });
    const dataView = new DataView(pointData.buffer, pointData.byteOffset, pointData.byteLength);
    for (let pointIndex = 0; pointIndex < node.pointCount; pointIndex++) {
      decodedNir.push(
        dataView.getUint16(pointIndex * copc.header.pointDataRecordLength + 36, true)
      );
    }
  }

  expect(copc.header.pointDataRecordFormat).toBe(8);
  expect(decodedNir.sort((left, right) => left - right)).toEqual(
    Array.from(nir).sort((left, right) => left - right)
  );
});

/** Returns the COPC fixture input for the active test runner. */
async function createEllipsoidSourceData(): Promise<string | Blob> {
  return isBrowser ? await createEllipsoidBlob() : ELLIPSOID_FILE_PATH;
}

/** Loads the shared COPC fixture as a Blob in both Node and browser test runners. */
async function createEllipsoidBlob(): Promise<Blob> {
  const url = isBrowser ? ELLIPSOID_BROWSER_URL : ELLIPSOID_FILE_PATH;
  return new Blob([await (await fetchFile(url)).arrayBuffer()]);
}

/** Create a colored point cloud spanning all root octants. */
function createCOPCWriterMesh() {
  const positions: number[] = [];
  const colors: number[] = [];
  const gpsTimes: number[] = [];
  for (let z = 0; z < 2; z++) {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 5; x++) {
        positions.push(x * 10 - 20, y * 8 - 12, z * 30 - 15);
        colors.push(x * 10, y * 20, z * 100);
        gpsTimes.push(1_000 + gpsTimes.length);
      }
    }
  }
  const attributes = {
    POSITION: {value: new Float64Array(positions), size: 3},
    COLOR_0: {value: new Uint16Array(colors), size: 3},
    gpsTime: {value: new Float64Array(gpsTimes), size: 1}
  };
  return {
    attributes,
    topology: 'point-list' as const,
    mode: 0,
    schema: deduceMeshSchema(attributes, {topology: 'point-list', mode: '0'})
  };
}

/** Create a small COPC fixture for a modern point format, using one node by default. */
function createWorkerCOPCBlob(pointDataRecordFormat: 6 | 7 | 8, nodePointLimit = 64): Blob {
  const baseMesh = createCOPCWriterMesh();
  const attributes =
    pointDataRecordFormat === 6
      ? {
          POSITION: baseMesh.attributes.POSITION,
          gpsTime: baseMesh.attributes.gpsTime
        }
      : pointDataRecordFormat === 8
        ? {
            ...baseMesh.attributes,
            nir: {
              value: Uint16Array.from(
                {length: baseMesh.attributes.POSITION.value.length / 3},
                (_, index) => index * 101
              ),
              size: 1
            }
          }
        : baseMesh.attributes;
  const mesh = {
    ...baseMesh,
    attributes,
    schema: deduceMeshSchema(attributes, {topology: 'point-list', mode: '0'})
  };
  return new Blob([
    encodeSync(mesh, COPCWriter, {
      copc: {
        nodePointLimit,
        pointDataRecordFormat,
        scale: [0.01, 0.01, 0.01]
      }
    })
  ]);
}

/** Recursively load every hierarchy page through its declared byte range. */
async function loadCompleteHierarchy(
  getter: (begin: number, end: number) => Promise<Uint8Array>,
  rootPage: {pageOffset: number; pageLength: number}
): Promise<{
  nodes: Record<string, {pointCount: number; pointDataOffset: number; pointDataLength: number}>;
  pageCount: number;
}> {
  const nodes: Record<
    string,
    {pointCount: number; pointDataOffset: number; pointDataLength: number}
  > = {};
  const pending = [rootPage];
  let pageCount = 0;
  while (pending.length > 0) {
    const page = pending.shift()!;
    const hierarchy = await loadCOPCHierarchyPage(getter, page);
    Object.assign(nodes, hierarchy.nodes);
    pending.push(...Object.values(hierarchy.pages));
    pageCount++;
  }
  return {nodes, pageCount};
}

/** Read dequantized positions from raw LAS records. */
function readPointPositions(rawPointData: Uint8Array, header: any): string[] {
  const dataView = new DataView(
    rawPointData.buffer,
    rawPointData.byteOffset,
    rawPointData.byteLength
  );
  const positions: string[] = [];
  for (
    let pointIndex = 0;
    pointIndex < rawPointData.byteLength / header.pointDataRecordLength;
    pointIndex++
  ) {
    const byteOffset = pointIndex * header.pointDataRecordLength;
    positions.push(
      [
        dataView.getInt32(byteOffset, true) * header.scale[0] + header.offset[0],
        dataView.getInt32(byteOffset + 4, true) * header.scale[1] + header.offset[1],
        dataView.getInt32(byteOffset + 8, true) * header.scale[2] + header.offset[2]
      ].join(',')
    );
  }
  return positions;
}

/** Return source mesh positions as stable string keys. */
function readMeshPositions(mesh: ReturnType<typeof createCOPCWriterMesh>): string[] {
  return readFlatPositions(mesh.attributes.POSITION.value);
}

/** Return flat XYZ values as stable string keys. */
function readFlatPositions(positions: ArrayLike<number>): string[] {
  const result: string[] = [];
  for (let index = 0; index < positions.length; index += 3) {
    result.push([positions[index], positions[index + 1], positions[index + 2]].join(','));
  }
  return result;
}

/** Flatten one fixed-size-list Arrow column from COPC tile content. */
function readCOPCContentColumn(
  content: Awaited<ReturnType<COPCTileSource['loadTileContent']>>,
  columnName: 'POSITION' | 'COLOR_0'
): number[] {
  const column = content?.data.getChild(columnName);
  const values: number[] = [];
  for (let index = 0; index < (column?.length || 0); index++) {
    values.push(...(column?.get(index)?.toArray() || []));
  }
  return values;
}

/** Read a little-endian UInt64 that fits in JavaScript's safe integer range. */
function readUint64(dataView: DataView, byteOffset: number): number {
  return dataView.getUint32(byteOffset, true) + dataView.getUint32(byteOffset + 4, true) * 2 ** 32;
}

test('COPCWriter retains Extra Bytes descriptors and exact identifiers through paged LAZ nodes', async () => {
  const attributes = {
    POSITION: {value: new Float64Array([0, 0, 0, 8, 8, 8, 2, 2, 2]), size: 3},
    stableId: {
      value: new BigUint64Array([9007199254740993n, 18446744073709551615n, 9007199254740995n]),
      size: 1
    },
    vector: {value: new Int16Array([1, 2, 3, -4, -5, -6, 7, 8, 9]), size: 3}
  };
  const bytes = COPCWriter.encodeSync(
    {topology: 'point-list', mode: 0, schema: {fields: [], metadata: {}}, attributes} as never,
    {
      copc: {
        nodePointLimit: 1,
        hierarchyPageDepth: 1,
        extraBytes: [{attribute: 'stableId', name: 'point_id'}, {attribute: 'vector'}]
      }
    }
  );
  const getter = async (begin: number, end: number) => new Uint8Array(bytes.slice(begin, end));
  const file = await openCOPC(getter);
  expect(file.extraBytesDescriptors.map(field => field.name)).toEqual(['point_id', 'vector']);
  expect(file.header.pointDataRecordLength).toBe(44);
  const pages = [file.info.rootHierarchyPage],
    identifiers: bigint[] = [],
    vectors: number[][] = [];
  while (pages.length) {
    const hierarchy = await loadCOPCHierarchyPage(getter, pages.pop()!);
    pages.push(...Object.values(hierarchy.pages));
    for (const node of Object.values(hierarchy.nodes)) {
      const compressed = await loadCOPCNodeData(getter, node);
      const raw = decodeLAZChunk(compressed, {
        pointCount: node.pointCount,
        pointDataRecordFormat: file.header.pointDataRecordFormat,
        pointDataRecordLength: file.header.pointDataRecordLength
      });
      const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
      for (let row = 0; row < node.pointCount; row++) {
        const offset = row * 44;
        identifiers.push(view.getBigUint64(offset + 30, true));
        vectors.push([0, 1, 2].map(axis => view.getInt16(offset + 38 + axis * 2, true)));
      }
    }
  }
  identifiers.forEach((identifier, index) => {
    const sourceRow = attributes.stableId.value.indexOf(identifier);
    expect(vectors[index]).toEqual(
      Array.from(attributes.vector.value.slice(sourceRow * 3, sourceRow * 3 + 3))
    );
  });
  expect(identifiers.sort()).toEqual(Array.from(attributes.stableId.value).sort());
  expect(vectors.map(vector => vector.join(',')).sort()).toEqual(
    ['1,2,3', '-4,-5,-6', '7,8,9'].sort()
  );
});

test('COPC close invalidates cached ranges, node content and progressive reads', async () => {
  const source = new TestCOPCTileSource(createWorkerCOPCBlob(6), {core: {worker: false}});
  const tile = await source.getRootTile();
  expect(new TextDecoder().decode(await source.readCachedRange(0, 4))).toBe('LASF');
  await source.close();
  await source.close();
  await expect(source.readCachedRange(0, 4)).rejects.toThrow('closed');
  await expect(source.loadTileContent(tile)).rejects.toThrow('closed');
  await expect(
    source.loadTileContentInBatches(tile)[Symbol.asyncIterator]().next()
  ).rejects.toThrow('closed');
  await expect(source.getPoints({nodeIndex: [0, 0, 0, 0]})).rejects.toThrow('closed');
});

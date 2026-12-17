// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright vis.gl contributors

import {expect, test} from 'vitest';
import {WebMercatorViewport} from '@deck.gl/core';
import {coreApi, parse} from '@loaders.gl/core';
import {Tiles3DSource} from '@loaders.gl/tiles-3d/3d-tiles/bundled';
import {Tiles3DLoader} from '@loaders.gl/tiles-3d/3d-tiles';
import {Tileset3D} from '@loaders.gl/tiles-3d/tileset';
import type {Tile3D} from '@loaders.gl/tiles-3d/tileset';
import type {Tileset3DProps} from '../../src/tileset-3d/common/tileset-3d';

/** Synthetic byte size of each tile's content. */
const TILE_BYTES = 100;
/** Holds the root tile, but not the root tile and its four children. */
const CACHE_BYTES = 250;
const FRAME_COUNT = 40;

/** Root tile with additive refinement and four leaf children, all with content. */
const TILESET_JSON = {
  asset: {version: '1.0'},
  geometricError: 240,
  root: {
    boundingVolume: {
      region: [-1.3197209591796106, 0.6988424218, -1.3196390408203893, 0.6989055782, 0, 88]
    },
    geometricError: 70,
    refine: 'ADD',
    content: {uri: 'parent.b3dm'},
    children: [
      [-1.3197209591796106, 0.6988424218, -1.31968, 0.698874],
      [-1.31968, 0.6988424218, -1.3196390408203893, 0.698874],
      [-1.3197209591796106, 0.698874, -1.31968, 0.6989055782],
      [-1.31968, 0.698874, -1.3196390408203893, 0.6989055782]
    ].map((region, index) => ({
      boundingVolume: {region: [...region, 0, 20]},
      geometricError: 0,
      content: {uri: `child-${index}.b3dm`}
    }))
  }
};

const VIEWPORT = new WebMercatorViewport({
  id: 'view',
  width: 800,
  height: 600,
  longitude: -75.6118,
  latitude: 40.0428,
  zoom: 15,
  pitch: 45
});

/** A view outside the synthetic tileset. */
const DISTANT_VIEWPORT = new WebMercatorViewport({
  id: 'distant',
  width: 800,
  height: 600,
  longitude: -73,
  latitude: 40,
  zoom: 15
});
/** Load and unload counts for each tile ID. */
type TileEventCounts = {loads: Record<string, number>; unloads: Record<string, number>};

/**
 * Creates a tileset whose tile content is a synthetic byte buffer, so no network or parser runs.
 * @param options - Runtime options under test.
 * @param events - Receives the load and unload counts.
 * @returns The initialized tileset.
 */
async function createTileset(
  options: Tileset3DProps,
  events: TileEventCounts = {loads: {}, unloads: {}}
): Promise<Tileset3D> {
  const tilesetJson = await parse(
    new TextEncoder().encode(JSON.stringify(TILESET_JSON)).buffer,
    Tiles3DLoader
  );
  const source = new Tiles3DSource({...tilesetJson, coreApi});
  source.loadTileContent = async () => ({loaded: true, contents: [{byteLength: TILE_BYTES}]});
  const tileset = new Tileset3D(source, {
    foveatedScreenSpaceError: false,
    dynamicScreenSpaceError: false,
    throttleRequests: false,
    onTileLoad: (tile: Tile3D) => {
      events.loads[tile.id] = (events.loads[tile.id] || 0) + 1;
    },
    onTileUnload: (tile: Tile3D) => {
      events.unloads[tile.id] = (events.unloads[tile.id] || 0) + 1;
    },
    ...options
  });
  await tileset.tilesetInitializationPromise;
  return tileset;
}

/** Waits until no tile content loads are pending. */
async function waitForLoads(tileset: Tileset3D): Promise<void> {
  const loadingTiles = tileset.stats.get('Tiles Loading');
  for (let attempt = 0; attempt < 100 && loadingTiles.count > 0; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  expect(loadingTiles.count, 'finishes the tile loads of the frame').toBe(0);
}

/** Returns the root tile that traversal of the test viewport uses. */
function getViewportRoot(tileset: Tileset3D): Tile3D {
  return tileset.roots[VIEWPORT.id] as Tile3D;
}

/**
 * Runs traversal frames with one viewport and waits for the requested tiles after each frame.
 * @param tileset - Tileset to update.
 * @param viewport - Viewport of each frame.
 * @param frameCount - Number of frames.
 */
async function runFrames(
  tileset: Tileset3D,
  viewport: WebMercatorViewport,
  frameCount: number
): Promise<void> {
  for (let frame = 0; frame < frameCount; frame++) {
    await tileset.selectTiles(viewport);
    await waitForLoads(tileset);
  }
}

/**
 * Returns a maximum SSE a little below the root SSE of the test view, so that a few
 * memory-adjusted steps stop the refinement of the root.
 */
async function getMaximumScreenSpaceError(): Promise<number> {
  const tileset = await createTileset({memoryAdjustedScreenSpaceError: false});
  await runFrames(tileset, VIEWPORT, 1);
  const rootScreenSpaceError = getViewportRoot(tileset)._screenSpaceError;
  tileset.destroy();
  return rootScreenSpaceError / 1.1;
}

/** Sums the counts of all tiles. */
function sumCounts(counts: Record<string, number>): number {
  return Object.values(counts).reduce((total, count) => total + count, 0);
}

test('Tileset3D#memory-adjusted SSE does not reload and unload the same tiles in a still view', async () => {
  const maximumScreenSpaceError = await getMaximumScreenSpaceError();
  const events: TileEventCounts = {loads: {}, unloads: {}};
  const tileset = await createTileset(
    {cacheBytes: CACHE_BYTES, maximumCacheOverflowBytes: 0, maximumScreenSpaceError},
    events
  );

  await runFrames(tileset, VIEWPORT, FRAME_COUNT);

  const root = getViewportRoot(tileset);
  const eventsText = JSON.stringify(events);
  expect(events.loads[root.id], `loads the root tile once: ${eventsText}`).toBe(1);
  expect(sumCounts(events.loads), `loads the visible children: ${eventsText}`).toBeGreaterThan(1);
  for (const tileId of Object.keys(events.loads)) {
    expect(events.loads[tileId], `loads ${tileId} once: ${eventsText}`).toBe(1);
    expect(
      events.unloads[tileId] || 0,
      `unloads ${tileId} once at most: ${eventsText}`
    ).toBeLessThanOrEqual(1);
  }
  const rootId = root.id;
  expect(
    tileset.selectedTiles.map(tile => tile.id),
    'keeps only the root'
  ).toEqual([rootId]);
  expect(tileset.gpuMemoryUsageInBytes, 'fits in the cache').toBeLessThanOrEqual(CACHE_BYTES);
  tileset.destroy();
});

test('Tileset3D#memory-adjusted SSE hold ends when the view or the cache budget changes', async () => {
  const maximumScreenSpaceError = await getMaximumScreenSpaceError();
  const tileset = await createTileset({
    cacheBytes: CACHE_BYTES,
    maximumCacheOverflowBytes: 0,
    maximumScreenSpaceError
  });
  await runFrames(tileset, VIEWPORT, FRAME_COUNT);
  const heldScreenSpaceError = tileset.memoryAdjustedScreenSpaceError;
  expect(heldScreenSpaceError, 'raises the SSE above the configured value').toBeGreaterThan(
    maximumScreenSpaceError
  );

  await runFrames(tileset, VIEWPORT, 1);
  expect(tileset.memoryAdjustedScreenSpaceError, 'holds the SSE in a still view').toBe(
    heldScreenSpaceError
  );

  // Neither an empty update nor a mirror-only update traverses a new camera.
  await tileset.selectTiles([]);
  await runFrames(tileset, VIEWPORT, 1);
  expect(tileset.memoryAdjustedScreenSpaceError, 'an empty update keeps the hold').toBe(
    heldScreenSpaceError
  );
  tileset.setProps({viewportTraversersMap: {view: 'view', distant: 'view'}});
  await tileset.selectTiles(DISTANT_VIEWPORT);
  await runFrames(tileset, VIEWPORT, 1);
  expect(tileset.memoryAdjustedScreenSpaceError, 'a skipped update keeps the hold').toBe(
    heldScreenSpaceError
  );

  // Setting the same budget again does not end the hold.
  tileset.setProps({cacheBytes: CACHE_BYTES});
  await runFrames(tileset, VIEWPORT, 1);
  expect(tileset.memoryAdjustedScreenSpaceError, 'an unchanged budget keeps the hold').toBe(
    heldScreenSpaceError
  );

  const movedViewport = new WebMercatorViewport({
    id: 'view',
    width: 800,
    height: 600,
    longitude: -75.6118,
    latitude: 40.0428,
    zoom: 13,
    pitch: 45
  });
  await runFrames(tileset, movedViewport, 1);
  expect(tileset.memoryAdjustedScreenSpaceError, 'a new view ends the hold').toBeLessThan(
    heldScreenSpaceError
  );

  // A larger budget ends a hold and lets the full selection fit.
  await runFrames(tileset, VIEWPORT, FRAME_COUNT);
  expect(tileset.memoryAdjustedScreenSpaceError).toBeGreaterThan(maximumScreenSpaceError);
  tileset.cacheBytes = 10 * CACHE_BYTES;
  await runFrames(tileset, VIEWPORT, FRAME_COUNT);
  expect(tileset.memoryAdjustedScreenSpaceError, 'a new budget ends the hold').toBe(
    maximumScreenSpaceError
  );
  expect(tileset.selectedTiles.length, 'selects the root and its children').toBeGreaterThan(1);
  tileset.destroy();
});

test('Tileset3D culls each view against its own frustum in either traversal order', async () => {
  const tileset = await createTileset({});
  try {
    for (const views of [
      [VIEWPORT, DISTANT_VIEWPORT],
      [DISTANT_VIEWPORT, VIEWPORT]
    ]) {
      await tileset.selectTiles(views);
      await waitForLoads(tileset);
      expect(tileset.roots[VIEWPORT.id].isVisible).toBe(true);
      expect(tileset.roots[DISTANT_VIEWPORT.id].isVisible).toBe(false);
    }
  } finally {
    tileset.destroy();
  }
});

test('Tileset3D releases the SSE hold when only the projection mode changes', async () => {
  const maximumScreenSpaceError = await getMaximumScreenSpaceError();
  const tileset = await createTileset({
    cacheBytes: CACHE_BYTES,
    maximumCacheOverflowBytes: 0,
    maximumScreenSpaceError
  });
  try {
    await runFrames(tileset, VIEWPORT, FRAME_COUNT);
    const held = tileset.memoryAdjustedScreenSpaceError;
    expect(held).toBeGreaterThan(maximumScreenSpaceError);
    // Keep the camera vectors, frustum and pixel scale identical to isolate the projection flag.
    const orthographic = Object.create(VIEWPORT, {orthographic: {value: true}});
    await tileset.selectTiles(orthographic);
    expect(tileset.memoryAdjustedScreenSpaceError).toBeLessThan(held);
  } finally {
    tileset.destroy();
  }
});

test('Tileset3D releases a held threshold only for changed cache and SSE settings', async () => {
  const tileset = await createTileset({cacheBytes: 1000, maximumCacheOverflowBytes: 0});
  try {
    await runFrames(tileset, VIEWPORT, 1);
    const usage = tileset.gpuMemoryUsageInBytes;
    for (const setting of ['maximumCacheOverflowBytes', 'maximumScreenSpaceError'] as const) {
      tileset.gpuMemoryUsageInBytes = tileset.cacheBytes + tileset.maximumCacheOverflowBytes + 1;
      tileset.adjustScreenSpaceError();
      const raised = tileset.memoryAdjustedScreenSpaceError;
      tileset.gpuMemoryUsageInBytes = usage;

      tileset.maximumCacheOverflowBytes = tileset.options.maximumCacheOverflowBytes;
      tileset.setProps({maximumScreenSpaceError: tileset.options.maximumScreenSpaceError});
      tileset.adjustScreenSpaceError();
      expect(tileset.memoryAdjustedScreenSpaceError).toBe(raised);
      if (setting === 'maximumCacheOverflowBytes') {
        tileset.maximumCacheOverflowBytes = TILE_BYTES;
      } else {
        tileset.setProps({maximumScreenSpaceError: tileset.options.maximumScreenSpaceError / 2});
      }
      tileset.adjustScreenSpaceError();
      expect(tileset.memoryAdjustedScreenSpaceError).toBeLessThan(raised);
    }
  } finally {
    tileset.destroy();
  }
});

test('Tileset3D keeps a raised SSE when the same views arrive in reverse order', async () => {
  const tileset = await createTileset({
    cacheBytes: CACHE_BYTES,
    maximumCacheOverflowBytes: 0,
    maximumScreenSpaceError: await getMaximumScreenSpaceError()
  });
  try {
    for (let frame = 0; frame < FRAME_COUNT; frame++) {
      await tileset.selectTiles([VIEWPORT, DISTANT_VIEWPORT]);
      await waitForLoads(tileset);
    }
    const held = tileset.memoryAdjustedScreenSpaceError;
    expect(held).toBeGreaterThan(tileset.options.maximumScreenSpaceError);
    expect(tileset.gpuMemoryUsageInBytes).toBeLessThan(CACHE_BYTES);
    await tileset.selectTiles([DISTANT_VIEWPORT, VIEWPORT]);
    expect(tileset.memoryAdjustedScreenSpaceError).toBe(held);
  } finally {
    tileset.destroy();
  }
});

test('Tileset3D ignores late loads from a previous view when adjusting SSE', async () => {
  const tileset = await createTileset({cacheBytes: CACHE_BYTES, maximumCacheOverflowBytes: 0});
  let finishLoading!: () => void;
  const pending = new Promise<void>(resolve => {
    finishLoading = resolve;
  });
  tileset.source.loadTileContent = async () => {
    await pending;
    return {loaded: true, contents: [{byteLength: TILE_BYTES}]};
  };
  try {
    await tileset.selectTiles(VIEWPORT);
    expect(tileset.stats.get('Tiles Loading').count).toBeGreaterThan(0);
    await tileset.selectTiles(DISTANT_VIEWPORT);
    finishLoading();
    await waitForLoads(tileset);
    expect(tileset.gpuMemoryUsageInBytes).toBeGreaterThan(tileset.cacheBytes);
    await tileset.selectTiles(DISTANT_VIEWPORT);
    expect(tileset.gpuMemoryUsageInBytes).toBeLessThan(CACHE_BYTES);
    expect(tileset.memoryAdjustedScreenSpaceError).toBe(tileset.options.maximumScreenSpaceError);
  } finally {
    finishLoading();
    tileset.destroy();
  }
});

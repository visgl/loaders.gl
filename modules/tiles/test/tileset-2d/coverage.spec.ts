// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {Tileset2D, type Tileset2DAdapter} from '@loaders.gl/tiles/tileset-2d';

/** Create an active traversal with deterministic tile contents. */
function createTileset(adapter: Partial<Tileset2DAdapter<null>> = {}, minZoom = 0, maxZoom = 20) {
  const tileset = new Tileset2D({
    minZoom,
    maxZoom,
    adapter: {
      getTileIndices: () => [],
      getTileBoundingBox: () => ({west: 0, east: 1, south: 0, north: 1}),
      ...adapter
    },
    getTileData: ({id}) => id
  });
  tileset.getTileIndices({viewState: null, zRange: null});
  return tileset;
}

test('Tileset2D#requests shared ancestors once and retains their ranks for a view', async () => {
  const tileset = createTileset();
  const view = Symbol();
  tileset.attachConsumer(view);
  const selected = [0, 1].map(x => tileset.getTile({x, y: 0, z: 9}, true));
  const coverageTiles = tileset.getCoverageTiles(selected, {coverageZoom: 6, fallbackZoom: 4});
  expect([...coverageTiles].map(([tile, rank]) => [tile.zoom, rank])).toEqual([
    [8, 0],
    [6, 1],
    [4, 2]
  ]);
  tileset.prepareTiles();
  tileset.updateConsumer(view, selected, [], {coverageTiles});
  const ancestors = [...coverageTiles.keys()];
  expect(ancestors.map(tile => tileset.getTileRequestPriority(tile))).toEqual([2, 3, 4]);
  expect(tileset.selectedTiles).toEqual(selected);
  expect(tileset.tiles).toHaveLength(5);
  expect(selected[0].parent).toBe(ancestors[0]);
  await Promise.all(tileset.tiles.map(tile => tile.whenReady()));
  tileset.finalize();
});

test('Tileset2D#excludes selected ancestors, promotes shared ranks and clamps source floors', () => {
  const tileset = createTileset({}, 3);
  const selected = [9, 8, 7].map(z => tileset.getTile({x: 0, y: 0, z}, true));
  const result = tileset.getCoverageTiles(selected, {coverageZoom: 6, fallbackZoom: 1});
  expect([...result].map(([tile, rank]) => [tile.zoom, rank])).toEqual([
    [6, 0],
    [3, 2]
  ]);
  expect(tileset.getCoverageTiles(selected, {coverageZoom: 9}).size).toBe(0);
  tileset.finalize();
});

test('Tileset2D#uses the first ancestor at or below each sparse target and stops at null', () => {
  const tileset = createTileset({
    getTileId: index => String(index.tileMatrix),
    getParentIndex: index => {
      if (index.z === 9) return {x: 0, y: 0, z: 5, tileMatrix: 'middle'};
      if (index.z === 5) return {x: 0, y: 0, z: 3, tileMatrix: 'base'};
      return null;
    }
  });
  const tile = tileset.getTile({x: 0, y: 0, z: 9, tileMatrix: 'detail'}, true);
  const result = tileset.getCoverageTiles([tile], {coverageZoom: 6, fallbackZoom: 4});
  expect([...result].map(([ancestor, rank]) => [ancestor.id, rank])).toEqual([
    ['middle', 1],
    ['base', 2]
  ]);
  expect(tileset.getCoverageTiles([tile], {coverageZoom: 2}).size).toBe(1);
  tileset.finalize();
});

test('Tileset2D#handles fractional coverage targets and respects both source limits', () => {
  const tileset = createTileset();
  const tile = tileset.getTile({x: 0, y: 0, z: 9}, true);
  const options = {coverageZoom: 6.5, fallbackZoom: 4.5};
  const result = tileset.getCoverageTiles([tile], options);
  expect([...result].map(([ancestor, rank]) => [ancestor.zoom, rank])).toEqual([
    [8, 0],
    [6, 1],
    [4, 2]
  ]);
  tileset.finalize();

  const limited = createTileset({}, 5, 7);
  const detail = limited.getTile(tile.index, true);
  const coverage = limited.getCoverageTiles([detail], options);
  expect([...coverage].map(([ancestor, rank]) => [ancestor.zoom, rank])).toEqual([
    [6, 1],
    [5, 2]
  ]);
  expect(limited.getTile({x: 0, y: 0, z: 8})).toBeUndefined();
  limited.finalize();
});

test('Tileset2D#does not cross the source minimum when a sparse parent skips the target', () => {
  const tileset = createTileset({getParentIndex: () => ({x: 0, y: 0, z: 3})}, 4);
  const tile = tileset.getTile({x: 0, y: 0, z: 9}, true);
  expect(tileset.getCoverageTiles([tile], {coverageZoom: 6}).size).toBe(0);
  tileset.finalize();
});

test('Tileset2D#cancels pending coverage when the last view releases it', () => {
  const tileset = createTileset();
  const selected = [tileset.getTile({x: 0, y: 0, z: 1}, true)];
  const coverageTiles = tileset.getCoverageTiles(selected, {coverageZoom: 0});
  const [parent] = coverageTiles.keys();
  const first = Symbol();
  const second = Symbol();
  for (const view of [first, second]) {
    tileset.attachConsumer(view);
    tileset.updateConsumer(view, selected, [], {coverageTiles});
  }
  tileset.updateConsumer(first, selected, []);
  expect(parent.contentState).toBe('loading');
  tileset.updateConsumer(second, selected, []);
  expect(parent.contentState).toBe('unloaded');
  expect(selected[0].contentState).toBe('loading');
  tileset.finalize();
});

test('Tileset2D#rejects invalid floors and non-decreasing parents before loading coverage', () => {
  const tileset = createTileset({
    getParentIndex: index => (index.z === 3 ? {...index, z: 2} : index)
  });
  const tile = tileset.getTile({x: 0, y: 0, z: 3}, true);
  for (const options of [
    {coverageZoom: NaN},
    {coverageZoom: 1, fallbackZoom: 2},
    {coverageZoom: 1, fallbackZoom: -Infinity}
  ]) {
    expect(() => tileset.getCoverageTiles([tile], options)).toThrow(RangeError);
  }
  expect(() => tileset.getCoverageTiles([tile], {coverageZoom: 0})).toThrow('lower level');
  expect(tileset.getTile({x: 0, y: 0, z: 2})).toBeUndefined();
  tileset.finalize();
});

test('Tileset2D#clamps overzoomed coverage and fallback targets before traversal', () => {
  const tileset = createTileset({}, 0, 6);
  const tile = tileset.getTile({x: 0, y: 0, z: 10}, true);
  const coverage = tileset.getCoverageTiles([tile], {coverageZoom: 9, fallbackZoom: 8});
  expect([...coverage].map(([ancestor, rank]) => [ancestor.zoom, rank])).toEqual([[6, 1]]);
  expect(tileset.getTile({x: 0, y: 0, z: 9})).toBeUndefined();
  expect(tileset.getTile({x: 0, y: 0, z: 8})).toBeUndefined();
  tileset.finalize();
});

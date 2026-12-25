// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {parse} from '@loaders.gl/core';
import {TerrainLoader} from '@loaders.gl/raster/terrain';

test('terrain worker resolves its nested image decoder without registered loaders', async () => {
  const canvas = new OffscreenCanvas(2, 2);
  const context = canvas.getContext('2d')!;
  context.fillStyle = 'rgb(10, 0, 0)';
  context.fillRect(0, 0, 2, 2);
  const blob = await canvas.convertToBlob({type: 'image/png'});
  const mesh = await parse(await blob.arrayBuffer(), TerrainLoader, {
    core: {worker: true, _workerType: 'test', ignoreRegisteredLoaders: true},
    terrain: {
      shape: 'mesh',
      tesselator: 'delatin',
      bounds: [170, 80, 190, 80.0000002],
      rowCoordinates: [80.0000002, 80.0000001, 80]
    }
  });
  expect(mesh.attributes.POSITION.value).toBeInstanceOf(Float64Array);
  expect(mesh.attributes.POSITION.value).toContain(80.0000002);
  expect(mesh.attributes.POSITION.value).toContain(190);
  expect(mesh.mode).toBe(4);
  expect(mesh.indices.value.length).toBe(6);
  expect(mesh.attributes.POSITION.value.length).toBe(12);
  expect(mesh.attributes.POSITION.value[2]).toBe(10);
});

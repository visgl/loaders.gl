// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {setGLTFAccessorValue} from '@loaders.gl/scene/api';
import type {GLTFWithBuffers} from '@loaders.gl/scene/gltf';
import {refineFoldSurface} from '../../../examples/website/3d-tiles/refine-fold-surface';

/** Creates 32 triangles whose coincident edges have independent indices at texture seams. */
function createDisconnectedMesh(declaredWidth: number): GLTFWithBuffers {
  const count = 96;
  const gltf: GLTFWithBuffers = {
    json: {
      asset: {version: '2.0'},
      meshes: [{primitives: [{attributes: {POSITION: 0, TEXCOORD_0: 1}, indices: 2}]}],
      accessors: [
        {
          type: 'VEC3',
          componentType: 5126,
          count,
          min: [0, 0, 0],
          max: [declaredWidth, declaredWidth, 0]
        },
        {type: 'VEC2', componentType: 5126, count},
        {type: 'SCALAR', componentType: 5123, count}
      ]
    },
    buffers: []
  };
  const positions = new Float32Array(count * 3);
  for (let offset = 0; offset < positions.length; offset += 9) {
    positions.set([0, 0, 0, 2000, 0, 0, 1000, 1732, 0], offset);
  }
  setGLTFAccessorValue(gltf, 0, positions);
  setGLTFAccessorValue(gltf, 1, new Float32Array(count * 2));
  setGLTFAccessorValue(
    gltf,
    2,
    Uint16Array.from({length: count}, (_, index) => index)
  );
  return gltf;
}

test('Dreamfold refines disconnected triangles within both output budgets', () => {
  const gltf = createDisconnectedMesh(2000);
  refineFoldSurface(gltf);
  const primitive = gltf.json.meshes![0].primitives[0];
  const vertices = gltf.json.accessors![primitive.attributes.POSITION].count;
  expect(vertices).toBeGreaterThan(96);
  expect(vertices).toBeLessThanOrEqual(65536);
  expect(gltf.json.accessors![primitive.attributes.TEXCOORD_0].count).toBe(vertices);
  expect(gltf.json.accessors![primitive.indices!].count / 3).toBeLessThanOrEqual(131072);
});

test('Dreamfold retains the original primitive when understated bounds exhaust the pass budget', () => {
  const gltf = createDisconnectedMesh(100);
  const original = structuredClone(gltf.json);
  refineFoldSurface(gltf);
  expect(gltf.json).toEqual(original);
  expect(gltf.buffers).toHaveLength(3);
});

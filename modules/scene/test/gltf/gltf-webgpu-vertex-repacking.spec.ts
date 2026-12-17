// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {encodeSync, parse} from '@loaders.gl/core';
import {encodeArrayBufferToBase64} from '@loaders.gl/core/loader-utils';
import {getGLTFAccessorValue} from '@loaders.gl/scene/api';
import {GLTFLoader} from '@loaders.gl/scene/gltf';
import {GLTFWriter} from '@loaders.gl/scene/gltf/bundled';

/** Creates a tiny mesh with a strided normal, a sparse morph normal, and a bindable color. */
function createQuantizedMesh(): string {
  const buffer = new ArrayBuffer(28);
  new Int8Array(buffer, 0, 8).set([-128, 0, 0, 99, 0, 127, 0, 99]);
  const view = new DataView(buffer);
  view.setUint8(8, 1);
  view.setInt16(12, -32768, true);
  view.setInt16(14, 16384, true);
  view.setInt16(16, 32767, true);
  new Uint8Array(buffer, 20, 8).fill(255);

  return JSON.stringify({
    asset: {version: '2.0'},
    extensionsUsed: ['KHR_mesh_quantization'],
    extensionsRequired: ['KHR_mesh_quantization'],
    buffers: [
      {
        byteLength: buffer.byteLength,
        uri: `data:application/octet-stream;base64,${encodeArrayBufferToBase64(buffer)}`
      }
    ],
    bufferViews: [
      {buffer: 0, byteLength: 8, byteStride: 4},
      {buffer: 0, byteOffset: 8, byteLength: 1},
      {buffer: 0, byteOffset: 12, byteLength: 6},
      {buffer: 0, byteOffset: 20, byteLength: 8}
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5120,
        type: 'VEC3',
        normalized: true,
        count: 2,
        min: [-128, 0, 0],
        max: [0, 127, 0]
      },
      {
        componentType: 5122,
        type: 'VEC3',
        normalized: true,
        count: 2,
        sparse: {
          count: 1,
          indices: {bufferView: 1, componentType: 5121},
          values: {bufferView: 2}
        }
      },
      {bufferView: 3, componentType: 5121, type: 'VEC4', normalized: true, count: 2}
    ],
    meshes: [
      {primitives: [{mode: 0, attributes: {NORMAL: 0, COLOR_0: 2}, targets: [{NORMAL: 1}]}]},
      {primitives: [{mode: 0, attributes: {NORMAL: 0}}]}
    ]
  });
}

test('GLTFLoader repacks strided and sparse vertex attributes by default', async () => {
  const gltf = await parse(createQuantizedMesh(), GLTFLoader);
  const [firstMesh, secondMesh] = gltf.json.meshes!;
  const [primitive] = firstMesh.primitives;
  const normal = primitive.attributes.NORMAL;
  const morphNormal = primitive.targets![0].NORMAL;
  const accessors = gltf.json.accessors!;

  expect(normal).toBeGreaterThan(2);
  expect(secondMesh.primitives[0].attributes.NORMAL).toBe(normal);
  expect(primitive.attributes.COLOR_0).toBe(2);
  expect(accessors).toHaveLength(5);
  expect(accessors[normal]).toMatchObject({
    type: 'VEC3',
    componentType: 5126,
    min: [-1, 0, 0],
    max: [0, 1, 0]
  });
  expect(accessors[normal].normalized).toBeUndefined();
  expect(getGLTFAccessorValue(gltf, normal)).toEqual(new Float32Array([-1, 0, 0, 0, 1, 0]));
  expect(accessors[morphNormal]).toMatchObject({type: 'VEC3', componentType: 5126});
  expect(accessors[morphNormal].sparse).toBeUndefined();
  expect(getGLTFAccessorValue(gltf, morphNormal)).toEqual(
    new Float32Array([0, 0, 0, -1, 16384 / 32767, 1])
  );
  expect(getGLTFAccessorValue(gltf, 0)).toEqual(new Int8Array([-128, 0, 0, 0, 127, 0]));
  expect(gltf.buffers).toHaveLength(1);
  const roundTrip = await parse(encodeSync(gltf, GLTFWriter), GLTFLoader);
  expect(getGLTFAccessorValue(roundTrip, normal)).toEqual(getGLTFAccessorValue(gltf, normal));
});

test('GLTFLoader repacks independent vertex data when Draco decoding is disabled', async () => {
  const source = JSON.parse(createQuantizedMesh());
  source.extensionsUsed.push('KHR_draco_mesh_compression');
  const [primitive] = source.meshes[0].primitives;
  // Retain NORMAL and its fallback as the Draco descriptor, even when a second mesh shares it.
  primitive.extensions = {KHR_draco_mesh_compression: {bufferView: 3, attributes: {NORMAL: 0}}};
  primitive.attributes._DIRECTION = 0;

  const gltf = await parse(JSON.stringify(source), GLTFLoader, {gltf: {decompressMeshes: false}});
  const [result] = gltf.json.meshes![0].primitives;
  expect(result.extensions?.KHR_draco_mesh_compression).toEqual(
    primitive.extensions.KHR_draco_mesh_compression
  );
  expect(result.attributes.NORMAL).toBe(0);
  expect(gltf.json.accessors![0]).toMatchObject({
    type: 'VEC3',
    componentType: 5120,
    normalized: true
  });
  expect(getGLTFAccessorValue(gltf, result.attributes._DIRECTION)).toEqual(
    new Float32Array([-1, 0, 0, 0, 1, 0])
  );
  expect(getGLTFAccessorValue(gltf, result.targets![0].NORMAL)).toEqual(
    new Float32Array([0, 0, 0, -1, 16384 / 32767, 1])
  );
});

test.each([
  {repackWebGPUVertexAttributes: false},
  {loadBuffers: false}
])('GLTFLoader retains the original accessors with %j', async options => {
  const input = createQuantizedMesh();
  const gltf = await parse(input, GLTFLoader, {gltf: options});
  const original = JSON.parse(input);

  expect(gltf.json.meshes).toEqual(original.meshes);
  expect(gltf.json.accessors).toEqual(original.accessors);
  expect(gltf.json.bufferViews).toEqual(original.bufferViews);
});

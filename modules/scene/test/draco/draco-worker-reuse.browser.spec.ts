// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {parse} from '@loaders.gl/core';
import {destroyWorkerTasks} from '@loaders.gl/core/worker-utils';
import {DracoLoader} from '@loaders.gl/scene/draco';
import {DracoWriter} from '@loaders.gl/scene/draco/bundled';
import {GLTFLoader} from '@loaders.gl/scene/gltf';

test('Draco reuses one browser worker across decoder profiles and glTF primitives', async () => {
  const triangle = await DracoWriter.encode(
    {
      attributes: {POSITION: {value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), size: 3}},
      indices: {value: new Uint16Array([0, 1, 2]), size: 1}
    },
    {core: {useLocalLibraries: true}}
  );
  const square = await DracoWriter.encode(
    {
      attributes: {
        POSITION: {value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), size: 3}
      },
      indices: {value: new Uint16Array([0, 1, 2, 2, 1, 3]), size: 1}
    },
    {core: {useLocalLibraries: true}}
  );

  const core = {worker: true, _workerType: 'test', useLocalLibraries: true, maxConcurrency: 1};
  await destroyWorkerTasks();
  const postMessage = vi.spyOn(Worker.prototype, 'postMessage');
  const terminate = vi.spyOn(Worker.prototype, 'terminate');
  try {
    const decodedTriangle = await parse(triangle.slice(0), DracoLoader, {
      core,
      draco: {shape: 'mesh', decoderProfile: 'full'}
    });
    expect(decodedTriangle.attributes.POSITION.value).toHaveLength(9);
    expect(decodedTriangle.indices?.value).toHaveLength(3);

    const decodedSquare = await parse(square, DracoLoader, {
      core,
      draco: {shape: 'mesh', decoderProfile: 'gltf'}
    });
    expect(decodedSquare.attributes.POSITION.value).toHaveLength(12);
    expect(decodedSquare.indices?.value).toHaveLength(6);
    expect(new Set(postMessage.mock.contexts).size).toBe(1);

    const byteLength = triangle.byteLength;
    const base64 = btoa(String.fromCharCode(...new Uint8Array(triangle)));
    const primitive = {
      attributes: {POSITION: 0},
      indices: 1,
      extensions: {KHR_draco_mesh_compression: {bufferView: 0, attributes: {POSITION: 0}}}
    };
    const source = {
      asset: {version: '2.0'},
      extensionsUsed: ['KHR_draco_mesh_compression'],
      extensionsRequired: ['KHR_draco_mesh_compression'],
      buffers: [{byteLength, uri: `data:application/octet-stream;base64,${base64}`}],
      bufferViews: [{buffer: 0, byteLength}],
      accessors: [
        {componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0]},
        {componentType: 5123, count: 3, type: 'SCALAR'}
      ],
      meshes: [{primitives: [primitive, primitive]}]
    };
    const messageCount = postMessage.mock.calls.length;
    const decodedGLTF = await parse(new TextEncoder().encode(JSON.stringify(source)), GLTFLoader, {
      core
    });
    const decodedPrimitive = {attributes: {POSITION: {count: 3}}, indices: {count: 3}};
    expect(decodedGLTF.json.meshes?.[0].primitives).toMatchObject([
      decodedPrimitive,
      decodedPrimitive
    ]);
    expect(postMessage.mock.calls.length).toBeGreaterThan(messageCount);
    expect(new Set(postMessage.mock.contexts).size).toBe(1);
    expect(terminate).not.toHaveBeenCalled();
    await destroyWorkerTasks();
    expect(terminate).toHaveBeenCalledTimes(1);
  } finally {
    postMessage.mockRestore();
    terminate.mockRestore();
    await destroyWorkerTasks();
  }
});

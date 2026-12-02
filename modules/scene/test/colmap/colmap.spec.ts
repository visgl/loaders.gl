// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {load} from '@loaders.gl/core';
import {COLMAPLoader, COLMAP_INVALID_POINT3D_ID} from '@loaders.gl/scene/colmap';
import {parseCOLMAPSparseModel} from '@loaders.gl/scene/colmap/bundled';

// Independently packed little-endian records: camera 7, image 41, and a point ID above 2^63.
function decode(text: string) {
  return Uint8Array.from(atob(text), character => character.charCodeAt(0)).buffer;
}
const files = {
  cameras: decode(
    'AQAAAAAAAAAHAAAAAQAAACAAAAAAAAAAGAAAAAAAAAAAAAAAAAA0QAAAAAAAADVAAAAAAAAAMEAAAAAAAAAoQA=='
  ),
  images: decode(
    'AQAAAAAAAAApAAAAAAAAAAAA8D8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8D8HAAAAcm9vbS/DpC5qcGcAAgAAAAAAAAAAAAAAAAAwQAAAAAAAAChACQAAAAAAAIAAAAAAAAAUQAAAAAAAACBA//////////8='
  ),
  points3D: decode(
    'AQAAAAAAAAAJAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIQBEmyQAAAAAAAOA/AQAAAAAAAAApAAAAAAAAAA=='
  )
};
const pointId = (1n << 63n) + 9n;

test('loads sibling files from the requested URL and preserves camera, image and track identities', async () => {
  const requests: string[] = [];
  const base = 'https://capture.invalid/sparse/0/';
  const model = await load(base + 'cameras.bin?token=abc', COLMAPLoader, {
    searchParams: {token: 'ignored', session: 'configured'},
    core: {
      fetch: async url => {
        requests.push(String(url));
        const file = new URL(String(url)).pathname
          .split('/')
          .pop()!
          .split('.')[0] as keyof typeof files;
        return new Response(files[file]);
      }
    }
  });
  expect(requests.sort()).toEqual(
    ['cameras', 'images', 'points3D'].map(name => base + name + '.bin?token=abc&session=configured')
  );
  expect(model.cameras.get(7)).toEqual({
    id: 7,
    modelId: 1,
    model: 'PINHOLE',
    width: 32,
    height: 24,
    parameters: [20, 21, 16, 12]
  });
  expect(model.images.get(41)).toMatchObject({
    name: 'room/ä.jpg',
    cameraId: 7,
    quaternion: [1, 0, 0, 0],
    translation: [0, 0, 1],
    imagePoints: new Float64Array([16, 12, 5, 8]),
    point3DIds: new BigUint64Array([pointId, COLMAP_INVALID_POINT3D_ID])
  });
  expect(model.points3D.get(pointId)).toEqual({
    id: pointId,
    position: [0, 0, 3],
    color: [17, 38, 201],
    error: 0.5,
    track: new Uint32Array([41, 0])
  });
});

test('supports empty models and rejects corrupt binary lengths or model IDs', () => {
  const empty = new ArrayBuffer(8);
  expect(parseCOLMAPSparseModel({cameras: empty, images: empty, points3D: empty}).images.size).toBe(
    0
  );
  const cameras = files.cameras.slice(0);
  new DataView(cameras).setUint32(12, 999, true);
  expect(() => parseCOLMAPSparseModel({...files, cameras})).toThrow(/camera model/);
  expect(() => parseCOLMAPSparseModel({...files, points3D: files.points3D.slice(0, -1)})).toThrow(
    /Truncated/
  );
  const oversized = new Uint8Array(8).fill(255).buffer;
  expect(() => parseCOLMAPSparseModel({...files, images: oversized})).toThrow(/safe range/);
  expect(() => parseCOLMAPSparseModel({...files, cameras: new ArrayBuffer(9)})).toThrow(/trailing/);
  const images = files.images.slice(0);
  new Uint8Array(images).fill(255, 72);
  expect(() => parseCOLMAPSparseModel({...files, images})).toThrow(/Unterminated/);
});

test('reports a missing sibling file', async () => {
  await expect(
    load('model/cameras.bin', COLMAPLoader, {
      core: {
        fetch: async url =>
          String(url).endsWith('cameras.bin')
            ? new Response(files.cameras)
            : new Response(null, {status: 404})
      }
    })
  ).rejects.toThrow(/Failed to load COLMAP .*404/);
});

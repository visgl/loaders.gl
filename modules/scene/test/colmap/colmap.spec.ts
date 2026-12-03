// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {load} from '@loaders.gl/core';
import {COLMAPLoader, COLMAP_INVALID_POINT3D_ID} from '@loaders.gl/scene/colmap';
import {parseCOLMAPSparseModel} from '@loaders.gl/scene/colmap/bundled';
import {COLMAPSource} from '@loaders.gl/scene/colmap/source';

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

test('opens a reconstruction once and decodes one requested training photograph', async () => {
  const modelRequests: string[] = [];
  const photoRequests: string[] = [];
  const controller = new AbortController();
  const canvas = new OffscreenCanvas(32, 24);
  canvas.getContext('2d')!.fillRect(0, 0, 32, 24);
  const photograph = await canvas.convertToBlob();
  const source = await COLMAPSource.open(
    'https://capture.invalid/sparse/0/cameras.bin',
    {
      imageBaseUrl: 'https://photos.invalid/capture?token=photo',
      modelOptions: {
        core: {
          fetch: async url => {
            modelRequests.push(String(url));
            const name = new URL(String(url)).pathname.split('/').pop()!.split('.')[0];
            return new Response(files[name as keyof typeof files]);
          }
        }
      },
      imageFetch: async (url, options) => {
        photoRequests.push(String(url));
        expect(options?.signal).toBe(controller.signal);
        return new Response(photograph);
      }
    },
    {load}
  );

  expect(modelRequests).toHaveLength(3);
  expect(photoRequests).toEqual([]);
  expect(source.model.images.get(41)?.cameraId).toBe(7);
  expect(() => source.getImageURL(42)).toThrow(/Unknown COLMAP image ID 42/);
  const bitmap = await source.loadImage(41, {signal: controller.signal});
  try {
    expect([bitmap.width, bitmap.height]).toEqual([32, 24]);
    expect(photoRequests).toEqual(['https://photos.invalid/capture/room/%C3%A4.jpg?token=photo']);
  } finally {
    bitmap.close();
  }
});

/** An asymmetric 8 × 4 PNG with a green landmark at pixel (6, 1), with and without eXIf. */
const PNG_CAMERA_FRAMES = [
  [
    'no EXIF',
    'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAIAAAA8r+mnAAAAb0lEQVR4AQFkAJv/AP8AAP8AAP8AAP8AAAD/AAD/AAD/AAD/AAD/AAD/AAD/AAD/AAAA/wAA/wAA/wAA/wAA/wAA/wAA/wAA/wAAAAD/AAD/AAD/AAD/AP8AAP8AAP8AAP8AAAAA/wAA/wAA/wAA/0J2H+FTCtmdAAAAAElFTkSuQmCC'
  ],
  [
    '90° EXIF rotation',
    'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAIAAAA8r+mnAAAAGmVYSWZJSSoACAAAAAEAEgEDAAEAAAAGAAAAAAAAALdIESkAAABvSURBVHgBAWQAm/8A/wAA/wAA/wAA/wAAAP8AAP8AAP8AAP8AAP8AAP8AAP8AAP8AAAD/AAD/AAD/AAD/AAD/AAD/AAD/AAD/AAAAAP8AAP8AAP8AAP8A/wAA/wAA/wAA/wAAAAD/AAD/AAD/AAD/QnYf4VMK2Z0AAAAASUVORK5CYII='
  ],
  [
    '180° EXIF rotation',
    'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAIAAAA8r+mnAAAAGmVYSWZJSSoACAAAAAEAEgEDAAEAAAADAAAAAAAAAP+oH00AAABvSURBVHgBAWQAm/8A/wAA/wAA/wAA/wAAAP8AAP8AAP8AAP8AAP8AAP8AAP8AAP8AAAD/AAD/AAD/AAD/AAD/AAD/AAD/AAD/AAAAAP8AAP8AAP8AAP8A/wAA/wAA/wAA/wAAAAD/AAD/AAD/AAD/QnYf4VMK2Z0AAAAASUVORK5CYII='
  ]
] as const;

test.each(
  PNG_CAMERA_FRAMES
)('keeps PNG in the COLMAP pixel frame with %s', async (_label, base64) => {
  const photograph = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
  const source = new COLMAPSource(parseCOLMAPSparseModel(files), {
    imageBaseUrl: '/capture/images/',
    // Some hosts serve these files as application/octet-stream.
    imageFetch: async () =>
      new Response(photograph, {headers: {'Content-Type': 'application/octet-stream'}})
  });
  const original = await source.fetchImage(41);
  expect(new Uint8Array(await original.arrayBuffer())).toEqual(photograph);
  const bitmap = await source.loadImage(41);
  try {
    expect([bitmap.width, bitmap.height]).toEqual([8, 4]);
    const context = new OffscreenCanvas(8, 4).getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    expect(Array.from(context.getImageData(6, 1, 1, 1).data)).toEqual([0, 255, 0, 255]);
  } finally {
    bitmap.close();
  }
});

test('reports invalid photograph paths and failed photograph requests', async () => {
  const model = parseCOLMAPSparseModel(files);
  const source = new COLMAPSource(model, {
    imageBaseUrl: '/capture/images/',
    imageFetch: async () => new Response(null, {status: 404})
  });
  await expect(source.fetchImage(41)).rejects.toThrow(/image 41 \(HTTP 404\)/);
  model.images.set(41, {...model.images.get(41)!, name: '../outside.jpg'});
  expect(() => source.getImageURL(41)).toThrow(/Invalid relative photo path/);
});

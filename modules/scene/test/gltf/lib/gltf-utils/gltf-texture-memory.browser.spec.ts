// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {_getMemoryUsageGLTF} from '@loaders.gl/scene/api';
import type {GLTFWithBuffers} from '@loaders.gl/scene/gltf';
import type {TextureLevel} from '@loaders.gl/core/schema';

/** Estimate one image with a single explicit level and no geometry. */
function estimateSingleLevel(level: TextureLevel): number {
  const {width, height} = level;
  return _getMemoryUsageGLTF({
    json: {asset: {version: '2.0'}},
    buffers: [],
    images: [{width, height, compressed: true, mipmaps: true, data: [level]}]
  });
}

test('counts a compressed view by byte length and rounds ordinary images together', async () => {
  const bitmap = await createImageBitmap(new ImageData(1, 1));
  try {
    const gltf: GLTFWithBuffers = {
      json: {asset: {version: '2.0'}},
      buffers: [],
      images: [
        bitmap,
        {width: 1, height: 1, data: new Uint8Array(4)},
        {
          width: 4,
          height: 4,
          compressed: true,
          mipmaps: false,
          data: new Uint8Array(16).subarray(8)
        }
      ]
    };
    // Two ordinary pixels with mipmaps round to 11 bytes, plus one 8-byte block.
    expect(_getMemoryUsageGLTF(gltf)).toBe(19);
  } finally {
    bitmap.close();
  }
});

test('counts only the supplied bytes for a single uncompressed mip level', () => {
  const bytes = estimateSingleLevel({
    shape: 'texture-level',
    width: 1,
    height: 1,
    compressed: false,
    data: new Uint16Array(4)
  });
  expect(bytes).toBe(8);
});

test('counts bitmap-backed levels even when their data view is empty', async () => {
  const imageBitmap = await createImageBitmap(new ImageData(2, 1));
  try {
    const level: TextureLevel = {
      shape: 'texture-level',
      width: 2,
      height: 1,
      compressed: false,
      data: new Uint8Array(0),
      imageBitmap
    };
    expect(estimateSingleLevel(level)).toBe(8);
    expect(estimateSingleLevel({...level, levelSize: 16})).toBe(16);
  } finally {
    imageBitmap.close();
  }
});

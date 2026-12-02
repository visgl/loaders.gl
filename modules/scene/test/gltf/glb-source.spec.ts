// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import type {ReadableFile} from '@loaders.gl/core/loader-utils';
import {GLBSource} from '@loaders.gl/scene/glb/bundled';
import {GLBWriter} from '@loaders.gl/scene/glb/bundled';

test('GLBSource indexes a sparse GLB v3 and reads only the requested view', async () => {
  const manifest = new TextEncoder().encode(
    JSON.stringify({
      asset: {version: '2.1'},
      buffers: [{chunk: 2, byteLength: 5}],
      bufferViews: [{buffer: 0, byteOffset: 2, byteLength: 2}]
    })
  );
  const skippedLength = 64 * 1024 * 1024 + 1;
  const jsonHeaderOffset = Math.ceil((32 + skippedLength) / 8) * 8;
  const jsonOffset = jsonHeaderOffset + 16;
  const customHeaderOffset = Math.ceil((jsonOffset + manifest.byteLength) / 8) * 8;
  const customOffset = customHeaderOffset + 16;
  const size = customOffset + 5;
  const preamble = new ArrayBuffer(8);
  new DataView(preamble).setUint32(0, 0x46546c67, true);
  new DataView(preamble).setUint32(4, 3, true);
  const lengthHeader = new ArrayBuffer(8);
  new DataView(lengthHeader).setBigUint64(0, BigInt(size), true);
  const chunks = new Map<number, ArrayBuffer>([
    [0, preamble],
    [8, lengthHeader],
    [16, makeChunkHeader(0x11111111, skippedLength)],
    [jsonHeaderOffset, makeChunkHeader(0x4e4f534a, manifest.byteLength)],
    [customHeaderOffset, makeChunkHeader(0x77777777, 5)],
    [jsonOffset, manifest.buffer],
    [customOffset + 2, Uint8Array.of(12, 13).buffer]
  ]);
  const read = vi.fn(async (offset?: number | bigint, length?: number) => {
    const data = chunks.get(Number(offset));
    if (!data || data.byteLength !== length) {
      throw new Error(`Unexpected range ${offset}:${length}`);
    }
    return data;
  });
  const file: ReadableFile = {
    handle: null,
    size,
    bigsize: BigInt(size),
    url: '',
    read,
    close: async () => {}
  };

  const source = await GLBSource.open(file);
  expect(source.version).toBe(3);
  expect(source.jsonChunkIndex).toBe(1);
  expect(source.chunks.map(chunk => chunk.byteOffset)).toEqual([32, jsonOffset, customOffset]);
  expect(read.mock.calls.map(([offset, length]) => [offset, length])).toEqual([
    [0, 8],
    [8, 8],
    [16, 16],
    [jsonHeaderOffset, 16],
    [customHeaderOffset, 16]
  ]);

  expect(new Uint8Array(await source.readBufferView(0))).toEqual(Uint8Array.of(12, 13));
  expect(new Uint8Array(await source.readBufferView(0))).toEqual(Uint8Array.of(12, 13));
  expect(read.mock.calls.slice(5).map(([offset, length]) => [offset, length])).toEqual([
    [jsonOffset, manifest.byteLength],
    [customOffset + 2, 2],
    [customOffset + 2, 2]
  ]);
});

test('GLBSource reads a local GLB v2 Blob', async () => {
  const data = GLBWriter.encodeSync(
    {
      json: {
        asset: {version: '2.0'},
        buffers: [{byteLength: 4}],
        bufferViews: [{buffer: 0, byteLength: 2}]
      },
      binChunks: [],
      binary: Uint8Array.of(1, 2, 3, 4).buffer
    },
    {}
  );
  const source = await GLBSource.open(new Blob([data]));
  expect(source.version).toBe(2);
  expect(source.jsonChunkIndex).toBe(0);
  expect(new Uint8Array(await source.readChunk(1))).toEqual(Uint8Array.of(1, 2, 3, 4));
  expect(new Uint8Array(await source.readBufferView(0))).toEqual(Uint8Array.of(1, 2));
  await expect(source.readChunk(2)).rejects.toThrow('Invalid GLB chunk index');
});

/** Creates the draft GLB v3 header for one payload. */
function makeChunkHeader(type: number, length: number): ArrayBuffer {
  const header = new DataView(new ArrayBuffer(16));
  header.setUint32(0, type, true);
  header.setBigUint64(8, BigInt(length), true);
  return header.buffer as ArrayBuffer;
}

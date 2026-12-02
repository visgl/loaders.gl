// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {readGLBForTest} from 'test/common/glb';
import {validateWriter} from 'test/common/conformance';
import {describe, expect, test} from 'vitest';
import {GLBLoader, GLBWriter} from '@loaders.gl/scene/glb/bundled';
import {parse, parseSync} from '@loaders.gl/core';
import {GLTFLoader} from '@loaders.gl/scene/gltf/bundled';
test('GLBWriter#loader conformance', () => {
  validateWriter(GLBWriter, 'GLBWriter');
});
describe('GLBWriter', () => {
  test.each([2, 3])('round trips the public raw Arrow loader result for GLB v%i', version => {
    const input = GLBWriter.encodeSync({
      type: 'glTF',
      version,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: true},
      json: {asset: {version: '2.0'}, buffers: [{byteLength: 3}]},
      jsonChunkIndex: 0,
      binChunks: [
        {chunkIndex: 1, byteOffset: 0, byteLength: 3, arrayBuffer: new Uint8Array([7, 8, 9]).buffer}
      ]
    });
    const table = parseSync(input, GLBLoader);
    expect(GLBWriter.encodeSync(table)).toEqual(input);
    expect(GLBWriter.encodeSync(table, {byteOffset: 8}).slice(8)).toEqual(input);
    expect(() => GLBWriter.encodeSync(table, {byteOffset: -1})).toThrow(/invalid .* offset/i);
    expect(() => GLBWriter.encodeSync(table.slice(0, 1))).toThrow(/complete container/);
    expect(() => GLBWriter.encodeSync(table.slice(1))).toThrow(/complete chunks in order/);
    expect(() => GLBWriter.encodeSync(table, {glb: {version: 1}})).toThrow(/cannot change/);
  });

  test('rejects the lossy Arrow bufferView layout', () => {
    const input = GLBWriter.encodeSync({
      type: 'glTF',
      version: 2,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: false},
      json: {asset: {version: '2.0'}},
      jsonChunkIndex: 0,
      binChunks: []
    });
    const table = parseSync(input, GLBLoader, {glb: {layout: 'buffer-views'}});
    expect(() => GLBWriter.encodeSync(table)).toThrow(/requires a raw GLB chunk table/);
  });

  test('encodeSync(v3) round trips multiple binary chunks', () => {
    const glb = {
      type: 'glTF',
      version: 3,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: true},
      json: {
        asset: {version: '2.1'},
        buffers: [
          {byteLength: 4, chunk: 1},
          {byteLength: 4, chunk: 2}
        ]
      },
      jsonChunkIndex: 0,
      binChunks: [
        {
          chunkIndex: 1,
          byteOffset: 1,
          byteLength: 4,
          arrayBuffer: new Uint8Array([0, 1, 2, 3, 4, 0]).buffer
        },
        {
          chunkIndex: 2,
          byteOffset: 1,
          byteLength: 4,
          arrayBuffer: new Uint8Array([0, 5, 6, 7, 8, 0]).buffer
        }
      ]
    };
    const encoded = GLBWriter.encodeSync(glb);
    const decoded = readGLBForTest(parseSync(encoded, GLBLoader));
    expect(decoded.version).toBe(3);
    expect(decoded.json.asset.version).toBe('2.1');
    expect(
      decoded.binChunks.map(chunk =>
        Array.from(new Uint8Array(chunk.arrayBuffer, chunk.byteOffset, chunk.byteLength))
      )
    ).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7, 8]
    ]);
  });
  test('encodeSync(v2) remains the default', () => {
    const glb = {
      type: 'glTF',
      version: 2,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: true},
      json: {asset: {version: '2.0'}},
      jsonChunkIndex: 0,
      binChunks: [
        {chunkIndex: 1, byteOffset: 0, byteLength: 2, arrayBuffer: new Uint8Array([1, 2]).buffer}
      ]
    };
    const encoded = GLBWriter.encodeSync(glb);
    const decoded = readGLBForTest(parseSync(encoded, GLBLoader));
    expect(decoded.version).toBe(2);
  });
  test('encodeSync(v2) round trips a JSON-only GLB', async () => {
    const glb = {
      type: 'glTF',
      version: 2,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: false},
      json: {asset: {version: '2.0'}},
      jsonChunkIndex: 0,
      binChunks: []
    };
    const encoded = GLBWriter.encodeSync(glb);
    const decoded = await parse(encoded, GLTFLoader);
    expect(decoded.json.asset.version).toBe('2.0');
    expect(decoded.buffers).toEqual([]);
  });
  test('encodeSync(v2) preserves a URI buffer without a BIN chunk', async () => {
    const glb = {
      type: 'glTF',
      version: 2,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: false},
      json: {
        asset: {version: '2.0'},
        buffers: [{uri: 'data:application/octet-stream;base64,AQIDBA==', byteLength: 4}]
      },
      jsonChunkIndex: 0,
      binChunks: []
    };
    const encoded = GLBWriter.encodeSync(glb);
    const decoded = await parse(encoded, GLTFLoader);
    const buffer = decoded.buffers[0];
    expect(
      Array.from(new Uint8Array(buffer.arrayBuffer, buffer.byteOffset, buffer.byteLength))
    ).toEqual([1, 2, 3, 4]);
  });
  test('encodeSync(v3) rejects unsupported chunk encodings', () => {
    const glb = {
      type: 'glTF',
      version: 3,
      header: {byteOffset: 0, byteLength: 0, hasBinChunk: false},
      json: {asset: {version: '2.1'}},
      jsonChunkIndex: 0,
      binChunks: [],
      chunks: [{type: 0x54534554, encoding: 1, arrayBuffer: new ArrayBuffer(0)}]
    };
    expect(() => GLBWriter.encodeSync(glb)).toThrow(/Unsupported GLB chunk encoding 1/);
  });
});

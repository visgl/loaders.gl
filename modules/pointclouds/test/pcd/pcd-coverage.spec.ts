import {parseInBatches} from '@loaders.gl/core';
import {PCDLoader} from '@loaders.gl/pointclouds/pcd';
import {expect, test} from 'vitest';
import {decompressLZF} from '../../src/pcd/lib/decompress-lzf';
import {getPCDSchema} from '../../src/pcd/lib/get-pcd-schema';
import {parsePCD, parsePCDHeader} from '../../src/pcd/lib/parse-pcd';

test('parsePCDHeader derives point counts and binary field offsets', () => {
  const header = parsePCDHeader(`
VERSION .7
FIELDS x y z intensity
SIZE 4 4 4 2
TYPE F F F U
WIDTH 2
HEIGHT 3
VIEWPOINT 0 0 0 1 0 0 0
DATA binary
`);

  expect(header.points).toBe(6);
  expect(header.count).toEqual([1, 1, 1, 1]);
  expect(header.offset).toEqual({x: 0, y: 4, z: 8, intensity: 12});
  expect(header.rowSize).toBe(14);
});

test('parsePCD decodes ASCII positions and normals into a point-list schema', () => {
  const data = new TextEncoder().encode(`
VERSION .7
FIELDS x y z normal_x normal_y normal_z
SIZE 4 4 4 4 4 4
TYPE F F F F F F
COUNT 1 1 1 1 1 1
WIDTH 2
HEIGHT 1
POINTS 2
DATA ascii
1 2 3 0 0 1
-1 4 5 1 0 0
`);
  const result = parsePCD(data.buffer);

  expect(Array.from(result.attributes.POSITION.value)).toEqual([1, 2, 3, -1, 4, 5]);
  expect(Array.from(result.attributes.NORMAL.value)).toEqual([0, 0, 1, 1, 0, 0]);
  expect(result.header.vertexCount).toBe(2);
  expect(result.schema.fields.map(field => field.name)).toEqual(['POSITION', 'NORMAL']);
  expect(result.schema.metadata?.topology).toBe('point-list');
});

test('getPCDSchema ignores component fields and preserves supplied metadata', () => {
  const schema = getPCDSchema(
    {
      offset: {x: 0, y: 1, z: 2, normal_x: 3, normal_y: 4, normal_z: 5, rgb: 6},
      fields: [],
      data: 'ascii'
    } as any,
    {source: 'fixture'}
  );

  expect(schema.fields.map(field => field.name)).toEqual(['POSITION', 'NORMAL', 'COLOR_0']);
  expect(schema.metadata).toEqual({source: 'fixture'});
});

test('parsePCD decodes binary point records', () => {
  const headerText = `
VERSION .7
FIELDS x y z
SIZE 4 4 4
TYPE F F F
COUNT 1 1 1
WIDTH 1
HEIGHT 1
POINTS 1
DATA binary
`;
  const headerBytes = new TextEncoder().encode(headerText);
  const buffer = new ArrayBuffer(headerBytes.length + 12);
  new Uint8Array(buffer).set(headerBytes);
  const view = new DataView(buffer);
  view.setFloat32(headerBytes.length, 1.5, true);
  view.setFloat32(headerBytes.length + 4, -2.5, true);
  view.setFloat32(headerBytes.length + 8, 3.5, true);

  const result = parsePCD(buffer);
  expect(Array.from(result.attributes.POSITION.value)).toEqual([1.5, -2.5, 3.5]);
  expect(result.header.vertexCount).toBe(1);
});

test('parsePCD decodes optional ASCII point attributes', () => {
  const packedColor = new Float32Array(new Uint8Array([30, 20, 10, 0]).buffer)[0];
  const data = new TextEncoder().encode(`
# optional attributes are commonly emitted by PCL
VERSION .7
FIELDS x y z rgb normal_x normal_y normal_z intensity label
SIZE 4 4 4 4 4 4 4 4 4
TYPE F F F F F F F F I
WIDTH 1
HEIGHT 1
DATA ascii
1 2 3 ${packedColor} 0 1 0 0.5 7
`);
  const result = parsePCD(data.buffer);

  expect(Array.from(result.attributes.POSITION.value)).toEqual([1, 2, 3]);
  expect(Array.from(result.attributes.NORMAL.value)).toEqual([0, 1, 0]);
  expect(Array.from(result.attributes.COLOR_0.value)).toEqual([10, 20, 30]);
});

test('parsePCD decodes ASCII colors that are written as integers', () => {
  const data = new TextEncoder().encode(`
VERSION 0.7
FIELDS x y z rgb
SIZE 4 4 4 4
TYPE F F F U
COUNT 1 1 1 1
WIDTH 2
HEIGHT 1
POINTS 2
DATA ascii
1 2 3 ${(10 << 16) | (20 << 8) | 30}
4 5 6 ${0xffc80a05}
`);
  const result = parsePCD(data.buffer);

  expect(Array.from(result.attributes.COLOR_0.value)).toEqual([10, 20, 30, 200, 10, 5]);
});

test('parsePCD decodes optional binary point attributes', () => {
  const headerText = `
VERSION .7
FIELDS x y z rgb normal_x normal_y normal_z intensity label
SIZE 4 4 4 4 4 4 4 4 4
TYPE F F F U F F F F I
COUNT 1 1 1 1 1 1 1 1 1
WIDTH 1
HEIGHT 1
POINTS 1
DATA binary
`;
  const headerBytes = new TextEncoder().encode(headerText);
  const buffer = new ArrayBuffer(headerBytes.length + 36);
  new Uint8Array(buffer).set(headerBytes);
  const view = new DataView(buffer, headerBytes.length);
  [1, 2, 3].forEach((value, index) => view.setFloat32(index * 4, value, true));
  new Uint8Array(buffer, headerBytes.length + 12, 4).set([30, 20, 10, 255]);
  [0, 1, 0].forEach((value, index) => view.setFloat32(16 + index * 4, value, true));
  view.setFloat32(28, 0.5, true);
  view.setInt32(32, 7, true);

  const result = parsePCD(buffer);
  expect(Array.from(result.attributes.POSITION.value)).toEqual([1, 2, 3]);
  expect(Array.from(result.attributes.NORMAL.value)).toEqual([0, 1, 0]);
  expect(Array.from(result.attributes.COLOR_0.value)).toEqual([10, 20, 30]);
});

test('PCD batches decode compressed attributes into one mesh batch', async () => {
  const headerText = `
VERSION .7
FIELDS x y z rgb normal_x normal_y normal_z intensity label
SIZE 4 4 4 4 4 4 4 4 4
TYPE F F F U F F F F I
COUNT 1 1 1 1 1 1 1 1 1
WIDTH 1
HEIGHT 1
POINTS 1
DATA binary_compressed
`;
  const headerBytes = new TextEncoder().encode(headerText);
  const decompressed = new Uint8Array(36);
  const view = new DataView(decompressed.buffer);
  [1, 2, 3].forEach((value, index) => view.setFloat32(index * 4, value, true));
  decompressed.set([30, 20, 10, 255], 12);
  [0, 1, 0].forEach((value, index) => view.setFloat32(16 + index * 4, value, true));
  view.setFloat32(28, 0.5, true);
  view.setInt32(32, 7, true);
  const compressed = new Uint8Array(38);
  compressed[0] = 31;
  compressed.set(decompressed.subarray(0, 32), 1);
  compressed[33] = 3;
  compressed.set(decompressed.subarray(32), 34);
  const buffer = new ArrayBuffer(headerBytes.length + 8 + compressed.length);
  new Uint8Array(buffer).set(headerBytes);
  const sizes = new DataView(buffer, headerBytes.length, 8);
  sizes.setUint32(0, compressed.length, true);
  sizes.setUint32(4, decompressed.length, true);
  new Uint8Array(buffer, headerBytes.length + 8).set(compressed);

  const iterator = await parseInBatches([buffer], PCDLoader, {
    core: {worker: false, batchSize: 1},
    pcd: {shape: 'mesh'}
  });
  const batches = [];
  for await (const batch of iterator) batches.push(batch);
  expect(batches).toHaveLength(1);
  const result = batches[0];
  expect(Array.from(result.attributes.POSITION.value)).toEqual([1, 2, 3]);
  expect(Array.from(result.attributes.NORMAL.value)).toEqual([0, 1, 0]);
  expect(Array.from(result.attributes.COLOR_0.value)).toEqual([10, 20, 30]);
});

test('parsePCD decodes compressed colors and normals after fields of other sizes', () => {
  const headerBytes = new TextEncoder().encode(`
VERSION .7
FIELDS x y z ring time rgb normal_x normal_y normal_z
SIZE 4 4 4 2 8 4 4 4 4
TYPE F F F U F U F F F
COUNT 1 1 1 1 1 1 1 1 1
WIDTH 2
HEIGHT 1
POINTS 2
DATA binary_compressed
`);
  // All values of a field are stored together: x, y, z, ring, time, rgb, normal_x, ...
  const decompressed = new Uint8Array(76);
  const view = new DataView(decompressed.buffer);
  [1, 4, 2, 5, 3, 6].forEach((value, index) => view.setFloat32(index * 4, value, true));
  [7, 8].forEach((value, index) => view.setUint16(24 + index * 2, value, true));
  [0.5, 1.5].forEach((value, index) => view.setFloat64(28 + index * 8, value, true));
  view.setUint32(44, (10 << 16) | (20 << 8) | 30, true);
  view.setUint32(48, (200 << 16) | (10 << 8) | 5, true);
  [1, 0, 0, 1, 0, 0].forEach((value, index) => view.setFloat32(52 + index * 4, value, true));
  // Literal LZF blocks of up to 32 bytes
  const compressed: number[] = [];
  for (let start = 0; start < decompressed.length; start += 32) {
    const block = decompressed.subarray(start, start + 32);
    compressed.push(block.length - 1, ...block);
  }
  const buffer = new ArrayBuffer(headerBytes.length + 8 + compressed.length);
  new Uint8Array(buffer).set(headerBytes);
  const sizes = new DataView(buffer, headerBytes.length, 8);
  sizes.setUint32(0, compressed.length, true);
  sizes.setUint32(4, decompressed.length, true);
  new Uint8Array(buffer, headerBytes.length + 8).set(compressed);

  const result = parsePCD(buffer);
  expect(Array.from(result.attributes.POSITION.value)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(Array.from(result.attributes.COLOR_0.value)).toEqual([10, 20, 30, 200, 10, 5]);
  expect(Array.from(result.attributes.NORMAL.value)).toEqual([1, 0, 0, 0, 1, 0]);
});

test('parsePCD rejects unsupported encodings and preserves unorganized bounds', () => {
  const unsupported = new TextEncoder().encode(`
VERSION .7
FIELDS x y z
SIZE 4 4 4
TYPE F F F
POINTS 0
DATA future
`);
  expect(() => parsePCD(unsupported.buffer)).toThrow('future files are not supported');
});

test('decompressLZF handles literal and back-reference blocks', () => {
  expect(Array.from(decompressLZF(new Uint8Array([2, 97, 98, 99]), 3))).toEqual([97, 98, 99]);
  expect(Array.from(decompressLZF(new Uint8Array([2, 97, 98, 99, 32, 2]), 6))).toEqual([
    97, 98, 99, 97, 98, 99
  ]);
  expect(() => decompressLZF(new Uint8Array([2, 97]), 3)).toThrow('Invalid compressed data');
  expect(() => decompressLZF(new Uint8Array([32, 2]), 3)).toThrow('Invalid compressed data');
});

test('LZF expands extended overlapping back-references', () => {
  expect(decompressLZF(new Uint8Array([0, 97, 224, 2, 0]), 12)).toEqual(
    new Uint8Array(12).fill(97)
  );
});

test.each([
  [[2, 97, 98, 99], 2, 'Output buffer is not large enough'],
  [[0, 97, 32, 0], 3, 'Output buffer is not large enough'],
  [[0, 97, 224], 12, 'Invalid compressed data'],
  [[0, 97, 224, 0], 12, 'Invalid compressed data']
] as const)('LZF rejects truncated or overflowing input %j', (bytes, length, message) => {
  expect(() => decompressLZF(new Uint8Array(bytes), length)).toThrow(message);
});

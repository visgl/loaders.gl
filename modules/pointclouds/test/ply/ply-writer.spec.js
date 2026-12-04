import {expect, test} from 'vitest';
import {validateWriter, validateMeshCategoryData} from 'test/common/conformance';
import {PLYLoader} from '@loaders.gl/pointclouds/ply';
import {PLYWriter} from '@loaders.gl/pointclouds/ply/bundled';
import {encode, parse} from '@loaders.gl/core';
import {convertMeshToArrowTable, deduceMeshSchema} from '@loaders.gl/core/schema-utils';
const attributes = {
  POSITION: {value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), size: 3},
  NORMAL: {value: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), size: 3},
  TEXCOORD_0: {value: new Float32Array([0, 0, 1, 0, 0, 1]), size: 2},
  COLOR_0: {value: new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 255]), size: 3, normalized: true}
};
const mesh = {
  attributes,
  indices: {value: new Uint32Array([0, 1, 2]), size: 1},
  topology: 'triangle-list',
  mode: 4,
  schema: deduceMeshSchema(attributes, {topology: 'triangle-list', mode: '4'})
};
test('PLYWriter#writer conformance', () => {
  validateWriter(PLYWriter, 'PLYWriter');
});
test('PLYWriter#encode plain and Arrow mesh data', async () => {
  const arrayBuffer = await encode(mesh, PLYWriter);
  const data = await parse(arrayBuffer, PLYLoader, {
    core: {worker: false},
    ply: {shape: 'mesh'}
  });
  validateMeshCategoryData(data);
  expect(data.mode, 'mode is TRIANGLES (4)').toBe(4);
  expect(data.attributes.POSITION.value.length, 'POSITION attribute roundtripped').toBe(9);
  expect(data.indices.value.length, 'indices roundtripped').toBe(3);
  const arrowTable = convertMeshToArrowTable(mesh);
  const arrowArrayBuffer = await encode(arrowTable, PLYWriter);
  const arrowData = await parse(arrowArrayBuffer, PLYLoader, {
    core: {worker: false},
    ply: {shape: 'mesh'}
  });
  validateMeshCategoryData(arrowData);
  expect(arrowData.attributes.POSITION.value.length, 'Arrow POSITION attribute roundtripped').toBe(
    9
  );
});

test('PLYWriter#binary Arrow vertices, custom Gaussian scalars and triangle indices', async () => {
  const splatAttributes = {
    ...attributes,
    scale_0: {value: new Float32Array([-1.25, 0, 2.5]), size: 1}
  };
  const input = {...mesh, attributes: splatAttributes, schema: deduceMeshSchema(splatAttributes)};
  const buffer = await encode(convertMeshToArrowTable(input), PLYWriter, {
    ply: {format: 'binary_little_endian'}
  });
  expect(new TextDecoder().decode(buffer.slice(0, 40))).toContain(
    'format binary_little_endian 1.0'
  );
  const result = await parse(buffer, PLYLoader, {core: {worker: false}, ply: {shape: 'mesh'}});
  expect(Array.from(result.attributes.scale_0.value)).toEqual([-1.25, 0, 2.5]);
  expect(Array.from(result.indices.value)).toEqual([0, 1, 2]);
  expect(Array.from(result.attributes.POSITION.value)).toEqual(
    Array.from(attributes.POSITION.value)
  );
});

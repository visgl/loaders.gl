import {expect, test} from 'vitest';
import {validateWriter, validateMeshCategoryData} from 'test/common/conformance';
import {PCDLoader} from '@loaders.gl/pointclouds/pcd';
import {PCDWriter} from '@loaders.gl/pointclouds/pcd/bundled';
import {encode, parse} from '@loaders.gl/core';
import {convertMeshToArrowTable, deduceMeshSchema} from '@loaders.gl/core/schema-utils';
const attributes = {
  POSITION: {value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 1]), size: 3},
  NORMAL: {value: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), size: 3}
};
const mesh = {
  attributes,
  topology: 'point-list' as const,
  mode: 0,
  schema: deduceMeshSchema(attributes, {topology: 'point-list', mode: '0'})
};
test('PCDWriter#writer conformance', () => {
  validateWriter(PCDWriter, 'PCDWriter');
});
test('PCDWriter#encode plain and Arrow mesh data', async () => {
  const arrayBuffer = await encode(mesh, PCDWriter);
  const data = await parse(arrayBuffer, PCDLoader, {
    core: {worker: false},
    pcd: {shape: 'mesh'}
  });
  validateMeshCategoryData(data);
  expect(data.mode, 'mode is POINTS (0)').toBe(0);
  expect(data.attributes.POSITION.value.length, 'POSITION attribute roundtripped').toBe(9);
  const arrowTable = convertMeshToArrowTable(mesh);
  const arrowArrayBuffer = await encode(arrowTable, PCDWriter);
  const arrowData = await parse(arrowArrayBuffer, PCDLoader, {
    core: {worker: false},
    pcd: {shape: 'mesh'}
  });
  validateMeshCategoryData(arrowData);
  expect(arrowData.attributes.POSITION.value.length, 'Arrow POSITION attribute roundtripped').toBe(
    9
  );
});
test('PCDWriter#encode packs colors with red in the highest byte', async () => {
  const colorMesh = {
    ...mesh,
    attributes: {
      POSITION: {value: new Float32Array([0, 0, 0]), size: 3},
      COLOR_0: {value: new Uint8Array([200, 20, 5]), size: 3}
    }
  };
  const arrayBuffer = await encode(colorMesh, PCDWriter);
  const lastRow = new TextDecoder().decode(arrayBuffer).trim().split('\n').pop() || '';
  const rgb = new Uint32Array(new Float32Array([Number(lastRow.split(' ')[3])]).buffer)[0];
  expect(rgb).toBe((200 << 16) | (20 << 8) | 5);
  const data = await parse(arrayBuffer, PCDLoader, {core: {worker: false}, pcd: {shape: 'mesh'}});
  expect(Array.from(data.attributes.COLOR_0.value)).toEqual([200, 20, 5]);
});

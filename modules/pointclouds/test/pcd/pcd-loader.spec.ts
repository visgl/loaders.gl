import {expect, test} from 'vitest';
import {validateLoader, validateMeshCategoryData} from 'test/common/conformance';
import {validateArrowTableSchema} from '@math.gl/core/arrow';
import {meshArrowSchema} from '@loaders.gl/core/schema';
import {canParseWithWorker} from '@loaders.gl/core/loader-utils';
import {PCDLoader} from '@loaders.gl/pointclouds/pcd';
import {setLoaderOptions, fetchFile, parse, load, parseInBatches} from '@loaders.gl/core';
const PCD_ASCII_URL = '@loaders.gl/pointclouds/pcd/test/data/simple-ascii.pcd';
const PCD_BINARY_URL = '@loaders.gl/pointclouds/pcd/test/data/Zaghetto.pcd';
setLoaderOptions({core: {_workerType: 'test'}});
function createBinaryArrayBufferWithCountedField(): ArrayBuffer {
  const headerText = [
    '# .PCD v0.7 - Point Cloud Data file format',
    'VERSION .7',
    'FIELDS padding x y z',
    'SIZE 4 4 4 4',
    'TYPE F F F F',
    'COUNT 2 1 1 1',
    'WIDTH 2',
    'HEIGHT 1',
    'VIEWPOINT 0 0 0 1 0 0 0',
    'POINTS 2',
    'DATA binary',
    ''
  ].join('\n');
  const headerBytes = new TextEncoder().encode(headerText);
  const pointCount = 2;
  const rowByteSize = 20;
  const binaryData = new ArrayBuffer(pointCount * rowByteSize);
  const binaryDataView = new DataView(binaryData);
  const littleEndian = true;
  const positionValues = [
    {padding: [10, 20], position: [1, 2, 3]},
    {padding: [30, 40], position: [4, 5, 6]}
  ];
  for (let pointIndex = 0; pointIndex < positionValues.length; pointIndex++) {
    const rowOffset = pointIndex * rowByteSize;
    const pointValues = positionValues[pointIndex];
    binaryDataView.setFloat32(rowOffset + 0, pointValues.padding[0], littleEndian);
    binaryDataView.setFloat32(rowOffset + 4, pointValues.padding[1], littleEndian);
    binaryDataView.setFloat32(rowOffset + 8, pointValues.position[0], littleEndian);
    binaryDataView.setFloat32(rowOffset + 12, pointValues.position[1], littleEndian);
    binaryDataView.setFloat32(rowOffset + 16, pointValues.position[2], littleEndian);
  }
  const pcdArrayBuffer = new ArrayBuffer(headerBytes.length + binaryData.byteLength);
  const pcdBytes = new Uint8Array(pcdArrayBuffer);
  pcdBytes.set(headerBytes, 0);
  pcdBytes.set(new Uint8Array(binaryData), headerBytes.length);
  return pcdArrayBuffer;
}
test('PCDLoader#loader conformance', () => {
  validateLoader(PCDLoader, 'PCDLoader');
});
test('PCDLoader#parse(text)', async () => {
  const data = await parse(fetchFile(PCD_ASCII_URL), PCDLoader, {
    core: {worker: false},
    pcd: {shape: 'mesh'}
  });
  validateMeshCategoryData(data);
  expect(Object.keys(data.schema.fields).length, 'schema field count is correct').toBe(2);
  expect(data.schema.metadata.mode, 'schema metadata is correct').toBe('0');
  expect(data.schema.metadata.topology, 'schema metadata is correct').toBe('point-list');
  expect(data.schema.metadata.boundingBox, 'schema metadata is correct').toBeTruthy();
  const positionField = data.schema.fields.find(field => field.name === 'POSITION');
  // @ts-expect-error
  expect(positionField?.type?.listSize, 'schema size correct').toBe(3);
  // @ts-expect-error
  expect(positionField?.type?.children[0]?.type, 'schema type correct').toBe('float32');
  // t.equal(positionField.type.valueType.precision, 32, 'schema type correct');
  const colorField = data.schema.fields.find(field => field.name === 'COLOR_0');
  // @ts-expect-error
  expect(colorField?.type?.listSize, 'schema size correct').toBe(3);
  // @ts-expect-error
  expect(colorField?.type?.children[0]?.type, 'schema type correct').toBe('uint8');
  // t.equal(colorField.type.valueType.bitWidth, 8, 'schema type correct');
  // t.equal(colorField.type.valueType.isSigned, false, 'schema type correct');
  expect(data.mode, 'mode is POINTS (0)').toBe(0);
  expect(data.indices, 'INDICES attribute was not found').toBeFalsy();
  expect(data.attributes.POSITION.value.length, 'POSITION attribute was found').toBe(639);
  expect(data.attributes.COLOR_0.value.length, 'COLOR attribute was found').toBe(639);
});
test('PCDLoader#parse defaults to Arrow table', async () => {
  const arrowTable = await parse(fetchFile(PCD_ASCII_URL), PCDLoader, {
    core: {worker: false}
  });
  expect(arrowTable).toHaveProperty('numRows');
  validateArrowTableSchema(arrowTable, meshArrowSchema, {
    schemaName: 'PCDLoader default table'
  });
});
test.each([
  ['intensity', 'F', 0.5],
  ['label', 'I', -7]
] as const)('PCDLoader reads binary %s without rgb', async (field, type, value) => {
  const header = new TextEncoder().encode(`VERSION .7
FIELDS x y z ${field}
SIZE 4 4 4 4
TYPE F F F ${type}
WIDTH 1
HEIGHT 1
POINTS 1
DATA binary
`);
  const bytes = new Uint8Array(header.length + 16);
  bytes.set(header);
  const point = new DataView(bytes.buffer, header.length);
  if (type === 'F') {
    point.setFloat32(12, value, true);
  } else {
    point.setInt32(12, value, true);
  }

  const table = await parse(bytes.buffer, PCDLoader, {core: {worker: false}});
  expect(table.numRows).toBe(1);
  expect(table.getChild(field)?.get(0)).toBe(value);
  expect(table.getChild('COLOR_0')).toBeNull();
});
test('PCDLoader#Arrow output supports workers', () => {
  expect(canParseWithWorker(PCDLoader, {core: {worker: true}, pcd: {shape: 'arrow'}})).toBe(true);
});
test('PCDLoader#parse(shape: arrow)', async () => {
  const arrowTable = await parse(fetchFile(PCD_ASCII_URL), PCDLoader, {
    core: {worker: false},
    pcd: {shape: 'arrow'}
  });
  validateArrowTableSchema(arrowTable, meshArrowSchema, {
    schemaName: 'PCDLoader Mesh table'
  });
  const data = arrowTable;
  expect(data.schema.fields.length, 'schema field count is correct').toBe(2);
  expect(data.schema.metadata.get('topology'), 'schema metadata is correct').toBe('point-list');
  expect(data.schema.metadata.get('boundingBox'), 'schema metadata is correct').toBeTruthy();
  expect(data.numRows, 'table has 213 points').toBe(639 / 3);
  const positionField = arrowTable.schema?.fields.find(field => field.name === 'POSITION');
  // @ts-expect-error
  expect(positionField?.type?.listSize, 'position column size correct').toBe(3);
  // @ts-expect-error
  expect(positionField?.type?.children[0]?.type, 'position column type correct').toMatchObject({
    precision: 1
  });
  const colorField = arrowTable.schema?.fields.find(field => field.name === 'COLOR_0');
  // @ts-expect-error
  expect(colorField?.type?.listSize, 'color column size correct').toBe(3);
  // @ts-expect-error
  expect(colorField?.type?.children[0]?.type, 'color column type correct').toMatchObject({
    bitWidth: 8,
    isSigned: false
  });
});
test('PCDLoader#parseInBatches(ascii, arrow)', async () => {
  const response = await fetchFile(PCD_ASCII_URL);
  const batches = await parseInBatches(response, PCDLoader, {
    core: {worker: false, batchSize: 100},
    pcd: {shape: 'arrow'}
  });
  const batchRowCounts: number[] = [];
  for await (const batch of batches) {
    expect(batch).toHaveProperty('numRows');
    expect(batch.getChild('POSITION'), 'batch includes POSITION column').toBeTruthy();
    batchRowCounts.push(batch.numRows);
  }
  expect(batchRowCounts, 'emits requested ASCII PCD Arrow batches').toEqual([100, 100, 13]);
});
test('PCDLoader#parse(binary)', async () => {
  const data = await parse(fetchFile(PCD_BINARY_URL), PCDLoader, {
    core: {worker: false},
    pcd: {shape: 'mesh'}
  });
  validateMeshCategoryData(data);
  expect(data.mode, 'mode is POINTS (0)').toBe(0);
  expect(data.indices, 'indices were not preset').toBeFalsy();
  expect(data.attributes.COLOR_0, 'COLOR_0 attribute was not preset').toBeFalsy();
  expect(data.attributes.NORMAL, 'NORMAL attribute was not preset').toBeFalsy();
  expect(data.attributes.POSITION.value.length, 'POSITION attribute was found').toBe(179250);
});
test('PCDLoader#parse(binary with counted fields)', async () => {
  const binaryArrayBuffer = createBinaryArrayBufferWithCountedField();
  const data = await parse(binaryArrayBuffer, PCDLoader, {
    core: {worker: false},
    pcd: {shape: 'mesh'}
  });
  validateMeshCategoryData(data);
  expect(data.loaderData.rowSize, 'row size accounts for count values').toBe(20);
  expect(data.loaderData.offset.x, 'offset for x accounts for count values').toBe(8);
  expect(data.loaderData.offset.y, 'offset for y accounts for count values').toBe(12);
  expect(data.loaderData.offset.z, 'offset for z accounts for count values').toBe(16);
  expect(Array.from(data.attributes.POSITION.value), 'positions read correctly').toEqual([
    1, 2, 3, 4, 5, 6
  ]);
});
test('PCDLoader#parseInBatches(binary with counted fields, arrow)', async () => {
  const binaryArrayBuffer = createBinaryArrayBufferWithCountedField();
  const batches = await parseInBatches([binaryArrayBuffer], PCDLoader, {
    core: {worker: false, batchSize: 1},
    pcd: {shape: 'arrow'}
  });
  const positions: number[] = [];
  const batchRowCounts: number[] = [];
  for await (const batch of batches) {
    expect(batch).toHaveProperty('numRows');
    batchRowCounts.push(batch.numRows);
    const positionColumn = batch.getChild('POSITION');
    positions.push(...Array.from(positionColumn.get(0)));
  }
  expect(batchRowCounts, 'emits requested binary PCD Arrow batches').toEqual([1, 1]);
  expect(positions, 'positions read correctly across batches').toEqual([1, 2, 3, 4, 5, 6]);
});
test('PCDLoader#parse(binary)', async () => {
  if (typeof Worker === 'undefined') {
    console.log('Worker is not usable in non-browser environments');
    return;
  }
  const data = await load(PCD_BINARY_URL, PCDLoader, {pcd: {shape: 'mesh'}});
  validateMeshCategoryData(data);
  expect(data.mode, 'mode is POINTS (0)').toBe(0);
  expect(data.indices, 'indices were not preset').toBeFalsy();
  expect(data.attributes.COLOR_0, 'COLOR_0 attribute was not preset').toBeFalsy();
  expect(data.attributes.NORMAL, 'NORMAL attribute was not preset').toBeFalsy();
  expect(data.attributes.POSITION.value.length, 'POSITION attribute was found').toBe(179250);
});

test('PCD parser subpath and batches honor point counts derived from dimensions', async () => {
  const input = new TextEncoder().encode(
    'VERSION .7\nFIELDS x y z\nSIZE 4 4 4\nTYPE F F F\nWIDTH 2\nHEIGHT 1\nDATA ascii\n1 2 3\n4 5 6\n'
  );
  const parser = await PCDLoader.preload();
  const mesh = parser.parseSync(input.buffer, {pcd: {shape: 'mesh'}});
  expect(Array.from(mesh.attributes.POSITION.value)).toEqual([1, 2, 3, 4, 5, 6]);
  const iterator = await parseInBatches([input], PCDLoader, {
    core: {worker: false, batchSize: 1},
    pcd: {shape: 'arrow'}
  });
  const batches = [];
  for await (const batch of iterator) batches.push(batch);
  expect(batches.map(batch => batch.numRows)).toEqual([1, 1]);
  expect(
    batches.map(batch => JSON.parse(batch.schema.metadata.get('loaders.gl.pcd.header')!).points)
  ).toEqual([1, 1]);
  expect(batches.map(batch => Array.from(batch.getChild('POSITION')!.get(0)))).toEqual([
    [1, 2, 3],
    [4, 5, 6]
  ]);
});

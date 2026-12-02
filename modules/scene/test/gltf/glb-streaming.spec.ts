// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {RecordBatch, Table} from 'apache-arrow';
import {afterEach, expect, test, vi} from 'vitest';
import {load, loadInBatches, parse, parseInBatches, parseSync} from '@loaders.gl/core';
import {destroyWorkerTasks} from '@loaders.gl/core/worker-utils';
import {
  GLB_JSON_METADATA_KEY,
  getGLBJSONBytes,
  GLBLoader,
  type GLBBufferViewBatch,
  type GLBChunkBatch
} from '@loaders.gl/scene/glb';
import {GLBLoaderWithParser} from '@loaders.gl/scene/glb/parser';
import {GLBSource, GLBWriter} from '@loaders.gl/scene/glb/bundled';
import {createGLBV1} from './test-utils/create-glb-v1';
import {createGLBV3} from './test-utils/create-glb-v3';

afterEach(() => destroyWorkerTasks());

const JSON_TYPE = 0x4e4f534a;
const BIN_TYPE = 0x004e4942;

const document = {
  asset: {version: '2.0'},
  buffers: [{byteLength: 12}, {uri: 'other.bin', byteLength: 4}],
  bufferViews: [
    {buffer: 0, byteOffset: 2, byteLength: 4},
    {buffer: 0, byteLength: 2},
    {buffer: 1, byteLength: 4},
    {buffer: 0, byteOffset: 1, byteLength: 5}
  ],
  images: [{uri: 'logo.png'}, {bufferView: 0, mimeType: 'image/png'}]
};

/** Makes the GLB prefix through JSON, with a declared binary payload. */
function makeJSONPrefix(
  binaryByteLength = 12,
  manifest: object = document
): Uint8Array<ArrayBuffer> {
  const json = new TextEncoder().encode(JSON.stringify(manifest));
  const paddedLength = Math.ceil(json.length / 4) * 4;
  const prefix = new Uint8Array(20 + paddedLength);
  const header = new DataView(prefix.buffer);
  header.setUint32(0, 0x676c5446);
  header.setUint32(4, 2, true);
  header.setUint32(8, prefix.length + 8 + binaryByteLength, true);
  header.setUint32(12, paddedLength, true);
  header.setUint32(16, JSON_TYPE, true);
  prefix.fill(0x20, 20);
  prefix.set(json, 20);
  return prefix;
}

/** Makes a chunk header with an optional initial segment of payload. */
function makeChunkPrefix(type: number, length: number, initialData: number[]): Uint8Array {
  const bytes = new Uint8Array(8 + initialData.length);
  const header = new DataView(bytes.buffer);
  header.setUint32(0, length, true);
  header.setUint32(4, type, true);
  bytes.set(initialData, 8);
  return bytes;
}

/** Retrieves one Arrow payload row from the public batch API. */
async function readChunk(iterator: AsyncIterator<unknown>) {
  const next = await iterator.next();
  expect(next.done).toBe(false);
  expect(next.value).toBeInstanceOf(RecordBatch);
  const batch = next.value as GLBChunkBatch;
  expect(batch.numRows).toBe(1);
  return {
    type: batch.getChild('chunkType')!.get(0),
    index: batch.getChild('chunkIndex')!.get(0),
    offset: Number(batch.getChild('chunkOffset')!.get(0)),
    length: Number(batch.getChild('chunkByteLength')!.get(0)),
    data: batch.getChild('chunkData')!.get(0)!
  };
}

/** Retrieves the early schema and its JSON before any view data arrives. */
async function readBufferViewManifest(iterator: AsyncIterator<unknown>) {
  const {done, value} = await iterator.next();
  expect(done).toBe(false);
  expect(value).toBeInstanceOf(RecordBatch);
  const batch = value as GLBBufferViewBatch;
  expect(batch.numRows).toBe(0);
  return JSON.parse(batch.schema.metadata.get(GLB_JSON_METADATA_KEY)!);
}

/** Retrieves complete embedded view rows from the public batch API. */
async function readBufferViews(iterator: AsyncIterator<unknown>) {
  const next = await iterator.next();
  expect(next.done).toBe(false);
  expect(next.value).toBeInstanceOf(RecordBatch);
  const batch = next.value as GLBBufferViewBatch;
  const indices = batch.getChild('bufferViewIndex')!;
  const data = batch.getChild('data')!;
  return Array.from({length: batch.numRows}, (_, index) => ({
    index: indices.get(index),
    data: data.get(index)!
  }));
}

test('GLBLoader yields complete bufferViews as their BIN ranges arrive', async () => {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(streamController) {
      controller = streamController;
    }
  });
  const fetch = vi.fn(async (url: string) =>
    url.endsWith('model.glb')
      ? new Response(body, {headers: {'content-type': 'model/gltf-binary'}})
      : new Response('external image bytes')
  );
  const url = 'https://example.invalid/assets/model.glb';
  const batches = await loadInBatches(url, GLBLoader, {
    core: {fetch},
    glb: {layout: 'buffer-views'}
  });
  const iterator = batches[Symbol.asyncIterator]();

  const prefix = makeJSONPrefix();
  controller.enqueue(prefix.subarray(0, 3));
  controller.enqueue(prefix.subarray(3, 17));
  controller.enqueue(prefix.subarray(17));
  const manifest: typeof document = await readBufferViewManifest(iterator);
  expect(manifest).toEqual(document);
  const externalImageURL = new URL(manifest.images[0].uri!, url).href;
  const externalImage = fetch(externalImageURL);
  expect(fetch).toHaveBeenLastCalledWith(externalImageURL);

  const binaryPrefix = makeChunkPrefix(BIN_TYPE, 12, [0, 1, 2, 3]);
  controller.enqueue(binaryPrefix.subarray(0, 6));
  controller.enqueue(binaryPrefix.subarray(6));
  // Index 1 finishes before index 0 and can be emitted immediately.
  expect(await readBufferViews(iterator)).toEqual([{index: 1, data: Uint8Array.of(0, 1)}]);

  // These overlapping views span two slices. Later BIN bytes are still withheld.
  controller.enqueue(Uint8Array.of(4, 5, 6, 7));
  expect(await readBufferViews(iterator)).toEqual([
    {index: manifest.images[1].bufferView, data: Uint8Array.of(2, 3, 4, 5)},
    {index: 3, data: Uint8Array.of(1, 2, 3, 4, 5)}
  ]);
  expect(await (await externalImage).text()).toBe('external image bytes');

  controller.enqueue(Uint8Array.of(8, 9, 10, 11));
  controller.close();
  expect((await iterator.next()).done).toBe(true);
});

test('GLBLoader cancels unread input when a consumer stops after JSON', async () => {
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(makeJSONPrefix());
    },
    cancel
  });
  const batches = await parseInBatches(body, GLBLoader);
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  await iterator.return!();
  expect(cancel).toHaveBeenCalledOnce();
  expect(body.locked).toBe(false);
});

test('GLBLoader rejects a truncated BIN after yielding available bytes', async () => {
  const input = [makeJSONPrefix(), makeChunkPrefix(BIN_TYPE, 12, [0, 1, 2, 3])];
  const batches = await parseInBatches(input, GLBLoader);
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  expect((await readChunk(iterator)).data).toEqual(Uint8Array.of(0, 1, 2, 3));
  await expect(iterator.next()).rejects.toThrow('Unexpected end of GLB stream');
});

test('GLBLoader returns raw JSON bytes without decoding by default', () => {
  const prefix = makeJSONPrefix(0);
  new DataView(prefix.buffer).setUint32(8, prefix.length, true);
  prefix[20] = 0xff;
  const table = parseSync(prefix.buffer, GLBLoaderWithParser);
  expect(table).toBeInstanceOf(Table);
  expect(table.numRows).toBe(1);
  const payload = getGLBJSONBytes(table)!;
  expect(payload).toEqual(prefix.subarray(20));
  expect(payload.buffer).toBe(prefix.buffer);
});

test('GLBLoader bounds binary slices and preserves unsigned chunk types and offsets', async () => {
  const binaryLength = 64 * 1024 + 4;
  const prefix = makeJSONPrefix(binaryLength);
  const customType = 0xf0000000;
  const customChunk = makeChunkPrefix(customType, 0, []);
  new DataView(prefix.buffer).setUint32(
    8,
    prefix.length + 8 + binaryLength + customChunk.length,
    true
  );
  const binaryChunk = makeChunkPrefix(BIN_TYPE, binaryLength, []);
  const binary = new Uint8Array(binaryLength);
  const input = [Uint8Array.of(1, 2, 3), prefix, binaryChunk, binary, customChunk];
  const batches = await parseInBatches(input, GLBLoader, {
    glb: {byteOffset: 3}
  });
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  expect((await readChunk(iterator)).data.byteLength).toBe(64 * 1024);
  expect(await readChunk(iterator)).toMatchObject({
    type: BIN_TYPE,
    index: 1,
    offset: 64 * 1024,
    length: binaryLength,
    data: new Uint8Array(4)
  });
  expect(await readChunk(iterator)).toEqual({
    type: customType,
    index: 2,
    offset: 0,
    length: 0,
    data: new Uint8Array()
  });
  expect((await iterator.next()).done).toBe(true);
});

test.each([
  {offset: 4, value: 4, error: 'requires GLB version 1, 2 or 3'},
  {offset: 8, value: 12, error: 'Invalid GLB file length'},
  {offset: 12, value: 5, error: 'Invalid GLB chunk length'},
  {offset: 16, value: BIN_TYPE, error: 'JSON must appear exactly once as the first chunk'}
])('GLBLoader rejects invalid streaming headers at byte $offset', async ({
  offset,
  value,
  error
}) => {
  const prefix = makeJSONPrefix();
  new DataView(prefix.buffer).setUint32(offset, value, true);
  const batches = await parseInBatches([prefix], GLBLoader);
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  await expect(iterator.next()).rejects.toThrow(error);
});

test('GLBLoader returns the manifest for a URI-backed buffer without BIN', async () => {
  const prefix = makeJSONPrefix(0, {
    ...document,
    buffers: [{uri: 'external.bin', byteLength: 4}],
    bufferViews: [{buffer: 0, byteLength: 4}]
  });
  new DataView(prefix.buffer).setUint32(8, prefix.length, true);
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {layout: 'buffer-views'}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  await readBufferViewManifest(iterator);
  expect((await iterator.next()).done).toBe(true);
});

test('GLBLoader rejects a bufferView that points into BIN padding', async () => {
  const prefix = makeJSONPrefix(12, {
    ...document,
    buffers: [{byteLength: 9}],
    bufferViews: [{buffer: 0, byteOffset: 8, byteLength: 2}]
  });
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {layout: 'buffer-views'}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  await expect(iterator.next()).rejects.toThrow('Invalid GLB bufferView 0 byte range');
});

test('GLBLoader rejects an embedded view when BIN is missing', async () => {
  const prefix = makeJSONPrefix();
  new DataView(prefix.buffer).setUint32(8, prefix.length, true);
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {layout: 'buffer-views'}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  await readBufferViewManifest(iterator);
  await expect(iterator.next()).rejects.toThrow(
    'GLB ended before its embedded bufferViews were available'
  );
});

test('GLBLoader splits completed views when their combined payload exceeds the batch budget', async () => {
  const length = 512 * 1024 + 4;
  const prefix = makeJSONPrefix(length, {
    ...document,
    buffers: [{byteLength: length}],
    bufferViews: [
      {buffer: 0, byteLength: length},
      {buffer: 0, byteLength: length}
    ]
  });
  const binary = new Uint8Array(length);
  binary[length - 1] = 42;
  const input = [prefix, makeChunkPrefix(BIN_TYPE, length, []), binary];
  const batches = await parseInBatches(input, GLBLoader, {glb: {layout: 'buffer-views'}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  await readBufferViewManifest(iterator);

  for (const index of [0, 1]) {
    const rows = await readBufferViews(iterator);
    expect(rows).toHaveLength(1);
    expect(rows[0].index).toBe(index);
    expect(rows[0].data.byteLength).toBe(length);
    expect(rows[0].data[length - 1]).toBe(42);
  }
  expect((await iterator.next()).done).toBe(true);
});

test('GLBLoader loads an Arrow table of only embedded views with the JSON in schema metadata', async () => {
  const prefix = makeJSONPrefix();
  const bin = makeChunkPrefix(BIN_TYPE, 12, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const bytes = new Uint8Array(prefix.length + bin.length);
  bytes.set(prefix);
  bytes.set(bin, prefix.length);

  const bytesForSync = bytes.buffer.slice(0);
  const table = await load(bytes.buffer, GLBLoader, {glb: {layout: 'buffer-views'}});
  expect(table).toBeInstanceOf(Table);
  expect(table.numRows).toBe(3);
  expect(JSON.parse(table.schema.metadata.get(GLB_JSON_METADATA_KEY)!)).toEqual(document);
  expect(Array.from(table.getChild('bufferViewIndex')!)).toEqual([0, 1, 3]);
  expect(Array.from(table.getChild('data')!)).toEqual([
    Uint8Array.of(2, 3, 4, 5),
    Uint8Array.of(0, 1),
    Uint8Array.of(1, 2, 3, 4, 5)
  ]);

  const synchronous = parseSync(bytesForSync, GLBLoaderWithParser, {glb: {layout: 'buffer-views'}});
  expect(synchronous.numRows).toBe(table.numRows);
  expect(synchronous.schema.metadata).toEqual(table.schema.metadata);
});

test('GLBLoader keeps view columns and manifest metadata in an empty atomic table', () => {
  const prefix = makeJSONPrefix(0, {
    ...document,
    buffers: [{uri: 'external.bin', byteLength: 4}],
    bufferViews: [{buffer: 0, byteLength: 4}]
  });
  new DataView(prefix.buffer).setUint32(8, prefix.length, true);

  const table = parseSync(prefix.buffer, GLBLoaderWithParser, {glb: {layout: 'buffer-views'}});
  expect(table.numRows).toBe(0);
  expect(table.schema.fields.map(field => field.name)).toEqual(['bufferViewIndex', 'data']);
  expect(JSON.parse(table.schema.metadata.get(GLB_JSON_METADATA_KEY)!).buffers[0].uri).toBe(
    'external.bin'
  );
});

test.each([
  {version: 1, fixture: createGLBV1({asset: {version: '1.0'}}, Uint8Array.of(1, 2, 3))},
  {version: 3, fixture: createGLBV3({asset: {version: '2.1'}}, [Uint8Array.of(1, 2, 3, 4)])}
])('GLBLoader streams raw GLB v$version chunks as Arrow', async ({fixture, version}) => {
  const input = new Uint8Array(fixture);
  const fragments = [new DataView(fixture, 0, 10), input.subarray(10)];
  const batches = await parseInBatches(fragments, GLBLoader);
  const iterator = batches[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  expect(await readChunk(iterator)).toMatchObject({
    type: BIN_TYPE,
    index: 1,
    data: version === 1 ? Uint8Array.of(1, 2, 3) : Uint8Array.of(1, 2, 3, 4)
  });
  expect((await iterator.next()).done).toBe(true);
});

test.each([
  0, 5
])('GLB v3 readers agree on unpadded payloads at input offset %s', async byteOffset => {
  const custom = Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9);
  const binary = Uint8Array.of(21, 22, 23, 24, 25);
  const fixture = createGLBV3(
    {asset: {version: '2.1'}, buffers: [{chunk: 2, byteLength: 5}]},
    [binary],
    [{type: 0, data: custom}]
  );
  const embedded = new Uint8Array(byteOffset + fixture.byteLength);
  embedded.set(new Uint8Array(fixture), byteOffset);
  const options = {glb: {byteOffset}};

  const table = parseSync(embedded.buffer, GLBLoaderWithParser, options);
  expect(table.schema.metadata.get('glb.jsonChunkIndex')).toBe('1');
  expect(table.getChild('chunkType')!.get(0)).toBe(0);
  expect(table.getChild('chunkData')!.get(0)).toEqual(custom);
  expect(table.getChild('chunkData')!.get(2)).toEqual(binary);

  const input = [embedded.subarray(0, byteOffset + 57), embedded.subarray(byteOffset + 57)];
  const batches = await parseInBatches(input, GLBLoader, options);
  const iterator = batches[Symbol.asyncIterator]();
  expect(await readChunk(iterator)).toMatchObject({index: 0, type: 0, length: 9, data: custom});
  expect(await readChunk(iterator)).toMatchObject({index: 1, type: JSON_TYPE});
  expect(await readChunk(iterator)).toMatchObject({index: 2, length: 5, data: binary});
  expect((await iterator.next()).done).toBe(true);

  const source = await GLBSource.open(new Blob([fixture]));
  expect(source.jsonChunkIndex).toBe(1);
  expect(source.chunks[1].byteOffset).toBe(64);
  expect(new Uint8Array(await source.readChunk(2))).toEqual(binary);
});

test.each([
  false,
  true
])('GLB v3 emits views across chunks before and after the manifest with worker=%s', async worker => {
  const manifest = {
    asset: {version: '2.1'},
    buffers: [
      {chunk: 2, byteLength: 5},
      {chunk: 0, byteLength: 9}
    ],
    bufferViews: [
      {buffer: 0, byteOffset: 1, byteLength: 2},
      {buffer: 1, byteOffset: 2, byteLength: 3}
    ]
  };
  const fixture = createGLBV3(
    manifest,
    [Uint8Array.of(21, 22, 23, 24, 25)],
    [{type: 0, data: Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9)}]
  );
  const deserializeTable = vi.fn(GLBLoaderWithParser.deserializeWorkerResult);
  const deserializeBatch = vi.fn(GLBLoaderWithParser.deserializeWorkerBatch);
  const loader = {
    ...GLBLoaderWithParser,
    deserializeWorkerResult: deserializeTable,
    deserializeWorkerBatch: deserializeBatch
  };
  const options = {core: {worker, _workerType: 'test'}, glb: {layout: 'buffer-views'}} as const;
  const source = await GLBSource.open(new Blob([fixture]));
  const binaryHeaderOffset = source.chunks[2].byteOffset - 16;
  const table = await parse(fixture.slice(0), loader, options);
  expect(table).toBeInstanceOf(Table);
  expect(JSON.parse(table.schema.metadata.get(GLB_JSON_METADATA_KEY)!)).toEqual(manifest);
  expect(Array.from(table.getChild('bufferViewIndex')!)).toEqual([0, 1]);
  expect(Array.from(table.getChild('data')!)).toEqual([
    Uint8Array.of(22, 23),
    Uint8Array.of(3, 4, 5)
  ]);

  let controller!: ReadableStreamDefaultController<ArrayBuffer>;
  const input = new ReadableStream<ArrayBuffer>({
    start(streamController) {
      controller = streamController;
    }
  });
  const batches = await parseInBatches(input, loader, options);
  const iterator = batches[Symbol.asyncIterator]();
  controller.enqueue(fixture.slice(0, binaryHeaderOffset));
  expect(await readBufferViewManifest(iterator)).toEqual(manifest);
  expect(await readBufferViews(iterator)).toEqual([{index: 1, data: Uint8Array.of(3, 4, 5)}]);
  controller.enqueue(fixture.slice(binaryHeaderOffset));
  controller.close();
  expect(await readBufferViews(iterator)).toEqual([{index: 0, data: Uint8Array.of(22, 23)}]);
  expect((await iterator.next()).done).toBe(true);
  expect(deserializeTable).toHaveBeenCalledTimes(worker ? 1 : 0);
  expect(deserializeBatch).toHaveBeenCalledTimes(worker ? 3 : 0);
});

test('GLB worker transfers exact raw output slices without detaching unread input', async () => {
  const deserialize = vi.fn(GLBLoaderWithParser.deserializeWorkerBatch);
  const loader = {...GLBLoaderWithParser, deserializeWorkerBatch: deserialize};
  const prefix = makeJSONPrefix(8);
  const firstBinary = makeChunkPrefix(BIN_TYPE, 8, [1, 2, 3, 4]);
  const firstInput = new Uint8Array(prefix.length + firstBinary.length);
  firstInput.set(prefix);
  firstInput.set(firstBinary, prefix.length);
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const input = new ReadableStream<Uint8Array>({
    start(streamController) {
      controller = streamController;
    }
  });
  const batches = await parseInBatches(input, loader, {core: {worker: true, _workerType: 'test'}});
  const iterator = batches[Symbol.asyncIterator]();
  controller.enqueue(firstInput);

  const json = await readChunk(iterator);
  expect(json.data).toEqual(prefix.subarray(20));
  expect(json.data.buffer.byteLength).toBe(json.data.byteLength);
  expect(await readChunk(iterator)).toMatchObject({
    type: BIN_TYPE,
    offset: 0,
    data: Uint8Array.of(1, 2, 3, 4)
  });
  controller.enqueue(Uint8Array.of(5, 6, 7, 8));
  controller.close();
  expect(await readChunk(iterator)).toMatchObject({
    type: BIN_TYPE,
    offset: 4,
    data: Uint8Array.of(5, 6, 7, 8)
  });
  expect((await iterator.next()).done).toBe(true);
  expect(deserialize).toHaveBeenCalledTimes(3);
  expect(deserialize.mock.calls[0][0]).toMatchObject({transport: 'arrow-record-batch'});
});

test('GLBWriter emits GLB v3 data readable by both the Arrow loader and the seekable source', async () => {
  const custom = Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9);
  const binary = Uint8Array.of(31, 32, 33, 34, 35);
  const fixture = GLBWriter.encodeSync(
    {
      json: {asset: {version: '2.1'}, buffers: [{chunk: 2, byteLength: 5}]},
      chunks: [{type: 0x54534554, arrayBuffer: custom.buffer}],
      binChunks: [{chunkIndex: 2, arrayBuffer: binary.buffer, byteOffset: 0, byteLength: 5}]
    },
    {glb: {version: 3}}
  );
  const source = await GLBSource.open(new Blob([fixture]));
  expect(source.chunks[1].byteLength).toBe(9);
  expect(source.chunks[2].byteLength).toBe(5);
  expect(source.chunks[2].byteOffset + 5).toBe(fixture.byteLength);
  expect(new Uint8Array(await source.readChunk(1))).toEqual(custom);
  expect(new Uint8Array(await source.readChunk(2))).toEqual(binary);
  const table = parseSync(fixture, GLBLoaderWithParser);
  expect(table.getChild('chunkData')!.get(2)).toEqual(binary);

  const batches = await parseInBatches([fixture], GLBLoader);
  const iterator = batches[Symbol.asyncIterator]();
  expect(await readChunk(iterator)).toMatchObject({type: JSON_TYPE, index: 0});
  expect(await readChunk(iterator)).toMatchObject({index: 1, length: 9, data: custom});
  expect(await readChunk(iterator)).toMatchObject({index: 2, length: 5, data: binary});
  expect((await iterator.next()).done).toBe(true);
});

test.each(['atomic', 'batches'])('GLBLoader aborts a stalled %s response read', async mode => {
  let startRead!: () => void;
  const reading = new Promise<void>(resolve => {
    startRead = resolve;
  });
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({pull: startRead, cancel}, {highWaterMark: 0});
  const response = new Response(body, {headers: {'content-type': 'model/gltf-binary'}});
  const controller = new AbortController();
  const options = {signal: controller.signal};
  const pending =
    mode === 'atomic'
      ? parse(response, GLBLoader, options)
      : parseInBatches(response, GLBLoader, options).then(batches =>
          batches[Symbol.asyncIterator]().next()
        );
  void pending.catch(() => {});
  await reading;

  const reason = new Error('GLB selection changed');
  controller.abort(reason);
  await expect(pending).rejects.toBe(reason);
  expect(cancel).toHaveBeenCalledOnce();
  expect(cancel.mock.calls[0]?.[0]).toBe(reason);
  expect(body.locked).toBe(false);
});

test('GLBLoader aborts a worker waiting for more input and can load again', async () => {
  const deserialize = vi.fn(GLBLoaderWithParser.deserializeWorkerBatch);
  const loader = {...GLBLoaderWithParser, deserializeWorkerBatch: deserialize};
  const abortController = new AbortController();
  const core = {worker: true, _workerType: 'test'};
  let notifyWaiting!: () => void;
  const waitingForBinary = new Promise<void>(resolve => {
    notifyWaiting = resolve;
  });
  const cancel = vi.fn();
  let started = false;
  const input = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (started) {
          notifyWaiting();
        } else {
          started = true;
          controller.enqueue(makeJSONPrefix());
        }
      },
      cancel
    },
    {highWaterMark: 0}
  );
  const response = new Response(input, {headers: {'content-type': 'model/gltf-binary'}});
  const batches = await parseInBatches(response, loader, {core, signal: abortController.signal});
  const iterator = batches[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  expect(deserialize).toHaveBeenCalledOnce();

  const pending = iterator.next();
  void pending.catch(() => {});
  await waitingForBinary;
  const reason = new Error('GLB example changed');
  abortController.abort(reason);
  await expect(pending).rejects.toBe(reason);
  expect(cancel).toHaveBeenCalledOnce();
  expect(cancel.mock.calls[0]?.[0]).toBe(reason);
  expect(input.locked).toBe(false);
  expect(deserialize).toHaveBeenCalledOnce();

  const complete = createGLBV3({asset: {version: '2.1'}}, [Uint8Array.of(1)]);
  const table = await parse(complete, loader, {core});
  expect(table.numRows).toBe(2);
});

test('GLBLoader rejects an aborted synchronous parse before reading the file', () => {
  const reason = new Error('GLB selection changed');
  expect(() =>
    parseSync(new ArrayBuffer(0), GLBLoaderWithParser, {signal: AbortSignal.abort(reason)})
  ).toThrow(reason);
});

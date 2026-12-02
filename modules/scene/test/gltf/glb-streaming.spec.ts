// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {RecordBatch} from 'apache-arrow';
import {expect, test, vi} from 'vitest';
import {loadInBatches, parseInBatches} from '@loaders.gl/core';
import {GLBLoader, type GLBBufferViewBatch, type GLBChunkBatch} from '@loaders.gl/scene/glb';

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
    offset: batch.getChild('chunkOffset')!.get(0)!,
    length: batch.getChild('chunkByteLength')!.get(0),
    data: batch.getChild('chunkData')!.get(0)!
  };
}

/** Retrieves manifest or complete embedded view rows from the public batch API. */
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
    glb: {streamBufferViews: true}
  });
  const iterator = batches[Symbol.asyncIterator]();

  const prefix = makeJSONPrefix();
  controller.enqueue(prefix.subarray(0, 3));
  controller.enqueue(prefix.subarray(3, 17));
  controller.enqueue(prefix.subarray(17));
  const [json] = await readBufferViews(iterator);
  expect(json.index).toBe(null);
  const manifest: typeof document = JSON.parse(new TextDecoder().decode(json.data));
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
  const batches = await parseInBatches(body, GLBLoader, {glb: {streamChunks: true}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  await iterator.return!();
  expect(cancel).toHaveBeenCalledOnce();
  expect(body.locked).toBe(false);
});

test('GLBLoader rejects a truncated BIN after yielding available bytes', async () => {
  const input = [makeJSONPrefix(), makeChunkPrefix(BIN_TYPE, 12, [0, 1, 2, 3])];
  const batches = await parseInBatches(input, GLBLoader, {glb: {streamChunks: true}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readChunk(iterator)).type).toBe(JSON_TYPE);
  expect((await readChunk(iterator)).data).toEqual(Uint8Array.of(0, 1, 2, 3));
  await expect(iterator.next()).rejects.toThrow('Unexpected end of GLB stream');
});

test('GLBLoader preserves its whole-file batch by default', async () => {
  const input = [makeJSONPrefix(), makeChunkPrefix(BIN_TYPE, 12, new Array(12).fill(0))];
  const batches = await parseInBatches(input, GLBLoader);
  const result: unknown[] = [];
  for await (const batch of batches) {
    result.push(batch);
  }
  expect(result).toMatchObject([{shape: 'unknown', batchType: 'data', data: {json: document}}]);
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
    glb: {streamChunks: true, byteOffset: 3}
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
  {offset: 4, value: 1, error: 'requires a GLB v2 container'},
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
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {streamChunks: true}});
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
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {streamBufferViews: true}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readBufferViews(iterator))[0].index).toBe(null);
  expect((await iterator.next()).done).toBe(true);
});

test('GLBLoader rejects a bufferView that points into BIN padding', async () => {
  const prefix = makeJSONPrefix(12, {
    ...document,
    buffers: [{byteLength: 9}],
    bufferViews: [{buffer: 0, byteOffset: 8, byteLength: 2}]
  });
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {streamBufferViews: true}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  await expect(iterator.next()).rejects.toThrow('Invalid GLB bufferView 0 byte range');
});

test('GLBLoader rejects an embedded view when BIN is missing', async () => {
  const prefix = makeJSONPrefix();
  new DataView(prefix.buffer).setUint32(8, prefix.length, true);
  const batches = await parseInBatches([prefix], GLBLoader, {glb: {streamBufferViews: true}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readBufferViews(iterator))[0].index).toBe(null);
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
  const batches = await parseInBatches(input, GLBLoader, {glb: {streamBufferViews: true}});
  const iterator = (batches as AsyncIterable<unknown>)[Symbol.asyncIterator]();
  expect((await readBufferViews(iterator))[0].index).toBe(null);

  for (const index of [0, 1]) {
    const rows = await readBufferViews(iterator);
    expect(rows).toHaveLength(1);
    expect(rows[0].index).toBe(index);
    expect(rows[0].data.byteLength).toBe(length);
    expect(rows[0].data[length - 1]).toBe(42);
  }
  expect((await iterator.next()).done).toBe(true);
});

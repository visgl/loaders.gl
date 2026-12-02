// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {RecordBatch} from 'apache-arrow';
import {expect, test, vi} from 'vitest';
import {loadInBatches, parseInBatches} from '@loaders.gl/core';
import {GLBLoader, type GLBChunkBatch} from '@loaders.gl/scene/glb';

const JSON_TYPE = 0x4e4f534a;
const BIN_TYPE = 0x004e4942;

const document = {
  asset: {version: '2.0'},
  buffers: [{byteLength: 12}],
  bufferViews: [{buffer: 0, byteOffset: 2, byteLength: 4}],
  images: [{uri: 'logo.png'}, {bufferView: 0, mimeType: 'image/png'}]
};

/** Makes the GLB prefix through JSON, with a declared binary payload. */
function makeJSONPrefix(binaryByteLength = 12): Uint8Array<ArrayBuffer> {
  const json = new TextEncoder().encode(JSON.stringify(document));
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

test('GLBLoader yields JSON and a complete bufferView before the rest of BIN arrives', async () => {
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
    glb: {streamChunks: true}
  });
  const iterator = batches[Symbol.asyncIterator]();

  const prefix = makeJSONPrefix();
  controller.enqueue(prefix.subarray(0, 3));
  controller.enqueue(prefix.subarray(3, 17));
  controller.enqueue(prefix.subarray(17));
  const json = await readChunk(iterator);
  expect(json).toMatchObject({type: JSON_TYPE, index: 0, offset: 0});
  const manifest: typeof document = JSON.parse(new TextDecoder().decode(json.data));
  expect(manifest).toEqual(document);
  const externalImageURL = new URL(manifest.images[0].uri!, url).href;
  const externalImage = fetch(externalImageURL);
  expect(fetch).toHaveBeenLastCalledWith(externalImageURL);

  // Only read the GLB-backed memory layout. The view starts partway into the
  // first slice and ends in the second. Later bytes have not been enqueued.
  const view = manifest.bufferViews[manifest.images[1].bufferView!];
  const viewEnd = view.byteOffset + view.byteLength;
  const assembled = new Uint8Array(view.byteLength);

  const binaryPrefix = makeChunkPrefix(BIN_TYPE, 12, [0, 1, 2, 3]);
  controller.enqueue(binaryPrefix.subarray(0, 6));
  controller.enqueue(binaryPrefix.subarray(6));
  const first = await readChunk(iterator);
  expect(first).toMatchObject({type: BIN_TYPE, index: 1, offset: 0, length: 12});
  assembled.set(first.data.subarray(view.byteOffset));

  controller.enqueue(Uint8Array.of(4, 5, 6, 7));
  const second = await readChunk(iterator);
  expect(second).toMatchObject({type: BIN_TYPE, index: 1, offset: 4, length: 12});
  assembled.set(second.data.subarray(0, viewEnd - second.offset), second.offset - view.byteOffset);
  expect(assembled).toEqual(Uint8Array.of(2, 3, 4, 5));
  expect(await (await externalImage).text()).toBe('external image bytes');

  controller.enqueue(Uint8Array.of(8, 9, 10, 11));
  controller.close();
  expect(await readChunk(iterator)).toMatchObject({type: BIN_TYPE, offset: 8});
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

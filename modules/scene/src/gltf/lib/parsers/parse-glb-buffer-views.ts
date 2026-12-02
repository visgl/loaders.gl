// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Binary, RecordBatch, Uint32, makeData} from 'apache-arrow';
import type {GLTF} from '../types/gltf-json-schema';
import {
  BINARY_CHUNK_TYPE,
  JSON_CHUNK_TYPE,
  MAX_ARROW_BINARY_LENGTH,
  parseGLBPayloadSlices
} from './parse-glb-in-batches';

const TARGET_BATCH_PAYLOAD_LENGTH = 1024 * 1024;

/** Arrow columns for the JSON manifest and completed embedded views. */
type GLBBufferViewColumns = {
  /** Index into the JSON's bufferViews array. Null identifies the JSON row. */
  bufferViewIndex: Uint32;
  /** The manifest's UTF-8 bytes or this bufferView's raw payload. */
  data: Binary;
};

/** A batch containing the manifest or rows of complete embedded bufferViews. */
export type GLBBufferViewBatch = RecordBatch<GLBBufferViewColumns>;

/** A GLB-backed byte range and the incoming fragments it has received. */
type EmbeddedBufferView = {
  /** Index into the JSON's bufferViews array. */
  index: number;
  /** Inclusive start in the BIN payload. */
  start: number;
  /** Exclusive end in the BIN payload. */
  end: number;
  /** Received byte ranges in file order. */
  fragments: Uint8Array[];
};

/** Emits the JSON and each complete GLB-backed bufferView without materializing all of BIN. */
export async function* parseGLBBufferViewsInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal
): AsyncIterable<GLBBufferViewBatch> {
  let views: EmbeddedBufferView[] = [];
  let bufferLength = 0;
  let nextViewIndex = 0;
  const activeViews: EmbeddedBufferView[] = [];

  for await (const {chunkType, chunkOffset, chunkByteLength, chunkData} of parseGLBPayloadSlices(
    input,
    startOffset,
    signal
  )) {
    if (chunkType === JSON_CHUNK_TYPE) {
      const manifest: Pick<GLTF, 'buffers' | 'bufferViews'> = JSON.parse(
        new TextDecoder().decode(chunkData)
      );
      const embeddedBuffer = manifest.buffers?.[0];
      if (embeddedBuffer && embeddedBuffer.uri === undefined) {
        bufferLength = embeddedBuffer.byteLength;
        views = getEmbeddedBufferViews(manifest, bufferLength);
      }
      yield makeBufferViewBatch(
        Uint32Array.of(0),
        Int32Array.of(0, chunkData.byteLength),
        chunkData,
        true
      );
      continue;
    }

    if (chunkType !== BINARY_CHUNK_TYPE || views.length === 0) {
      continue;
    }
    if (chunkOffset === 0 && bufferLength > chunkByteLength) {
      throw new Error('GLB buffer byteLength exceeds the BIN chunk.');
    }

    const sliceEnd = chunkOffset + chunkData.byteLength;
    while (nextViewIndex < views.length && views[nextViewIndex].start < sliceEnd) {
      activeViews.push(views[nextViewIndex++]);
    }
    const completedViews: EmbeddedBufferView[] = [];
    let activeCount = 0;
    for (const view of activeViews) {
      const start = Math.max(view.start, chunkOffset) - chunkOffset;
      const end = Math.min(view.end, sliceEnd) - chunkOffset;
      view.fragments.push(chunkData.subarray(start, end));
      if (view.end <= sliceEnd) {
        completedViews.push(view);
      } else {
        activeViews[activeCount++] = view;
      }
    }
    activeViews.length = activeCount;

    // A single slice can complete several overlapping views at different offsets.
    completedViews.sort((left, right) => left.end - right.end || left.index - right.index);
    yield* makeCompletedViewBatches(completedViews);
  }

  if (nextViewIndex < views.length || activeViews.length > 0) {
    throw new Error('GLB ended before its embedded bufferViews were available.');
  }
}

/** Validates and orders the ranges backed by GLB v2's single embedded buffer. */
function getEmbeddedBufferViews(
  manifest: Pick<GLTF, 'bufferViews'>,
  bufferLength: number
): EmbeddedBufferView[] {
  if (!Number.isSafeInteger(bufferLength) || bufferLength <= 0) {
    throw new Error('Invalid GLB buffer byteLength.');
  }
  const views: EmbeddedBufferView[] = [];
  for (const [index, view] of (manifest.bufferViews ?? []).entries()) {
    if (view.buffer !== 0) {
      continue;
    }
    const start = view.byteOffset ?? 0;
    const length = view.byteLength;
    if (
      !Number.isSafeInteger(start) ||
      start < 0 ||
      !Number.isSafeInteger(length) ||
      length <= 0 ||
      length > MAX_ARROW_BINARY_LENGTH ||
      length > bufferLength - start
    ) {
      throw new Error(`Invalid GLB bufferView ${index} byte range.`);
    }
    views.push({index, start, end: start + length, fragments: []});
  }
  return views.sort((left, right) => left.start - right.start);
}

/** Groups views that completed on this slice and caps the size of multi-row payloads. */
function* makeCompletedViewBatches(views: EmbeddedBufferView[]): Iterable<GLBBufferViewBatch> {
  let firstIndex = 0;
  while (firstIndex < views.length) {
    const firstView = views[firstIndex];
    let byteLength = firstView.end - firstView.start;
    let nextIndex = firstIndex + 1;
    while (nextIndex < views.length) {
      const view = views[nextIndex];
      const viewLength = view.end - view.start;
      if (byteLength + viewLength > TARGET_BATCH_PAYLOAD_LENGTH) {
        break;
      }
      byteLength += viewLength;
      nextIndex++;
    }
    yield packCompletedViews(views.slice(firstIndex, nextIndex), byteLength);
    firstIndex = nextIndex;
  }
}

/** Copies each completed view once into the batch’s own values buffer. */
function packCompletedViews(views: EmbeddedBufferView[], byteLength: number): GLBBufferViewBatch {
  const indices = new Uint32Array(views.length);
  const valueOffsets = new Int32Array(views.length + 1);
  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const [rowIndex, view] of views.entries()) {
    indices[rowIndex] = view.index;
    for (const fragment of view.fragments) {
      bytes.set(fragment, offset);
      offset += fragment.byteLength;
    }
    valueOffsets[rowIndex + 1] = offset;
    view.fragments.length = 0;
  }
  return makeBufferViewBatch(indices, valueOffsets, bytes);
}

/** Wraps the JSON or completed views in the shared Arrow schema. */
function makeBufferViewBatch(
  indices: Uint32Array,
  valueOffsets: Int32Array,
  bytes: Uint8Array,
  manifest = false
): GLBBufferViewBatch {
  return new RecordBatch<GLBBufferViewColumns>({
    bufferViewIndex: makeData({
      type: new Uint32(),
      data: indices,
      nullCount: manifest ? 1 : 0,
      nullBitmap: manifest ? Uint8Array.of(0) : undefined
    }),
    data: makeData({type: new Binary(), data: bytes, valueOffsets})
  });
}

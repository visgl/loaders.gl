// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Binary, Field, RecordBatch, Schema, Struct, Table, Uint32, makeData} from 'apache-arrow';
import {GLB_JSON_METADATA_KEY, type GLB} from '../types/glb-types';
import type {GLTF} from '../types/gltf-json-schema';
import {
  BINARY_CHUNK_TYPE,
  JSON_CHUNK_TYPE,
  MAX_ARROW_BINARY_LENGTH,
  parseGLBPayloadSlices
} from './parse-glb-in-batches';

const TARGET_BATCH_PAYLOAD_LENGTH = 1024 * 1024;

/** Arrow columns for completed embedded views. */
type GLBBufferViewColumns = {
  /** Index into the JSON's bufferViews array. */
  bufferViewIndex: Uint32;
  /** This bufferView's raw payload. */
  data: Binary;
};

/** A batch of embedded bufferViews with the JSON manifest in schema metadata. */
export type GLBBufferViewBatch = RecordBatch<GLBBufferViewColumns>;

/** An atomic GLB result with one embedded bufferView per row and the JSON in schema metadata. */
export type GLBBufferViewTable = Table<GLBBufferViewColumns>;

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

/** Builds a bufferView table from an already-loaded GLB v2 container. */
export function makeGLBBufferViewTable(glb: GLB, json: string): GLBBufferViewTable {
  const binaryChunk = glb.binChunks[0];
  if (
    glb.type !== 'glTF' ||
    glb.version !== 2 ||
    glb.jsonChunkIndex !== 0 ||
    glb.binChunks.length > 1 ||
    (binaryChunk && binaryChunk.chunkIndex !== 1)
  ) {
    throw new Error('GLB bufferView tables require a valid GLB v2 container.');
  }

  const {byteLength, views} = getEmbeddedLayout(JSON.parse(json));
  if (views.length > 0) {
    if (!binaryChunk || byteLength > binaryChunk.byteLength) {
      throw new Error('GLB buffer byteLength exceeds the available BIN chunk.');
    }
    for (const view of views) {
      view.fragments.push(
        new Uint8Array(
          binaryChunk.arrayBuffer,
          binaryChunk.byteOffset + view.start,
          view.end - view.start
        )
      );
    }
  }

  const schema = makeBufferViewSchema(json);
  return new Table(schema, Array.from(makeCompletedViewBatches(views, schema)));
}

/** Emits the JSON and each complete GLB-backed bufferView without materializing all of BIN. */
export async function* parseGLBBufferViewsInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal
): AsyncIterable<GLBBufferViewBatch> {
  let schema: Schema<GLBBufferViewColumns> | undefined;
  let views: EmbeddedBufferView[] = [];
  let bufferLength = 0;
  let nextViewIndex = 0;
  const activeViews: EmbeddedBufferView[] = [];

  for await (const {
    header,
    chunkType,
    chunkOffset,
    chunkByteLength,
    chunkData
  } of parseGLBPayloadSlices(input, startOffset, signal, {strict: true})) {
    if (header.version !== 2) {
      throw new Error('GLB bufferView streaming requires GLB v2.');
    }
    if (chunkType === JSON_CHUNK_TYPE) {
      const json = new TextDecoder().decode(chunkData);
      const manifest: Pick<GLTF, 'buffers' | 'bufferViews'> = JSON.parse(json);
      const layout = getEmbeddedLayout(manifest);
      bufferLength = layout.byteLength;
      views = layout.views.sort((left, right) => left.start - right.start);
      schema = makeBufferViewSchema(json);
      yield new RecordBatch(schema, undefined);
      continue;
    }

    if (chunkType !== BINARY_CHUNK_TYPE || !schema || views.length === 0) {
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
    yield* makeCompletedViewBatches(completedViews, schema);
  }

  if (nextViewIndex < views.length || activeViews.length > 0) {
    throw new Error('GLB ended before its embedded bufferViews were available.');
  }
}

/** Validates the ranges backed by GLB v2's single embedded buffer. */
function getEmbeddedLayout(manifest: Pick<GLTF, 'buffers' | 'bufferViews'>) {
  const embeddedBuffer = manifest.buffers?.[0];
  if (!embeddedBuffer || embeddedBuffer.uri !== undefined) {
    return {byteLength: 0, views: []};
  }

  const byteLength = embeddedBuffer.byteLength;
  if (!Number.isSafeInteger(byteLength) || byteLength <= 0) {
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
      length > byteLength - start
    ) {
      throw new Error(`Invalid GLB bufferView ${index} byte range.`);
    }
    views.push({index, start, end: start + length, fragments: []});
  }
  return {byteLength, views};
}

/** Groups views that completed on this slice and caps the size of multi-row payloads. */
function* makeCompletedViewBatches(
  views: EmbeddedBufferView[],
  schema: Schema<GLBBufferViewColumns>
): Iterable<GLBBufferViewBatch> {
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
    yield packCompletedViews(views.slice(firstIndex, nextIndex), byteLength, schema);
    firstIndex = nextIndex;
  }
}

/** Copies each completed view once into the batch’s own values buffer. */
function packCompletedViews(
  views: EmbeddedBufferView[],
  byteLength: number,
  schema: Schema<GLBBufferViewColumns>
): GLBBufferViewBatch {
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
  const data = makeData({
    type: new Struct(schema.fields),
    length: views.length,
    nullCount: 0,
    children: [
      makeData({type: new Uint32(), data: indices}),
      makeData({type: new Binary(), data: bytes, valueOffsets})
    ]
  });
  return new RecordBatch(schema, data);
}

/** Defines the common atomic and streaming schema, with the JSON manifest in metadata. */
function makeBufferViewSchema(json: string): Schema<GLBBufferViewColumns> {
  const fields = [
    new Field('bufferViewIndex', new Uint32(), false),
    new Field('data', new Binary(), false)
  ];
  return new Schema(fields, new Map([[GLB_JSON_METADATA_KEY, json]]));
}

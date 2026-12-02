// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Binary, Field, RecordBatch, Schema, Struct, Table, Uint32, makeData} from 'apache-arrow';
import {GLB_JSON_METADATA_KEY, type GLB} from '../types/glb-types';
import type {GLTF} from '../types/gltf-json-schema';
import {parseGLBSync, type ParseGLBOptions} from './parse-glb';
import {
  BINARY_CHUNK_TYPE,
  JSON_CHUNK_TYPE,
  MAX_ARROW_BINARY_LENGTH,
  parseGLBPayloadSlices,
  type GLBPayloadSlice
} from './parse-glb-in-batches';

/** Target cap for the combined payload of bufferViews in one batch. */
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
  /** Inclusive start in the referenced chunk payload. */
  start: number;
  /** Exclusive end in the referenced chunk payload. */
  end: number;
  /** Received byte ranges in file order. */
  fragments: Uint8Array[];
};

/** BufferViews and validation state for one physical GLB chunk. */
type ChunkViews = {
  /** Largest declared byte length among buffers referencing this chunk. */
  requiredLength: number;
  /** An implicitly bound buffer needs a BIN chunk. */
  requiresBIN: boolean;
  /** Pending views sorted by their start offset for streaming. */
  views: EmbeddedBufferView[];
  /** Position of the next view to activate. */
  nextViewIndex: number;
  /** Views that started but still need more slices. */
  active: EmbeddedBufferView[];
};

/** Builds a bufferView table in manifest order from a GLB v2 or v3 container. */
export function parseGLBBufferViewTable(
  input: ArrayBuffer,
  byteOffset: number,
  options?: ParseGLBOptions
): GLBBufferViewTable {
  const glb = {} as GLB;
  const chunks: {type: number; bytes: Uint8Array}[] = [];
  parseGLBSync(glb, input, byteOffset, {...options, strict: true}, (type, index, bytes) => {
    chunks[index] = {type, bytes};
  });
  if (
    glb.type !== 'glTF' ||
    (glb.version !== 2 && glb.version !== 3) ||
    glb.jsonChunkIndex < 0 ||
    (glb.version === 2 &&
      (glb.jsonChunkIndex !== 0 ||
        glb.binChunks.length > 1 ||
        (glb.binChunks[0] && glb.binChunks[0].chunkIndex !== 1)))
  ) {
    throw new Error('GLB bufferView tables require a valid GLB v2 or v3 container.');
  }

  const json = new TextDecoder().decode(chunks[glb.jsonChunkIndex].bytes);
  const groups = getEmbeddedLayout(JSON.parse(json), glb.version, glb.jsonChunkIndex);
  const views: EmbeddedBufferView[] = [];
  for (const [chunkIndex, group] of groups) {
    const chunk = chunks[chunkIndex];
    if (!chunk) {
      throw new Error(`GLB bufferViews reference missing chunk ${chunkIndex}.`);
    }
    validateChunkViews(group, chunk.type, chunk.bytes.byteLength);
    for (const view of group.views) {
      view.fragments.push(chunk.bytes.subarray(view.start, view.end));
      views.push(view);
    }
  }
  views.sort((left, right) => left.index - right.index);
  const schema = makeBufferViewSchema(json);
  return new Table(schema, Array.from(makeCompletedViewBatches(views, schema)));
}

/** Emits the manifest and complete GLB-backed views as their chunk ranges become available. */
export async function* parseGLBBufferViewsInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal
): AsyncIterable<GLBBufferViewBatch> {
  let schema: Schema<GLBBufferViewColumns> | undefined;
  let groups = new Map<number, ChunkViews>();
  const beforeManifest: GLBPayloadSlice[] = [];

  for await (const slice of parseGLBPayloadSlices(input, startOffset, signal, {strict: true})) {
    const {header, chunkType, chunkIndex, chunkData} = slice;
    if (header.version !== 2 && header.version !== 3) {
      throw new Error('GLB bufferView streaming requires GLB v2 or v3.');
    }

    if (!schema) {
      if (chunkType !== JSON_CHUNK_TYPE) {
        beforeManifest.push(slice);
        continue;
      }
      const json = new TextDecoder().decode(chunkData);
      groups = getEmbeddedLayout(JSON.parse(json), header.version, chunkIndex);
      schema = makeBufferViewSchema(json);
      yield new RecordBatch(schema, undefined);

      // GLB v3 may place referenced payloads before the first JSON chunk.
      for (const previous of beforeManifest) {
        signal?.throwIfAborted();
        yield* readViewRows(previous, groups, schema);
      }
      beforeManifest.length = 0;
    }

    signal?.throwIfAborted();
    yield* readViewRows(slice, groups, schema);
  }

  if (!schema) {
    throw new Error('GLB stream is missing its main JSON chunk.');
  }
  if (groups.size > 0) {
    throw new Error('GLB ended before its embedded bufferViews were available.');
  }
}

/** Validates declared buffer ranges and groups embedded views by physical chunk. */
function getEmbeddedLayout(
  manifest: Pick<GLTF, 'buffers' | 'bufferViews'>,
  version: number,
  jsonChunkIndex: number
): Map<number, ChunkViews> {
  const groups = new Map<number, ChunkViews>();
  for (const [index, view] of (manifest.bufferViews ?? []).entries()) {
    const buffer = manifest.buffers?.[view.buffer];
    if (!buffer || buffer.uri !== undefined) {
      continue;
    }
    const explicitChunk = version === 3 ? buffer.chunk : undefined;
    const implicitChunk = view.buffer === 0 && jsonChunkIndex === 0 ? 1 : undefined;
    const chunkIndex = explicitChunk ?? implicitChunk;
    if (chunkIndex === undefined) {
      continue;
    }
    if (!Number.isSafeInteger(chunkIndex) || chunkIndex < 0) {
      throw new Error(`Invalid GLB bufferView ${index} chunk index.`);
    }

    const byteLength = buffer.byteLength;
    const start = view.byteOffset ?? 0;
    const length = view.byteLength;
    if (
      !Number.isSafeInteger(byteLength) ||
      !Number.isSafeInteger(start) ||
      start < 0 ||
      !Number.isSafeInteger(length) ||
      length <= 0 ||
      length > MAX_ARROW_BINARY_LENGTH ||
      length > byteLength - start
    ) {
      throw new Error(`Invalid GLB bufferView ${index} byte range.`);
    }

    let group = groups.get(chunkIndex);
    if (!group) {
      group = {requiredLength: 0, requiresBIN: false, views: [], nextViewIndex: 0, active: []};
      groups.set(chunkIndex, group);
    }
    group.requiredLength = Math.max(group.requiredLength, byteLength);
    group.requiresBIN ||= explicitChunk === undefined;
    group.views.push({index, start, end: start + length, fragments: []});
  }
  for (const group of groups.values()) {
    group.views.sort((left, right) => left.start - right.start);
  }
  return groups;
}

/** Checks a physical chunk before using its bytes to assemble views. */
function validateChunkViews(group: ChunkViews, type: number, byteLength: number): void {
  if (group.requiresBIN && type !== BINARY_CHUNK_TYPE) {
    throw new Error('Implicit GLB buffer requires a BIN chunk.');
  }
  if (group.requiredLength > byteLength) {
    throw new Error('GLB buffer byteLength exceeds the referenced chunk.');
  }
}

/** Appends a slice to active ranges and yields the views that complete on this slice. */
function* readViewRows(
  {chunkIndex, chunkType, chunkOffset, chunkByteLength, chunkData}: GLBPayloadSlice,
  groups: Map<number, ChunkViews>,
  schema: Schema<GLBBufferViewColumns>
): Iterable<GLBBufferViewBatch> {
  const group = groups.get(chunkIndex);
  if (!group) {
    return;
  }
  if (chunkOffset === 0) {
    validateChunkViews(group, chunkType, chunkByteLength);
  }

  const sliceEnd = chunkOffset + chunkData.byteLength;
  while (
    group.nextViewIndex < group.views.length &&
    group.views[group.nextViewIndex].start < sliceEnd
  ) {
    group.active.push(group.views[group.nextViewIndex++]);
  }

  const completedViews: EmbeddedBufferView[] = [];
  let activeCount = 0;
  for (const view of group.active) {
    const start = Math.max(view.start, chunkOffset) - chunkOffset;
    const end = Math.min(view.end, sliceEnd) - chunkOffset;
    view.fragments.push(chunkData.subarray(start, end));
    if (view.end <= sliceEnd) {
      completedViews.push(view);
    } else {
      group.active[activeCount++] = view;
    }
  }
  group.active.length = activeCount;
  if (sliceEnd === chunkByteLength) {
    groups.delete(chunkIndex);
  }

  completedViews.sort((left, right) => left.end - right.end || left.index - right.index);
  yield* makeCompletedViewBatches(completedViews, schema);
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

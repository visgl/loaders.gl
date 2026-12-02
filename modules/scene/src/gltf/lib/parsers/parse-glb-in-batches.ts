// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Binary, Uint32, RecordBatch, makeData} from 'apache-arrow';
import {BinaryChunkReader} from '@loaders.gl/core/loader-utils';

/** GLB v2 chunk type for the JSON manifest. */
export const JSON_CHUNK_TYPE = 0x4e4f534a;
/** GLB v2 chunk type for the embedded buffer. */
export const BINARY_CHUNK_TYPE = 0x004e4942;
const FILE_HEADER_LENGTH = 12;
const CHUNK_HEADER_LENGTH = 8;
const MAX_BINARY_SLICE_LENGTH = 64 * 1024;
/** Maximum payload length for one Arrow Binary value. */
export const MAX_ARROW_BINARY_LENGTH = 0x7fffffff;

/** Arrow columns for a GLB chunk payload or a slice of one. */
type GLBChunkColumns = {
  /** Unsigned chunk type from the file. */
  chunkType: Uint32;
  /** Zero-based chunk index in the container. */
  chunkIndex: Uint32;
  /** Byte offset of the slice relative to the start of this chunk's payload. */
  chunkOffset: Uint32;
  /** Declared size of the chunk payload, including format padding. */
  chunkByteLength: Uint32;
  /** Payload bytes in this row. */
  chunkData: Binary;
};

/** One row of GLB v2 payload bytes. */
export type GLBChunkBatch = RecordBatch<GLBChunkColumns>;

/** One complete JSON payload or bounded slice requested from the GLB stream. */
export type GLBPayloadSlice = {
  /** Unsigned chunk type from the file. */
  chunkType: number;
  /** Zero-based chunk index in the container. */
  chunkIndex: number;
  /** Byte offset of this slice relative to the chunk payload. */
  chunkOffset: number;
  /** Declared size of the chunk payload, including format padding. */
  chunkByteLength: number;
  /** Payload bytes in this slice. */
  chunkData: Uint8Array;
};

/** Emits incremental Arrow RecordBatches for the chunks in a GLB v2 container. */
export async function* parseGLBInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal
): AsyncIterable<GLBChunkBatch> {
  for await (const slice of parseGLBPayloadSlices(input, startOffset, signal)) {
    yield makeChunkBatch(slice);
  }
}

/** Reads a GLB v2 stream up to its declared end, with complete JSON and bounded binary slices. */
export async function* parseGLBPayloadSlices(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal
): AsyncIterable<GLBPayloadSlice> {
  if (!Number.isSafeInteger(startOffset) || startOffset < 0) {
    throw new Error('Invalid GLB start offset.');
  }

  const reader = new BinaryChunkReader();
  const iterator = iterateInput(input);
  let availableBytes = 0;

  /** Pulls only enough input to read the next header, payload, or slice. */
  async function requireBytes(byteLength: number): Promise<void> {
    signal?.throwIfAborted();
    while (availableBytes < byteLength) {
      const next = await iterator.next();
      signal?.throwIfAborted();
      if (next.done) {
        throw new Error('Unexpected end of GLB stream.');
      }
      if (next.value.byteLength > 0) {
        reader.write(next.value);
        availableBytes += next.value.byteLength;
      }
    }
  }

  /** Takes bytes already present in the reader. */
  function takeBytes(byteLength: number): Uint8Array {
    availableBytes -= byteLength;
    return byteLength ? reader.readBytes(byteLength) : new Uint8Array();
  }

  /** Reads an exact number of header bytes, even across input boundaries. */
  async function readHeader(byteLength: number): Promise<DataView> {
    await requireBytes(byteLength);
    const bytes = takeBytes(byteLength);
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }

  try {
    while (startOffset > 0) {
      await requireBytes(1);
      const skippedBytes = Math.min(startOffset, availableBytes);
      reader.skip(skippedBytes);
      reader.discardConsumed();
      availableBytes -= skippedBytes;
      startOffset -= skippedBytes;
    }

    const header = await readHeader(FILE_HEADER_LENGTH);
    if (header.getUint32(0) !== 0x676c5446 || header.getUint32(4, true) !== 2) {
      throw new Error('GLB chunk streaming requires a GLB v2 container.');
    }
    let remainingBytes = header.getUint32(8, true) - FILE_HEADER_LENGTH;
    if (remainingBytes <= CHUNK_HEADER_LENGTH || remainingBytes % 4 !== 0) {
      throw new Error('Invalid GLB file length.');
    }

    for (let chunkIndex = 0; remainingBytes > 0; chunkIndex++) {
      if (remainingBytes < CHUNK_HEADER_LENGTH) {
        throw new Error('Incomplete GLB chunk header.');
      }
      const chunkHeader = await readHeader(CHUNK_HEADER_LENGTH);
      const chunkByteLength = chunkHeader.getUint32(0, true);
      const chunkType = chunkHeader.getUint32(4, true);
      remainingBytes -= CHUNK_HEADER_LENGTH;
      if (chunkByteLength > remainingBytes || chunkByteLength % 4 !== 0) {
        throw new Error('Invalid GLB chunk length.');
      }
      remainingBytes -= chunkByteLength;
      if ((chunkIndex === 0) !== (chunkType === JSON_CHUNK_TYPE)) {
        throw new Error('GLB JSON must appear exactly once as the first chunk.');
      }
      if (chunkType === BINARY_CHUNK_TYPE && chunkIndex !== 1) {
        throw new Error('GLB BIN must be the second chunk when present.');
      }

      if (chunkType === JSON_CHUNK_TYPE) {
        if (chunkByteLength === 0 || chunkByteLength > MAX_ARROW_BINARY_LENGTH) {
          throw new Error('GLB JSON length is outside the supported Arrow Binary range.');
        }
        await requireBytes(chunkByteLength);
        yield {
          chunkType,
          chunkIndex,
          chunkOffset: 0,
          chunkByteLength,
          chunkData: takeBytes(chunkByteLength)
        };
        continue;
      }

      let chunkOffset = 0;
      do {
        if (chunkByteLength > 0) {
          await requireBytes(1);
        }
        const sliceLength = Math.min(
          availableBytes,
          chunkByteLength - chunkOffset,
          MAX_BINARY_SLICE_LENGTH
        );
        yield {
          chunkType,
          chunkIndex,
          chunkOffset,
          chunkByteLength,
          chunkData: takeBytes(sliceLength)
        };
        chunkOffset += sliceLength;
      } while (chunkOffset < chunkByteLength);
    }
  } finally {
    reader.end();
    await iterator.return(undefined);
  }
}

/** Normalizes sync and async input and forwards cancellation to the underlying iterator. */
async function* iterateInput(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>
): AsyncGenerator<ArrayBufferLike | ArrayBufferView> {
  yield* input;
}

/** Wraps a payload view in a single-row record batch without copying its values. */
function makeChunkBatch({
  chunkType,
  chunkIndex,
  chunkOffset,
  chunkByteLength,
  chunkData
}: GLBPayloadSlice): GLBChunkBatch {
  const type = new Uint32();
  return new RecordBatch<GLBChunkColumns>({
    chunkType: makeData({type, data: Uint32Array.of(chunkType)}),
    chunkIndex: makeData({type, data: Uint32Array.of(chunkIndex)}),
    chunkOffset: makeData({type, data: Uint32Array.of(chunkOffset)}),
    chunkByteLength: makeData({type, data: Uint32Array.of(chunkByteLength)}),
    chunkData: makeData({
      type: new Binary(),
      data: chunkData,
      valueOffsets: Int32Array.of(0, chunkData.byteLength)
    })
  });
}

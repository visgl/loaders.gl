// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  Binary,
  Field,
  RecordBatch,
  Schema,
  Struct,
  Table,
  Uint32,
  Uint64,
  makeData
} from 'apache-arrow';
import {BinaryChunkReader} from '@loaders.gl/core/loader-utils';
import type {GLB} from '../types/glb-types';
import {getGLBV3ChunkPadding} from '../gltf-utils/glb-layout';
import {parseGLBSync, type ParseGLBOptions} from './parse-glb';

/** GLB v2 chunk type for the JSON manifest. */
export const JSON_CHUNK_TYPE = 0x4e4f534a;
/** GLB v2 chunk type for the embedded buffer. */
export const BINARY_CHUNK_TYPE = 0x004e4942;
/** Bytes in the GLB v1 and v2 file header. */
const FILE_HEADER_LENGTH = 12;
/** Bytes in the GLB v1 content header or GLB v2 chunk header. */
const CHUNK_HEADER_LENGTH = 8;
/** Upper bound for one emitted slice of a non-JSON payload. */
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
  chunkOffset: Uint64;
  /** Declared size of the chunk payload, excluding GLB v3 alignment padding. */
  chunkByteLength: Uint64;
  /** Payload bytes in this row. */
  chunkData: Binary;
};

/** One row of GLB payload bytes. */
export type GLBChunkBatch = RecordBatch<GLBChunkColumns>;

/** A table of raw GLB chunks in container order. */
export type GLBChunkTable = Table<GLBChunkColumns>;

/** File-level information stored with raw chunk rows. */
type GLBChunkHeader = {
  /** GLB container version. */
  version: number;
  /** Offset of this GLB inside the input. */
  byteOffset: number;
  /** Declared size of this GLB. */
  byteLength: number;
};

/** Parses a complete container into raw Arrow rows without decoding JSON. */
export function parseGLBChunkTable(
  input: ArrayBuffer,
  startOffset: number,
  options?: ParseGLBOptions
): GLBChunkTable {
  const glb = {} as GLB;
  const chunks: Omit<GLBPayloadSlice, 'header'>[] = [];
  parseGLBSync(glb, input, startOffset, options, (chunkType, chunkIndex, bytes) => {
    if (chunkType === JSON_CHUNK_TYPE && bytes.byteLength > MAX_ARROW_BINARY_LENGTH) {
      throw new Error('GLB JSON length is outside the supported Arrow Binary range.');
    }
    for (
      let chunkOffset = 0;
      chunkOffset < Math.max(1, bytes.byteLength);
      chunkOffset += MAX_ARROW_BINARY_LENGTH
    ) {
      chunks.push({
        chunkType,
        chunkIndex,
        chunkOffset,
        chunkByteLength: bytes.byteLength,
        chunkData: bytes.subarray(chunkOffset, chunkOffset + MAX_ARROW_BINARY_LENGTH)
      });
    }
  });
  const schema = makeChunkSchema({version: glb.version, ...glb.header});
  schema.metadata.set('glb.jsonChunkIndex', String(glb.jsonChunkIndex));
  return new Table(
    schema,
    chunks.map(slice => makeChunkBatch(slice, schema))
  );
}

/** One complete JSON payload or bounded slice requested from the GLB stream. */
export type GLBPayloadSlice = {
  /** File-level metadata shared by every slice. */
  header: GLBChunkHeader;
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

/** Emits incremental Arrow RecordBatches for raw GLB chunks. */
export async function* parseGLBInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal,
  options?: ParseGLBOptions
): AsyncIterable<GLBChunkBatch> {
  let schema: Schema<GLBChunkColumns> | undefined;
  for await (const slice of parseGLBPayloadSlices(input, startOffset, signal, options)) {
    schema ||= makeChunkSchema(slice.header);
    yield makeChunkBatch(slice, schema);
  }
}

/** Reads a GLB stream up to its declared end, with complete JSON and bounded binary slices. */
export async function* parseGLBPayloadSlices(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  startOffset: number,
  signal?: AbortSignal,
  options?: ParseGLBOptions
): AsyncIterable<GLBPayloadSlice> {
  if (!Number.isSafeInteger(startOffset) || startOffset < 0) {
    throw new Error('Invalid GLB start offset.');
  }

  const inputByteOffset = startOffset;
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

    const preamble = await readHeader(8);
    const magic = preamble.getUint32(0);
    if (magic !== 0x676c5446 && magic !== options?.magic) {
      throw new Error('Invalid GLB magic.');
    }
    const version = preamble.getUint32(4, true);
    if (version < 1 || version > 3) {
      throw new Error('GLB chunk streaming requires GLB version 1, 2 or 3.');
    }
    const lengthHeader = await readHeader(version === 3 ? 8 : 4);
    const byteLength =
      version === 3 ? readSafeLength(lengthHeader, 0) : lengthHeader.getUint32(0, true);
    const header = {version, byteOffset: inputByteOffset, byteLength};
    const chunkHeaderLength = version === 3 ? 16 : CHUNK_HEADER_LENGTH;
    let remainingBytes = byteLength - (version === 3 ? 16 : FILE_HEADER_LENGTH);
    if (remainingBytes <= chunkHeaderLength || (version === 2 && remainingBytes % 4 !== 0)) {
      throw new Error('Invalid GLB file length.');
    }

    for (let chunkIndex = 0; remainingBytes > 0; chunkIndex++) {
      let chunkByteLength: number;
      let chunkType: number;
      if (version === 1 && chunkIndex === 1) {
        chunkType = BINARY_CHUNK_TYPE;
        chunkByteLength = remainingBytes;
      } else {
        if (remainingBytes < chunkHeaderLength) {
          throw new Error('Incomplete GLB chunk header.');
        }
        const chunkHeader = await readHeader(chunkHeaderLength);
        remainingBytes -= chunkHeaderLength;
        chunkByteLength =
          version === 3 ? readSafeLength(chunkHeader, 8) : chunkHeader.getUint32(0, true);
        chunkType = chunkHeader.getUint32(version === 3 ? 0 : 4, true);
        if (version === 3 && chunkHeader.getUint32(4, true) !== 0) {
          throw new Error('Unsupported GLB chunk encoding.');
        }
        if (version === 1) {
          if (chunkType !== 0) throw new Error('Invalid GLB v1 content format.');
          chunkType = JSON_CHUNK_TYPE;
        } else if (version === 2 && !options?.strict) {
          if (chunkType === 0) chunkType = JSON_CHUNK_TYPE;
          if (chunkType === 1) chunkType = BINARY_CHUNK_TYPE;
        }
      }
      if (chunkByteLength > remainingBytes || (version === 2 && chunkByteLength % 4 !== 0)) {
        throw new Error('Invalid GLB chunk length.');
      }
      remainingBytes -= chunkByteLength;
      if (version === 2 && (chunkIndex === 0) !== (chunkType === JSON_CHUNK_TYPE)) {
        throw new Error('GLB JSON must appear exactly once as the first chunk.');
      }
      if (version === 2 && chunkType === BINARY_CHUNK_TYPE && chunkIndex !== 1) {
        throw new Error('GLB BIN must be the second chunk when present.');
      }

      if (chunkType === JSON_CHUNK_TYPE) {
        if (chunkByteLength === 0 || chunkByteLength > MAX_ARROW_BINARY_LENGTH) {
          throw new Error('GLB JSON length is outside the supported Arrow Binary range.');
        }
        await requireBytes(chunkByteLength);
        yield {
          header,
          chunkType,
          chunkIndex,
          chunkOffset: 0,
          chunkByteLength,
          chunkData: takeBytes(chunkByteLength)
        };
      } else {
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
            header,
            chunkType,
            chunkIndex,
            chunkOffset,
            chunkByteLength,
            chunkData: takeBytes(sliceLength)
          };
          chunkOffset += sliceLength;
        } while (chunkOffset < chunkByteLength);
      }
      if (version === 3 && remainingBytes > 0) {
        const padding = getGLBV3ChunkPadding(chunkByteLength);
        if (remainingBytes - padding < chunkHeaderLength) {
          throw new Error('Incomplete GLB v3 chunk after alignment padding.');
        }
        await requireBytes(padding);
        takeBytes(padding);
        remainingBytes -= padding;
      }
    }
  } finally {
    reader.end();
    await iterator.return(undefined);
  }
}

/** Reads a GLB v3 length without losing integer precision in the stream cursor. */
function readSafeLength(view: DataView, offset: number): number {
  const length = view.getBigUint64(offset, true);
  if (length > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("GLB length exceeds JavaScript's safe integer range.");
  }
  return Number(length);
}

/** Normalizes sync and async input and forwards cancellation to the underlying iterator. */
async function* iterateInput(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>
): AsyncGenerator<ArrayBufferLike | ArrayBufferView> {
  yield* input;
}

/** Defines the raw chunk columns and the common file metadata. */
function makeChunkSchema(header: GLBChunkHeader): Schema<GLBChunkColumns> {
  const fields = [
    new Field('chunkType', new Uint32(), false),
    new Field('chunkIndex', new Uint32(), false),
    new Field('chunkOffset', new Uint64(), false),
    new Field('chunkByteLength', new Uint64(), false),
    new Field('chunkData', new Binary(), false)
  ];
  const metadata = new Map([
    ['glb.version', String(header.version)],
    ['glb.byteOffset', String(header.byteOffset)],
    ['glb.byteLength', String(header.byteLength)]
  ]);
  return new Schema(fields, metadata);
}

/** Wraps a payload view in a single-row record batch without copying its values. */
function makeChunkBatch(
  {chunkType, chunkIndex, chunkOffset, chunkByteLength, chunkData}: Omit<GLBPayloadSlice, 'header'>,
  schema: Schema<GLBChunkColumns>
): GLBChunkBatch {
  return new RecordBatch(
    schema,
    makeData({
      type: new Struct(schema.fields),
      length: 1,
      nullCount: 0,
      children: [
        makeData({type: new Uint32(), data: Uint32Array.of(chunkType)}),
        makeData({type: new Uint32(), data: Uint32Array.of(chunkIndex)}),
        makeData({type: new Uint64(), data: BigUint64Array.of(BigInt(chunkOffset))}),
        makeData({type: new Uint64(), data: BigUint64Array.of(BigInt(chunkByteLength))}),
        makeData({
          type: new Binary(),
          data: chunkData,
          valueOffsets: Int32Array.of(0, chunkData.byteLength)
        })
      ]
    })
  );
}

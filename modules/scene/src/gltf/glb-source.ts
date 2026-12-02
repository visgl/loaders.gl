// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {BlobFile, type ReadableFile} from '@loaders.gl/core/loader-utils';
import type {GLTF} from './lib/types/gltf-json-schema';
import {getGLBV3ChunkPadding} from './lib/gltf-utils/glb-layout';

/** Chunk type carrying JSON, including the main glTF manifest. */
const JSON_CHUNK_TYPE = 0x4e4f534a;
/** Chunk type for the implicitly bound GLB buffer. */
const BINARY_CHUNK_TYPE = 0x004e4942;

/** Location of an unencoded payload in a seekable GLB. */
export type GLBSourceChunk = Readonly<{
  /** Zero-based index in the physical GLB chunk sequence. */
  index: number;
  /** Raw chunk type code. */
  type: number;
  /** Absolute file offset of the first payload byte. */
  byteOffset: number;
  /** Number of payload bytes, excluding GLB v3 alignment padding. */
  byteLength: number;
}>;

/** Header index and on-demand payload reads for a seekable GLB v2 or review-draft v3 file. */
export class GLBSource {
  /** GLB container version. */
  readonly version: number;
  /** Declared byte length of the container. */
  readonly byteLength: number;
  /** Physical chunk index, including unknown chunk types. */
  readonly chunks: readonly GLBSourceChunk[];
  /** Index of the main glTF JSON chunk. */
  readonly jsonChunkIndex: number;

  /** Backing range reader. The caller owns a supplied ReadableFile. */
  private readonly file: ReadableFile;
  /** Cached buffer and bufferView definitions, loaded on first view access. */
  private layout?: Pick<GLTF, 'buffers' | 'bufferViews'>;

  /** Creates a source after its chunk headers have been indexed. */
  private constructor(
    file: ReadableFile,
    version: number,
    byteLength: number,
    chunks: GLBSourceChunk[]
  ) {
    this.file = file;
    this.version = version;
    this.byteLength = byteLength;
    this.chunks = Object.freeze(chunks);
    this.jsonChunkIndex = chunks.findIndex(chunk => chunk.type === JSON_CHUNK_TYPE);
    if (this.jsonChunkIndex < 0 || (version === 2 && this.jsonChunkIndex !== 0)) {
      throw new Error('GLBSource could not find the main JSON chunk.');
    }
  }

  /** Opens a local Blob or other seekable file by reading its headers only. */
  static async open(input: Blob | ReadableFile, signal?: AbortSignal): Promise<GLBSource> {
    const file = 'read' in input ? input : new BlobFile(input);
    const preamble = new DataView(await readExact(file, 0, 8, signal));
    const version = preamble.getUint32(4, true);
    if (preamble.getUint32(0) !== 0x676c5446 || (version !== 2 && version !== 3)) {
      throw new Error('GLBSource requires a GLB v2 or v3 container.');
    }

    const sizeLength = version === 3 ? 8 : 4;
    const size = new DataView(await readExact(file, 8, sizeLength, signal));
    const byteLength = version === 3 ? readSafeLength(size, 0) : size.getUint32(0, true);
    const headerLength = version === 3 ? 16 : 8;
    let position = 8 + sizeLength;
    if (byteLength < position + headerLength || (file.size > 0 && byteLength > file.size)) {
      throw new Error('Invalid GLB file length.');
    }

    const chunks: GLBSourceChunk[] = [];
    while (position < byteLength) {
      if (headerLength > byteLength - position) {
        throw new Error('Incomplete GLB chunk header.');
      }
      const header = new DataView(await readExact(file, position, headerLength, signal));
      const type = header.getUint32(version === 3 ? 0 : 4, true);
      const payloadLength = version === 3 ? readSafeLength(header, 8) : header.getUint32(0, true);
      if (version === 3 && header.getUint32(4, true) !== 0) {
        throw new Error('Unsupported GLB chunk encoding.');
      }
      position += headerLength;
      if (payloadLength > byteLength - position || (version === 2 && payloadLength % 4 !== 0)) {
        throw new Error('Invalid GLB chunk length.');
      }

      chunks.push(
        Object.freeze({index: chunks.length, type, byteOffset: position, byteLength: payloadLength})
      );
      position += payloadLength;
      if (version === 3 && position < byteLength) {
        const padding = getGLBV3ChunkPadding(payloadLength);
        if (byteLength - position - padding < headerLength) {
          throw new Error('Incomplete GLB chunk after alignment padding.');
        }
        position += padding;
      }
    }
    return new GLBSource(file, version, byteLength, chunks);
  }

  /** Reads just the indexed payload. */
  async readChunk(index: number, signal?: AbortSignal): Promise<ArrayBuffer> {
    const chunk = this.chunks[index];
    if (!chunk) {
      throw new Error(`Invalid GLB chunk index ${index}.`);
    }
    return await readExact(this.file, chunk.byteOffset, chunk.byteLength, signal);
  }

  /** Reads the raw main JSON payload. */
  async readJSONBytes(signal?: AbortSignal): Promise<Uint8Array> {
    return new Uint8Array(await this.readChunk(this.jsonChunkIndex, signal));
  }

  /** Reads just the byte range of a GLB-backed bufferView, resolving the layout lazily. */
  async readBufferView(index: number, signal?: AbortSignal): Promise<ArrayBuffer> {
    const layout: Pick<GLTF, 'buffers' | 'bufferViews'> =
      this.layout ?? JSON.parse(new TextDecoder().decode(await this.readJSONBytes(signal)));
    this.layout = layout;
    const view = layout.bufferViews?.[index];
    const buffer = view && layout.buffers?.[view.buffer];
    if (!buffer || buffer.uri !== undefined) {
      throw new Error(`GLB bufferView ${index} is not backed by a GLB chunk.`);
    }

    const implicitChunk =
      view.buffer === 0 && this.jsonChunkIndex === 0 && this.chunks[1]?.type === BINARY_CHUNK_TYPE
        ? 1
        : undefined;
    const chunkIndex = this.version === 3 ? (buffer.chunk ?? implicitChunk) : implicitChunk;
    const chunk = chunkIndex === undefined ? undefined : this.chunks[chunkIndex];
    const start = view.byteOffset ?? 0;
    const length = view.byteLength;
    if (
      !chunk ||
      !Number.isSafeInteger(buffer.byteLength) ||
      buffer.byteLength > chunk.byteLength ||
      !Number.isSafeInteger(start) ||
      start < 0 ||
      !Number.isSafeInteger(length) ||
      length <= 0 ||
      length > buffer.byteLength - start
    ) {
      throw new Error(`Invalid GLB bufferView ${index} byte range.`);
    }
    return await readExact(this.file, chunk.byteOffset + start, length, signal);
  }
}

/** Reads a known range and rejects truncated responses. */
async function readExact(
  file: ReadableFile,
  offset: number,
  length: number,
  signal?: AbortSignal
): Promise<ArrayBuffer> {
  signal?.throwIfAborted();
  const bytes = length ? await file.read(offset, length, signal) : new ArrayBuffer(0);
  signal?.throwIfAborted();
  if (bytes.byteLength !== length) {
    throw new Error('Unexpected end of GLB file.');
  }
  return bytes;
}

/** Reads a little-endian length that can be represented by the range API. */
function readSafeLength(view: DataView, offset: number): number {
  const length = view.getBigUint64(offset, true);
  if (length > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error('GLB length exceeds the JavaScript safe integer range.');
  }
  return Number(length);
}

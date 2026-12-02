// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table} from 'apache-arrow';
import {getGLBV3ChunkPadding} from '../gltf-utils/glb-layout';
import type {GLBEncodeOptions} from './encode-glb';

/** Magic value for the ASCII glTF file signature. */
const GLB_MAGIC = 0x46546c67;
/** GLB chunk marker for a JSON payload. */
const JSON_CHUNK_TYPE = 0x4e4f534a;
/** GLB chunk marker for a binary payload. */
const BIN_CHUNK_TYPE = 0x004e4942;

/** Rebuilds a GLB v2 or v3 envelope from the loader's raw Arrow chunk rows. */
export function encodeGLBChunkTable(
  table: Table,
  byteOffset: number,
  options: GLBEncodeOptions
): ArrayBuffer {
  const chunkTypes = table.getChild('chunkType');
  const chunkIndices = table.getChild('chunkIndex');
  const chunkOffsets = table.getChild('chunkOffset');
  const chunkLengths = table.getChild('chunkByteLength');
  const chunkPayloads = table.getChild('chunkData');
  if (!chunkTypes || !chunkIndices || !chunkOffsets || !chunkLengths || !chunkPayloads) {
    throw new Error(
      'GLBWriter requires a raw GLB chunk table. Use GLBLoader with glb.layout "chunks".'
    );
  }

  const version = Number(table.schema.metadata.get('glb.version'));
  if (version !== 2 && version !== 3) {
    throw new Error('GLBWriter requires a GLB v2 or v3 chunk table.');
  }
  if (options.version !== undefined && options.version !== version) {
    throw new Error('GLBWriter cannot change the version of a raw GLB chunk table.');
  }

  const fileLength = Number(table.schema.metadata.get('glb.byteLength'));
  const fileHeaderLength = version === 3 ? 16 : 12;
  const chunkHeaderLength = version === 3 ? 16 : 8;
  if (
    !Number.isSafeInteger(byteOffset) ||
    byteOffset < 0 ||
    !Number.isSafeInteger(fileLength) ||
    !Number.isSafeInteger(byteOffset + fileLength) ||
    fileLength <= fileHeaderLength + chunkHeaderLength ||
    (version === 2 && (fileLength > 0xffffffff || fileLength % 4 !== 0))
  ) {
    throw new Error('Invalid GLB chunk table file length or output offset.');
  }

  const chunks: {offset: number; type: number; length: number}[] = [];
  const slices: {offset: number; payload: Uint8Array}[] = [];
  let outputOffset = fileHeaderLength;
  let chunkIndex = -1;
  let chunkType = -1;
  let chunkLength = 0;
  let bytesWritten = 0;
  let hasJSON = false;

  for (let row = 0; row < table.numRows; row++) {
    const index = chunkIndices.get(row);
    const type = chunkTypes.get(row);
    const offset = chunkOffsets.get(row);
    const length = chunkLengths.get(row);
    const payload = chunkPayloads.get(row);
    if (
      typeof index !== 'number' ||
      !Number.isSafeInteger(index) ||
      typeof type !== 'number' ||
      !Number.isInteger(type) ||
      type < 0 ||
      type > 0xffffffff ||
      typeof offset !== 'bigint' ||
      typeof length !== 'bigint' ||
      length < 0n ||
      length > BigInt(fileLength) ||
      !(payload instanceof Uint8Array)
    ) {
      throw new Error('Invalid GLB chunk table row.');
    }

    if (index !== chunkIndex) {
      if (index !== chunkIndex + 1 || bytesWritten !== chunkLength) {
        throw new Error('GLB chunk table rows must contain complete chunks in order.');
      }
      if (version === 3 && chunkIndex >= 0) outputOffset += getGLBV3ChunkPadding(chunkLength);
      chunkIndex = index;
      chunkType = type;
      chunkLength = Number(length);
      bytesWritten = 0;
      if (
        outputOffset + chunkHeaderLength + chunkLength > fileLength ||
        (type === JSON_CHUNK_TYPE && !hasJSON && chunkLength === 0) ||
        (version === 2 &&
          (chunkLength % 4 !== 0 ||
            (index === 0) !== (type === JSON_CHUNK_TYPE) ||
            (type === BIN_CHUNK_TYPE && index !== 1)))
      ) {
        throw new Error('Invalid GLB chunk table chunk header.');
      }
      hasJSON ||= type === JSON_CHUNK_TYPE;
      chunks.push({offset: outputOffset, type, length: chunkLength});
      outputOffset += chunkHeaderLength;
    }

    if (
      type !== chunkType ||
      length !== BigInt(chunkLength) ||
      offset !== BigInt(bytesWritten) ||
      bytesWritten + payload.byteLength > chunkLength
    ) {
      throw new Error('GLB chunk table contains an invalid payload slice.');
    }
    slices.push({offset: outputOffset, payload});
    bytesWritten += payload.byteLength;
    outputOffset += payload.byteLength;
  }

  if (!hasJSON || bytesWritten !== chunkLength || outputOffset !== fileLength) {
    throw new Error('GLB chunk table does not contain a complete container.');
  }
  const buffer = new ArrayBuffer(byteOffset + fileLength);
  const view = new DataView(buffer, byteOffset, fileLength);
  const bytes = new Uint8Array(buffer, byteOffset, fileLength);
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, version, true);
  if (version === 3) view.setBigUint64(8, BigInt(fileLength), true);
  else view.setUint32(8, fileLength, true);

  for (const chunk of chunks) {
    if (version === 3) {
      view.setUint32(chunk.offset, chunk.type, true);
      view.setBigUint64(chunk.offset + 8, BigInt(chunk.length), true);
    } else {
      view.setUint32(chunk.offset, chunk.length, true);
      view.setUint32(chunk.offset + 4, chunk.type, true);
    }
  }
  for (const slice of slices) {
    bytes.set(slice.payload, slice.offset);
  }
  return buffer;
}

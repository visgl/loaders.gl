// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table} from 'apache-arrow';
import {getGLBJSONBytes, type GLB} from '@loaders.gl/scene/glb';

/** Reads an atomic GLB chunk table for assertions that inspect both JSON and binary ranges. */
export function readGLBForTest(table: Table): GLB {
  const jsonBytes = getGLBJSONBytes(table);
  const types = table.getChild('chunkType')!;
  const indices = table.getChild('chunkIndex')!;
  const data = table.getChild('chunkData')!;
  const binChunks: GLB['binChunks'] = [];
  for (let row = 0; row < table.numRows; row++) {
    if (types.get(row) === 0x004e4942) {
      const bytes: Uint8Array<ArrayBuffer> = data.get(row);
      binChunks.push({
        chunkIndex: indices.get(row),
        byteOffset: bytes.byteOffset,
        byteLength: bytes.byteLength,
        arrayBuffer: bytes.buffer
      });
    }
  }
  return {
    type: 'glTF',
    version: Number(table.schema.metadata.get('glb.version')),
    header: {
      byteLength: Number(table.schema.metadata.get('glb.byteLength')),
      byteOffset: Number(table.schema.metadata.get('glb.byteOffset')),
      hasBinChunk: binChunks.length > 0
    },
    json: jsonBytes ? JSON.parse(new TextDecoder().decode(jsonBytes)) : {},
    jsonChunkIndex: Number(table.schema.metadata.get('glb.jsonChunkIndex')),
    binChunks
  };
}

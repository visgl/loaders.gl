// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table} from 'apache-arrow';

/** Returns the main GLB JSON payload from a raw chunk table without decoding it. */
export function getGLBJSONBytes(table: Table): Uint8Array | null {
  const chunkTypes = table.getChild('chunkType');
  const chunkIndices = table.getChild('chunkIndex');
  const chunkData = table.getChild('chunkData');
  const primaryIndex = table.schema.metadata.get('glb.jsonChunkIndex');
  for (let index = 0; chunkTypes && chunkData && index < table.numRows; index++) {
    if (
      chunkTypes.get(index) === 0x4e4f534a &&
      (primaryIndex === undefined || chunkIndices?.get(index) === Number(primaryIndex))
    ) {
      return chunkData.get(index);
    }
  }
  return null;
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** GLB v3 pads between payloads and the next header, outside the declared chunk length. */
export function getGLBV3ChunkPadding(payloadLength: number): number {
  return (8 - (payloadLength % 8)) % 8;
}

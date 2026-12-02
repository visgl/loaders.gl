// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {WriterWithEncoder, WriterOptions} from '@loaders.gl/core/loader-utils';
import type {GLBWriterInput} from './glb-writer-types';
import {encodeGLBChunkTable} from './lib/encoders/encode-glb-chunk-table';
import type {GLBEncodeOptions} from './lib/encoders/encode-glb';
import {encodeGLBSync} from './lib/encoders/encode-glb';
import {GLB_WRITER_METADATA} from './glb-writer-types';

export type {GLBChunk} from './lib/types/glb-types';

export type GLBWriterOptions = WriterOptions & {
  glb?: GLBEncodeOptions;
  /** Output offset for the start of the GLB container. */
  byteOffset?: number;
};

/**
 * GLB exporter
 * GLB is the binary container format for GLTF
 */
export const GLBWriter = {
  ...GLB_WRITER_METADATA,
  encode: async (glb, options: GLBWriterOptions = {}) => encodeSync(glb, options),
  encodeSync
} as const satisfies WriterWithEncoder<GLBWriterInput, never, GLBWriterOptions>;

/** Encodes a structured GLB or a raw Arrow chunk table. */
function encodeSync(glb: GLBWriterInput, options?: GLBWriterOptions): ArrayBuffer {
  const {byteOffset = 0} = options ?? {};
  const glbOptions = options?.glb ?? {};

  if ('schema' in glb && 'getChild' in glb) {
    return encodeGLBChunkTable(glb, byteOffset, glbOptions);
  }
  if (!('json' in glb)) {
    throw new Error('GLBWriter requires a GLB object or a raw GLB chunk table.');
  }

  // Calculate length and allocate buffer
  const byteLength = encodeGLBSync(glb, null, byteOffset, glbOptions);
  const arrayBuffer = new ArrayBuffer(byteLength);

  // Encode into buffer
  const dataView = new DataView(arrayBuffer);
  encodeGLBSync(glb, dataView, byteOffset, glbOptions);

  return arrayBuffer;
}

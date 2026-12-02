// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Loader, StrictLoaderOptions} from '@loaders.gl/core/loader-utils';
import type {GLB} from './lib/types/glb-types';
import type {GLBBufferViewBatch} from './lib/parsers/parse-glb-buffer-views';
import type {GLBChunkBatch} from './lib/parsers/parse-glb-in-batches';
import type {ParseGLBOptions} from './lib/parsers/parse-glb';
import {VERSION} from './lib/utils/version';
import {GLBFormat} from './gltf-format';

/** The legacy single-batch result of a whole-file GLB parse. */
export type GLBWholeFileBatch = {
  /** Whole-file results use the generic batch shape. */
  shape: 'unknown';
  /** The wrapper contains parsed data. */
  batchType: 'data';
  /** Parsed GLB container. */
  data: GLB;
  /** Number of containers in the batch. */
  length: 1;
  /** GLB media type. */
  mimeType: 'model/gltf-binary';
};

/** Result of the GLB batch API, selected by the streaming options. */
export type GLBLoaderBatch = GLBChunkBatch | GLBBufferViewBatch | GLBWholeFileBatch;

/** GLB loader options */
export type GLBLoaderOptions = StrictLoaderOptions & {
  glb?: {
    /** GLB Parser Options */
    glb?: ParseGLBOptions;
    /** GLB specific: byteOffset to start parsing from */
    byteOffset?: number;
    strict?: boolean;
    /** Yield Arrow payload slices from a GLB v2 stream. @default false */
    streamChunks?: boolean;
    /** Yield JSON then complete embedded bufferViews. Takes priority over streamChunks. @default false */
    streamBufferViews?: boolean;
  };
};

/** Preloads the parser-bearing GLB loader implementation. */
async function preload() {
  const {GLBLoaderWithParser} = await import('@loaders.gl/scene/glb/parser');
  return GLBLoaderWithParser;
}

/** Metadata-only GLB loader for the binary glTF container format. */
export const GLBLoader = {
  dataType: null as unknown as GLB,
  batchType: null as unknown as GLBLoaderBatch,
  ...GLBFormat,
  version: VERSION,
  preload,
  options: {
    glb: {
      strict: false, // Enables deprecated XVIZ support (illegal CHUNK formats)
      streamChunks: false,
      streamBufferViews: false
    }
  }
} as const satisfies Loader<GLB, GLBLoaderBatch, GLBLoaderOptions>;

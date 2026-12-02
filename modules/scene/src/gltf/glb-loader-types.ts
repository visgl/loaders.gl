// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Loader, StrictLoaderOptions} from '@loaders.gl/core/loader-utils';
import type {GLBBufferViewBatch, GLBBufferViewTable} from './lib/parsers/parse-glb-buffer-views';
import type {GLBChunkBatch, GLBChunkTable} from './lib/parsers/parse-glb-in-batches';
import type {ParseGLBOptions} from './lib/parsers/parse-glb';
import {VERSION} from './lib/utils/version';
import {GLBFormat} from './gltf-format';

/** Atomic Arrow result, selected by glb.layout. */
export type GLBLoaderData = GLBChunkTable | GLBBufferViewTable;

/** Streaming Arrow result, selected by glb.layout. */
export type GLBLoaderBatch = GLBChunkBatch | GLBBufferViewBatch;

/** GLB loader options */
export type GLBLoaderOptions = StrictLoaderOptions & {
  glb?: ParseGLBOptions & {
    /** GLB specific: byteOffset to start parsing from */
    byteOffset?: number;
    /** GLBLoader returns native Arrow. @default 'arrow' */
    shape?: 'arrow';
    /** Selects raw chunks or complete embedded GLB v2 or v3 bufferViews. @default 'chunks' */
    layout?: 'chunks' | 'buffer-views';
    /** Overrides the URL of the prebuilt GLB worker. */
    workerUrl?: string;
  };
};

/** Preloads the parser-bearing GLB loader implementation. */
async function preload() {
  const {GLBLoaderWithParser} = await import('@loaders.gl/scene/glb/parser');
  return GLBLoaderWithParser;
}

/** Metadata-only GLB loader for the binary glTF container format. */
export const GLBLoader = {
  dataType: null as unknown as GLBLoaderData,
  defaultShape: 'arrow',
  supportsNativeArrow: true,
  batchType: null as unknown as GLBLoaderBatch,
  ...GLBFormat,
  version: VERSION,
  worker: true,
  /** Keeps a single GLB parser alive across input slices. */
  workerInBatches: true,
  workerNode: 'glb-worker-node.cjs',
  workerSourceNode: 'gltf/workers/glb-worker-node.ts',
  preload,
  options: {
    glb: {
      strict: false, // Enables deprecated XVIZ support (illegal CHUNK formats)
      shape: 'arrow',
      layout: 'chunks'
    }
  }
} as const satisfies Loader<GLBLoaderData, GLBLoaderBatch, GLBLoaderOptions>;

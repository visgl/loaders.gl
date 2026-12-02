// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {LoaderContext, LoaderWithParser} from '@loaders.gl/core/loader-utils';
import type {GLB} from './lib/types/glb-types';
import {concatenateArrayBuffersAsync} from '@loaders.gl/core/loader-utils';
import {parseGLBBufferViewsInBatches} from './lib/parsers/parse-glb-buffer-views';
import {parseGLBInBatches} from './lib/parsers/parse-glb-in-batches';
import {parseGLBSync} from './lib/parsers/parse-glb';
import {GLBLoader as GLBLoaderMetadata} from './glb-loader-types';
import type {GLBLoaderBatch, GLBLoaderOptions} from './glb-loader-types';

export type {GLBLoaderOptions} from './glb-loader-types';

const {preload: _GLBLoaderPreload, ...GLBLoaderMetadataWithoutPreload} = GLBLoaderMetadata;

/**
 * GLB Loader -
 * GLB is the binary container format for GLTF
 */
export const GLBLoaderWithParser = {
  ...GLBLoaderMetadataWithoutPreload,
  parse,
  parseSync,
  parseInBatches
} as const satisfies LoaderWithParser<GLB, GLBLoaderBatch, GLBLoaderOptions>;

async function parse(arrayBuffer: ArrayBuffer, options?: GLBLoaderOptions): Promise<GLB> {
  return parseSync(arrayBuffer, options);
}

function parseSync(arrayBuffer: ArrayBuffer, options?: GLBLoaderOptions): GLB {
  const glb: GLB = {} as GLB;
  parseGLBSync(glb, arrayBuffer, options?.glb?.byteOffset || 0, options?.glb);
  return glb;
}

/** Selects incremental GLB v2 batches or the legacy whole-file batch. */
async function* parseInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  options?: GLBLoaderOptions,
  context?: LoaderContext
): AsyncIterable<GLBLoaderBatch> {
  const byteOffset = options?.glb?.byteOffset ?? 0;
  const signal = options?.signal ?? context?.signal;
  if (options?.glb?.streamBufferViews) {
    yield* parseGLBBufferViewsInBatches(input, byteOffset, signal);
    return;
  }
  if (options?.glb?.streamChunks) {
    yield* parseGLBInBatches(input, byteOffset, signal);
    return;
  }

  yield {
    shape: 'unknown',
    batchType: 'data',
    data: parseSync(await concatenateArrayBuffersAsync(input), options),
    length: 1,
    mimeType: GLBLoaderMetadata.mimeTypes[0]
  };
}

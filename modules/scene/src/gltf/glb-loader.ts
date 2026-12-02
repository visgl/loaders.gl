// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {LoaderContext, LoaderWithParser} from '@loaders.gl/core/loader-utils';
import type {GLB} from './lib/types/glb-types';
import {
  makeGLBBufferViewTable,
  parseGLBBufferViewsInBatches
} from './lib/parsers/parse-glb-buffer-views';
import {parseGLBChunkTable, parseGLBInBatches} from './lib/parsers/parse-glb-in-batches';
import {GLB_CHUNK_TYPE_JSON, parseGLBSync} from './lib/parsers/parse-glb';
import {GLBLoader as GLBLoaderMetadata} from './glb-loader-types';
import type {GLBLoaderBatch, GLBLoaderData, GLBLoaderOptions} from './glb-loader-types';

export type {GLBLoaderOptions} from './glb-loader-types';

const {preload: _GLBLoaderPreload, ...GLBLoaderMetadataWithoutPreload} = GLBLoaderMetadata;

/** Loads raw GLB chunks or completed embedded views as native Arrow data. */
export const GLBLoaderWithParser = {
  ...GLBLoaderMetadataWithoutPreload,
  parse,
  parseSync,
  parseInBatches
} as const satisfies LoaderWithParser<GLBLoaderData, GLBLoaderBatch, GLBLoaderOptions>;

/** Parses an atomic GLB result asynchronously. */
async function parse(
  arrayBuffer: ArrayBuffer,
  options?: GLBLoaderOptions,
  context?: LoaderContext
): Promise<GLBLoaderData> {
  return parseSync(arrayBuffer, options, context);
}

/** Returns a raw chunk table or an embedded bufferView table. */
function parseSync(
  arrayBuffer: ArrayBuffer,
  options?: GLBLoaderOptions,
  context?: LoaderContext
): GLBLoaderData {
  (options?.signal ?? context?.signal)?.throwIfAborted();
  const config = options?.glb;
  const byteOffset = config?.byteOffset ?? 0;
  if (config?.layout !== 'buffer-views') {
    return parseGLBChunkTable(arrayBuffer, byteOffset, config);
  }

  const glb = {} as GLB;
  let json = '';
  parseGLBSync(glb, arrayBuffer, byteOffset, {...config, strict: true}, (type, index, bytes) => {
    if (type === GLB_CHUNK_TYPE_JSON && index === 0) {
      json = new TextDecoder().decode(bytes);
    }
  });
  return makeGLBBufferViewTable(glb, json);
}

/** Emits the requested Arrow rows as their payloads arrive. */
async function* parseInBatches(
  input:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  options?: GLBLoaderOptions,
  context?: LoaderContext
): AsyncIterable<GLBLoaderBatch> {
  const byteOffset = options?.glb?.byteOffset ?? 0;
  const signal = options?.signal ?? context?.signal;
  if (options?.glb?.layout === 'buffer-views') {
    yield* parseGLBBufferViewsInBatches(input, byteOffset, signal);
  } else {
    yield* parseGLBInBatches(input, byteOffset, signal, options?.glb);
  }
}

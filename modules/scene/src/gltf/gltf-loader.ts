// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {
  LoaderContext,
  LoaderWithParser,
  StrictLoaderOptions
} from '@loaders.gl/core/loader-utils';
import type {GLTFRequestContext} from './lib/gltf-utils/schedule-gltf-request';
import type {DracoLoaderOptions} from '../draco-loader-types';
import type {ImageLoaderOptions} from '@loaders.gl/images/image';
import type {BasisLoaderOptions} from '@loaders.gl/images/basis';
import type {TextureLoaderOptions} from '@loaders.gl/images/texture';
import type {ParseGLTFOptions} from './lib/parsers/parse-gltf';
import type {GLTFWithBuffers} from './lib/types/gltf-types';
import type {GLBLoaderOptions} from './glb-loader-types';
import {parseGLTF, parseGLTFResponse} from './lib/parsers/parse-gltf';
import {GLTFLoader as GLTFLoaderMetadata} from './gltf-loader-types';

const {preload: _GLTFLoaderPreload, ...GLTFLoaderMetadataWithoutPreload} = GLTFLoaderMetadata;

/**
 * GLTF loader options
 */
export type GLTFLoaderOptions = StrictLoaderOptions &
  ImageLoaderOptions &
  Pick<BasisLoaderOptions, 'basis'> &
  TextureLoaderOptions &
  GLBLoaderOptions &
  DracoLoaderOptions & {
    gltf?: ParseGLTFOptions;
  };

/**
 * GLTF loader
 */
export const GLTFLoaderWithParser = {
  ...GLTFLoaderMetadataWithoutPreload,
  parse,
  parseResponse
} as const satisfies LoaderWithParser<GLTFWithBuffers, never, GLTFLoaderOptions>;

export async function parse(
  arrayBuffer,
  options: GLTFLoaderOptions = {},
  context
): Promise<GLTFWithBuffers> {
  // Apps can call the parse method directly, we so apply default options here
  const load = prepareGLTFLoad(options, context);
  const byteOffset = options?.glb?.byteOffset || 0;
  const gltf = {};
  return await parseGLTF(
    gltf as GLTFWithBuffers,
    arrayBuffer,
    byteOffset,
    load.options,
    load.context
  );
}

/** Uses progressive GLB loading for opted-in responses with a readable body. */
async function parseResponse(
  response: Response,
  options?: GLTFLoaderOptions,
  context?: LoaderContext
): Promise<GLTFWithBuffers | undefined> {
  if (
    !options?.gltf?.streamGLB ||
    options.gltf.loadImages === false ||
    options.glb?.byteOffset ||
    !response.body ||
    !context
  ) {
    return undefined;
  }
  const load = prepareGLTFLoad(options, context);
  return await parseGLTFResponse(response.body, load.options, load.context);
}

/** Shares one abort signal between response reads, child parses, and resource fetches. */
function prepareGLTFLoad(
  options: GLTFLoaderOptions,
  context: GLTFRequestContext
): {options: GLTFLoaderOptions; context: GLTFRequestContext} {
  const mergedOptions: GLTFLoaderOptions = {...GLTFLoaderWithParser.options, ...options};
  mergedOptions.gltf = {...GLTFLoaderWithParser.options.gltf, ...mergedOptions.gltf};
  const requestScheduler = mergedOptions.core?.requestScheduler;
  if (requestScheduler) {
    // Keep the live scheduler on the parser context instead of forwarding it to child options.
    mergedOptions.core = {...mergedOptions.core};
    delete mergedOptions.core.requestScheduler;
    context = {...context, requestScheduler};
  }
  const fetchOptions = options.core?.fetch;
  const signal =
    options.signal ??
    context?.signal ??
    (fetchOptions && typeof fetchOptions === 'object'
      ? (fetchOptions.signal ?? undefined)
      : undefined);
  if (!signal) {
    return {options: mergedOptions, context};
  }

  signal.throwIfAborted();
  return {
    options: {...mergedOptions, signal},
    context: context && {
      ...context,
      signal,
      fetch: (resource, init) => {
        const requestSignal =
          init?.signal && init.signal !== signal ? AbortSignal.any([signal, init.signal]) : signal;
        requestSignal.throwIfAborted();
        return context.fetch(resource, {...init, signal: requestSignal});
      }
    }
  };
}

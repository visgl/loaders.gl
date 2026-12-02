// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {
  LoaderContext,
  LoaderWithParser,
  StrictLoaderOptions
} from '@loaders.gl/core/loader-utils';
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
  const mergedOptions = {...GLTFLoaderWithParser.options, ...options};
  mergedOptions.gltf = {...GLTFLoaderWithParser.options.gltf, ...mergedOptions.gltf};

  const byteOffset = options?.glb?.byteOffset || 0;
  const gltf = {};
  return await parseGLTF(gltf as GLTFWithBuffers, arrayBuffer, byteOffset, mergedOptions, context);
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
  const mergedOptions = {...GLTFLoaderWithParser.options, ...options};
  mergedOptions.gltf = {...GLTFLoaderWithParser.options.gltf, ...mergedOptions.gltf};
  return await parseGLTFResponse(response.body, mergedOptions, context);
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Loader, StrictLoaderOptions} from '@loaders.gl/core/loader-utils';
import type {DracoLoaderOptions} from '../draco-loader-types';
import {VERSION} from './lib/utils/version';
import type {ImageLoaderOptions} from '@loaders.gl/images/image';
import type {BasisLoaderOptions} from '@loaders.gl/images/basis';
import type {TextureLoaderOptions} from '@loaders.gl/images/texture';
import type {GLTFWithBuffers} from './lib/types/gltf-types';
import type {GLBLoaderOptions} from './glb-loader-types';
import type {ParseGLTFOptions} from './lib/parsers/parse-gltf';
import {GLTFFormat} from './gltf-format';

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
    /** Options forwarded to an injected SPZ loader. The source frame is always LUF for glTF. */
    splats?: {
      shape?: 'arrow';
      sourceCoordinateSystem?: 'RUB' | 'LUF' | 'RUF' | 'UNSPECIFIED';
      targetCoordinateSystem?: 'RUB' | 'LUF' | 'RUF' | 'UNSPECIFIED';
    };
  };

/** Preloads the parser-bearing glTF loader implementation. */
async function preload() {
  const {GLTFLoaderWithParser} = await import('@loaders.gl/scene/gltf/parser');
  return GLTFLoaderWithParser;
}

/** Metadata-only glTF loader. */
export const GLTFLoader = {
  dataType: null as unknown as GLTFWithBuffers,
  batchType: null as never,
  ...GLTFFormat,
  version: VERSION,
  preload,

  options: {
    gltf: {
      normalize: true, // Normalize glTF v1 to glTF v2 format (not yet stable)
      loadBuffers: true, // Fetch any linked .BIN buffers, decode base64
      loadFiles: false, // Resolve generic glTF 2.1 file references on demand
      loadExternalAssets: false, // Recursively parse glTF 2.1 external assets
      requestScheduler: undefined, // Caller-owned scheduler for external resource transfers
      streamGLB: false, // Decode GLB v2 or v3 images during download when requested
      loadImages: true, // Create image objects
      maxTextureDimension: undefined,
      loadAudio: true, // Load encoded KHR_audio_emitter clips
      decompressMeshes: true // Decompress Draco and KHR/EXT meshopt encoded data
    }
  }
} as const satisfies Loader<GLTFWithBuffers, never, GLTFLoaderOptions>;

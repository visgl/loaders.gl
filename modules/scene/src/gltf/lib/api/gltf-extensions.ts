import * as KHR_accessor_float64 from '../extensions/KHR_accessor_float64';
// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/* eslint-disable camelcase */
import type {GLTF} from '../types/gltf-json-schema';
import type {GLTFWithBuffers} from '../types/gltf-types';
import type {GLTFLoaderOptions} from '../../gltf-loader-types';
import {GLTFWriterOptions} from '../../gltf-writer';

// GLTF 1.0 extensions (decode only)
// import * as KHR_binary_gltf from './KHR_draco_mesh_compression';

// GLTF 2.0 Vendor extensions
import * as EXT_mesh_features from '../extensions/EXT_mesh_features';
import * as EXT_structural_metadata from '../extensions/EXT_structural_metadata';
import * as KHR_gaussian_splatting from '../extensions/KHR_gaussian_splatting';
import * as EXT_primitive_voxels from '../extensions/EXT_primitive_voxels';
import * as EXT_mesh_polygon from '../extensions/EXT_mesh_polygon';
import * as MPEG_audio_spatial from '../extensions/MPEG_audio_spatial';
import * as KHR_audio_emitter from '../extensions/KHR_audio_emitter';

// GLTF 2.0 Khronos extensions (decode/encode)
import * as EXT_meshopt_compression from '../extensions/EXT_meshopt_compression';
import * as KHR_meshopt_compression from '../extensions/KHR_meshopt_compression';
import * as EXT_texture_webp from '../extensions/EXT_texture_webp';
import * as EXT_texture_avif from '../extensions/EXT_texture_avif';
import * as MSFT_texture_dds from '../extensions/MSFT_texture_dds';
import * as KHR_texture_basisu from '../extensions/KHR_texture_basisu';
import * as KHR_draco_mesh_compression from '../extensions/KHR_draco_mesh_compression';
import * as KHR_texture_transform from '../extensions/KHR_texture_transform';
import * as KHR_mesh_primitive_restart from '../extensions/KHR_mesh_primitive_restart';

// Deprecated. These should be handled by rendering library (e.g. luma.gl), not the loader.
import * as KHR_lights_punctual from '../extensions/deprecated/KHR_lights_punctual';
import * as KHR_materials_unlit from '../extensions/deprecated/KHR_materials_unlit';
import * as KHR_techniques_webgl from '../extensions/deprecated/KHR_techniques_webgl';
import * as EXT_feature_metadata from '../extensions/deprecated/EXT_feature_metadata';

type GLTFExtensionPlugin = {
  name: string;
  preprocess?: (
    gltfData: GLTFWithBuffers,
    options: GLTFLoaderOptions,
    context
  ) => void | Promise<void>;
  decode?: (
    gltfData: {
      json: GLTF;
      buffers: {arrayBuffer: ArrayBuffer; byteOffset: number; byteLength: number}[];
    },
    options: GLTFLoaderOptions,
    context
  ) => Promise<void>;
  encode?: (gltfData: {json: GLTF}, options: GLTFWriterOptions) => void;
};

/**
 * List of extensions processed by the GLTFLoader
 * Note that may extensions can only be handled on the rendering stage and are left out here
 * These are just extensions that can be handled fully or partially during loading.
 */
export const EXTENSIONS: GLTFExtensionPlugin[] = [
  KHR_accessor_float64,
  // 1.0
  // KHR_binary_gltf is handled separately - must be processed before other parsing starts
  // KHR_binary_gltf,

  // 2.0
  // Decode compression before metadata and feature extensions: meshopt populates buffer
  // views, while Draco replaces compressed attribute references with decoded accessors
  // consumed by EXT_mesh_features.
  KHR_meshopt_compression,
  EXT_meshopt_compression,
  KHR_draco_mesh_compression,
  EXT_structural_metadata,
  EXT_mesh_features,
  KHR_gaussian_splatting,
  EXT_primitive_voxels,
  KHR_mesh_primitive_restart,
  EXT_mesh_polygon,
  MPEG_audio_spatial,
  KHR_audio_emitter,
  EXT_texture_webp,
  EXT_texture_avif,
  // Compressed textures take precedence over browser image formats when available.
  MSFT_texture_dds,
  // BasisU remains preferred when both compressed alternatives are provided.
  KHR_texture_basisu,
  KHR_lights_punctual,
  KHR_materials_unlit,
  KHR_techniques_webgl,
  KHR_texture_transform,
  EXT_feature_metadata
];

/**
 * List of extensions processed by the GLTFWriter
 */
const EXTENSIONS_ENCODING: GLTFExtensionPlugin[] = [
  KHR_materials_unlit,
  EXT_structural_metadata,
  EXT_mesh_features
];

/** Call before any resource loading starts */
export async function preprocessExtensions(gltf, options: GLTFLoaderOptions = {}, context?) {
  const extensions = EXTENSIONS.filter(extension => useExtension(extension.name, options));
  const signal = options.signal ?? context?.signal;
  for (const extension of extensions) {
    signal?.throwIfAborted();
    await extension.preprocess?.(gltf, options, context);
  }
  signal?.throwIfAborted();
}

/** Call after resource loading */
export async function decodeExtensions(gltf, options: GLTFLoaderOptions = {}, context?) {
  const extensions = EXTENSIONS.filter(extension => useExtension(extension.name, options));
  const signal = options.signal ?? context?.signal;
  for (const extension of extensions) {
    signal?.throwIfAborted();
    // Await each decoder in EXTENSIONS order: later extensions consume buffers and
    // accessors populated by earlier decoders.
    await extension.decode?.(gltf, options, context);
  }
  signal?.throwIfAborted();
}

/** Call before resource writing */
export function encodeExtensions(gltf, options: GLTFWriterOptions = {}) {
  for (const extension of EXTENSIONS_ENCODING) {
    gltf = extension.encode?.(gltf, options) ?? gltf;
  }
  return gltf;
}

function useExtension(extensionName: string, options: GLTFLoaderOptions) {
  const excludes = options?.gltf?.excludeExtensions || {};
  if (Array.isArray(excludes)) return !excludes.includes(extensionName);
  const exclude = extensionName in excludes && !excludes[extensionName];
  return !exclude;
}

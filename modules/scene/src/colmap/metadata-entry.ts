// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import type {COLMAPSparseModel} from './types';
export * from './types';

// @ts-ignore __VERSION__ is injected during compilation.
const version = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'latest';

/** Load a sparse model by explicitly selecting this loader for cameras.bin. */
export const COLMAPLoader = {
  id: 'colmap',
  name: 'COLMAP sparse model',
  module: 'scene',
  version,
  extensions: [],
  mimeTypes: [],
  binary: true,
  options: {},
  dataType: null as unknown as COLMAPSparseModel,
  batchType: null as never,
  async preload() {
    return (await import('@loaders.gl/scene/colmap/parser')).COLMAPLoaderWithParser;
  }
} as const;

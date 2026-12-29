// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Loader, LoaderWithParser} from '@loaders.gl/core/loader-utils';
import type {Table} from 'apache-arrow';
import type {DracoMesh} from './lib/draco-types';
import {
  deserializeArrowWorkerResult,
  serializeArrowWorkerResult
} from '@loaders.gl/core/arrow-worker-transport';
import {VERSION} from './lib/utils/version';
import {DracoFormat} from './draco-format';
import {
  DRACO_LOADER_DEFAULT_OPTIONS,
  type DracoDecoderBackend,
  type DracoLoaderOptions
} from './draco-loader-options';

export type {DracoLoaderOptions} from './draco-loader-options';

/** Preloads the parser-bearing Draco loader implementation. */
async function preload(
  _url: string,
  options?: Record<string, unknown>
): Promise<LoaderWithParser<DracoMesh | Table, never, DracoLoaderOptions>> {
  const dracoLoaderOptions = options as DracoLoaderOptions | undefined;
  switch (getDracoBackend(dracoLoaderOptions)) {
    case 'wasm': {
      const {DracoWASMLoaderWithParser} = await import('@loaders.gl/scene/draco/wasm-parser');
      return DracoWASMLoaderWithParser;
    }

    case 'javascript': {
      const {DracoJavaScriptLoaderWithParser} = await import(
        '@loaders.gl/scene/draco/javascript-parser'
      );
      return DracoJavaScriptLoaderWithParser;
    }

    case 'draco3d': {
      const {Draco3DLoaderWithParser} = await import('@loaders.gl/scene/draco/draco3d-parser');
      return Draco3DLoaderWithParser;
    }

    default:
      throw new Error(`DracoLoader: unsupported backend "${dracoLoaderOptions?.draco?.backend}"`);
  }
}

/** Metadata-only worker loader for Draco3D compressed geometries. */
export const DracoLoader = {
  defaultShape: 'arrow',
  supportsNativeArrow: true,
  dataType: null as unknown as DracoMesh | Table,
  batchType: null as never,
  ...DracoFormat,
  // shapes: ['mesh'],
  version: VERSION,
  fetchBeforePreload: true,
  worker: true,
  workerReusable: true,
  /** Node test workers live with the Draco implementation. */
  workerSourceNode: 'draco/workers/draco-worker-node.ts',
  serializeWorkerResult: serializeArrowWorkerResult,
  deserializeWorkerResult: deserializeArrowWorkerResult,
  options: {
    draco: DRACO_LOADER_DEFAULT_OPTIONS
  },
  preload
} as const satisfies Loader<DracoMesh | Table, never, DracoLoaderOptions>;

/** Resolves the Draco decoder backend from loader options. */
function getDracoBackend(options?: DracoLoaderOptions): DracoDecoderBackend {
  if (options?.draco?.backend) {
    return options.draco.backend === 'js' ? 'javascript' : options.draco.backend;
  }
  return DracoLoader.options.draco.backend;
}

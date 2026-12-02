// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Loader} from '@loaders.gl/core/loader-utils';
import type {SWMMOutputOptions, SWMMOutputTables} from './swmm-types';

/** Options for the EPA SWMM binary output loader. */
export type SWMMOutputLoaderOptions = {
  /** Format-specific SWMM output options. */
  'swmm-out'?: SWMMOutputOptions;
};

/** Loader version. The build injects `__VERSION__`. */
// @ts-ignore __VERSION__ is injected by the build.
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'latest';

/** Number that starts and ends every SWMM binary output file. */
const SWMM_OUTPUT_MAGIC_NUMBER = 516114522;

/** Returns true if the first int32 (little-endian) is the SWMM output magic number. */
function testSWMMOutput(arrayBuffer: ArrayBuffer): boolean {
  return (
    arrayBuffer.byteLength >= 4 &&
    new DataView(arrayBuffer).getInt32(0, true) === SWMM_OUTPUT_MAGIC_NUMBER
  );
}

/** Preloads the SWMM output parser implementation. */
async function preload() {
  const {SWMMOutputLoaderWithParser} = await import('@loaders.gl/graphs/swmm-output-loader');
  return SWMMOutputLoaderWithParser;
}

/** Metadata-only loader for EPA SWMM binary `.out` result files. */
export const SWMMOutputLoader = {
  name: 'EPA SWMM output',
  id: 'swmm-out',
  module: 'graphs',
  version: VERSION,
  extensions: ['out'],
  mimeTypes: ['application/octet-stream'],
  binary: true,
  worker: false,
  supportsNativeArrow: true,
  tests: [testSWMMOutput],
  dataType: null as unknown as SWMMOutputTables,
  batchType: null as never,
  options: {'swmm-out': {variables: undefined}},
  preload
} as const satisfies Loader<SWMMOutputTables, never, SWMMOutputLoaderOptions>;

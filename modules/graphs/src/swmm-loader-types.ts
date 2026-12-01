// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Loader} from '@loaders.gl/core/loader-utils';
import type {SWMMTables} from './swmm-types';

/** Options for the EPA SWMM input loader. */
export type SWMMLoaderOptions = {
  /** Format-specific SWMM options. */
  swmm?: {
    /**
     * Coordinate reference system of the model, for example `EPSG:32164`.
     * SWMM files do not store a CRS. When set, the loader stores it as `swmm:crs`
     * in the Arrow schema metadata of the `nodes`, `edges` and `subcatchments` tables.
     */
    crs?: string;
  };
};

/** Loader version. The build injects `__VERSION__`. */
// @ts-ignore __VERSION__ is injected by the build.
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'latest';

/** Number of leading characters that the content sniff reads. */
const SNIFF_LENGTH = 4096;

/** Matches the section headers that identify a SWMM input file. */
const SWMM_SECTION_PATTERN = /\[(TITLE|OPTIONS|JUNCTIONS)\]/i;

/** Returns true if the first 4 kB of text contain a `[TITLE]`, `[OPTIONS]` or `[JUNCTIONS]` header. */
function testSWMMText(text: string): boolean {
  return SWMM_SECTION_PATTERN.test(text.slice(0, SNIFF_LENGTH));
}

/** Returns true if the first 4 kB of binary data contain a SWMM section header. */
function testSWMMBinary(arrayBuffer: ArrayBuffer): boolean {
  return testSWMMText(new TextDecoder().decode(arrayBuffer.slice(0, SNIFF_LENGTH)));
}

/** Preloads the SWMM parser implementation. */
async function preload() {
  const {SWMMLoaderWithParser} = await import('@loaders.gl/graphs/swmm-loader');
  return SWMMLoaderWithParser;
}

/** Metadata-only loader for EPA SWMM `.inp` input files. */
export const SWMMLoader = {
  name: 'EPA SWMM input',
  id: 'swmm',
  module: 'graphs',
  version: VERSION,
  extensions: ['inp'],
  mimeTypes: ['text/plain'],
  text: true,
  worker: false,
  supportsNativeArrow: true,
  tests: [testSWMMBinary],
  testText: testSWMMText,
  dataType: null as unknown as SWMMTables,
  batchType: null as never,
  options: {swmm: {crs: undefined}},
  preload
} as const satisfies Loader<SWMMTables, never, SWMMLoaderOptions>;

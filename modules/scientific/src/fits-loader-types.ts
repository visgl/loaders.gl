// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
/** Package version injected by the build. */
// @ts-ignore __VERSION__ is injected during compilation.
const VERSION = typeof __VERSION__ !== 'undefined' ? __VERSION__ : 'latest';
import type {Loader} from '@loaders.gl/core/loader-utils';
import type {FITSData} from './fits/parse-fits';
import {DEFAULT_FITS_MAX_PIXELS, type FITSLoaderOptions} from './fits/fits-options';

export type {FITSLoaderOptions} from './fits/fits-options';

/** Loads the attached FITS parser on demand. */
async function preload() {
  const {FITSLoaderWithParser} = await import('@loaders.gl/scientific/fits/parser');
  return FITSLoaderWithParser;
}

/** Metadata-only FITS loader for headers and images. */
export const FITSLoader = {
  name: 'FITS',
  id: 'fits',
  module: 'scientific',
  version: VERSION,
  extensions: ['fits', 'fit', 'fts'],
  mimeTypes: ['image/fits', 'application/fits'],
  binary: true,
  tests: ['SIMPLE  ='],
  dataType: null as unknown as FITSData,
  batchType: null as never,
  options: {
    fits: {
      hdus: undefined,
      maxPixels: DEFAULT_FITS_MAX_PIXELS,
      blankToNaN: false
    }
  },
  preload
} as const satisfies Loader<FITSData, never, FITSLoaderOptions>;

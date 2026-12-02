// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {SWMMOutputLoader, type SWMMOutputLoaderOptions} from './swmm-output-loader-types';
import {parseSWMMOut} from './lib/parse-swmm-out';

/** Parser-bearing loader for synchronous and asynchronous SWMM `.out` parsing. */
export const SWMMOutputLoaderWithParser = {
  ...SWMMOutputLoader,
  parse: async (data: ArrayBuffer, options?: SWMMOutputLoaderOptions) =>
    parseSWMMOut(data, options?.['swmm-out']),
  parseSync: (data: ArrayBuffer, options?: SWMMOutputLoaderOptions) =>
    parseSWMMOut(data, options?.['swmm-out'])
};

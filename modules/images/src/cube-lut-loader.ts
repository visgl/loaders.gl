// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {CubeLUTLoader, type CubeLUTLoaderOptions} from './cube-lut-loader-types';
import {parseCubeLUT} from './lut/parse-lut';
const {preload: _preload, ...metadata} = CubeLUTLoader;
/** Parses a text color lookup table. */
function parseTextSync(text: string, options?: CubeLUTLoaderOptions) {
  return parseCubeLUT(text, options?.lut?.strict);
}
/** Parser-bearing color lookup table loader. */
export const CubeLUTLoaderWithParser = {
  ...metadata,
  parseTextSync,
  parseText: async (text: string, options?: CubeLUTLoaderOptions) => parseTextSync(text, options),
  parse: async (data: ArrayBuffer, options?: CubeLUTLoaderOptions) =>
    parseTextSync(
      new TextDecoder('utf-8', {ignoreBOM: options?.lut?.strict}).decode(data),
      options
    ),
  parseSync: (data: ArrayBuffer, options?: CubeLUTLoaderOptions) =>
    parseTextSync(new TextDecoder('utf-8', {ignoreBOM: options?.lut?.strict}).decode(data), options)
} as const;

// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {FITSLoader} from './fits-loader-types';
import {parseFITS} from './fits/parse-fits';

/**
 * `metadata` holds the fields of `FITSLoader` without `preload`. `_preload` is the metadata
 * `preload` function: the parser-bearing loader does not need it.
 */
const {preload: _preload, ...metadata} = FITSLoader;

/** Parser-bearing FITS loader. */
export const FITSLoaderWithParser = {...metadata, parse: parseFITS} as const;

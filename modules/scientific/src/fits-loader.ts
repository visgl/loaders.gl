// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {FITSLoader} from './fits-loader-types';
import {parseFITS} from './fits/parse-fits';

const {preload: _preload, ...metadata} = FITSLoader;

/** Parser-bearing FITS loader. */
export const FITSLoaderWithParser = {...metadata, parse: parseFITS} as const;

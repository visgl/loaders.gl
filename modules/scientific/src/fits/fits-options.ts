// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Option types and defaults shared by the FITS metadata loader and the FITS parser.
// Keep parser code out of this file so the metadata entry stays small.

import type {LoaderOptions} from '@loaders.gl/core/loader-utils';

/** Default largest pixel count of one image: 2 ** 28 pixels. */
export const DEFAULT_FITS_MAX_PIXELS = 2 ** 28;

/** Options of the FITS loader. */
export type FITSLoaderOptions = LoaderOptions & {
  /** Options in the `fits` scope. */
  fits?: {
    /** HDU indexes to decode. All headers are returned. Default: all HDUs. */
    hdus?: number[];
    /**
     * Largest pixel count of one decoded image. Larger images throw before any allocation.
     * Default: 2 ** 28 pixels.
     */
    maxPixels?: number;
    /**
     * When true, an integer image with a BLANK keyword returns float pixels with NaN for each
     * BLANK pixel. Float images do not change. Default: false (unscaled integer output keeps
     * the BLANK value).
     */
    blankToNaN?: boolean;
  };
};

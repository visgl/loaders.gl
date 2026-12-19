// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {getLoaderLog} from '@loaders.gl/core/loader-utils';
import type {LASLoaderOptions} from '../las-loader-shared';
import type {LASHeader} from './las-types';

/** Number of explicit fraction bits in a Float32 significand. */
const FLOAT32_FRACTION_BITS = 23;

/** Axis names used in the precision warning. */
const AXIS_NAMES = ['X', 'Y', 'Z'] as const;

/**
 * Return the spacing between adjacent Float32 values near a magnitude.
 * @param magnitude Absolute coordinate value.
 * @returns The Float32 step at `magnitude`, or 0 for zero and non-finite input.
 */
export function getFloat32Step(magnitude: number): number {
  const absoluteValue = Math.abs(magnitude);
  if (!Number.isFinite(absoluteValue) || absoluteValue === 0) {
    return 0;
  }
  return 2 ** (Math.floor(Math.log2(absoluteValue)) - FLOAT32_FRACTION_BITS);
}

/**
 * Describe the first axis whose Float32 step is larger than the LAS coordinate scale.
 * @param header LAS header with scale and bounds.
 * @returns A warning message, or null when Float32 positions keep the header precision.
 */
export function getLASFloat32PrecisionWarning(header: LASHeader): string | null {
  for (let axis = 0; axis < 3; axis++) {
    const scale = header.scale[axis];
    const largestAbsoluteValue = Math.max(
      Math.abs(header.mins?.[axis] ?? 0),
      Math.abs(header.maxs?.[axis] ?? 0)
    );
    const float32Step = getFloat32Step(largestAbsoluteValue);
    if (Number.isFinite(scale) && scale > 0 && float32Step > scale) {
      return (
        `LASLoader: Float32 positions lose precision on axis ${AXIS_NAMES[axis]}: ` +
        `Float32 step ${float32Step} at ${largestAbsoluteValue} is larger than LAS scale ${scale}. ` +
        'Set las.fp64: true and subtract an origin before GPU upload.'
      );
    }
  }
  return null;
}

/**
 * Warn once for a parse when Float32 positions cannot hold the LAS coordinate precision.
 * @param header LAS header with scale and bounds.
 * @param options LAS loader options. No warning is emitted when `las.fp64` is true.
 */
export function warnIfLASFloat32PositionsLosePrecision(
  header: LASHeader,
  options: LASLoaderOptions
): void {
  if (options.las?.fp64) {
    return;
  }
  const message = getLASFloat32PrecisionWarning(header);
  if (message) {
    getLoaderLog(options).warn(message)();
  }
}

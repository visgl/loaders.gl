// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/**
 * Default maximum size of the TopoJSON input, in bytes (256 MiB).
 * For text input, the loader compares the number of characters with this value.
 */
export const DEFAULT_TOPOJSON_MAX_INPUT_BYTES = 256 * 1024 * 1024;

/**
 * Default maximum number of coordinate values in the output (50 million).
 * A 2D position has two coordinate values. Shared arcs can make the output much larger than
 * the input, so this value limits the output that one topology can make.
 */
export const DEFAULT_TOPOJSON_MAX_COORDINATES = 50_000_000;

/**
 * Default maximum nesting depth of `GeometryCollection` objects and of property values (64).
 */
export const DEFAULT_TOPOJSON_MAX_NESTING_DEPTH = 64;

/**
 * Default maximum number of distinct property names in the output (1024).
 * Each distinct name becomes one table column, and each column has one value for each feature.
 * Sparse property names can thus make a table whose size grows with the square of the input
 * size, so this value limits the number of columns.
 */
export const DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES = 1024;

/**
 * Checks the size of the TopoJSON input before the loader decodes or parses it.
 *
 * @param size - Byte length of binary input, or character length of text input.
 * @param maxInputBytes - Maximum size. When not set, the default value applies.
 * @throws When the size is larger than the maximum.
 */
export function checkTopoJSONInputSize(
  size: number,
  maxInputBytes: number = DEFAULT_TOPOJSON_MAX_INPUT_BYTES
): void {
  if (size > maxInputBytes) {
    throw new Error(
      `TopoJSON: the input size ${size} is larger than the maxInputBytes limit ${maxInputBytes}`
    );
  }
}

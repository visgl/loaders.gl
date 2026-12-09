// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {getFloat16Value, type BigTypedArray} from '@loaders.gl/core/schema';
import type {GLTFWithBuffers, GLTFAccessor} from '../types/gltf-types';
import {getTypedArrayForAccessor} from '../gltf-utils/get-typed-array';
import {getComponentTypeFromArray} from '../gltf-utils/gltf-utils';
import {assert} from '../utils/assert';
import {padToNBytes} from '@loaders.gl/core/loader-utils';

/** Indexed or inline accessor, including optional values supplied by mesh decoders. */
export type GLTFAccessorReference = number | (GLTFAccessor & {value?: BigTypedArray});

/** Resolve an indexed or decoder-provided inline accessor without linking the scene graph. */
export function getGLTFAccessor(
  gltf: GLTFWithBuffers,
  reference: GLTFAccessorReference
): GLTFAccessor {
  const accessor = typeof reference === 'number' ? gltf.json.accessors?.[reference] : reference;
  assert(accessor);
  return accessor!;
}

/**
 * Read packed accessor values without replacing JSON indices. Packed dense values borrow storage;
 * interleaved, unaligned, padded matrix and sparse values are materialized. Normalized integers
 * retain their stored values. Accessors without a buffer view start at zero; decoder values are
 * preserved. Sparse substitutions never modify input storage.
 */
export function getGLTFAccessorValue(
  gltf: GLTFWithBuffers,
  reference: GLTFAccessorReference
): BigTypedArray {
  return getTypedArrayForAccessor(gltf.json, gltf.buffers, reference);
}

/**
 * Reads accessor components as floating-point numbers for CPU processing.
 * Normalized 8-bit and 16-bit integers use the glTF normalization rules.
 * Existing Float32 and Float64 storage follows the raw accessor's borrowing rules.
 * Numeric integer storage widens to Float64 and binary16 storage decodes to Float32.
 * BigInt accessors require the raw reader.
 * Scene, skin and texture transforms are applied by the caller.
 */
export function getGLTFAccessorFloatValue(
  gltf: GLTFWithBuffers,
  reference: GLTFAccessorReference
): Float32Array | Float64Array {
  const accessor = getGLTFAccessor(gltf, reference);
  const values = getGLTFAccessorValue(gltf, reference);
  if (values instanceof BigInt64Array || values instanceof BigUint64Array) {
    throw new Error('GLTF: use the raw accessor reader for 64-bit integer values');
  }
  if (accessor.normalized) {
    switch (accessor.componentType) {
      case 5120:
        return Float64Array.from(values, value => Math.max(value / 127, -1));
      case 5121:
        return Float64Array.from(values, value => value / 255);
      case 5122:
        return Float64Array.from(values, value => Math.max(value / 32767, -1));
      case 5123:
        return Float64Array.from(values, value => value / 65535);
      default:
        throw new Error('GLTF: normalized accessors require 8-bit or 16-bit integer components');
    }
  }
  if (accessor.componentType === 5131 && values instanceof Uint16Array) {
    return Float32Array.from(values, (_, index) => getFloat16Value(values, index));
  }
  return values instanceof Float32Array || values instanceof Float64Array
    ? values
    : Float64Array.from(values);
}

/**
 * Replace accessor storage with a packed value, preserving index references and other accessors.
 * Packed storage borrows the supplied array; padded matrix columns are copied. Sparse and decoder overrides are cleared so reads,
 * encoders and writers observe the replacement. Bounds metadata remains caller-owned.
 */
export function setGLTFAccessorValue(
  gltf: GLTFWithBuffers,
  reference: GLTFAccessorReference,
  value: BigTypedArray
): void {
  const accessor = getGLTFAccessor(gltf, reference);
  const componentType = getComponentTypeFromArray(value);
  const components = accessor.type.startsWith('MAT')
    ? Number(accessor.type.slice(3)) ** 2
    : accessor.type === 'SCALAR'
      ? 1
      : Number(accessor.type.slice(3));
  assert(value.length === accessor.count * components);
  const columns = accessor.type.startsWith('MAT') ? Number(accessor.type.slice(3)) : 1;
  const columnByteLength = columns * value.BYTES_PER_ELEMENT;
  const columnByteStride = padToNBytes(columnByteLength, 4);
  let storage = {
    arrayBuffer: value.buffer as ArrayBuffer,
    byteOffset: value.byteOffset,
    byteLength: value.byteLength
  };
  if (columns > 1 && columnByteStride !== columnByteLength) {
    const bytes = new Uint8Array(accessor.count * columns * columnByteStride);
    const source = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    for (let columnIndex = 0; columnIndex < accessor.count * columns; columnIndex++) {
      bytes.set(
        source.subarray(columnIndex * columnByteLength, (columnIndex + 1) * columnByteLength),
        columnIndex * columnByteStride
      );
    }
    storage = {arrayBuffer: bytes.buffer, byteOffset: 0, byteLength: bytes.byteLength};
  }
  const bufferIndex = Math.max(gltf.buffers.length, gltf.json.buffers?.length || 0);
  gltf.json.buffers ||= [];
  gltf.json.buffers[bufferIndex] = {byteLength: storage.byteLength};
  gltf.buffers[bufferIndex] = storage;
  gltf.json.bufferViews ||= [];
  const bufferViews = gltf.json.bufferViews;
  accessor.bufferView = bufferViews.length;
  bufferViews.push({buffer: bufferIndex, byteOffset: 0, byteLength: storage.byteLength});
  accessor.byteOffset = 0;
  accessor.componentType = componentType;
  delete accessor.sparse;
  delete (accessor as GLTFAccessor & {value?: BigTypedArray}).value;
}

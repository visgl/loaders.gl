// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import type {GLTF_KHR_draco_mesh_compression, GLTFWithBuffers} from '../types/gltf-types';
import {getGLTFAccessorFloatValue, type GLTFAccessorReference} from './gltf-accessors';
import {appendGLTFBufferData, type GLTFBufferAppend} from './append-gltf-buffer-data';

/** Creates FLOAT VEC3 accessors for vertex formats WebGPU cannot bind, keeping source references valid. */
export function repackWebGPUVertexAttributes(gltf: GLTFWithBuffers): void {
  const repackedAccessors = new Map<GLTFAccessorReference, number>();
  const plans: GLTFBufferAppend[] = [];
  for (const mesh of gltf.json.meshes ?? []) {
    for (const primitive of mesh.primitives) {
      const draco = primitive.extensions?.KHR_draco_mesh_compression as
        | GLTF_KHR_draco_mesh_compression
        | undefined;
      repackAttributes(gltf, primitive.attributes, repackedAccessors, plans, draco?.attributes);
      for (const target of primitive.targets ?? []) {
        repackAttributes(gltf, target, repackedAccessors, plans);
      }
    }
  }
  appendGLTFBufferData(gltf, plans);
}

/** Reuses one replacement per source accessor, including across meshes and morph targets. */
function repackAttributes(
  gltf: GLTFWithBuffers,
  attributes: Record<string, GLTFAccessorReference>,
  repackedAccessors: Map<GLTFAccessorReference, number>,
  plans: GLTFBufferAppend[],
  compressedAttributes?: Record<string, number>
): void {
  for (const [attributeName, reference] of Object.entries(attributes)) {
    // A deferred Draco decoder still uses these accessors as its metadata, including fallback data.
    if (compressedAttributes && Object.hasOwn(compressedAttributes, attributeName)) {
      continue;
    }
    const replacement = repackedAccessors.get(reference);
    if (replacement !== undefined) {
      attributes[attributeName] = replacement;
      continue;
    }

    const accessor = typeof reference === 'number' ? gltf.json.accessors?.[reference] : reference;
    if (!accessor || accessor.type !== 'VEC3' || !accessor.count) {
      continue;
    }
    // WebGPU supports these component types only in scalar, x2 and x4 vertex formats.
    const {componentType, bufferView, sparse} = accessor;
    if (
      ![5120, 5121, 5122, 5123, 5131].includes(componentType) ||
      !hasDecodedBufferView(gltf, bufferView) ||
      !hasDecodedBufferView(gltf, sparse?.indices.bufferView) ||
      !hasDecodedBufferView(gltf, sparse?.values.bufferView)
    ) {
      continue;
    }

    const values = Float32Array.from(getGLTFAccessorFloatValue(gltf, reference));
    // Keep the logical arity, so the new accessor remains valid for glTF semantics such as NORMAL.
    const repackedAccessor: Exclude<GLTFAccessorReference, number> = {...accessor};
    repackedAccessor.componentType = 5126;
    repackedAccessor.byteOffset = 0;
    delete repackedAccessor.normalized;
    delete repackedAccessor.sparse;
    delete repackedAccessor.value;
    if (accessor.min || accessor.max) {
      const {min, max} = getBounds(values);
      if (accessor.min) repackedAccessor.min = min;
      if (accessor.max) repackedAccessor.max = max;
    }
    gltf.json.accessors ??= [];
    const accessors = gltf.json.accessors;
    const accessorIndex = accessors.length + plans.length;
    const sourceView = bufferView ?? sparse?.values.bufferView;
    const bufferIndex =
      sourceView === undefined ? getAppendBuffer(gltf) : gltf.json.bufferViews![sourceView].buffer;
    plans.push({
      bufferIndex,
      bytes: values.buffer,
      target: 34962, // ARRAY_BUFFER
      apply(bufferViewIndex) {
        repackedAccessor.bufferView = bufferViewIndex;
        accessors[accessorIndex] = repackedAccessor;
      }
    });
    repackedAccessors.set(reference, accessorIndex);
    attributes[attributeName] = accessorIndex;
  }
}

/** Reuses a loaded buffer for data with no source view, or creates one for a bufferless asset. */
function getAppendBuffer(gltf: GLTFWithBuffers): number {
  const existingIndex = gltf.buffers.findIndex(buffer => Boolean(buffer));
  if (existingIndex >= 0) return existingIndex;
  gltf.json.buffers ??= [];
  const index = gltf.json.buffers.push({byteLength: 0}) - 1;
  gltf.buffers[index] = {arrayBuffer: new ArrayBuffer(0), byteOffset: 0, byteLength: 0};
  return index;
}

/** A missing buffer view represents zero-initialized storage or an inline decoded accessor. */
function hasDecodedBufferView(gltf: GLTFWithBuffers, index?: number): boolean {
  if (index === undefined) return true;
  const view = gltf.json.bufferViews?.[index];
  return Boolean(
    view &&
      gltf.buffers[view.buffer] &&
      !view.extensions?.EXT_meshopt_compression &&
      !view.extensions?.KHR_meshopt_compression
  );
}

/** Computes accessor bounds in the new Float32 storage, including sparse substitutions. */
function getBounds(values: Float32Array): {min: number[]; max: number[]} {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let offset = 0; offset < values.length; offset += 3) {
    for (let component = 0; component < 3; component++) {
      const value = values[offset + component];
      min[component] = Math.min(min[component], value);
      max[component] = Math.max(max[component], value);
    }
  }
  return {min, max};
}

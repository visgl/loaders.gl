// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {subdivideTriangleMesh} from '@math.gl/geometry/polygon';
import {getGLTFAccessorValue, setGLTFAccessorValue} from '@loaders.gl/scene/api';
import type {GLTFAccessor, GLTFWithBuffers} from '@loaders.gl/scene/gltf';

/** Maximum output vertices per refined primitive, including unused input vertices. */
const MAX_VERTICES = 65536;
/** Maximum output triangles per refined primitive. */
const MAX_TRIANGLES = 131072;

/** Adds vertices to Angkor Wat's sparse, textured ground meshes before GPU upload. */
export function refineFoldSurface(gltf: GLTFWithBuffers): void {
  const accessors = gltf.json.accessors;
  if (!accessors) return;

  for (const mesh of gltf.json.meshes || []) {
    for (const primitive of mesh.primitives) {
      const {POSITION, TEXCOORD_0} = primitive.attributes;
      if (
        (primitive.mode ?? 4) !== 4 ||
        primitive.indices === undefined ||
        POSITION === undefined ||
        TEXCOORD_0 === undefined ||
        Object.keys(primitive.attributes).length !== 2 ||
        primitive.targets ||
        primitive.extensions
      )
        continue;

      const position = accessors[POSITION];
      const texture = accessors[TEXCOORD_0];
      const indices = accessors[primitive.indices];
      if (
        !position.min ||
        !position.max ||
        position.count > 1024 ||
        indices.count > 3072 ||
        position.componentType !== 5126 ||
        texture.componentType !== 5126
      )
        continue;

      const extent = Math.hypot(
        ...position.max.map((maximum, axis) => maximum - position.min![axis])
      );
      // Aim for 10 m edges in detailed tiles. Limit the density of distant, kilometre-scale tiles.
      const triangleCount = indices.count / 3;
      if (!triangleCount) continue;
      // Each pass can add three unshared midpoints per face and quadruple the face count.
      // After p passes, at most triangleCount * (4 ** p - 1) new vertices exist.
      const growthLimit = Math.min(
        MAX_TRIANGLES / triangleCount,
        1 + (MAX_VERTICES - position.count) / triangleCount
      );
      const passes = Math.floor(Math.log2(growthLimit) / 2);
      const maxEdgeLength = Math.max(10, extent / Math.min(96, 2 ** passes));
      if (extent <= maxEdgeLength) continue;
      const mesh = {
        positions: getGLTFAccessorValue(gltf, POSITION) as Float32Array,
        indices: getGLTFAccessorValue(gltf, primitive.indices) as Uint32Array
      };
      let refined: ReturnType<typeof subdivideTriangleMesh>;
      try {
        refined = subdivideTriangleMesh(mesh, {
          size: 3,
          refinement: 'source-edge',
          maxEdgeLength,
          maxDepth: passes,
          maxVertices: MAX_VERTICES,
          maxTriangles: MAX_TRIANGLES,
          transform: point => point
        });
      } catch (error) {
        // Subdivision is optional. Keep the original accessors if refinement hits a limit.
        if (error instanceof RangeError && error.message.startsWith('Triangle mesh subdivision exceeded ')) {
          continue;
        }
        throw error;
      }
      if (refined.indices.length === indices.count) continue;

      const originalTexture = getGLTFAccessorValue(gltf, TEXCOORD_0) as Float32Array;
      const vertexCount = refined.sourcePositions.length / 3;
      const textureCoordinates = new Float32Array(vertexCount * 2);
      for (let vertex = 0; vertex < vertexCount; vertex++) {
        for (let corner = 0; corner < 3; corner++) {
          const offset = vertex * 3 + corner;
          const originalVertex = refined.sourceVertexIndices[offset];
          const weight = refined.sourceVertexWeights[offset];
          textureCoordinates[vertex * 2] += weight * originalTexture[originalVertex * 2];
          textureCoordinates[vertex * 2 + 1] += weight * originalTexture[originalVertex * 2 + 1];
        }
      }

      primitive.attributes.POSITION = appendAccessor(
        gltf,
        {...position, count: vertexCount},
        new Float32Array(refined.sourcePositions)
      );
      primitive.attributes.TEXCOORD_0 = appendAccessor(
        gltf,
        {...texture, count: vertexCount},
        textureCoordinates
      );
      primitive.indices = appendAccessor(
        gltf,
        {type: 'SCALAR', componentType: 5125, count: refined.indices.length},
        refined.indices
      );
    }
  }
}

/** Appends packed storage without changing any accessor shared by other primitives. */
function appendAccessor(
  gltf: GLTFWithBuffers,
  accessor: GLTFAccessor,
  values: Float32Array | Uint32Array
): number {
  const index = gltf.json.accessors!.push(accessor) - 1;
  setGLTFAccessorValue(gltf, index, values);
  return index;
}

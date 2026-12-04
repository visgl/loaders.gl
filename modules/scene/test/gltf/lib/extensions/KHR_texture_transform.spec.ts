// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/* eslint-disable max-len, camelcase */
import {expect, test} from 'vitest';

import {parse, fetchFile} from '@loaders.gl/core';
import {encodeArrayBufferToBase64} from '@loaders.gl/core/loader-utils';
import {GLTFLoader} from '@loaders.gl/scene/gltf';
import {getGLTFAccessorValue} from '@loaders.gl/scene/api';
import type {GLTFWithBuffers} from '../../../../src/gltf/lib/types/gltf-types';
import type {GLTFLoaderOptions} from '../../../../src/gltf/gltf-loader-types';
import {decode as decodeTextureTransform} from '../../../../src/gltf/lib/extensions/KHR_texture_transform';

const GLTF_BINARY_URL = '@loaders.gl/scene/gltf/test/data/meshopt/BoxTextured_meshopt.glb';

test('GLTFLoader#KHR_texture_transform', async () => {
  const response = await fetchFile(GLTF_BINARY_URL);
  const data = await response.arrayBuffer();
  const gltfWithBuffers = await parse(data, GLTFLoader);
  const gltf = gltfWithBuffers.json;

  const primitive = gltf.meshes[0].primitives[0];
  const transformedTexCoord =
    gltf.materials![primitive.material!]?.pbrMetallicRoughness?.baseColorTexture?.texCoord;
  expect(transformedTexCoord).toBe(1);
  expect(gltf.accessors[2].componentType).toBe(5123);
  expect(primitive.attributes.TEXCOORD_0).toBe(2);
  expect(gltf.accessors![primitive.attributes.TEXCOORD_1].componentType).toBe(5126);
  expect(getGLTFAccessorValue(gltfWithBuffers, primitive.attributes.TEXCOORD_1)).toBeInstanceOf(
    Float32Array
  );
});

test('GLTFLoader#KHR_texture_transform preserves shared bufferView data', async () => {
  const interleavedVertexData = new Float32Array([
    // Vertex 0
    0, 0, 0, 0, 0, 1, 0, 0,
    // Vertex 1
    1, 0, 0, 0, 0, 1, 1, 0
  ]);
  const originalInterleavedCopy = Array.from(interleavedVertexData);
  const gltfWithBuffers: GLTFWithBuffers = {
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['KHR_texture_transform'],
      buffers: [{byteLength: interleavedVertexData.byteLength}],
      bufferViews: [
        {
          buffer: 0,
          byteOffset: 0,
          byteLength: interleavedVertexData.byteLength,
          byteStride: 32,
          target: 34962
        }
      ],
      accessors: [
        {bufferView: 0, byteOffset: 0, componentType: 5126, count: 2, type: 'VEC3'},
        {bufferView: 0, byteOffset: 12, componentType: 5126, count: 2, type: 'VEC3'},
        {bufferView: 0, byteOffset: 24, componentType: 5126, count: 2, type: 'VEC2'}
      ],
      materials: [
        {
          pbrMetallicRoughness: {
            baseColorTexture: {
              index: 0,
              extensions: {KHR_texture_transform: {offset: [0.1, 0.2], scale: [2, 3]}}
            }
          }
        }
      ],
      meshes: [
        {
          primitives: [
            {
              attributes: {POSITION: 0, NORMAL: 1, TEXCOORD_0: 2},
              material: 0
            }
          ]
        }
      ]
    },
    buffers: [
      {
        arrayBuffer: interleavedVertexData.buffer,
        byteOffset: 0,
        byteLength: interleavedVertexData.byteLength
      }
    ]
  };

  await decodeTextureTransform(gltfWithBuffers, {gltf: {loadBuffers: true}} as GLTFLoaderOptions);

  const bufferViews = gltfWithBuffers.json.bufferViews || [];
  expect(bufferViews).toHaveLength(2);
  expect(bufferViews[0]?.byteStride).toBe(32);
  expect(bufferViews[0]?.byteLength).toBe(interleavedVertexData.byteLength);

  const texCoordAccessor = gltfWithBuffers.json.accessors?.[2];
  expect(texCoordAccessor?.bufferView).toBe(0);
  expect(texCoordAccessor?.byteOffset).toBe(24);
  expect(gltfWithBuffers.json.meshes?.[0].primitives[0].attributes.TEXCOORD_0).toBe(2);
  expect(gltfWithBuffers.json.meshes?.[0].primitives[0].attributes.TEXCOORD_1).toBe(3);

  const newTexCoordValues = Array.from(new Float32Array(gltfWithBuffers.buffers[1].arrayBuffer));
  const expectedTexCoordValues = [0.1, 0.2, 2.1, 0.2];
  const areTexCoordValuesWithinTolerance = expectedTexCoordValues.every((expectedValue, index) => {
    const actualValue = newTexCoordValues[index];
    return Number.isFinite(actualValue) && Math.abs(actualValue - expectedValue) < 1e-6;
  });
  expect(areTexCoordValuesWithinTolerance).toBe(true);

  const interleavedValuesAfterTransform = Array.from(
    new Float32Array(gltfWithBuffers.buffers[0].arrayBuffer)
  );
  expect(interleavedValuesAfterTransform).toEqual(originalInterleavedCopy);
});

test('GLTFLoader#KHR_texture_transform supports distinct transforms per texture', async () => {
  const texCoords = new Float32Array([0, 0, 1, 1]);
  const gltfWithBuffers: GLTFWithBuffers = {
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['KHR_texture_transform', 'KHR_materials_clearcoat'],
      buffers: [{byteLength: texCoords.byteLength}],
      bufferViews: [{buffer: 0, byteLength: texCoords.byteLength}],
      accessors: [{bufferView: 0, componentType: 5126, count: 2, type: 'VEC2'}],
      materials: [
        {
          pbrMetallicRoughness: {
            baseColorTexture: {
              index: 0,
              extensions: {KHR_texture_transform: {offset: [0.25, 0.5]}}
            },
            metallicRoughnessTexture: {
              index: 1,
              extensions: {KHR_texture_transform: {scale: [2, 3]}}
            }
          },
          extensions: {
            KHR_materials_clearcoat: {
              clearcoatTexture: {
                index: 2,
                extensions: {KHR_texture_transform: {offset: [0.25, 0.5]}}
              }
            }
          }
        }
      ],
      meshes: [{primitives: [{attributes: {TEXCOORD_0: 0}, material: 0}]}]
    },
    buffers: [
      {
        arrayBuffer: texCoords.buffer,
        byteOffset: 0,
        byteLength: texCoords.byteLength
      }
    ]
  };

  await decodeTextureTransform(gltfWithBuffers, {gltf: {loadBuffers: true}} as GLTFLoaderOptions);

  const material = gltfWithBuffers.json.materials?.[0];
  const primitive = gltfWithBuffers.json.meshes?.[0].primitives[0];
  const clearcoatTexture = material?.extensions?.KHR_materials_clearcoat.clearcoatTexture;
  expect(material?.pbrMetallicRoughness?.baseColorTexture?.texCoord).toBe(1);
  expect(material?.pbrMetallicRoughness?.metallicRoughnessTexture?.texCoord).toBe(2);
  expect(clearcoatTexture.texCoord).toBe(1);
  expect(primitive?.attributes).toEqual({TEXCOORD_0: 0, TEXCOORD_1: 1, TEXCOORD_2: 2});
  expect(Array.from(new Float32Array(gltfWithBuffers.buffers[1].arrayBuffer))).toEqual([
    0.25, 0.5, 1.25, 1.5
  ]);
  expect(Array.from(new Float32Array(gltfWithBuffers.buffers[2].arrayBuffer))).toEqual([
    0, 0, 2, 3
  ]);
  expect(material?.pbrMetallicRoughness?.baseColorTexture?.extensions).toBeUndefined();
  expect(gltfWithBuffers.json.extensionsUsed).toEqual(['KHR_materials_clearcoat']);
  expect(gltfWithBuffers.json.extensionsRemoved).toEqual(['KHR_texture_transform']);
});

test('GLTFLoader#KHR_texture_transform preserves transforms that cannot be baked atomically', async () => {
  const baseTexCoords = new Float32Array([0, 0]);
  const sparseIndices = new Uint8Array([0]);
  const sparseValues = new Float32Array([1, 1]);
  const transform = {offset: [0.25, 0.5]};
  const gltfWithBuffers: GLTFWithBuffers = {
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['KHR_texture_transform'],
      buffers: [
        {byteLength: baseTexCoords.byteLength},
        {byteLength: sparseIndices.byteLength},
        {byteLength: sparseValues.byteLength}
      ],
      bufferViews: [
        {buffer: 0, byteLength: baseTexCoords.byteLength},
        {buffer: 1, byteLength: sparseIndices.byteLength},
        {buffer: 2, byteLength: sparseValues.byteLength}
      ],
      accessors: [
        {bufferView: 0, componentType: 5126, count: 1, type: 'VEC2'},
        {
          componentType: 5126,
          count: 1,
          type: 'VEC2',
          sparse: {
            count: 1,
            indices: {bufferView: 1, componentType: 5121},
            values: {bufferView: 2}
          }
        }
      ],
      materials: [
        {
          pbrMetallicRoughness: {
            baseColorTexture: {
              index: 0,
              extensions: {KHR_texture_transform: transform}
            }
          }
        }
      ],
      meshes: [
        {
          primitives: [
            {attributes: {TEXCOORD_0: 0}, material: 0},
            {attributes: {TEXCOORD_0: 1}, material: 0}
          ]
        }
      ]
    },
    buffers: [
      {arrayBuffer: baseTexCoords.buffer, byteOffset: 0, byteLength: baseTexCoords.byteLength},
      {arrayBuffer: sparseIndices.buffer, byteOffset: 0, byteLength: sparseIndices.byteLength},
      {arrayBuffer: sparseValues.buffer, byteOffset: 0, byteLength: sparseValues.byteLength}
    ]
  };

  await decodeTextureTransform(gltfWithBuffers, {gltf: {loadBuffers: true}} as GLTFLoaderOptions);

  const texture = gltfWithBuffers.json.materials?.[0].pbrMetallicRoughness?.baseColorTexture;
  expect(texture?.texCoord).toBeUndefined();
  expect(texture?.extensions?.KHR_texture_transform).toEqual(transform);
  expect(gltfWithBuffers.json.meshes?.[0].primitives[0].attributes).toEqual({TEXCOORD_0: 0});
  expect(gltfWithBuffers.json.meshes?.[0].primitives[1].attributes).toEqual({TEXCOORD_0: 1});
  expect(gltfWithBuffers.json.accessors).toHaveLength(2);
  expect(gltfWithBuffers.buffers).toHaveLength(3);
  expect(gltfWithBuffers.json.extensionsUsed).toEqual(['KHR_texture_transform']);
});

test('GLTFLoader#KHR_texture_transform ignores texture-shaped application extras', async () => {
  const texCoords = new Float32Array([0, 0]);
  const customTextureInfo = {
    index: 7,
    extensions: {KHR_texture_transform: {scale: [9, 9]}}
  };
  const gltfWithBuffers: GLTFWithBuffers = {
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['KHR_texture_transform'],
      buffers: [{byteLength: texCoords.byteLength}],
      bufferViews: [{buffer: 0, byteLength: texCoords.byteLength}],
      accessors: [{bufferView: 0, componentType: 5126, count: 1, type: 'VEC2'}],
      materials: [
        {
          extras: {customTextureInfo},
          pbrMetallicRoughness: {
            baseColorTexture: {
              index: 0,
              extensions: {KHR_texture_transform: {offset: [0.25, 0.5]}}
            }
          }
        }
      ],
      meshes: [{primitives: [{attributes: {TEXCOORD_0: 0}, material: 0}]}]
    },
    buffers: [{arrayBuffer: texCoords.buffer, byteOffset: 0, byteLength: texCoords.byteLength}]
  };

  await decodeTextureTransform(gltfWithBuffers, {gltf: {loadBuffers: true}} as GLTFLoaderOptions);

  const material = gltfWithBuffers.json.materials?.[0];
  expect(material?.extras?.customTextureInfo).toEqual(customTextureInfo);
  expect(material?.pbrMetallicRoughness?.baseColorTexture?.texCoord).toBe(1);
  expect(gltfWithBuffers.json.meshes?.[0].primitives[0].attributes).toEqual({
    TEXCOORD_0: 0,
    TEXCOORD_1: 1
  });
  expect(gltfWithBuffers.json.accessors).toHaveLength(2);
  expect(gltfWithBuffers.buffers).toHaveLength(2);
});

test.each([
  [Uint8Array, 5121, 255, 0, false],
  [Uint16Array, 5123, 65535, 0, false],
  [Int8Array, 5120, 127, -128, false],
  [Int16Array, 5122, 32767, -32768, false],
  [Uint16Array, 5123, 65535, 0, true]
] as const)('KHR_texture_transform normalizes UVs before transforming (%s, %s, %s, %s, decoded=%s)', async (ArrayType, componentType, maximum, minimum, decoded) => {
  const values = new ArrayType([minimum, 0, maximum, maximum]);
  const before = values.slice();
  const gltf: GLTFWithBuffers = {
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['KHR_texture_transform'],
      bufferViews: [{buffer: 0, byteOffset: 0, byteLength: values.byteLength}],
      accessors: [{bufferView: 0, componentType, type: 'VEC2', count: 2, normalized: true}],
      materials: [
        {
          pbrMetallicRoughness: {
            baseColorTexture: {
              index: 0,
              extensions: {KHR_texture_transform: {offset: [1, 2], scale: [2, 3]}}
            }
          }
        }
      ],
      meshes: [{primitives: [{attributes: {TEXCOORD_0: 0}, material: 0}]}]
    },
    buffers: [{arrayBuffer: values.buffer, byteOffset: 0, byteLength: values.byteLength}]
  };
  if (decoded) {
    // Draco replaces the primitive's accessor reference with packed decoded values.
    gltf.json.meshes![0].primitives[0].attributes.TEXCOORD_0 = {
      ...gltf.json.accessors![0],
      bufferView: undefined,
      value: values
    } as unknown as number;
  }
  await decodeTextureTransform(gltf, {gltf: {loadBuffers: true}} as GLTFLoaderOptions);
  const accessorIndex = gltf.json.meshes![0].primitives[0].attributes.TEXCOORD_1;
  const accessor = gltf.json.accessors![accessorIndex];
  expect(accessor).toMatchObject({componentType: 5126, count: 2});
  expect(accessor.normalized).toBeUndefined();
  expect(new Float32Array(gltf.buffers[1].arrayBuffer)).toEqual(
    new Float32Array([minimum === 0 ? 1 : -1, 2, 3, 5])
  );
  expect(values).toEqual(before);
});

/** The corners (0, 0), (1, 0), (0, 1) and (1, 1) of the unit square, as packed UV pairs. */
const UNIT_SQUARE_TEXCOORDS = [0, 0, 1, 0, 0, 1, 1, 1];
/** Cosine of the Rotation texture angle in the Khronos TextureTransformTest model. */
const COS_PI_OVER_8 = Math.cos(Math.PI / 8);
/** Sine of the Rotation texture angle in the Khronos TextureTransformTest model. */
const SIN_PI_OVER_8 = Math.sin(Math.PI / 8);

// The extension rotates UVs counter-clockwise in glTF's V-down texture space, so
// u' = cos * u + sin * v and v' = -sin * u + cos * v, applied after the scale and before the offset.
// The GLSL sample in the extension README has the two sines swapped, as KhronosGroup/glTF#1563
// reports.
test.each([
  [
    'a rotation',
    {rotation: Math.PI / 8},
    [
      0,
      0,
      COS_PI_OVER_8,
      -SIN_PI_OVER_8,
      SIN_PI_OVER_8,
      COS_PI_OVER_8,
      COS_PI_OVER_8 + SIN_PI_OVER_8,
      COS_PI_OVER_8 - SIN_PI_OVER_8
    ]
  ],
  // The example in the extension README selects the lower-left quadrant of the image, turned
  // 90 degrees clockwise.
  [
    'the offset, rotation and scale of the extension example',
    {offset: [0, 1], rotation: Math.PI / 2, scale: [0.5, 0.5]},
    [0, 1, 0, 0.5, 0.5, 1, 0.5, 0.5]
  ],
  [
    'a rotation with an offset and a non-uniform scale',
    {offset: [0.25, 0.5], rotation: Math.PI / 6, scale: [2, 3]},
    [0.25, 0.5, 1.9820508, -0.5, 1.75, 3.0980762, 3.4820508, 2.0980762]
  ]
] as const)('GLTFLoader#KHR_texture_transform bakes %s in the direction of the extension', async (_name, transform, expectedTexCoords) => {
  const texCoords = new Float32Array(UNIT_SQUARE_TEXCOORDS);
  const json = {
    asset: {version: '2.0'},
    extensionsUsed: ['KHR_texture_transform'],
    buffers: [
      {
        byteLength: texCoords.byteLength,
        uri: `data:application/octet-stream;base64,${encodeArrayBufferToBase64(texCoords.buffer)}`
      }
    ],
    bufferViews: [{buffer: 0, byteLength: texCoords.byteLength}],
    accessors: [{bufferView: 0, componentType: 5126, count: 4, type: 'VEC2'}],
    textures: [{}],
    materials: [
      {
        pbrMetallicRoughness: {
          baseColorTexture: {index: 0, extensions: {KHR_texture_transform: transform}}
        }
      }
    ],
    meshes: [{primitives: [{attributes: {TEXCOORD_0: 0}, material: 0}]}]
  };

  const gltf = await parse(JSON.stringify(json), GLTFLoader, {gltf: {loadImages: false}});

  const primitive = gltf.json.meshes![0].primitives[0];
  expect(gltf.json.materials![0].pbrMetallicRoughness?.baseColorTexture?.texCoord).toBe(1);
  // `|| 0` turns -0 into 0, which toEqual would tell apart.
  const roundToFiveDecimals = (value: number) => Math.round(value * 1e5) / 1e5 || 0;
  const bakedTexCoords = Array.from(
    getGLTFAccessorValue(gltf, primitive.attributes.TEXCOORD_1) as Float32Array,
    roundToFiveDecimals
  );
  expect(bakedTexCoords).toEqual(expectedTexCoords.map(roundToFiveDecimals));
});

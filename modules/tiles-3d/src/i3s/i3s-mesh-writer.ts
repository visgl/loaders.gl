// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {prepareI3SMeshTexture, type I3SMeshTexture} from './i3s-mesh-texture';
export type {I3SMeshTexture} from './i3s-mesh-texture';
import {Matrix4, Quaternion, Vector3} from '@math.gl/core/matrix';
import {eastNorthUpToFixedFrame} from '@math.gl/geospatial/coordinates';
import {Ellipsoid} from '@math.gl/geospatial/ellipsoid';
import {GZipCompressor} from '@loaders.gl/compression/gzip-compressor';
import type {MeshGeometry} from '@loaders.gl/core/schema';
import type {DracoLoaderOptions, DracoMesh} from '@loaders.gl/scene/draco';
import {encodeI3SMeshAttributes} from './i3s-mesh-attributes';
import type {I3SMeshFeatures} from './i3s-mesh-attributes';
export type {I3SMeshFeatures} from './i3s-mesh-attributes';

/** Shared lazy GZIP encoder for the synchronous mesh-resource finalization step. */
const MESH_GZIP_COMPRESSOR = /*#__PURE__*/ new GZipCompressor({useNative: false});

/** Initializes mesh-resource compression before calling the synchronous raw mesh encoder. */
export async function preloadI3SMeshCompression(): Promise<void> {
  await MESH_GZIP_COMPRESSOR.preload();
}

/** Metallic/roughness factors and one encoded base-color texture supported by the I3S mesh profile. */
export interface I3SMeshMaterial {
  /** Linear RGBA multiplier in [0, 1]; RGB is encoded as I3S sRGB, alpha is unchanged. */
  readonly baseColorFactor?: readonly [number, number, number, number];
  /** One PNG/JPEG base-color texture, using TEXCOORD_0. */
  readonly baseColorTexture?: I3SMeshTexture;
  /** Metallic weight; glTF and I3S default to one. */
  readonly metallicFactor?: number;
  /** Roughness weight; glTF and I3S default to one. */
  readonly roughnessFactor?: number;
  /** Alpha interpretation, converted to the I3S lowercase spelling. */
  readonly alphaMode?: 'OPAQUE' | 'MASK' | 'BLEND';
  /** Explicit threshold for MASK; omitted glTF values use 0.5. */
  readonly alphaCutoff?: number;
  /** Whether both sides are rendered. */
  readonly doubleSided?: boolean;
}

/** Required limits and optional feature/appearance inputs for the single-mesh I3S 1.7 profile. */
export interface I3SMeshWriterOptions {
  /** Finite nonnegative reconstruction error in meters after geographic float32 encoding. */
  readonly maxPositionError: number;
  /** Maximum bytes for each geometry, attribute, or JSON resource before GZIP. */
  readonly maxResourceBytes: number;
  /** Declare derived heights as already EGM2008 orthometric meters, without a geoid transform. */
  readonly declareEgm2008Heights?: boolean;
  /** Optional layer name. */
  readonly name?: string;
  /** Optional material and encoded PNG/JPEG base-color texture. */
  readonly material?: I3SMeshMaterial;
  /** Explicit Arrow feature table and triangle association. */
  readonly features?: I3SMeshFeatures;
  /** First generated object ID; collection codecs allocate disjoint ranges across nodes. */
  readonly objectIdOffset?: number;
  /** Explicit object IDs in feature row order. */
  readonly objectIds?: readonly number[];
  /** Omit the feature identifier column from output attributes while retaining OBJECTID. */
  readonly omitFeatureIdAttribute?: boolean;
  /** Generate flat ECEF normals per triangle when the mesh has no authored normals. */
  readonly generateNormals?: boolean;
}

/** Full Draco runtime URL or injected-module controls accepted by I3S geometry encoding. */
export type I3SDracoLibraryOptions = Pick<DracoLoaderOptions, 'modules'> &
  Pick<NonNullable<DracoLoaderOptions['core']>, 'CDN' | 'useLocalLibraries'>;

/** Generated I3S resources ready for portable SLPK packaging. */
export interface EncodedI3SMeshLayer {
  /** Individually GZIP-compressed resources with archive-relative names. */
  readonly files: Readonly<Record<string, ArrayBuffer>>;
  /** Largest measured ECEF reconstruction error in meters. */
  readonly maximumPositionError: number;
  /** Feature columns represented as decimal strings by explicit request. */
  readonly decimalStringFields: readonly string[];
}

/**
 * Authors an I3S 1.7 3D Object layer from one triangle mesh in absolute EPSG:4978.
 * Positions accept packed Float32/Float64 xyz and normals packed unit Float32 ECEF vectors.
 * Indices are expanded and triangles are stably grouped by feature row without changing winding.
 * WGS84 longitude/latitude/ellipsoidal height offsets are measured against an explicit meter
 * error budget. An empty root and one leaf are emitted in both legacy and paged indices.
 * The profile rejects unknown attributes, unused feature rows, invalid
 * associations, and unsupported property types instead of discarding them. Resource caps bound
 * individual buffers, not peak memory. Independent viewer qualification remains application-owned.
 * Call `await preloadI3SMeshCompression()` before the first synchronous encode.
 * @param mesh - Absolute ECEF triangle geometry; input arrays are never modified.
 * @param options - Required resource and precision limits and explicit metadata mappings.
 * @returns Finalized compressed resources accepted by SLPKWriter.
 */
export function encodeI3SMeshLayer(
  mesh: MeshGeometry,
  options: I3SMeshWriterOptions
): EncodedI3SMeshLayer {
  return compressMeshLayer(prepareMeshLayer(mesh, options), options.maxResourceBytes);
}

/**
 * Authors the same bounded I3S profile using lossless Draco Edge Breaker geometry.
 * Reuses the geographic rounding budget and verifies complete oriented attribute/feature
 * tuples after decoding. The uncompressed representation remains at index 0; Draco is added at index 1.
 * Decoder and encoder allocations are not bounded by the per-resource limit.
 * @param mesh - Absolute ECEF geometry, never modified.
 * @param options - The same appearance, feature, resource and precision controls as the raw writer.
 * @param libraryOptions - Full Draco runtime libraries, including application URL overrides.
 * @returns Individually GZIP-compressed resources ready for SLPK packaging.
 */
export async function encodeI3SMeshLayerWithDraco(
  mesh: MeshGeometry,
  options: I3SMeshWriterOptions,
  libraryOptions: I3SDracoLibraryOptions = {}
): Promise<EncodedI3SMeshLayer> {
  await preloadI3SMeshCompression();
  const maxResourceBytes = options.maxResourceBytes;
  const prepared = prepareMeshLayer(mesh, options);
  const geometry = prepared.files['nodes/1/geometries/0.bin.gz'];
  const view = new DataView(geometry);
  const vertexCount = view.getUint32(0, true);
  const featureCount = view.getUint32(4, true);
  const positions = new Float32Array(geometry, 8, vertexCount * 3);
  const normals =
    mesh.attributes.NORMAL || options.generateNormals
      ? new Float32Array(geometry, 8 + vertexCount * 12, vertexCount * 3)
      : undefined;
  const textureCoordinates = mesh.attributes.TEXCOORD_0
    ? new Float32Array(geometry, 8 + vertexCount * (normals ? 24 : 12), vertexCount * 2)
    : undefined;
  /** RGBA data starts after the packed position, normal and UV streams. */
  const colorOffset = 8 + vertexCount * (12 + (normals ? 12 : 0) + (textureCoordinates ? 8 : 0));
  /** Encoded RGBA bytes reused by the lossless Draco writer. */
  const colors = mesh.attributes.COLOR_0
    ? new Uint8Array(geometry, colorOffset, vertexCount * 4)
    : undefined;
  const featureOffset = colorOffset + (colors?.byteLength ?? 0);
  const featureIndices = new Uint32Array(vertexCount);
  const featureIdentifiers = new Int32Array(featureCount);
  for (let index = 0; index < featureCount; index++) {
    featureIdentifiers[index] = Number(view.getBigUint64(featureOffset + index * 8, true));
    const rangeOffset = featureOffset + featureCount * 8 + index * 8;
    featureIndices.fill(
      index,
      view.getUint32(rangeOffset, true) * 3,
      (view.getUint32(rangeOffset + 4, true) + 1) * 3
    );
  }
  const indices = Uint32Array.from({length: vertexCount}, (_, index) => index);
  const attributes = {
    POSITION: {value: positions, size: 3},
    ...(normals ? {NORMAL: {value: normals, size: 3}} : {}),
    ...(textureCoordinates ? {TEXCOORD_0: {value: textureCoordinates, size: 2}} : {}),
    ...(colors ? {COLOR_0: {value: colors, size: 4}} : {}),
    'feature-index': {value: featureIndices, size: 1}
  };
  const {modules, useLocalLibraries, CDN: contentDeliveryNetwork} = libraryOptions;
  const runtimeOptions = {modules, core: {useLocalLibraries, CDN: contentDeliveryNetwork}};
  const {DracoLoader} = await import('@loaders.gl/scene/draco');
  const {DracoWriter} = await import('@loaders.gl/scene/draco/bundled');
  const {hasSameDracoMeshTriangles} = await import('@loaders.gl/scene/api');
  const encoded = await DracoWriter.encodeGeometry(
    {attributes, indices},
    {
      ...runtimeOptions,
      draco: {
        method: 'MESH_EDGEBREAKER_ENCODING',
        // Standard Draco semantics identify positions, normals and UVs. I3S metadata names
        // only the generic feature attribute so clients do not override those semantics.
        attributesMetadata: {
          'feature-index': {
            'i3s-attribute-type': 'feature-index',
            'i3s-feature-ids': featureIdentifiers
          }
        }
      }
    }
  );
  const decodeOptions = {
    ...runtimeOptions,
    draco: {
      shape: 'mesh' as const,
      decoderProfile: 'full' as const,
      attributeNameEntry: 'i3s-attribute-type'
    }
  };
  const loader = await DracoLoader.preload('', decodeOptions);
  const decoded = (await loader.parse!(encoded.data, decodeOptions)) as DracoMesh;
  const featureMetadata = Object.values(decoded.loaderData.attributes).find(
    attribute => attribute.metadata?.['i3s-attribute-type']?.string === 'feature-index'
  );
  const decodedFeatureIds = featureMetadata?.metadata?.['i3s-feature-ids']?.intArray;
  if (
    !decoded.indices ||
    !hasSameDracoMeshTriangles(attributes, indices, decoded.attributes, decoded.indices.value, [
      'POSITION',
      'NORMAL',
      'TEXCOORD_0',
      'COLOR_0',
      'feature-index'
    ]) ||
    decodedFeatureIds?.length !== featureIdentifiers.length ||
    !featureIdentifiers.every((identifier, index) => decodedFeatureIds[index] === identifier)
  )
    throw new Error(
      'Lossless I3S Draco must preserve oriented triangles, attributes and feature IDs'
    );
  const layer = JSON.parse(new TextDecoder().decode(prepared.files['3dSceneLayer.json.gz']));
  layer.geometryDefinitions[0].geometryBuffers.push({
    compressedAttributes: {
      encoding: 'draco',
      attributes: [
        'position',
        ...(normals ? ['normal'] : []),
        ...(textureCoordinates ? ['uv0'] : []),
        ...(colors ? ['color'] : []),
        'feature-index'
      ]
    }
  });
  prepared.files['nodes/1/geometries/1.bin.gz'] = encoded.data;
  prepared.files['3dSceneLayer.json.gz'] = new TextEncoder().encode(JSON.stringify(layer)).buffer;
  return compressMeshLayer(prepared, maxResourceBytes);
}

/**
 * Expands, groups and rounds a mesh once, retaining resources until final encoding.
 * @param mesh - Validated absolute ECEF mesh.
 * @param options - Precision, metadata and emitted resource limits.
 */
function prepareMeshLayer(
  mesh: MeshGeometry,
  options: I3SMeshWriterOptions
): {
  files: Record<string, ArrayBuffer>;
  maximumPositionError: number;
  decimalStringFields: readonly string[];
} {
  if (
    !Number.isFinite(options.maxPositionError) ||
    options.maxPositionError < 0 ||
    !Number.isSafeInteger(options.maxResourceBytes) ||
    options.maxResourceBytes < 1 ||
    options.maxResourceBytes > 0xfffffffe
  ) {
    throw new Error('I3S mesh writing requires valid maxPositionError and maxResourceBytes');
  }
  const positions = mesh.attributes.POSITION;
  if (
    mesh.topology !== 'triangle-list' ||
    mesh.mode !== 4 ||
    !positions ||
    positions.size !== 3 ||
    !(positions.value instanceof Float32Array || positions.value instanceof Float64Array) ||
    positions.value.length === 0 ||
    positions.value.length % 3 ||
    positions.value.some(value => !Number.isFinite(value))
  ) {
    throw new Error('I3S mesh writing requires finite packed triangle positions');
  }
  for (const [name, attribute] of Object.entries(mesh.attributes)) {
    if (
      !['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0'].includes(name) ||
      attribute.byteOffset ||
      attribute.byteStride ||
      (attribute.normalized && name !== 'TEXCOORD_0' && name !== 'COLOR_0') ||
      attribute.transform ||
      attribute.componentType
    ) {
      throw new Error(`Unsupported I3S mesh attribute/layout: ${name}`);
    }
  }
  const normals = mesh.attributes.NORMAL;
  /** Generate normals only when the source normal stream is absent. */
  const generateNormals = !normals && options.generateNormals;
  /** Whether the encoded vertex layout includes a normal stream. */
  const hasNormals = Boolean(normals || generateNormals);
  if (
    normals &&
    (normals.size !== 3 ||
      !(normals.value instanceof Float32Array) ||
      normals.value.length !== positions.value.length)
  ) {
    throw new Error('I3S normals require one packed Float32 xyz vector per vertex');
  }
  if (normals) {
    for (let index = 0; index < normals.value.length; index += 3) {
      if (
        Math.abs(
          Math.hypot(normals.value[index], normals.value[index + 1], normals.value[index + 2]) - 1
        ) > 0.0001 ||
        !Array.from(normals.value.subarray(index, index + 3)).every(Number.isFinite)
      ) {
        throw new Error('I3S normals must be finite unit vectors');
      }
    }
  }
  const vertexCount = positions.value.length / 3;
  /** Optional glTF color accessor, with linear components. */
  const colors = mesh.attributes.COLOR_0;
  if (
    colors &&
    ((colors.size !== 3 && colors.size !== 4) ||
      colors.value.length !== vertexCount * colors.size ||
      (colors.value instanceof Float32Array
        ? colors.normalized ||
          colors.value.some(value => !Number.isFinite(value) || value < 0 || value > 1)
        : !colors.normalized ||
          !(colors.value instanceof Uint8Array || colors.value instanceof Uint16Array)))
  ) {
    throw new Error(
      'I3S colors require packed Float32 RGB/RGBA in [0, 1] or normalized Uint8/Uint16'
    );
  }
  /** Divisor that maps a normalized integer channel to the unit interval. */
  const colorMaximum =
    colors?.value instanceof Uint16Array ? 65535 : colors?.value instanceof Uint8Array ? 255 : 1;
  const textureCoordinates = prepareI3SMeshTexture(
    mesh.attributes.TEXCOORD_0,
    vertexCount,
    options.material?.baseColorTexture
  );
  const indices = mesh.indices?.value;
  if (
    mesh.indices &&
    (mesh.indices.size !== 1 ||
      mesh.indices.byteOffset ||
      mesh.indices.byteStride ||
      mesh.indices.normalized ||
      mesh.indices.transform ||
      mesh.indices.componentType ||
      !(
        indices instanceof Uint8Array ||
        indices instanceof Uint16Array ||
        indices instanceof Uint32Array
      ))
  ) {
    throw new Error('I3S mesh indices require packed unsigned integer scalars');
  }
  const outputVertexCount = indices?.length ?? vertexCount;
  if (
    !outputVertexCount ||
    outputVertexCount % 3 ||
    (indices && indices.some(value => value >= vertexCount))
  ) {
    throw new Error('I3S indices must reference complete existing triangles');
  }
  const attributes = encodeI3SMeshAttributes(
    options.features,
    options.maxResourceBytes,
    options.omitFeatureIdAttribute
  );
  const featureCount = options.features ? attributes.count : 1;
  const objectIdOffset = options.objectIdOffset ?? 0;
  if (
    !Number.isSafeInteger(objectIdOffset) ||
    objectIdOffset < 0 ||
    objectIdOffset + featureCount > 2147483648
  )
    throw new Error('I3S object IDs must fit the signed 32-bit Draco metadata range');
  /** Use one ID per output feature row in both geometry and attributes. */
  const featureObjectIds =
    options.objectIds ?? Array.from({length: featureCount}, (_, index) => objectIdOffset + index);
  if (
    featureObjectIds.length !== featureCount ||
    new Set(featureObjectIds).size !== featureCount ||
    featureObjectIds.some(id => !Number.isSafeInteger(id) || id < 0 || id > 2147483647)
  ) {
    throw new Error(
      'I3S object IDs must be unique signed 32-bit nonnegative integers within a node'
    );
  }
  const triangleCount = outputVertexCount / 3;
  const associations = options.features?.triangleFeatureIndices;
  if (
    options.features &&
    (!(associations instanceof Uint32Array) ||
      associations.length !== triangleCount ||
      associations.some(value => value >= featureCount))
  ) {
    throw new Error('I3S features require one valid row index per triangle');
  }
  const triangles = Array.from({length: featureCount}, () => [] as number[]);
  for (let triangle = 0; triangle < triangleCount; triangle++)
    triangles[associations?.[triangle] ?? 0].push(triangle);
  if (triangles.some(group => !group.length))
    throw new Error('I3S feature rows must each own at least one complete triangle');
  /** RGBA data starts after the packed position, normal and UV streams. */
  const colorOffset =
    8 + outputVertexCount * (12 + (hasNormals ? 12 : 0) + (textureCoordinates ? 8 : 0));
  const featureOffset = colorOffset + (colors ? outputVertexCount * 4 : 0);
  const byteLength = featureOffset + featureCount * 16;
  if (byteLength > options.maxResourceBytes)
    throw new Error('I3S geometry exceeds maxResourceBytes');
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < outputVertexCount; index++) {
    const sourceIndex = indices?.[index] ?? index;
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], positions.value[sourceIndex * 3 + axis]);
      maximum[axis] = Math.max(maximum[axis], positions.value[sourceIndex * 3 + axis]);
    }
  }
  const center = minimum.map((value, axis) => value / 2 + maximum[axis] / 2);
  if (Math.hypot(...center) < 1) throw new Error('I3S geographic mesh center is undefined');
  const geographicCenter = Array.from(Ellipsoid.WGS84.cartesianToCartographic(center));
  if (!geographicCenter.every(Number.isFinite))
    throw new Error('I3S geographic mesh center is undefined');
  const geometry = new ArrayBuffer(byteLength);
  const view = new DataView(geometry);
  view.setUint32(0, outputVertexCount, true);
  view.setUint32(4, featureCount, true);
  const halfSize = [0, 0, 0];
  /** Largest vertex offsets along local east, north and up axes in meters. */
  const localHalfSize = [0, 0, 0];
  /** ECEF center reconstructed from the geographic coordinates stored in the output. */
  const reconstructedCenter = Ellipsoid.WGS84.cartographicToCartesian(geographicCenter);
  /** Local east-north-up frame centered at the reconstructed geographic position. */
  const localFrame = eastNorthUpToFixedFrame(Ellipsoid.WGS84, reconstructedCenter, new Matrix4());
  const extent = [Infinity, Infinity, -Infinity, -Infinity];
  let maximumPositionError = 0;
  let outputIndex = 0;
  const faceRanges: number[] = [];
  const absolutePosition = [0, 0, 0];
  const geographicScratch = [0, 0, 0];
  const reconstructedGeographic = [0, 0, 0];
  const reconstructedScratch = [0, 0, 0];
  /** First ECEF edge and, after the cross product, the resulting face normal. */
  const faceNormal = new Vector3();
  /** Second ECEF edge, reused for each triangle. */
  const secondEdge = new Vector3();
  for (const group of triangles) {
    faceRanges.push(outputIndex / 3, outputIndex / 3 + group.length - 1);
    for (const triangle of group) {
      if (generateNormals) {
        /** Offset of the first corner in the index or expanded vertex stream. */
        const start = triangle * 3;
        /** Offset of the first corner in the packed XYZ positions. */
        const first = (indices?.[start] ?? start) * 3;
        /** Offset of the second corner in the packed XYZ positions. */
        const second = (indices?.[start + 1] ?? start + 1) * 3;
        /** Offset of the third corner in the packed XYZ positions. */
        const third = (indices?.[start + 2] ?? start + 2) * 3;
        for (let axis = 0; axis < 3; axis++) {
          faceNormal[axis] = positions.value[second + axis] - positions.value[first + axis];
          secondEdge[axis] = positions.value[third + axis] - positions.value[first + axis];
        }
        faceNormal.cross(secondEdge);
        /** Cross-product length used to normalize the face normal. */
        const magnitude = faceNormal.magnitude();
        if (!Number.isFinite(magnitude) || magnitude === 0)
          throw new Error(`Cannot generate an I3S normal for degenerate triangle ${triangle}`);
        faceNormal.scale(1 / magnitude);
      }
      for (let corner = 0; corner < 3; corner++) {
        const sourceIndex = indices?.[triangle * 3 + corner] ?? triangle * 3 + corner;
        const sourceOffset = sourceIndex * 3;
        for (let axis = 0; axis < 3; axis++)
          absolutePosition[axis] = positions.value[sourceOffset + axis];
        const geographicPosition = Ellipsoid.WGS84.cartesianToCartographic(
          absolutePosition,
          geographicScratch
        );
        if (
          !geographicPosition ||
          !geographicPosition.every(Number.isFinite) ||
          Math.abs(geographicPosition[0] - geographicCenter[0]) > 180
        ) {
          throw new Error(
            'I3S initial mesh profile excludes undefined geographic positions and antimeridian wrapping'
          );
        }
        for (let axis = 0; axis < 3; axis++) {
          reconstructedGeographic[axis] =
            geographicCenter[axis] + Math.fround(geographicPosition[axis] - geographicCenter[axis]);
        }
        const reconstructed = Ellipsoid.WGS84.cartographicToCartesian(
          reconstructedGeographic,
          reconstructedScratch
        );
        if (!reconstructed) throw new Error('I3S mesh exceeds maxPositionError');
        const error = Math.hypot(
          reconstructed[0] - absolutePosition[0],
          reconstructed[1] - absolutePosition[1],
          reconstructed[2] - absolutePosition[2]
        );
        if (!Number.isFinite(error) || error > options.maxPositionError)
          throw new Error('I3S mesh exceeds maxPositionError');
        maximumPositionError = Math.max(maximumPositionError, error);
        for (let axis = 0; axis < 3; axis++) {
          view.setFloat32(
            8 + outputIndex * 12 + axis * 4,
            geographicPosition[axis] - geographicCenter[axis],
            true
          );
          /** Column offset of the local axis in the ECEF rotation. */
          const offset = axis * 4;
          /** Signed distance from the reconstructed center along the local axis. */
          const localDistance =
            (reconstructed[0] - reconstructedCenter[0]) * localFrame[offset] +
            (reconstructed[1] - reconstructedCenter[1]) * localFrame[offset + 1] +
            (reconstructed[2] - reconstructedCenter[2]) * localFrame[offset + 2];
          localHalfSize[axis] = Math.max(localHalfSize[axis], Math.abs(localDistance));
          halfSize[axis] = Math.max(
            halfSize[axis],
            Math.abs(reconstructed[axis] - reconstructedCenter[axis])
          );
          if (hasNormals)
            view.setFloat32(
              8 + outputVertexCount * 12 + outputIndex * 12 + axis * 4,
              normals ? normals.value[sourceOffset + axis] : faceNormal[axis],
              true
            );
        }
        if (textureCoordinates) {
          const textureOffset = 8 + outputVertexCount * (hasNormals ? 24 : 12) + outputIndex * 8;
          view.setFloat32(textureOffset, textureCoordinates[sourceIndex * 2], true);
          view.setFloat32(textureOffset + 4, textureCoordinates[sourceIndex * 2 + 1], true);
        }
        if (colors) {
          /** Component index of the original RGB or RGBA vertex. */
          const sourceColorOffset = sourceIndex * colors.size;
          /** Byte offset of the expanded RGBA vertex in the I3S buffer. */
          const targetColorOffset = colorOffset + outputIndex * 4;
          for (let channel = 0; channel < 3; channel++) {
            /** Unit-range channel before the sRGB transfer curve. */
            const linear = colors.value[sourceColorOffset + channel] / colorMaximum;
            view.setUint8(
              targetColorOffset + channel,
              Math.round(convertLinearColorToSrgb(linear) * 255)
            );
          }
          view.setUint8(
            targetColorOffset + 3,
            colors.size === 4
              ? Math.round((colors.value[sourceColorOffset + 3] / colorMaximum) * 255)
              : 255
          );
        }
        extent[0] = Math.min(extent[0], reconstructedGeographic[0]);
        extent[1] = Math.min(extent[1], reconstructedGeographic[1]);
        extent[2] = Math.max(extent[2], reconstructedGeographic[0]);
        extent[3] = Math.max(extent[3], reconstructedGeographic[1]);
        outputIndex++;
      }
    }
  }
  for (let index = 0; index < featureCount; index++) {
    view.setBigUint64(featureOffset + index * 8, BigInt(featureObjectIds[index]), true);
    view.setUint32(featureOffset + featureCount * 8 + index * 8, faceRanges[index * 2], true);
    view.setUint32(
      featureOffset + featureCount * 8 + index * 8 + 4,
      faceRanges[index * 2 + 1],
      true
    );
  }
  /** Safety margin for vertex reconstruction and quaternion round-off in meters. */
  const padding = Math.max(1e-7, Math.hypot(...halfSize) * Number.EPSILON * 16);
  /** Conservative half extents of the candidate aligned with ECEF axes. */
  const axisAlignedHalfSize = halfSize.map(value => value + padding);
  /** Conservative half extents of the candidate aligned with local ENU axes. */
  const orientedHalfSize = localHalfSize.map(value => value + padding);
  /** Selects the ENU candidate when its padded volume is smaller. */
  const useLocalFrame =
    orientedHalfSize.reduce((volume, value) => volume * value, 1) <
    axisAlignedHalfSize.reduce((volume, value) => volume * value, 1);
  const obb = {
    center: geographicCenter,
    halfSize: useLocalFrame ? orientedHalfSize : axisAlignedHalfSize,
    quaternion: useLocalFrame
      ? Array.from(
          new Quaternion()
            .fromMatrix3([
              localFrame[0],
              localFrame[1],
              localFrame[2],
              localFrame[4],
              localFrame[5],
              localFrame[6],
              localFrame[8],
              localFrame[9],
              localFrame[10]
            ])
            .normalize()
        )
      : [0, 0, 0, 1]
  };
  const mbs = [...geographicCenter, Math.hypot(...obb.halfSize)];
  const geometryBuffer = {
    offset: 8,
    position: {type: 'Float32', component: 3},
    ...(hasNormals ? {normal: {type: 'Float32', component: 3}} : {}),
    ...(textureCoordinates ? {uv0: {type: 'Float32', component: 2}} : {}),
    ...(colors ? {color: {type: 'UInt8', component: 4}} : {}),
    featureId: {type: 'UInt64', component: 1, binding: 'per-feature'},
    faceRange: {type: 'UInt32', component: 2, binding: 'per-feature'}
  };
  const defaultGeometrySchema = {
    geometryType: 'triangles',
    topology: 'PerAttributeArray',
    header: [
      {property: 'vertexCount', type: 'UInt32'},
      {property: 'featureCount', type: 'UInt32'}
    ],
    ordering: [
      'position',
      ...(hasNormals ? ['normal'] : []),
      ...(textureCoordinates ? ['uv0'] : []),
      ...(colors ? ['color'] : [])
    ],
    vertexAttributes: {
      position: {valueType: 'Float32', valuesPerElement: 3},
      ...(hasNormals ? {normal: {valueType: 'Float32', valuesPerElement: 3}} : {}),
      ...(textureCoordinates ? {uv0: {valueType: 'Float32', valuesPerElement: 2}} : {}),
      ...(colors ? {color: {valueType: 'UInt8', valuesPerElement: 4}} : {})
    },
    featureAttributeOrder: ['id', 'faceRange'],
    featureAttributes: {
      id: {valueType: 'UInt64', valuesPerElement: 1},
      faceRange: {valueType: 'UInt32', valuesPerElement: 2}
    }
  };
  const material = encodeMaterial(options.material);
  const featureClass = options.features?.batches[0]?.schema.metadata.get(
    'loaders.gl:feature-class'
  );
  const layer = {
    id: 0,
    version: '1',
    name: options.name || 'Converted mesh',
    description: featureClass ? `Source feature metadata class: ${featureClass}` : undefined,
    layerType: '3DObject',
    spatialReference: options.declareEgm2008Heights
      ? {wkid: 4326, vcsWkid: 3855, latestVcsWkid: 3855}
      : {wkid: 4326},
    heightModelInfo: options.declareEgm2008Heights
      ? {heightModel: 'gravity_related_height', heightUnit: 'meter', vertCRS: 'EGM2008_Geoid'}
      : {heightModel: 'ellipsoidal', heightUnit: 'meter'},
    capabilities: ['View'],
    fields: attributes.fields,
    attributeStorageInfo: attributes.storage,
    store: {
      id: '0',
      profile: 'meshpyramids',
      version: '1.7',
      rootNode: './nodes/root',
      resourcePattern: [
        '3dNodeIndexDocument',
        'Geometry',
        'Attributes',
        ...(options.material?.baseColorTexture ? ['Texture'] : [])
      ],
      extent,
      indexCRS: 'http://www.opengis.net/def/crs/EPSG/0/4326',
      vertexCRS: 'http://www.opengis.net/def/crs/EPSG/0/4326',
      normalReferenceFrame: 'earth-centered',
      defaultGeometrySchema
    },
    nodePages: {rootIndex: 0, nodesPerPage: 64, lodSelectionMetricType: 'maxScreenThresholdSQ'},
    geometryDefinitions: [{topology: 'triangle', geometryBuffers: [geometryBuffer]}],
    materialDefinitions: [material],
    ...(options.material?.baseColorTexture
      ? {
          textureSetDefinitions: [
            {
              formats: [
                {
                  name: '0',
                  format: options.material.baseColorTexture.mimeType === 'image/png' ? 'png' : 'jpg'
                }
              ]
            }
          ]
        }
      : {})
  };
  const leaf = {
    id: '1',
    level: 1,
    version: '1',
    mbs,
    obb,
    lodSelection: [{metricType: 'maxScreenThresholdSQ', maxError: 0}],
    children: [],
    parentNode: {id: 'root', href: '../root', mbs, obb},
    geometryData: [{href: './geometries/0'}],
    ...(options.material?.baseColorTexture ? {textureData: [{href: './textures/0'}]} : {}),
    attributeData: attributes.buffers.map((_, index) => ({href: `./attributes/f_${index}/0`}))
  };
  const root = {
    id: 'root',
    level: 0,
    version: '1',
    mbs,
    obb,
    lodSelection: [{metricType: 'maxScreenThresholdSQ', maxError: 0}],
    children: [{id: '1', href: '../1', mbs, obb}]
  };
  const page = {
    nodes: [
      {index: 0, obb, lodThreshold: 0, children: [1]},
      {
        index: 1,
        parentIndex: 0,
        obb,
        lodThreshold: 0,
        children: [],
        mesh: {
          material: {definition: 0, ...(options.material?.baseColorTexture ? {resource: 1} : {})},
          geometry: {definition: 0, resource: 1, vertexCount: outputVertexCount, featureCount},
          attribute: {resource: 1}
        }
      }
    ]
  };
  const rawFiles: Record<string, ArrayBuffer> = {'nodes/1/geometries/0.bin.gz': geometry};
  for (const [name, json] of Object.entries({
    '3dSceneLayer.json.gz': layer,
    'nodes/root/3dNodeIndexDocument.json.gz': root,
    'nodes/1/3dNodeIndexDocument.json.gz': leaf,
    'nodepages/0.json.gz': page,
    'metadata.json': {
      folderPattern: 'BASIC',
      archiveCompressionType: 'STORE',
      resourceCompressionType: 'GZIP',
      I3SVersion: '1.7',
      nodeCount: 2
    }
  })) {
    rawFiles[name] = new TextEncoder().encode(JSON.stringify(json)).buffer;
  }
  const objectIds = options.features ? attributes.buffers[0].slice(0) : encodeDefaultObjectId();
  const objectIdView = new DataView(objectIds);
  for (let index = 0; index < featureCount; index++)
    objectIdView.setUint32(4 + index * 4, featureObjectIds[index], true);
  if (options.material?.baseColorTexture) {
    const texture = options.material.baseColorTexture;
    rawFiles[`nodes/1/textures/0.${texture.mimeType === 'image/png' ? 'png' : 'jpg'}`] =
      new Uint8Array(texture.data).buffer;
  }
  rawFiles['nodes/1/attributes/f_0/0.bin.gz'] = objectIds;
  for (let index = 1; index < attributes.buffers.length; index++)
    rawFiles[`nodes/1/attributes/f_${index}/0.bin.gz`] = attributes.buffers[index];
  return {
    files: rawFiles,
    maximumPositionError,
    decimalStringFields: attributes.decimalStringFields
  };
}

/** Applies deterministic per-resource GZIP only after geometry and metadata are finalized. */
function compressMeshLayer(
  prepared: EncodedI3SMeshLayer,
  maxResourceBytes: number
): EncodedI3SMeshLayer {
  const compressor = MESH_GZIP_COMPRESSOR;
  const files: Record<string, ArrayBuffer> = {};
  for (const [name, bytes] of Object.entries(prepared.files)) {
    if (bytes.byteLength > maxResourceBytes)
      throw new Error('I3S resource exceeds maxResourceBytes');
    files[name] = name.endsWith('.gz') ? compressor.compressSync(bytes) : bytes;
  }
  return {...prepared, files};
}

/** Encodes the synthetic feature ID for an unannotated mesh. */
function encodeDefaultObjectId(): ArrayBuffer {
  const buffer = new ArrayBuffer(8);
  new DataView(buffer).setUint32(0, 1, true);
  return buffer;
}

/** Maps the selected glTF appearance without dropping unknown material semantics. */
function encodeMaterial(material: I3SMeshMaterial = {}): object {
  if (
    Object.keys(material).some(
      name =>
        ![
          'baseColorFactor',
          'baseColorTexture',
          'metallicFactor',
          'roughnessFactor',
          'alphaMode',
          'alphaCutoff',
          'doubleSided'
        ].includes(name)
    )
  )
    throw new Error('Unsupported I3S material property');
  const {baseColorFactor, metallicFactor, roughnessFactor, alphaMode, alphaCutoff, doubleSided} =
    material;
  if (
    (baseColorFactor !== undefined &&
      (baseColorFactor.length !== 4 ||
        baseColorFactor.some(value => !Number.isFinite(value) || value < 0 || value > 1))) ||
    [metallicFactor, roughnessFactor].some(
      value => value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1)
    ) ||
    (alphaMode !== undefined && !['OPAQUE', 'MASK', 'BLEND'].includes(alphaMode)) ||
    (alphaCutoff !== undefined &&
      (alphaMode !== 'MASK' || !Number.isFinite(alphaCutoff) || alphaCutoff < 0)) ||
    (doubleSided !== undefined && typeof doubleSided !== 'boolean')
  )
    throw new Error('Invalid I3S material factors');
  return {
    pbrMetallicRoughness: {
      baseColorFactor: baseColorFactor
        ? baseColorFactor.map((value, index) =>
            index < 3 ? convertLinearColorToSrgb(value) : value
          )
        : [1, 1, 1, 1],
      metallicFactor: metallicFactor ?? 1,
      roughnessFactor: roughnessFactor ?? 1,
      ...(material.baseColorTexture
        ? {
            baseColorTexture: {
              textureSetDefinitionId: 0,
              wrapS: convertTextureWrap(material.baseColorTexture.sampler?.wrapS),
              wrapT: convertTextureWrap(material.baseColorTexture.sampler?.wrapT)
            }
          }
        : {})
    },
    alphaMode: (alphaMode || 'OPAQUE').toLowerCase(),
    ...(alphaMode === 'MASK' ? {alphaCutoff: alphaCutoff ?? 0.5} : {}),
    doubleSided: doubleSided ?? false
  };
}

/** Encodes a validated linear RGB component using the standard sRGB transfer curve. */
function convertLinearColorToSrgb(value: number): number {
  if (value === 1) return 1;
  return value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
}

/** Maps glTF wrapping to the equivalent I3S sampler spelling. */
function convertTextureWrap(value?: number): string {
  return value === 33071 ? 'none' : value === 33648 ? 'mirror' : 'repeat';
}

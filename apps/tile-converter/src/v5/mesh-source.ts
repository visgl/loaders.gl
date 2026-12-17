// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Matrix3, Matrix4} from '@math.gl/core/matrix';
import type {MeshAttribute} from '@loaders.gl/core/schema';
import type {GLTFWithBuffers, GLTFMeshPrimitive, GLTFMaterial} from '@loaders.gl/scene/gltf';
import {
  getGLTFAccessor,
  getGLTFAccessorFloatValue,
  getGLTFAccessorValue
} from '@loaders.gl/scene/api';
import type {Tileset3D, TilesetSourceMetadata} from '@loaders.gl/tiles-3d/tileset';
import {TileConversionError} from '@loaders.gl/tile-converter/v5/core';
import type {TileConversionSource} from '@loaders.gl/tile-converter/v5/core';
import {createTilesetConversionSource} from '@loaders.gl/tile-converter/v5/core';
import type {TilesetConversionSourceOptions} from '@loaders.gl/tile-converter/v5/core';
import type {MeshConversionInput} from './mesh-conversion.js';
import type {MeshTileMaterial} from './mesh.js';
import {validateMeshGeometry, validateMeshIndices} from './mesh.js';
import {resolveMeshSourceTexture} from './mesh-source-texture.js';
import {extractMeshFeatures} from './mesh-source-features.js';
import type {MeshSourceFeatureOptions} from './mesh-source-features.js';
import type {MeshSourceSchemaOptions} from './mesh-source-schema.js';
import type {I3SMeshFeatures} from '@loaders.gl/tiles-3d/i3s';
export type {MeshSourceFeatureOptions} from './mesh-source-features.js';

/** Source mesh with optional explicit-schema feature data and triangle association. */
export interface MeshSourceResource extends MeshConversionInput {
  /** Arrow features associated with the selected primitive; IDs are distinct from table row indices. */
  readonly features?: I3SMeshFeatures;
  /** Original I3S layer semantics, retained for destination policy and diagnostics. */
  readonly sourceLayerType?: '3DObject' | 'IntegratedMesh';
}

/** Narrow source profile and content lifetime controls. */
export interface MeshTilesetSourceOptions extends TilesetConversionSourceOptions {
  /** Required for feature-bearing content; omit schema only to map an inline structural metadata class. */
  readonly features?: MeshSourceFeatureOptions | MeshSourceSchemaOptions;
  /** Explicit bounded reader for external encoded images, relative to the content URI. */
  readonly readExternalResource?: (
    uri: string,
    contentUri: string | undefined,
    signal?: AbortSignal
  ) => Promise<Uint8Array>;
}

/**
 * Extracts static GLB/B3DM primitives from a native ECEF 3D Tiles runtime, including
 * optional buffer-view or base64 data-URI PNG/JPEG images, TEXCOORD_0, glTF sampling and
 * KHR_texture_transform controls on TEXCOORD_0. Decode content with
 * `gltf.excludeExtensions: {KHR_texture_transform: false}` to retain authored UVs/transforms.
 * Triangle strips are expanded with alternating winding; fans are expanded explicitly at the mesh boundary.
 * Shared traversal retains placement identity and unloads content according to the supplied policy.
 * The adapter applies node transforms, glTF up-axis correction, RTC translation, and tile placement
 * once, retaining Float64 absolute positions and inverse-transpose unit normals. Animation, skins,
 * morphs, instancing, broader texture semantics, unknown extensions, non-affine/mirrored
 * placements, and
 * metadata outside the declared feature profile fail explicitly. Inline dataset CRS/epoch
 * declarations are accepted only when they match the resolved native source frame. Multiple resources can be read;
 * collection sinks accept bounded multiple placements; the compatibility single-mesh sink rejects a second resource.
 * @param tileset - Dedicated native EPSG:4978 runtime with decoded glTF content enabled.
 * @param options - Explicit feature schema/mapping and optional decoded-content cleanup.
 * @returns Portable conversion source; COLOR_0 is retained for GLB and I3S encoding.
 */
export function createMeshTilesetConversionSource(
  tileset: Tileset3D,
  options: MeshTilesetSourceOptions = {}
): TileConversionSource<TilesetSourceMetadata, MeshSourceResource> {
  const source = createTilesetConversionSource(tileset, options);
  return {
    /** Validates the source frame and supported dataset metadata before traversal. */
    async inspect(signal) {
      const metadata = await source.inspect(signal);
      const reference = metadata.spatialReference;
      if (
        metadata.type !== 'TILES3D' ||
        !reference ||
        reference.status !== 'native' ||
        reference.sourceCrs !== 'EPSG:4978' ||
        reference.heightReference !== 'ellipsoidal' ||
        reference.axisOrder !== 'xyz' ||
        reference.verticalUnitScale !== 1 ||
        reference.units?.some(unit => unit !== 'meter')
      ) {
        throw new TileConversionError(
          'MESH_SOURCE_FRAME_UNSUPPORTED',
          'Mesh extraction requires native EPSG:4978 xyz coordinates in meters and ellipsoidal heights. For 3D Tiles, declare a root region or TILESET_CRS_GEOCENTRIC, or pass --source-crs EPSG:4978 in the Node CLI when the source has no CRS.'
        );
      }
      if (
        (metadata.tileset.metadata && !hasOnlyConsumedSpatialMetadata(metadata)) ||
        metadata.tileset.groups?.length
      ) {
        throw new TileConversionError(
          'MESH_SOURCE_METADATA_UNSUPPORTED',
          'Tileset/group metadata requires a separate mapping'
        );
      }
      return metadata;
    },
    /** Yields each primitive placement while the shared traversal owns content lifetime. */
    async *read(inspection, signal) {
      for await (const item of source.read(inspection, signal)) {
        const placementReference = item.tile.header._spatialReference || tileset.spatialReference;
        if (
          placementReference &&
          (placementReference.status !== 'native' || placementReference.sourceCrs !== 'EPSG:4978')
        )
          throw new TileConversionError(
            'MESH_SOURCE_FRAME_UNSUPPORTED',
            'Nested mesh placements require native ECEF coordinates'
          );
        if (item.tile.header.metadata || item.tile.header.implicitMetadata)
          throw new TileConversionError(
            'MESH_SOURCE_METADATA_UNSUPPORTED',
            'Tile metadata requires a separate mapping'
          );
        for (const content of item.contents) {
          signal?.throwIfAborted();
          if (content.metadata || content.group !== undefined)
            throw new TileConversionError(
              'MESH_SOURCE_METADATA_UNSUPPORTED',
              'Content metadata requires a separate mapping'
            );
          const payload = content.payload as {
            gltf?: GLTFWithBuffers;
            gltfUpAxis?: string;
            rtcCenter?: number[];
            type?: string;
            batchTableJson?: Record<string, unknown>;
            header?: {batchLength?: number};
            featureTableJson?: Record<string, unknown>;
          };
          if (
            !payload?.gltf ||
            !['glTF', 'gltf', 'b3dm'].includes(payload.type || content.type || '')
          ) {
            throw new TileConversionError(
              'MESH_SOURCE_CONTENT_UNSUPPORTED',
              'Mesh extraction requires decoded GLB/glTF or B3DM content'
            );
          }
          const gltfWithBuffers = payload.gltf;
          const gltf = gltfWithBuffers.json;
          if (
            gltf.animations?.length ||
            gltf.skins?.length ||
            Object.keys(gltf.extensions || {}).some(
              name => !['EXT_structural_metadata', 'CESIUM_RTC'].includes(name)
            )
          ) {
            throw new TileConversionError(
              'MESH_SOURCE_SCENE_UNSUPPORTED',
              'Animated/skinned scenes and unmapped scene extensions are unsupported'
            );
          }
          const axis = payload.gltfUpAxis || 'Y';
          if (!['X', 'Y', 'Z'].includes(axis))
            throw new TileConversionError('MESH_SOURCE_AXIS_UNSUPPORTED', 'Unknown glTF up axis');
          const placement = new Matrix4(item.tile.computedTransform);
          const rtc =
            payload.rtcCenter ||
            (gltf.extensions?.CESIUM_RTC as {center?: number[]} | undefined)?.center;
          if (rtc) {
            if (rtc.length !== 3 || rtc.some((value: number) => !Number.isFinite(value)))
              throw new TileConversionError(
                'MESH_SOURCE_TRANSFORM_INVALID',
                'RTC center must contain finite xyz coordinates'
              );
            placement.translate(rtc);
          }
          if (axis === 'Y')
            placement.multiplyRight(new Matrix4([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1]));
          if (axis === 'X')
            placement.multiplyRight(new Matrix4([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1]));
          const roots =
            (gltf.scene !== undefined ? gltf.scenes?.[gltf.scene]?.nodes : undefined) ||
            (gltf.scenes?.length === 1 ? gltf.scenes[0].nodes : undefined);
          if (!roots?.length)
            throw new TileConversionError(
              'MESH_SOURCE_SCENE_UNSUPPORTED',
              'A default scene or exactly one scene is required'
            );
          let primitiveIndex = 0;
          const primitives = traverseMeshNodes(gltfWithBuffers, roots, placement);
          let current = primitives.next();
          while (!current.done) {
            const selected = current.value;
            const next = primitives.next();
            const resource = await extractPrimitive(
              gltfWithBuffers,
              selected.primitive,
              selected.transform,
              `${item.tile.id}/${content.index}/${primitiveIndex++}`,
              options.readExternalResource,
              content.uri,
              signal
            );
            const features = extractMeshFeatures(
              gltfWithBuffers,
              selected.primitive,
              payload,
              resource.mesh,
              options.features
            );
            yield {
              ...resource,
              features,
              omittedPrimitiveOutline: Object.hasOwn(
                selected.primitive.extensions ?? {},
                'CESIUM_primitive_outline'
              ),
              contentPrimitive: {index: primitiveIndex - 1, last: Boolean(next.done)}
            };
            current = next;
          }
          if (!primitiveIndex)
            throw new TileConversionError(
              'MESH_SOURCE_CONTENT_EMPTY',
              'Declared content contains no supported mesh primitive'
            );
        }
      }
    }
  };
}

/** Walks scene placements without deduplicating a shared mesh or mutating source nodes. */
function* traverseMeshNodes(
  gltf: GLTFWithBuffers,
  nodes: readonly number[],
  parent: Matrix4,
  ancestors = new Set<number>()
): Generator<{primitive: GLTFMeshPrimitive; transform: Matrix4}> {
  for (const nodeIndex of nodes) {
    const node = gltf.json.nodes![nodeIndex];
    if (
      !node ||
      ancestors.has(nodeIndex) ||
      node.skin !== undefined ||
      node.weights ||
      Object.keys(node.extensions || {}).length
    )
      throw new TileConversionError(
        'MESH_SOURCE_NODE_UNSUPPORTED',
        'Cyclic, skinned, morphed, or extended nodes are unsupported'
      );
    const transform = new Matrix4(parent).multiplyRight(
      node.matrix
        ? new Matrix4(node.matrix)
        : new Matrix4()
            .translate(node.translation || [0, 0, 0])
            .multiplyRight(new Matrix4().fromQuaternion(node.rotation || [0, 0, 0, 1]))
            .scale(node.scale || [1, 1, 1])
    );
    if (node.mesh !== undefined) {
      const mesh = gltf.json.meshes![node.mesh];
      if (mesh.weights || Object.keys(mesh.extensions || {}).length)
        throw new TileConversionError(
          'MESH_SOURCE_NODE_UNSUPPORTED',
          'Morph weights and mesh extensions are unsupported'
        );
      for (const primitive of mesh.primitives) yield {primitive, transform};
    }
    yield* traverseMeshNodes(
      gltf,
      node.children || [],
      transform,
      new Set([...ancestors, nodeIndex])
    );
  }
}

/** Copies one packed primitive, places it once, and derives a useful ECEF local origin. */
async function extractPrimitive(
  gltf: GLTFWithBuffers,
  primitive: GLTFMeshPrimitive,
  transform: Matrix4,
  id: string,
  readExternalResource: MeshTilesetSourceOptions['readExternalResource'],
  contentUri: string | undefined,
  signal?: AbortSignal
): Promise<MeshSourceResource> {
  if (
    primitive.targets?.length ||
    Object.keys(primitive.extensions || {}).some(
      name =>
        name !== 'EXT_mesh_features' &&
        (name !== 'CESIUM_primitive_outline' || gltf.json.extensionsRequired?.includes(name))
    )
  )
    throw new TileConversionError(
      'MESH_SOURCE_PRIMITIVE_UNSUPPORTED',
      'Morph targets and unmapped primitive extensions are unsupported'
    );
  if (
    Array.from(transform).some(value => !Number.isFinite(value)) ||
    transform[3] !== 0 ||
    transform[7] !== 0 ||
    transform[11] !== 0 ||
    transform[15] !== 1 ||
    transform.determinant() <= 0
  )
    throw new TileConversionError(
      'MESH_SOURCE_TRANSFORM_INVALID',
      'Mesh placement requires a finite invertible affine transform with positive determinant'
    );
  const attributes: Record<string, MeshAttribute> = {};
  const quantized = gltf.json.extensionsRequired?.includes('KHR_mesh_quantization');
  for (const [name, reference] of Object.entries(primitive.attributes)) {
    const accessor = getGLTFAccessor(gltf, reference);
    if (name === '_BATCHID' || /^_FEATURE_ID_\d+$/.test(name)) continue;
    if (!['POSITION', 'NORMAL', 'COLOR_0', 'TEXCOORD_0'].includes(name))
      throw new TileConversionError(
        'MESH_SOURCE_ATTRIBUTE_UNSUPPORTED',
        `Unsupported mesh attribute ${name}`
      );
    const signedInteger = accessor.componentType === 5120 || accessor.componentType === 5122;
    const integer =
      signedInteger || accessor.componentType === 5121 || accessor.componentType === 5123;
    const decodeAttribute =
      quantized &&
      integer &&
      (name === 'POSITION' ||
        (name === 'NORMAL' && signedInteger && accessor.normalized) ||
        (name === 'TEXCOORD_0' && (signedInteger || !accessor.normalized)));
    let value: MeshAttribute['value'];
    if (decodeAttribute) {
      const components = getGLTFAccessorFloatValue(gltf, reference);
      value =
        name === 'POSITION'
          ? components
          : name === 'NORMAL'
            ? normalizeQuantizedNormals(components)
            : Float32Array.from(components);
    } else {
      value = getGLTFAccessorValue(gltf, reference) as MeshAttribute['value'];
    }
    attributes[name] = {
      value,
      size: accessor.type === 'SCALAR' ? 1 : Number(accessor.type.slice(3)),
      ...(accessor.normalized && !decodeAttribute ? {normalized: true} : {})
    };
  }
  const mesh = validateMeshGeometry(
    {
      topology: 'triangle-list',
      mode: [5, 6].includes(primitive.mode ?? 4) ? 4 : (primitive.mode ?? 4),
      attributes,
      indices: createTriangleIndices(gltf, primitive, (attributes.POSITION?.value.length ?? 0) / 3)
    },
    true
  );
  const sourcePositions = mesh.attributes.POSITION.value;
  const positions = new Float64Array(sourcePositions.length);
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (let index = 0; index < positions.length; index += 3) {
    const placed = transform.transformAsPoint(
      Array.from(sourcePositions.subarray(index, index + 3))
    );
    positions.set(placed, index);
    for (let axis = 0; axis < 3; axis++) {
      minimum[axis] = Math.min(minimum[axis], placed[axis]);
      maximum[axis] = Math.max(maximum[axis], placed[axis]);
    }
  }
  mesh.attributes.POSITION = {value: positions, size: 3};
  if (mesh.attributes.NORMAL) {
    const values = mesh.attributes.NORMAL.value;
    const normalMatrix = new Matrix3().fromMatrix4(transform).invert().transpose();
    const normals = new Float32Array(values.length);
    for (let index = 0; index < values.length; index += 3) {
      const normal = normalMatrix.transform(values.subarray(index, index + 3));
      const length = Math.hypot(...normal);
      normals.set(
        normal.map(value => value / length),
        index
      );
    }
    mesh.attributes.NORMAL = {value: normals, size: 3};
  }
  return {
    id,
    mesh,
    origin: minimum.map((value, axis) => value / 2 + maximum[axis] / 2) as [number, number, number],
    material: await mapMeshSourceMaterial(
      primitive.material === undefined ? undefined : gltf.json.materials?.[primitive.material],
      readExternalResource,
      contentUri,
      signal,
      gltf
    )
  };
}

/** Restores unit normals after component quantization and before source geometry validation. */
function normalizeQuantizedNormals(components: Float32Array | Float64Array): Float32Array {
  const normals = new Float32Array(components.length);
  for (let index = 0; index < components.length; index += 3) {
    const length = Math.hypot(components[index], components[index + 1], components[index + 2]);
    normals[index] = components[index] / length;
    normals[index + 1] = components[index + 1] / length;
    normals[index + 2] = components[index + 2] / length;
  }
  return normals;
}

/** Maps supported PBR controls and an embedded base-color image, rejecting unmapped semantics. */
export async function mapMeshSourceMaterial(
  material: GLTFMaterial | undefined,
  readExternalResource: MeshTilesetSourceOptions['readExternalResource'],
  contentUri: string | undefined,
  signal: AbortSignal | undefined,
  gltf: GLTFWithBuffers
): Promise<MeshTileMaterial | undefined> {
  if (!material) return undefined;
  const pbr = material.pbrMetallicRoughness;
  if (
    Object.entries(material).some(
      ([name, value]) =>
        value !== undefined &&
        !(name === 'extensions' && value && Object.keys(value).length === 0) &&
        ![
          'id',
          'name',
          'pbrMetallicRoughness',
          'alphaMode',
          'alphaCutoff',
          'doubleSided',
          'emissiveFactor',
          'extras'
        ].includes(name)
    ) ||
    Object.entries(pbr || {}).some(
      ([name, value]) =>
        value !== undefined &&
        !['baseColorFactor', 'baseColorTexture', 'metallicFactor', 'roughnessFactor'].includes(name)
    ) ||
    material.emissiveFactor?.some(value => value !== 0)
  )
    throw new TileConversionError(
      'MESH_SOURCE_MATERIAL_UNSUPPORTED',
      'Only metallic-roughness factors and one embedded base-color image are supported'
    );
  return {
    baseColorFactor: pbr?.baseColorFactor as [number, number, number, number] | undefined,
    ...('baseColorTexture' in (pbr || {})
      ? {
          baseColorTexture: await resolveMeshSourceTexture(
            gltf,
            pbr!.baseColorTexture,
            readExternalResource,
            contentUri,
            signal
          )
        }
      : {}),
    metallicFactor: pbr?.metallicFactor,
    roughnessFactor: pbr?.roughnessFactor,
    alphaMode: material.alphaMode as MeshTileMaterial['alphaMode'],
    ...(material.alphaMode === 'MASK' ? {alphaCutoff: material.alphaCutoff ?? 0.5} : {}),
    doubleSided: material.doubleSided
  };
}

/** Expands a strip without changing vertex storage, feature IDs, source indices, or parity. */
function createTriangleIndices(
  gltf: GLTFWithBuffers,
  primitive: GLTFMeshPrimitive,
  vertexCount: number
): MeshAttribute | undefined {
  const accessor =
    primitive.indices === undefined ? undefined : getGLTFAccessor(gltf, primitive.indices);
  const attribute = accessor
    ? {
        value: getGLTFAccessorValue(gltf, accessor) as MeshAttribute['value'],
        size: 1,
        normalized: accessor.normalized
      }
    : undefined;
  if (primitive.mode !== 5 && primitive.mode !== 6) return attribute;
  const sourceIndices = validateMeshIndices(attribute, vertexCount, 5);
  const indexCount = sourceIndices?.length ?? vertexCount;
  if (!Number.isSafeInteger(indexCount) || indexCount < 3) {
    throw new TileConversionError(
      'MESH_TRIANGLE_COUNT_INVALID',
      'Triangle strips require at least three vertices'
    );
  }
  const IndexArray = vertexCount < 65536 ? Uint16Array : Uint32Array;
  const indices = new IndexArray((indexCount - 2) * 3);
  for (let triangle = 0; triangle < indexCount - 2; triangle++) {
    // Match the glTF strip equation, including degenerate connectors; they advance parity too.
    const second = primitive.mode === 6 ? triangle + 1 : triangle + 1 + (triangle % 2);
    const third = primitive.mode === 6 ? triangle + 2 : triangle + 2 - (triangle % 2);
    const first = primitive.mode === 6 ? 0 : triangle;
    indices[triangle * 3] = sourceIndices?.[first] ?? first;
    indices[triangle * 3 + 1] = sourceIndices?.[second] ?? second;
    indices[triangle * 3 + 2] = sourceIndices?.[third] ?? third;
  }
  return {value: indices, size: 1};
}

/** Inline class properties inspected without interpreting a second metadata value model. */
type SpatialMetadataClass = {
  /** Explicit property definitions for the selected tileset metadata entity. */
  properties?: Record<string, Record<string, unknown>>;
};

/** Accepts only plain, explicit CRS/epoch properties that agree with the resolved source frame. */
function hasOnlyConsumedSpatialMetadata(metadata: TilesetSourceMetadata): boolean {
  /** Original dataset entity; other entity fields require their own preservation policy. */
  const entity = metadata.tileset.metadata!;
  /** Inline class used by this entity, rather than an unresolved external schema. */
  const definition = metadata.tileset.schema?.classes?.[entity.class || ''] as
    | SpatialMetadataClass
    | undefined;
  /** Raw explicit values; defaults, arrays and transformed properties are outside this profile. */
  const values = entity.properties;
  /** Definitions for the only class whose values this conversion consumes. */
  const properties = definition?.properties;
  if (
    metadata.tileset.schemaUri ||
    Object.keys(entity).some(key => !['class', 'properties'].includes(key)) ||
    !values ||
    typeof values !== 'object' ||
    Array.isArray(values) ||
    !properties ||
    typeof properties !== 'object' ||
    Array.isArray(properties)
  )
    return false;
  /** One CRS and an optional epoch; every selected class property must have an explicit value. */
  const entries = Object.entries(properties);
  if (!entries.length || entries.length > 2 || Object.keys(values).length !== entries.length)
    return false;
  /** Prevents duplicate semantic aliases from masking an unconsumed property. */
  const semantics = new Set<unknown>();
  /** Each declared field must be plain, explicitly populated and uniquely consumed. */
  for (const [name, property] of entries) {
    if (
      !property ||
      typeof property !== 'object' ||
      Array.isArray(property) ||
      !Object.hasOwn(values, name) ||
      Object.keys(property).some(
        key =>
          !['name', 'description', 'semantic', 'type', 'componentType', 'required'].includes(key)
      ) ||
      semantics.has(property.semantic)
    )
      return false;
    semantics.add(property.semantic);
    if (property.semantic === 'TILESET_CRS_GEOCENTRIC') {
      if (
        property.type !== 'STRING' ||
        property.componentType !== undefined ||
        values[name] !== metadata.spatialReference?.sourceCrs
      )
        return false;
    } else if (property.semantic === 'TILESET_CRS_COORDINATE_EPOCH') {
      if (
        property.type !== 'SCALAR' ||
        property.componentType !== 'FLOAT64' ||
        typeof values[name] !== 'number' ||
        !Number.isFinite(values[name]) ||
        values[name] !== metadata.spatialReference?.coordinateEpoch
      )
        return false;
    } else return false;
  }
  return semantics.has('TILESET_CRS_GEOCENTRIC');
}

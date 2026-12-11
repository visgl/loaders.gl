// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Matrix4} from '@math.gl/core/matrix';
import {I3SAttributeLoader} from '@loaders.gl/tiles-3d/i3s';
import type {AttributeStorageInfo, StatisticsInfo} from '@loaders.gl/tiles-3d/i3s';
import {I3SMeshStatistics} from './i3s-mesh-statistics.js';
import {Ellipsoid} from '@math.gl/geospatial/ellipsoid';
import {GZipDecompressor, GZipCompressor} from '@loaders.gl/compression/gzip';
import {
  TileConversionError,
  createBoundedMemoryTileConversionSink
} from '@loaders.gl/tile-converter/v5/core';
import type {BoundedMemoryTileConversionSink} from './browser-sink.js';
import type {
  BrowserTileConversionFile,
  TileConversionSink
} from '@loaders.gl/tile-converter/v5/core';
import type {I3SMeshConversionResource} from './i3s-mesh-conversion.js';

/** Bounded flat collection of mesh nodes sharing one I3S feature/geometry schema. */
export interface I3SMeshSinkOptions {
  /** Optional qualified replacement hierarchy with one mesh per source placement. */
  readonly hierarchy?: {
    /** Each content and its nearest ancestor with geometry, or null at the top. */
    readonly parents: ReadonlyMap<string, string | null>;
    /** Explicit I3S maxScreenThresholdSQ for internal mesh nodes. */
    readonly lodThreshold: number;
  };
  /** Optional storage for encoded files; defaults to bounded in-memory storage. */
  readonly resourceSink?: BoundedMemoryTileConversionSink;
  /** Maximum compressed bytes retained, including final layer/index metadata. */
  readonly maxTotalBytes: number;
  /** Maximum primitive placements, capped at 64 for the in-memory store. */
  readonly maxMeshes: number;
  /** Trust codec-assigned feature identities across material nodes. */
  readonly shareSourceObjectIds?: boolean;
  /** Maximum decompressed or generated metadata/attribute resource bytes. */
  readonly maxResourceBytes: number;
}

/** Atomic multi-mesh I3S output, ready for portable SLPK packaging. */
export interface I3SMeshSink extends TileConversionSink<I3SMeshConversionResource> {
  /** Finalized files only; failed or unfinished conversion exposes no output. */
  getFiles(): readonly BrowserTileConversionFile[];
}

/** Geographic center and conservative oriented ECEF extents. */
interface MeshBounds {
  /** Longitude, latitude and ellipsoidal height. */ readonly center: number[];
  /** Half extents in meters along the oriented axes. */ readonly halfSize: number[];
  /** Unit quaternion rotating box axes into ECEF. */ readonly quaternion: number[];
}
/** Generated paged mesh node, retaining geometry/material/attribute references. */
interface MeshNode {
  /** Index in the flat collection. */ index: number;
  /** Index of the immediate parent. */ parentIndex: number;
  /** Immediate children in the authored hierarchy. */ children: number[];
  /** I3S screen threshold for refinement. */ lodThreshold: number;
  /** Writer bounds. */ obb: MeshBounds;
  /** Leaf resources and their shared definitions. */ mesh: {
    /** Material and optional texture resource. */ material: {
      /** Index into the layer's material definitions. */
      definition: number;
      /** Node holding the base-color texture, when present. */
      resource?: number;
    };
    /** Geometry definition/resource and counts. */ geometry: {
      /** Index into the layer's geometry definitions. */
      definition: number;
      /** Node holding the encoded geometry. */
      resource: number;
      /** Number of encoded vertices. */
      vertexCount: number;
      /** Number of feature rows. */
      featureCount: number;
    };
    /** Feature attribute resource. */ attribute: {
      /** Node holding feature attribute buffers. */
      resource: number;
    };
  };
}
/** Layer descriptors shared by all leaves, produced by the qualified single-mesh writer. */
interface MeshLayer {
  /** Source class description, retained consistently across nodes. */ readonly description?: string;
  /** Storage profile and geographic extent. */ store: {
    /** Geographic rectangle enclosing all nodes. */
    extent: number[];
    /** Legacy binary geometry layout shared by all nodes. */
    defaultGeometrySchema: object;
    /** Resource kinds needed by the layer. */
    resourcePattern: string[];
  };
  /** Public feature schema. */ fields: object[];
  /** Binary feature storage schema. */ attributeStorageInfo: AttributeStorageInfo[];
  /** Layer-level attribute statistics resource descriptors. */ statisticsInfo?: StatisticsInfo[];
  /** Per-node materials. */ materialDefinitions: {
    /** PBR material controls copied from the mesh writer. */
    pbrMetallicRoughness?: {
      /** Optional base-color texture profile. */
      baseColorTexture?: {
        /** Index into the layer's texture definitions. */
        textureSetDefinitionId: number;
      };
    };
  }[];
  /** Encoded geometry schemas. */ geometryDefinitions: object[];
  /** Optional texture profiles. */ textureSetDefinitions?: object[];
}

/**
 * Combines independently authored mesh resources into one flat I3S layer.
 * Leaves retain geographic placements, compressed geometry and attributes. A shared schema is
 * required; generated object IDs must be disjoint (the conversion codec allocates them).
 * Finalization rebuilds legacy indices, paged indices and enclosing ECEF bounds, including a
 * second page for the 64th leaf. The collection defaults to a flat hierarchy. Byte gates bound retained
 * resources and metadata, not peak decoder/compressor memory.
 */
export function createI3SMeshSink(options: I3SMeshSinkOptions): I3SMeshSink {
  const {maxMeshes, maxResourceBytes, hierarchy} = options;
  if (
    !Number.isSafeInteger(maxMeshes) ||
    maxMeshes < 1 ||
    (!options.resourceSink && maxMeshes > 64) ||
    !Number.isSafeInteger(maxResourceBytes) ||
    maxResourceBytes < 1
  )
    throw new TileConversionError(
      'I3S_COLLECTION_OPTIONS_INVALID',
      'I3S collections require a positive mesh count and resource byte limit (at most 64 meshes in memory)'
    );
  const memory = options.resourceSink ?? createBoundedMemoryTileConversionSink(options);
  const compressor = new GZipCompressor({useNative: false});
  const decompressor = new GZipDecompressor({useNative: false});
  const leaves: {node: MeshNode; legacy: Record<string, unknown>}[] = [];
  const identifiers = new Set<string>();
  const placements = new Map<string, MeshNode>();
  const textureOwners: {
    /** First node owning this complete encoded texture set. */ index: number;
    /** Serialized texture-set definition. */ definition: string;
    /** Fast content fingerprint; matches are verified byte for byte. */ fingerprint: string;
    /** Encoded texture files, ordered by relative path. */ files: [string, ArrayBuffer][];
  }[] = [];
  const objectIdRanges: [number, number][] = [];
  const statistics = new I3SMeshStatistics();
  const seenObjectIds = options.shareSourceObjectIds ? new Set<number>() : undefined;
  let layer: MeshLayer | undefined;
  let schemaKey: string | undefined;
  let state: 'open' | 'writing' | 'closed' = 'open';
  let completed = false;
  /** Decodes writer metadata and rejects documents exceeding the decompressed resource limit. */
  async function readBytes(bytes: ArrayBuffer): Promise<ArrayBuffer> {
    const output = await decompressor.decompress(bytes);
    if (output.byteLength > maxResourceBytes)
      throw new TileConversionError(
        'I3S_COLLECTION_RESOURCE_TOO_LARGE',
        'I3S metadata exceeds maxResourceBytes'
      );
    return output;
  }
  /** Reads one generated compressed JSON document. */
  async function readJson<Value>(
    resource: I3SMeshConversionResource,
    name: string
  ): Promise<Value> {
    return JSON.parse(new TextDecoder().decode(await readBytes(resource.files[name]))) as Value;
  }
  /** Encodes final indices under the same resource and retained-output budgets. */
  async function writeJson(resourceId: string, value: unknown): Promise<void> {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    if (bytes.byteLength > maxResourceBytes)
      throw new TileConversionError(
        'I3S_COLLECTION_RESOURCE_TOO_LARGE',
        'I3S index exceeds maxResourceBytes'
      );
    await memory.write({
      resourceId,
      parts: [resourceId.endsWith('.gz') ? await compressor.compress(bytes.buffer) : bytes.buffer],
      contentType: resourceId.endsWith('.gz') ? 'application/gzip' : 'application/json'
    });
  }
  return {
    /** Exposes the whole collection atomically. */
    getFiles: () => (completed ? memory.getFiles() : []),
    /** Retains one leaf's binary resources and validates its shared schema and IDs. */
    async write(resource, signal) {
      signal?.throwIfAborted();
      if (state !== 'open' || identifiers.has(resource.id) || leaves.length >= maxMeshes)
        throw new TileConversionError(
          'I3S_COLLECTION_UNAVAILABLE',
          'I3S collection is busy, closed, full, or repeats a placement'
        );
      state = 'writing';
      const authored = await readJson<MeshLayer>(resource, '3dSceneLayer.json.gz');
      const key = JSON.stringify([
        authored.fields,
        authored.attributeStorageInfo,
        authored.description,
        authored.store.defaultGeometrySchema
      ]);
      if (schemaKey !== undefined && key !== schemaKey)
        throw new TileConversionError(
          'I3S_COLLECTION_SCHEMA_MISMATCH',
          'Mesh nodes must share feature fields and the legacy geometry layout'
        );
      const objectIds = new DataView(
        await readBytes(resource.files['nodes/1/attributes/f_0/0.bin.gz'])
      );
      const count = objectIds.getUint32(0, true);
      const first = objectIds.getUint32(4, true);
      if (
        objectIds.byteLength !== 4 + count * 4 ||
        !count ||
        (!options.shareSourceObjectIds &&
          (objectIdRanges.some(([start, end]) => first < end && first + count > start) ||
            Array.from({length: count}, (_, index) =>
              objectIds.getUint32(4 + index * 4, true)
            ).some((value, index) => value !== first + index))) ||
        (options.shareSourceObjectIds &&
          new Set(
            Array.from({length: count}, (_, index) => objectIds.getUint32(4 + index * 4, true))
          ).size !== count)
      )
        throw new TileConversionError(
          'I3S_COLLECTION_IDS_INVALID',
          'Invalid generated object IDs for the selected collection policy'
        );
      const includeRow = seenObjectIds ? new Uint8Array(count) : undefined;
      if (seenObjectIds && includeRow) {
        for (let row = 0; row < count; row++) {
          const id = objectIds.getUint32(4 + row * 4, true);
          includeRow[row] = seenObjectIds.has(id) ? 0 : 1;
          seenObjectIds.add(id);
        }
      }
      const attributeLoader = await I3SAttributeLoader.preload();
      for (const storage of authored.attributeStorageInfo) {
        signal?.throwIfAborted();
        const bytes = await readBytes(resource.files[`nodes/1/attributes/${storage.key}/0.bin.gz`]);
        const values = (
          await attributeLoader.parse(bytes, {
            attributeName: storage.name,
            attributeType: storage.attributeValues?.valueType,
            i3s: {attributeValues: 'exact'}
          })
        )[storage.name];
        if (!values || values.length !== count)
          throw new TileConversionError(
            'I3S_COLLECTION_ATTRIBUTES_INVALID',
            `Invalid I3S attribute rows for "${storage.name}"`
          );
        statistics.add(storage.key, values, includeRow);
      }
      const index = leaves.length + 1;
      const node = (await readJson<{nodes: MeshNode[]}>(resource, 'nodepages/0.json.gz')).nodes[1];
      if (hierarchy) {
        const placement = resource.contentResourceId;
        if (!placement || !hierarchy.parents.has(placement) || placements.has(placement))
          throw new TileConversionError(
            'I3S_HIERARCHY_UNSUPPORTED',
            'SLPK hierarchy requires one mesh primitive per source content'
          );
        placements.set(placement, node);
      }
      const legacy = await readJson<Record<string, unknown>>(
        resource,
        'nodes/1/3dNodeIndexDocument.json.gz'
      );
      if (
        node.obb.center.length !== 3 ||
        node.obb.halfSize.length !== 3 ||
        node.obb.quaternion.length !== 4 ||
        !node.obb.quaternion.every(Number.isFinite) ||
        Math.abs(Math.hypot(...node.obb.quaternion) - 1) > 1e-6 ||
        [...node.obb.center, ...node.obb.halfSize].some(value => !Number.isFinite(value)) ||
        node.obb.halfSize.some(value => value < 0)
      )
        throw new TileConversionError(
          'I3S_COLLECTION_BOUNDS_INVALID',
          'Expected finite oriented bounds from the I3S mesh writer'
        );
      if (!layer) {
        layer = structuredClone(authored);
        layer.materialDefinitions = [];
        layer.geometryDefinitions = [];
        layer.textureSetDefinitions = [];
        schemaKey = key;
      }
      const material = structuredClone(authored.materialDefinitions[0]);
      const texture = material.pbrMetallicRoughness?.baseColorTexture;
      let sharedTexture = false;
      if (texture) {
        texture.textureSetDefinitionId = layer.textureSetDefinitions!.length;
        layer.textureSetDefinitions!.push(authored.textureSetDefinitions![0]);
        node.mesh.material.resource = index;
      }
      // A custom resource store can release texture payloads after each write.
      if (texture && !options.resourceSink) {
        const definition = JSON.stringify(authored.textureSetDefinitions);
        const textureFiles = Object.entries(resource.files)
          .filter(([name]) => name.startsWith('nodes/1/textures/'))
          .sort(([first], [second]) => first.localeCompare(second));
        const fingerprint = textureFiles
          .map(([name, bytes]) => {
            let hash = 2166136261;
            for (const value of new Uint8Array(bytes)) hash = Math.imul(hash ^ value, 16777619);
            return `${name}:${bytes.byteLength}:${hash >>> 0}`;
          })
          .join('|');
        const owner = textureOwners.find(
          candidate =>
            candidate.definition === definition &&
            candidate.fingerprint === fingerprint &&
            candidate.files.length === textureFiles.length &&
            candidate.files.every(([name, bytes], position) => {
              const [otherName, otherBytes] = textureFiles[position];
              if (name !== otherName || bytes.byteLength !== otherBytes.byteLength) return false;
              const other = new Uint8Array(otherBytes);
              return new Uint8Array(bytes).every((value, offset) => value === other[offset]);
            })
        );
        // A fingerprint narrows candidates; exact comparisons prevent hash collisions.
        node.mesh.material.resource = owner?.index ?? index;
        sharedTexture = Boolean(owner);
        if (owner) {
          legacy.textureData = (legacy.textureData as {href: string}[]).map(entry => ({
            ...entry,
            href: entry.href.replace('./textures/', `../${owner.index}/textures/`)
          }));
        } else {
          textureOwners.push({
            index,
            definition,
            fingerprint,
            files: textureFiles.map(([name, bytes]) => [name, bytes.slice(0)])
          });
        }
      }
      node.index = index;
      node.parentIndex = 0;
      node.mesh.material.definition = layer.materialDefinitions.length;
      node.mesh.geometry.definition = layer.geometryDefinitions.length;
      node.mesh.geometry.resource = index;
      node.mesh.attribute.resource = index;
      layer.materialDefinitions.push(material);
      layer.geometryDefinitions.push(authored.geometryDefinitions[0]);
      layer.store.resourcePattern = [
        ...new Set([...layer.store.resourcePattern, ...authored.store.resourcePattern])
      ];
      layer.store.extent = layer.store.extent.map((value, axis) =>
        axis < 2
          ? Math.min(value, authored.store.extent[axis])
          : Math.max(value, authored.store.extent[axis])
      );
      for (const [name, bytes] of Object.entries(resource.files)) {
        if (
          name.startsWith('nodes/1/') &&
          !name.endsWith('3dNodeIndexDocument.json.gz') &&
          !(sharedTexture && name.startsWith('nodes/1/textures/'))
        )
          await memory.write(
            {
              resourceId: name.replace('nodes/1/', `nodes/${index}/`),
              parts: [bytes],
              contentType: name.endsWith('.gz')
                ? 'application/gzip'
                : name.endsWith('.png')
                  ? 'image/png'
                  : 'image/jpeg'
            },
            signal
          );
      }
      leaves.push({node, legacy: {...legacy, id: String(index)}});
      identifiers.add(resource.id);
      if (!options.shareSourceObjectIds) objectIdRanges.push([first, first + count]);
      state = 'open';
    },
    /** Rebuilds both indices and layer bounds only after every leaf has completed. */
    async finalize(report) {
      if (state !== 'open' || !layer || !leaves.length)
        throw new TileConversionError(
          'I3S_COLLECTION_INCOMPLETE',
          'Finalization requires successfully written mesh nodes'
        );
      state = 'writing';
      if (hierarchy) linkMeshHierarchy(placements, hierarchy);
      const minimum = [Infinity, Infinity, Infinity];
      const maximum = [-Infinity, -Infinity, -Infinity];
      for (const {node} of leaves) {
        const center = Ellipsoid.WGS84.cartographicToCartesian(node.obb.center);
        /** Enclosing half extents along the collection root’s ECEF axes. */
        const extents = projectBoundsExtents(node.obb, new Matrix4());
        for (let axis = 0; axis < 3; axis++) {
          minimum[axis] = Math.min(minimum[axis], center[axis] - extents[axis]);
          maximum[axis] = Math.max(maximum[axis], center[axis] + extents[axis]);
        }
      }
      const center = minimum.map((value, axis) => value / 2 + maximum[axis] / 2);
      const geographicCenter = Array.from(Ellipsoid.WGS84.cartesianToCartographic(center));
      const reconstructedCenter = Ellipsoid.WGS84.cartographicToCartesian(geographicCenter);
      const obb = {
        center: geographicCenter,
        halfSize: minimum.map(
          (value, axis) =>
            maximum[axis] / 2 -
            value / 2 +
            Math.abs(center[axis] - reconstructedCenter[axis]) +
            1e-7
        ),
        quaternion: [0, 0, 0, 1]
      };
      if ([...obb.center, ...obb.halfSize].some(value => !Number.isFinite(value)))
        throw new TileConversionError(
          'I3S_COLLECTION_BOUNDS_INVALID',
          'Collection bounds cannot be represented'
        );
      const mbs = [...obb.center, Math.hypot(...obb.halfSize)];
      const rootChildren = leaves.filter(({node}) => node.parentIndex === 0);
      const children = rootChildren.map(({node}) => describeMeshNode(node));
      await writeJson('nodes/root/3dNodeIndexDocument.json.gz', {
        id: 'root',
        level: 0,
        version: '1',
        obb,
        mbs,
        lodSelection: [{metricType: 'maxScreenThresholdSQ', maxError: 0}],
        children
      });
      const levels = [0];
      for (const {node, legacy} of leaves) {
        levels[node.index] = levels[node.parentIndex] + 1;
        await writeJson(`nodes/${node.index}/3dNodeIndexDocument.json.gz`, {
          ...legacy,
          ...(hierarchy
            ? {
                level: levels[node.index],
                obb: node.obb,
                mbs: [...node.obb.center, Math.hypot(...node.obb.halfSize)],
                lodSelection: [
                  {metricType: 'maxScreenThresholdSQ', maxError: node.lodThreshold},
                  ...(node.lodThreshold > 0
                    ? [
                        {
                          metricType: 'maxScreenThreshold',
                          maxError: Math.sqrt(node.lodThreshold / (Math.PI * 0.25))
                        }
                      ]
                    : [])
                ],
                children: node.children.map(index => describeMeshNode(leaves[index - 1].node))
              }
            : {}),
          parentNode:
            node.parentIndex === 0
              ? {id: 'root', href: '../root', obb, mbs}
              : describeMeshNode(leaves[node.parentIndex - 1].node)
        });
      }
      const nodes = [
        {index: 0, obb, lodThreshold: 0, children: rootChildren.map(({node}) => node.index)},
        ...leaves.map(({node}) => node)
      ];
      for (let page = 0; page * 64 < nodes.length; page++)
        await writeJson(`nodepages/${page}.json.gz`, {
          nodes: nodes.slice(page * 64, (page + 1) * 64)
        });
      if (!layer.textureSetDefinitions?.length) delete layer.textureSetDefinitions;
      layer.statisticsInfo = [];
      for (const {key, name} of layer.attributeStorageInfo) {
        const path = `statistics/${key}/0`;
        layer.statisticsInfo.push({key, name, href: `./${path}`});
        await writeJson(`${path}.json.gz`, statistics.get(key));
      }
      await writeJson('3dSceneLayer.json.gz', layer);
      await writeJson('metadata.json', {
        folderPattern: 'BASIC',
        archiveCompressionType: 'STORE',
        resourceCompressionType: 'GZIP',
        I3SVersion: '1.7',
        nodeCount: nodes.length
      });
      await memory.finalize(report);
      state = 'closed';
      completed = true;
      textureOwners.length = 0;
    },
    /** Discards binary resources and index metadata after any failure. */
    async abort(error) {
      completed = false;
      state = 'closed';
      leaves.length = 0;
      identifiers.clear();
      textureOwners.length = 0;
      objectIdRanges.length = 0;
      layer = undefined;
      await memory.abort(error);
    }
  };
}

/** Serializes the legacy reference to one mesh node. */
function describeMeshNode(node: MeshNode) {
  return {
    id: String(node.index),
    href: `../${node.index}`,
    obb: node.obb,
    mbs: [...node.obb.center, Math.hypot(...node.obb.halfSize)]
  };
}

/** Links parent-before-child meshes and expands parent bounds around their fixed geometry origins. */
function linkMeshHierarchy(
  placements: ReadonlyMap<string, MeshNode>,
  hierarchy: NonNullable<I3SMeshSinkOptions['hierarchy']>
): void {
  if (
    placements.size !== hierarchy.parents.size ||
    !Number.isFinite(hierarchy.lodThreshold) ||
    hierarchy.lodThreshold <= 0
  )
    throw new TileConversionError(
      'I3S_HIERARCHY_UNSUPPORTED',
      'SLPK hierarchy needs every mesh and a positive screen threshold'
    );
  for (const [placement, node] of [...placements].reverse()) {
    const parentId = hierarchy.parents.get(placement);
    if (parentId === null) continue;
    const parent = parentId === undefined ? undefined : placements.get(parentId);
    if (!parent || parent.index >= node.index)
      throw new TileConversionError(
        'I3S_HIERARCHY_UNSUPPORTED',
        'SLPK hierarchy requires parents before children'
      );
    node.parentIndex = parent.index;
    parent.children.unshift(node.index);
    parent.lodThreshold = hierarchy.lodThreshold;
    const parentCenter = Ellipsoid.WGS84.cartographicToCartesian(parent.obb.center);
    const childCenter = Ellipsoid.WGS84.cartographicToCartesian(node.obb.center);
    /** Rotation from ECEF into the parent box frame. */
    const ecefToParent = new Matrix4().fromQuaternion(parent.obb.quaternion).transpose();
    /** Center displacement in the parent box frame. */
    const childOffset = ecefToParent.transformAsVector(
      childCenter.map((value, axis) => value - parentCenter[axis])
    );
    /** Enclosing half extents of the child projected into the parent box frame. */
    const childExtents = projectBoundsExtents(node.obb, ecefToParent);
    for (let axis = 0; axis < 3; axis++) {
      /** Extent needed around the fixed parent center to enclose this child. */
      const halfSize = Math.abs(childOffset[axis]) + childExtents[axis] + 1e-7;
      parent.obb.halfSize[axis] = Math.max(parent.obb.halfSize[axis], halfSize);
    }
  }
}

/** Returns the enclosing half extents after projecting all box axes into the target frame. */
function projectBoundsExtents(bounds: MeshBounds, ecefToTarget: Matrix4): number[] {
  /** Columns of the box rotation expressed in the target frame. */
  const axes = new Matrix4(ecefToTarget).multiplyRight(
    new Matrix4().fromQuaternion(bounds.quaternion)
  );
  return [0, 1, 2].map(
    axis =>
      Math.abs(axes[axis]) * bounds.halfSize[0] +
      Math.abs(axes[axis + 4]) * bounds.halfSize[1] +
      Math.abs(axes[axis + 8]) * bounds.halfSize[2]
  );
}

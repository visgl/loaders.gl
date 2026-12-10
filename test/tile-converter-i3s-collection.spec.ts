import {createI3SMeshSink} from '../apps/tile-converter/src/v5/i3s-mesh-sink';
// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {preloadI3SMeshCompression} from '@loaders.gl/tiles-3d/i3s-mesh-writer';
import {beforeAll as preloadBeforeAll} from 'vitest';
import {expect, test} from 'vitest';
import {Ellipsoid} from '@math.gl/geospatial/ellipsoid';
import {Matrix4} from '@math.gl/core/matrix';
import {encodeI3SMeshLayer} from '@loaders.gl/tiles-3d/i3s-mesh-writer';
import {I3SNodePageSchema, I3SSceneLayerSchema} from '@loaders.gl/tiles-3d/i3s-zod-schema';
import {GZipFflateDecompressor as GZipDecompressor} from '@loaders.gl/compression/gzip-decompressor-fflate';
import {
  createSingleMeshI3SSink,
  convertFeatureAttributesToArrowBatches,
  convertTileset,
  createI3SMeshConversionCodec,
  createTiles3DConversionSpatialContext,
  type MeshSourceResource
} from '@loaders.gl/tile-converter/v5';

/** Distinct nearby placements with materials and finite geographic positions. */
function createResource(index: number): MeshSourceResource {
  return {
    id: String(index),
    origin: [0, 0, 0],
    material: {baseColorFactor: index % 2 ? [1, 0, 0, 1] : [0, 1, 0, 1]},
    mesh: {
      topology: 'triangle-list',
      mode: 4,
      attributes: {
        POSITION: {
          size: 3,
          value: new Float64Array(
            [
              [10 + index * 0.0001, 45, 100],
              [10 + index * 0.0001 + 0.00001, 45, 100],
              [10 + index * 0.0001, 45.00001, 100]
            ].flatMap(position => Array.from(Ellipsoid.WGS84.cartographicToCartesian(position)))
          )
        }
      }
    }
  };
}
preloadBeforeAll(preloadI3SMeshCompression);

const OPTIONS = {maxResourceBytes: 65536, maxPositionError: 0.001};
/** Runs the actual codec so generated OID ranges are allocated across placements. */
async function convertCollection(count: number, maxTotalBytes = 1000000) {
  const source = {
    inspect: async () => ({}),
    async *read() {
      for (let index = 0; index < count; index++) yield createResource(index);
    }
  };
  const sink = createI3SMeshSink({...OPTIONS, maxMeshes: 64, maxTotalBytes});
  const report = await convertTileset({
    source,
    sink,
    measureInputBytes: resource => resource.mesh.attributes.POSITION.value.byteLength,
    measureOutputBytes: resource =>
      Object.values(resource.files).reduce((total, bytes) => total + bytes.byteLength, 0),
    codec: createI3SMeshConversionCodec({
      ...OPTIONS,
      draco: false,
      spatialContext: createTiles3DConversionSpatialContext({
        sourceCrs: 'EPSG:4978',
        coordinateFrame: 'geocentric',
        heightReference: 'ellipsoidal'
      })
    })
  });
  return {sink, report};
}
/** Reads compressed JSON from finalized files only. */
async function readJson(
  files: ReturnType<ReturnType<typeof createI3SMeshSink>['getFiles']>,
  name: string
) {
  const bytes = await files.find(file => file.resourceId === name)!.blob.arrayBuffer();
  return JSON.parse(
    new TextDecoder().decode(
      name.endsWith('.gz') ? new GZipDecompressor({useNative: false}).decompressSync(bytes) : bytes
    )
  );
}

test.each([
  2, 64
])('SLPK collection rebuilds %s leaf indices, paginates, retains materials and bounds', async count => {
  const {sink, report} = await convertCollection(count);
  const files = sink.getFiles();
  expect(report.outputResources).toBe(count);
  const layer = await readJson(files, '3dSceneLayer.json.gz');
  const page = await readJson(files, 'nodepages/0.json.gz');
  expect(I3SSceneLayerSchema.safeParse(layer).success).toBe(true);
  expect(I3SNodePageSchema.safeParse(page).success).toBe(true);
  expect(page.nodes[0].children).toHaveLength(count);
  expect(page.nodes[0].mesh).toBeUndefined();
  expect(layer.materialDefinitions).toHaveLength(count);
  expect(page.nodes[2].mesh).toMatchObject({
    geometry: {resource: 2, definition: 1},
    material: {definition: 1},
    attribute: {resource: 2}
  });
  if (count === 64) {
    const second = await readJson(files, 'nodepages/1.json.gz');
    expect(I3SNodePageSchema.safeParse(second).success).toBe(true);
    expect(second.nodes).toHaveLength(1);
    expect(second.nodes[0].index).toBe(64);
  }
  const root = await readJson(files, 'nodes/root/3dNodeIndexDocument.json.gz');
  const center = Ellipsoid.WGS84.cartographicToCartesian(root.obb.center);
  const fixedToRoot = new Matrix4().fromQuaternion(root.obb.quaternion).transpose();
  for (const child of root.children) {
    const childCenter = Ellipsoid.WGS84.cartographicToCartesian(child.obb.center);
    const childToFixed = new Matrix4().fromQuaternion(child.obb.quaternion);
    const [halfWidth, halfLength, halfHeight] = child.obb.halfSize;
    for (const width of [-halfWidth, halfWidth]) {
      for (const length of [-halfLength, halfLength]) {
        for (const height of [-halfHeight, halfHeight]) {
          const offset = childToFixed.transformAsVector([width, length, height]);
          const corner = fixedToRoot.transformAsVector(
            offset.map((component, axis) => component + childCenter[axis] - center[axis])
          );
          for (const [axis, component] of corner.entries()) {
            expect(Math.abs(component)).toBeLessThanOrEqual(root.obb.halfSize[axis]);
          }
        }
      }
    }
  }
  const leaf = await readJson(files, `nodes/${count}/3dNodeIndexDocument.json.gz`);
  expect(leaf.parentNode.obb).toEqual(root.obb);
  expect((await readJson(files, 'metadata.json')).nodeCount).toBe(count + 1);
  const lastIds = new GZipDecompressor({useNative: false}).decompressSync(
    await files
      .find(file => file.resourceId === `nodes/${count}/attributes/f_0/0.bin.gz`)!
      .blob.arrayBuffer()
  );
  expect(new DataView(lastIds).getUint32(4, true)).toBe(count - 1);
});

test('SLPK collection is atomic on limits, schema mismatch, repeated OIDs and abort', async () => {
  await expect(convertCollection(2, 1)).rejects.toMatchObject({
    code: 'OUTPUT_MEMORY_LIMIT_EXCEEDED'
  });
  const sink = createI3SMeshSink({...OPTIONS, maxMeshes: 2, maxTotalBytes: 1000000});
  expect(sink.getFiles()).toEqual([]);
  const first = {id: 'first', ...encodeI3SMeshLayer(createResource(0).mesh, OPTIONS)};
  await sink.write(first);
  expect(sink.getFiles()).toEqual([]);
  await expect(sink.write({...first, id: 'second'})).rejects.toMatchObject({
    code: 'I3S_COLLECTION_IDS_INVALID'
  });
  await sink.abort(new Error('failed'));
  expect(sink.getFiles()).toEqual([]);
  await expect(sink.write(first)).rejects.toMatchObject({code: 'I3S_COLLECTION_UNAVAILABLE'});
  const mismatched = createResource(1).mesh;
  mismatched.attributes.NORMAL = {value: new Float32Array([1, 0, 0, 1, 0, 0, 1, 0, 0]), size: 3};
  const secondSink = createI3SMeshSink({...OPTIONS, maxMeshes: 2, maxTotalBytes: 1000000});
  await secondSink.write(first);
  await expect(
    secondSink.write({
      id: 'second',
      ...encodeI3SMeshLayer(mismatched, {...OPTIONS, objectIdOffset: 1})
    })
  ).rejects.toMatchObject({code: 'I3S_COLLECTION_SCHEMA_MISMATCH'});
  await secondSink.abort(new Error('failed'));
});

test.each([
  ['nodes/1/textures/0.png', 'image/png'],
  ['nodes/1/textures/0.jpg', 'image/jpeg'],
  ['nodes/1/geometries/0.bin.gz', 'application/gzip']
])('single-mesh sink retains the MIME type of %s', async (resourceId, contentType) => {
  const bytes = new Uint8Array([1, 2, 3]);
  const resource = {
    id: 'mesh',
    files: {[resourceId]: bytes.buffer},
    maximumPositionError: 0,
    decimalStringFields: []
  };
  const sink = createSingleMeshI3SSink({maxTotalBytes: 16});
  await convertTileset({
    source: {
      inspect: async () => ({}),
      async *read() {
        yield resource;
      }
    },
    codec: {
      async *convert(input) {
        yield input;
      }
    },
    sink,
    measureInputBytes: () => bytes.length,
    measureOutputBytes: () => bytes.length
  });
  expect(sink.getFiles()[0].blob.type).toBe(contentType);
  expect(new Uint8Array(await sink.getFiles()[0].blob.arrayBuffer())).toEqual(bytes);
});

test.each([
  false,
  true
])('SLPK collection shares identical textures and retains distinct bytes (%s)', async distinct => {
  const image = new Uint8Array(
    await (await fetch('/test/data/tile-converter-texture.png')).arrayBuffer()
  );
  const sink = createI3SMeshSink({...OPTIONS, maxMeshes: 3, maxTotalBytes: 1000000});
  const source = {
    inspect: async () => ({}),
    async *read() {
      for (let index = 0; index < 3; index++) {
        const resource = createResource(index);
        resource.mesh.attributes.TEXCOORD_0 = {
          size: 2,
          value: new Float32Array([0, 0, 1, 0, 0, 1])
        };
        const bytes = image.slice();
        if (distinct && index === 2) bytes[bytes.length - 1] ^= 1;
        resource.material!.baseColorTexture = {data: bytes, mimeType: 'image/png'};
        yield resource;
      }
    }
  };
  await convertTileset({
    source,
    sink: {
      ...sink,
      /** Recycles borrowed codec buffers after the sink has accepted each resource. */
      async write(resource, signal) {
        await sink.write(resource, signal);
        for (const [name, bytes] of Object.entries(resource.files)) {
          if (name.includes('/textures/')) new Uint8Array(bytes).fill(0);
        }
      }
    },
    measureInputBytes: () => 1,
    measureOutputBytes: () => 1,
    codec: createI3SMeshConversionCodec({
      ...OPTIONS,
      draco: false,
      spatialContext: createTiles3DConversionSpatialContext({
        sourceCrs: 'EPSG:4978',
        coordinateFrame: 'geocentric',
        heightReference: 'ellipsoidal'
      })
    })
  });
  const files = sink.getFiles();
  expect(files.filter(file => file.resourceId.includes('/textures/'))).toHaveLength(
    distinct ? 2 : 1
  );
  const page = await readJson(files, 'nodepages/0.json.gz');
  for (let index = 1; index <= 3; index++) {
    expect(page.nodes[index].mesh.material.resource).toBe(distinct && index === 3 ? 3 : 1);
    expect(page.nodes[index].mesh.geometry.resource).toBe(index);
    const legacy = await readJson(files, `nodes/${index}/3dNodeIndexDocument.json.gz`);
    expect(legacy.textureData[0].href).toBe(
      index === 1 || (distinct && index === 3) ? './textures/0' : '../1/textures/0'
    );
  }
  expect(
    new Uint8Array(
      await files.find(file => file.resourceId === 'nodes/1/textures/0.png')!.blob.arrayBuffer()
    )
  ).toEqual(image);
});

test.each([
  'legacy',
  'structural'
] as const)('material parts share %s OBJECTIDs by original table row and placement', async kind => {
  const nodeCount = kind === 'legacy' ? 3 : 4;
  /** Uses the same dense feature row in three nodes and two source placements. */
  const batches = convertFeatureAttributesToArrowBatches(
    [{featureId: 'building', metadataClass: 'building', properties: {}}],
    {schema: {fields: [{name: 'feature_id', type: 'utf8', nullable: false}]}}
  );
  /** Only the first two nodes describe the same original feature. */
  const source = {
    inspect: async () => ({}),
    async *read() {
      for (let index = 0; index < nodeCount; index++) {
        yield {
          ...createResource(index),
          contentResourceId: index === 2 ? 'second' : 'first',
          features: {
            batches,
            featureIdField: 'feature_id',
            triangleFeatureIndices: new Uint32Array([0]),
            ...(kind === 'legacy'
              ? {sourceBatchRows: [7]}
              : {sourcePropertyTableRows: {tableIndex: index === 3 ? 1 : 0, rows: [7]}})
          }
        };
      }
    }
  };
  /** Reopens authored node attributes below to check the allocator and sink together. */
  const sink = createI3SMeshSink({
    ...OPTIONS,
    maxMeshes: nodeCount,
    maxTotalBytes: 1000000,
    shareSourceObjectIds: true
  });
  await convertTileset({
    source,
    sink,
    measureInputBytes: resource => resource.mesh.attributes.POSITION.value.byteLength,
    measureOutputBytes: resource =>
      Object.values(resource.files).reduce((bytes, file) => bytes + file.byteLength, 0),
    codec: createI3SMeshConversionCodec({
      ...OPTIONS,
      draco: false,
      shareSourceObjectIds: true,
      omitFeatureIdAttribute: true,
      spatialContext: createTiles3DConversionSpatialContext({
        sourceCrs: 'EPSG:4978',
        coordinateFrame: 'geocentric',
        heightReference: 'ellipsoidal'
      })
    })
  });
  /** Attribute OBJECTID values in node order. */
  const ids = await Promise.all(
    Array.from({length: nodeCount}, async (_, index) => {
      const node = index + 1;
      const file = sink
        .getFiles()
        .find(entry => entry.resourceId === `nodes/${node}/attributes/f_0/0.bin.gz`)!;
      return new DataView(
        new GZipDecompressor({useNative: false}).decompressSync(await file.blob.arrayBuffer())
      ).getUint32(4, true);
    })
  );
  expect(ids).toEqual(kind === 'legacy' ? [0, 0, 1] : [0, 0, 1, 2]);
  expect(
    (await readJson(sink.getFiles(), '3dSceneLayer.json.gz')).fields.map(
      (field: {name: string}) => field.name
    )
  ).toEqual(['OBJECTID']);
});

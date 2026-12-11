import {expect, test, vi} from 'vitest';
import {
  createBoundedMemoryTileConversionSink,
  createBrowserTileConversionSource,
  createBrowserTilesetConversionSource
} from '@loaders.gl/tile-converter/v5/core';
import {
  createI3SConversionSpatialContext,
  createTiles3DConversionSpatialContext,
  createManifestBackedTileConversionSink,
  convertTileset,
  inspectTileset,
  TileConversionError,
  validateTileset,
  type TileConversionDiagnostic,
  type TileResourceManifest,
  type TileConversionSink,
  type TileConversionSource
} from '@loaders.gl/tile-converter/v5/core';
import {
  encodePointCloudTile,
  convertFeatureAttributesToArrowBatches
} from '@loaders.gl/tile-converter/v5/adapters';
import * as arrow from 'apache-arrow';
import {
  convertArrowToSchema,
  makeMeshArrowTable,
  convertTableToMesh
} from '@loaders.gl/core/schema-utils';
import {parse} from '@loaders.gl/core';
import {Tiles3DLoader} from '@loaders.gl/tiles-3d/3d-tiles/bundled';
import {
  createTilesetSpatialReference,
  get3DTilesSpatialReference,
  getI3SSpatialReference
} from '@loaders.gl/tiles-3d/spatial';
import type {Schema} from '@loaders.gl/core/schema';

test('tile-converter(v5)#encodes a Mesh Arrow point batch as a PNTS resource', async () => {
  const pointBatch = makeMeshArrowTable({
    POSITION: {value: new Float32Array([10, 20, 30, 40, 50, 60]), size: 3},
    COLOR_0: {value: new Uint8Array([255, 0, 0, 0, 255, 0]), size: 3}
  });
  const pnts = encodePointCloudTile(pointBatch, {rtcCenter: [10, 20, 30]});
  const tile = await parse(pnts, Tiles3DLoader);

  expect(Array.from(tile.attributes.positions!)).toEqual([0, 0, 0, 30, 30, 30]);
  expect(Array.from(tile.attributes.colors!.value)).toEqual([255, 0, 0, 0, 255, 0]);
  expect(tile.rtcCenter).toEqual([10, 20, 30]);

  const mesh = convertTableToMesh(pointBatch);
  mesh.attributes.POSITION = {
    ...mesh.attributes.POSITION,
    value: new Uint16Array([0, 0, 0, 65_535, 65_535, 65_535]),
    transform: {type: 'quantization', bits: 16, origin: [10, 20, 30], range: 30}
  };
  const quantizedTile = await parse(encodePointCloudTile(mesh), Tiles3DLoader);
  expect(Array.from(quantizedTile.attributes.positions!)).toEqual([10, 20, 30, 40, 50, 60]);
});

test('tile-converter(v5)#inspectTileset delegates to the injected source', async () => {
  const source: TileConversionSource<{format: string}, Uint8Array> = {
    inspect: async () => ({format: 'fixture'}),
    read: async function* () {}
  };

  await expect(inspectTileset(source)).resolves.toEqual({format: 'fixture'});
});

test('tile-converter(v5)#convertTileset awaits writes and reports resource and byte counts', async () => {
  const inspection = {sourceProfile: 'fixture-1', targetProfile: 'fixture-2'};
  const source: TileConversionSource<typeof inspection, Uint8Array> = {
    inspect: async () => inspection,
    read: async function* () {
      yield new Uint8Array([1, 2]);
      yield new Uint8Array([3]);
    }
  };
  const writtenResources: Uint8Array[] = [];
  const progressPhases: string[] = [];
  let concurrentWrites = 0;
  let largestConcurrentWrites = 0;
  const sink: TileConversionSink<Uint8Array> = {
    write: async resource => {
      concurrentWrites++;
      largestConcurrentWrites = Math.max(largestConcurrentWrites, concurrentWrites);
      await Promise.resolve();
      writtenResources.push(resource);
      concurrentWrites--;
    },
    finalize: async () => {},
    abort: async reason => {
      throw reason;
    }
  };
  const report = await convertTileset({
    source,
    sink,
    codec: {
      convert: async function* (resource) {
        yield new Uint8Array(resource.map(value => value + 1));
      }
    },
    measureInputBytes: resource => resource.byteLength,
    measureOutputBytes: resource => resource.byteLength,
    onProgress: progress => progressPhases.push(progress.phase)
  });

  expect(writtenResources).toEqual([new Uint8Array([2, 3]), new Uint8Array([4])]);
  expect(largestConcurrentWrites).toBe(1);
  expect(report).toMatchObject({
    state: 'completed',
    inputResources: 2,
    outputResources: 2,
    inputBytes: 3,
    outputBytes: 3,
    largestOutputResourceBytes: 2,
    diagnostics: []
  });
  expect(progressPhases).toContain('finalize');
});

test('tile-converter(v5)#convertTileset aborts the destination when output exceeds the byte limit', async () => {
  const source: TileConversionSource<null, Uint8Array> = {
    inspect: async () => null,
    read: async function* () {
      yield new Uint8Array([1]);
    }
  };
  let abortReason: unknown;
  const sink: TileConversionSink<Uint8Array> = {
    write: async () => {},
    finalize: async () => {},
    abort: async reason => {
      abortReason = reason;
    }
  };

  await expect(
    convertTileset({
      source,
      sink,
      codec: {
        convert: async function* () {
          yield new Uint8Array([1, 2]);
        }
      },
      measureInputBytes: resource => resource.byteLength,
      measureOutputBytes: resource => resource.byteLength,
      maxOutputResourceBytes: 1
    })
  ).rejects.toThrow('exceeding the configured limit');
  expect(abortReason).toBeInstanceOf(TileConversionError);
  expect(abortReason).toMatchObject({code: 'OUTPUT_RESOURCE_TOO_LARGE'});
});

test('tile-converter(v5)#validateTileset returns validation diagnostics', async () => {
  const diagnostics: TileConversionDiagnostic[] = [
    {code: 'unknown-crs', message: 'CRS needs review', severity: 'error'}
  ];
  await expect(validateTileset({tileset: {}, validate: async () => diagnostics})).resolves.toEqual({
    valid: false,
    diagnostics
  });
});

test('tile-converter(v5)#convertTileset releases source iteration after cancellation', async () => {
  const controller = new AbortController();
  let sourceClosed = false;
  let sinkAborted = false;
  let conversionCount = 0;
  const source: TileConversionSource<null, Uint8Array> = {
    inspect: async () => null,
    read: async function* () {
      try {
        yield new Uint8Array([1]);
        yield new Uint8Array([2]);
      } finally {
        sourceClosed = true;
      }
    }
  };
  const sink: TileConversionSink<Uint8Array> = {
    write: async () => {
      controller.abort(new Error('cancelled by test'));
    },
    finalize: async () => {},
    abort: async () => {
      sinkAborted = true;
    }
  };

  await expect(
    convertTileset({
      source,
      sink,
      codec: {
        convert: async function* (resource) {
          conversionCount++;
          yield resource;
        }
      },
      measureInputBytes: resource => resource.byteLength,
      measureOutputBytes: resource => resource.byteLength,
      signal: controller.signal
    })
  ).rejects.toThrow('cancelled by test');
  expect(sourceClosed).toBe(true);
  expect(sinkAborted).toBe(true);
  expect(conversionCount).toBe(1);
});

test('tile-converter(v5)#manifest-backed sinks resume matching resources and finalize manifests', async () => {
  interface Resource {
    readonly id: string;
    readonly bytes: Uint8Array;
  }

  let manifest: TileResourceManifest | null = null;
  const manifestStore = {
    load: async () => manifest,
    save: async (nextManifest: TileResourceManifest) => {
      manifest = nextManifest;
    }
  };
  const writtenResources: Resource[] = [];
  let finalized = false;
  const createSink = (): TileConversionSink<Resource> => ({
    write: async resource => {
      writtenResources.push(resource);
    },
    finalize: async () => {
      finalized = true;
    },
    abort: async () => {}
  });
  const createResumableSink = () =>
    createManifestBackedTileConversionSink({
      sink: createSink(),
      manifestStore,
      getResourceId: resource => resource.id,
      measureResourceBytes: resource => resource.bytes.byteLength,
      fingerprintResource: resource => Array.from(resource.bytes).join(',')
    });
  const firstResource = {id: 'root/mesh.glb', bytes: new Uint8Array([1, 2])};
  const secondResource = {id: 'child/mesh.glb', bytes: new Uint8Array([3])};
  const report = {
    state: 'completed' as const,
    inputResources: 2,
    outputResources: 2,
    inputBytes: 3,
    outputBytes: 3,
    largestOutputResourceBytes: 2,
    diagnostics: []
  };

  const interruptedSink = await createResumableSink();
  await interruptedSink.write(firstResource);
  expect(manifest?.complete).toBe(false);

  const resumedSink = await createResumableSink();
  await resumedSink.write(firstResource);
  await resumedSink.write(secondResource);
  await resumedSink.finalize(report);

  expect(writtenResources).toEqual([firstResource, secondResource]);
  expect(finalized).toBe(true);
  expect(manifest).toMatchObject({
    version: 1,
    complete: true,
    resources: [
      {resourceId: 'child/mesh.glb', byteLength: 1, fingerprint: '3'},
      {resourceId: 'root/mesh.glb', byteLength: 2, fingerprint: '1,2'}
    ],
    report
  });
});

test('tile-converter(v5)#manifest-backed sinks reject changed content on resume', async () => {
  interface Resource {
    readonly id: string;
    readonly bytes: Uint8Array;
  }

  let manifest: TileResourceManifest | null = null;
  const manifestStore = {
    load: async () => manifest,
    save: async (nextManifest: TileResourceManifest) => {
      manifest = nextManifest;
    }
  };
  const writtenResources: Resource[] = [];
  const createResumableSink = () =>
    createManifestBackedTileConversionSink({
      sink: {
        write: async resource => {
          writtenResources.push(resource);
        },
        finalize: async () => {},
        abort: async () => {}
      },
      manifestStore,
      getResourceId: resource => resource.id,
      measureResourceBytes: resource => resource.bytes.byteLength,
      fingerprintResource: resource => Array.from(resource.bytes).join(',')
    });

  const originalResource = {id: 'root/mesh.glb', bytes: new Uint8Array([1])};
  const firstSink = await createResumableSink();
  await firstSink.write(originalResource);

  const resumedSink = await createResumableSink();
  await expect(
    resumedSink.write({id: 'root/mesh.glb', bytes: new Uint8Array([2])})
  ).rejects.toMatchObject({code: 'RESOURCE_RESUME_MISMATCH'});
  expect(writtenResources).toEqual([originalResource]);
});

test('tile-converter(v5)#manifest-backed sinks stop queued writes after a destination failure', async () => {
  interface Resource {
    readonly id: string;
    readonly bytes: Uint8Array;
  }

  const attemptedIds: string[] = [];
  const sink = await createManifestBackedTileConversionSink({
    sink: {
      write: async (resource: Resource) => {
        attemptedIds.push(resource.id);
        throw new Error('destination write failed');
      },
      finalize: async () => {},
      abort: async () => {}
    },
    manifestStore: {
      load: async () => null,
      save: async () => {}
    },
    getResourceId: resource => resource.id,
    measureResourceBytes: resource => resource.bytes.byteLength,
    fingerprintResource: resource => Array.from(resource.bytes).join(',')
  });

  const firstWrite = sink.write({id: 'first.bin', bytes: new Uint8Array([1])});
  const secondWrite = sink.write({id: 'second.bin', bytes: new Uint8Array([2])});
  await expect(firstWrite).rejects.toThrow('destination write failed');
  await expect(secondWrite).rejects.toThrow('destination write failed');
  expect(attemptedIds).toEqual(['first.bin']);
});

test('tile-converter(v5)#manifest-backed sink clears checkpoints before destination cleanup', async () => {
  interface Resource {
    readonly id: string;
    readonly bytes: Uint8Array;
  }

  let manifest: TileResourceManifest | null = null;
  const eventOrder: string[] = [];
  const sink = await createManifestBackedTileConversionSink({
    sink: {
      write: async () => {},
      finalize: async () => {},
      abort: async () => {
        eventOrder.push('destination-abort');
      }
    },
    manifestStore: {
      load: async () => manifest,
      save: async nextManifest => {
        manifest = nextManifest;
        if (nextManifest.resources.length === 0) eventOrder.push('checkpoint-cleared');
      }
    },
    getResourceId: resource => resource.id,
    measureResourceBytes: resource => resource.bytes.byteLength,
    fingerprintResource: resource => Array.from(resource.bytes).join(',')
  });

  await sink.write({id: 'tile/mesh.glb', bytes: new Uint8Array([1])});
  await sink.abort(new Error('conversion failed'));

  expect(manifest).toMatchObject({complete: false, resources: []});
  expect(eventOrder).toEqual(['checkpoint-cleared', 'destination-abort']);
});

test('tile-converter(v5)#browser memory sink returns named Blobs within its byte budget', async () => {
  const sink = createBoundedMemoryTileConversionSink({maxTotalBytes: 3});
  await sink.write({
    resourceId: 'tiles/b.glb',
    parts: [new Uint8Array([2])],
    contentType: 'model/gltf-binary'
  });
  await sink.write({resourceId: 'tiles/a.glb', parts: [new Uint8Array([1, 2])]});
  await sink.finalize({
    state: 'completed',
    inputResources: 0,
    outputResources: 2,
    inputBytes: 0,
    outputBytes: 3,
    largestOutputResourceBytes: 2,
    diagnostics: []
  });

  const files = sink.getFiles();
  expect(files.map(file => file.resourceId)).toEqual(['tiles/a.glb', 'tiles/b.glb']);
  await expect(files[0].blob.arrayBuffer()).resolves.toEqual(new Uint8Array([1, 2]).buffer);
  expect(files[1].blob.type).toBe('model/gltf-binary');
});

test('tile-converter(v5)#browser memory sink rejects output beyond its byte budget and clears on abort', async () => {
  const sink = createBoundedMemoryTileConversionSink({maxTotalBytes: 1});
  await sink.write({resourceId: 'tiles/a.glb', parts: [new Uint8Array([1])]});

  await expect(
    sink.write({resourceId: 'tiles/b.glb', parts: [new Uint8Array([2])]})
  ).rejects.toMatchObject({code: 'OUTPUT_MEMORY_LIMIT_EXCEEDED'});
  await sink.abort(new Error('cancelled'));

  expect(sink.getFiles()).toEqual([]);
});

test.each([
  Infinity,
  NaN
])('tile-converter(v5)#browser memory sink retains its validated budget after caller mutation to %s', async changedLimit => {
  const options = {maxTotalBytes: 1};
  const sink = createBoundedMemoryTileConversionSink(options);
  options.maxTotalBytes = changedLimit;
  await sink.write({resourceId: 'a', parts: [new Uint8Array([1])]});
  await expect(sink.write({resourceId: 'b', parts: [new Uint8Array([2])]})).rejects.toMatchObject({
    code: 'OUTPUT_MEMORY_LIMIT_EXCEEDED'
  });
  expect(sink.getFiles().reduce((total, file) => total + file.blob.size, 0)).toBe(1);
});

test('tile-converter(v5)#browser memory sink accepts Blobs from another browser realm', async () => {
  const iframe = document.createElement('iframe');
  document.body.append(iframe);
  try {
    const foreignBlob = new iframe.contentWindow!.Blob([new Uint8Array([1, 2])]);
    const sink = createBoundedMemoryTileConversionSink({maxTotalBytes: 2});
    await sink.write({resourceId: 'tiles/a.glb', parts: [foreignBlob]});

    const files = sink.getFiles();
    expect(files).toHaveLength(1);
    await expect(files[0].blob.arrayBuffer()).resolves.toEqual(new Uint8Array([1, 2]).buffer);
  } finally {
    iframe.remove();
  }
});

test('tile-converter(v5)#browser source reads a Blob as one bounded resource', async () => {
  const source = createBrowserTileConversionSource({
    input: new Blob([new Uint8Array([1, 2, 3])], {type: 'model/gltf-binary'}),
    resourceId: 'input.glb',
    maxInputBytes: 3
  });
  const inspection = await source.inspect();
  const iterator = source.read(inspection)[Symbol.asyncIterator]();
  const {value, done} = await iterator.next();

  expect(done).toBe(false);
  expect(inspection).toMatchObject({resourceId: 'input.glb', contentType: 'model/gltf-binary'});
  expect(value).toMatchObject({resourceId: 'input.glb', contentType: 'model/gltf-binary'});
  expect(value?.data).toEqual(new Uint8Array([1, 2, 3]));
  await expect(iterator.next()).resolves.toMatchObject({done: true});
});

test('tile-converter(v5)#browser URL source stops reading after its input byte limit', async () => {
  let canceled = false;
  const response = new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.enqueue(new Uint8Array([3]));
      },
      cancel() {
        canceled = true;
      }
    }),
    {headers: {'content-type': 'model/gltf-binary'}}
  );
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal('fetch', fetchMock);
  try {
    const source = createBrowserTileConversionSource({
      input: 'https://example.test/input.glb',
      resourceId: 'input.glb',
      maxInputBytes: 2
    });
    const iterator = source.read(await source.inspect())[Symbol.asyncIterator]();

    await expect(iterator.next()).rejects.toMatchObject({code: 'INPUT_RESOURCE_TOO_LARGE'});
    expect(fetchMock).toHaveBeenCalledWith('https://example.test/input.glb', {signal: undefined});
    expect(canceled).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('tile-converter(v5)#browser tileset source reads explicit content in order with placement transforms', async () => {
  const rootUrl = 'https://example.test/tileset.json?token=fixture';
  const rootBytes = new TextEncoder().encode(
    JSON.stringify({
      asset: {version: '1.1'},
      root: {
        transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1],
        content: {uri: 'root.glb'},
        children: [
          {
            transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 0, 0, 1],
            contents: [{uri: 'child.glb'}]
          }
        ]
      }
    })
  );
  const resourceBytes = new Map([
    [rootUrl, rootBytes],
    [`${new URL('root.glb', rootUrl).href}?token=fixture`, new Uint8Array([1])],
    [`${new URL('child.glb', rootUrl).href}?token=fixture`, new Uint8Array([2, 3])]
  ]);
  const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    const data = resourceBytes.get(url);
    return new Response(data, {
      headers: {
        'content-type': url.endsWith('tileset.json?token=fixture') ? 'application/json' : ''
      }
    });
  };
  const source = createBrowserTilesetConversionSource({
    input: rootUrl,
    maxInputBytes: rootBytes.byteLength + 3,
    maxInputResources: 2,
    fetcher
  });
  const inspection = await source.inspect();
  const output = [];
  for await (const resource of source.read(inspection)) output.push(resource);

  expect(output.map(resource => resource.resourceId)).toEqual([
    'tile-root-content-0',
    'tile-0-content-0'
  ]);
  expect(output.map(resource => [...resource.data])).toEqual([[1], [2, 3]]);
  expect(output[1].transform[12]).toBe(3);

  const limitedSource = createBrowserTilesetConversionSource({
    input: rootUrl,
    maxInputBytes: rootBytes.byteLength + 3,
    maxInputResources: 1,
    fetcher
  });
  await expect(limitedSource.inspect()).rejects.toMatchObject({
    code: 'INPUT_RESOURCE_COUNT_EXCEEDED'
  });
});

test('tile-converter(v5)#browser tileset source rejects implicit tiling and input byte overflow', async () => {
  const rootUrl = 'https://example.test/tileset.json';
  const rootBytes = new TextEncoder().encode(
    JSON.stringify({
      asset: {version: '1.1'},
      root: {implicitTiling: {}, content: {uri: 'tile.glb'}}
    })
  );
  const implicitSource = createBrowserTilesetConversionSource({
    input: rootUrl,
    maxInputBytes: 1024,
    maxInputResources: 1,
    fetcher: async () => new Response(rootBytes)
  });
  await expect(implicitSource.inspect()).rejects.toMatchObject({
    code: 'UNSUPPORTED_BROWSER_TILESET'
  });

  const legacyImplicitBytes = new TextEncoder().encode(
    JSON.stringify({
      asset: {version: '1.0'},
      root: {extensions: {'3DTILES_implicit_tiling': {}}, content: {url: 'tile.b3dm'}}
    })
  );
  const legacyImplicitSource = createBrowserTilesetConversionSource({
    input: rootUrl,
    maxInputBytes: 1024,
    maxInputResources: 1,
    fetcher: async () => new Response(legacyImplicitBytes)
  });
  await expect(legacyImplicitSource.inspect()).rejects.toMatchObject({
    code: 'UNSUPPORTED_BROWSER_TILESET'
  });

  let canceled = false;
  const explicitRootBytes = new TextEncoder().encode(
    JSON.stringify({asset: {version: '1.1'}, root: {content: {uri: 'tile.glb'}}})
  );
  const nestedRootBytes = new TextEncoder().encode(
    JSON.stringify({asset: {version: '1.1'}, root: {content: {uri: 'nested.json'}}})
  );
  const nestedSource = createBrowserTilesetConversionSource({
    input: rootUrl,
    maxInputBytes: 1024,
    maxInputResources: 1,
    fetcher: async input =>
      String(input) === rootUrl
        ? new Response(nestedRootBytes)
        : new Response(`${' '.repeat(40)}{"asset":{"version":"1.1"}}`, {
            headers: {'content-type': 'text/plain'}
          })
  });
  const nestedInspection = await nestedSource.inspect();
  const nestedIterator = nestedSource.read(nestedInspection)[Symbol.asyncIterator]();
  await expect(nestedIterator.next()).rejects.toMatchObject({
    code: 'UNSUPPORTED_BROWSER_TILESET_CONTENT'
  });

  const source = createBrowserTilesetConversionSource({
    input: rootUrl,
    maxInputBytes: explicitRootBytes.byteLength,
    maxInputResources: 1,
    fetcher: async input =>
      String(input) === rootUrl
        ? new Response(explicitRootBytes)
        : new Response(
            new ReadableStream<Uint8Array>({
              start(controller) {
                controller.enqueue(new Uint8Array([1]));
              },
              cancel() {
                canceled = true;
              }
            })
          )
  });
  const inspection = await source.inspect();
  const iterator = source.read(inspection)[Symbol.asyncIterator]();
  await expect(iterator.next()).rejects.toMatchObject({code: 'INPUT_RESOURCE_TOO_LARGE'});
  expect(canceled).toBe(true);
});

test('tile-converter(v5)#3D Tiles spatial context transforms ECEF positions and bounds', () => {
  const spatial = createTiles3DConversionSpatialContext(
    get3DTilesSpatialReference({root: {boundingVolume: {region: [0, 0, 0.01, 0.01, 0, 100]}}}),
    {targetCrs: 'EPSG:3857'}
  );

  const positions = spatial.transformPositions(new Float64Array([6378137.25, 0, 0]));
  const bounds = spatial.transformBoundingVolume({
    region: [0, 0, 0.01, 0.01, 0, 100]
  });

  expect(positions).toBeInstanceOf(Float64Array);
  expect(positions[0]).toBeCloseTo(0, 4);
  expect(positions[2]).toBeCloseTo(0.25, 3);
  expect(spatial.spatialReference.status).toBe('transformed');
  expect(bounds.box).toHaveLength(12);
  expect(bounds.box?.every(Number.isFinite)).toBe(true);
});

test('tile-converter(v5)#spatial contexts retain targets from normalized references', () => {
  const discovered = createTilesetSpatialReference(
    {sourceCrs: 'EPSG:4326', heightReference: 'ellipsoidal', provenance: 'metadata'},
    {targetCrs: 'EPSG:3857'}
  );
  const spatial = createTiles3DConversionSpatialContext(discovered);

  expect(spatial.spatialReference.targetCrs).toBe('EPSG:3857');
  expect(spatial.transformPositions([1, 1, 0])[0]).toBeCloseTo(111319.49, 1);
});

test('tile-converter(v5)#I3S spatial context normalizes vertical units and keeps stable origins', () => {
  const spatial = createI3SConversionSpatialContext(
    getI3SSpatialReference({
      spatialReference: {wkid: 4326},
      heightModelInfo: {heightModel: 'ellipsoidal', heightUnit: 'foot'}
    }),
    {targetCrs: 'EPSG:3857'}
  );

  const transformed = spatial.transformPositions(new Float64Array([0, 0, 100]), [0, 0, 0]);

  expect(transformed.sourcePositions).toEqual(new Float64Array([0, 0, 30.48]));
  expect(transformed.positions[2]).toBeCloseTo(30.48, 4);
  expect(transformed.origin[2]).toBe(0);
  expect(spatial.spatialReference.status).toBe('transformed');
});

test('tile-converter(v5)#spatial context rejects unknown CRS requests with diagnostics', () => {
  try {
    createTiles3DConversionSpatialContext({}, {targetCrs: 'EPSG:4326'});
    throw new Error('Expected the spatial request to be rejected');
  } catch (error) {
    expect(error).toBeInstanceOf(TileConversionError);
    expect(error).toMatchObject({
      code: 'SPATIAL_REFERENCE_UNRESOLVED',
      diagnostics: expect.arrayContaining([
        expect.objectContaining({code: 'SPATIAL_REFERENCE_UNRESOLVED', severity: 'error'})
      ])
    });
  }
});

test('tile-converter(v5)#spatial transformer initialization failures use typed diagnostics', () => {
  const discovered = {
    sourceCrs: 'EPSG:4326',
    heightReference: 'orthometric' as const,
    provenance: 'metadata' as const
  };
  const options = {
    targetHeightReference: 'ellipsoidal' as const,
    geoidModel: 'missing-test-geoid'
  };

  for (const createContext of [
    () => createTiles3DConversionSpatialContext(discovered, options),
    () => createI3SConversionSpatialContext(discovered, options)
  ]) {
    try {
      createContext();
      throw new Error('Expected spatial transformer initialization to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(TileConversionError);
      expect(error).toMatchObject({
        code: 'SPATIAL_REFERENCE_UNRESOLVED',
        diagnostics: expect.arrayContaining([
          expect.objectContaining({
            code: 'SPATIAL_REFERENCE_UNRESOLVED',
            severity: 'error',
            message: expect.stringContaining('geoid model')
          })
        ])
      });
    }
  }
});

test('tile-converter(v5)#I3S spatial context applies an explicit async terrain provider', async () => {
  const spatial = createI3SConversionSpatialContext(
    getI3SSpatialReference({
      spatialReference: {wkid: 4326},
      heightModelInfo: {heightModel: 'ellipsoidal', heightUnit: 'meter'},
      elevationInfo: {mode: 'relativeToGround'}
    }),
    {
      targetCrs: 'EPSG:3857',
      terrainElevationProvider: {
        heightReference: 'ellipsoidal',
        sampleElevations: async positions => positions.map(() => 100),
        getElevationRange: async () => ({minimum: 100, maximum: 100})
      }
    }
  );

  const transformed = await spatial.transformPositionsAsync([0, 0, 5], [0, 0, 0]);

  expect(transformed.positions).toEqual(new Float32Array([0, 0, 5]));
  expect(transformed.sourcePositions).toEqual(new Float64Array([0, 0, 105]));
});

test('tile-converter(v5)#feature attributes preserve exact IDs, nulls, lists, and raw metadata', () => {
  const schema: Schema = {
    fields: [
      {name: 'feature_id', type: 'int64', nullable: false},
      {name: 'name', type: 'utf8', nullable: true},
      {
        name: 'class_codes',
        type: {type: 'list', children: [{name: 'item', type: 'uint16', nullable: false}]},
        nullable: true
      },
      {name: 'raw_metadata', type: 'binary', nullable: true}
    ],
    metadata: {source: 'i3s'}
  };
  const batches = convertFeatureAttributesToArrowBatches(
    [
      {
        featureId: 9007199254740993n,
        metadataClass: 'Buildings',
        properties: {name: 'Café', class_codes: [2, 7]},
        rawMetadata: new Uint8Array([10, 11])
      },
      {
        featureId: 9007199254740994n,
        metadataClass: 'Buildings',
        properties: {name: null, class_codes: null}
      },
      {
        featureId: 9007199254740995n,
        metadataClass: 'Buildings',
        properties: {name: '雪', class_codes: [9]}
      }
    ],
    {schema, rawMetadataField: 'raw_metadata', batchSize: 2}
  );

  expect(batches.map(batch => batch.numRows)).toEqual([2, 1]);
  expect(batches[0].schema.metadata.get('loaders.gl:feature-class')).toBe('Buildings');
  expect(batches[0].getChild('feature_id')?.get(0)).toBe(9007199254740993n);
  expect(batches[0].getChild('name')?.get(0)).toBe('Café');
  expect(batches[0].getChild('name')?.get(1)).toBeNull();
  expect(batches[0].getChild('class_codes')?.get(0)?.toArray()).toEqual(new Uint16Array([2, 7]));
  expect(batches[0].getChild('raw_metadata')?.get(0)).toEqual(new Uint8Array([10, 11]));
  expect(batches[1].getChild('feature_id')?.get(0)).toBe(9007199254740995n);
  expect(batches[1].getChild('name')?.get(0)).toBe('雪');
});

test('tile-converter(v5)#feature attributes reject unmapped values and unsafe numeric IDs', () => {
  const schema: Schema = {
    fields: [{name: 'feature_id', type: 'int64', nullable: false}],
    metadata: {}
  };
  const baseFeature = {metadataClass: 'Parcels', properties: {unmapped: 'value'}};

  expect(() =>
    convertFeatureAttributesToArrowBatches([{...baseFeature, featureId: 1}], {schema})
  ).toThrow('not declared in the Arrow schema');
  expect(() =>
    convertFeatureAttributesToArrowBatches(
      [{metadataClass: 'Parcels', featureId: Number.MAX_SAFE_INTEGER + 1, properties: {}}],
      {schema}
    )
  ).toThrow(TileConversionError);

  expect(() =>
    convertFeatureAttributesToArrowBatches(
      [{metadataClass: 'Parcels', featureId: 1, properties: {count: 256}}],
      {
        schema: {
          fields: [
            {name: 'feature_id', type: 'int64', nullable: false},
            {name: 'count', type: 'uint8', nullable: false}
          ],
          metadata: {}
        }
      }
    )
  ).toThrow('outside the range');
});

test('tile-converter(v5)#feature attributes validate nullability, integer schemas, and decimals', () => {
  const feature = {featureId: 1, metadataClass: 'Parcels', properties: {}};

  expect(() =>
    convertFeatureAttributesToArrowBatches([feature], {
      schema: {
        fields: [
          {name: 'feature_id', type: 'int64', nullable: false},
          {name: 'optional', type: 'utf8'}
        ],
        metadata: {}
      }
    })
  ).toThrow('has no value');

  expect(() =>
    convertFeatureAttributesToArrowBatches([feature], {
      schema: {fields: [{name: 'feature_id', type: 'int'}], metadata: {}}
    })
  ).toThrow('explicit integer width and signedness');

  expect(() =>
    convertFeatureAttributesToArrowBatches([{...feature, properties: {amount: 1.25}}], {
      schema: {
        fields: [
          {name: 'feature_id', type: 'int64', nullable: false},
          {
            name: 'amount',
            type: {type: 'decimal', bitWidth: 128, precision: 8, scale: 2},
            nullable: true
          }
        ],
        metadata: {}
      }
    })
  ).toThrow('unscaled bigint decimal value');
});

test('tile-converter(v5)#feature attributes accept Dates for timestamps with a timezone', () => {
  const schema = convertArrowToSchema(
    new arrow.Schema([
      new arrow.Field('feature_id', new arrow.Int32(), false),
      new arrow.Field('updated', new arrow.TimestampMillisecond('UTC'), true)
    ])
  );
  const updated = new Date(Date.UTC(2024, 0, 2, 3, 4, 5, 6));

  const [batch] = convertFeatureAttributesToArrowBatches(
    [{featureId: 1, metadataClass: 'Parcels', properties: {updated}}],
    {schema}
  );
  const column = batch.getChild('updated')!;
  expect(String(column.type)).toBe('Timestamp<MILLISECOND, UTC>');
  expect(column.get(0)).toBe(updated.getTime());

  expect(() =>
    convertFeatureAttributesToArrowBatches(
      [{featureId: 1, metadataClass: 'Parcels', properties: {updated: '2024-01-02'}}],
      {schema}
    )
  ).toThrow('a valid Date');
});

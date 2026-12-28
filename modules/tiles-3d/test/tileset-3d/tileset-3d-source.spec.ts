// loaders.gl
// SPDX-License-Identifier: MIT AND Apache-2.0
// Copyright vis.gl contributors

import {MemoryLog} from 'probe.gl/log';
import {expect, test, vi} from 'vitest';
import {coreApi} from '@loaders.gl/core';
import {
  createQueryParameterCredential,
  RangeRequestScheduler,
  ScheduledReadableFile,
  type Loader,
  type LoaderWithParser
} from '@loaders.gl/core/loader-utils';
import {I3SLoader} from '@loaders.gl/tiles-3d/i3s';
import {Tiles3DLoader} from '@loaders.gl/tiles-3d/3d-tiles';
import {
  IndexedArchiveTilesetSource,
  LOD_METRIC_TYPE,
  Tile3D,
  Tileset3D,
  TILE_REFINEMENT,
  isTileset3DSource,
  type TilesetJSON,
  type TilesetSourceResolver
} from '@loaders.gl/tiles-3d/tileset';
import {I3SSource} from '@loaders.gl/tiles-3d/i3s/bundled';
import {createImplicitSubtreeReference} from '@loaders.gl/tiles-3d/api';
import {Tiles3DSource} from '@loaders.gl/tiles-3d/3d-tiles/bundled';
import {type ImplicitTilingDescriptor} from '@loaders.gl/tiles-3d/3d-tiles';
import {createTilesetSpatialReference} from '@loaders.gl/tiles-3d/spatial';
test('Tiles3DSource lazily loads, installs and caches one implicit subtree', async () => {
  const descriptor: ImplicitTilingDescriptor = {
    contentUrlTemplate: 'https://example.com/content/{level}/{x}/{y}.b3dm',
    subtreesUrlTemplate: 'https://example.com/subtrees/{level}/{x}/{y}.subtree',
    subdivisionScheme: 'QUADTREE',
    subtreeLevels: 1,
    maximumLevel: 1,
    refine: TILE_REFINEMENT.REPLACE,
    lodMetricType: LOD_METRIC_TYPE.GEOMETRIC_ERROR,
    rootLodMetricValue: 16,
    rootBoundingVolume: {region: [0, 0, 1, 1, 0, 10]}
  };
  const implicitSubtree = createImplicitSubtreeReference(descriptor, {
    level: 0,
    x: 0,
    y: 0,
    z: 0
  });
  /** Creates an independent runtime placeholder for the same subtree resource. */
  const createRootHeader = () => ({
    id: `${implicitSubtree.subtreeUrl}#implicit=0/0/0/0`,
    children: [],
    implicitSubtree,
    boundingVolume: descriptor.rootBoundingVolume,
    geometricError: 16,
    lodMetricType: descriptor.lodMetricType,
    lodMetricValue: 16,
    refine: descriptor.refine,
    type: 'empty'
  });
  const requestedUrls: string[] = [];
  let subtreeMode: unknown;
  const resolver: TilesetSourceResolver = {
    async loadRoot() {
      throw new Error('preloaded metadata should not request a root resource');
    },
    async loadResource(url, _loader, loadOptions) {
      requestedUrls.push(url);
      subtreeMode = (loadOptions['3d-tiles'] as Record<string, unknown>)?.isSubtree;
      return {
        tileAvailability: {constant: 1},
        contentAvailability: {constant: 1},
        childSubtreeAvailability: {constant: 1}
      };
    }
  };
  const tilesetJson: TilesetJSON = {
    shape: 'tileset3d',
    type: 'TILES3D',
    url: 'https://example.com/tileset.json',
    basePath: 'https://example.com',
    loader: Tiles3DLoader,
    resolver,
    asset: {version: '1.1'},
    queryString: 'token=abc',
    lodMetricType: descriptor.lodMetricType,
    lodMetricValue: 16,
    root: createRootHeader()
  };
  const source = new Tiles3DSource(tilesetJson, {
    '3d-tiles': {maximumCachedSubtrees: 2}
  });
  const tileset = new Tileset3D(source);
  await tileset.tilesetInitializationPromise;
  expect(requestedUrls.length, 'initialization performs no implicit subtree request').toBe(0);
  const root = tileset.root!;
  await root.loadChildren({} as any);
  expect(subtreeMode, 'routes bytes through subtree parsing mode').toBe(true);
  expect(requestedUrls).toEqual(['https://example.com/subtrees/0/0/0.subtree?token=abc']);
  expect(root.contentUrl).toBe('https://example.com/content/0/0/0.b3dm');
  expect(root.children.length, 'installs only the requested subtree boundary').toBe(4);
  expect(root.children.every(child => child.hasUnloadedChildren)).toBeTruthy();
  expect(root.childrenState).toBe('ready');
  const parent = new Tile3D(tileset, {
    ...createRootHeader(),
    implicitSubtree: undefined,
    transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 100, 0, 0, 1]
  });
  source.onTileLoaded(tileset, parent, {
    loaded: true,
    nestedTileset: {
      ...tilesetJson,
      spatialMetadata: tileset.spatialReference,
      root: {...createRootHeader(), transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 20, 0, 0, 1]}
    }
  });
  const nestedRoot = parent.children[0];
  await nestedRoot.loadChildren({} as any);
  expect(nestedRoot.computedTransform[12]).toBe(120);
  expect(nestedRoot.header.boundingVolume).toEqual(descriptor.rootBoundingVolume);
  expect(nestedRoot.header._spatialTransform).toBeUndefined();
  expect(nestedRoot.children[0].header._spatialReference.status).toBe('native');
  expect(nestedRoot.children[0].computedTransform[12]).toBe(120);
  expect(requestedUrls.length, 'deduplicates the final subtree URL through parsed cache').toBe(1);
  expect(source.getImplicitTilingStats()).toEqual({
    requestedSubtrees: 1,
    loadedSubtrees: 2,
    cacheHits: 1,
    cachedSubtrees: 1,
    pendingSubtrees: 0,
    materializedTiles: 8
  });
  tileset.destroy();
  expect(source.getImplicitTilingStats().cachedSubtrees, 'destroy releases parsed metadata').toBe(
    0
  );
});
test('isTileset3DSource recognizes explicit source implementations', () => {
  const tiles3DSource = new Tiles3DSource({
    url: 'https://example.com/tileset.json',
    loader: Tiles3DLoader,
    root: {refine: 'ADD'},
    asset: {version: '1.0'}
  } as any);
  const i3sSource = new I3SSource({
    url: 'https://example.com/layers/0',
    loader: I3SLoader,
    root: {refine: 'ADD'}
  } as any);
  expect(isTileset3DSource(tiles3DSource)).toBeTruthy();
  expect(isTileset3DSource(i3sSource)).toBeTruthy();
  expect(
    isTileset3DSource({
      initialize: async () => {},
      getRootTileset: async () => ({}),
      loadTileContent: async () => ({loaded: true})
    }),
    'partial lookalikes without initializeTileHeaders are rejected'
  ).toBeFalsy();
});
test('Tiles3DSource initializes metadata and merges source query parameters', async () => {
  const tilesetJson: TilesetJSON = {
    type: 'tileset',
    url: 'https://example.com/root/tileset.json',
    loader: Tiles3DLoader,
    asset: {version: '1.0', tilesetVersion: '42'},
    root: {refine: 'ADD'},
    lodMetricType: 'geometricError',
    lodMetricValue: 16,
    queryString: 'session=abc123',
    extensionsUsed: ['KHR_texture_basisu'],
    schema: {
      classes: {
        tileset: {
          properties: {crs: {semantic: 'TILESET_CRS_GEOCENTRIC'}}
        }
      }
    },
    metadata: {class: 'tileset', properties: {crs: 'EPSG:4978'}}
  };
  const source = new Tiles3DSource({...tilesetJson, coreApi});
  await source.initialize();
  const metadata = source.getMetadata();
  expect(metadata.basePath).toBe('https://example.com/root');
  expect(metadata.refine).toBe('ADD');
  expect(metadata.spatialReference?.sourceCrs).toBe('EPSG:4978');
  expect(source.hasExtension('KHR_texture_basisu')).toBeTruthy();
  expect(source.getTileUrl('https://example.com/root/tile.b3dm?existing=1')).toBe(
    'https://example.com/root/tile.b3dm?existing=1&session=abc123&v=42'
  );
  expect(source.getTileUrl('data:application/octet-stream;base64,AA==')).toBe(
    'data:application/octet-stream;base64,AA=='
  );
});
test('Tiles3DSource applies an API key while preserving Google 3D Tiles sessions', async () => {
  const requestedURLs: string[] = [];
  let parseCount = 0;
  const loader = {
    id: 'credential-tiles',
    name: 'Credential test tiles',
    module: 'tiles',
    version: '0.0.0',
    extensions: [],
    mimeTypes: [],
    options: {},
    parse: async () => {
      parseCount++;
      return parseCount === 1
        ? {
            shape: 'tileset3d',
            type: 'TILES3D',
            asset: {version: '1.1'},
            root: {refine: 'ADD'},
            lodMetricType: 'geometricError',
            lodMetricValue: 16
          }
        : {shape: 'tile3d'};
    }
  } as unknown as LoaderWithParser;
  const source = new Tiles3DSource(
    {
      url: 'https://tile.googleapis.com/v1/3dtiles/root.json',
      loader,
      coreApi
    },
    {
      core: {
        credentials: [
          createQueryParameterCredential({
            id: 'google-maps-key',
            origins: ['https://tile.googleapis.com'],
            parameterName: 'key',
            token: 'api-key'
          })
        ],
        fetch: async url => {
          requestedURLs.push(String(url));
          return new Response(new Uint8Array([1]));
        }
      }
    }
  );

  await source.initialize();
  await source.loadTileContent({
    contentUrl:
      'https://tile.googleapis.com/v1/3dtiles/datasets/example/tile.glb?session=session-id'
  } as Tile3D);

  expect(requestedURLs).toEqual([
    'https://tile.googleapis.com/v1/3dtiles/root.json?key=api-key',
    'https://tile.googleapis.com/v1/3dtiles/datasets/example/tile.glb?session=session-id&key=api-key'
  ]);
});
test('I3SSource initializes promised roots and appends auth tokens to tile urls', async () => {
  const source = new I3SSource(
    {
      type: 'tileset',
      url: 'https://example.com/SceneServer/layers/0',
      loader: I3SLoader,
      root: Promise.resolve({id: 'root-node', refine: 'ADD'}),
      lodMetricType: 'maxScreenThresholdSQ',
      lodMetricValue: 4,
      nodePagesTile: {nodesInNodePages: 7},
      spatialReference: {wkid: 4326, vcsWkid: 5703},
      heightModelInfo: {
        heightModel: 'gravity_related_height',
        vertCRS: 'EPSG:5703'
      },
      store: {extent: [0, 0, 1, 1]}
    } as any,
    {i3s: {token: 'secret-token'}}
  );
  await source.initialize();
  const metadata = source.getMetadata();
  expect(metadata.tileset.root.id, 'promised roots are awaited during initialization').toBe(
    'root-node'
  );
  expect(metadata.spatialReference).toMatchObject({
    sourceCrs: 'EPSG:4326',
    verticalCrs: 'EPSG:5703',
    heightReference: 'orthometric'
  });
  expect(source.getTileUrl('https://example.com/SceneServer/layers/0/nodes/1')).toBe(
    'https://example.com/SceneServer/layers/0/nodes/1?token=secret-token'
  );
  expect(source.getTilesTotalCount()).toBe(7);
});
test('I3SSource routes binary tile content through the worker-capable content loader', async () => {
  const resourceLoaders: Loader[] = [];
  const resolver: TilesetSourceResolver = {
    async loadRoot() {
      throw new Error('preloaded metadata should not request a root resource');
    },
    async loadResource(_url, loader) {
      resourceLoaders.push(loader);
      return loader.id === 'i3s' ? {id: '1', refine: 'REPLACE'} : {vertexCount: 3};
    }
  };
  const source = new I3SSource({
    type: 'tileset',
    url: 'https://example.com/SceneServer/layers/0',
    loader: I3SLoader,
    resolver,
    root: {id: 'root-node', refine: 'REPLACE'},
    lodMetricType: 'maxScreenThresholdSQ',
    lodMetricValue: 4,
    store: {}
  } as any);
  await source.initialize();
  await source.loadChildTileHeader?.({} as Tile3D, '1', {} as any);

  const tile = {
    contentUrl: 'https://example.com/SceneServer/layers/0/nodes/1/geometries/0',
    header: {},
    tileset: {
      options: {i3s: {}, spatial: {}},
      spatialReference: {status: 'native'}
    }
  } as Tile3D;
  await source.loadTileContent(tile);

  expect(resourceLoaders.map(loader => loader.id)).toEqual(['i3s', 'i3s-content']);
  expect(resourceLoaders[1].worker).toBe(true);
  expect(tile.content).toEqual({vertexCount: 3});
});
test('I3SSource transforms traversal bounds and preserves a geographic view center', async () => {
  const source = new I3SSource({
    type: 'tileset',
    url: 'https://example.com/SceneServer/layers/0',
    loader: I3SLoader,
    root: {
      id: 'root-node',
      refine: 'REPLACE',
      mbs: [10, 0, 12, 100],
      boundingVolume: {sphere: [10, 0, 12, 100]},
      lodMetricType: 'maxScreenThresholdSQ',
      lodMetricValue: 4
    },
    lodMetricType: 'maxScreenThresholdSQ',
    lodMetricValue: 4,
    spatialReference: {wkid: 4326},
    store: {normalReferenceFrame: 'earth-centered'}
  } as any);
  const tileset = new Tileset3D(source, {spatial: {targetCrs: 'EPSG:3857'}});
  await tileset.tilesetInitializationPromise;

  expect(tileset.spatialReference).toMatchObject({
    targetCrs: 'EPSG:3857',
    status: 'transformed'
  });
  expect(tileset.root?.header.boundingVolume.box).toHaveLength(12);
  expect(tileset.root?.header.spatialBoundingVolume.box).toHaveLength(12);
  expect(tileset.root?.header.spatialBoundingVolume.box[0]).toBeCloseTo(1113194.9079, 2);
  expect(tileset.root?.boundingVolume.center[0]).toBeGreaterThan(6_000_000);
  expect(tileset.root?.header.i3sLodMbs.slice(0, 3)).toEqual([10, 0, 12]);
  expect(tileset.cartographicCenter[0]).toBeCloseTo(10, 8);
  expect(tileset.cartographicCenter[1]).toBeCloseTo(0, 8);
});
test('I3SSource prepares terrain-relative root bounds before tile initialization', async () => {
  let rangeCallCount = 0;
  const terrainElevationProvider = {
    sampleElevations(positions: readonly (readonly [number, number])[]) {
      return Promise.resolve(positions.map(() => 50));
    },
    getElevationRange() {
      rangeCallCount++;
      return Promise.resolve({minimum: 50, maximum: 50});
    }
  };
  const source = new I3SSource({
    type: 'tileset',
    url: 'https://example.com/SceneServer/layers/0',
    loader: I3SLoader,
    root: {
      id: 'root-node',
      refine: 'REPLACE',
      mbs: [10, 20, 5, 0],
      boundingVolume: {sphere: [10, 20, 5, 0]},
      lodMetricType: 'maxScreenThresholdSQ',
      lodMetricValue: 4
    },
    lodMetricType: 'maxScreenThresholdSQ',
    lodMetricValue: 4,
    spatialReference: {wkid: 4326},
    heightModelInfo: {heightModel: 'ellipsoidal', heightUnit: 'meter'},
    elevationInfo: {mode: 'relativeToGround', offset: 2, unit: 'meter'},
    store: {normalReferenceFrame: 'earth-centered'}
  } as any);
  const tileset = new Tileset3D(source, {
    spatial: {targetCrs: 'EPSG:4326', terrainElevationProvider}
  });
  await tileset.tilesetInitializationPromise;

  expect(rangeCallCount).toBe(1);
  expect(tileset.root?.header.i3sLodMbs[0]).toBeCloseTo(10, 8);
  expect(tileset.root?.header.i3sLodMbs[1]).toBeCloseTo(20, 8);
  expect(tileset.root?.header.i3sLodMbs[2]).toBeCloseTo(57, 8);
  expect(tileset.root?.header.spatialBoundingVolume.region[4]).toBeCloseTo(57, 8);
  expect(tileset.root?.header.spatialBoundingVolume.region[5]).toBeCloseTo(57, 8);
  expect(tileset.cartographicCenter[0]).toBeCloseTo(10, 8);
  expect(tileset.cartographicCenter[1]).toBeCloseTo(20, 8);
  expect(tileset.cartographicCenter[2]).toBeCloseTo(57, 8);
});
test('I3SSource rejects unresolved format-owned vertical operations', async () => {
  const source = new I3SSource({
    type: 'tileset',
    url: 'https://example.com/SceneServer/layers/0',
    loader: I3SLoader,
    root: {
      id: 'root-node',
      refine: 'REPLACE',
      mbs: [10, 20, 5, 0],
      boundingVolume: {sphere: [10, 20, 5, 0]},
      lodMetricType: 'maxScreenThresholdSQ',
      lodMetricValue: 4
    },
    lodMetricType: 'maxScreenThresholdSQ',
    lodMetricValue: 4,
    spatialReference: {wkid: 4326},
    heightModelInfo: {heightModel: 'ellipsoidal', heightUnit: 'furlong'}
  } as any);
  const tileset = new Tileset3D(source);

  await expect(tileset.tilesetInitializationPromise).rejects.toThrow(
    'Unsupported I3S vertical unit furlong'
  );
});
test('I3SSource appends auth tokens before loading URL-backed root metadata', async () => {
  const requestedUrls: string[] = [];
  const resolver: TilesetSourceResolver = {
    async loadRoot(url) {
      requestedUrls.push(url);
      return {
        type: 'tileset',
        url,
        loader: I3SLoader,
        root: {id: 'root-node', refine: 'REPLACE'}
      } as any;
    },
    async loadResource() {
      return null;
    }
  };

  const source = new I3SSource(
    {
      url: 'https://example.com/SceneServer/layers/0?existing=1',
      loader: I3SLoader,
      resolver
    },
    {i3s: {token: 'secret-token'}}
  );

  await source.initialize();

  expect(requestedUrls).toEqual([
    'https://example.com/SceneServer/layers/0?existing=1&token=secret-token'
  ]);
  expect(source.getTileUrl('https://example.com/SceneServer/layers/0?token=caller-token')).toBe(
    'https://example.com/SceneServer/layers/0?token=caller-token'
  );
  expect(
    source.getTileUrl('https://example.com/SceneServer/layers/0?redirect=https://host/path?a=1')
  ).toBe(
    'https://example.com/SceneServer/layers/0?redirect=https://host/path?a=1&token=secret-token'
  );
});
test('I3SSource applies generic searchParams before loading root metadata', async () => {
  const requestedUrls: string[] = [];
  const resolver: TilesetSourceResolver = {
    async loadRoot(url) {
      requestedUrls.push(url);
      return {
        type: 'tileset',
        url,
        loader: I3SLoader,
        root: {id: 'root-node', refine: 'REPLACE'}
      } as any;
    },
    async loadResource() {
      return null;
    }
  };

  const source = new I3SSource(
    {url: 'https://example.com/SceneServer/layers/0', loader: I3SLoader, resolver},
    {searchParams: {token: 'secret-token'}}
  );

  await source.initialize();

  expect(requestedUrls).toEqual(['https://example.com/SceneServer/layers/0?token=secret-token']);
});
test('Tiles3DSource uses injected resolvers for root metadata and tile content', async () => {
  const rootTileset: TilesetJSON = {
    asset: {version: '1.0'},
    root: {
      refine: 'ADD',
      children: [],
      content: {uri: 'root.b3dm'}
    },
    lodMetricType: 'geometricError',
    lodMetricValue: 16
  };
  const tileContent = {content: 'from-resolver'};
  let rootLoadCount = 0;
  let resourceLoadCount = 0;
  let resourceTilesetMode: unknown;
  const resolver: TilesetSourceResolver = {
    async loadRoot() {
      rootLoadCount++;
      return rootTileset;
    },
    async loadResource(_url, _loader, loadOptions) {
      resourceLoadCount++;
      resourceTilesetMode = (loadOptions['3d-tiles'] as Record<string, unknown>)?.isTileset;
      return tileContent;
    }
  };
  const source = new Tiles3DSource(
    {
      url: 'https://example.com/root/test.3tz',
      loader: Tiles3DLoader,
      basePath: 'https://example.com/root/test.3tz',
      resolver
    },
    {}
  );
  await source.initialize();
  const tile = {contentUrl: 'https://example.com/root/test.3tz/root.b3dm', type: 'b3dm'} as any;
  const loadResult = await source.loadTileContent(tile);
  expect(rootLoadCount, 'root metadata goes through the injected resolver').toBe(1);
  expect(resourceLoadCount, 'tile content goes through the injected resolver').toBe(1);
  expect(resourceTilesetMode, 'content kind is detected from bytes rather than URL').toBe('auto');
  expect(tile.content).toBe(tileContent);
  expect(loadResult.nestedTileset).toBeFalsy();
});
test('Tiles3DSource recognizes extensionless nested tilesets from parsed shape', async () => {
  const nestedTileset = {shape: 'tileset3d', asset: {version: '1.1'}, root: {}};
  const resolver: TilesetSourceResolver = {
    async loadRoot() {
      return {
        asset: {version: '1.1'},
        root: {refine: 'REPLACE'},
        lodMetricType: 'geometricError',
        lodMetricValue: 1
      };
    },
    async loadResource() {
      return nestedTileset;
    }
  };
  const source = new Tiles3DSource({
    url: 'https://example.com/root',
    loader: Tiles3DLoader,
    resolver
  });
  await source.initialize();
  const tile = {contentUrl: 'https://example.com/nested/signed-resource?token=one'} as any;
  const loadResult = await source.loadTileContent(tile);
  expect(loadResult.nestedTileset).toBe(nestedTileset);
  expect(tile.content).toBe(nestedTileset);
});
test('Tiles3DSource resolves nested CRS into the parent output frame', () => {
  const source = new Tiles3DSource({
    url: 'https://example.com/root',
    loader: Tiles3DLoader,
    asset: {version: '1.1'},
    root: {refine: 'REPLACE'}
  } as any);
  const parentSpatialReference = createTilesetSpatialReference(
    {
      sourceCrs: 'EPSG:4978',
      coordinateFrame: 'geocentric',
      axisOrder: 'xyz',
      heightReference: 'ellipsoidal',
      provenance: 'metadata'
    },
    {targetCrs: 'EPSG:4978', outputCoordinates: 'target-crs'}
  );
  const nestedSpatialReference = createTilesetSpatialReference({
    sourceCrs: 'EPSG:4326',
    coordinateFrame: 'geographic',
    axisOrder: 'xyz',
    heightReference: 'ellipsoidal',
    provenance: 'metadata'
  });
  let initializedNestedTileset: any;
  const tileset = {
    spatialReference: parentSpatialReference,
    options: {spatial: {targetCrs: 'EPSG:4978', outputCoordinates: 'target-crs'}},
    _initializeTileHeaders(nestedTileset: any) {
      initializedNestedTileset = nestedTileset;
    }
  } as any;
  const nestedTileset = {
    shape: 'tileset3d',
    asset: {version: '1.1'},
    spatialMetadata: nestedSpatialReference,
    root: {
      transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0.0001, 0.0002, 0.0003, 1],
      boundingVolume: {box: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]},
      geometricError: 0,
      content: {uri: 'content.glb'}
    }
  };

  source.onTileLoaded(tileset, {contents: [], content: null} as any, {
    loaded: true,
    nestedTilesets: [nestedTileset]
  });

  expect(initializedNestedTileset.spatialMetadata.targetCrs).toBe('EPSG:4978');
  expect(initializedNestedTileset.root._spatialReference.targetCrs).toBe('EPSG:4978');
  expect(initializedNestedTileset.root.boundingVolume.box[0]).toBeGreaterThan(6_000_000);
  expect(initializedNestedTileset.root._spatialTransform.slice(12, 15)).toEqual([
    0.0001, 0.0002, 0.0003
  ]);
});
test.each([
  'EPSG:4978',
  'epsg:4978',
  'urn:ogc:def:crs:EPSG::4978',
  'https://www.opengis.net/def/crs/EPSG/0/4978'
])('Tiles3DSource keeps nested %s tilesets in their own frame', sourceCrs => {
  const source = new Tiles3DSource({
    url: 'https://example.com/root',
    loader: Tiles3DLoader,
    asset: {version: '1.1'},
    root: {refine: 'REPLACE'}
  } as any);
  const discoveredSpatialReference = {
    sourceCrs: 'EPSG:4978',
    coordinateFrame: 'geocentric',
    axisOrder: 'xyz',
    heightReference: 'ellipsoidal',
    provenance: 'format-default'
  } as const;
  const parentSpatialReference = createTilesetSpatialReference(discoveredSpatialReference);
  const nestedSpatialReference = createTilesetSpatialReference({
    ...discoveredSpatialReference,
    sourceCrs
  });
  expect(parentSpatialReference.status).toBe('native');
  let initializedNestedTileset: any;
  const tileset = {
    spatialReference: parentSpatialReference,
    options: {spatial: {}},
    _initializeTileHeaders(nestedTileset: any) {
      initializedNestedTileset = nestedTileset;
    }
  } as any;
  const region = [0.0854, 0.914, 0.0855, 0.9141, -10, 50];
  const nestedTileset = {
    shape: 'tileset3d',
    asset: {version: '1.1'},
    spatialMetadata: nestedSpatialReference,
    root: {
      boundingVolume: {region},
      geometricError: 0,
      content: {uri: 'content.glb'}
    }
  };

  source.onTileLoaded(tileset, {contents: [], content: null} as any, {
    loaded: true,
    nestedTilesets: [nestedTileset]
  });

  expect(initializedNestedTileset.spatialMetadata.status).toBe('native');
  expect(initializedNestedTileset.root.boundingVolume).toEqual({region});
  expect(initializedNestedTileset.root._spatialTransform).toBeUndefined();
});
test('Tiles3DSource inherits the parent CRS for nested tilesets without metadata', () => {
  const source = new Tiles3DSource({
    url: 'https://example.com/root',
    loader: Tiles3DLoader,
    asset: {version: '1.1'},
    root: {refine: 'REPLACE'}
  } as any);
  const parentSpatialReference = createTilesetSpatialReference({
    sourceCrs: 'EPSG:4978',
    coordinateFrame: 'geocentric',
    axisOrder: 'xyz',
    heightReference: 'ellipsoidal',
    provenance: 'metadata'
  });
  let initializedNestedTileset: any;
  const tileset = {
    spatialReference: parentSpatialReference,
    options: {spatial: {}},
    _initializeTileHeaders(nestedTileset: any) {
      initializedNestedTileset = nestedTileset;
    }
  } as any;
  source.onTileLoaded(tileset, {contents: [], content: null} as any, {
    loaded: true,
    nestedTilesets: [{shape: 'tileset3d', asset: {version: '1.1'}, root: {}}]
  });
  expect(initializedNestedTileset.spatialMetadata).toBe(parentSpatialReference);
  expect(initializedNestedTileset.root._spatialReference).toBe(parentSpatialReference);
});
test('Tiles3DSource rejects unresolved nested CRS metadata and epoch mismatches', () => {
  const source = new Tiles3DSource({
    url: 'https://example.com/root',
    loader: Tiles3DLoader,
    asset: {version: '1.1'},
    root: {refine: 'REPLACE'}
  } as any);
  const parentSpatialReference = createTilesetSpatialReference({
    sourceCrs: 'EPSG:4978',
    coordinateFrame: 'geocentric',
    axisOrder: 'xyz',
    heightReference: 'ellipsoidal',
    coordinateEpoch: 2020,
    provenance: 'metadata'
  });
  const tileset = {
    spatialReference: parentSpatialReference,
    options: {spatial: {}},
    _initializeTileHeaders() {}
  } as any;
  const unresolvedReference = createTilesetSpatialReference({
    sourceCrsState: 'unknown',
    coordinateFrame: 'unknown',
    axisOrder: 'unknown',
    heightReference: 'unknown',
    provenance: 'metadata'
  });
  expect(() =>
    source.onTileLoaded(tileset, {contents: [], content: null} as any, {
      loaded: true,
      nestedTilesets: [
        {
          shape: 'tileset3d',
          asset: {version: '1.1'},
          spatialMetadata: unresolvedReference,
          root: {}
        }
      ]
    })
  ).toThrow(/unresolved/i);
  const mismatchedReference = createTilesetSpatialReference({
    sourceCrs: 'EPSG:4326',
    coordinateFrame: 'geographic',
    axisOrder: 'xyz',
    heightReference: 'ellipsoidal',
    coordinateEpoch: 2021,
    provenance: 'metadata'
  });
  expect(() =>
    source.onTileLoaded(tileset, {contents: [], content: null} as any, {
      loaded: true,
      nestedTilesets: [
        {
          shape: 'tileset3d',
          asset: {version: '1.1'},
          spatialMetadata: mismatchedReference,
          root: {}
        }
      ]
    })
  ).toThrow(/epoch/i);
});
test('Tiles3DSource namespaces independent embedded packages before local file indices', async () => {
  const packageUrls: string[] = [];
  const packageCoreApi = {
    ...coreApi,
    async parse(_data: ArrayBuffer, _loader: Loader, _options: unknown, context: {url: string}) {
      packageUrls.push(context.url);
      return {shape: 'mesh'};
    }
  } as typeof coreApi;
  const source = new Tiles3DSource({
    url: 'https://example.com/root.gltf',
    loader: Tiles3DLoader,
    coreApi: packageCoreApi
  });
  const createPackageFiles = () => [
    {
      name: 'content.gltf',
      mimeType: 'model/gltf+json',
      data: new ArrayBuffer(0),
      byteOffset: 0,
      byteLength: 0
    }
  ];

  await (source as any).loadContentResource(
    'first/content.gltf',
    {fileIndex: 0, files: createPackageFiles()},
    {worker: false}
  );
  await (source as any).loadContentResource(
    'second/content.gltf',
    {fileIndex: 0, files: createPackageFiles()},
    {worker: false}
  );

  expect(packageUrls).toEqual([
    'gltf-package://0/0/content.gltf',
    'gltf-package://1/0/content.gltf'
  ]);
});
test('Tiles3DSource invalidates cached URLs when inherited query state changes', async () => {
  const source = new Tiles3DSource({
    type: 'tileset',
    url: 'https://example.com/tileset.json',
    loader: Tiles3DLoader,
    asset: {version: '1.1'},
    root: {refine: 'REPLACE'},
    lodMetricType: 'geometricError',
    lodMetricValue: 1,
    queryString: 'token=one'
  } as any);
  await source.initialize();
  const tilePath = 'https://example.com/tile.b3dm';
  expect(source.getTileUrl(tilePath)).toBe(`${tilePath}?token=one`);
  (source as any).setQueryParameter('token', 'two');
  expect(source.getTileUrl(tilePath), 'does not return a stale cached URL').toBe(
    `${tilePath}?token=two`
  );
});
test('I3SSource uses injected resolvers for root metadata and child headers', async () => {
  let rootLoadCount = 0;
  const requestedUrls: string[] = [];
  const resolver: TilesetSourceResolver = {
    async loadRoot(_url, _loader, options) {
      expect(options.i3s).toMatchObject({isTileset: true});
      rootLoadCount++;
      return {
        root: {id: 'root-node', refine: 'ADD'},
        lodMetricType: 'maxScreenThresholdSQ',
        lodMetricValue: 4
      };
    },
    async loadResource(url) {
      requestedUrls.push(url);
      return {id: '7', refine: 'ADD'};
    }
  };
  const source = new I3SSource(
    {
      url: 'https://example.com/archive/test.slpk',
      loader: I3SLoader,
      basePath: 'https://example.com/archive/test.slpk',
      resolver
    },
    {}
  );
  await source.initialize();
  const childHeader = await source.loadChildTileHeader?.({} as any, '7', {} as any);
  expect(rootLoadCount, 'root metadata goes through the injected resolver').toBe(1);
  expect(requestedUrls).toEqual(['https://example.com/archive/test.slpk/nodes/7']);
  expect(childHeader?.id).toBe('7');
});
test.each([
  'blob',
  'https://example.invalid/scene.3tz?signature=1',
  'https://example.invalid/download?signature=1#fragment'
])('IndexedArchiveTilesetSource loads root metadata and nested resources from %s', async input => {
  const sourceUrl = input === 'blob' ? 'memory://tileset.3tz' : input;
  const resourceUrl = sourceUrl.split(/[?#]/, 1)[0] + '/tileset.json';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const files: Record<string, string> = {
    'tileset.json': 'root',
    'models/tile.b3dm': 'tile'
  };
  const fileRequests: {
    path: string;
    mode?: string;
  }[] = [];
  let parseArchiveCount = 0;
  const scheduler = new RangeRequestScheduler();
  const coreApiMock = {
    async fetchFile() {
      throw new Error('Blob archive inputs should not use coreApi.fetchFile');
    },
    async parse(data: ArrayBuffer, _loader: any, _options: any, context: any) {
      const text = decoder.decode(data);
      if (context.url === resourceUrl) {
        const response = await context.fetch('models/tile.b3dm?token=1');
        return {text, nestedText: await response.text()};
      }
      return {text};
    }
  } as any;
  const archiveSource = new IndexedArchiveTilesetSource({
    data: input === 'blob' ? new Blob([encoder.encode('archive')]) : input,
    rangeRequestScheduler: scheduler,
    fallbackFilename: 'tileset.3tz',
    archiveExtension: '3tz',
    rootPath: 'tileset.json',
    parseArchive: async file => {
      if (input !== 'blob') {
        expect(file).toBeInstanceOf(ScheduledReadableFile);
        expect((file as ScheduledReadableFile).scheduler).toBe(scheduler);
      }
      parseArchiveCount++;
      return files;
    },
    getFile: async (archive, pathInArchive, mode) => {
      fileRequests.push({path: pathInArchive, mode});
      return encoder.encode(archive[pathInArchive]).buffer;
    },
    getCoreApi: () => coreApiMock,
    missingCoreApiMessage: 'missing core api'
  });
  const root = await archiveSource.loadRoot(sourceUrl, {} as any, {});
  expect(archiveSource.sourceUrl).toBe(sourceUrl);
  expect(root).toEqual({text: 'root', nestedText: 'tile'});
  expect(parseArchiveCount, 'archive is opened and parsed once').toBe(1);
  expect(fileRequests).toEqual([
    {path: 'tileset.json', mode: undefined},
    {path: 'models/tile.b3dm', mode: undefined}
  ]);
});
test('IndexedArchiveTilesetSource reads nested resources from the archive when core.fetch is set', async () => {
  const files: Record<string, string> = {'tileset.json': 'root', 'models/tile.b3dm': 'tile'};
  const callerFetch = vi.fn(async () => new Response('network'));
  const log = new MemoryLog();
  const loader: LoaderWithParser = {
    id: 'archive-root',
    name: 'Archive root',
    module: 'test',
    version: 'latest',
    extensions: [],
    mimeTypes: [],
    options: {},
    parse: async (_data, options, context) => {
      expect(options?.core?.log, 'other core options reach the loader').toBe(log);
      return await (await context!.fetch('models/tile.b3dm')).text();
    }
  };
  const archiveSource = new IndexedArchiveTilesetSource({
    data: new Blob(['archive']),
    fallbackFilename: 'tileset.3tz',
    archiveExtension: '3tz',
    rootPath: 'tileset.json',
    parseArchive: async () => files,
    getFile: async (archive, pathInArchive) =>
      new TextEncoder().encode(archive[pathInArchive]).buffer,
    getCoreApi: () => coreApi,
    missingCoreApiMessage: 'missing core api'
  });
  const loadOptions = {core: {fetch: callerFetch, log}};
  expect(await archiveSource.loadRoot('', loader, loadOptions)).toBe('tile');
  expect(callerFetch).not.toHaveBeenCalled();

  const controller = new AbortController();
  const signalOptions = {core: {fetch: {signal: controller.signal}, log}};
  expect(await archiveSource.loadRoot('', loader, signalOptions)).toBe('tile');
  controller.abort('cancelled');
  await expect(archiveSource.loadRoot('', loader, signalOptions)).rejects.toBe('cancelled');
  expect(log.messages, 'the source passes no removed options').toEqual([]);
});
test('IndexedArchiveTilesetSource resolves archive marker paths and local inputs', async () => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const archiveInput = encoder.encode('archive').buffer;
  const fileRequests: {
    path: string;
    mode?: string;
  }[] = [];
  let fetchFileCount = 0;
  const coreApiMock = {
    async fetchFile(url: string | Blob) {
      fetchFileCount++;
      expect(url).toBe('local/archive.slpk');
      return new Response(archiveInput);
    },
    async parse(data: ArrayBuffer, _loader: any, _options: any, context: any) {
      return {
        url: context.url,
        text: decoder.decode(data)
      };
    }
  } as any;
  const archiveSource = new IndexedArchiveTilesetSource({
    data: 'local/archive.slpk',
    fallbackFilename: 'tileset.slpk',
    archiveExtension: 'slpk',
    rootPath: '',
    rootMode: 'http',
    parseArchive: async () => ({'': 'layer', 'nodes/7': 'node'}),
    getFile: async (archive, pathInArchive, mode) => {
      fileRequests.push({path: pathInArchive, mode});
      return encoder.encode(archive[pathInArchive]).buffer;
    },
    getCoreApi: () => coreApiMock,
    missingCoreApiMessage: 'missing core api'
  });
  const root = await archiveSource.loadRoot('local/archive.slpk', {} as any, {});
  const resource = await archiveSource.loadResource(
    'local/archive.slpk/nodes/7?token=1',
    {} as any,
    {}
  );
  expect(root).toEqual({url: 'local/archive.slpk', text: 'layer'});
  expect(resource).toEqual({url: 'local/archive.slpk/nodes/7?token=1', text: 'node'});
  expect(fetchFileCount, 'local archive input is loaded once through coreApi.fetchFile').toBe(1);
  expect(fileRequests).toEqual([
    {path: '', mode: 'http'},
    {path: 'nodes/7', mode: undefined}
  ]);
});
test('IndexedArchiveTilesetSource throws a configured error without core API', async () => {
  const archiveSource = new IndexedArchiveTilesetSource({
    data: 'local/archive.3tz',
    fallbackFilename: 'tileset.3tz',
    archiveExtension: '3tz',
    rootPath: 'tileset.json',
    parseArchive: async () => ({}),
    getFile: async () => new ArrayBuffer(0),
    getCoreApi: () => undefined,
    missingCoreApiMessage: 'archive source needs core api'
  });
  try {
    await archiveSource.loadRoot('local/archive.3tz', {} as any, {});
    (() => {
      throw new Error('loadRoot should fail without core API');
    })();
  } catch (error) {
    expect((error as Error).message).toBe('archive source needs core api');
  }
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {RasterBoundingBox, RasterViewport} from '@loaders.gl/core/loader-utils';
import {readRasterTile} from '@loaders.gl/core/loader-utils';
import {GeoZarrRasterSource} from '@loaders.gl/scientific/zarr/bundled';
import {expect, test} from 'vitest';

const DATA_TYPES = [
  'uint8',
  'uint16',
  'uint32',
  'int8',
  'int16',
  'int32',
  'float32',
  'float64'
] as const;

test('GeoZarrRasterSource returns typed empty rasters outside each supported dtype extent', async () => {
  const expectedConstructors = [
    Uint8Array,
    Uint16Array,
    Uint32Array,
    Int8Array,
    Int16Array,
    Int32Array,
    Float32Array,
    Float64Array
  ];

  for (let dataTypeIndex = 0; dataTypeIndex < DATA_TYPES.length; dataTypeIndex++) {
    const baseUrl = `https://example.com/${DATA_TYPES[dataTypeIndex]}.zarr`;
    const fetcher = createDirectGeoZarrFetcher(
      baseUrl,
      DATA_TYPES[dataTypeIndex],
      ['y', 'x'],
      [2, 2]
    );
    const source = new GeoZarrRasterSource(baseUrl, {
      zarr: {requireConsolidatedMetadata: false},
      geozarr: {array: 'values'},
      core: {fetch: fetcher}
    });
    const raster = await source.getRaster({
      viewport: createViewport(
        [
          [10, 10],
          [11, 11]
        ],
        'EPSG:4326'
      )
    });

    expect(raster.data).toBeInstanceOf(expectedConstructors[dataTypeIndex]);
    expect(raster.data).toHaveLength(0);
    expect(raster.width).toBe(0);
    expect(raster.height).toBe(0);
  }
});

test.each([
  {caseName: 'physical x/y axes', dimensions: ['x', 'y'], shape: [2, 3], overrides: undefined},
  {
    caseName: 'a transpose codec',
    dimensions: ['y', 'x'],
    shape: [3, 2],
    overrides: {
      codecs: [
        {name: 'transpose', configuration: {order: [1, 0]}},
        {name: 'bytes', configuration: {endian: 'little'}}
      ]
    }
  }
] as const)('GeoZarrRasterSource returns row-major samples with $caseName', async ({
  dimensions,
  shape,
  overrides
}) => {
  const baseUrl = 'https://example.com/transposed.zarr';
  const fetcher = createDirectGeoZarrFetcher(
    baseUrl,
    'uint8',
    dimensions,
    shape,
    new Uint8Array([1, 2, 3, 4, 5, 6]),
    overrides
  );
  const source = new GeoZarrRasterSource(baseUrl, {
    zarr: {requireConsolidatedMetadata: false},
    geozarr: {array: 'values'},
    core: {fetch: fetcher}
  });
  const raster = await source.getRaster({
    viewport: createViewport(
      [
        [0, 0],
        [2, 3]
      ],
      'EPSG:4326'
    )
  });

  expect(raster.width).toBe(2);
  expect(raster.height).toBe(3);
  expect(Array.from(raster.data as Uint8Array)).toEqual([1, 4, 2, 5, 3, 6]);

  const {tileGrid} = await source.getMetadata();
  const [matrix] = tileGrid!.tileMatrixSet!.matrices;
  expect(matrix.id).toBe('values');
  await expect(readRasterTile(source, {tileMatrix: matrix.id, x: 0, y: 0})).resolves.toMatchObject({
    data: new Uint8Array([1, 4, 2, 5, 3, 6]),
    overview: 0,
    boundingBox: [
      [0, 0],
      [2, 3]
    ],
    transform: [1, 0, 0, 0, 1, 0]
  });
});

test('GeoZarrRasterSource validates structural metadata and retries failed initialization', async () => {
  const cases: Array<{name: string; overrides: Record<string, unknown>; message: RegExp}> = [
    {
      name: 'duplicate dimensions',
      overrides: {dimension_names: ['x', 'x']},
      message: /unique Zarr dimension_names/
    },
    {
      name: 'missing spatial dimensions',
      overrides: {dimension_names: ['row', 'column'], attributes: {'spatial:dimensions': null}},
      message: /could not resolve two spatial dimensions/
    },
    {
      name: 'missing affine transform',
      overrides: {attributes: {'spatial:transform': null}},
      message: /requires spatial:transform metadata/
    },
    {
      name: 'non-affine transform type',
      overrides: {
        attributes: {'spatial:transform_type': 'rpc', 'spatial:transform': [1, 0, 0, 0, 1, 0]}
      },
      message: /does not support spatial:transform_type "rpc"/
    },
    {
      name: 'unsupported dtype',
      overrides: {data_type: 'bool'},
      message: /dtype bool is not currently supported/
    }
  ];

  for (const testCase of cases) {
    const baseUrl = `https://example.com/${testCase.name.replaceAll(' ', '-')}.zarr`;
    const source = new GeoZarrRasterSource(baseUrl, {
      zarr: {requireConsolidatedMetadata: false},
      geozarr: {array: 'values'},
      core: {
        fetch: createDirectGeoZarrFetcher(
          baseUrl,
          'uint8',
          ['y', 'x'],
          [2, 2],
          undefined,
          testCase.overrides
        )
      }
    });
    await expect(source.getMetadata(), testCase.name).rejects.toThrow(testCase.message);
    await expect(source.getMetadata(), `${testCase.name} retries`).rejects.toThrow(
      testCase.message
    );
  }
});

test('GeoZarrRasterSource applies node registration and rejects rotated reads', async () => {
  const baseUrl = 'https://example.com/rotated-node.zarr';
  const fetcher = createDirectGeoZarrFetcher(
    baseUrl,
    'uint8',
    ['y', 'x'],
    [2, 2],
    new Uint8Array([1, 2, 3, 4]),
    {attributes: {'spatial:registration': 'node', 'spatial:transform': [1, 0.25, 0, 0.5, -1, 2]}}
  );
  const source = new GeoZarrRasterSource(baseUrl, {
    zarr: {requireConsolidatedMetadata: false},
    geozarr: {array: 'values'},
    core: {fetch: fetcher}
  });
  const metadata = await source.getMetadata();
  expect(metadata.registration).toBe('node');
  expect(metadata.transform).toEqual([1, 0.25, -0.625, 0.5, -1, 2.25]);
  expect(metadata.tileGrid?.tileMatrixSet).toBeUndefined();
  const tile = {tileMatrix: 'values', x: 0, y: 0};
  await expect(readRasterTile(source, tile)).rejects.toThrow(/complete native tile matrix set/);
  await expect(source.getRasterTile(tile)).rejects.toThrow(/complete native tile matrix set/);
  await expect(
    source.getRaster({viewport: createViewport(metadata.boundingBox!, 'EPSG:4326')})
  ).rejects.toThrow(/rotated affine window reads/);
});

test('GeoZarrRasterSource reads spatial:transform_type and antimeridian bounding boxes', async () => {
  const cases: Array<{
    name: string;
    attributes: Record<string, unknown>;
    boundingBox: RasterBoundingBox;
  }> = [
    {
      name: 'explicit affine type',
      attributes: {'spatial:transform_type': 'affine'},
      boundingBox: [
        [0, 0],
        [4, 2]
      ]
    },
    {
      // spatial:bbox is approximate: the transform gives the bounds, for a larger box...
      name: 'larger declared box',
      attributes: {'spatial:bbox': [0, 0, 4, 4]},
      boundingBox: [
        [0, 0],
        [4, 2]
      ]
    },
    {
      // ...and for a smaller box, which must not cut off valid cells.
      name: 'smaller declared box',
      attributes: {'spatial:bbox': [0, 0, 1, 1]},
      boundingBox: [
        [0, 0],
        [4, 2]
      ]
    },
    {
      // The spatial convention writes an antimeridian box with xmin > xmax.
      name: 'antimeridian box',
      attributes: {
        'spatial:transform': [0.5, 0, 179, 0, -0.5, -16],
        'spatial:bbox': [179, -17, -179, -16]
      },
      boundingBox: [
        [179, -17],
        [181, -16]
      ]
    }
  ];

  for (const testCase of cases) {
    const baseUrl = `https://example.com/${testCase.name.replaceAll(' ', '-')}.zarr`;
    const source = new GeoZarrRasterSource(baseUrl, {
      zarr: {requireConsolidatedMetadata: false},
      geozarr: {array: 'values'},
      core: {
        fetch: createDirectGeoZarrFetcher(baseUrl, 'uint8', ['y', 'x'], [2, 4], undefined, {
          attributes: testCase.attributes
        })
      }
    });
    const metadata = await source.getMetadata();
    expect(metadata.boundingBox, testCase.name).toEqual(testCase.boundingBox);
  }
});

test('GeoZarrRasterSource reads spatial:transform_type with the transform that it describes', async () => {
  // The parent group declares a non-affine type. The child array has its own transform with no
  // type, so the spatial convention default (affine) applies to the child transform.
  const baseUrl = 'https://example.com/inherited-transform-type.zarr';
  const source = new GeoZarrRasterSource(baseUrl, {
    zarr: {requireConsolidatedMetadata: false},
    geozarr: {array: 'values'},
    core: {
      fetch: createDirectGeoZarrFetcher(
        baseUrl,
        'uint8',
        ['y', 'x'],
        [2, 4],
        undefined,
        {},
        {
          'spatial:transform_type': 'rpc'
        }
      )
    }
  });
  const metadata = await source.getMetadata();
  expect(metadata.boundingBox).toEqual([
    [0, 0],
    [4, 2]
  ]);
});

test('GeoZarrRasterSource reads cells outside a smaller declared spatial:bbox', async () => {
  // The grid is four columns wide and two rows high. The declared box covers only one cell.
  const baseUrl = 'https://example.com/smaller-declared-box-read.zarr';
  const source = new GeoZarrRasterSource(baseUrl, {
    zarr: {requireConsolidatedMetadata: false},
    geozarr: {array: 'values'},
    core: {
      fetch: createDirectGeoZarrFetcher(
        baseUrl,
        'uint8',
        ['y', 'x'],
        [2, 4],
        new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
        {attributes: {'spatial:bbox': [0, 0, 1, 1]}}
      )
    }
  });
  const metadata = await source.getMetadata();
  expect(metadata.metadata.sourceBoundingBox).toEqual([0, 0, 1, 1]);
  const raster = await source.getRaster({
    viewport: createViewport(
      [
        [3, 1],
        [4, 2]
      ],
      'EPSG:4326'
    )
  });
  expect(Array.from(raster.data as Uint8Array)).toEqual([8]);
});

/** Creates the minimal viewport shape accepted by raster sources. */
function createViewport(
  bounds: RasterBoundingBox,
  coordinateReferenceSystem?: string
): RasterViewport {
  const [[minimumX, minimumY], [maximumX, maximumY]] = bounds;
  return {
    id: 'geo-zarr-test',
    width: 256,
    height: 256,
    zoom: 0,
    center: [(minimumX + maximumX) / 2, (minimumY + maximumY) / 2],
    crs: coordinateReferenceSystem,
    bounds,
    project: coordinates => coordinates,
    unprojectPosition: position => [position[0], position[1], position[2] || 0]
  };
}

/** Creates an in-memory GeoZarr v3 array with direct affine metadata. */
function createDirectGeoZarrFetcher(
  baseUrl: string,
  dataType: (typeof DATA_TYPES)[number],
  dimensionNames: readonly [string, string],
  shape: readonly [number, number],
  data?: Uint8Array,
  arrayMetadataOverrides: Record<string, any> = {},
  groupAttributes: Record<string, unknown> = {}
): typeof fetch {
  const baseArrayMetadata = {
    zarr_format: 3,
    node_type: 'array',
    shape,
    data_type: dataType,
    chunk_grid: {name: 'regular', configuration: {chunk_shape: shape}},
    chunk_key_encoding: {name: 'default', configuration: {separator: '/'}},
    codecs: [{name: 'bytes', configuration: {endian: 'little'}}],
    fill_value: 0,
    dimension_names: dimensionNames,
    attributes: {
      'spatial:dimensions': ['y', 'x'],
      'spatial:transform': [1, 0, 0, 0, 1, 0],
      'spatial:bbox': [0, 0, 2, 3],
      'proj:code': 'EPSG:4326'
    }
  };
  const arrayMetadata = {
    ...baseArrayMetadata,
    ...arrayMetadataOverrides,
    attributes: {
      ...baseArrayMetadata.attributes,
      ...arrayMetadataOverrides.attributes
    }
  };
  const responses = new Map<string, BodyInit>([
    [
      `${baseUrl}/zarr.json`,
      new TextEncoder().encode(
        JSON.stringify({zarr_format: 3, node_type: 'group', attributes: groupAttributes})
      )
    ],
    [`${baseUrl}/values/zarr.json`, new TextEncoder().encode(JSON.stringify(arrayMetadata))],
    [`${baseUrl}/values/c/0/0`, data || new Uint8Array(0)]
  ]);

  return (async input => {
    const url = input instanceof Request ? input.url : String(input);
    const body = responses.get(url);
    return body === undefined ? new Response(null, {status: 404}) : new Response(body);
  }) as typeof fetch;
}

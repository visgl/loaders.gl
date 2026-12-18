// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {describe, expect, test} from 'vitest';
import {HeightField, measureTerrainMeshError} from '@math.gl/geospatial/terrain';
import {decodeTerrainHeightmap, TERRARIUM_ELEVATION_DECODER} from '../../src/terrain/heightmap';
import {makeTerrainMeshFromImage} from '../../src/terrain/lib/parse-terrain';

describe('terrain heightmap decoding', () => {
  test('decodes Terrarium channel boundaries in input row order', () => {
    const data = new Uint8Array([
      0, 0, 0, 255, 127, 255, 128, 255, 128, 0, 0, 255, 128, 0, 1, 255, 128, 255, 255, 255, 129, 0,
      0, 255, 255, 255, 255, 255, 128, 1, 0, 0
    ]);
    const original = data.slice();
    const result = decodeTerrainHeightmap({data, width: 4, height: 2}, TERRARIUM_ELEVATION_DECODER);
    expect(result.width).toBe(4);
    expect(result.height).toBe(2);
    expect(result.heights).toBeInstanceOf(Float32Array);
    expect(Array.from(result.heights)).toEqual([
      -32768,
      -0.5,
      0,
      1 / 256,
      255 + 255 / 256,
      256,
      32767 + 255 / 256,
      1
    ]);
    expect(data).toEqual(original);
    expect(Object.isFrozen(TERRARIUM_ELEVATION_DECODER)).toBe(true);
  });

  test('accepts clamped RGBA views without reading outside their byte offset', () => {
    const storage = new Uint8ClampedArray([255, 255, 255, 255, 128, 10, 64, 0, 255, 255, 255, 255]);
    const result = decodeTerrainHeightmap(
      {data: storage.subarray(4, 8), width: 1, height: 1},
      TERRARIUM_ELEVATION_DECODER
    );
    expect(Array.from(result.heights)).toEqual([10.25]);
    result.heights[0] = 100;
    expect(storage[5]).toBe(10);
  });

  test('uses explicit coefficients and leaves separate outputs independent', () => {
    const image = {data: new Uint8Array([10, 20, 30, 255]), width: 1, height: 1};
    const decoder = {rScaler: 0.5, gScaler: -1, bScaler: 2, offset: -10};
    const first = decodeTerrainHeightmap(image, decoder);
    const second = decodeTerrainHeightmap(image, decoder);
    expect(Array.from(first.heights)).toEqual([35]);
    first.heights[0] = 0;
    expect(second.heights[0]).toBe(35);
  });

  test.each([
    [0, 1],
    [-1, 1],
    [1.5, 1],
    [NaN, 1],
    [Infinity, 1],
    [1, 0],
    [1, -1],
    [1, 1.5],
    [1, NaN],
    [1, Infinity],
    [Number.MAX_SAFE_INTEGER + 1, 1],
    [1, Number.MAX_SAFE_INTEGER + 1]
  ])('rejects invalid dimensions %s × %s', (width, height) => {
    expect(() =>
      decodeTerrainHeightmap({data: new Uint8Array(4), width, height}, TERRARIUM_ELEVATION_DECODER)
    ).toThrow(/dimensions/);
  });

  test.each([0, 3, 5, 8])('rejects an RGBA byte count of %s for one pixel', byteCount => {
    expect(() =>
      decodeTerrainHeightmap(
        {data: new Uint8Array(byteCount), width: 1, height: 1},
        TERRARIUM_ELEVATION_DECODER
      )
    ).toThrow(/four RGBA bytes/);
  });

  test('rejects an unsafe pixel count before allocating the output', () => {
    expect(() =>
      decodeTerrainHeightmap(
        {data: new Uint8Array(4), width: Number.MAX_SAFE_INTEGER, height: 2},
        TERRARIUM_ELEVATION_DECODER
      )
    ).toThrow(/four RGBA bytes/);
  });

  test.each([
    'rScaler',
    'gScaler',
    'bScaler',
    'offset'
  ] as const)('rejects a nonfinite %s coefficient', coefficient => {
    expect(() =>
      decodeTerrainHeightmap(
        {data: new Uint8Array(4), width: 1, height: 1},
        {...TERRARIUM_ELEVATION_DECODER, [coefficient]: Infinity}
      )
    ).toThrow(/finite numbers/);
  });

  test.each([
    'martini',
    'delatin'
  ] as const)('%s maps supplied rows without changing heights or UVs', tesselator => {
    const data = new Uint8Array(4 * 4 * 4);
    data[4 * (2 * 4 + 2)] = 100;
    const image = {width: 4, height: 4, data};
    const options = {
      tesselator,
      meshMaxError: 0,
      bounds: [170, 0, 190, 10],
      elevationDecoder: {rScaler: 1, gScaler: 0, bScaler: 0, offset: 0}
    };
    const linear = makeTerrainMeshFromImage(image, options);
    const projected = makeTerrainMeshFromImage(image, {
      ...options,
      rowCoordinates: [10, 9, 7, 4, 0]
    });
    expect(projected.indices).toEqual(linear.indices);
    expect(projected.attributes.TEXCOORD_0).toEqual(linear.attributes.TEXCOORD_0);
    const positions = projected.attributes.POSITION.value;
    const peak = positions.indexOf(100);
    expect(peak).toBeGreaterThan(1);
    expect(positions[peak - 2]).toBe(180);
    expect(positions[peak - 1]).toBe(7);
    expect(linear.attributes.POSITION.value[peak - 1]).toBe(5);
    expect(linear.attributes.POSITION.value).toBeInstanceOf(Float32Array);
    expect(projected.header.boundingBox).toEqual([
      [170, 0, 0],
      [190, 10, 100]
    ]);

    // Neighboring coordinates round to the same Float32 on both axes.
    const rowCoordinates = [80.0000004, 80.0000003, 80.0000002, 80.0000001, 80];
    const skirted = makeTerrainMeshFromImage(image, {
      ...options,
      bounds: [179.9999998, 80, 180.0000002, 80.0000004],
      rowCoordinates,
      skirtHeight: 5
    });
    const precise = skirted.attributes.POSITION.value;
    expect(precise).toBeInstanceOf(Float64Array);
    expect(precise.length).toBeGreaterThan(positions.length);
    expect(precise[precise.indexOf(100) - 1]).toBe(rowCoordinates[2]);
    expect(skirted.header.boundingBox).toEqual([
      [179.9999998, 80, 0],
      [180.0000002, 80.0000004, 100]
    ]);
  });

  test('rejects incomplete, mismatched or degenerate terrain grids', () => {
    const image = {width: 2, height: 2, data: new Uint8Array(16)};
    const options = {
      tesselator: 'auto' as const,
      meshMaxError: 0,
      bounds: [0, 0, 2, 2],
      elevationDecoder: {rScaler: 1, gScaler: 0, bScaler: 0, offset: 0}
    };
    for (const rowCoordinates of [
      [2, 0],
      [3, 1, 0],
      [2, 1, -1],
      [2, NaN, 0],
      [2, 2, 0],
      [2, -1, 0]
    ]) {
      expect(() => makeTerrainMeshFromImage(image, {...options, rowCoordinates})).toThrow(
        /rowCoordinates/
      );
    }
    for (const bounds of [
      [170, 0, -170, 2],
      [0, 0, 0, 2],
      [0, 0, Infinity, 2]
    ]) {
      expect(() =>
        makeTerrainMeshFromImage(image, {...options, bounds, rowCoordinates: [2, 1, 0]})
      ).toThrow(/bounds/);
    }
  });

  test.each([
    'martini',
    'delatin'
  ] as const)('%s reconstruction preserves padding, bounds and UVs', tesselator => {
    const mesh = makeTerrainMeshFromImage(
      {
        data: new Uint8Array([128, 0, 0, 255, 128, 1, 0, 255, 128, 2, 0, 255, 128, 3, 0, 255]),
        width: 2,
        height: 2
      },
      {
        meshMaxError: 0,
        bounds: [0, 0, 2, 2],
        elevationDecoder: TERRARIUM_ELEVATION_DECODER,
        tesselator
      }
    );
    const positions = mesh.attributes.POSITION.value;
    for (let index = 0; index < positions.length; index += 3) {
      const column = Math.min(positions[index], 1);
      const row = Math.min(2 - positions[index + 1], 1);
      const padded = positions[index] === 2 || positions[index + 1] === 0;
      expect(positions[index + 2]).toBe(tesselator === 'delatin' && padded ? 0 : row * 2 + column);
      const textureCoordinates = mesh.attributes.TEXCOORD_0.value;
      expect(textureCoordinates[(index / 3) * 2]).toBe(positions[index] / 2);
      expect(textureCoordinates[(index / 3) * 2 + 1]).toBe((2 - positions[index + 1]) / 2);
    }
    const heights =
      tesselator === 'martini'
        ? new Float32Array([0, 1, 1, 2, 3, 3, 2, 3, 3])
        : new Float32Array([0, 1, 0, 2, 3, 0, 0, 0, 0]);
    const field = new HeightField({width: 3, height: 3, heights, origin: [0, 2], rowStep: [0, -1]});
    const error = measureTerrainMeshError(field, {
      positions: Float64Array.from(positions),
      indices: Uint32Array.from(mesh.indices!.value),
      gridCoordinates: Uint32Array.from(mesh.attributes.TEXCOORD_0.value, value => value * 2),
      width: 3,
      height: 3,
      origin: [0, 0, 0],
      heightReference: 'unknown'
    });
    expect(error.uncoveredSampleCount).toBe(0);
    expect(error.maxSampleError).toBe(0);
  });
});

test('terrain callers can explicitly bound validation work', () => {
  expect(() =>
    makeTerrainMeshFromImage(
      {data: new Uint8Array(16), width: 2, height: 2},
      {
        bounds: [0, 0, 2, 2],
        elevationDecoder: TERRARIUM_ELEVATION_DECODER,
        meshMaxError: 0,
        meshMaxSampleTests: 0,
        tesselator: 'martini'
      }
    )
  ).toThrow(/sample-test budget exceeded/);
});

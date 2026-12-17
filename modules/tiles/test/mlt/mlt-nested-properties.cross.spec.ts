// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {encodeTile} from '@maplibre/mlt';
import {MLTLoader} from '@loaders.gl/tiles/mlt/bundled';

/** Encodes a tile whose `details` column is nested, holds non-string values and is null once. */
function encodeNestedPropertyTile(): Uint8Array {
  return encodeTile([
    {
      name: 'areas',
      features: [
        {
          geometry: {type: 'Point', coordinates: [10, 20]},
          properties: {label: 'a', details: {height: 12, open: true}}
        },
        {geometry: {type: 'Point', coordinates: [30, 40]}, properties: {label: 'b', details: null}}
      ]
    }
  ]);
}

test('MLTLoader#parse decodes nested property columns with non-string values', async () => {
  const arrayBuffer = new Uint8Array(encodeNestedPropertyTile()).buffer;

  const result = await MLTLoader.parse(arrayBuffer, {mlt: {shape: 'geojson-table'}});

  expect(result.features.map(feature => feature.properties)).toEqual([
    {label: 'a', details: {height: 12, open: true}, layerName: 'areas'},
    {label: 'b', layerName: 'areas'}
  ]);
});

test('MLTLoader#parse writes nested property columns to Arrow as JSON strings', async () => {
  const arrayBuffer = new Uint8Array(encodeNestedPropertyTile()).buffer;

  const table = await MLTLoader.parse(arrayBuffer, {mlt: {shape: 'arrow'}});

  const details = table.getChild('details');
  expect(JSON.parse(details?.get(0))).toEqual({height: 12, open: true});
  expect(details?.get(1)).toBeNull();
});

test('MLTLoader#parse skips MLT v2 layers and keeps the v1 layers of the same tile', async () => {
  // A layer is its byte length, its version tag and its body. Only version 1 is supported.
  const versionTwoLayer = [3, 2, 8, 8];
  const arrayBuffer = new Uint8Array([...versionTwoLayer, ...encodeNestedPropertyTile()]).buffer;

  const result = await MLTLoader.parse(arrayBuffer, {mlt: {shape: 'geojson-table'}});

  expect(result.features.map(feature => feature.properties?.label)).toEqual(['a', 'b']);
});

test.each([
  'geoarrow.wkb',
  'optimized'
] as const)('MLTLoader keeps sparse properties named after Object members in %s', async encodingPreference => {
  const geometry = {type: 'Point' as const, coordinates: [10, 20] as [number, number]};
  const bytes = encodeTile([
    {
      name: 'roads',
      features: [{geometry, properties: {constructor: 42, toString: 'road', ['__proto__']: 7}}]
    },
    {name: 'places', features: [{geometry, properties: {label: 'Oslo'}}]}
  ]);

  const table = await MLTLoader.parse(new Uint8Array(bytes).buffer, {
    geoarrow: {encodingPreference},
    mlt: {shape: 'arrow'}
  });
  if (!('getChild' in table)) throw new Error('Expected Arrow output');
  expect([...table.getChild('constructor')!]).toEqual([42, null]);
  expect([...table.getChild('toString')!]).toEqual(['road', null]);
  expect([...table.getChild('__proto__')!]).toEqual([7, null]);
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {encode, load, loadInBatches} from '@loaders.gl/core';
import type {DataType, GeoJSONTable, Geometry, ObjectRowTable} from '@loaders.gl/core/schema';
import {GeoParquetLoader} from '@loaders.gl/tables/parquet';
import {ParquetWriter} from '@loaders.gl/tables/parquet/bundled';
import {beforeAll, expect, test} from 'vitest';

const pointType: DataType = {
  type: 'struct',
  children: [
    {name: 'x', type: 'float64', nullable: false},
    {name: 'y', type: 'float64', nullable: false}
  ]
};

const lineType: DataType = {
  type: 'list',
  children: [{name: 'element', type: pointType, nullable: false}]
};

const polygonType: DataType = {
  type: 'list',
  children: [{name: 'element', type: lineType, nullable: false}]
};

const multiPolygonType: DataType = {
  type: 'list',
  children: [{name: 'element', type: polygonType, nullable: false}]
};

const firstPoint = {x: 1, y: 2};
const secondPoint = {x: 5, y: 2};
const thirdPoint = {x: 5, y: 6};
const line = [firstPoint, secondPoint];
const ring = [firstPoint, secondPoint, thirdPoint, firstPoint];
const lineCoordinates = [[1, 2], [5, 2]];
const ringCoordinates = [[1, 2], [5, 2], [5, 6], [1, 2]];

const geometryCases: {
  encoding: string;
  dataType: DataType;
  value: unknown;
  geometry: Geometry;
}[] = [
  {
    encoding: 'point',
    dataType: pointType,
    value: firstPoint,
    geometry: {type: 'Point', coordinates: [1, 2]}
  },
  {
    encoding: 'linestring',
    dataType: lineType,
    value: line,
    geometry: {type: 'LineString', coordinates: lineCoordinates}
  },
  {
    encoding: 'polygon',
    dataType: polygonType,
    value: [ring],
    geometry: {type: 'Polygon', coordinates: [ringCoordinates]}
  },
  {
    encoding: 'multipoint',
    dataType: lineType,
    value: line,
    geometry: {type: 'MultiPoint', coordinates: lineCoordinates}
  },
  {
    encoding: 'multilinestring',
    dataType: polygonType,
    value: [line, [secondPoint, thirdPoint]],
    geometry: {type: 'MultiLineString', coordinates: [lineCoordinates, [[5, 2], [5, 6]]]}
  },
  {
    encoding: 'multipolygon',
    dataType: multiPolygonType,
    value: [[ring]],
    geometry: {type: 'MultiPolygon', coordinates: [[ringCoordinates]]}
  }
];

let buffer: ArrayBuffer;

beforeAll(async () => {
  const input: ObjectRowTable = {
    shape: 'object-row-table',
    schema: {
      fields: [
        {name: 'id', type: 'int32', nullable: false},
        ...geometryCases.map(({encoding, dataType}) => ({
          name: encoding,
          type: dataType,
          nullable: true
        }))
      ],
      metadata: {
        geo: JSON.stringify({
          version: '1.1.0',
          primary_column: 'point',
          columns: Object.fromEntries(geometryCases.map(({encoding, geometry}) => [
            encoding,
            {encoding, geometry_types: [geometry.type]}
          ]))
        })
      }
    },
    data: [
      {id: 1, ...Object.fromEntries(geometryCases.map(({encoding, value}) => [encoding, value]))},
      {id: 2, ...Object.fromEntries(geometryCases.map(({encoding}) => [encoding, null]))}
    ]
  };
  buffer = await encode(input, ParquetWriter, {parquet: {rowGroupSize: 1}});
});

test.each(geometryCases)('GeoParquetLoader reads $encoding as GeoJSON features', async ({encoding, geometry}) => {
  const options = {
    parquet: {
      shape: 'object-row-table' as const,
      geometryColumn: encoding === 'point' ? undefined : encoding,
      columns: ['id', encoding]
    }
  };
  const expected = [
    {type: 'Feature', geometry, properties: {id: 1}},
    {type: 'Feature', geometry: null, properties: {id: 2}}
  ];

  const table = await load(buffer, GeoParquetLoader, options) as GeoJSONTable;
  expect(table.features).toEqual(expected);
  expect(table.schema?.fields.map(field => field.name)).toEqual(['id', encoding]);

  const iterator = await loadInBatches(buffer, GeoParquetLoader, options);
  const features = [];
  for await (const batch of iterator) {
    if ('features' in batch) features.push(...batch.features);
  }
  expect(features).toEqual(expected);
});

test('GeoParquetLoader preserves the selected geometry schema for an empty result', async () => {
  const table = await load(buffer, GeoParquetLoader, {
    parquet: {shape: 'object-row-table', geometryColumn: 'polygon', limit: 0}
  }) as GeoJSONTable;
  expect(table.features).toEqual([]);
  expect(table.schema?.fields.some(field => field.name === 'polygon')).toBe(true);
});

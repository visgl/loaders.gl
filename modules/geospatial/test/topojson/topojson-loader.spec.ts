// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {beforeAll, describe, expect, test} from 'vitest';
import type {Table as ArrowTable} from 'apache-arrow';
import {validateLoader} from 'test/common/conformance';
import {fetchFile, parse} from '@loaders.gl/core';
import {getGeoMetadata} from '@loaders.gl/core/schema';
import type {GeoJSONTable, ObjectRowTable} from '@loaders.gl/core/schema';
import {convertGeoArrowTableToGeoJSON} from '@loaders.gl/core/arrow-geometry/geojson-table';
import {TopoJSONFormat, TopoJSONLoader} from '@loaders.gl/geospatial/topojson';
import {
  TopoJSONLoaderWithParser,
  parseTopoJSONTextToFeatureCollection
} from '@loaders.gl/geospatial/topojson/bundled';

/** URL of the quantized topology fixture. */
const QUANTIZED_TOPOLOGY_URL =
  '@loaders.gl/geospatial/topojson/test/data/topology-quantized.topojson';

/** Options that keep parsing on the main thread. */
const CORE_OPTIONS = {core: {worker: false}};

describe('TopoJSONLoader', () => {
  let arrayBuffer: ArrayBuffer;
  let text: string;
  let arrowTable: ArrowTable;
  let geojsonTable: GeoJSONTable;

  beforeAll(async () => {
    const response = await fetchFile(QUANTIZED_TOPOLOGY_URL);
    arrayBuffer = await response.arrayBuffer();
    text = new TextDecoder().decode(arrayBuffer);
    [arrowTable, geojsonTable] = (await Promise.all([
      parse(arrayBuffer, TopoJSONLoader, CORE_OPTIONS),
      parse(arrayBuffer, TopoJSONLoader, {...CORE_OPTIONS, topojson: {shape: 'geojson-table'}})
    ])) as [ArrowTable, GeoJSONTable];
  });

  test('loader conformance', () => {
    validateLoader(TopoJSONLoader, 'TopoJSONLoader');
    validateLoader(TopoJSONLoaderWithParser, 'TopoJSONLoaderWithParser');
    expect(TopoJSONLoader).not.toHaveProperty('parse');
    expect(TopoJSONLoader.extensions).toEqual(['topojson']);
    expect(TopoJSONLoader.encoding).toBe('json');
    expect(TopoJSONLoader.format).toBe('topojson');
  });

  test('format test detects TopoJSON and rejects GeoJSON', () => {
    const [testTopoJSON] = TopoJSONFormat.tests;
    const encode = (value: string) => new TextEncoder().encode(value).buffer as ArrayBuffer;
    expect(testTopoJSON(arrayBuffer)).toBe(true);
    expect(testTopoJSON(encode('  {"type" : "Topology", "objects": {}, "arcs": []}'))).toBe(true);
    expect(testTopoJSON(encode('{"type":"FeatureCollection","features":[]}'))).toBe(false);
    expect(testTopoJSON(encode('["type":"Topology"]'))).toBe(false);
  });

  test('geojson-table shape returns decoded features', () => {
    expect(geojsonTable.shape).toBe('geojson-table');
    expect(geojsonTable.type).toBe('FeatureCollection');
    expect(geojsonTable.features).toHaveLength(11);
    expect(geojsonTable.features[1]).toEqual({
      type: 'Feature',
      id: 'B',
      properties: {name: 'B', area: 3.5},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [2, 0],
            [4, 0],
            [4, 2],
            [2, 2],
            [2, 0]
          ],
          [
            [3, 0.5],
            [3, 1.5],
            [3.5, 1.5],
            [3.5, 0.5],
            [3, 0.5]
          ]
        ]
      }
    });
    expect(geojsonTable.schema?.fields.map(field => [field.name, field.type])).toEqual([
      ['name', 'utf8'],
      ['area', 'float64'],
      ['kind', 'utf8']
    ]);
  });

  test('default arrow shape stores WKB geometry and properties', () => {
    const geoMetadata = getGeoMetadata(Object.fromEntries(arrowTable.schema.metadata));
    expect(geoMetadata?.primary_column).toBe('geometry');
    expect(geoMetadata?.columns.geometry.encoding).toBe('wkb');
    expect(geoMetadata?.columns.geometry.geometry_types).toEqual([
      'Polygon',
      'MultiPolygon',
      'LineString',
      'MultiLineString',
      'Point',
      'MultiPoint',
      'GeometryCollection'
    ]);
    expect(arrowTable.numRows).toBe(11);
    expect(arrowTable.schema.fields.map(field => field.name)).toEqual([
      'name',
      'area',
      'id',
      'kind',
      'geometry'
    ]);
    // Feature ids have mixed types (1 and 'B'), so the id column holds strings.
    expect(arrowTable.getChild('id')?.toArray()).toEqual([
      '1',
      'B',
      'C',
      'forward',
      'reversed',
      'parts',
      'point',
      'points',
      'empty',
      'nested',
      'A-B'
    ]);
    expect(arrowTable.getChild('kind')?.toArray()).toEqual([...new Array(10).fill(null), 'border']);
    expect(arrowTable.getChild('name')?.toArray()).toEqual([
      'A',
      'B',
      'C',
      'forward',
      'reversed',
      'parts',
      'point',
      'points',
      'no geometry',
      'nested',
      null
    ]);
    expect(Array.from(arrowTable.getChild('area')!.toArray()).slice(0, 3)).toEqual([4, 3.5, 1]);

    const roundTrippedFeatures = convertGeoArrowTableToGeoJSON(arrowTable).features;
    expect(roundTrippedFeatures.map(feature => feature.geometry)).toEqual(
      geojsonTable.features.map(feature => feature.geometry)
    );
  });

  test('object-row-table shape returns one row for each feature', async () => {
    const table = (await parse(arrayBuffer, TopoJSONLoader, {
      ...CORE_OPTIONS,
      topojson: {shape: 'object-row-table', objects: ['points']}
    })) as ObjectRowTable;
    expect(table.shape).toBe('object-row-table');
    expect(table.data.map(row => row.id)).toEqual(['point', 'points', 'empty', 'nested']);
    expect(table.data[0].geometry).toEqual({type: 'Point', coordinates: [1.5, -0.25]});
  });

  test('objects and objectNameProperty options select and label features', async () => {
    const table = (await parse(arrayBuffer, TopoJSONLoader, {
      ...CORE_OPTIONS,
      topojson: {shape: 'arrow', objects: ['border', 'regions'], objectNameProperty: 'layer'}
    })) as ArrowTable;
    expect(table.getChild('layer')?.toArray()).toEqual(['border', 'regions', 'regions', 'regions']);
  });

  test('parseTextSync and parseTopoJSONTextToFeatureCollection read text', () => {
    const table = TopoJSONLoaderWithParser.parseTextSync(text, {
      topojson: {shape: 'geojson-table'}
    }) as GeoJSONTable;
    expect(table.features).toEqual(geojsonTable.features);
    const featureCollection = parseTopoJSONTextToFeatureCollection(text, {objects: ['border']});
    expect(featureCollection.features).toEqual([geojsonTable.features[10]]);
  });

  test('arrow shape leaves omitted mixed-type prototype-named properties null', () => {
    const topology = JSON.stringify({
      type: 'Topology',
      objects: {
        places: {
          type: 'GeometryCollection',
          geometries: [1, 'a', undefined].map((constructor, index) => ({
            type: 'Point',
            properties: constructor === undefined ? {} : {constructor},
            coordinates: [index, index]
          }))
        }
      },
      arcs: []
    });
    const table = TopoJSONLoaderWithParser.parseTextSync(topology) as ArrowTable;
    expect(table.getChild('constructor')?.toArray()).toEqual(['1', 'a', null]);
  });

  test('arrow shape keeps property values that have mixed types', () => {
    const mixedText = JSON.stringify({
      type: 'Topology',
      objects: {
        places: {
          type: 'GeometryCollection',
          geometries: [
            {type: 'Point', properties: {code: 7, tags: ['a']}, coordinates: [0, 0]},
            {type: 'Point', properties: {code: 'X7', tags: null}, coordinates: [1, 1]},
            {type: 'Point', properties: {code: true, tags: {b: 1}}, coordinates: [2, 2]}
          ]
        }
      },
      arcs: []
    });
    const table = TopoJSONLoaderWithParser.parseTextSync(mixedText) as ArrowTable;
    expect(table.getChild('code')?.toArray()).toEqual(['7', 'X7', 'true']);
    expect(table.getChild('tags')?.toArray()).toEqual(['["a"]', null, '{"b":1}']);

    const rowTable = TopoJSONLoaderWithParser.parseTextSync(mixedText, {
      topojson: {shape: 'object-row-table'}
    }) as ObjectRowTable;
    expect(rowTable.schema?.fields.map(field => [field.name, field.type])).toEqual([
      ['code', 'utf8'],
      ['tags', 'utf8']
    ]);
  });

  test.each([
    'geoarrow.wkb',
    'geoarrow.geometry'
  ] as const)('arrow shape keeps feature ids and an id property (%s)', encodingPreference => {
    const collisionText = JSON.stringify({
      type: 'Topology',
      objects: {
        places: {
          type: 'GeometryCollection',
          geometries: [
            {type: 'Point', id: 5, properties: {id: 'x'}, coordinates: [0, 0]},
            {type: 'Point', id: 6, properties: {id: 'y'}, coordinates: [1, 1]},
            {type: 'Point', properties: {}, coordinates: [2, 2]}
          ]
        }
      },
      arcs: []
    });
    const table = TopoJSONLoaderWithParser.parseTextSync(collisionText, {
      geoarrow: {encodingPreference}
    }) as ArrowTable;
    expect(table.schema.fields.map(field => field.name)).toEqual(['id', 'feature_id', 'geometry']);
    expect(table.getChild('id')?.toArray()).toEqual(['x', 'y', null]);
    expect(Array.from(table.getChild('feature_id')!)).toEqual([5, 6, null]);
  });

  test('arrow shape rejects properties named id and feature_id when features have ids', () => {
    const collisionText = JSON.stringify({
      type: 'Topology',
      objects: {
        place: {type: 'Point', id: 1, properties: {id: 'x', feature_id: 'y'}, coordinates: [0, 0]}
      },
      arcs: []
    });
    expect(() => TopoJSONLoaderWithParser.parseTextSync(collisionText)).toThrow(
      /the properties use the names "id" and "feature_id"/
    );
  });

  test.each([
    'geoarrow.wkb',
    'geoarrow.geometry'
  ] as const)('arrow shape keeps a property named geometry (%s)', encodingPreference => {
    const collisionText = JSON.stringify({
      type: 'Topology',
      objects: {
        places: {
          type: 'GeometryCollection',
          geometries: [
            {type: 'Point', properties: {geometry: 'survey sketch'}, coordinates: [0, 0]},
            {type: 'Point', properties: {}, coordinates: [1, 1]}
          ]
        }
      },
      arcs: []
    });
    const table = TopoJSONLoaderWithParser.parseTextSync(collisionText, {
      geoarrow: {encodingPreference}
    }) as ArrowTable;
    const geoMetadata = getGeoMetadata(Object.fromEntries(table.schema.metadata));
    expect(table.schema.fields.map(field => field.name)).toEqual(['geometry', 'feature_geometry']);
    expect(table.getChild('geometry')?.toArray()).toEqual(['survey sketch', null]);
    expect(geoMetadata?.primary_column).toBe('feature_geometry');
    expect(Object.keys(geoMetadata?.columns || {})).toEqual(['feature_geometry']);
    expect(convertGeoArrowTableToGeoJSON(table).features.map(feature => feature.geometry)).toEqual([
      {type: 'Point', coordinates: [0, 0]},
      {type: 'Point', coordinates: [1, 1]}
    ]);
  });

  test.each([
    'geoarrow.wkb',
    'geoarrow.geometry'
  ] as const)('arrow shape keeps a property named __proto__ (%s)', encodingPreference => {
    // JSON.parse creates an own "__proto__" property; an object literal would set the prototype.
    const protoText =
      '{"type":"Topology","arcs":[],"objects":{"places":{"type":"GeometryCollection","geometries":[' +
      '{"type":"Point","properties":{"__proto__":"survey note","description":"a"},"coordinates":[0,0]},' +
      '{"type":"Point","properties":{"description":"b"},"coordinates":[1,1]},' +
      // A feature without properties must not read Object.prototype for "__proto__".
      '{"type":"Point","coordinates":[2,2]}]}}}';
    const table = TopoJSONLoaderWithParser.parseTextSync(protoText, {
      geoarrow: {encodingPreference}
    }) as ArrowTable;
    expect(table.schema.fields.map(field => field.name)).toEqual([
      '__proto__',
      'description',
      'geometry'
    ]);
    expect(table.getChild('__proto__')?.toArray()).toEqual(['survey note', null, null]);
    expect(table.getChild('description')?.toArray()).toEqual(['a', 'b', null]);
    const properties = convertGeoArrowTableToGeoJSON(table).features.map(
      feature => feature.properties
    );
    expect(Object.getOwnPropertyDescriptor(properties[0], '__proto__')?.value).toBe('survey note');
    expect(Object.getPrototypeOf(properties[0])).toBe(Object.prototype);
    expect(properties[1]?.description).toBe('b');
  });

  test('arrow shape keeps an objectNameProperty named geometry', () => {
    const table = TopoJSONLoaderWithParser.parseTextSync(text, {
      topojson: {shape: 'arrow', objects: ['lines'], objectNameProperty: 'geometry'}
    }) as ArrowTable;
    expect(table.schema.fields.map(field => field.name)).toContain('feature_geometry');
    expect(table.getChild('geometry')?.toArray()).toEqual(['lines', 'lines', 'lines']);
  });

  test('arrow shape rejects properties named geometry and feature_geometry', () => {
    const collisionText = JSON.stringify({
      type: 'Topology',
      objects: {
        place: {
          type: 'Point',
          properties: {geometry: 'x', feature_geometry: 'y'},
          coordinates: [0, 0]
        }
      },
      arcs: []
    });
    expect(() => TopoJSONLoaderWithParser.parseTextSync(collisionText)).toThrow(
      /the properties use the names "geometry" and "feature_geometry"/
    );
  });

  test('arrow shape accepts a native GeoArrow encoding preference', () => {
    const table = TopoJSONLoaderWithParser.parseTextSync(text, {
      topojson: {shape: 'arrow', objects: ['lines']},
      geoarrow: {encodingPreference: 'geoarrow.geometry'}
    }) as ArrowTable;
    const geoMetadata = getGeoMetadata(Object.fromEntries(table.schema.metadata));
    expect(table.numRows).toBe(3);
    expect(geoMetadata?.columns.geometry.encoding).not.toBe('wkb');
    expect(table.schema.fields.map(field => field.name)).toEqual(['name', 'id', 'geometry']);
    expect(table.getChild('id')?.toArray()).toEqual(['forward', 'reversed', 'parts']);
    expect(convertGeoArrowTableToGeoJSON(table).features.map(feature => feature.geometry)).toEqual(
      geojsonTable.features.slice(3, 6).map(feature => feature.geometry)
    );
  });

  test('rejects an unsupported shape', () => {
    expect(() =>
      TopoJSONLoaderWithParser.parseTextSync(text, {
        topojson: {shape: 'columnar-table' as 'arrow'}
      })
    ).toThrow('TopoJSONLoader: unsupported shape "columnar-table"');
  });
});

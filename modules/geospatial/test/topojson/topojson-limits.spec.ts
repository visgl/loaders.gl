// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {beforeAll, describe, expect, test} from 'vitest';
import type {Table as ArrowTable} from 'apache-arrow';
import {
  convertTopoJSONToFeatureCollection,
  DEFAULT_TOPOJSON_MAX_COORDINATES,
  DEFAULT_TOPOJSON_MAX_INPUT_BYTES,
  DEFAULT_TOPOJSON_MAX_NESTING_DEPTH,
  DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES,
  parseTopoJSONTextToFeatureCollection,
  TopoJSONLoader,
  type TopoJSONTopology
} from '@loaders.gl/geospatial/topojson/bundled';

/**
 * Generous time limit, in milliseconds, for a hostile input to fail. The limit catches an
 * unbounded run, not small slowdowns: a loaded test machine must not make the test fail.
 */
const FAIL_FAST_MILLISECONDS = 10_000;

/**
 * Runs a function that must throw and checks that it fails in bounded time.
 *
 * @param callback - Function to run.
 * @returns The error message.
 */
function getFastErrorMessage(callback: () => unknown): string {
  const startTime = performance.now();
  let message = '';
  try {
    callback();
  } catch (error) {
    message = (error as Error).message;
  }
  expect(performance.now() - startTime).toBeLessThan(FAIL_FAST_MILLISECONDS);
  return message;
}

/**
 * Makes a topology with one long arc and many features that refer to it.
 *
 * @param arcLength - Number of positions in the arc.
 * @param featureCount - Number of LineString features that use the arc.
 * @returns Topology whose output is `arcLength * featureCount` positions.
 */
function makeSharedArcTopology(arcLength: number, featureCount: number): TopoJSONTopology {
  const arc = Array.from({length: arcLength}, (_value, index) => [index, 0]);
  const geometries = Array.from({length: featureCount}, () => ({
    type: 'LineString' as const,
    arcs: [0]
  }));
  return {
    type: 'Topology',
    arcs: [arc],
    objects: {lines: {type: 'GeometryCollection', geometries}}
  };
}

/**
 * Makes a GeometryCollection object nested to a given depth.
 *
 * @param depth - Number of nested GeometryCollection objects.
 * @returns JSON text of a topology.
 */
function makeNestedCollectionText(depth: number): string {
  const open = '{"type":"GeometryCollection","geometries":['.repeat(depth);
  const close = ']}'.repeat(depth);
  return `{"type":"Topology","arcs":[],"objects":{"nested":${open}${close}}}`;
}

/**
 * Makes an array nested to a given depth, as JSON text.
 *
 * @param depth - Number of nested arrays.
 * @returns JSON text such as `[[[]]]`.
 */
function makeNestedArrayText(depth: number): string {
  return `${'['.repeat(depth)}${']'.repeat(depth)}`;
}

/**
 * Makes a topology in which each feature has one property name that no other feature has.
 *
 * @param featureCount - Number of features, and number of distinct property names.
 * @returns JSON text of a topology.
 */
function makeSparsePropertyText(featureCount: number): string {
  const geometries = Array.from(
    {length: featureCount},
    (_value, index) => `{"type":null,"properties":{"name${index}":${index}}}`
  );
  return `{"type":"Topology","arcs":[],"objects":{"sparse":{"type":"GeometryCollection","geometries":[${geometries.join(',')}]}}}`;
}

describe('TopoJSON limits', () => {
  test('default limits are documented values', () => {
    expect(DEFAULT_TOPOJSON_MAX_INPUT_BYTES).toBe(256 * 1024 * 1024);
    expect(DEFAULT_TOPOJSON_MAX_COORDINATES).toBe(50_000_000);
    expect(DEFAULT_TOPOJSON_MAX_NESTING_DEPTH).toBe(64);
    expect(DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES).toBe(1024);
    expect(TopoJSONLoader.options.topojson).toMatchObject({
      maxInputBytes: DEFAULT_TOPOJSON_MAX_INPUT_BYTES,
      maxCoordinates: DEFAULT_TOPOJSON_MAX_COORDINATES,
      maxNestingDepth: DEFAULT_TOPOJSON_MAX_NESTING_DEPTH,
      maxPropertyNames: DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES
    });
  });

  test('maxInputBytes rejects large binary input before decoding', async () => {
    const arrayBuffer = new TextEncoder().encode('{"type":"Topology"}  ').buffer;
    await expect(TopoJSONLoader.parse(arrayBuffer, {topojson: {maxInputBytes: 8}})).rejects.toThrow(
      'larger than the maxInputBytes limit 8'
    );
  });

  test('maxInputBytes rejects long text input before JSON parsing', () => {
    const message = getFastErrorMessage(() =>
      parseTopoJSONTextToFeatureCollection('{"type":"Topology"}', {maxInputBytes: 8})
    );
    expect(message).toBe('TopoJSON: the input size 19 is larger than the maxInputBytes limit 8');
  });

  test('maxCoordinates stops shared-arc expansion', () => {
    // 1000 positions, used by 1000 features: 2 million coordinate values from about 10 KB.
    const topology = makeSharedArcTopology(1000, 1000);
    const message = getFastErrorMessage(() =>
      convertTopoJSONToFeatureCollection(topology, {maxCoordinates: 10_000})
    );
    expect(message).toBe(
      'TopoJSON: the output has more than the maxCoordinates limit of 10000 coordinate values'
    );
    // The same topology converts when the output fits in the limit.
    const {features} = convertTopoJSONToFeatureCollection(makeSharedArcTopology(10, 5), {
      maxCoordinates: 100
    });
    expect(features).toHaveLength(5);
  });

  test('maxCoordinates counts long positions and point positions', () => {
    const longPosition = new Array(1000).fill(0);
    const lineTopology: TopoJSONTopology = {
      type: 'Topology',
      arcs: [[longPosition, longPosition]],
      objects: {line: {type: 'LineString', arcs: [0, ~0, 0, ~0]}}
    };
    expect(
      getFastErrorMessage(() =>
        convertTopoJSONToFeatureCollection(lineTopology, {maxCoordinates: 4000})
      )
    ).toContain('maxCoordinates limit of 4000');

    const pointTopology: TopoJSONTopology = {
      type: 'Topology',
      arcs: [],
      objects: {
        points: {
          type: 'MultiPoint',
          coordinates: [
            [0, 0],
            [1, 1],
            [2, 2]
          ]
        }
      }
    };
    expect(
      getFastErrorMessage(() =>
        convertTopoJSONToFeatureCollection(pointTopology, {maxCoordinates: 5})
      )
    ).toContain('maxCoordinates limit of 5');
  });

  test('maxNestingDepth stops deeply nested geometry collections', () => {
    // Without a limit, this nesting overflows the call stack. The text is about 0.9 MB.
    const text = makeNestedCollectionText(20_000);
    const message = getFastErrorMessage(() => parseTopoJSONTextToFeatureCollection(text));
    expect(message).toBe(
      'TopoJSON: the GeometryCollection nesting depth is larger than the maxNestingDepth limit 64'
    );
    expect(
      parseTopoJSONTextToFeatureCollection(makeNestedCollectionText(4), {maxNestingDepth: 4})
        .features
    ).toHaveLength(1);
    expect(
      getFastErrorMessage(() =>
        parseTopoJSONTextToFeatureCollection(makeNestedCollectionText(5), {maxNestingDepth: 4})
      )
    ).toContain('maxNestingDepth limit 4');
  });

  test('maxNestingDepth stops deeply nested property values', () => {
    // Without a limit, the Arrow output overflows the call stack in JSON.stringify.
    const depth = 100_000;
    const properties = `{"value":${'['.repeat(depth)}${']'.repeat(depth)}}`;
    const text = `{"type":"Topology","arcs":[],"objects":{"a":{"type":null,"properties":${properties}}}}`;
    const message = getFastErrorMessage(() =>
      TopoJSONLoader.parseTextSync(text, {topojson: {shape: 'arrow'}})
    );
    expect(message).toBe(
      'TopoJSON: a property value has a nesting depth larger than the maxNestingDepth limit 64'
    );
  });

  test('maxNestingDepth stops a deeply nested feature id', () => {
    // Without a limit, the Arrow output overflows the call stack in JSON.stringify.
    const text = `{"type":"Topology","arcs":[],"objects":{"a":{"type":null,"id":${makeNestedArrayText(100_000)}}}}`;
    const message = getFastErrorMessage(() =>
      TopoJSONLoader.parseTextSync(text, {topojson: {shape: 'arrow'}})
    );
    expect(message).toBe(
      'TopoJSON: a feature id has a nesting depth larger than the maxNestingDepth limit 64'
    );
    // A shallow array id is kept, and the Arrow output stores it as JSON text.
    const shallowText =
      '{"type":"Topology","arcs":[],"objects":{"a":{"type":null,"id":[1,[2]]},"b":{"type":null,"id":[3]}}}';
    const table = TopoJSONLoader.parseTextSync(shallowText, {
      topojson: {shape: 'arrow'}
    }) as ArrowTable;
    expect(table.getChild('id')?.toArray()).toEqual(['[1,[2]]', '[3]']);
  });

  test('positions must have only numeric elements', () => {
    // Without this check, the extra element goes to the output and overflows the call stack
    // of the Arrow converter.
    const pointText = `{"type":"Topology","arcs":[],"objects":{"a":{"type":"Point","coordinates":[1,2,${makeNestedArrayText(100_000)}]}}}`;
    expect(
      getFastErrorMessage(() =>
        TopoJSONLoader.parseTextSync(pointText, {topojson: {shape: 'arrow'}})
      )
    ).toBe('TopoJSON: point has a position with an element that is not a number');
    const arcText =
      '{"type":"Topology","arcs":[[[0,0,0],[1,1,"z"]]],"objects":{"a":{"type":"LineString","arcs":[0]}}}';
    expect(getFastErrorMessage(() => parseTopoJSONTextToFeatureCollection(arcText))).toBe(
      'TopoJSON: arc 0 has a position with an element that is not a number'
    );
    // Numeric extra elements, such as z, are kept.
    const {features} = parseTopoJSONTextToFeatureCollection(
      '{"type":"Topology","arcs":[[[0,0,5],[1,1,6]]],"objects":{"a":{"type":"Point","coordinates":[1,2,3]},"b":{"type":"LineString","arcs":[0]}}}'
    );
    expect(features.map(feature => feature.geometry)).toEqual([
      {type: 'Point', coordinates: [1, 2, 3]},
      {
        type: 'LineString',
        coordinates: [
          [0, 0, 5],
          [1, 1, 6]
        ]
      }
    ]);
  });

  describe('maxPropertyNames limits the number of table columns', () => {
    let limitText = '';
    let overLimitText = '';
    beforeAll(() => {
      limitText = makeSparsePropertyText(DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES);
      overLimitText = makeSparsePropertyText(DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES + 1);
    });

    test('sparse property names over the default limit cause an error', () => {
      // Without the limit, the Arrow table has one column per feature: its size grows with the
      // square of the input size.
      expect(
        getFastErrorMessage(() =>
          TopoJSONLoader.parseTextSync(overLimitText, {topojson: {shape: 'arrow'}})
        )
      ).toBe(
        'TopoJSON: the features have more than the maxPropertyNames limit of 1024 distinct property names'
      );
      expect(
        getFastErrorMessage(() =>
          TopoJSONLoader.parseTextSync(overLimitText, {topojson: {shape: 'geojson-table'}})
        )
      ).toContain('maxPropertyNames limit of 1024');
    });

    test('property names at the default limit convert', () => {
      const table = TopoJSONLoader.parseTextSync(limitText, {
        topojson: {shape: 'arrow'}
      }) as ArrowTable;
      expect(table.numRows).toBe(1024);
      // One column for each property name and one geometry column.
      expect(table.numCols).toBe(1025);
      expect(table.getChild('name1023')?.get(1023)).toBe(1023);
      expect(table.getChild('name1023')?.get(0)).toBeNull();
    });

    test('a custom limit applies', () => {
      const text = makeSparsePropertyText(5);
      expect(
        getFastErrorMessage(() =>
          TopoJSONLoader.parseTextSync(text, {topojson: {shape: 'arrow', maxPropertyNames: 4}})
        )
      ).toBe(
        'TopoJSON: the features have more than the maxPropertyNames limit of 4 distinct property names'
      );
      const table = TopoJSONLoader.parseTextSync(text, {
        topojson: {shape: 'arrow', maxPropertyNames: 5}
      }) as ArrowTable;
      expect(table.numCols).toBe(6);
      expect(table.getChild('name4')?.get(4)).toBe(4);
    });

    test('repeated names count once and objectNameProperty counts', () => {
      const text =
        '{"type":"Topology","arcs":[],"objects":{"a":{"type":"GeometryCollection","geometries":[{"type":null,"properties":{"x":1,"y":2}},{"type":null,"properties":{"x":3,"y":4}}]}}}';
      expect(
        parseTopoJSONTextToFeatureCollection(text, {maxPropertyNames: 2}).features
      ).toHaveLength(2);
      expect(
        getFastErrorMessage(() =>
          parseTopoJSONTextToFeatureCollection(text, {
            maxPropertyNames: 2,
            objectNameProperty: 'layer'
          })
        )
      ).toBe(
        'TopoJSON: the features have more than the maxPropertyNames limit of 2 distinct property names'
      );
    });
  });

  test('a reference cycle in a caller topology stops at maxNestingDepth', () => {
    const collection: {type: 'GeometryCollection'; geometries: unknown[]} = {
      type: 'GeometryCollection',
      geometries: []
    };
    collection.geometries.push(collection);
    const properties: Record<string, unknown> = {};
    properties.self = properties;
    const collectionTopology = {
      type: 'Topology',
      arcs: [],
      objects: {cycle: {type: 'GeometryCollection', geometries: [collection]}}
    } as unknown as TopoJSONTopology;
    expect(
      getFastErrorMessage(() => convertTopoJSONToFeatureCollection(collectionTopology))
    ).toContain('maxNestingDepth limit 64');
    const propertyTopology = {
      type: 'Topology',
      arcs: [],
      objects: {cycle: {type: null, properties}}
    } as unknown as TopoJSONTopology;
    expect(
      getFastErrorMessage(() => convertTopoJSONToFeatureCollection(propertyTopology))
    ).toContain('maxNestingDepth limit 64');
  });

  test('malformed members and arc indexes give clear errors', () => {
    const memberText =
      '{"type":"Topology","arcs":[],"objects":{"a":{"type":"GeometryCollection","geometries":[{"type":"GeometryCollection","geometries":[null]}]}}}';
    expect(getFastErrorMessage(() => parseTopoJSONTextToFeatureCollection(memberText))).toBe(
      'TopoJSON: a geometry collection has a member that is not an object'
    );
    // A large negative index must not wrap to a valid 32-bit index.
    const indexText =
      '{"type":"Topology","arcs":[[[0,0],[1,1]]],"objects":{"a":{"type":"LineString","arcs":[-4294967297]}}}';
    expect(getFastErrorMessage(() => parseTopoJSONTextToFeatureCollection(indexText))).toBe(
      'TopoJSON: arc index -4294967297 is out of range (the topology has 1 arcs)'
    );
  });

  test('truncated input gives a clear JSON error', () => {
    const text = '{"type":"Topology","arcs":[[[0,0],[1,';
    expect(getFastErrorMessage(() => parseTopoJSONTextToFeatureCollection(text))).toMatch(
      /^TopoJSON: the input is not valid JSON/
    );
  });
});

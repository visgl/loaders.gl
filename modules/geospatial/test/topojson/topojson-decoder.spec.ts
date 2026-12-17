// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {beforeAll, describe, expect, test} from 'vitest';
import {fetchFile} from '@loaders.gl/core';
import type {Feature, FeatureCollection, Position} from '@loaders.gl/core/schema';
import {
  convertTopoJSONToFeatureCollection,
  decodeTopoJSONArcs,
  parseTopoJSONText,
  type TopoJSONTopology
} from '@loaders.gl/geospatial/topojson/bundled';

/** Directory of the TopoJSON fixtures. */
const DATA_URL = '@loaders.gl/geospatial/topojson/test/data';

/** Hand-decoded features of `topology.topojson` and `topology-quantized.topojson`. */
const EXPECTED_FEATURES: Feature[] = [
  {
    type: 'Feature',
    id: 1,
    properties: {name: 'A', area: 4},
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [2, 0],
          [2, 2],
          [0, 2],
          [0, 0],
          [2, 0]
        ]
      ]
    }
  },
  {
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
  },
  {
    type: 'Feature',
    id: 'C',
    properties: {name: 'C', area: 1},
    geometry: {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [10, 10],
            [11, 10],
            [10.5, 11],
            [10, 10]
          ]
        ],
        [
          [
            [12, 10],
            [13, 10],
            [12.5, 11],
            [12, 10]
          ]
        ]
      ]
    }
  },
  {
    type: 'Feature',
    id: 'forward',
    properties: {name: 'forward'},
    geometry: {
      type: 'LineString',
      coordinates: [
        [0, 5],
        [1, 5.5],
        [2, 5],
        [3, 4.75]
      ]
    }
  },
  {
    type: 'Feature',
    id: 'reversed',
    properties: {name: 'reversed'},
    geometry: {
      type: 'LineString',
      coordinates: [
        [3, 4.75],
        [2, 5],
        [1, 5.5],
        [0, 5]
      ]
    }
  },
  {
    type: 'Feature',
    id: 'parts',
    properties: {name: 'parts'},
    geometry: {
      type: 'MultiLineString',
      coordinates: [
        [
          [0, 5],
          [1, 5.5],
          [2, 5]
        ],
        [
          [2, 5],
          [3, 4.75]
        ]
      ]
    }
  },
  {
    type: 'Feature',
    id: 'point',
    properties: {name: 'point'},
    geometry: {type: 'Point', coordinates: [1.5, -0.25]}
  },
  {
    type: 'Feature',
    id: 'points',
    properties: {name: 'points'},
    geometry: {
      type: 'MultiPoint',
      coordinates: [
        [0, 0],
        [-1.5, 3.75]
      ]
    }
  },
  {
    type: 'Feature',
    id: 'empty',
    properties: {name: 'no geometry'},
    geometry: null as unknown as Feature['geometry']
  },
  {
    type: 'Feature',
    id: 'nested',
    properties: {name: 'nested'},
    geometry: {
      type: 'GeometryCollection',
      geometries: [
        {type: 'Point', coordinates: [5, 5]},
        {
          type: 'LineString',
          coordinates: [
            [2, 5],
            [3, 4.75]
          ]
        }
      ]
    }
  },
  {
    type: 'Feature',
    id: 'A-B',
    properties: {kind: 'border'},
    geometry: {
      type: 'LineString',
      coordinates: [
        [2, 0],
        [2, 2]
      ]
    }
  }
];

/**
 * Builds a small topology for one test.
 *
 * @param topology - Members that replace the default members.
 * @returns A new topology.
 */
function makeTopology(topology: Partial<TopoJSONTopology>): TopoJSONTopology {
  return {type: 'Topology', objects: {}, arcs: [], ...topology};
}

/**
 * Reads a fixture as text.
 *
 * @param filename - Fixture file name.
 * @returns Fixture text.
 */
async function readFixtureText(filename: string): Promise<string> {
  const response = await fetchFile(`${DATA_URL}/${filename}`);
  return await response.text();
}

describe('TopoJSON decoder', () => {
  let topologyText: string;
  let quantizedTopologyText: string;
  let worldTopologyText: string;
  let topology: TopoJSONTopology;
  let quantizedTopology: TopoJSONTopology;
  let worldTopology: TopoJSONTopology;
  let worldFeatures: FeatureCollection;

  beforeAll(async () => {
    [topologyText, quantizedTopologyText, worldTopologyText] = await Promise.all([
      readFixtureText('topology.topojson'),
      readFixtureText('topology-quantized.topojson'),
      readFixtureText('world-atlas-countries-110m.topojson')
    ]);
    topology = parseTopoJSONText(topologyText);
    quantizedTopology = parseTopoJSONText(quantizedTopologyText);
    worldTopology = parseTopoJSONText(worldTopologyText);
    worldFeatures = convertTopoJSONToFeatureCollection(worldTopology, {objects: ['countries']});
  });

  test('decodes a topology without a transform', () => {
    const featureCollection = convertTopoJSONToFeatureCollection(topology);
    expect(featureCollection.type).toBe('FeatureCollection');
    expect(featureCollection.features).toEqual(EXPECTED_FEATURES);
  });

  test('decodes a quantized, delta-encoded topology', () => {
    const featureCollection = convertTopoJSONToFeatureCollection(quantizedTopology);
    expect(featureCollection.features).toEqual(EXPECTED_FEATURES);
  });

  test('decodeTopoJSONArcs returns absolute arc positions', () => {
    const expectedArcs = topology.arcs;
    expect(decodeTopoJSONArcs(topology)).toEqual(expectedArcs);
    expect(decodeTopoJSONArcs(quantizedTopology)).toEqual(expectedArcs);
    // Arc 2 is stored as [[24, -80], [4, 0], [0, 8], [-4, 0]] with scale [0.5, 0.25] and
    // translate [-10, 20].
    expect(decodeTopoJSONArcs(quantizedTopology)[2]).toEqual([
      [2, 0],
      [4, 0],
      [4, 2],
      [2, 2]
    ]);
  });

  test('transforms only the first two elements of a position', () => {
    const topology3D = makeTopology({
      transform: {scale: [2, 3], translate: [10, 20]},
      objects: {
        line: {type: 'LineString', arcs: [0]},
        point: {type: 'Point', coordinates: [1, 2, 100]}
      },
      arcs: [
        [
          [0, 0, 5],
          [1, 1, 7],
          [1, -2, 9]
        ]
      ]
    });
    const {features} = convertTopoJSONToFeatureCollection(topology3D);
    expect(features[0].geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [10, 20, 5],
        [12, 23, 7],
        [14, 17, 9]
      ]
    });
    // Point positions are quantized but are not delta-encoded.
    expect(features[1].geometry).toEqual({type: 'Point', coordinates: [12, 26, 100]});
  });

  test('selects objects and adds the object name property', () => {
    const {features} = convertTopoJSONToFeatureCollection(topology, {
      objects: ['border', 'lines'],
      objectNameProperty: 'layer'
    });
    expect(features.map(feature => feature.id)).toEqual(['A-B', 'forward', 'reversed', 'parts']);
    expect(features.map(feature => feature.properties)).toEqual([
      {kind: 'border', layer: 'border'},
      {name: 'forward', layer: 'lines'},
      {name: 'reversed', layer: 'lines'},
      {name: 'parts', layer: 'lines'}
    ]);
  });

  test('returns positions that do not share arrays with other features', () => {
    const {features} = convertTopoJSONToFeatureCollection(parseTopoJSONText(topologyText));
    const regionA = features[0].geometry as {coordinates: Position[][]};
    const border = features[10].geometry as {coordinates: Position[]};
    regionA.coordinates[0][0][0] = 99;
    expect(border.coordinates[0]).toEqual([2, 0]);
    expect(decodeTopoJSONArcs(topology)[0][0]).toEqual([2, 0]);
  });

  test('closes rings and pads degenerate rings to four positions', () => {
    const degenerateTopology = makeTopology({
      transform: {scale: [1, 1], translate: [0, 0]},
      objects: {
        collapsed: {type: 'Polygon', arcs: [[0]]},
        open: {type: 'Polygon', arcs: [[1]]}
      },
      arcs: [
        [
          [5, 5],
          [0, 0]
        ],
        [
          [0, 0],
          [1, 0],
          [0, 1]
        ]
      ]
    });
    const {features} = convertTopoJSONToFeatureCollection(degenerateTopology);
    expect(features[0].geometry).toEqual({
      type: 'Polygon',
      coordinates: [
        [
          [5, 5],
          [5, 5],
          [5, 5],
          [5, 5]
        ]
      ]
    });
    expect(features[1].geometry).toEqual({
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0]
        ]
      ]
    });
  });

  test('omits a null id and gives a null geometry for an object without a type', () => {
    const untypedTopology = makeTopology({
      objects: {
        place: {
          id: null,
          properties: {name: 'untyped'}
        } as unknown as TopoJSONTopology['objects'][string]
      }
    });
    const [feature] = convertTopoJSONToFeatureCollection(untypedTopology).features;
    expect(feature).toEqual({type: 'Feature', properties: {name: 'untyped'}, geometry: null});
    expect(feature).not.toHaveProperty('id');
  });

  test('keeps the geometry bbox and accepts null properties', () => {
    const bboxTopology = makeTopology({
      objects: {
        point: {type: 'Point', bbox: [1, 2, 1, 2], properties: null, coordinates: [1, 2]}
      }
    });
    const [feature] = convertTopoJSONToFeatureCollection(bboxTopology).features;
    expect(feature).toEqual({
      type: 'Feature',
      bbox: [1, 2, 1, 2],
      properties: {},
      geometry: {type: 'Point', coordinates: [1, 2]}
    });
  });

  test('decodes the world-atlas countries topology', () => {
    expect(Object.keys(worldTopology.objects)).toEqual(['countries', 'land']);
    expect(worldFeatures.features).toHaveLength(177);

    const [fiji] = worldFeatures.features;
    expect(fiji.id).toBe('242');
    expect(fiji.properties).toEqual({name: 'Fiji'});
    // Arc 0 starts with the quantized position [99478, 40237].
    const fijiCoordinates = (fiji.geometry as {coordinates: Position[][][]}).coordinates;
    expect(fijiCoordinates[0][0][0][0]).toBeCloseTo(99478 * 0.0036000360003600037 - 180, 9);
    expect(fijiCoordinates[0][0][0][1]).toBeCloseTo(
      40237 * 0.0016925586033320105 - 85.60903777459771,
      9
    );
    expect(fijiCoordinates[0][0][1][0]).toBeCloseTo(178.37278372783732, 9);
    expect(fijiCoordinates[0][0][1][1]).toBeCloseTo(-17.339686509201073, 9);

    const australia = worldFeatures.features.find(feature => feature.id === '036');
    expect(australia?.properties).toEqual({name: 'Australia'});
    expect(australia?.geometry.type).toBe('MultiPolygon');
    const australiaCoordinates = (australia?.geometry as {coordinates: Position[][][]}).coordinates;
    expect(australiaCoordinates.map(polygon => polygon[0].length)).toEqual([17, 224]);
    const australiaPositions = australiaCoordinates.flat(2);
    const longitudes = australiaPositions.map(position => position[0]);
    const latitudes = australiaPositions.map(position => position[1]);
    expect(Math.min(...longitudes)).toBeCloseTo(113.33813338133382, 9);
    expect(Math.max(...longitudes)).toBeCloseTo(153.5685356853569, 9);
    expect(Math.min(...latitudes)).toBeCloseTo(-43.63527697056718, 9);
    expect(Math.max(...latitudes)).toBeCloseTo(-10.667620494866284, 9);
  });

  test('decodes closed rings inside the world-atlas bounding box', () => {
    const [west, south, east, north] = worldTopology.bbox!;
    for (const feature of worldFeatures.features) {
      const polygons =
        feature.geometry.type === 'Polygon'
          ? [(feature.geometry as {coordinates: Position[][]}).coordinates]
          : (feature.geometry as {coordinates: Position[][][]}).coordinates;
      for (const ring of polygons.flat()) {
        expect(ring.length).toBeGreaterThanOrEqual(4);
        expect(ring[ring.length - 1]).toEqual(ring[0]);
        for (const [longitude, latitude] of ring) {
          expect(longitude).toBeGreaterThanOrEqual(west - 1e-9);
          expect(longitude).toBeLessThanOrEqual(east + 1e-9);
          expect(latitude).toBeGreaterThanOrEqual(south - 1e-9);
          expect(latitude).toBeLessThanOrEqual(north + 1e-9);
        }
      }
    }
  });

  test.each([
    ['text that is not JSON', '{"type":', /not valid JSON/],
    [
      'a root object that is not a topology',
      '{"type":"FeatureCollection","features":[]}',
      /"Topology"/
    ],
    ['a topology without objects', '{"type":"Topology","arcs":[]}', /"objects"/],
    ['a topology without arcs', '{"type":"Topology","objects":{}}', /"arcs"/],
    [
      'a transform with one scale element',
      '{"type":"Topology","objects":{},"arcs":[],"transform":{"scale":[1],"translate":[0,0]}}',
      /transform/
    ]
  ])('parseTopoJSONText rejects %s', (_description, text, message) => {
    expect(() => parseTopoJSONText(text)).toThrow(message);
  });

  test.each([
    [
      'an arc index out of range',
      {
        objects: {line: {type: 'LineString', arcs: [3]}},
        arcs: [
          [
            [0, 0],
            [1, 1]
          ]
        ]
      },
      /arc index 3 is out of range/
    ],
    [
      'a reversed arc index out of range',
      {
        objects: {line: {type: 'LineString', arcs: [-2]}},
        arcs: [
          [
            [0, 0],
            [1, 1]
          ]
        ]
      },
      /arc index -2 is out of range/
    ],
    [
      'an arc index that is not an integer',
      {
        objects: {line: {type: 'LineString', arcs: [0.5]}},
        arcs: [
          [
            [0, 0],
            [1, 1]
          ]
        ]
      },
      /not an integer/
    ],
    [
      'an arc position without two numbers',
      {objects: {line: {type: 'LineString', arcs: [0]}}, arcs: [[[0, 0], [1]]]},
      /arc 0 has a position without two numbers/
    ],
    [
      'an unknown geometry type',
      {objects: {shape: {type: 'Circle'}}, arcs: []},
      /unsupported geometry type "Circle"/
    ],
    [
      'a Polygon without arcs',
      {objects: {shape: {type: 'Polygon'}}, arcs: []},
      /Polygon arcs must be an array/
    ],
    [
      'a Polygon ring without arcs',
      {objects: {shape: {type: 'Polygon', arcs: [[]]}}, arcs: []},
      /a polygon ring must have at least one arc/
    ]
  ])('convertTopoJSONToFeatureCollection rejects %s', (_description, members, message) => {
    const invalidTopology = makeTopology(members as Partial<TopoJSONTopology>);
    expect(() => convertTopoJSONToFeatureCollection(invalidTopology)).toThrow(message);
  });

  test('rejects an object name that is not in the topology', () => {
    expect(() => convertTopoJSONToFeatureCollection(topology, {objects: ['rivers']})).toThrow(
      'TopoJSON: the topology has no object named "rivers"'
    );
  });
});

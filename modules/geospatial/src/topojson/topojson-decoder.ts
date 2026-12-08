// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Implemented from the TopoJSON Format Specification:
// https://github.com/topojson/topojson-specification

import type {
  Feature,
  FeatureCollection,
  Geometry,
  GeometryCollection,
  Position
} from '@loaders.gl/core/schema';
import type {
  TopoJSONGeometry,
  TopoJSONPosition,
  TopoJSONTopology,
  TopoJSONTransform
} from './topojson-types';
import {
  DEFAULT_TOPOJSON_MAX_COORDINATES,
  DEFAULT_TOPOJSON_MAX_NESTING_DEPTH,
  DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES
} from './topojson-limits';

/** Minimum number of positions in a GeoJSON linear ring. */
const MINIMUM_RING_LENGTH = 4;

/** Options that control how topology objects become GeoJSON features. */
export type TopoJSONConversionOptions = {
  /**
   * Names of the topology objects to convert, in output order.
   * When not set, all objects are converted in the order of the `objects` member.
   */
  objects?: string[] | null;
  /**
   * When set, each feature gets a property with this name. Its value is the name of the
   * topology object that holds the feature. This value replaces a property with the same name.
   */
  objectNameProperty?: string | null;
  /**
   * Maximum number of coordinate values in the output. A 2D position has two values.
   * The conversion stops with an error before it makes more values.
   * The default is `DEFAULT_TOPOJSON_MAX_COORDINATES` (50 million).
   */
  maxCoordinates?: number | null;
  /**
   * Maximum nesting depth of `GeometryCollection` objects and of property values.
   * The conversion stops with an error at a deeper level.
   * The default is `DEFAULT_TOPOJSON_MAX_NESTING_DEPTH` (64).
   */
  maxNestingDepth?: number | null;
  /**
   * Maximum number of distinct property names in the output, over all features. The name from
   * `objectNameProperty` counts. The conversion stops with an error when there are more names.
   * The default is `DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES` (1024).
   */
  maxPropertyNames?: number | null;
};

/**
 * Parses TopoJSON text and checks the topology structure.
 *
 * @param text - TopoJSON document text.
 * @returns The topology object.
 * @throws When the text is not JSON or the root object is not a valid topology.
 */
export function parseTopoJSONText(text: string): TopoJSONTopology {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    throw new Error(`TopoJSON: the input is not valid JSON (${(error as Error).message})`);
  }
  validateTopoJSONTopology(json);
  return json;
}

/**
 * Checks that a value has the required members of a TopoJSON topology.
 *
 * @param value - Parsed JSON value.
 * @throws When a required member is missing or has the wrong type.
 */
export function validateTopoJSONTopology(value: unknown): asserts value is TopoJSONTopology {
  if (!isPlainObject(value) || value.type !== 'Topology') {
    throw new Error('TopoJSON: the root object must have type "Topology"');
  }
  if (!isPlainObject(value.objects)) {
    throw new Error('TopoJSON: the topology must have an "objects" object');
  }
  if (!Array.isArray(value.arcs)) {
    throw new Error('TopoJSON: the topology must have an "arcs" array');
  }
  if (value.transform !== undefined) {
    validateTransform(value.transform);
  }
}

/**
 * Decodes all arcs of a topology to absolute positions.
 *
 * For a quantized topology, the function adds the delta-encoded positions and applies the
 * transform to the first two elements of each position. Other elements are kept as they are.
 *
 * @param topology - TopoJSON topology.
 * @returns One array of absolute positions for each arc, in arc order.
 */
export function decodeTopoJSONArcs(topology: TopoJSONTopology): Position[][] {
  const arcDecoder = new TopoJSONArcDecoder(topology);
  return topology.arcs.map((_arc, arcIndex) => arcDecoder.getArc(arcIndex));
}

/**
 * Converts the objects of a topology to one GeoJSON feature collection.
 *
 * A top-level GeometryCollection object becomes one feature for each member geometry. Any
 * other top-level object becomes one feature. The `id`, `properties` and `bbox` members of a
 * geometry object go to the feature.
 *
 * @param topology - TopoJSON topology.
 * @param options - Object selection and object-name options.
 * @returns GeoJSON feature collection with absolute coordinates.
 */
export function convertTopoJSONToFeatureCollection(
  topology: TopoJSONTopology,
  options: TopoJSONConversionOptions = {}
): FeatureCollection {
  validateTopoJSONTopology(topology);
  const maxNestingDepth = options.maxNestingDepth ?? DEFAULT_TOPOJSON_MAX_NESTING_DEPTH;
  const maxPropertyNames = options.maxPropertyNames ?? DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES;
  const arcDecoder = new TopoJSONArcDecoder(topology, options.maxCoordinates);
  const objectNames = options.objects ?? Object.keys(topology.objects);
  const features: Feature[] = [];
  const propertyNames = new Set<string>();

  for (const objectName of objectNames) {
    if (!Object.prototype.hasOwnProperty.call(topology.objects, objectName)) {
      throw new Error(`TopoJSON: the topology has no object named "${objectName}"`);
    }
    const object = topology.objects[objectName];
    const isCollection = object?.type === 'GeometryCollection';
    const memberObjects = isCollection ? getCollectionMembers(object) : [object];
    // The members of a top-level GeometryCollection are at nesting depth 2.
    const memberDepth = isCollection ? 2 : 1;
    for (const memberObject of memberObjects) {
      const feature = convertObjectToFeature(
        memberObject,
        arcDecoder,
        objectName,
        options.objectNameProperty,
        maxNestingDepth,
        memberDepth
      );
      addPropertyNames(propertyNames, feature.properties || {}, maxPropertyNames);
      features.push(feature);
    }
  }

  return {type: 'FeatureCollection', features};
}

/** Decodes and caches the arcs of one topology, and builds lines and rings from arc indexes. */
class TopoJSONArcDecoder {
  /** Source arcs of the topology. */
  readonly arcs: TopoJSONPosition[][];
  /** Quantization transform, or `null` for a topology that is not quantized. */
  readonly transform: TopoJSONTransform | null;
  /** Decoded arcs. An entry is `undefined` until the arc is first used. */
  readonly decodedArcs: (Position[] | undefined)[];
  /** Number of coordinate values in each decoded arc. An entry is set when the arc is decoded. */
  readonly decodedArcCoordinateCounts: number[];
  /** Maximum number of coordinate values that the decoder can put in the output. */
  readonly maxCoordinates: number;
  /** Number of coordinate values that the decoder put in the output. */
  coordinateCount = 0;

  /**
   * Creates a decoder for the arcs of a topology.
   *
   * @param topology - TopoJSON topology.
   * @param maxCoordinates - Maximum number of output coordinate values.
   */
  constructor(topology: TopoJSONTopology, maxCoordinates?: number | null) {
    this.arcs = topology.arcs;
    this.transform = topology.transform ?? null;
    this.decodedArcs = new Array(topology.arcs.length);
    this.decodedArcCoordinateCounts = new Array(topology.arcs.length);
    this.maxCoordinates = maxCoordinates ?? DEFAULT_TOPOJSON_MAX_COORDINATES;
  }

  /**
   * Adds coordinate values to the output count before the decoder makes them.
   *
   * @param count - Number of coordinate values to add.
   * @throws When the total is larger than `maxCoordinates`.
   */
  reserveCoordinates(count: number): void {
    this.coordinateCount += count;
    if (this.coordinateCount > this.maxCoordinates) {
      throw new Error(
        `TopoJSON: the output has more than the maxCoordinates limit of ${this.maxCoordinates} coordinate values`
      );
    }
  }

  /**
   * Returns the decoded positions of an arc. Do not change the returned positions.
   *
   * @param arcIndex - Zero-based, non-negative arc index.
   * @returns Absolute positions of the arc.
   */
  getArc(arcIndex: number): Position[] {
    let decodedArc = this.decodedArcs[arcIndex];
    if (!decodedArc) {
      decodedArc = this.decodeArc(arcIndex);
      this.decodedArcs[arcIndex] = decodedArc;
      let coordinateCount = 0;
      for (const position of decodedArc) {
        coordinateCount += position.length;
      }
      this.decodedArcCoordinateCounts[arcIndex] = coordinateCount;
    }
    return decodedArc;
  }

  /**
   * Converts a quantized Point or MultiPoint position to an absolute position.
   * Point positions are quantized but are not delta-encoded.
   *
   * @param position - Position from a Point or MultiPoint geometry.
   * @returns New absolute position.
   */
  transformPointPosition(position: TopoJSONPosition): Position {
    validatePosition(position, 'point');
    this.reserveCoordinates(position.length);
    const absolutePosition = position.slice();
    if (this.transform) {
      const {scale, translate} = this.transform;
      absolutePosition[0] = position[0] * scale[0] + translate[0];
      absolutePosition[1] = position[1] * scale[1] + translate[1];
    }
    return absolutePosition;
  }

  /**
   * Builds the positions of a line from arc indexes.
   * The first position of each arc after the first arc is dropped, because it is equal to the
   * last position of the previous arc.
   *
   * @param arcIndexes - Arc indexes. A negative index `i` refers to the reversed arc `~i`.
   * @returns New array of new positions.
   */
  stitchArcs(arcIndexes: number[]): Position[] {
    if (!Array.isArray(arcIndexes)) {
      throw new Error('TopoJSON: a line or ring must be an array of arc indexes');
    }
    const positions: Position[] = [];
    for (let index = 0; index < arcIndexes.length; index++) {
      const arcIndex = arcIndexes[index];
      const resolvedIndex = this.resolveArcIndex(arcIndex);
      const arc = this.getArc(resolvedIndex);
      const skipFirstPosition = index > 0;
      let coordinateCount = this.decodedArcCoordinateCounts[resolvedIndex];
      if (skipFirstPosition) {
        coordinateCount -= (arcIndex < 0 ? arc[arc.length - 1] : arc[0]).length;
      }
      this.reserveCoordinates(coordinateCount);
      if (arcIndex < 0) {
        for (
          let positionIndex = arc.length - (skipFirstPosition ? 2 : 1);
          positionIndex >= 0;
          positionIndex--
        ) {
          positions.push(arc[positionIndex].slice());
        }
      } else {
        for (
          let positionIndex = skipFirstPosition ? 1 : 0;
          positionIndex < arc.length;
          positionIndex++
        ) {
          positions.push(arc[positionIndex].slice());
        }
      }
    }
    return positions;
  }

  /**
   * Builds a closed linear ring from arc indexes.
   * If the ring is not closed, the first position is added at the end. If the ring has fewer
   * than four positions, the first position is repeated, so that the GeoJSON ring is valid.
   *
   * @param arcIndexes - Arc indexes of the ring.
   * @returns New array of ring positions.
   * @throws When the ring has no arcs.
   */
  stitchRing(arcIndexes: number[]): Position[] {
    const ring = this.stitchArcs(arcIndexes);
    if (ring.length === 0) {
      throw new Error('TopoJSON: a polygon ring must have at least one arc');
    }
    if (!arePositionsEqual(ring[0], ring[ring.length - 1])) {
      this.reserveCoordinates(ring[0].length);
      ring.push(ring[0].slice());
    }
    while (ring.length < MINIMUM_RING_LENGTH) {
      this.reserveCoordinates(ring[0].length);
      ring.push(ring[0].slice());
    }
    return ring;
  }

  /**
   * Converts a signed arc index to an index into the arcs array and checks its range.
   *
   * @param arcIndex - Signed arc index.
   * @returns Non-negative arc index.
   */
  resolveArcIndex(arcIndex: number): number {
    if (!Number.isInteger(arcIndex)) {
      throw new Error(`TopoJSON: arc index ${String(arcIndex)} is not an integer`);
    }
    // `-arcIndex - 1` is the same as `~arcIndex` for 32-bit integers. It does not wrap large values.
    const resolvedIndex = arcIndex < 0 ? -arcIndex - 1 : arcIndex;
    if (resolvedIndex >= this.arcs.length) {
      throw new Error(
        `TopoJSON: arc index ${arcIndex} is out of range (the topology has ${this.arcs.length} arcs)`
      );
    }
    return resolvedIndex;
  }

  /**
   * Decodes one arc to absolute positions.
   *
   * @param arcIndex - Non-negative arc index.
   * @returns New array of absolute positions.
   */
  decodeArc(arcIndex: number): Position[] {
    const arc = this.arcs[arcIndex];
    if (!Array.isArray(arc) || arc.length === 0) {
      throw new Error(`TopoJSON: arc ${arcIndex} must be a non-empty array of positions`);
    }
    if (!this.transform) {
      return arc.map(position => {
        validatePosition(position, `arc ${arcIndex}`);
        return position.slice();
      });
    }

    const {scale, translate} = this.transform;
    let quantizedX = 0;
    let quantizedY = 0;
    return arc.map(position => {
      validatePosition(position, `arc ${arcIndex}`);
      quantizedX += position[0];
      quantizedY += position[1];
      const absolutePosition = position.slice();
      absolutePosition[0] = quantizedX * scale[0] + translate[0];
      absolutePosition[1] = quantizedY * scale[1] + translate[1];
      return absolutePosition;
    });
  }
}

/**
 * Converts one geometry object to a GeoJSON feature.
 *
 * @param object - TopoJSON geometry object.
 * @param arcDecoder - Arc decoder of the topology.
 * @param objectName - Name of the top-level object that holds the geometry.
 * @param objectNameProperty - Optional property name for the object name.
 * @param maxNestingDepth - Maximum nesting depth of collections and property values.
 * @param depth - Nesting depth of the geometry object. A top-level object has depth 1.
 * @returns GeoJSON feature.
 */
function convertObjectToFeature(
  object: TopoJSONGeometry,
  arcDecoder: TopoJSONArcDecoder,
  objectName: string,
  objectNameProperty: string | null | undefined,
  maxNestingDepth: number,
  depth: number
): Feature {
  if (!isPlainObject(object)) {
    throw new Error(`TopoJSON: object "${objectName}" has a geometry that is not an object`);
  }
  if (isPlainObject(object.properties)) {
    checkValueDepth(object.properties, maxNestingDepth, 'a property value');
  }
  const properties: Record<string, unknown> = isPlainObject(object.properties)
    ? {...object.properties}
    : {};
  if (objectNameProperty) {
    properties[objectNameProperty] = objectName;
  }
  const feature: Feature = {
    type: 'Feature',
    properties,
    geometry: convertGeometry(object, arcDecoder, maxNestingDepth, depth) as Geometry
  };
  if (object.id !== undefined && object.id !== null) {
    // The Arrow output stores an array or object id as JSON text, so its depth is limited too.
    if (typeof object.id === 'object') {
      checkValueDepth(object.id, maxNestingDepth, 'a feature id');
    }
    feature.id = object.id;
  }
  if (Array.isArray(object.bbox)) {
    feature.bbox = object.bbox as Feature['bbox'];
  }
  return feature;
}

/**
 * Converts one TopoJSON geometry object to a GeoJSON geometry.
 *
 * @param object - TopoJSON geometry object.
 * @param arcDecoder - Arc decoder of the topology.
 * @param maxNestingDepth - Maximum nesting depth of `GeometryCollection` objects.
 * @param depth - Nesting depth of this object. A top-level object has depth 1.
 * @returns GeoJSON geometry, or `null` for an object with a null or missing type.
 */
function convertGeometry(
  object: TopoJSONGeometry,
  arcDecoder: TopoJSONArcDecoder,
  maxNestingDepth: number,
  depth: number
): Geometry | null {
  if (!isPlainObject(object)) {
    throw new Error('TopoJSON: a geometry collection has a member that is not an object');
  }
  // Some older tools write objects with properties but no type. These have no geometry.
  const objectType: unknown = object.type;
  if (objectType === null || objectType === undefined) {
    return null;
  }
  switch (object.type) {
    case 'Point':
      return {type: 'Point', coordinates: arcDecoder.transformPointPosition(object.coordinates)};
    case 'MultiPoint':
      return {
        type: 'MultiPoint',
        coordinates: getArray(object.coordinates, 'MultiPoint coordinates').map(position =>
          arcDecoder.transformPointPosition(position)
        )
      };
    case 'LineString':
      return {type: 'LineString', coordinates: arcDecoder.stitchArcs(object.arcs)};
    case 'MultiLineString':
      return {
        type: 'MultiLineString',
        coordinates: getArray(object.arcs, 'MultiLineString arcs').map(line =>
          arcDecoder.stitchArcs(line)
        )
      };
    case 'Polygon':
      return {
        type: 'Polygon',
        coordinates: getArray(object.arcs, 'Polygon arcs').map(ring => arcDecoder.stitchRing(ring))
      };
    case 'MultiPolygon':
      return {
        type: 'MultiPolygon',
        coordinates: getArray(object.arcs, 'MultiPolygon arcs').map(polygon =>
          getArray(polygon, 'MultiPolygon polygon').map(ring => arcDecoder.stitchRing(ring))
        )
      };
    case 'GeometryCollection': {
      if (depth > maxNestingDepth) {
        throw new Error(
          `TopoJSON: the GeometryCollection nesting depth is larger than the maxNestingDepth limit ${maxNestingDepth}`
        );
      }
      const geometries: Geometry[] = [];
      for (const memberObject of getCollectionMembers(object)) {
        const geometry = convertGeometry(memberObject, arcDecoder, maxNestingDepth, depth + 1);
        // A GeoJSON GeometryCollection cannot hold null geometries.
        if (geometry) {
          geometries.push(geometry);
        }
      }
      const geometryCollection: GeometryCollection = {type: 'GeometryCollection', geometries};
      return geometryCollection;
    }
    default:
      throw new Error(
        `TopoJSON: unsupported geometry type "${String((object as {type?: unknown}).type)}"`
      );
  }
}

/**
 * Returns the member geometries of a GeometryCollection object.
 *
 * @param object - TopoJSON GeometryCollection object.
 * @returns Member geometry objects.
 */
function getCollectionMembers(object: {geometries?: unknown}): TopoJSONGeometry[] {
  return getArray(object.geometries as TopoJSONGeometry[], 'GeometryCollection geometries');
}

/**
 * Checks the nesting depth of a property value without recursion.
 * Deeply nested values can overflow the call stack of later steps, such as `JSON.stringify`.
 *
 * @param value - Property object or feature id of a geometry. It has depth 1.
 * @param maxNestingDepth - Maximum nesting depth.
 * @param description - Description of the value for the error message.
 * @throws When an array or object in the value is deeper than `maxNestingDepth`.
 */
function checkValueDepth(value: object, maxNestingDepth: number, description: string): void {
  const stack: [object, number][] = [[value, 1]];
  while (stack.length > 0) {
    const [currentValue, depth] = stack.pop()!;
    for (const childValue of Object.values(currentValue)) {
      if (typeof childValue === 'object' && childValue !== null) {
        if (depth >= maxNestingDepth) {
          throw new Error(
            `TopoJSON: ${description} has a nesting depth larger than the maxNestingDepth limit ${maxNestingDepth}`
          );
        }
        stack.push([childValue, depth + 1]);
      }
    }
  }
}

/**
 * Adds the property names of one feature to the set of distinct names and checks the count.
 *
 * @param propertyNames - Distinct property names of the features converted so far.
 * @param properties - Properties of one feature.
 * @param maxPropertyNames - Maximum number of distinct property names.
 * @throws When the set has more than `maxPropertyNames` names.
 */
function addPropertyNames(
  propertyNames: Set<string>,
  properties: Record<string, unknown>,
  maxPropertyNames: number
): void {
  for (const propertyName of Object.keys(properties)) {
    propertyNames.add(propertyName);
  }
  if (propertyNames.size > maxPropertyNames) {
    throw new Error(
      `TopoJSON: the features have more than the maxPropertyNames limit of ${maxPropertyNames} distinct property names`
    );
  }
}

/**
 * Checks that a value is an array.
 *
 * @param value - Value to check.
 * @param description - Description of the value for the error message.
 * @returns The value as an array.
 */
function getArray<T>(value: T[], description: string): T[] {
  if (!Array.isArray(value)) {
    throw new Error(`TopoJSON: ${description} must be an array`);
  }
  return value as T[];
}

/**
 * Checks that a position has at least two elements and that all elements are numbers.
 * The TopoJSON specification defines a position as an array of two or more numbers. Elements
 * after the second go to the output unchanged, so they must be numbers too.
 *
 * @param position - Position to check.
 * @param description - Description of the position owner for the error message.
 */
function validatePosition(position: unknown, description: string): asserts position is number[] {
  if (!Array.isArray(position) || position.length < 2) {
    throw new Error(`TopoJSON: ${description} has a position without two numbers`);
  }
  for (const element of position) {
    if (typeof element !== 'number') {
      throw new Error(
        `TopoJSON: ${description} has a position with an element that is not a number`
      );
    }
  }
}

/**
 * Checks that a transform has two-element numeric `scale` and `translate` arrays.
 *
 * @param transform - Transform value.
 */
function validateTransform(transform: unknown): asserts transform is TopoJSONTransform {
  if (
    !isPlainObject(transform) ||
    !isNumberPair(transform.scale) ||
    !isNumberPair(transform.translate)
  ) {
    throw new Error(
      'TopoJSON: the transform must have two-element numeric "scale" and "translate" arrays'
    );
  }
}

/**
 * Tells if a value is an array of two finite numbers.
 *
 * @param value - Value to check.
 * @returns `true` for an array of two finite numbers.
 */
function isNumberPair(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1])
  );
}

/**
 * Tells if two positions have equal elements.
 *
 * @param first - First position.
 * @param second - Second position.
 * @returns `true` when the positions have the same length and elements.
 */
function arePositionsEqual(first: Position, second: Position): boolean {
  if (first.length !== second.length) {
    return false;
  }
  for (let index = 0; index < first.length; index++) {
    if (first[index] !== second[index]) {
      return false;
    }
  }
  return true;
}

/**
 * Tells if a value is a non-array object.
 *
 * @param value - Value to check.
 * @returns `true` for a non-null object that is not an array.
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

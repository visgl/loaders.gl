// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/**
 * Position in a TopoJSON topology. The array holds two or more numbers. When the topology has a
 * transform, the first two numbers are quantized integers.
 */
export type TopoJSONPosition = number[];

/** Quantization transform of a TopoJSON topology. */
export type TopoJSONTransform = {
  /** Scale factors for the first and second position elements. */
  scale: [number, number];
  /** Translation for the first and second position elements. */
  translate: [number, number];
};

/** Members that all TopoJSON geometry objects can have. */
export type TopoJSONGeometryBase = {
  /** Optional identifier of the geometry. */
  id?: string | number;
  /** Optional properties of the geometry. */
  properties?: Record<string, unknown> | null;
  /** Optional bounding box. It is not quantized. */
  bbox?: number[];
};

/** TopoJSON Point geometry object. */
export type TopoJSONPoint = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'Point';
  /** Position of the point. */
  coordinates: TopoJSONPosition;
};

/** TopoJSON MultiPoint geometry object. */
export type TopoJSONMultiPoint = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'MultiPoint';
  /** Positions of the points. */
  coordinates: TopoJSONPosition[];
};

/** TopoJSON LineString geometry object. */
export type TopoJSONLineString = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'LineString';
  /** Arc indexes of the line. A negative index `i` refers to the reversed arc `~i`. */
  arcs: number[];
};

/** TopoJSON MultiLineString geometry object. */
export type TopoJSONMultiLineString = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'MultiLineString';
  /** Arc indexes of each line. */
  arcs: number[][];
};

/** TopoJSON Polygon geometry object. */
export type TopoJSONPolygon = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'Polygon';
  /** Arc indexes of each ring. The first ring is the exterior ring. */
  arcs: number[][];
};

/** TopoJSON MultiPolygon geometry object. */
export type TopoJSONMultiPolygon = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'MultiPolygon';
  /** Arc indexes of each ring of each polygon. */
  arcs: number[][][];
};

/** TopoJSON GeometryCollection geometry object. */
export type TopoJSONGeometryCollection = TopoJSONGeometryBase & {
  /** Geometry type. */
  type: 'GeometryCollection';
  /** Member geometry objects. */
  geometries: TopoJSONGeometry[];
};

/** TopoJSON geometry object without a geometry. Common TopoJSON tools write this form. */
export type TopoJSONNullGeometry = TopoJSONGeometryBase & {
  /** A null type means that the object has no geometry. */
  type: null;
};

/** Any TopoJSON geometry object. */
export type TopoJSONGeometry =
  | TopoJSONPoint
  | TopoJSONMultiPoint
  | TopoJSONLineString
  | TopoJSONMultiLineString
  | TopoJSONPolygon
  | TopoJSONMultiPolygon
  | TopoJSONGeometryCollection
  | TopoJSONNullGeometry;

/** TopoJSON topology: the root object of a TopoJSON document. */
export type TopoJSONTopology = {
  /** Object type. */
  type: 'Topology';
  /** Named geometry objects. */
  objects: Record<string, TopoJSONGeometry>;
  /** Shared arcs. Each arc is an array of two or more positions. */
  arcs: TopoJSONPosition[][];
  /** Optional quantization transform. When present, arc positions are delta-encoded. */
  transform?: TopoJSONTransform;
  /** Optional bounding box. It is not quantized. */
  bbox?: number[];
};

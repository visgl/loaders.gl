// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Color, Layer, Position} from '@deck.gl/core';
// The terrain extension is experimental in deck.gl, hence the underscore.
import {_TerrainExtension as TerrainExtension} from '@deck.gl/extensions';
import {TerrainLayer} from '@deck.gl/geo-layers';
import {ColumnLayer, PathLayer, PolygonLayer, ScatterplotLayer} from '@deck.gl/layers';
import type * as arrow from 'apache-arrow';
import {getSWMMOutputTable} from '@loaders.gl/graphs/swmm';
import {getResultValues, METERS_PER_FOOT, type SWMMModel} from './load-model';

/** Options that change the layers without a new model. */
export type LayerOptions = {
  /** Reporting period to show. */
  period: number;
  /** Multiplier for all heights above the lowest terrain elevation. */
  verticalScale: number;
  /** URL of the Terrarium terrain image. No terrain is drawn while it is undefined. */
  terrainImageUrl?: string;
  /** IDs of the links to highlight, for example a flow path. */
  highlightedEdgeIds?: string[];
};

/** A junction or outfall, placed on the map. */
export type NodeDatum = {
  /** SWMM node ID. */
  id: string;
  /** Node kind: `junction`, `outfall`, `storage` or `divider`. */
  kind: string;
  /** Outfall boundary type, for example `FREE`, from the typed `attributes.outfall` Struct. Null for other kinds. */
  outfallType: string | null;
  /** Row of the node in the `nodeResults` table. */
  resultRow: number;
  /** WGS84 longitude and latitude. */
  position: [number, number];
  /** Invert elevation, in metres. */
  invertMeters: number;
  /** Rim elevation (invert plus maximum depth), in metres. */
  rimMeters: number;
};

/** A conduit, placed on the map. */
export type PipeDatum = {
  /** SWMM link ID. */
  id: string;
  /** Row of the conduit in the `linkResults` table. */
  resultRow: number;
  /** Upstream node ID. */
  sourceId: string;
  /** Downstream node ID. */
  targetId: string;
  /** WGS84 longitude, latitude and invert elevation in metres of each vertex. */
  path: [number, number, number][];
  /** Diameter or height of the cross-section, in metres. */
  diameterMeters: number;
};

/** A subcatchment, placed on the map. */
export type SubcatchmentDatum = {
  /** SWMM subcatchment ID. */
  id: string;
  /** Row of the subcatchment in the `subcatchmentResults` table. */
  resultRow: number;
  /** WGS84 longitude and latitude of each polygon vertex. */
  polygon: [number, number][];
};

/** Map-ready network geometry and result values of a model. */
export type NetworkGeometry = {
  /** Junctions and outfalls. */
  nodes: NodeDatum[];
  /** Conduits. */
  pipes: PipeDatum[];
  /** Subcatchments that have a polygon. */
  subcatchments: SubcatchmentDatum[];
  /** Number of reporting periods. */
  periodCount: number;
  /** Node water depth (ft), indexed by `resultRow * periodCount + period`. */
  nodeDepth: Float32Array;
  /** Node flooding rate (cfs), indexed by `resultRow * periodCount + period`. */
  nodeFlooding: Float32Array;
  /** Conduit fraction full (0 to 1), indexed by `resultRow * periodCount + period`. */
  linkCapacity: Float32Array;
  /** Conduit flow (cfs), indexed by `resultRow * periodCount + period`. */
  linkFlow: Float32Array;
  /** Subcatchment runoff (cfs), indexed by `resultRow * periodCount + period`. */
  subcatchmentRunoff: Float32Array;
  /** Highest subcatchment runoff over all periods, in cfs. */
  maximumRunoff: number;
};

/** Colour of an empty pipe. */
const EMPTY_PIPE_COLOR: Color = [40, 100, 230];
/** Colour of a full pipe. */
const FULL_PIPE_COLOR: Color = [220, 30, 40];
/** Colour of the terrain surface. */
const TERRAIN_COLOR: Color = [214, 205, 186];
/** Opacity of the terrain surface. */
const TERRAIN_OPACITY = 0.6;
/** Radius of a node column, in metres. */
const NODE_RADIUS_METERS = 3;
/** Colour of the highlighted flow path. */
const HIGHLIGHT_COLOR: Color = [255, 200, 0, 220];
/** Width that the highlight adds to a pipe, in metres. */
const HIGHLIGHT_EXTRA_WIDTH_METERS = 4;
/** Pipe width as a multiple of the pipe diameter, so that small pipes stay visible. */
const PIPE_WIDTH_SCALE = 3;
/** Radius of a flooding ring per cfs of flooding, in metres. */
const FLOOD_RING_METERS_PER_CFS = 2;
/** Flooding rate above which a node counts as flooding, in cfs. */
export const FLOODING_THRESHOLD_CFS = 0.001;

/** Network geometry, computed once per model. */
const NETWORK_CACHE = new WeakMap<SWMMModel, NetworkGeometry>();

/** Maps each value of the `id` column to its row. */
function getRowsById(table: arrow.Table): Map<string, number> {
  const ids = table.getChild('id')?.toArray() as string[];
  return new Map(ids.map((id, row) => [id, row]));
}

/** Reads a numeric column as a plain array. */
function getNumbers(table: arrow.Table, name: string): number[] {
  return Array.from(table.getChild(name)?.toArray() ?? [], Number);
}

/** Reads a list column of `[x, y]` coordinates for one row. */
function getCoordinates(table: arrow.Table, name: string, row: number): [number, number][] {
  const list = table.getChild(name)?.get(row) as arrow.Vector | null;
  if (!list) {
    return [];
  }
  return Array.from(list, point => {
    const values = (point as arrow.Vector).toArray() as Float64Array;
    return [values[0], values[1]];
  });
}

/** Returns the map-ready geometry and result values of a model. The result is cached. */
export function getNetworkGeometry(model: SWMMModel): NetworkGeometry {
  const cached = NETWORK_CACHE.get(model);
  if (cached) {
    return cached;
  }

  const nodeResults = getSWMMOutputTable(model.results, 'nodeResults');
  const linkResults = getSWMMOutputTable(model.results, 'linkResults');
  const subcatchmentResults = getSWMMOutputTable(model.results, 'subcatchmentResults');
  const nodeResultRows = getRowsById(nodeResults);
  const linkResultRows = getRowsById(linkResults);
  const subcatchmentResultRows = getRowsById(subcatchmentResults);

  const nodeIds = model.nodes.getChild('id')?.toArray() as string[];
  const nodeX = getNumbers(model.nodes, 'x');
  const nodeY = getNumbers(model.nodes, 'y');
  const invertElevations = getNumbers(model.nodes, 'invertElevation');
  const maximumDepths = getNumbers(model.nodes, 'maxDepth');
  const nodeKinds = model.nodes.getChild('kind')?.toArray() as string[];
  // `attributes` has one child Struct per node kind; the `outfall` child is null for other kinds.
  const outfallTypes = model.nodes.getChild('attributes')?.getChild('outfall')?.getChild('outfallType');
  const nodes: NodeDatum[] = [];
  const nodesById = new Map<string, NodeDatum & {x: number; y: number}>();
  nodeIds.forEach((id, row) => {
    const resultRow = nodeResultRows.get(id);
    if (resultRow === undefined || !Number.isFinite(nodeX[row])) {
      return;
    }
    const node = {
      id,
      kind: nodeKinds[row],
      outfallType: (outfallTypes?.get(row) as string | null) ?? null,
      resultRow,
      position: model.toLngLat(nodeX[row], nodeY[row]),
      invertMeters: invertElevations[row] * METERS_PER_FOOT,
      rimMeters: (invertElevations[row] + (maximumDepths[row] || 0)) * METERS_PER_FOOT
    };
    nodes.push(node);
    nodesById.set(id, {...node, x: nodeX[row], y: nodeY[row]});
  });

  const edgeIds = model.edges.getChild('id')?.toArray() as string[];
  const sourceIds = model.edges.getChild('sourceId')?.toArray() as string[];
  const targetIds = model.edges.getChild('targetId')?.toArray() as string[];
  const inletOffsets = getNumbers(model.edges, 'inletOffset');
  const outletOffsets = getNumbers(model.edges, 'outletOffset');
  const diameters = getNumbers(model.edges, 'geom1');
  const pipes: PipeDatum[] = [];
  edgeIds.forEach((id, row) => {
    const source = nodesById.get(sourceIds[row]);
    const target = nodesById.get(targetIds[row]);
    const resultRow = linkResultRows.get(id);
    if (!source || !target || resultRow === undefined) {
      return;
    }
    // With LINK_OFFSETS DEPTH, an offset is a height above the node invert.
    const startElevation = source.invertMeters + (inletOffsets[row] || 0) * METERS_PER_FOOT;
    const endElevation = target.invertMeters + (outletOffsets[row] || 0) * METERS_PER_FOOT;
    const points: [number, number][] = [
      [source.x, source.y],
      ...getCoordinates(model.edges, 'vertices', row),
      [target.x, target.y]
    ];
    const distances = [0];
    for (let index = 1; index < points.length; index++) {
      const [x0, y0] = points[index - 1];
      const [x1, y1] = points[index];
      distances.push(distances[index - 1] + Math.hypot(x1 - x0, y1 - y0));
    }
    const totalDistance = distances[distances.length - 1] || 1;
    const path = points.map(([x, y], index) => {
      const fraction = distances[index] / totalDistance;
      const elevation = startElevation + (endElevation - startElevation) * fraction;
      return [...model.toLngLat(x, y), elevation] as [number, number, number];
    });
    pipes.push({
      id,
      resultRow,
      sourceId: sourceIds[row],
      targetId: targetIds[row],
      path,
      diameterMeters: (diameters[row] || 1) * METERS_PER_FOOT
    });
  });

  const subcatchmentIds = model.subcatchments.getChild('id')?.toArray() as string[];
  const subcatchments: SubcatchmentDatum[] = [];
  subcatchmentIds.forEach((id, row) => {
    const resultRow = subcatchmentResultRows.get(id);
    const coordinates = getCoordinates(model.subcatchments, 'polygon', row);
    if (resultRow === undefined || coordinates.length < 3) {
      return;
    }
    subcatchments.push({
      id,
      resultRow,
      polygon: coordinates.map(([x, y]) => model.toLngLat(x, y))
    });
  });

  const subcatchmentRunoff = getResultValues(subcatchmentResults, 'runoff');
  const geometry: NetworkGeometry = {
    nodes,
    pipes,
    subcatchments,
    periodCount: model.times.length,
    nodeDepth: getResultValues(nodeResults, 'depth'),
    nodeFlooding: getResultValues(nodeResults, 'flooding'),
    linkCapacity: getResultValues(linkResults, 'capacity'),
    linkFlow: getResultValues(linkResults, 'flow'),
    subcatchmentRunoff,
    maximumRunoff: subcatchmentRunoff.reduce((maximum, value) => Math.max(maximum, value), 0)
  };
  NETWORK_CACHE.set(model, geometry);
  return geometry;
}

/** Highlighted pipes, cached per geometry and list of link IDs. */
const HIGHLIGHT_CACHE = new WeakMap<NetworkGeometry, {edgeIds: string[]; pipes: PipeDatum[]}>();

/** Returns the pipes of a list of link IDs. The same list gives the same array. */
function getHighlightedPipes(geometry: NetworkGeometry, edgeIds: string[]): PipeDatum[] {
  const cached = HIGHLIGHT_CACHE.get(geometry);
  if (cached?.edgeIds === edgeIds) {
    return cached.pipes;
  }
  const selected = new Set(edgeIds);
  const pipes = geometry.pipes.filter(pipe => selected.has(pipe.id));
  HIGHLIGHT_CACHE.set(geometry, {edgeIds, pipes});
  return pipes;
}

/** Returns the nodes that flood in a period. */
export function getFloodingNodes(geometry: NetworkGeometry, period: number): NodeDatum[] {
  return geometry.nodes.filter(
    node =>
      geometry.nodeFlooding[node.resultRow * geometry.periodCount + period] > FLOODING_THRESHOLD_CFS
  );
}

/** Terrarium elevation decoder of the TerrainLayer. */
type ElevationDecoder = {rScaler: number; gScaler: number; bScaler: number; offset: number};

/** Decoders by base elevation and vertical scale. A new decoder object reloads the terrain. */
const ELEVATION_DECODER_CACHE = new Map<string, ElevationDecoder>();

/**
 * Returns the decoder for Terrarium pixels (elevation = R × 256 + G + B / 256 - 32768 metres)
 * that gives `(elevation - baseElevation) × verticalScale`.
 */
function getElevationDecoder(baseElevation: number, verticalScale: number): ElevationDecoder {
  const key = `${baseElevation}:${verticalScale}`;
  let decoder = ELEVATION_DECODER_CACHE.get(key);
  if (!decoder) {
    decoder = {
      rScaler: 256 * verticalScale,
      gScaler: verticalScale,
      bScaler: verticalScale / 256,
      offset: (-32768 - baseElevation) * verticalScale
    };
    ELEVATION_DECODER_CACHE.set(key, decoder);
  }
  return decoder;
}

/** Mixes two colours. */
function mixColors(from: Color, to: Color, fraction: number, alpha = 255): Color {
  const clamped = Math.min(Math.max(fraction, 0), 1);
  return [
    Math.round(from[0] + (to[0] - from[0]) * clamped),
    Math.round(from[1] + (to[1] - from[1]) * clamped),
    Math.round(from[2] + (to[2] - from[2]) * clamped),
    alpha
  ];
}

/** Returns the pipe colour for a fraction full: 0 is blue, 1 is red. */
export function getCapacityColor(capacity: number): Color {
  return mixColors(EMPTY_PIPE_COLOR, FULL_PIPE_COLOR, capacity);
}

/**
 * Builds the deck.gl layers for one period of a model.
 * Heights are `(elevation - lowest terrain elevation) × verticalScale`, so the depth of the
 * network below the ground is scaled with the terrain.
 */
export function getLayers(
  model: SWMMModel,
  {period, verticalScale, terrainImageUrl, highlightedEdgeIds = []}: LayerOptions
): Layer[] {
  const geometry = getNetworkGeometry(model);
  const {periodCount} = geometry;
  const baseElevation = model.terrain.minElevation;
  /** Converts an elevation in metres to a scaled height above the lowest terrain point. */
  const getHeight = (elevationMeters: number) => (elevationMeters - baseElevation) * verticalScale;
  const resultTriggers = [model, period];

  const layers: (Layer | null)[] = [
    terrainImageUrl
      ? new TerrainLayer({
          id: 'terrain',
          elevationData: terrainImageUrl,
          bounds: model.terrain.bounds,
          elevationDecoder: getElevationDecoder(baseElevation, verticalScale),
          meshMaxError: 0.5 * verticalScale,
          color: TERRAIN_COLOR,
          opacity: TERRAIN_OPACITY,
          operation: 'terrain+draw',
          // Draw the network below the translucent surface: the terrain writes no depth.
          parameters: {depthWriteEnabled: false},
          loadOptions: {core: {worker: false}}
        })
      : null,
    new PolygonLayer<SubcatchmentDatum>({
      id: 'subcatchments',
      data: geometry.subcatchments,
      getPolygon: subcatchment => subcatchment.polygon as Position[],
      filled: true,
      stroked: true,
      getFillColor: subcatchment => {
        const runoff = geometry.subcatchmentRunoff[subcatchment.resultRow * periodCount + period];
        const fraction = Math.sqrt(runoff / (geometry.maximumRunoff || 1));
        return mixColors([255, 255, 255], [20, 120, 150], fraction, 40 + 150 * fraction);
      },
      getLineColor: [20, 90, 110, 120],
      lineWidthMinPixels: 1,
      pickable: true,
      updateTriggers: {getFillColor: resultTriggers},
      extensions: [new TerrainExtension()]
    }),
    new PathLayer<PipeDatum>({
      id: 'flow-path',
      data: getHighlightedPipes(geometry, highlightedEdgeIds),
      billboard: false,
      getPath: pipe =>
        pipe.path.map(
          ([longitude, latitude, elevation]): Position => [
            longitude,
            latitude,
            getHeight(elevation)
          ]
        ),
      getWidth: pipe => pipe.diameterMeters * PIPE_WIDTH_SCALE + HIGHLIGHT_EXTRA_WIDTH_METERS,
      widthUnits: 'meters',
      widthMinPixels: 6,
      getColor: HIGHLIGHT_COLOR,
      updateTriggers: {getPath: [verticalScale]}
    }),
    new PathLayer<PipeDatum>({
      id: 'pipes',
      data: geometry.pipes,
      billboard: false,
      getPath: pipe =>
        pipe.path.map(
          ([longitude, latitude, elevation]): Position => [
            longitude,
            latitude,
            getHeight(elevation)
          ]
        ),
      getWidth: pipe => pipe.diameterMeters,
      widthUnits: 'meters',
      widthScale: PIPE_WIDTH_SCALE,
      widthMinPixels: 2,
      getColor: pipe =>
        getCapacityColor(geometry.linkCapacity[pipe.resultRow * periodCount + period]),
      pickable: true,
      updateTriggers: {getPath: [verticalScale], getColor: resultTriggers}
    }),
    new ColumnLayer<NodeDatum>({
      id: 'nodes',
      data: geometry.nodes,
      diskResolution: 8,
      radius: NODE_RADIUS_METERS,
      extruded: true,
      getPosition: node => [...node.position, getHeight(node.invertMeters)],
      getElevation: node => (node.rimMeters - node.invertMeters) * verticalScale,
      getFillColor: node => {
        const depthFeet = geometry.nodeDepth[node.resultRow * periodCount + period];
        const fullDepthFeet = (node.rimMeters - node.invertMeters) / METERS_PER_FOOT;
        return mixColors([150, 160, 175], [30, 80, 200], depthFeet / (fullDepthFeet || 1));
      },
      pickable: true,
      updateTriggers: {
        getPosition: [verticalScale],
        getElevation: [verticalScale],
        getFillColor: resultTriggers
      }
    }),
    new ScatterplotLayer<NodeDatum>({
      id: 'flooding',
      data: getFloodingNodes(geometry, period),
      getPosition: node => [...node.position, getHeight(node.rimMeters) + 1],
      getRadius: node =>
        FLOOD_RING_METERS_PER_CFS * geometry.nodeFlooding[node.resultRow * periodCount + period],
      radiusMinPixels: 5,
      radiusMaxPixels: 40,
      filled: true,
      stroked: true,
      getFillColor: [230, 30, 30, 60],
      getLineColor: [230, 30, 30, 255],
      lineWidthMinPixels: 2,
      pickable: true,
      parameters: {depthCompare: 'always'},
      updateTriggers: {getPosition: [verticalScale], getRadius: resultTriggers}
    })
  ];
  return layers.filter((layer): layer is Layer => layer !== null);
}

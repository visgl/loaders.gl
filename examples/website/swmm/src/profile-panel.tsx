// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {useMemo, useState} from 'react';
import type {FlowPath} from './flow-path';
import {getNetworkGeometry} from './layers';
import type {SWMMModel} from './load-model';

/** Width of the profile plot in SVG units. */
const PLOT_WIDTH = 320;
/** Lowest height of the profile plot in SVG units. */
const MINIMUM_PLOT_HEIGHT = 60;
/** Highest height of the profile plot in SVG units. */
const MAXIMUM_PLOT_HEIGHT = 220;
/** Space around the plot for the labels, in SVG units. */
const PLOT_MARGIN = {left: 40, right: 8, top: 8, bottom: 18};
/** Default vertical exaggeration of the profile. */
const DEFAULT_PROFILE_SCALE = 20;

/** One station of the profile: a pipe end or a node, in feet. */
export type ProfileStation = {
  /** Distance from the start node along the path. */
  distance: number;
  /** Ground (rim) elevation. Undefined at a pipe end between two nodes. */
  ground?: number;
  /** Pipe invert elevation. */
  invert: number;
  /** Pipe crown elevation (invert plus the pipe height). */
  crown: number;
  /** Water surface elevation (node invert plus node depth). */
  water: number;
};

/** Properties of the profile panel. */
export type ProfilePanelProps = {
  /** Model with run results. */
  model: SWMMModel;
  /** The path to show. */
  flowPath: FlowPath;
  /** Reporting period of the water level. */
  period: number;
  /** Called when the user closes the panel. */
  onClose: () => void;
};

/** Reads a numeric column as a map from ID to value. */
function getValuesById(
  table: SWMMModel['nodes'],
  ids: string[],
  column: string
): Map<string, number> {
  const values = table.getChild(column)?.toArray() as ArrayLike<number>;
  return new Map(ids.map((id, row) => [id, Number(values[row]) || 0]));
}

/**
 * Returns the stations of the profile along a flow path, in feet.
 * Each link gives two stations, one at each end, so that drops at nodes show.
 * The water level of a pipe end is the water level of its node.
 */
export function getProfileStations(
  model: SWMMModel,
  flowPath: FlowPath,
  period: number
): ProfileStation[] {
  const geometry = getNetworkGeometry(model);
  const nodeIds = model.nodes.getChild('id')?.toArray() as string[];
  const invertElevations = getValuesById(model.nodes, nodeIds, 'invertElevation');
  const maximumDepths = getValuesById(model.nodes, nodeIds, 'maxDepth');
  const edgeIds = model.edges.getChild('id')?.toArray() as string[];
  const lengths = getValuesById(model.edges, edgeIds, 'length');
  const inletOffsets = getValuesById(model.edges, edgeIds, 'inletOffset');
  const outletOffsets = getValuesById(model.edges, edgeIds, 'outletOffset');
  const heights = getValuesById(model.edges, edgeIds, 'geom1');
  const resultRows = new Map(geometry.nodes.map(node => [node.id, node.resultRow]));

  /** Returns the water surface elevation of a node at the period. */
  const getWater = (nodeId: string) => {
    const resultRow = resultRows.get(nodeId);
    const depth =
      resultRow === undefined ? 0 : geometry.nodeDepth[resultRow * geometry.periodCount + period];
    return (invertElevations.get(nodeId) ?? 0) + depth;
  };
  /**
   * Returns the rim elevation of a node. An outfall has no maximum depth, so its rim is
   * unknown and the ground line skips it.
   */
  const getGround = (nodeId: string) => {
    const maximumDepth = maximumDepths.get(nodeId) ?? 0;
    return maximumDepth > 0 ? (invertElevations.get(nodeId) ?? 0) + maximumDepth : undefined;
  };

  const stations: ProfileStation[] = [];
  let distance = 0;
  flowPath.edgeIds.forEach((edgeId, index) => {
    const sourceId = flowPath.nodeIds[index];
    const targetId = flowPath.nodeIds[index + 1];
    const height = heights.get(edgeId) ?? 0;
    const startInvert = (invertElevations.get(sourceId) ?? 0) + (inletOffsets.get(edgeId) ?? 0);
    const endInvert = (invertElevations.get(targetId) ?? 0) + (outletOffsets.get(edgeId) ?? 0);
    stations.push({
      distance,
      ground: getGround(sourceId),
      invert: startInvert,
      crown: startInvert + height,
      water: Math.max(getWater(sourceId), startInvert)
    });
    distance += lengths.get(edgeId) ?? 0;
    stations.push({
      distance,
      ground: getGround(targetId),
      invert: endInvert,
      crown: endInvert + height,
      water: Math.max(getWater(targetId), endInvert)
    });
  });
  if (stations.length === 0 && flowPath.nodeIds.length > 0) {
    const nodeId = flowPath.nodeIds[0];
    const invert = invertElevations.get(nodeId) ?? 0;
    stations.push({
      distance: 0,
      ground: getGround(nodeId),
      invert,
      crown: invert,
      water: getWater(nodeId)
    });
  }
  return stations;
}

/** Returns an SVG polyline `points` value. */
function toPoints(points: [number, number][]): string {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

/**
 * A longitudinal profile of a flow path: ground (rim), pipe crown, pipe invert and water level
 * at the current period. The profile has its own vertical exaggeration.
 */
export function ProfilePanel({model, flowPath, period, onClose}: ProfilePanelProps) {
  const [profileScale, setProfileScale] = useState(DEFAULT_PROFILE_SCALE);
  const stations = useMemo(
    () => getProfileStations(model, flowPath, period),
    [model, flowPath, period]
  );

  const totalDistance = Math.max(stations[stations.length - 1]?.distance ?? 0, 1);
  const elevations = stations.flatMap(station => [
    station.invert,
    station.crown,
    station.water,
    station.ground ?? station.crown
  ]);
  const minimumElevation = Math.min(...elevations);
  const maximumElevation = Math.max(...elevations);
  const elevationRange = Math.max(maximumElevation - minimumElevation, 1);

  // Same units on both axes, then the vertical axis is multiplied by the profile scale.
  const unitsPerFoot = PLOT_WIDTH / totalDistance;
  const plotHeight = Math.min(
    Math.max(elevationRange * unitsPerFoot * profileScale, MINIMUM_PLOT_HEIGHT),
    MAXIMUM_PLOT_HEIGHT
  );
  const verticalUnitsPerFoot = plotHeight / elevationRange;
  const getX = (distance: number) => PLOT_MARGIN.left + distance * unitsPerFoot;
  const getY = (elevation: number) =>
    PLOT_MARGIN.top + (maximumElevation - elevation) * verticalUnitsPerFoot;
  const width = PLOT_MARGIN.left + PLOT_WIDTH + PLOT_MARGIN.right;
  const height = PLOT_MARGIN.top + plotHeight + PLOT_MARGIN.bottom;

  const line = (getValue: (station: ProfileStation) => number | undefined) =>
    toPoints(
      stations
        .filter(station => getValue(station) !== undefined)
        .map(station => [getX(station.distance), getY(getValue(station)!)])
    );
  const waterArea = toPoints([
    ...stations.map((station): [number, number] => [getX(station.distance), getY(station.water)]),
    ...stations
      .slice()
      .reverse()
      .map((station): [number, number] => [getX(station.distance), getY(station.invert)])
  ]);
  const start = flowPath.nodeIds[0];
  const end = flowPath.nodeIds[flowPath.nodeIds.length - 1];

  return (
    <section className="swmm-profile" aria-label="Flow path profile" data-testid="profile-panel">
      <div className="swmm-profile-header">
        <strong>
          Profile {start} → {end}
        </strong>
        <button type="button" aria-label="Close profile" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="swmm-profile-summary" data-testid="profile-summary">
        {flowPath.edgeIds.length} pipes · {Math.round(totalDistance).toLocaleString()} ft
      </div>
      <svg
        className="swmm-profile-plot"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Ground, crown, invert and water level along the flow path"
      >
        <polygon points={waterArea} className="swmm-profile-water" />
        <polyline points={line(station => station.ground)} className="swmm-profile-ground" />
        <polyline points={line(station => station.crown)} className="swmm-profile-crown" />
        <polyline points={line(station => station.invert)} className="swmm-profile-invert" />
        <polyline points={line(station => station.water)} className="swmm-profile-water-line" />
        <text x={PLOT_MARGIN.left - 4} y={getY(maximumElevation) + 4} textAnchor="end">
          {Math.round(maximumElevation)}
        </text>
        <text x={PLOT_MARGIN.left - 4} y={getY(minimumElevation)} textAnchor="end">
          {Math.round(minimumElevation)}
        </text>
        <text x={getX(0)} y={height - 4}>
          0 ft
        </text>
        <text x={getX(totalDistance)} y={height - 4} textAnchor="end">
          {Math.round(totalDistance).toLocaleString()} ft
        </text>
      </svg>
      <div className="swmm-profile-legend">
        <span className="ground">Ground</span> <span className="crown">Crown</span>{' '}
        <span className="invert">Invert</span> <span className="water">Water</span> (ft)
      </div>
      <label htmlFor="swmm-profile-scale">Profile vertical scale ×{profileScale}</label>
      <input
        id="swmm-profile-scale"
        type="range"
        min={1}
        max={100}
        step={1}
        value={profileScale}
        onChange={event => setProfileScale(Number(event.target.value))}
      />
    </section>
  );
}

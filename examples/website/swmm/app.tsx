// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {PickingInfo} from '@deck.gl/core';
import {DeckGL, Html} from '@deck.gl/react';
import {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {
  getCapacityColor,
  getFloodingNodes,
  getLayers,
  getNetworkGeometry,
  type NodeDatum,
  type PipeDatum,
  type SubcatchmentDatum
} from './src/layers';
import {
  getPeakFloodingPeriod,
  getRainfall,
  loadModel,
  SCENARIOS,
  type ScenarioName,
  type SWMMModel
} from './src/load-model';
import {type FlowPath, getFlowPath} from './src/flow-path';
import {ProfilePanel} from './src/profile-panel';
import {getTerrainImageUrl} from './src/terrain-image';
import {TimeControl} from './src/time-control';
import './style.css';
import {createOpenFreeMapBasemap, OpenFreeMapAttribution} from '../shared/openfreemap-basemap';

/**
 * Folder of the example data files (`.inp`, `.out`, `terrain.png`, `terrain.json`) in the
 * visgl/deck.gl-data repository. The website and the standalone app use the same constant.
 */
export const DATA_BASE_URL =
  'https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/swmm/sioux-falls/';
/** OpenFreeMap style for the basemap and attribution. */
const BASEMAP_STYLE = 'deck-light';
/** Highest camera pitch, in degrees. */
const MAX_PITCH = 85;
/** Initial 3D view of the Sioux Falls sub-network. */
const INITIAL_VIEW_STATE = {
  longitude: -96.7312,
  latitude: 43.5205,
  zoom: 14.6,
  pitch: 55,
  bearing: -25,
  maxPitch: MAX_PITCH
};
/** Default multiplier for heights. */
const DEFAULT_VERTICAL_SCALE = 5;
/**
 * Time after the last vertical-scale input before the layers use the new scale, in milliseconds.
 * Each new scale meshes the terrain again, so the layers do not follow every slider step.
 */
const VERTICAL_SCALE_DELAY_MILLISECONDS = 250;
/** Note on the limits of the model. */
const MODEL_NOTE =
  'Illustrative model built from City of Sioux Falls open data (CC BY 4.0), USGS 3DEP and NOAA Atlas 14. Some inverts are estimated. Not an engineering model.';

/** Properties of the example application. */
export type AppProps = {
  /** URL of the folder that holds the example data files. */
  baseUrl?: string;
};

/** A loaded model, or the state of the request for it. */
type ModelState = {
  /** The loaded model. */
  model?: SWMMModel;
  /** Error message of the latest request. */
  error?: string;
};

/** Returns the tooltip text of a picked object. */
function getTooltipText(model: SWMMModel, period: number, info: PickingInfo): string | null {
  const geometry = getNetworkGeometry(model);
  const index = (row: number) => row * geometry.periodCount + period;
  switch (info.layer?.id) {
    case 'pipes': {
      const pipe = info.object as PipeDatum;
      const capacity = geometry.linkCapacity[index(pipe.resultRow)];
      const flow = geometry.linkFlow[index(pipe.resultRow)];
      return `Conduit ${pipe.id}\nFlow ${flow.toFixed(2)} cfs\nFull ${(capacity * 100).toFixed(0)}%`;
    }
    case 'nodes':
    case 'flooding': {
      const node = info.object as NodeDatum;
      const depth = geometry.nodeDepth[index(node.resultRow)];
      const flooding = geometry.nodeFlooding[index(node.resultRow)];
      const kind = node.outfallType ? `${node.kind} (${node.outfallType})` : node.kind;
      return `Node ${node.id}, ${kind}\nDepth ${depth.toFixed(2)} ft\nFlooding ${flooding.toFixed(2)} cfs`;
    }
    case 'subcatchments': {
      const subcatchment = info.object as SubcatchmentDatum;
      const runoff = geometry.subcatchmentRunoff[index(subcatchment.resultRow)];
      return `Subcatchment ${subcatchment.id}\nRunoff ${runoff.toFixed(2)} cfs`;
    }
    default:
      return null;
  }
}

/** The SWMM stormwater example: a 3D network on terrain with a time slider. */
export default function App({baseUrl = DATA_BASE_URL}: AppProps) {
  const basemap = useMemo(() => createOpenFreeMapBasemap(BASEMAP_STYLE), []);
  const [scenario, setScenario] = useState<ScenarioName>('2yr');
  const [modelState, setModelState] = useState<ModelState>({});
  const [period, setPeriod] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [verticalScale, setVerticalScale] = useState(DEFAULT_VERTICAL_SCALE);
  const [verticalScaleInput, setVerticalScaleInput] = useState(DEFAULT_VERTICAL_SCALE);
  const [terrainImageUrl, setTerrainImageUrl] = useState<string>();
  const [terrainError, setTerrainError] = useState<string>();
  const [flowPath, setFlowPath] = useState<FlowPath>();

  useEffect(() => {
    let cancelled = false;
    const directoryUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    getTerrainImageUrl(`${directoryUrl}terrain.png`).then(
      url => {
        if (!cancelled) setTerrainImageUrl(url);
      },
      error => {
        if (!cancelled) setTerrainError(error instanceof Error ? error.message : String(error));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [baseUrl]);

  useEffect(() => {
    let cancelled = false;
    setModelState(previous => ({model: previous.model}));
    loadModel(baseUrl, scenario).then(
      model => {
        if (!cancelled) setModelState({model});
      },
      error => {
        if (!cancelled) {
          setModelState({error: error instanceof Error ? error.message : String(error)});
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [baseUrl, scenario]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setVerticalScale(verticalScaleInput),
      VERTICAL_SCALE_DELAY_MILLISECONDS
    );
    return () => window.clearTimeout(timer);
  }, [verticalScaleInput]);

  const {model, error} = modelState;
  const shownPeriod = model ? Math.min(period, model.times.length - 1) : 0;
  const loading = !error && model?.scenario !== scenario;
  const rainfall = useMemo(() => (model ? getRainfall(model) : new Float32Array()), [model]);
  const peakPeriod = useMemo(() => (model ? getPeakFloodingPeriod(model) : 0), [model]);
  const floodingNodeCount = useMemo(
    () => (model ? getFloodingNodes(getNetworkGeometry(model), shownPeriod).length : 0),
    [model, shownPeriod]
  );
  const layers = useMemo(
    () =>
      model
        ? getLayers(model, {
            period: shownPeriod,
            verticalScale,
            terrainImageUrl,
            highlightedEdgeIds: flowPath?.edgeIds
          })
        : [],
    [model, shownPeriod, verticalScale, terrainImageUrl, flowPath]
  );

  /** Shows the flow path from a clicked pipe (its upstream node) or node. */
  const handleClick = (info: PickingInfo) => {
    if (!model || !info.object) {
      return;
    }
    if (info.layer?.id === 'pipes') {
      setFlowPath(getFlowPath(model, (info.object as PipeDatum).sourceId));
    } else if (info.layer?.id === 'nodes' || info.layer?.id === 'flooding') {
      setFlowPath(getFlowPath(model, (info.object as NodeDatum).id));
    }
  };

  return (
    <div className="swmm-map">
      <DeckGL
        // The @tangram.gl/basemap-layers 10.0.0-alpha.4 line shader exceeds WebGPU's 16 vertex outputs
        // at this zoom and blanks the canvas; return to WebGPU once tangram.gl fixes it (visgl/loaders.gl#4856)
        deviceProps={{type: 'webgl'}}
        controller
        initialViewState={INITIAL_VIEW_STATE}
        layers={[basemap, ...layers]}
        pickingRadius={6}
        onClick={handleClick}
        getTooltip={info =>
          model && info.object ? getTooltipText(model, shownPeriod, info) : null
        }
      >
        <Html>
          <OpenFreeMapAttribution style={BASEMAP_STYLE} />
        </Html>
      </DeckGL>
      {model && flowPath && (
        <ProfilePanel
          model={model}
          flowPath={flowPath}
          period={shownPeriod}
          onClose={() => setFlowPath(undefined)}
        />
      )}
      <aside className="swmm-panel" aria-label="Stormwater model">
        <h2>Sioux Falls stormwater</h2>
        <p className="swmm-note" data-testid="model-note">
          {MODEL_NOTE}
        </p>
        <label htmlFor="swmm-scenario">Scenario</label>
        <select
          id="swmm-scenario"
          value={scenario}
          onChange={event => {
            setScenario(event.target.value as ScenarioName);
            // Scenarios can have different period counts: start at the first period.
            setPeriod(0);
            setPlaying(false);
          }}
        >
          {SCENARIOS.map(option => (
            <option key={option.name} value={option.name}>
              {option.label}
            </option>
          ))}
        </select>
        <label htmlFor="swmm-vertical-scale">Vertical scale ×{verticalScaleInput}</label>
        <input
          id="swmm-vertical-scale"
          type="range"
          min={1}
          max={20}
          step={1}
          value={verticalScaleInput}
          onChange={event => setVerticalScaleInput(Number(event.target.value))}
        />
        {model && (
          <TimeControl
            times={model.times}
            rainfall={rainfall}
            period={shownPeriod}
            peakPeriod={peakPeriod}
            playing={playing}
            onPeriodChange={setPeriod}
            onPlayingChange={setPlaying}
          />
        )}
        <div className="swmm-legend">
          <span>Pipe full</span>
          <span
            className="swmm-legend-ramp"
            style={{
              background: `linear-gradient(to right, rgb(${getCapacityColor(0).slice(0, 3).join(',')}), rgb(${getCapacityColor(1).slice(0, 3).join(',')}))`
            }}
          />
          <span>0–100%</span>
        </div>
        {model && (
          <p data-testid="flooding-count">
            {floodingNodeCount} of {model.nodes.numRows} nodes flooding
          </p>
        )}
        <p className="swmm-legend-text">Click a pipe or a node to see its flow path profile.</p>
        <p className="swmm-legend-text">
          <span className="swmm-flood-swatch" /> Flooding node (ring size = flow)
        </p>
        <div aria-live="polite">
          {loading && <p>Loading model…</p>}
          {error && <p className="swmm-error">{error}</p>}
          {terrainError && <p className="swmm-error">Terrain: {terrainError}</p>}
        </div>
        <p className="swmm-attribution">
          Stormwater data:{' '}
          <a href="https://gis.siouxfalls.gov/arcgis/rest/services/Data/Storm/MapServer">
            City of Sioux Falls
          </a>
          , <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Elevation:{' '}
          <a href="https://www.usgs.gov/3d-elevation-program">USGS 3DEP</a>. Rainfall:{' '}
          <a href="https://hdsc.nws.noaa.gov/pfds/">NOAA Atlas 14</a>. Simulation:{' '}
          <a href="https://www.epa.gov/water-research/storm-water-management-model-swmm">
            EPA SWMM
          </a>
          .
        </p>
      </aside>
    </div>
  );
}

/** Mounts the standalone Vite example. */
export function renderToDOM(container: HTMLElement) {
  // `?data=data/` loads the files that `scripts/package_data.py` writes to the local `data/` folder.
  const baseUrl = new URLSearchParams(window.location.search).get('data') ?? DATA_BASE_URL;
  createRoot(container).render(<App baseUrl={baseUrl} />);
}

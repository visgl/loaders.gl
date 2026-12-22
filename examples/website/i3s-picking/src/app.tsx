import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';

import Map from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import {DeckGL, Html} from '@deck.gl/react';
import {ViewState, MapController, FlyToInterpolator, PickingInfo} from '@deck.gl/core';
import {SourceLayer} from '@deck.gl-community/layers/source-layers';

import {COORDINATE_SYSTEM, loadFeatureAttributes} from '@loaders.gl/tiles-3d/api';
import {I3SLoader} from '@loaders.gl/tiles-3d/i3s';
import {Tileset3D} from '@loaders.gl/tiles-3d/tileset';
import {ControlPanel} from './components/control-panel';
import AttributesPanel from './components/attributes-panel';
import {createDeckFullscreenWidget, createDeckStatsWidget} from '../../shared/create-deck-stats-widget';

maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

export const EXAMPLES = {
  'San Francisco': {
    name: 'San Francisco',
    url: 'https://tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/arcgis/rest/services/SanFrancisco_Bldgs/SceneServer/layers/0'
  },
  'New York': {
    name: 'New York',
    url: 'https://tiles.arcgis.com/tiles/P3ePLMYs2RVChkJx/arcgis/rest/services/Buildings_NewYork_17/SceneServer/layers/0'
  },
  'Montreal': {
    name: 'Montreal',
    url: 'https://tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/arcgis/rest/services/Montreal/SceneServer/layers/0'
  }
};

export const TRANSITION_DURAITON = 4000;

const MAP_CONTROLLER = {
  type: MapController,
  maxPitch: 60,
  inertia: true,
  scrollZoom: {speed: 0.01, smooth: true},
  touchRotate: true,
  dragMode: false
};

const INITIAL_VIEW_STATE = {
  longitude: -120,
  latitude: 34,
  pitch: 45,
  maxPitch: 90,
  bearing: 0,
  minZoom: 2,
  maxZoom: 30,
  zoom: 14.5
};

export default function App() {
  const tileSets: string[] = Object.keys(EXAMPLES);
  const [tilesetSelected, setTilesetSelected] = useState<string>(EXAMPLES['San Francisco'].url);
  const [viewState, setViewState] = useState<ViewState>(INITIAL_VIEW_STATE);
  const [highlightedObjectIndex, setHighlightedObjectIndex] = useState<number>(-1);
  const [attributesObject, setAttributesObject] = useState(null);
  const widgets = useMemo(
    () => [createDeckFullscreenWidget('i3s-picking-fullscreen'), createDeckStatsWidget('i3s-picking-stats')],
    []
  );

  function onSelectTilesetHandler(item: string) {
    setTilesetSelected(EXAMPLES[item]?.url);
  }

  function onTilesetLoadHandler(tileset: Tileset3D) {
    const {zoom, cartographicCenter} = tileset;
    const [longitude, latitude] = cartographicCenter || [];
    const newViewState = {
      ...INITIAL_VIEW_STATE,
      zoom: zoom + 2,
      longitude,
      latitude,
      transitionDuration: TRANSITION_DURAITON,
      transitionInterpolator: new FlyToInterpolator()
    };
    setViewState(newViewState);
    handleCloseAttributesPanel();
  }

  function handleCloseAttributesPanel() {
    setHighlightedObjectIndex(-1);
    setAttributesObject(null);
  }

  function onClickHandler(info: PickingInfo) {
    if (!info.object || info.index < 0 || !info.layer) {
      setAttributesObject({});
      handleCloseAttributesPanel();
      return;
    }
    setHighlightedObjectIndex(info.index);
    loadFeatureAttributes(info.object, info.index).then((result) => {
      setAttributesObject(result);
    });
  }

  function renderLayers() {
    const loadOptions = {i3s: {coordinateSystem: COORDINATE_SYSTEM.LNGLAT_OFFSETS}};
    const layers = new SourceLayer({
      data: tilesetSelected,
      loaders: [I3SLoader],
      onTilesetLoad: onTilesetLoadHandler,
      loadOptions,
      pickable: true,
      highlightedObjectIndex
    });
    return layers;
  }

  function renderAttributesPanel() {
    const title = attributesObject?.NAME || attributesObject?.OBJECTID;
    return (
      <AttributesPanel
        title={title}
        attributesObject={attributesObject}
        handleClosePanel={handleCloseAttributesPanel}
      />
    );
  }

  return (
    <div style={{position: 'relative', height: '100%'}}>
      <DeckGL
        initialViewState={viewState}
        layers={[renderLayers()]}
        controller={MAP_CONTROLLER}
        widgets={widgets}
        onClick={onClickHandler}
      >
        <Html behind>
          {(mapViewState) => (
            <Map
              {...mapViewState}
              reuseMaps
              mapLib={maplibregl}
              mapStyle={'https://loaders.gl/mapstyle/deck-dark.json'}
              preventStyleDiffing
              canvasContextAttributes={{preserveDrawingBuffer: true}}
              interactive={false}
            />
          )}
        </Html>
      </DeckGL>
      <ControlPanel tileSets={tileSets} onSelectTileset={onSelectTilesetHandler} />
      {highlightedObjectIndex > -1 && renderAttributesPanel()}
    </div>
  );
}

export function renderToDOM(container) {
  createRoot(container).render(<App />);
}

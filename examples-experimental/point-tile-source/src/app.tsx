import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';

import {Map} from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

import {DeckGL, Html} from '@deck.gl/react';
import {MapViewState} from '@deck.gl/core';
import {PotreeLoader} from '@loaders.gl/tiles-3d/potree/bundled';

import {PointTileSourceLayer} from './point-tile-source-layer';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

export const TRANSITION_DURAITON = 4000;

const INITIAL_VIEW_STATE = {
  longitude: 5.9822,
  latitude: 51.805,
  pitch: 0,
  maxPitch: 90,
  bearing: 0,
  minZoom: 2,
  maxZoom: 30,
  zoom: 15
};

export default function App() {
  const [viewState] = useState<MapViewState>(INITIAL_VIEW_STATE);

  function renderLayers() {
    const layers = new PointTileSourceLayer({
      data: 'https://raw.githubusercontent.com/visgl/deck.gl-data/refs/heads/master/formats/potree/1.8/3dm_32_291_5744_1_nw-converted',
      pointSize: 1,
      source: PotreeLoader
    });
    return [layers];
  }

  return (
    <div style={{position: 'relative', height: '100%'}}>
      <DeckGL
        // Point cloud tiles carry 3-byte RGB colors, which deck.gl cannot upload on WebGPU yet
        deviceProps={{type: 'webgl'}}
        initialViewState={viewState}
        layers={renderLayers()}
        controller={true}
      >
        <Html behind>
          {(mapViewState) => (
            <Map
              {...mapViewState}
              reuseMaps
              mapLib={maplibregl}
              mapStyle={'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'}
              canvasContextAttributes={{preserveDrawingBuffer: true}}
              interactive={false}
            />
          )}
        </Html>
      </DeckGL>
    </div>
  );
}

export function renderToDOM(container) {
  createRoot(container).render(<App />);
}

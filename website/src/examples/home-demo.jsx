import React, {useEffect, useMemo, useState} from 'react';

import Map from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

import {DeckGL, Html} from '@deck.gl/react';
import {FullscreenWidget} from '@deck.gl/widgets';
import '@deck.gl/widgets/stylesheet.css';

import {createHomeDemoLayer} from './home-demo-layer';

maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

const INITIAL_VIEW_STATE = {
  transitionDuration: 0,
  longitude: -122.401,
  latitude: 37.796,
  pitch: 40,
  bearing: 0,
  zoom: 16.5
};

export default function App() {
  const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
  const layers = useMemo(() => [createHomeDemoLayer()], []);
  const widgets = useMemo(() => [new FullscreenWidget({id: 'home-demo-fullscreen'})], []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      return undefined;
    }

    const startedAt = performance.now();
    let animationFrame = 0;
    const updateView = (time) => {
      const phase = ((time - startedAt) / 32000) * Math.PI * 2;
      setViewState({
        ...INITIAL_VIEW_STATE,
        longitude: INITIAL_VIEW_STATE.longitude + Math.sin(phase) * 0.0012,
        bearing: Math.sin(phase) * 2.4
      });
      animationFrame = requestAnimationFrame(updateView);
    };

    animationFrame = requestAnimationFrame(updateView);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  return (
    <div style={{position: 'relative', height: '100%'}}>
      <DeckGL
        viewState={viewState}
        layers={layers}
        controller={false}
        widgets={widgets}
      >
        <Html behind>
          {(mapViewState) => (
            <Map
              {...mapViewState}
              reuseMaps
              mapLib={maplibregl}
              mapStyle={'https://loaders.gl/mapstyle/deck-light.json'}
              preventStyleDiffing
              canvasContextAttributes={{preserveDrawingBuffer: true}}
              interactive={false}
            />
          )}
        </Html>
      </DeckGL>
    </div>
  );
}

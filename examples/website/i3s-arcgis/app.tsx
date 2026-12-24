// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import type SceneView from '@arcgis/core/views/SceneView.js';
import {SourceLayer} from '@deck.gl-community/layers/source-layers';
import {I3SLoader} from '@loaders.gl/tiles-3d/i3s';

/** I3S layer of San Francisco buildings, served by ArcGIS Online. */
const TILESET_URL =
  'https://tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/arcgis/rest/services/SanFrancisco_Bldgs/SceneServer/layers/0';

/** Style of the status message shown while the scene loads or after it fails. */
const MESSAGE_STYLE: React.CSSProperties = {
  position: 'absolute',
  top: 16,
  left: 16,
  padding: '8px 12px',
  borderRadius: 4,
  background: 'rgba(255, 255, 255, 0.9)',
  font: '14px sans-serif'
};

/** Returns the I3S layer URL from the `url` query parameter, or the San Francisco buildings. */
function getTilesetUrl(): string {
  return new URLSearchParams(window.location.search).get('url') || TILESET_URL;
}

/** The deck.gl renderer attached to the ArcGIS scene. */
type ArcGISDeckRenderer = {
  /** Releases the deck.gl resources created on the scene's WebGL context. */
  dispose(): void;
};

/** Draws an I3S layer with deck.gl inside an ArcGIS SceneView. */
export default function App(): React.ReactElement {
  const containerReference = useRef<HTMLDivElement | null>(null);
  const [message, setMessage] = useState<string | null>('Loading the ArcGIS scene…');

  useEffect(() => {
    let disposed = false;
    let view: SceneView | null = null;
    let renderer: ArcGISDeckRenderer | null = null;
    let stylesheet: HTMLLinkElement | null = null;

    /** Loads the ArcGIS SDK after mount, so server rendering never initializes it. */
    async function initializeScene() {
      try {
        const [mapModule, sceneViewModule, configModule, deckModule] = await Promise.all([
          import('@arcgis/core/Map.js'),
          import('@arcgis/core/views/SceneView.js'),
          import('@arcgis/core/config.js'),
          import('@deck.gl/arcgis')
        ]);
        const container = containerReference.current;
        if (disposed || !container) return;
        // The ArcGIS theme restyles `:root`, so link it only while the scene is mounted.
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `${configModule.default.assetsPath}/esri/themes/light/main.css`;
        document.head.appendChild(link);
        stylesheet = link;

        view = new sceneViewModule.default({
          container,
          qualityProfile: 'high',
          map: new mapModule.default({basemap: 'dark-gray-vector'}),
          environment: {atmosphereEnabled: false},
          camera: {position: {x: -122.4, y: 37.78, z: 3000}, heading: 0, tilt: 25},
          // DeckRenderer supports only local scenes.
          viewingMode: 'local'
        });
        // DeckRenderer adds itself to the view as an ArcGIS RenderNode.
        renderer = new deckModule.DeckRenderer(view, {
          // ArcGIS draws render nodes with depth writes off, so the depth clear of deck.gl's
          // framebuffer has no effect and buildings fail the depth test once the camera moves.
          // Turn depth writes on before deck.gl clears its framebuffer (visgl/deck.gl#11858).
          onBeforeRender: ({device}: {device: {gl?: WebGL2RenderingContext}}) =>
            device.gl?.depthMask(true),
          layers: [
            new SourceLayer({
              id: 'i3s-layer',
              data: getTilesetUrl(),
              loaders: [I3SLoader],
              // Tile3DSourceLayer reads `loadOptions.core`, and deck.gl's default `loadOptions` is null
              // (visgl/deck.gl-community#1190).
              loadOptions: {}
            })
          ]
        });
        await view.when();
        if (!disposed) setMessage(null);
      } catch (error) {
        if (disposed) return;
        const failure = error instanceof Error ? error : new Error(String(error));
        setMessage(`Unable to load the ArcGIS scene: ${failure.message}`);
      }
    }

    initializeScene();
    return () => {
      disposed = true;
      renderer?.dispose();
      view?.destroy();
      stylesheet?.remove();
    };
  }, []);

  return (
    <div style={{position: 'relative', width: '100%', height: '100%'}}>
      <div ref={containerReference} style={{width: '100%', height: '100%'}} />
      {message && <div style={MESSAGE_STYLE}>{message}</div>}
    </div>
  );
}

/** Mounts the example in a standalone page. */
export function renderToDOM(container: HTMLElement): void {
  createRoot(container).render(<App />);
}

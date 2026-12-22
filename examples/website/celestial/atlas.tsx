// SPDX-License-Identifier: MIT
import {useRef, useState, type ReactNode} from 'react';
import {formatDistance, type SkyObject} from './catalog';
import {ObjectTooltip} from './object-tooltip';
import {AtlasControls} from './atlas-controls';
import {useAtlas} from './use-atlas';
import {useAtlasLayers} from './atlas-layers';
import {GalacticAxis} from './galactic-axis';
import {ATLAS_PROJECTION} from './gaia-hats-stars';
import {DeckGL, Html, useDeck, useProjection} from '@deck.gl/react';
import {OrbitView, type Deck, type Viewport, type OrbitViewState} from '@deck.gl/core';
import {createPortal} from 'react-dom';
import {LoadingStatus} from './loading-status';
import {createZoomWidget} from './zoom-widget';
import {Density} from './density';
const VIEW = new OrbitView({id: 'orbit', ...ATLAS_PROJECTION});
/** Explore four measured catalogs at a common physical scale and inspect survey imagery. */
export function Atlas({controls, assetPath}: {controls?: HTMLElement; assetPath: string}) {
  const deckRef = useRef<Deck<OrbitView>>(null);
  const [zoomWidget] = useState(() => createZoomWidget(VIEW.id));

  const state = useAtlas(assetPath);
  const layers = useAtlasLayers(state);
  const {mapRef, overview, showAxis, loadingMessage, waitingForImage} = state;
  const {density, view, setView, stopMotion, approach, hover, setHover, selection, setSelection} =
    state.camera;
  return (
    <>
      <div
        className="celestial-map"
        onPointerDownCapture={stopMotion}
        onDoubleClickCapture={async (event) => {
          if (
            event.target instanceof Element &&
            event.target.closest('button, a, input, [role=dialog]')
          )
            return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const hit = await deckRef.current?.pickObjectAsync({
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top,
            radius: 5
          });
          if (hit?.object) approach(hit.object as SkyObject);
        }}
        ref={mapRef}
        onPointerLeave={() => setHover(undefined)}
      >
        <DeckGL
          ref={deckRef}
          // StarLayer shades stars in GLSL and fades them with attribute transitions, which need WebGL2
          deviceProps={{type: 'webgl'}}
          views={VIEW}
          widgets={[zoomWidget]}
          viewState={view}
          controller={{doubleClickZoom: false}}
          onViewStateChange={({viewState}) => {
            stopMotion();
            setHover(undefined);
            setView(viewState as OrbitViewState);
          }}
          layers={layers}
          onClick={({object}) => {
            if (!object) setSelection(undefined);
          }}
          pickingRadius={5}
          onHover={({object, x, y}) => setHover(object ? {object, x, y} : undefined)}
        >
          <Html pointerEvents="none">
            <AtlasOverlay>
              {(viewport) => (
                <>
                  {showAxis && <GalacticAxis viewport={viewport} />}
                  {selection &&
                    mapRef.current &&
                    createPortal(
                      <ObjectTooltip
                        closeUp={view.zoom >= 2}
                        viewport={viewport}
                        selection={selection}
                        onClose={() => setSelection(undefined)}
                      />,
                      mapRef.current
                    )}
                </>
              )}
            </AtlasOverlay>
          </Html>
        </DeckGL>
        {hover && !selection && mapRef.current && (
          <div
            role="tooltip"
            className="celestial-hover-tooltip"
            style={{
              left: Math.max(4, Math.min(hover.x + 12, mapRef.current.clientWidth - 194)),
              top: hover.y > 80 ? hover.y - 74 : hover.y + 12
            }}
          >
            <strong>{hover.object.name}</strong>
            <br />
            {formatDistance(hover.object.distance)}
            {hover.object.massSolar && ` · ${hover.object.massSolar.toFixed(1)} M☉`}
            {hover.object.catalog === 'stars' && (
              <>
                <br />G {hover.object.apparentG?.toFixed(2)} · BP−RP{' '}
                {hover.object.bpRp?.toFixed(2) ?? 'unavailable'}
              </>
            )}
          </div>
        )}
        {(loadingMessage || waitingForImage) && (
          <div className="celestial-map-status">
            <LoadingStatus
              progress={
                state.liveGaia && state.stream.hatsLoading ? state.stream.progress : undefined
              }
              unit="sectors"
            >
              {loadingMessage || 'Loading DSS2 imagery…'}
            </LoadingStatus>
          </div>
        )}
        {density && <Density edgeOn={density === 'Edge-on'} stars={overview} />}
        <div hidden={Boolean(density)} className="celestial-scale">
          <div />
          {formatDistance(100 / 2 ** view.zoom)}
        </div>
      </div>
      {controls && createPortal(<AtlasControls state={state} />, controls)}
    </>
  );
}

/** Renders overlay content with the atlas view's viewport, again whenever the camera changes. */
function AtlasOverlay({children}: {children: (viewport: Viewport) => ReactNode}) {
  const deck = useDeck();
  /** The projection changes with each new viewport, so it re-renders this component. */
  const projection = useProjection();
  const viewport = projection && deck?.getViewports()[0];
  return viewport ? <>{children(viewport)}</> : null;
}

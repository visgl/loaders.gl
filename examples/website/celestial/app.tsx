// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import {BoxPanelContainer, CustomPanel, PanelManager, TabbedPanel} from '@deck.gl-community/panels';
import {DeckGL} from '@deck.gl/react/legacy';
import {OrbitView, type Layer, type Viewport, type OrbitViewState} from '@deck.gl/core';
import {IconLayer, ScatterplotLayer} from '@deck.gl/layers';
import {
  CATALOGS,
  loadCatalog,
  formatDistance,
  getEquatorialPosition,
  type Catalog,
  type SkyObject
} from './catalog';
import {Survey} from './survey';
import {createPortal} from 'react-dom';
import {createModelAtlas, getModelName, getModelSize} from './models';
import {GalacticAxis, GALACTIC_CENTER} from './galactic-axis';
import {getStarColor, getStarSize, type BrightnessMode} from './photometry';
import {
  GAIA_REGIONS,
  readGaiaStarSector,
  selectGaiaSectors,
  type GaiaStarSector
} from './gaia-hats-stars';
import {GaiaHatsSource} from './gaia-hats';
import {GaiaSky} from './gaia-sky';
import {LoadingStatus} from './loading-status';
import {createZoomWidget} from './zoom-widget';
import './styles.css';

// Move the orthographic eye back so rotating through the 20 pc sample keeps foreground stars in view.
const VIEW = new OrbitView({id: 'orbit', orbitAxis: 'Z', orthographic: true, fovy: 1});
const HOME: OrbitViewState = {
  target: [0, 0, 0],
  rotationX: 18,
  rotationOrbit: 20,
  zoom: 3.5,
  minZoom: -18,
  maxZoom: 8
};
const KEYS = Object.keys(CATALOGS) as Catalog[];
const STOPS = [
  {label: 'Nearby stars', zoom: 3.5},
  {label: 'Stellar systems', zoom: -2.5},
  {label: 'Local Group', zoom: -12},
  {label: 'Nearby galaxies', zoom: -15.5}
];

/** Pin the interactive tooltip to the projected catalog position and keep its controls on-screen. */
function ObjectTooltip({
  selection,
  viewport,
  portrait,
  onClose
}: {
  selection: SkyObject;
  viewport: Viewport;
  portrait?: string;
  onClose: () => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const element = cardRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [x, y] = viewport.project(selection.position);
  const onScreen = x >= 0 && x <= viewport.width && y >= 0 && y <= viewport.height;
  const width = Math.min(210, viewport.width - 12);
  const left = Math.max(
    6,
    Math.min(viewport.width - width - 6, x + 14 + width < viewport.width ? x + 14 : x - 14 - width)
  );
  const top = Math.max(6, Math.min(viewport.height - height - 6, y - 20));
  return (
    <section
      ref={cardRef}
      className="celestial-detail"
      aria-label="Selected object"
      role="dialog"
      style={{left, top, width, visibility: onScreen ? 'visible' : 'hidden'}}
    >
      <button className="celestial-close" aria-label="Close selection" onClick={onClose}>
        ×
      </button>
      <h3>{selection.name}</h3>
      <p>
        {selection.classification}
        <br />
        {formatDistance(selection.distance)} from the Sun
      </p>
      {(selection.catalog === 'holes' || selection.catalog === 'planets') && (
        <figure className="celestial-portrait">
          <img
            src={portrait}
            alt={
              selection.catalog === 'holes'
                ? 'Illustrative black hole with a lensed accretion disk'
                : 'Illustrative gas giant'
            }
          />
          <figcaption>
            {selection.massSolar
              ? `Estimated mass · ${selection.massSolar.toFixed(1)} M☉`
              : 'Illustrative model'}
          </figcaption>
        </figure>
      )}
      {selection.catalog === 'stars' && (
        <p>
          Apparent G {selection.apparentG?.toFixed(2)} mag
          <br />
          Absolute G {selection.absoluteG?.toFixed(2)} mag
          <br />
          BP−RP {selection.bpRp === undefined ? 'unavailable' : selection.bpRp.toFixed(2) + ' mag'}
        </p>
      )}
      <Survey key={selection.name} object={selection} />
    </section>
  );
}

/** Explore four measured catalogs at a common physical scale and inspect survey imagery. */
function CelestialExplorer({controls}: {controls?: HTMLElement}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [catalogs, setCatalogs] = useState<Partial<Record<Catalog, SkyObject[]>>>({});
  const [visible, setVisible] = useState<Record<Catalog, boolean>>({
    stars: true,
    planets: true,
    holes: true,
    galaxies: true
  });
  const [atlas] = useState(createModelAtlas);
  const [brightness, setBrightness] = useState<BrightnessMode>('absolute');
  const [showAxis, setShowAxis] = useState(true);
  const [view, setView] = useState(HOME);
  const [zoomWidget] = useState(() => createZoomWidget(VIEW.id));
  const [selection, setSelection] = useState<SkyObject>();
  const [hover, setHover] = useState<{object: SkyObject; x: number; y: number}>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!selection) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelection(undefined);
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [selection]);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(KEYS.map(async (key) => [key, await loadCatalog(key, controller.signal)] as const))
      .then((entries) => {
        if (!controller.signal.aborted) setCatalogs(Object.fromEntries(entries));
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    return () => controller.abort();
  }, []);
  const highlights = [
    ...(catalogs.planets || []),
    ...(catalogs.holes || []),
    ...(catalogs.galaxies || []).filter((object) => object.name === 'Andromeda (M31)')
  ];
  const [regionIndex, setRegionIndex] = useState(-1);
  const [sectors, setSectors] = useState<GaiaStarSector[]>([]);
  const [hatsStatus, setHatsStatus] = useState('');
  const [hatsLoading, setHatsLoading] = useState(false);
  const [hatsSource, setHatsSource] = useState<GaiaHatsSource>();
  const completeSectors = useRef(new Map<string, GaiaStarSector>());
  const [mapSize, setMapSize] = useState({width: 0, height: 0});
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const observer = new ResizeObserver(([entry]) =>
      setMapSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height
      })
    );
    observer.observe(map);
    return () => observer.disconnect();
  }, []);
  const liveGaia = regionIndex >= 0;
  useEffect(() => {
    if (!liveGaia || hatsSource) return;
    const controller = new AbortController();
    setHatsLoading(true);
    setHatsStatus('');
    GaiaHatsSource.open(undefined, controller.signal).then(
      (source) => {
        if (!controller.signal.aborted) setHatsSource(source);
      },
      (reason) => {
        if (!controller.signal.aborted) {
          setHatsStatus(String(reason));
          setHatsLoading(false);
        }
      }
    );
    return () => controller.abort();
  }, [liveGaia, hatsSource]);
  const [sectorKey, setSectorKey] = useState('');
  useEffect(() => {
    if (!liveGaia || !hatsSource || !mapSize.width || !mapSize.height) return;
    const timeout = setTimeout(() => {
      setSectorKey(
        selectGaiaSectors(hatsSource, view, mapSize.width, mapSize.height).sort().join('\n')
      );
    }, 250);
    return () => clearTimeout(timeout);
  }, [liveGaia, hatsSource, view, mapSize]);
  useEffect(() => {
    if (!liveGaia || !hatsSource) return;
    if (!sectorKey) {
      setHatsLoading(false);
      return;
    }
    const controller = new AbortController();
    const requested = sectorKey.split('\n');
    const cache = completeSectors.current;
    const visibleSectors = new Map<string, GaiaStarSector>();
    for (const url of requested) {
      const cached = cache.get(url);
      if (cached) {
        cache.delete(url);
        cache.set(url, cached);
        visibleSectors.set(url, cached);
      }
    }
    setSectors([...visibleSectors.values()]);
    const queue = requested.filter((url) => !visibleSectors.has(url));
    setHatsLoading(Boolean(queue.length));
    setHatsStatus('');
    void Promise.all(
      Array.from({length: 3}, async () => {
        while (queue.length && !controller.signal.aborted) {
          const url = queue.shift()!;
          let sector: GaiaStarSector = {url, rows: 0, stars: []};
          try {
            for await (const batch of readGaiaStarSector(hatsSource, url, controller.signal)) {
              if (controller.signal.aborted) return;
              sector = {
                url,
                rows: sector.rows + batch.rows,
                stars: [...sector.stars, ...batch.stars]
              };
              visibleSectors.set(url, sector);
              setSectors([...visibleSectors.values()]);
            }
            if (controller.signal.aborted) return;
            cache.set(url, sector);
            if (cache.size > 24) cache.delete(cache.keys().next().value!);
          } catch (error) {
            if (controller.signal.aborted) return;
            setHatsStatus(String(error));
          }
        }
      })
    ).then(() => {
      if (!controller.signal.aborted) setHatsLoading(false);
    });
    return () => controller.abort();
  }, [liveGaia, hatsSource, sectorKey]);
  const hatsStars = React.useMemo(() => sectors.flatMap((sector) => sector.stars), [sectors]);
  // In OrbitView each zoom step doubles projected separations. Shrink the light profiles
  // at the same rate on pullback so thousands of nearby stars cannot pile up into a glow.
  const loadingMessage =
    liveGaia && hatsLoading
      ? hatsSource
        ? 'Streaming Gaia stars…'
        : 'Opening Gaia partition index…'
      : !error && !catalogs.stars
        ? 'Loading catalogs…'
        : '';
  const starScale = regionIndex >= 0 ? 0.55 : Math.min(1, 2 ** (view.zoom - HOME.zoom));
  const layers: Layer[] = KEYS.map((key) => {
    const common = {
      id: key,
      data: key === 'stars' && regionIndex >= 0 ? hatsStars : catalogs[key] || [],
      visible: visible[key],
      coordinateSystem: 'cartesian' as const,
      billboard: true,
      pickable: true,
      getPosition: (object: SkyObject) => object.position,
      onClick: ({object}: {object?: SkyObject | null}) => {
        if (object) setSelection(object);
      }
    };
    if (key === 'stars')
      return new IconLayer<SkyObject>({
        ...common,
        iconAtlas: atlas.image,
        iconMapping: atlas.mapping,
        getIcon: () => 'star',
        getColor: getStarColor,
        sizeScale: starScale,
        parameters: {depthWriteEnabled: false},
        getSize: (star) => getStarSize(star, brightness),
        sizeUnits: 'pixels',
        updateTriggers: {getSize: [brightness]}
      });
    return new IconLayer<SkyObject>({
      ...common,
      iconAtlas: atlas.image,
      iconMapping: atlas.mapping,
      getIcon: getModelName,
      getSize: (object) => getModelSize(object, view.zoom),
      sizeUnits: 'pixels',
      updateTriggers: {getSize: [view.zoom]}
    });
  });
  if (selection) {
    layers.push(
      new ScatterplotLayer<SkyObject>({
        id: 'selected-object',
        data: [selection],
        coordinateSystem: 'cartesian' as const,
        billboard: true,
        getPosition: (object) => object.position,
        radiusUnits: 'pixels',
        getRadius:
          selection.catalog === 'stars'
            ? (starScale * getStarSize(selection, brightness)) / 2 + 2
            : getModelSize(selection, view.zoom) / 2 + 2,
        filled: false,
        stroked: true,
        getLineColor: [255, 255, 255],
        lineWidthUnits: 'pixels',
        getLineWidth: 1
      })
    );
  }
  return (
    <>
      <div className="celestial-map" ref={mapRef} onPointerLeave={() => setHover(undefined)}>
        <DeckGL
          views={VIEW}
          widgets={[zoomWidget]}
          viewState={view}
          controller
          onViewStateChange={({viewState}) => {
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
          {({viewport}: {viewport: Viewport}) => (
            <>
              {showAxis && <GalacticAxis viewport={viewport} />}
              {selection &&
                mapRef.current &&
                createPortal(
                  <ObjectTooltip
                    viewport={viewport}
                    selection={selection}
                    portrait={atlas.portraits[getModelName(selection)]}
                    onClose={() => setSelection(undefined)}
                  />,
                  mapRef.current
                )}
            </>
          )}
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
        {loadingMessage && (
          <div className="celestial-map-status">
            <LoadingStatus>{loadingMessage}</LoadingStatus>
          </div>
        )}
        <div className="celestial-scale">
          <div />
          {formatDistance(100 / 2 ** view.zoom)}
        </div>
      </div>
      {controls &&
        createPortal(
          <aside aria-label="Atlas controls">
            <div className="celestial-stops">
              {STOPS.map((stop) => (
                <button key={stop.label} onClick={() => setView({...HOME, zoom: stop.zoom})}>
                  {stop.label}
                </button>
              ))}
            </div>
            <label>
              Zoom
              <input
                aria-label="Catalog zoom"
                type="range"
                min={HOME.minZoom}
                max={HOME.maxZoom}
                step="0.1"
                value={view.zoom}
                onChange={(event) => setView({...view, zoom: Number(event.target.value)})}
              />
            </label>
            <label>
              3D Gaia source
              <select
                value={regionIndex}
                onChange={(event) => {
                  const index = Number(event.target.value);
                  if (index < 0) setSectorKey('');
                  setSelection(undefined);
                  setRegionIndex(index);
                  const region = GAIA_REGIONS[index];
                  setView(
                    region
                      ? {
                          ...HOME,
                          target: getEquatorialPosition(region.longitude, region.latitude, 550),
                          zoom: -1.7
                        }
                      : HOME
                  );
                }}
              >
                <option value={-1}>Local · within 20 pc</option>
                {GAIA_REGIONS.map((region, index) => (
                  <option key={region.name} value={index}>
                    Live Parquet · {region.name}
                  </option>
                ))}
              </select>
            </label>
            {regionIndex >= 0 && (
              <section className="celestial-stream-stats" aria-label="HATS streaming statistics">
                <output>
                  {sectors.length} HATS sectors ·{' '}
                  {sectors.reduce((count, sector) => count + sector.rows, 0).toLocaleString()} rows
                  read · {hatsStars.length.toLocaleString()} 3D stars
                </output>
                <details>
                  <summary>HEALPix cells</summary>
                  {sectors.map(({url, rows, stars}) => (
                    <div key={url}>
                      {url
                        .split('/')
                        .filter((part) => part.startsWith('Norder=') || part.startsWith('Npix='))
                        .join(' · ')
                        .replace('.parquet', '')}
                      {' · '}
                      {rows.toLocaleString()} rows · {stars.length.toLocaleString()} stars
                    </div>
                  ))}
                </details>
                {hatsStatus && <p role="status">{hatsStatus}</p>}
              </section>
            )}
            <fieldset>
              <legend>Catalogs</legend>
              {KEYS.map((key) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={visible[key]}
                    onChange={(event) => {
                      setVisible({...visible, [key]: event.target.checked});
                      if (selection?.catalog === key) setSelection(undefined);
                    }}
                  />
                  {key === 'stars' ? (
                    <i className="celestial-star-colors" />
                  ) : (
                    <img
                      className="celestial-legend-model"
                      alt=""
                      src={
                        atlas.portraits[
                          key === 'galaxies'
                            ? 'spiral-2'
                            : key === 'holes'
                              ? 'black-hole'
                              : 'planet'
                        ]
                      }
                    />
                  )}
                  {CATALOGS[key].label}
                  <small>
                    {(key === 'stars' && regionIndex >= 0
                      ? hatsStars
                      : catalogs[key]
                    )?.length.toLocaleString()}
                  </small>
                </label>
              ))}
            </fieldset>
            {visible.stars && (
              <label>
                Star brightness
                <select
                  value={brightness}
                  onChange={(event) => setBrightness(event.target.value as BrightnessMode)}
                >
                  <option value="absolute">Intrinsic · absolute G</option>
                  <option value="apparent">From Earth · apparent G</option>
                </select>
                <small>
                  {regionIndex >= 0 ? 'Parallax S/N > 20' : 'Within 20 pc of the Sun'} · color from
                  BP−RP · gray if unavailable
                </small>
              </label>
            )}
            <label>
              <input
                type="checkbox"
                checked={showAxis}
                onChange={(event) => setShowAxis(event.target.checked)}
              />{' '}
              Galactic pole axis
            </label>
            <button
              onClick={() => {
                setShowAxis(true);
                setSelection(undefined);
                setView({...HOME, target: GALACTIC_CENTER, zoom: -5});
              }}
            >
              Center on Sagittarius A*
            </button>
            {error && <p role="alert">{error}</p>}
            <label>
              Inspect an object
              <select
                value={selection?.name || ''}
                onChange={(event) => {
                  const object = highlights.find((item) => item.name === event.target.value);
                  setSelection(object);
                  if (object) {
                    setVisible({...visible, [object.catalog]: true});
                    setView({...HOME, zoom: Math.log2(160 / object.distance)});
                  }
                }}
              >
                <option value="">Choose or click a point</option>
                {selection && !highlights.includes(selection) && <option>{selection.name}</option>}
                {highlights.map((object) => (
                  <option key={object.name}>{object.name}</option>
                ))}
              </select>
            </label>
          </aside>,
          controls
        )}
    </>
  );
}

/** Keep a single dockable panel mounted while the active tab switches the view. */
export default function CelestialExample() {
  const explorerRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [sky, setSky] = useState(false);
  const [atlasControls, setAtlasControls] = useState<HTMLElement>();
  const [skyControls, setSkyControls] = useState<HTMLElement>();
  useEffect(() => {
    const parentElement = explorerRef.current;
    const contentElement = workspaceRef.current;
    if (!parentElement || !contentElement) return;
    const manager = new PanelManager({parentElement, contentElement});
    const atlas = new CustomPanel({
      id: 'celestial-atlas',
      title: '3D Atlas',
      onRenderHTML: (element) => {
        setAtlasControls(element);
        return () => setAtlasControls(undefined);
      }
    });
    const sky = new CustomPanel({
      id: 'celestial-sky',
      title: 'Gaia Sky',
      onRenderHTML: (element) => {
        setSkyControls(element);
        return () => setSkyControls(undefined);
      }
    });
    const tabs = new TabbedPanel({
      id: 'celestial-view',
      title: '',
      panels: [atlas, sky],
      defaultActivePanelId: atlas.id,
      onActivePanelIdChange: (id) => setSky(id === sky.id)
    });
    manager.setProps({
      components: [
        new BoxPanelContainer({
          id: 'celestial-info',
          title: 'Atlas controls',
          panel: tabs,
          placement: 'top-left',
          pinnable: true,
          side: 'left',
          widthPx: 286,
          defaultPinned: parentElement.clientWidth > 640,
          collapsible: true,
          defaultOpen: true
        })
      ]
    });
    return () => manager.finalize();
  }, []);
  return (
    <main className="celestial-explorer" ref={explorerRef}>
      <div className="celestial-workspace" ref={workspaceRef}>
        {sky ? <GaiaSky controls={skyControls} /> : <CelestialExplorer controls={atlasControls} />}
      </div>
    </main>
  );
}

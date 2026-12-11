// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import {
  applyPanelTheme,
  PANEL_THEME_DARK,
  BoxPanelContainer,
  CustomPanel,
  PanelManager,
  TabbedPanel
} from '@deck.gl-community/panels';
import {DeckGL, type DeckGLRef} from '@deck.gl/react/legacy';
import {OrbitView, type Layer, type Viewport, type OrbitViewState} from '@deck.gl/core';
import {IconLayer, ScatterplotLayer} from '@deck.gl/layers';
import {
  CATALOGS,
  loadCatalog,
  loadOverview,
  formatDistance,
  getEquatorialPosition,
  type Catalog,
  type SkyObject
} from './catalog';
import {useGalaxyImage} from './galaxy-image';
import {StarLayer} from './star-layer';
import {Survey} from './survey';
import {createPortal} from 'react-dom';
import {createModelAtlas, getModelName, getModelSize} from './models';
import {GalacticAxis, GALACTIC_CENTER} from './galactic-axis';
import {getStarColor, getStarSize, type BrightnessMode} from './photometry';
import {
  ATLAS_PROJECTION,
  getCloud,
  GAIA_REGIONS,
  readGaiaStarSector,
  selectGaiaSectors,
  type GaiaStarSector
} from './gaia-hats-stars';
import {openGaia, type GaiaHatsSource} from './gaia-hats';
import {GaiaSky} from './gaia-sky';
import {LoadingStatus} from './loading-status';
import {createZoomWidget} from './zoom-widget';
import {coverageWeights} from './refinement';
import {About} from './about';
import {Portrait} from './portrait';
import {Density} from './density';
import './styles.css';

const sectorCache = new Map<string, GaiaStarSector>();
const VIEW = new OrbitView({id: 'orbit', ...ATLAS_PROJECTION});
const OPEN_LMC =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('target') === 'lmc';
const HOME: OrbitViewState = {
  target: [0, 0, 0],
  rotationX: -61,
  rotationOrbit: 59,
  zoom: -1.65,
  minZoom: -18,
  maxZoom: 8
};
const DESTINATIONS = ['LMC', 'SMC', 'Andromeda (M31)'];
/** Frame a galaxy with east to the left and north upwards, matching DSS2. */
function galaxyView(galaxy: SkyObject, height: number): OrbitViewState {
  return {
    ...HOME,
    target: galaxy.position,
    rotationOrbit: 90 - galaxy.rightAscension,
    rotationX: -galaxy.declination,
    zoom: Math.max(
      -18,
      Math.min(8, Math.log2((height * 0.81) / ((galaxy.diameterKpc || 1) * 1000)))
    )
  };
}
const KEYS = Object.keys(CATALOGS) as Catalog[];
const STOPS = [
  {label: 'Nearby stars', zoom: 3.5},
  {label: 'Gaia overview', zoom: HOME.zoom},
  {label: 'Local Group', zoom: -12},
  {label: 'Nearby galaxies', zoom: -15.5}
];

/** Pin the interactive tooltip to the projected catalog position and keep its controls on-screen. */
function ObjectTooltip({
  selection,
  closeUp,
  viewport,

  onClose
}: {
  closeUp: boolean;
  selection: SkyObject;
  viewport: Viewport;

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
      {selection.name === 'LMC' && (
        <a href="?target=lmc" style={{color: '#92d6ff'}}>
          Explore DSS2 in Gaia Sky
        </a>
      )}
      <p>
        {selection.classification}
        <br />
        {formatDistance(selection.distance)} from the Sun
      </p>
      {selection.catalog !== 'galaxies' && (selection.catalog !== 'stars' || closeUp) && (
        <figure className="celestial-portrait">
          <Portrait object={selection} />
          <figcaption>
            Illustration {selection.massSolar ? '· ' + selection.massSolar.toFixed(1) + ' M☉' : ''}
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
  const deckRef = useRef<DeckGLRef<OrbitView>>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [catalogs, setCatalogs] = useState<Partial<Record<Catalog, SkyObject[]>>>({});
  const [overview, setOverview] = useState<SkyObject[]>([]);
  const [exposure, setExposure] = useState(1);
  const [visible, setVisible] = useState<Record<Catalog, boolean>>({
    stars: true,
    planets: false,
    holes: false,
    galaxies: true
  });
  const [atlas] = useState(createModelAtlas);
  const [brightness, setBrightness] = useState<BrightnessMode>('absolute');
  const [showAxis, setShowAxis] = useState(true);
  const [view, setView] = useState(HOME);
  const [photographs, setPhotographs] = useState(true);
  const [focus, setFocus] = useState<SkyObject>();
  const [density, setDensity] = useState<'Face-on' | 'Edge-on'>();
  const [orbit, setOrbit] = useState(false);
  const [tour, setTour] = useState(-1);
  /** Give manual navigation priority over scheduled motion. */
  function stopMotion() {
    cancelAnimationFrame(flight.current);
    setTour(-1);
    setOrbit(false);
    setDensity(undefined);
  }
  const flight = useRef(0);
  useEffect(() => () => cancelAnimationFrame(flight.current), []);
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
    loadOverview(controller.signal)
      .then(setOverview)
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    Promise.all(KEYS.map(async (key) => [key, await loadCatalog(key, controller.signal)] as const))
      .then((entries) => {
        if (controller.signal.aborted) return;
        const loaded = Object.fromEntries(entries);
        setCatalogs(loaded);
        const destination = new URLSearchParams(window.location.search).get('target');
        const galaxy = loaded.galaxies?.find((item: SkyObject) =>
          item.name === 'Andromeda (M31)'
            ? destination === 'm31-3d'
            : item.name.toLowerCase() + '-3d' === destination
        );
        if (galaxy) {
          setFocus(galaxy);
          setView(galaxyView(galaxy, mapRef.current?.clientHeight || 700));
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    return () => controller.abort();
  }, []);
  const highlights = [
    ...(catalogs.planets || []),
    ...(catalogs.holes || []),
    ...(catalogs.galaxies || []).filter((object) => DESTINATIONS.includes(object.name))
  ];
  const [streaming, setStreaming] = useState(true);
  const pending = useRef(new Map<string, AbortController>());
  const partial = useRef(new Map<string, GaiaStarSector>());
  const refresh = useRef<() => void>(() => {});
  const queue = useRef<string[]>([]);
  useEffect(
    () => () => {
      for (const controller of pending.current.values()) controller.abort();
      pending.current.clear();
    },
    []
  );
  const [sectors, setSectors] = useState<GaiaStarSector[]>([]);
  const [hatsStatus, setHatsStatus] = useState('');
  const [hatsLoading, setHatsLoading] = useState(false);
  const [hatsSource, setHatsSource] = useState<GaiaHatsSource>();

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
  const galaxy = React.useMemo(() => {
    /** Resolve imagery only around the current orbit target. */
    const near = (item: SkyObject) =>
      Math.hypot(...view.target.map((value, index) => value - item.position[index])) <
      Math.max(300, (item.diameterKpc || 1) * 750);
    if (focus && near(focus)) return focus;
    return catalogs.galaxies?.find((item) => DESTINATIONS.includes(item.name) && near(item));
  }, [focus, catalogs.galaxies, view.target]);
  const cloud = React.useMemo(() => getCloud(galaxy), [galaxy]);
  const prefix = cloud ? cloud.galaxy.name + ':' : '';
  const liveGaia =
    !density && streaming && visible.stars && (cloud ? view.zoom > -7 : !galaxy && view.zoom > -4);
  /** Pull back during long flights so both endpoints remain in context. */
  function navigate(destination: OrbitViewState, object?: SkyObject) {
    cancelAnimationFrame(flight.current);
    setHover(undefined);
    setSelection(undefined);
    setFocus(object?.catalog === 'galaxies' ? object : undefined);
    const start = performance.now();
    const distance = Math.hypot(
      ...destination.target.map((value, index) => value - view.target[index])
    );
    const middle = Math.min(
      view.zoom,
      destination.zoom,
      Math.log2((mapSize.height || 700) / Math.max(distance, 1))
    );
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500;
    const angle =
      (((((destination.rotationOrbit ?? 0) - (view.rotationOrbit ?? 0)) % 360) + 540) % 360) - 180;
    /** Ease the orbit and zoom around the midpoint of the flight. */
    function animate(now: number) {
      const time = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      if (time >= 1) {
        setView(destination);
        if (object && object.catalog !== 'galaxies') setSelection(object);
        return;
      }
      const fraction = time * time * (3 - 2 * time);
      const weight = Math.sin(Math.PI * time);
      const blend = (from: number, to: number) => from + (to - from) * fraction;
      setView({
        ...HOME,
        target: destination.target.map((value, index) => blend(view.target[index], value)) as [
          number,
          number,
          number
        ],
        rotationOrbit: (view.rotationOrbit || 0) + angle * fraction,
        rotationX: blend(view.rotationX || 0, destination.rotationX || 0),
        zoom: blend(view.zoom, destination.zoom) * (1 - weight) + middle * weight
      });
      flight.current = requestAnimationFrame(animate);
    }
    flight.current = requestAnimationFrame(animate);
  }
  /** Center the camera on a picked object, keeping the target in the orbit plane. */
  function approach(object: SkyObject) {
    setVisible((previous) => ({
      ...previous,
      [object.catalog]: true,
      ...(getCloud(object) ? {stars: true} : {})
    }));
    if (getCloud(object)) setStreaming(true);
    navigate(
      object.catalog === 'galaxies'
        ? galaxyView(object, mapSize.height || 700)
        : {
            ...HOME,
            target: object.position,
            rotationX: view.rotationX,
            rotationOrbit: view.rotationOrbit,
            zoom: Math.min(8, Math.max(2, view.zoom + 2))
          },
      object
    );
  }
  useEffect(() => {
    if (!orbit) return;
    const timer = setInterval(
      () =>
        setView((previous) => ({
          ...previous,
          rotationOrbit: ((previous.rotationOrbit || 0) + 0.075) % 360
        })),
      50
    );
    return () => clearInterval(timer);
  }, [orbit]);
  useEffect(() => {
    if (tour < 0) return;
    if (tour < 2) navigate({...HOME, zoom: STOPS[tour].zoom});
    else {
      const destination = catalogs.galaxies?.find((item) => item.name === DESTINATIONS[tour - 2]);
      if (destination) approach(destination);
    }
    const timer = setTimeout(() => setTour(tour === DESTINATIONS.length + 1 ? -1 : tour + 1), 8500);
    return () => clearTimeout(timer);
  }, [tour]);
  useEffect(() => {
    if (!liveGaia || hatsSource) return;
    const controller = new AbortController();
    setHatsLoading(true);
    setHatsStatus('');
    openGaia(controller.signal).then(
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
  const lastQuery = useRef<OrbitViewState | undefined>(undefined);
  useEffect(() => {
    if (!liveGaia || !hatsSource || !mapSize.width || !mapSize.height) return;
    const previous = lastQuery.current;
    // Ignore sub-pixel jitter and small drags near partition boundaries.
    if (
      previous &&
      previous.zoom === view.zoom &&
      previous.rotationX === view.rotationX &&
      previous.rotationOrbit === view.rotationOrbit &&
      Math.hypot(...view.target.map((value, index) => value - previous.target[index])) *
        2 ** view.zoom <
        6
    )
      return;
    if (
      orbit &&
      previous &&
      Math.abs((view.rotationOrbit || 0) - (previous.rotationOrbit || 0)) < 2
    )
      return;
    const timeout = setTimeout(
      () => {
        lastQuery.current = view;
        setSectorKey(
          selectGaiaSectors(hatsSource, view, mapSize.width, mapSize.height, Boolean(cloud))
            .map((url) => prefix + url)
            .join('\n')
        );
      },
      orbit ? 0 : 250
    );
    return () => clearTimeout(timeout);
  }, [liveGaia, hatsSource, view, mapSize, cloud, prefix, orbit]);
  useEffect(() => {
    const requested =
      liveGaia && hatsSource && sectorKey && sectorKey.startsWith(prefix + 'http')
        ? sectorKey.split('\n')
        : [];
    const cache = sectorCache;
    const active = pending.current;
    const samples = partial.current;
    for (const [url, controller] of active) {
      if (!requested.includes(url)) {
        controller.abort();
        active.delete(url);
        samples.delete(url);
      }
    }
    queue.current = requested.filter((url) => !cache.has(url) && !active.has(url));
    for (const url of requested) {
      const cached = cache.get(url);
      if (cached) {
        cache.delete(url);
        cache.set(url, cached);
      }
    }
    if (!liveGaia) {
      lastQuery.current = undefined;
      setSectorKey('');
    }
    if (!hatsSource) return;
    setHatsStatus('');
    /** Keep partially read partitions on screen while adjacent scans are scheduled. */
    function publish() {
      setSectors(requested.flatMap((url) => cache.get(url) || samples.get(url) || []));
      setHatsLoading(Boolean(active.size || queue.current.length));
    }
    /** Fill free slots without restarting overlapping scans after a camera change. */
    function schedule() {
      while (active.size < (cloud ? 2 : 3) && queue.current.length) {
        const url = queue.current.shift()!;
        const controller = new AbortController();
        active.set(url, controller);
        void scan(url, controller);
      }
      publish();
    }
    /** Commit only complete samples to the bounded cache. */
    async function scan(url: string, controller: AbortController) {
      try {
        for await (const sample of readGaiaStarSector(
          hatsSource!,
          url.slice(prefix.length),
          controller.signal,
          cloud
        )) {
          if (controller.signal.aborted) return;
          samples.set(url, sample);
          refresh.current();
        }
        if (controller.signal.aborted) return;
        const sector = samples.get(url);
        if (sector) cache.set(url, sector);
        if (cache.size > 24) cache.delete(cache.keys().next().value!);
      } catch (error) {
        if (!controller.signal.aborted) setHatsStatus(String(error));
      } finally {
        if (!controller.signal.aborted) {
          samples.delete(url);
          active.delete(url);
          refresh.current();
        }
      }
    }
    refresh.current = schedule;
    schedule();
  }, [liveGaia, hatsSource, sectorKey, cloud, prefix]);
  const hatsStars = React.useMemo(() => sectors.flatMap((sector) => sector.stars), [sectors]);
  // In OrbitView each zoom step doubles projected separations. Shrink the light profiles
  // at the same rate on pullback so thousands of nearby stars cannot pile up into a glow.
  const loadingMessage =
    liveGaia && hatsLoading
      ? hatsSource
        ? 'Streaming Gaia stars…'
        : 'Opening Gaia partition index…'
      : !error && (!catalogs.stars || !overview.length)
        ? 'Loading catalogs…'
        : '';
  const starScale = exposure * Math.min(2.3, 2 ** (view.zoom - 2));
  const liveScale = cloud
    ? exposure * Math.min(1, 0.29 * 2 ** ((view.zoom + 2.6) / 2))
    : exposure * Math.min(0.9, 2 ** (view.zoom + 0.1));
  const overviewScale = exposure * Math.min(1.16, 2 ** (view.zoom + 2.5));
  const overviewNames = React.useMemo(
    () => new Set([...overview, ...(catalogs.stars || [])].map((star) => star.name)),
    [overview, catalogs.stars]
  );
  const detailStars = React.useMemo(
    () =>
      liveGaia
        ? hatsStars.filter(
            (star) =>
              (cloud
                ? star.classification.startsWith(cloud.galaxy.name + ' candidate')
                : star.classification === 'Gaia DR3 source') && !overviewNames.has(star.name)
          )
        : [],
    [liveGaia, hatsStars, overviewNames, cloud]
  );
  const weights = React.useMemo(
    () => coverageWeights(detailStars, cloud ? 9 : 6),
    [detailStars, cloud]
  );
  const survey = useGalaxyImage(
    galaxy,
    photographs && visible.galaxies,
    view,
    detailStars.length,
    Math.max(mapSize.width, mapSize.height)
  );
  const resolved = survey.layer || (cloud && detailStars.length) ? galaxy : undefined;
  const waitingForImage =
    galaxy && photographs && visible.galaxies && !survey.layer && !survey.status;
  const stellarStyle = {
    radiusUnits: 'pixels' as const,
    getFillColor: getStarColor,
    getRadius: (star: SkyObject) => getStarSize(star, brightness) / 2,
    updateTriggers: {getRadius: [brightness]},
    parameters: {
      depthWriteEnabled: false,
      blend: true,
      blendColorSrcFactor: 'src-alpha' as const,
      blendColorDstFactor: 'one' as const
    }
  };
  const layers: Layer[] = KEYS.map((key) => {
    const common = {
      id: key,
      data: catalogs[key] || [],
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
      return new StarLayer({
        ...common,
        ...stellarStyle,
        visible: visible.stars && !cloud,
        radiusScale: starScale
      });
    return new IconLayer<SkyObject>({
      ...common,
      iconAtlas: atlas.image,
      iconMapping: atlas.mapping,
      getIcon: getModelName,
      getSize: (object) => (object === resolved ? 0 : getModelSize(object, view.zoom)),
      sizeUnits: 'pixels',
      updateTriggers: {getSize: [view.zoom, resolved]}
    });
  });
  layers.unshift(
    new StarLayer({
      ...stellarStyle,
      id: 'gaia-stream',
      data: detailStars,
      getFillColor: (star, {index}) => [...getStarColor(star), weights[index]],
      transitions: {
        getFillColor: {duration: 550, enter: (value: number[]) => [value[0], value[1], value[2], 0]}
      },
      visible: liveGaia,
      coordinateSystem: 'cartesian',
      billboard: true,
      pickable: true,
      getPosition: (star) => star.position,
      radiusScale: liveScale,
      opacity: cloud
        ? survey.layer
          ? Math.min(1, 2 ** (2.6 * (view.zoom - 0.5)))
          : 1
        : Math.min(1, 2 ** (2 * view.zoom - 1)),
      onClick: ({object}) => {
        if (object) setSelection(object);
      }
    }),
    new StarLayer({
      ...stellarStyle,
      id: 'gaia-overview',
      data: overview,
      visible: !cloud && visible.stars && overviewScale > 0.06,
      coordinateSystem: 'cartesian',
      billboard: true,
      pickable: true,
      getPosition: (star) => star.position,
      radiusScale: overviewScale,
      onClick: ({object}) => {
        if (object) setSelection(object);
      }
    })
  );
  if (survey.detailLayer) layers.unshift(survey.detailLayer);
  if (survey.layer) layers.unshift(survey.layer);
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
            ? ((selection.classification === 'Gaia DR3 overview'
                ? overviewScale
                : selection.classification === 'Gaia DR3 source' ||
                    selection.classification.includes('candidate · assumed')
                  ? liveScale
                  : starScale) *
                getStarSize(selection, brightness)) /
                2 +
              2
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
      <div
        className="celestial-map"
        onPointerDownCapture={stopMotion}
        onDoubleClickCapture={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest('button, a, input, [role=dialog]')
          )
            return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const hit = deckRef.current?.pickObject({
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
          {({viewport}: {viewport: Viewport}) => (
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
            <LoadingStatus>{loadingMessage || 'Loading DSS2 imagery…'}</LoadingStatus>
          </div>
        )}
        {density && <Density edgeOn={density === 'Edge-on'} stars={overview} />}
        <div hidden={Boolean(density)} className="celestial-scale">
          <div />
          {formatDistance(100 / 2 ** view.zoom)}
        </div>
      </div>
      {controls &&
        createPortal(
          <aside aria-label="Gaia">
            <div className="gaia-actions">
              {DESTINATIONS.map((name, index) => {
                const destination = catalogs.galaxies?.find((item) => item.name === name);
                return (
                  <button
                    key={name}
                    disabled={!destination}
                    title={name}
                    onClick={() => {
                      stopMotion();
                      if (destination) approach(destination);
                    }}
                  >
                    <img
                      alt=""
                      src={
                        [
                          new URL('./data/lmc.jpg', import.meta.url),
                          new URL('./data/smc.jpg', import.meta.url),
                          new URL('./data/m31.jpg', import.meta.url)
                        ][index].href
                      }
                    />
                    {['LMC', 'SMC', 'M31'][index]}
                  </button>
                );
              })}
            </div>
            <div className="gaia-actions">
              <button
                disabled={!catalogs.galaxies}
                onClick={() => {
                  stopMotion();
                  if (tour < 0) setTour(0);
                }}
              >
                {tour < 0 ? 'Start tour' : 'Stop tour ' + (tour + 1) + '/5'}
              </button>
              <button
                aria-pressed={orbit}
                onClick={() => {
                  stopMotion();
                  setOrbit(!orbit);
                }}
              >
                Orbit
              </button>
            </div>
            <div className="gaia-actions">
              Density{' '}
              {(['Face-on', 'Edge-on'] as const).map((mode) => (
                <button
                  key={mode}
                  aria-pressed={mode === density}
                  onClick={() => {
                    stopMotion();
                    setSelection(undefined);
                    if (mode !== density) setDensity(mode);
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
            <label className="celestial-destination">
              <span>Explore</span>
              <select
                value=""
                onChange={(event) => {
                  stopMotion();
                  setHover(undefined);
                  setSelection(undefined);
                  const target = catalogs.galaxies?.find(
                    (item) => item.name === event.target.value
                  );
                  if (target) {
                    approach(target);
                    return;
                  }
                  const index = Number(event.target.value);
                  const region = GAIA_REGIONS[index - STOPS.length];
                  navigate(
                    region
                      ? {
                          ...HOME,
                          target: getEquatorialPosition(region.longitude, region.latitude, 550),
                          rotationOrbit: 90 - region.longitude,
                          rotationX: -region.latitude,
                          zoom: 2.6
                        }
                      : {...HOME, zoom: STOPS[index].zoom}
                  );
                }}
              >
                <option value="" disabled>
                  Jump to a destination
                </option>
                {DESTINATIONS.map((name) => (
                  <option key={name} value={name} disabled={!catalogs.galaxies}>
                    {name === 'LMC'
                      ? 'Large Magellanic Cloud (LMC)'
                      : name === 'SMC'
                        ? 'Small Magellanic Cloud (SMC)'
                        : name}
                  </option>
                ))}
                {STOPS.map((stop, index) => (
                  <option key={stop.label} value={index}>
                    {stop.label}
                  </option>
                ))}
                {GAIA_REGIONS.map((region, index) => (
                  <option key={region.name} value={index + STOPS.length}>
                    {region.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Zoom
              <input
                aria-label="Catalog zoom"
                type="range"
                min={HOME.minZoom}
                max={HOME.maxZoom}
                step="0.1"
                value={view.zoom}
                onChange={(event) => {
                  stopMotion();
                  setView({...view, zoom: Number(event.target.value)});
                }}
              />
            </label>
            <small>Double-click an object to fly to it</small>
            <label>
              <input
                type="checkbox"
                checked={photographs}
                onChange={(event) => setPhotographs(event.target.checked)}
              />{' '}
              DSS2 galaxy images
            </label>
            {galaxy && photographs && visible.galaxies && (
              <small>
                {galaxy.name} ·{' '}
                {survey.status || (survey.layer ? 'DSS2 optical field' : 'Loading DSS2…')}
              </small>
            )}
            <section className="celestial-stream-stats" aria-label="HATS streaming statistics">
              <label className="celestial-stream-toggle">
                Stream Gaia DR3
                <input
                  type="checkbox"
                  role="switch"
                  checked={streaming}
                  onChange={(event) => setStreaming(event.target.checked)}
                />
              </label>
              <small>
                {!streaming
                  ? 'Paused'
                  : !visible.stars
                    ? 'Stars hidden'
                    : galaxy && !cloud
                      ? 'No resolved sample'
                      : !liveGaia
                        ? 'Zoom in for detail'
                        : hatsStatus
                          ? 'Stream interrupted'
                          : hatsLoading || !sectorKey
                            ? 'Streaming'
                            : 'Ready'}{' '}
                ·{' '}
                {cloud
                  ? cloud.galaxy.name +
                    ' candidates · assumed ' +
                    formatDistance(cloud.galaxy.distance)
                  : overview.length.toLocaleString() + ' all-sky stars'}
              </small>
              {liveGaia && (
                <>
                  <output>
                    <span>
                      <strong>{sectors.length}</strong> HATS sectors
                    </span>
                    <span>
                      <strong>{detailStars.length.toLocaleString()}</strong> Added stars
                    </span>
                  </output>
                  <details>
                    <summary>
                      HEALPix cells ·{' '}
                      {sectors.reduce((count, sector) => count + sector.rows, 0).toLocaleString()}{' '}
                      rows
                    </summary>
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
                </>
              )}
            </section>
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
                    {(key === 'stars'
                      ? detailStars.length +
                        (cloud ? 0 : overview.length + (catalogs.stars?.length || 0))
                      : catalogs[key]?.length
                    )?.toLocaleString()}
                  </small>
                </label>
              ))}
            </fieldset>
            {visible.stars && (
              <>
                <label>
                  Exposure ×{exposure.toFixed(2)}
                  <input
                    type="range"
                    min="0.4"
                    max="2"
                    step="0.05"
                    value={exposure}
                    onChange={(event) => setExposure(Number(event.target.value))}
                  />
                </label>
                <label>
                  Star brightness
                  <select
                    value={brightness}
                    onChange={(event) => setBrightness(event.target.value as BrightnessMode)}
                  >
                    <option value="absolute">Intrinsic · absolute G</option>
                    <option value="apparent">From Earth · apparent G</option>
                  </select>
                  <small>BP−RP color · gray if unavailable</small>
                </label>
              </>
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
                stopMotion();
                navigate({...HOME, target: GALACTIC_CENTER, zoom: -5});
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
                  if (object) approach(object);
                  else setSelection(undefined);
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
  const [dockWidth, setDockWidth] = useState(286);
  const [dockLimit, setDockLimit] = useState(286);
  const dragOffset = useRef(0);
  const [sky, setSky] = useState(OPEN_LMC);
  const [atlasControls, setAtlasControls] = useState<HTMLElement>();
  const [aboutControls, setAboutControls] = useState<HTMLElement>();
  const [skyControls, setSkyControls] = useState<HTMLElement>();
  useEffect(() => {
    const parentElement = explorerRef.current;
    const contentElement = workspaceRef.current;
    if (!parentElement || !contentElement) return;
    applyPanelTheme(parentElement, {
      ...PANEL_THEME_DARK,
      '--menu-background': '#101925',
      '--menu-weak-background': '#101925',
      '--panel-content-background': 'transparent',
      '--menu-shadow': 'none',
      '--menu-border': 'none',
      '--panel-accent-color': '#80c9ff'
    });
    // The native divider caps panel width at 45%, even on narrow screens.
    const observer = new ResizeObserver(() => {
      setDockLimit(Math.max(200, parentElement.clientWidth - 180));
    });
    observer.observe(parentElement);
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
    const about = new CustomPanel({
      id: 'about',
      title: 'About',
      onRenderHTML: (element) => {
        setAboutControls(element);
        return () => setAboutControls(undefined);
      }
    });
    const tabs = new TabbedPanel({
      id: 'celestial-view',
      title: '',
      panels: [atlas, sky, about],
      defaultActivePanelId: OPEN_LMC ? sky.id : atlas.id,
      onActivePanelIdChange: (id) => {
        if (id !== about.id) setSky(id === sky.id);
      }
    });
    manager.setProps({
      components: [
        new BoxPanelContainer({
          id: 'celestial-info',
          title: 'Gaia',
          panel: tabs,
          placement: 'top-left',
          pinnable: true,
          side: 'left',
          widthPx: 286,
          resizable: false,
          defaultPinned: parentElement.clientWidth > 640,
          collapsible: true,
          defaultOpen: true
        })
      ]
    });
    return () => {
      observer.disconnect();
      manager.finalize();
    };
  }, []);
  return (
    <main
      className="celestial-explorer"
      ref={explorerRef}
      style={{'--gaia-dock-width': Math.min(dockWidth, dockLimit) + 'px'} as React.CSSProperties}
    >
      {aboutControls && createPortal(<About />, aboutControls)}
      <div className="celestial-workspace" ref={workspaceRef}>
        <div
          role="separator"
          className="gaia-resize"
          aria-label="Resize Gaia"
          aria-orientation="vertical"
          aria-valuenow={Math.min(dockWidth, dockLimit)}
          aria-valuemin={200}
          aria-valuemax={dockLimit}
          tabIndex={0}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            dragOffset.current = event.clientX - Math.min(dockWidth, dockLimit);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              setDockWidth(
                Math.min(dockLimit, Math.max(200, Math.round(event.clientX - dragOffset.current)))
              );
            }
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            setDockWidth(
              Math.min(
                dockLimit,
                Math.max(
                  200,
                  Math.min(dockWidth, dockLimit) + (event.key === 'ArrowLeft' ? -10 : 10)
                )
              )
            );
          }}
        />
        {sky ? (
          <GaiaSky initialCloud={OPEN_LMC} controls={skyControls} />
        ) : (
          <CelestialExplorer controls={atlasControls} />
        )}
      </div>
    </main>
  );
}

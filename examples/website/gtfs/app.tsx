// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Color, Position} from '@deck.gl/core';
import {PathLayer, ScatterplotLayer} from '@deck.gl/layers';
import {DeckGL} from '@deck.gl/react/legacy';
import {load} from '@loaders.gl/core';
import {GTFSLoader, type GTFSData, type GTFSRow} from '@loaders.gl/scientific/gtfs';
import {
  GTFSRealtimeLoader,
  type GTFSRealtimeFeed,
  type GTFSRealtimePosition,
  type GTFSRealtimeVehiclePosition
} from '@loaders.gl/scientific/gtfs-realtime';
import {setWorkerUrl} from 'maplibre-gl';
import React, {type DragEvent, useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Map as MapLibreMap} from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  type ExampleFeedSources,
  type FeedAttribution,
  type FeedSource,
  getAttributionKey,
  getCustomRealtimeSelection,
  getCustomScheduleSelection,
  getExampleRealtimeSelection,
  getExampleScheduleSelection,
  getFeedAttributions,
  getRealtimeRefreshInterval,
  type RealtimeSelection,
  type ScheduleSelection,
  shouldUseLocalSampleData
} from './feed-sources';
import './style.css';

setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

/** Basemap used by the geospatial examples. */
const MAP_STYLE = 'https://loaders.gl/mapstyle/deck-light.json';
/** Map view of Helsinki, used for the sample feed and for custom feeds. */
const HELSINKI_VIEW_STATE = {longitude: 24.94, latitude: 60.18, zoom: 11};
/** Map view of Boston, used for the MBTA feeds. */
const BOSTON_VIEW_STATE = {longitude: -71.06, latitude: 42.35, zoom: 11};
/** Published location of the Helsinki sample feed files. */
const SAMPLE_DATA_URL =
  'https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/gtfs/helsinki/';
/** Location of the Helsinki sample feed files in the local `public/` folder. */
const LOCAL_SAMPLE_DATA_URL = '/sample-data/helsinki/';
/** Zoom level at which to start showing stops. */
const STOP_MIN_ZOOM = 12;
/** Route color when the feed does not supply a usable color. */
const DEFAULT_ROUTE_COLOR: Color = [54, 91, 133];
/** Default time between realtime requests, in milliseconds. */
const DEFAULT_REFRESH_INTERVAL = 15_000;
/** Attribution shared by the MBTA Schedule and Realtime feeds. */
const MBTA_ATTRIBUTION: FeedAttribution = {
  prefix: 'Transit data: ',
  link: {label: 'MBTA', url: 'https://www.mbta.com/developers'}
};

/** Identifiers of the feeds in the example feed select. */
type ExampleFeedIdentifier = 'helsinki' | 'mbta' | 'custom';

/** A feed choice in the example feed select, with the provenance of each of its sources. */
type ExampleFeed = ExampleFeedSources & {
  /** Identifier used as the select value. */
  identifier: ExampleFeedIdentifier;
  /** Label shown in the select. */
  label: string;
  /** Map view that shows the feed. */
  viewState: typeof HELSINKI_VIEW_STATE;
};

/** An explicit load request, including a retry of the current URL. */
type FeedRequest = {
  /** URL or file to load. */
  source: FeedSource;
};

/** State shared by the schedule and realtime loader calls. */
type FeedState<Data> = {
  /** Most recent successful result for this source. */
  data?: Data;
  /** Whether the initial request for this source is in progress. */
  loading?: boolean;
  /** Error from the latest request. */
  error?: string;
};

/** A vehicle observation with the coordinates needed to plot it. */
type MappedVehicle = {
  /** Feed entity identifier used when there is no vehicle identifier. */
  id: string;
  /** Decoded vehicle observation. */
  vehicle: GTFSRealtimeVehiclePosition;
  /** Decoded coordinates and optional movement readings. */
  position: GTFSRealtimePosition;
};

/** Loads a source and optionally polls it, keeping the last successful result between polls. */
function useFeed<Data>(
  request: FeedRequest,
  loadFeed: (source: FeedSource, signal: AbortSignal) => Promise<Data>,
  refreshInterval?: number
): FeedState<Data> {
  const [state, setState] = useState<FeedState<Data>>({loading: Boolean(request.source)});

  useEffect(() => {
    const {source} = request;
    setState({loading: Boolean(source)});
    if (!source) return;

    const controller = new AbortController();
    let refreshTimer: number | undefined;

    /** Replaces the displayed feed on success and schedules the next request. */
    async function refresh() {
      try {
        const data = await loadFeed(source, controller.signal);
        if (!controller.signal.aborted) setState({data});
      } catch (error) {
        if (!controller.signal.aborted) {
          setState(previous => ({
            data: previous.data,
            error: error instanceof Error ? error.message : String(error)
          }));
        }
      } finally {
        if (!controller.signal.aborted && refreshInterval && typeof source === 'string') {
          refreshTimer = window.setTimeout(refresh, refreshInterval);
        }
      }
    }

    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(refreshTimer);
    };
  }, [request, loadFeed, refreshInterval]);

  return state;
}

/** Loads only the Schedule tables needed to render and annotate the map. */
function loadSchedule(source: FeedSource, signal: AbortSignal) {
  return load(source, GTFSLoader, {signal, gtfs: {files: ['routes', 'trips', 'shapes', 'stops']}});
}

/** Explicitly selects GTFS Realtime for protobuf files and retains its feed header. */
async function loadVehicles(source: FeedSource, signal: AbortSignal) {
  const result = await load(source, GTFSRealtimeLoader, {
    signal,
    core: {fetch: {cache: 'no-store'}},
    gtfsRealtime: {shape: 'gtfs-realtime-feed'}
  });
  if (result.shape !== 'gtfs-realtime-feed') throw new Error('Expected a GTFS Realtime feed');
  return result;
}

/** Indexes the rows with a nonempty identifier in the selected column. */
function indexRows(rows: GTFSRow[] = [], column: string): Map<string, GTFSRow> {
  const index = new Map<string, GTFSRow>();
  for (const row of rows) {
    const identifier = row[column];
    if (typeof identifier === 'string' && identifier) index.set(identifier, row);
  }
  return index;
}

/** Turns a six-digit GTFS route color into a deck.gl color. */
function getRouteColor(route: GTFSRow | undefined): Color {
  const color = route?.route_color;
  if (typeof color !== 'string' || !/^[\da-f]{6}$/i.test(color)) return DEFAULT_ROUTE_COLOR;
  const value = Number.parseInt(color, 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** Builds the lookup tables and drawable geometries from a parsed Schedule feed. */
function getScheduleMap(schedule?: GTFSData) {
  const routes = indexRows(schedule?.tables.routes?.data, 'route_id');
  const trips = indexRows(schedule?.tables.trips?.data, 'trip_id');
  const stops = indexRows(schedule?.tables.stops?.data, 'stop_id');
  const routeByShape = new Map<string, GTFSRow>();

  for (const trip of schedule?.tables.trips?.data ?? []) {
    const {route_id: routeIdentifier, shape_id: shapeIdentifier} = trip;
    if (typeof routeIdentifier === 'string' && typeof shapeIdentifier === 'string') {
      const route = routes.get(routeIdentifier);
      if (route && !routeByShape.has(shapeIdentifier)) routeByShape.set(shapeIdentifier, route);
    }
  }

  const paths = (schedule?.shapes.features ?? []).flatMap(({geometry, id}) => {
    if (geometry?.type !== 'LineString') return [];
    return [
      {
        path: geometry.coordinates.map(([longitude, latitude]): Position => [longitude, latitude]),
        color: getRouteColor(routeByShape.get(String(id)))
      }
    ];
  });
  const stopPositions = (schedule?.stops.features ?? []).flatMap(({geometry}): Position[] =>
    geometry?.type === 'Point' ? [[geometry.coordinates[0], geometry.coordinates[1]]] : []
  );
  return {routes, trips, stops, paths, stopPositions};
}

/** Collects vehicles with usable coordinates from the current snapshot. */
function getMappedVehicles(feed?: GTFSRealtimeFeed): MappedVehicle[] {
  return (feed?.entity ?? []).flatMap(({id, isDeleted, vehicle}) => {
    const position = vehicle?.position;
    if (!vehicle || !position || isDeleted) return [];
    if (!(Math.abs(position.longitude) <= 180 && Math.abs(position.latitude) <= 90)) return [];
    return [{id, vehicle, position}];
  });
}

/** Resolves a vehicle route from the realtime trip descriptor or its scheduled trip. */
function getVehicleRouteIdentifier(
  vehicle: GTFSRealtimeVehiclePosition,
  trips: Map<string, GTFSRow>
) {
  const scheduledRoute = trips.get(vehicle.trip?.tripId ?? '')?.route_id;
  return vehicle.trip?.routeId || (typeof scheduledRoute === 'string' ? scheduledRoute : '');
}

/** Describes a vehicle with the available schedule and realtime fields. */
function getVehicleTooltip(
  {id, vehicle, position}: MappedVehicle,
  {routes, trips, stops}: ReturnType<typeof getScheduleMap>
) {
  const routeIdentifier = getVehicleRouteIdentifier(vehicle, trips);
  const route = routes.get(routeIdentifier);
  const routeName = [route?.route_short_name, route?.route_long_name].filter(Boolean).join(' · ');
  const identifiers = [...new Set([vehicle.vehicle?.label, vehicle.vehicle?.id].filter(Boolean))];
  const stopName = stops.get(vehicle.stopId ?? '')?.stop_name || vehicle.stopId;
  const age =
    vehicle.timestamp === undefined
      ? 'Unavailable'
      : `${Math.max(0, Math.floor(Date.now() / 1000 - vehicle.timestamp))} s ago`;

  return {
    text: [
      `Vehicle ${identifiers.join(' · ') || id}`,
      `Route: ${routeName || routeIdentifier || 'Unavailable'}`,
      `Trip: ${vehicle.trip?.tripId || 'Unavailable'}`,
      `Status: ${vehicle.currentStatus}`,
      stopName && `Stop: ${stopName}`,
      position.speed !== undefined && `Speed: ${position.speed.toFixed(1)} m/s`,
      position.bearing !== undefined && `Bearing: ${Math.round(position.bearing)}°`,
      `Position age: ${age}`
    ]
      .filter(Boolean)
      .join('\n')
  };
}

/** Lists the example feeds that work in the current environment. */
function getExampleFeeds(useMbtaProxy: boolean, useLocalSample: boolean): ExampleFeed[] {
  const sampleDataUrl = useLocalSample ? LOCAL_SAMPLE_DATA_URL : SAMPLE_DATA_URL;
  const feeds: ExampleFeed[] = [
    {
      identifier: 'helsinki',
      label: 'Helsinki trams and metro (sample)',
      scheduleUrl: `${sampleDataUrl}hsl-sample-gtfs.zip`,
      realtimeUrl: `${sampleDataUrl}hsl-simulated-vehicle-positions.pb`,
      viewState: HELSINKI_VIEW_STATE,
      refresh: false,
      simulatedVehicles: true,
      scheduleAttributions: [
        {
          prefix: 'Schedule: subset of ',
          link: {label: 'HSL open data', url: 'https://www.hsl.fi/en/opendata'},
          suffix: ', © Helsingin seudun liikenne HSL, CC BY 4.0. Route colors added.'
        }
      ],
      realtimeAttributions: [
        {prefix: 'Vehicles: simulated along the route shapes, not real positions.'}
      ]
    }
  ];
  if (useMbtaProxy) {
    feeds.push({
      identifier: 'mbta',
      label: 'MBTA (dev proxy only)',
      scheduleUrl: '/feeds/mbta/MBTA_GTFS.zip',
      realtimeUrl: '/feeds/mbta/realtime/VehiclePositions.pb',
      viewState: BOSTON_VIEW_STATE,
      refresh: true,
      simulatedVehicles: false,
      scheduleAttributions: [MBTA_ATTRIBUTION],
      realtimeAttributions: [MBTA_ATTRIBUTION]
    });
  }
  feeds.push({
    identifier: 'custom',
    label: 'Custom URL',
    scheduleUrl: '',
    realtimeUrl: '',
    viewState: HELSINKI_VIEW_STATE,
    refresh: true,
    simulatedVehicles: false,
    scheduleAttributions: [],
    realtimeAttributions: []
  });
  return feeds;
}

/** Reads the initial feed URLs and refresh interval from the page URL. */
function getInitialSettings(exampleFeeds: ExampleFeed[]) {
  const query = new URLSearchParams(window.location.search);
  const refresh = Number(query.get('refresh')) * 1000;
  const schedule = query.get('static');
  const realtime = query.get('realtime');
  const isCustom = schedule !== null || realtime !== null;
  const exampleFeed = isCustom
    ? {
        ...exampleFeeds[exampleFeeds.length - 1],
        scheduleUrl: schedule ?? '',
        realtimeUrl: realtime ?? ''
      }
    : exampleFeeds[0];
  return {
    exampleFeed,
    scheduleSelection: isCustom
      ? getCustomScheduleSelection(exampleFeed.scheduleUrl)
      : getExampleScheduleSelection(exampleFeed),
    realtimeSelection: isCustom
      ? getCustomRealtimeSelection(exampleFeed.realtimeUrl)
      : getExampleRealtimeSelection(exampleFeed),
    refreshInterval: refresh >= 1 && refresh <= 2_147_483_647 ? refresh : DEFAULT_REFRESH_INTERVAL
  };
}

/** URL input that applies the value only when its form is submitted. */
function FeedInput({
  label,
  initialUrl,
  onLoad
}: {
  /** Label displayed above the URL field. */
  label: string;
  /** URL shown when the app opens. */
  initialUrl: string;
  /** Applies the source URL. */
  onLoad: (url: string) => void;
}) {
  const inputId = React.useId();
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        onLoad(String(new FormData(event.currentTarget).get('url')).trim());
      }}
    >
      <label htmlFor={inputId}>{label}</label>
      <div className="gtfs-input-row">
        <input
          id={inputId}
          name="url"
          type="text"
          defaultValue={initialUrl}
          placeholder="https://…"
        />
        <button type="submit">Load</button>
      </div>
    </form>
  );
}

/** Shows routes and stops from GTFS Schedule and vehicles from GTFS Realtime. */
export default function App({
  useMbtaProxy = false,
  useLocalSample = false
}: {
  /** Adds the MBTA feeds when the Vite development proxy is available. */
  useMbtaProxy?: boolean;
  /** Loads the sample feed from the generated local `public/` files instead of deck.gl-data. */
  useLocalSample?: boolean;
} = {}) {
  const [exampleFeeds] = useState(() => getExampleFeeds(useMbtaProxy, useLocalSample));
  const [settings] = useState(() => getInitialSettings(exampleFeeds));
  const [exampleFeed, setExampleFeed] = useState(settings.exampleFeed);
  const [scheduleRequest, setScheduleRequest] = useState<ScheduleSelection>(
    settings.scheduleSelection
  );
  const [realtimeRequest, setRealtimeRequest] = useState<RealtimeSelection>(
    settings.realtimeSelection
  );
  const [zoom, setZoom] = useState(exampleFeed.viewState.zoom);
  const schedule = useFeed(scheduleRequest, loadSchedule);
  const realtime = useFeed(
    realtimeRequest,
    loadVehicles,
    getRealtimeRefreshInterval(realtimeRequest, settings.refreshInterval)
  );
  const scheduleMap = useMemo(() => getScheduleMap(schedule.data), [schedule.data]);
  const vehicles = useMemo(() => getMappedVehicles(realtime.data), [realtime.data]);
  const showStops = zoom >= STOP_MIN_ZOOM;
  const feedTimestamp = realtime.data?.header.timestamp;
  const layers = useMemo(
    () => [
      new PathLayer({
        id: 'gtfs-routes',
        data: scheduleMap.paths,
        getPath: route => route.path,
        getColor: route => route.color,
        getWidth: 2.5,
        widthUnits: 'pixels',
        jointRounded: true,
        capRounded: true,
        opacity: 0.8
      }),
      new ScatterplotLayer<Position>({
        id: 'gtfs-stops',
        data: scheduleMap.stopPositions,
        visible: showStops,
        getPosition: position => position,
        getRadius: 2.5,
        radiusUnits: 'pixels',
        getFillColor: [40, 53, 68],
        opacity: 0.65
      }),
      new ScatterplotLayer<MappedVehicle>({
        id: 'gtfs-vehicles',
        data: vehicles,
        getPosition: ({position}) => [position.longitude, position.latitude],
        getRadius: 6,
        radiusUnits: 'pixels',
        getFillColor: ({vehicle}) =>
          getRouteColor(
            scheduleMap.routes.get(getVehicleRouteIdentifier(vehicle, scheduleMap.trips))
          ),
        updateTriggers: {getFillColor: scheduleMap},
        stroked: true,
        getLineColor: [255, 255, 255],
        getLineWidth: 1.5,
        lineWidthUnits: 'pixels',
        pickable: true
      })
    ],
    [scheduleMap, showStops, vehicles]
  );

  /** Loads the selected example feed and moves the map to it, except for custom URLs. */
  function selectExampleFeed(identifier: string) {
    const selectedFeed = exampleFeeds.find(feed => feed.identifier === identifier);
    if (!selectedFeed) return;
    setExampleFeed(
      selectedFeed.identifier === 'custom'
        ? {...selectedFeed, viewState: exampleFeed.viewState}
        : selectedFeed
    );
    setScheduleRequest(getExampleScheduleSelection(selectedFeed));
    setRealtimeRequest(getExampleRealtimeSelection(selectedFeed));
  }

  /** Switches to a custom feed that keeps the current view and shows the given sources. */
  function switchToCustomFeed(scheduleSource: FeedSource, realtimeSource: FeedSource) {
    if (exampleFeed.identifier === 'custom') return;
    setExampleFeed({
      ...exampleFeeds[exampleFeeds.length - 1],
      scheduleUrl: typeof scheduleSource === 'string' ? scheduleSource : '',
      realtimeUrl: typeof realtimeSource === 'string' ? realtimeSource : '',
      viewState: exampleFeed.viewState
    });
  }

  /** Accepts one Schedule ZIP and one Realtime protobuf file per drop. */
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    const scheduleFile = files.find(file => /\.zip$/i.test(file.name));
    const realtimeFile = files.find(file => /\.pb$/i.test(file.name));
    if (scheduleFile || realtimeFile) {
      switchToCustomFeed(
        scheduleFile ?? scheduleRequest.source,
        realtimeFile ?? realtimeRequest.source
      );
    }
    if (scheduleFile) setScheduleRequest(getCustomScheduleSelection(scheduleFile));
    if (realtimeFile) setRealtimeRequest(getCustomRealtimeSelection(realtimeFile));
  }

  return (
    <div className="gtfs-map" onDragOver={event => event.preventDefault()} onDrop={handleDrop}>
      <DeckGL
        controller
        initialViewState={exampleFeed.viewState}
        onViewStateChange={({viewState}) => {
          if ('zoom' in viewState) setZoom(viewState.zoom);
        }}
        layers={layers}
        getTooltip={({object}) => (object ? getVehicleTooltip(object, scheduleMap) : null)}
      >
        <MapLibreMap mapStyle={MAP_STYLE} />
      </DeckGL>
      <aside className="gtfs-panel" aria-label="Transit feeds">
        <h2>GTFS Transit Map</h2>
        <label htmlFor="gtfs-example-feed">Example feed</label>
        <select
          id="gtfs-example-feed"
          value={exampleFeed.identifier}
          onChange={event => selectExampleFeed(event.target.value)}
        >
          {exampleFeeds.map(feed => (
            <option key={feed.identifier} value={feed.identifier}>
              {feed.label}
            </option>
          ))}
        </select>
        <FeedInput
          key={`schedule-${exampleFeed.scheduleUrl}`}
          label="Schedule URL"
          initialUrl={exampleFeed.scheduleUrl}
          onLoad={source => {
            switchToCustomFeed(source, realtimeRequest.source);
            setScheduleRequest(getCustomScheduleSelection(source));
          }}
        />
        <FeedInput
          key={`realtime-${exampleFeed.realtimeUrl}`}
          label="Vehicle positions URL"
          initialUrl={exampleFeed.realtimeUrl}
          onLoad={source => {
            switchToCustomFeed(scheduleRequest.source, source);
            setRealtimeRequest(getCustomRealtimeSelection(source));
          }}
        />
        <p>
          A custom URL must allow CORS. You can also drop a Schedule .zip or VehiclePositions .pb
          file.
        </p>
        <div className="gtfs-feed-status" aria-live="polite">
          {typeof scheduleRequest.source !== 'string' && (
            <p>Schedule file: {scheduleRequest.source.name}</p>
          )}
          {typeof realtimeRequest.source !== 'string' && (
            <p>Realtime file: {realtimeRequest.source.name}</p>
          )}
          {schedule.loading && <p>Loading schedule…</p>}
          {schedule.error && <p className="gtfs-error">Schedule: {schedule.error}</p>}
          {schedule.data && (
            <p>
              {scheduleMap.paths.length.toLocaleString()} route shapes ·{' '}
              {showStops ? 'Stops visible' : 'Zoom in to see stops'}
            </p>
          )}
          {realtime.loading && <p>Loading vehicle positions…</p>}
          {realtime.error && <p className="gtfs-error">Realtime: {realtime.error}</p>}
          {realtime.data && (
            <p>
              {vehicles.length.toLocaleString()}{' '}
              {realtimeRequest.simulatedVehicles ? 'simulated vehicles' : 'vehicles'}
              <br />
              Feed timestamp:{' '}
              {feedTimestamp === undefined
                ? 'Unavailable'
                : new Date(feedTimestamp * 1000).toLocaleString()}
            </p>
          )}
        </div>
        {getFeedAttributions(scheduleRequest, realtimeRequest).map(attribution => (
          <p key={getAttributionKey(attribution)} className="gtfs-attribution">
            {attribution.prefix}
            {attribution.link && <a href={attribution.link.url}>{attribution.link.label}</a>}
            {attribution.suffix}
          </p>
        ))}
      </aside>
    </div>
  );
}

/**
 * Mounts the standalone Vite example.
 * @param container Element that holds the app.
 * @param isDevelopmentServer Whether the Vite development server (and its MBTA proxy) runs.
 * @param localDataSetting Value of `VITE_GTFS_LOCAL_DATA`. `true` or `1` loads the generated
 *   local sample files on the development server. Other values load the published files.
 */
export function renderToDOM(
  container: HTMLElement,
  isDevelopmentServer: boolean,
  localDataSetting?: string | boolean
) {
  createRoot(container).render(
    <App
      useMbtaProxy={isDevelopmentServer}
      useLocalSample={shouldUseLocalSampleData(isDevelopmentServer, localDataSetting)}
    />
  );
}

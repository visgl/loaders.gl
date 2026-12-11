// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import {DeckGL} from '@deck.gl/react/legacy';
import {OrthographicView, type OrthographicViewState} from '@deck.gl/core';
import {ScatterplotLayer} from '@deck.gl/layers';
import {DSS} from './dss-background';
import {createHiPSLayer, getSkyDirection} from './hips-layer';
import type {HiPSImageMetadata} from '@loaders.gl/scientific/hips';
import {createZoomWidget} from './zoom-widget';
import {createPortal} from 'react-dom';
import {coverageWeights} from './refinement';
import {SkySample} from './sky-sample';
import {LoadingStatus} from './loading-status';
import {openGaia, type GaiaHatsSource} from './gaia-hats';
import {getHiPSTile} from '@loaders.gl/scientific/hips';

const SKY_VIEW = new OrthographicView({id: 'gaia-sky', flipY: false});
const MIN_FIELD = 2 ** -8;
const MAX_FIELD = 2 ** 5;
const ROOT = 'https://hipscat.cds.unistra.fr/HiPSCatService/I/355/gaiadr3';
const POINTS_PER_TILE = 1500;
const TILE_LIMIT = 16;
const CACHE_LIMIT = 48;
type Point = [longitude: number, latitude: number];

/** Field center from the nearby-galaxy catalog. */
const LARGE_MAGELLANIC_CLOUD: Point = [80.894167, -69.756111];
const RADIANS_PER_DEGREE = Math.PI / 180;

/** Parse the coordinate columns from a CDS catalog tile, retaining a bounded sample. */
export function parseGaiaTile(tsv: string): Point[] {
  const lines = tsv.split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const columns = line.replace(/^#\s*/, '').split('\t');
    const longitude = columns.findIndex((name) =>
      /^(ra|raj2000|ra_icrs|_raj2000)$/i.test(name.trim())
    );
    const latitude = columns.findIndex((name) =>
      /^(dec|dej2000|de_icrs|_dej2000)$/i.test(name.trim())
    );
    if (longitude < 0 || latitude < 0) continue;
    const points: Point[] = [];
    for (const row of lines.slice(index + 1)) {
      const fields = row.split('\t');
      if (!fields[longitude]?.trim() || !fields[latitude]?.trim()) continue;
      const rightAscension = Number(fields[longitude]);
      const declination = Number(fields[latitude]);
      if (
        Number.isFinite(rightAscension) &&
        Number.isFinite(declination) &&
        Math.abs(declination) <= 90
      ) {
        points.push([rightAscension, declination]);
        if (points.length === POINTS_PER_TILE) break;
      }
    }
    return points;
  }
  if (!tsv.trim()) return [];
  throw new Error('Gaia tile is missing its coordinate columns');
}

/** Read a single TSV cell while bounding the decoded payload size. */
async function loadTile(url: string, signal: AbortSignal): Promise<Point[]> {
  const response = await fetch(url, {signal});
  if (response.status === 404) return [];
  if (!response.ok || !response.body)
    throw new Error(`Gaia tile request failed (${response.status})`);
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let body = '';
  let length = 0;
  try {
    while (length < 512 * 1024) {
      const chunk = await reader.read();
      if (chunk.done) return parseGaiaTile(body + decoder.decode());
      length += chunk.value.length;
      body += decoder.decode(chunk.value, {stream: true});
    }
    return parseGaiaTile(body.slice(0, body.lastIndexOf('\n')));
  } finally {
    await reader.cancel();
  }
}

const skyCache = new Map<string, Point[]>();
/** Stream Gaia cells around the current equatorial view. */
export function GaiaSky({
  controls,
  initialCloud = false
}: {
  controls?: HTMLElement;
  initialCloud?: boolean;
}) {
  const map = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({width: 1, height: 1});
  const [zoomWidget] = useState(() => createZoomWidget(SKY_VIEW.id));
  useEffect(() => {
    const element = map.current!;
    const observer = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      if (width > 0 && height > 0) setSize({width, height});
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const [hatsSource, setHatsSource] = useState<GaiaHatsSource>();
  const [catalogSize, setCatalogSize] = useState<number>();
  const [showDss, setShowDss] = useState(initialCloud);
  const [showStars, setShowStars] = useState(!initialCloud);
  const [selectionKey, setSelectionKey] = useState('');
  const lastSelection = useRef<
    | {
        longitude: number;
        latitude: number;
        field: number;
        fieldHeight: number;
        format: string;
      }
    | undefined
  >(undefined);
  const [format, setFormat] = useState('hats');
  const [center, setCenter] = useState<Point>(initialCloud ? LARGE_MAGELLANIC_CLOUD : [266.4, -29]);
  const [field, setField] = useState(initialCloud ? 13 : 20);
  const [tiles, setTiles] = useState<Point[][]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [longitude, latitude] = center;
  const fieldHeight = (field * size.height) / size.width;
  const [metadata, setMetadata] = useState<HiPSImageMetadata>();
  const [imageStatus, setImageStatus] = useState('');
  const [imageOrder, setImageOrder] = useState<number>();
  const gigapixels =
    metadata?.tileWidth && metadata.skyFraction !== undefined
      ? (12 * 4 ** metadata.maxOrder * metadata.tileWidth ** 2 * metadata.skyFraction) / 1e9
      : undefined;
  useEffect(() => {
    const controller = new AbortController();
    DSS.getMetadata(controller.signal).then(setMetadata, (error) => {
      if (!controller.signal.aborted) setImageStatus(String(error));
    });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    openGaia(signal).then(
      (source) => {
        if (!signal.aborted) setHatsSource(source);
      },
      (error) => {
        if (!signal.aborted) {
          setStatus(String(error));
          setLoading(false);
        }
      }
    );
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!hatsSource) return;
    const controller = new AbortController();
    fetch(`${hatsSource.root}/properties`, {signal: controller.signal})
      .then(async (response) => {
        if (!response.ok) return;
        const count = Number(/^hats_nrows\s*=\s*(\d+)\s*$/m.exec(await response.text())?.[1]);
        if (!controller.signal.aborted && Number.isSafeInteger(count) && count > 0)
          setCatalogSize(count);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [hatsSource]);

  useEffect(() => {
    if (!showStars || (format === 'hats' && !hatsSource)) return;
    const timeout = setTimeout(() => {
      const previous = lastSelection.current;
      if (
        previous?.format === format &&
        previous.field === field &&
        previous.fieldHeight === fieldHeight &&
        Math.abs(((longitude - previous.longitude + 540) % 360) - 180) < field * 0.03 &&
        Math.abs(latitude - previous.latitude) < fieldHeight * 0.03
      ) {
        return;
      }
      lastSelection.current = {longitude, latitude, field, fieldHeight, format};
      const hats = format === 'hats' ? hatsSource : undefined;
      const order = Math.max(1, Math.min(11, Math.floor(Math.log2(100 / field))));
      const urls = new Set<string>();
      // Walk outward from the center so a dense field gets adjacent detail first.
      const steps = hats ? 24 : 4;
      const offsets: Point[] = [];
      for (let column = -steps; column <= steps; column++) {
        for (let row = -steps; row <= steps; row++)
          offsets.push([column / (2 * steps), row / (2 * steps)]);
      }
      offsets.sort(([x, y], [otherX, otherY]) => x * x + y * y - otherX * otherX - otherY * otherY);
      for (const [east, north] of offsets) {
        if (urls.size >= TILE_LIMIT) break;
        const planeWidth = 2 * Math.tan((field * RADIANS_PER_DEGREE) / 2);
        const [ra, dec] = getSkyDirection(
          [longitude, latitude],
          planeWidth * east,
          planeWidth * (fieldHeight / field) * north
        );
        if (hats) {
          const url = hats.getPartitionUrl(ra, dec);
          if (url) urls.add(url);
        } else {
          const {pixel} = getHiPSTile(order, ra, dec);
          urls.add(
            `${ROOT}/Norder${order}/Dir${Math.floor(pixel / 10000) * 10000}/Npix${pixel}.tsv`
          );
        }
      }
      setSelectionKey(
        JSON.stringify({
          urls: [...urls].slice(0, TILE_LIMIT),
          footprint: [longitude, latitude, field, fieldHeight / field]
        })
      );
    }, 150);
    return () => clearTimeout(timeout);
  }, [longitude, latitude, field, fieldHeight, format, hatsSource, showStars]);

  useEffect(() => {
    if (!selectionKey || !showStars) return;
    const controller = new AbortController();
    const {urls, footprint} = JSON.parse(selectionKey) as {
      urls: string[];
      footprint: [number, number, number, number];
    };
    const keyFor = (url: string) =>
      url.endsWith('.parquet') ? url + '#' + footprint.join('/') : url;
    const displayed = new Map<string, Point[]>();
    for (const url of urls) {
      const points = skyCache.get(keyFor(url));
      if (points) {
        skyCache.delete(keyFor(url));
        skyCache.set(keyFor(url), points);
        displayed.set(url, points);
      }
    }
    const queue = urls.filter((url) => !displayed.has(url));
    if (displayed.size || !queue.length) setTiles([...displayed.values()]);
    setStatus('');
    setLoading(Boolean(queue.length));
    let missed = 0;
    let lastError = '';
    void Promise.all(
      Array.from({length: 4}, async () => {
        for (
          let url = queue.shift();
          url !== undefined && !controller.signal.aborted;
          url = queue.shift()
        ) {
          try {
            let points: Point[];
            if (url.endsWith('.parquet') && hatsSource) {
              const sample = new SkySample(...footprint, POINTS_PER_TILE);
              let batches = 0;
              for await (const batch of hatsSource.readPartition(
                url,
                controller.signal,
                false,
                true
              )) {
                if (controller.signal.aborted) return;
                sample.add(batch);
                if (batches++ % 24 === 0 && sample.points.length) {
                  displayed.set(url, sample.points.slice());
                  setTiles([...displayed.values()]);
                }
              }
              points = sample.points;
            } else points = await loadTile(url, controller.signal);
            if (controller.signal.aborted) return;
            skyCache.delete(keyFor(url));
            skyCache.set(keyFor(url), points);
            if (skyCache.size > CACHE_LIMIT) skyCache.delete(skyCache.keys().next().value!);
            displayed.set(url, points);
            setTiles([...displayed.values()]);
          } catch (error) {
            missed++;
            lastError = String(error);
          }
        }
      })
    ).then(() => {
      if (!controller.signal.aborted) {
        setStatus(missed ? `${missed} Gaia tile requests failed. ${lastError}` : '');
        setTiles([...displayed.values()]);
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [selectionKey, hatsSource, attempt, showStars]);

  const points = React.useMemo(() => tiles.flat(), [tiles]);
  const fieldToPlane = (angle: number) =>
    (2 * Math.tan((angle * RADIANS_PER_DEGREE) / 2)) / RADIANS_PER_DEGREE;
  const viewState: OrthographicViewState = {
    target: [-longitude, latitude, 0],
    zoom: Math.log2(size.width / fieldToPlane(field)),
    minZoom: Math.log2(size.width / fieldToPlane(MAX_FIELD)),
    maxZoom: Math.log2(size.width / fieldToPlane(MIN_FIELD))
  };
  const sineLatitude = Math.sin(latitude * RADIANS_PER_DEGREE);
  const cosineLatitude = Math.cos(latitude * RADIANS_PER_DEGREE);
  /** Project both star positions and retained HiPS image corners onto the current tangent plane. */
  function projectDirection([rightAscension, declination]: Point): Point {
    const difference = (rightAscension - longitude) * RADIANS_PER_DEGREE;
    const sineDeclination = Math.sin(declination * RADIANS_PER_DEGREE);
    const cosineDeclination = Math.cos(declination * RADIANS_PER_DEGREE);
    const cosineDifference = Math.cos(difference);
    const depth =
      sineLatitude * sineDeclination + cosineLatitude * cosineDeclination * cosineDifference;
    if (depth <= 0) return [1000, 1000];
    const east = (cosineDeclination * Math.sin(difference)) / depth;
    const north =
      (cosineLatitude * sineDeclination - sineLatitude * cosineDeclination * cosineDifference) /
      depth;
    return [-longitude - east / RADIANS_PER_DEGREE, latitude + north / RADIANS_PER_DEGREE];
  }
  const backgroundLayer =
    showDss &&
    metadata &&
    createHiPSLayer(DSS, metadata, center, projectDirection, (message, order) => {
      setImageStatus(message);
      setImageOrder(order);
    });
  const weights = React.useMemo(
    () =>
      coverageWeights(
        points.map(([rightAscension, declination]) => ({rightAscension, declination})),
        Math.min(16, Math.max(5, Math.round(Math.log2(1000 / field))))
      ),
    [points, field]
  );
  const pointLayer = new ScatterplotLayer<Point>({
    id: 'gaia-sky-stars',
    data: points,
    coordinateSystem: 'cartesian',
    radiusUnits: 'pixels',
    getRadius: 1.5,
    getFillColor: (_, {index}) => [187, 211, 255, weights[index]],
    transitions: {getFillColor: {duration: 450, enter: () => [187, 211, 255, 0]}},
    getPosition: projectDirection,
    updateTriggers: {getPosition: [longitude, latitude], getFillColor: [field]}
  });

  return (
    <section className="gaia-sky">
      <div className="celestial-sky-map" ref={map} aria-label="Gaia DR3 sky map">
        <DeckGL
          views={SKY_VIEW}
          widgets={[zoomWidget]}
          controller
          viewState={viewState}
          layers={[backgroundLayer || null, showStars ? pointLayer : null]}
          onViewStateChange={({viewState: nextState}) => {
            const next = nextState as OrthographicViewState;
            if (next.target) {
              setCenter([
                ((-next.target[0] % 360) + 360) % 360,
                Math.max(-90, Math.min(90, next.target[1]))
              ]);
            }
            const zoom = Array.isArray(next.zoom) ? next.zoom[0] : next.zoom;
            if (typeof zoom === 'number') {
              setField(
                Math.max(
                  MIN_FIELD,
                  Math.min(
                    MAX_FIELD,
                    (2 * Math.atan((size.width * RADIANS_PER_DEGREE) / (2 * 2 ** zoom))) /
                      RADIANS_PER_DEGREE
                  )
                )
              );
            }
          }}
        />
        {((showStars && loading) || (showDss && imageOrder === undefined && !imageStatus)) && (
          <div className="celestial-map-status">
            <LoadingStatus>
              {showDss && imageOrder === undefined && !imageStatus
                ? 'Loading DSS2 imagery…'
                : 'Loading Gaia catalog tiles…'}
            </LoadingStatus>
          </div>
        )}
      </div>
      {controls &&
        createPortal(
          <aside aria-label="Gaia Sky controls">
            <label className="celestial-destination">
              <span>Explore</span>
              <select
                value=""
                onChange={(event) => {
                  const cloud = event.target.value === 'lmc';
                  setCenter(cloud ? LARGE_MAGELLANIC_CLOUD : [266.4, -29]);
                  setField(cloud ? 13 : 20);
                  setShowDss(true);
                }}
              >
                <option value="" disabled>
                  Jump to a destination
                </option>
                <option value="lmc">Large Magellanic Cloud (LMC)</option>
                <option value="center">Galactic center</option>
              </select>
            </label>
            <fieldset>
              <legend>Layers</legend>
              <label>
                <input
                  type="checkbox"
                  checked={showStars}
                  onChange={(event) => setShowStars(event.target.checked)}
                />{' '}
                Gaia star points
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showDss}
                  onChange={(event) => setShowDss(event.target.checked)}
                />{' '}
                DSS2 optical imagery
              </label>
            </fieldset>
            {catalogSize !== undefined && (
              <p>Gaia DR3 · {(catalogSize / 1e9).toFixed(2)} G sources</p>
            )}
            {gigapixels !== undefined && (
              <p>DSS2 · ≈{Math.round(gigapixels).toLocaleString()} Gpx</p>
            )}
            {showDss && imageOrder !== undefined && <small>DSS2 HiPS order {imageOrder}</small>}
            {showDss && imageStatus && <p role="status">{imageStatus}</p>}
            <label>
              Field width{' '}
              <input
                type="range"
                min={-8}
                max={5}
                step={0.25}
                value={Math.log2(field)}
                onChange={(event) => setField(2 ** event.target.valueAsNumber)}
              />
            </label>
            <label>
              Catalog format{' '}
              <select value={format} onChange={(event) => setFormat(event.target.value)}>
                <option value="hats">MAST HATS Parquet</option>
                <option value="hips">CDS HiPS TSV</option>
              </select>
            </label>
            <output>
              {field.toPrecision(3)}° · {tiles.length} tiles ·{' '}
              {tiles.reduce((count, tile) => count + tile.length, 0).toLocaleString()} loaded points
            </output>
            {status && (
              <p role="status">
                {status}{' '}
                <button type="button" onClick={() => setAttempt(attempt + 1)}>
                  Retry
                </button>
              </p>
            )}
          </aside>,
          controls
        )}
    </section>
  );
}

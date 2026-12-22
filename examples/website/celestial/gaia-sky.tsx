// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import {DeckGL} from '@deck.gl/react';
import {OrthographicView, type OrthographicViewState} from '@deck.gl/core';
import {ScatterplotLayer} from '@deck.gl/layers';
import {DSS} from './dss-background';
import {createHiPSLayer} from './hips-layer';
import type {HiPSImageMetadata} from '@loaders.gl/scientific/hips';
import {createZoomWidget} from './zoom-widget';
import {createPortal} from 'react-dom';
import {coverageWeights} from './refinement';
import {LoadingStatus} from './loading-status';
import {useSkyCatalog} from './use-sky-catalog';
const SKY_VIEW = new OrthographicView({id: 'gaia-sky', flipY: false});
const MIN_FIELD = 2 ** -8;
const MAX_FIELD = 2 ** 5;
type Point = [longitude: number, latitude: number];

/** Field center from the nearby-galaxy catalog. */
const LARGE_MAGELLANIC_CLOUD: Point = [80.894167, -69.756111];
const RADIANS_PER_DEGREE = Math.PI / 180;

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

  const [showDss, setShowDss] = useState(true);
  const [showStars, setShowStars] = useState(!initialCloud);
  const [format, setFormat] = useState('hats');
  const [center, setCenter] = useState<Point>(initialCloud ? LARGE_MAGELLANIC_CLOUD : [266.4, -29]);
  const [field, setField] = useState(initialCloud ? 13 : 20);
  const [longitude, latitude] = center;
  const fieldHeight = (field * size.height) / size.width;

  const {tiles, progress, loading, status, catalogSize, retry} = useSkyCatalog(
    center,
    field,
    fieldHeight,
    format,
    showStars
  );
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
          // The star fade-in uses attribute transitions, which need WebGL2
          deviceProps={{type: 'webgl'}}
          views={SKY_VIEW}
          widgets={[zoomWidget]}
          controller
          viewState={viewState}
          layers={[backgroundLayer || null, showStars ? pointLayer : null]}
          onViewStateChange={({viewState: nextState}) => {
            const next = nextState as OrthographicViewState;
            if (next.target) {
              // Keep the camera target continuous across the right-ascension meridian.
              setCenter([-next.target[0], Math.max(-90, Math.min(90, next.target[1]))]);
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
            <LoadingStatus progress={showStars && loading ? progress : undefined}>
              {showStars && loading ? 'Streaming Gaia stars…' : 'Loading DSS2 imagery…'}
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
                <button type="button" onClick={retry}>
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

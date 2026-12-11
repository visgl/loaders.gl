// SPDX-License-Identifier: MIT
import {CATALOGS, CATALOG_KEYS, formatDistance, getEquatorialPosition} from './catalog';
import {GALACTIC_CENTER} from './galactic-axis';
import type {BrightnessMode} from './photometry';
import {GAIA_REGIONS} from './gaia-hats-stars';
import type {AtlasState} from './use-atlas';
import {DESTINATIONS, HOME, STOPS} from './use-atlas-camera';

/** Docked atlas controls. The panel manager owns the host element. */
export function AtlasControls({state}: {state: AtlasState}) {
  const {
    atlas,
    catalogs,
    overview,
    exposure,
    setExposure,
    visible,
    setVisible,
    brightness,
    setBrightness,
    showAxis,
    setShowAxis,
    photographs,
    setPhotographs,
    error,
    highlights,
    cloud,
    survey
  } = state;
  const {selection, setSelection, approach, stopMotion, navigate, galaxy} = state.camera;
  const {detailStars} = state.stream;
  return (
    <aside aria-label="Gaia">
      <Navigation state={state} />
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
          {galaxy.name} · {survey.status || (survey.layer ? 'DSS2 optical field' : 'Loading DSS2…')}
        </small>
      )}
      <StreamStats state={state} />
      <fieldset>
        <legend>Catalogs</legend>
        {CATALOG_KEYS.map((key) => (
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
                    key === 'galaxies' ? 'spiral-2' : key === 'holes' ? 'black-hole' : 'planet'
                  ]
                }
              />
            )}
            {CATALOGS[key].label}
            <small>
              {(key === 'stars'
                ? detailStars.length + (cloud ? 0 : overview.length + (catalogs.stars?.length || 0))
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
            if (object) {
              stopMotion();
              approach(object);
            } else setSelection(undefined);
          }}
        >
          <option value="">Choose or click a point</option>
          {selection && !highlights.includes(selection) && <option>{selection.name}</option>}
          {highlights.map((object) => (
            <option key={object.name}>{object.name}</option>
          ))}
        </select>
      </label>
    </aside>
  );
}
/** Choose a destination or control the camera directly. */
function Navigation({state}: {state: AtlasState}) {
  const {catalogs} = state;
  const {
    view,
    setView,
    orbit,
    setOrbit,
    tour,
    setTour,
    density,
    setDensity,
    setSelection,
    setHover,
    navigate,
    stopMotion,
    approach
  } = state.camera;
  return (
    <>
      <div className="gaia-actions">
        {DESTINATIONS.map(({name, label, image}) => {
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
              <img alt="" src={state.assetPath + image} />
              {label}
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
          {tour < 0 ? 'Start tour' : 'Stop tour ' + (tour + 1) + '/' + (DESTINATIONS.length + 2)}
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
            const target = catalogs.galaxies?.find((item) => item.name === event.target.value);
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

          {DESTINATIONS.map(({name, title}) => (
            <option key={name} value={name} disabled={!catalogs.galaxies}>
              {title}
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
    </>
  );
}
/** Report the measured sample separately from the streaming workload. */
function StreamStats({state}: {state: AtlasState}) {
  const {streaming, setStreaming, cloud, liveGaia, visible, overview} = state;
  const {galaxy, density} = state.camera;
  const {hatsStatus, hatsLoading, sectorKey, sectors, detailStars} = state.stream;
  /** Explain why a stream is paused before reporting request progress. */
  function describeStream() {
    if (!streaming) return 'Paused';
    if (density) return 'Fixed density sample';
    if (!visible.stars) return 'Stars hidden';
    if (galaxy && !cloud) return 'No resolved sample';
    if (!liveGaia) return 'Zoom in for detail';
    if (hatsStatus) return 'Stream interrupted';
    return hatsLoading || !sectorKey ? 'Streaming' : 'Ready';
  }
  return (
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
        {describeStream()} ·{' '}
        {cloud
          ? cloud.galaxy.name + ' candidates · assumed ' + formatDistance(cloud.galaxy.distance)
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
              {sectors.reduce((count, sector) => count + sector.rows, 0).toLocaleString()} rows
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
  );
}

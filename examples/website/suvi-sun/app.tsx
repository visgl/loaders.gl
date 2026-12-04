// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {OrthographicView} from '@deck.gl/core';
import {BitmapLayer, PathLayer} from '@deck.gl/layers';

import DeckGL from '@deck.gl/react/legacy';
import {parse} from '@loaders.gl/core';
import type {
  FITSData,
  FITSHeader,
  FITSImage,
  FITSLoaderOptions,
  FITSWCS
} from '@loaders.gl/scientific/fits';
import {FITSLoader, getFITSWCS} from '@loaders.gl/scientific/fits';
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';

import {
  colorIndicesToRGBA,
  getAutoRange,
  getColorRampCSS,
  imageToColorIndices
} from './src/colormaps';
import {FrameCache} from './src/frame-cache';
import {useFramePlayer} from './src/frame-player';
import {getGridLines, getLimb, getSolarGeometry, type SolarGeometry} from './src/solar-grid';
import {
  listRecentFiles,
  MAX_SEARCH_DAYS,
  SUVI_CHANNELS,
  type SUVIChannel,
  selectFrames
} from './src/suvi-files';

/** NOAA SWPC list of the X-ray flares of the last 7 days. */
const FLARES_URL = 'https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json';
/** Delay between frames during play: about 4 frames a second. */
const PLAY_DELAY_MS = 250;
/** Number of frames to load before play reaches them. */
const PREFETCH_COUNT = 8;
/** URL prefix of the test frames in test mode. */
const TEST_FRAME_URL = 'test-frame-';
/** Image width of the initial view in arcseconds. The solar disk is about 1950 arcseconds wide. */
const INITIAL_VIEW_SIZE = 2600;
/** Decode only HDU 1, the image. HDU 2 is a table of the source images. */
const FITS_OPTIONS: FITSLoaderOptions = {fits: {hdus: [1]}};

/** One sentence for each channel: what the channel shows. */
const CHANNEL_TEXT: Record<SUVIChannel, string> = {
  '094': 'Very hot flare plasma, near 6 million kelvin.',
  '131': 'Flare plasma near 10 million kelvin, and cooler plasma near 400 000 kelvin.',
  '171': 'The quiet corona and coronal loops, near 700 000 kelvin.',
  '195': 'The corona near 1.5 million kelvin. Coronal holes show as dark areas.',
  '284': 'Active regions near 2 million kelvin.',
  '304':
    'The chromosphere and transition region near 50 000 kelvin, with filaments and prominences.'
};

/** One frame of the time slider. */
type FrameSlot = {
  /** Quarter hour of the slot. */
  time: Date;
  /** URL of the file nearest to the slot time. */
  url: string;
};

/** A decoded frame. */
type Frame = {
  /** Colour table indices, top row first. */
  indices: Uint8Array;
  /** Image width in pixels (NAXIS1). */
  width: number;
  /** Image height in pixels (NAXIS2). */
  height: number;
  /** Corners of the image in arcseconds: bottom left, top left, top right, bottom right. */
  bounds: [[number, number], [number, number], [number, number], [number, number]];
  /** Observer geometry for the grid and the limb. */
  geometry: SolarGeometry;
  /** Exposure time from DATE-OBS. */
  time: Date | null;
  /** YAW_FLIP keyword. 0 when absent. */
  yawFlip: number;
};

/** One flare of the SWPC list. */
type Flare = {
  /** Peak time. */
  peak: Date;
  /** Flare class at the peak, for example `M1.2`. */
  label: string;
};

/** Props of the example. */
export type AppProps = {
  /** Hides the panel when the example is embedded in another UI. */
  hideChrome?: boolean;
  /** Content of the website page, shown in the panel. */
  children?: React.ReactNode;
  /** A FITS file to show instead of the NOAA data. For tests. */
  testFrame?: ArrayBuffer;
  /** FITS files with their slot times, to show instead of the NOAA data. For tests. */
  testFrames?: TestFrame[];
};

/** One frame of test data. */
export type TestFrame = {
  /** Slot time of the frame. */
  time: Date;
  /** FITS file. */
  data: ArrayBuffer;
};

/**
 * Shows the newest 24 hours of GOES-19 SUVI images of the Sun that NOAA has posted.
 * The example reads the FITS files from NOAA NCEI in the browser.
 */
export default function App(props: AppProps = {}) {
  const testFrame = props.testFrame ?? getQueryTestFrame();
  const testFrames = useMemo(
    () => props.testFrames ?? (testFrame ? [{time: new Date(0), data: testFrame}] : null),
    [props.testFrames, testFrame]
  );
  const isTest = Boolean(testFrames) || hasTestQuery();

  const containerRef = useRef<HTMLDivElement>(null);
  const [channel, setChannel] = useState<SUVIChannel>('304');
  const [slots, setSlots] = useState<FrameSlot[]>([]);
  const [index, setIndex] = useState(0);
  const [framesLoaded, setFramesLoaded] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [listing, setListing] = useState(true);
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [flares, setFlares] = useState<Flare[]>([]);
  const [initialViewState, setInitialViewState] = useState({target: [0, 0, 0], zoom: -2});

  const channelRef = useRef(channel);
  channelRef.current = channel;
  const cache = useMemo(
    () =>
      new FrameCache<Frame>(async url => {
        const buffer = url.startsWith(TEST_FRAME_URL)
          ? testFrames?.[Number(url.slice(TEST_FRAME_URL.length))]?.data
          : await fetchArrayBuffer(url);
        if (!buffer) {
          throw new Error('No test frame. Give a testFrame prop.');
        }
        const frame = await decodeFrame(buffer);
        setFramesLoaded(count => count + 1);
        return frame;
      }),
    [testFrames]
  );
  // Fit the image to the view.
  useLayoutEffect(() => {
    const element = containerRef.current;
    const size = element ? Math.min(element.clientWidth, element.clientHeight) : 0;
    if (size > 0) {
      setInitialViewState({target: [0, 0, 0], zoom: Math.log2(size / INITIAL_VIEW_SIZE)});
    }
  }, []);

  // List the files of the channel.
  useEffect(() => {
    let cancelled = false;
    setPlaying(false);
    setError(null);
    setNotes([]);
    setSlots([]);
    // Keep the memory for the selected channel only.
    cache.removeFrames(url => {
      const urlChannel = getChannelOfUrl(url);
      return urlChannel !== null && urlChannel !== channel;
    });
    if (isTest) {
      const testSlots = (testFrames ?? []).map((testData, testIndex) => ({
        time: testData.time,
        url: `${TEST_FRAME_URL}${testIndex}`
      }));
      setSlots(testSlots);
      setIndex(Math.max(0, testSlots.length - 1));
      if (testSlots.length === 0) {
        setError('No test frame. Give a testFrame prop.');
      }
      setListing(false);
      return;
    }
    setListing(true);
    const now = new Date();
    listRecentFiles(channel, now, fetchText, url => {
      if (!cancelled) {
        setNotes(current => [
          ...current,
          `Cannot read the file list ${url.split('/').slice(-4, -1).join('-')}. Images of that day are missing.`
        ]);
      }
    })
      .then(files => {
        if (cancelled) return;
        if (files.length === 0) {
          throw new Error(`NOAA has no SUVI files for the last ${MAX_SEARCH_DAYS} days.`);
        }
        const nextSlots = selectFrames(files, files[files.length - 1].start);
        setSlots(nextSlots);
        setIndex(nextSlots.length - 1);
      })
      .catch(listError => {
        if (!cancelled) setError(listError.message);
      })
      .finally(() => {
        if (!cancelled) setListing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cache, channel, isTest, testFrames]);

  // Load the flare list once.
  useEffect(() => {
    if (isTest) return;
    let cancelled = false;
    fetch(FLARES_URL)
      .then(response => (response.ok ? response.json() : []))
      .then(json => {
        if (!cancelled) setFlares(parseFlares(json));
      })
      .catch(() => {
        // The flare marks are optional. The images work without them.
      });
    return () => {
      cancelled = true;
    };
  }, [isTest]);

  // Load, show and play the frames. A failed frame does not stop play.
  const slot = slots[index];
  const urls = useMemo(() => slots.map(frameSlot => frameSlot.url), [slots]);
  const player = useFramePlayer({
    cache,
    urls,
    index,
    setIndex,
    playing,
    delayMs: PLAY_DELAY_MS,
    prefetchCount: PREFETCH_COUNT,
    onStop: () => setPlaying(false)
  });
  const shownFrame = player.shown;
  const shown = useMemo(() => {
    if (!shownFrame) return null;
    const {url, frame: shownData} = shownFrame;
    const frameChannel = getChannelOfUrl(url) ?? channelRef.current;
    const image = colorIndicesToRGBA(
      shownData.indices,
      shownData.width,
      shownData.height,
      frameChannel
    );
    return {url, frame: shownData, image};
  }, [shownFrame]);

  const frame = shown?.frame;
  const gridLines = useMemo(() => (frame ? getGridLines(frame.geometry) : []), [frame]);
  const limb = useMemo(() => (frame ? getLimb(frame.geometry) : []), [frame]);
  const view = useMemo(() => new OrthographicView({id: 'sun', controller: true, flipY: false}), []);

  const layers = [
    shown &&
      new BitmapLayer({
        id: 'suvi-image',
        image: shown.image,
        bounds: shown.frame.bounds
      }),
    showGrid &&
      frame &&
      new PathLayer({
        id: 'suvi-grid',
        data: gridLines,
        getPath: (line: Array<[number, number]>) => line,
        getColor: [255, 255, 255, 70],
        getWidth: 1,
        widthUnits: 'pixels'
      }),
    showGrid &&
      frame &&
      new PathLayer({
        id: 'suvi-limb',
        data: [limb],
        getPath: (line: Array<[number, number]>) => line,
        getColor: [255, 255, 255, 140],
        getWidth: 1.5,
        widthUnits: 'pixels'
      })
  ].filter(Boolean);

  const time = frame?.time ?? slot?.time ?? null;
  const status = listing
    ? 'Loading the file lists…'
    : slot && !player.isSettled
      ? 'Loading the frame…'
      : null;
  const shownRange =
    slots.length > 0
      ? `Shown: ${formatTime(slots[0].time)} to ${formatTime(slots[slots.length - 1].time)}`
      : null;
  const frameError =
    player.frameError && slot
      ? `Cannot load the frame of ${formatTime(slot.time)}: ${player.frameError}`
      : null;
  const skippedNote =
    player.skippedCount > 0
      ? `${player.skippedCount} ${player.skippedCount === 1 ? 'frame' : 'frames'} skipped because they did not load.`
      : null;

  return (
    <div
      ref={containerRef}
      data-frames-loaded={framesLoaded}
      style={{position: 'relative', height: '100%', background: '#000', overflow: 'hidden'}}
    >
      <DeckGL views={view} initialViewState={initialViewState as never} layers={layers} />
      {!props.hideChrome ? (
        <aside style={panelStyle}>
          <div style={{color: '#ffb36b', fontSize: 11, fontWeight: 700, letterSpacing: 1.2}}>
            GOES-19 SUVI · FITS
          </div>
          <h2 style={{fontSize: 20, lineHeight: 1.15, margin: '5px 0 8px'}}>
            The Sun, last 24 hours of data
          </h2>
          {props.children ? (
            <div style={{marginBottom: 12, color: '#d6d0c8'}}>{props.children}</div>
          ) : null}

          <div style={{display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8}}>
            {SUVI_CHANNELS.map(value => (
              <button
                key={value}
                type="button"
                aria-pressed={value === channel}
                onClick={() => setChannel(value)}
                style={{
                  ...buttonStyle,
                  minWidth: 0,
                  background: value === channel ? 'rgba(255, 170, 90, 0.4)' : buttonStyle.background
                }}
              >
                {Number(value)} Å
              </button>
            ))}
          </div>
          <div style={{marginBottom: 10, color: '#d6d0c8'}}>{CHANNEL_TEXT[channel]}</div>

          <div style={{display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6}}>
            <button
              type="button"
              disabled={slots.length < 2}
              onClick={() => setPlaying(!playing)}
              style={buttonStyle}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
            <strong style={{fontSize: 15}}>{time ? formatTime(time) : '–'}</strong>
          </div>
          {shownRange ? (
            <div style={{marginBottom: 4, color: '#d6d0c8', fontSize: 12}}>{shownRange}</div>
          ) : null}
          <TimeSlider
            slots={slots}
            index={index}
            flares={flares}
            onIndexChange={nextIndex => {
              setPlaying(false);
              setIndex(nextIndex);
            }}
          />

          <div
            style={{
              height: 10,
              borderRadius: 5,
              margin: '10px 0 2px',
              background: getColorRampCSS(channel)
            }}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              color: '#a39a90',
              fontSize: 11
            }}
          >
            <span>Dim</span>
            <span>Log scale</span>
            <span>Bright</span>
          </div>

          <label style={{display: 'flex', alignItems: 'center', gap: 6, marginTop: 10}}>
            <input
              type="checkbox"
              checked={showGrid}
              onChange={event => setShowGrid(event.target.checked)}
            />
            Show the 15° latitude and longitude grid and the limb
          </label>

          {frame && frame.yawFlip !== 0 ? (
            <div style={noteStyle}>
              The header has YAW_FLIP = {frame.yawFlip}: the spacecraft was turned. NOAA turns L2
              images to solar north.
            </div>
          ) : null}
          {status ? <div style={{marginTop: 10, color: '#ffb36b'}}>{status}</div> : null}
          {notes.map(note => (
            <div key={note} style={noteStyle}>
              {note}
            </div>
          ))}
          {skippedNote ? <div style={noteStyle}>{skippedNote}</div> : null}
          {error ? <div style={errorStyle}>{error}</div> : null}
          {player.stopMessage ? <div style={errorStyle}>{player.stopMessage}</div> : null}
          {frameError ? <div style={errorStyle}>{frameError}</div> : null}

          <p style={{margin: '12px 0 0', color: '#a39a90', fontSize: 11}}>
            The slider shows the newest 24 hours that NOAA has posted. NOAA NCEI posts each day
            about one day later, so the data is often one or more days old. The browser reads the
            FITS files directly from NOAA.
          </p>
          <p style={{margin: '6px 0 0', color: '#a39a90', fontSize: 11}}>
            Images: NOAA NCEI, GOES-19 SUVI L2, public domain. Flares: NOAA SWPC. Not for
            operational use.
          </p>
        </aside>
      ) : null}
    </div>
  );
}

/** Mounts the example into a DOM container. */
export function renderToDOM(container: HTMLElement = document.body): void {
  createRoot(container).render(<App />);
}

/** The time slider with flare marks at the peak times. */
function TimeSlider(props: {
  /** Frames of the slider. */
  slots: FrameSlot[];
  /** Selected frame. */
  index: number;
  /** Flares to mark. */
  flares: Flare[];
  /** Called when the user selects a frame. */
  onIndexChange: (index: number) => void;
}) {
  const {slots, index, flares, onIndexChange} = props;
  const {marks, gapCount} = useMemo(() => getFlareMarks(slots, flares), [slots, flares]);
  const last = Math.max(1, slots.length - 1);
  return (
    <div>
      <input
        aria-label="Frame time"
        type="range"
        min={0}
        max={Math.max(0, slots.length - 1)}
        step={1}
        value={Math.min(index, Math.max(0, slots.length - 1))}
        disabled={slots.length < 2}
        onChange={event => onIndexChange(Number(event.target.value))}
        style={{width: '100%', accentColor: '#ffb36b', margin: 0}}
      />
      <div style={{position: 'relative', height: marks.length ? 26 : 0, margin: '0 7px'}}>
        {marks.map(mark => {
          const major = mark.label.startsWith('M') || mark.label.startsWith('X');
          return (
            <button
              key={`${mark.label}-${mark.peak.getTime()}-${mark.index}`}
              type="button"
              title={`${mark.label} flare, peak ${formatTime(mark.peak)}`}
              onClick={() => onIndexChange(mark.index)}
              style={{
                position: 'absolute',
                left: `${(mark.index / last) * 100}%`,
                transform: 'translateX(-50%)',
                top: 0,
                padding: 0,
                border: 0,
                background: 'none',
                color: major ? '#ffd27a' : '#a39a90',
                cursor: 'pointer',
                font: 'inherit',
                fontSize: 10,
                lineHeight: 1
              }}
            >
              <div
                style={{
                  width: 2,
                  height: major ? 9 : 6,
                  margin: '0 auto',
                  background: 'currentColor'
                }}
              />
              {major ? mark.label : null}
            </button>
          );
        })}
      </div>
      {marks.length || gapCount ? (
        <div style={{color: '#a39a90', fontSize: 11}}>
          {marks.length ? `Marks: flare peaks (${marks.length}). Select a mark to go to it.` : null}
          {gapCount ? ` ${getGapNote(gapCount)}` : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Puts each flare that peaks in the slider time span on the nearest frame.
 * A flare gets a mark only when that frame is within half a slot step (7.5 minutes) of the peak.
 * A flare in an archive gap has no nearby image: it is counted in `gapCount` and gets no mark.
 */
function getFlareMarks(
  slots: FrameSlot[],
  flares: Flare[]
): {marks: Array<Flare & {index: number}>; gapCount: number} {
  if (slots.length < 2) return {marks: [], gapCount: 0};
  const halfStep = 7.5 * 60_000;
  const start = slots[0].time.getTime() - halfStep;
  const end = slots[slots.length - 1].time.getTime() + halfStep;
  const marks: Array<Flare & {index: number}> = [];
  let gapCount = 0;
  for (const flare of flares) {
    const peak = flare.peak.getTime();
    if (peak < start || peak > end) continue;
    let best = 0;
    for (let index = 1; index < slots.length; index++) {
      if (
        Math.abs(slots[index].time.getTime() - peak) < Math.abs(slots[best].time.getTime() - peak)
      ) {
        best = index;
      }
    }
    if (Math.abs(slots[best].time.getTime() - peak) > halfStep) {
      gapCount++;
      continue;
    }
    marks.push({...flare, index: best});
  }
  return {marks, gapCount};
}

/** The panel note for flares that peaked in an archive gap. */
function getGapNote(count: number): string {
  return count === 1
    ? '1 flare peaked in a gap with no image and has no mark.'
    : `${count} flares peaked in a gap with no image and have no mark.`;
}

/** Reads peak times and classes from the SWPC flare JSON. */
function parseFlares(json: unknown): Flare[] {
  if (!Array.isArray(json)) return [];
  const flares: Flare[] = [];
  for (const item of json) {
    const peak = parseUTC(item?.max_time);
    const label = typeof item?.max_class === 'string' ? item.max_class : null;
    if (peak && label) {
      flares.push({peak, label});
    }
  }
  return flares;
}

/** Fetches a directory listing. Returns null for HTTP 404. */
async function fetchText(url: string): Promise<string | null> {
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.text();
}

/** Fetches a file. */
async function fetchArrayBuffer(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.arrayBuffer();
}

/**
 * Decodes HDU 1 of a SUVI file into colour indices, image bounds and solar geometry.
 * The colour range comes from the percentiles of the frame.
 */
async function decodeFrame(buffer: ArrayBuffer): Promise<Frame> {
  const data = (await parse(buffer, FITSLoader, FITS_OPTIONS)) as FITSData;
  const hdu = data.hdus[1];
  const image: FITSImage | null | undefined = hdu?.image;
  if (!hdu || !image || image.shape.length !== 2) {
    throw new Error('The file has no 2D image in HDU 1.');
  }
  const wcs = getFITSWCS(hdu.header);
  if (!wcs) {
    throw new Error('The image has no WCS.');
  }
  const [height, width] = image.shape;
  // Each frame gets its own range from its percentiles.
  const values = image.data instanceof BigInt64Array ? Array.from(image.data, Number) : image.data;
  const range = getAutoRange(values);
  return {
    indices: imageToColorIndices(image, range),
    width,
    height,
    bounds: getImageBounds(wcs, width, height),
    geometry: getSolarGeometry(hdu.header),
    time: parseUTC(hdu.header.getString('DATE-OBS')),
    yawFlip: getYawFlip(hdu.header)
  };
}

/**
 * Returns the image corners in arcseconds from the linear WCS.
 * The corners are the outer edges of the corner pixels: x from (0.5 − CRPIX1) × CDELT1 to
 * (NAXIS1 + 0.5 − CRPIX1) × CDELT1, and the same for y, after the PC rotation, plus CRVAL.
 * The order is the one of the BitmapLayer: bottom left, top left, top right, bottom right.
 */
function getImageBounds(wcs: FITSWCS, width: number, height: number): Frame['bounds'] {
  const scale = wcs.cunit.map(getArcsecFactor);
  const corner = (column: number, row: number): [number, number] => {
    const columnOffset = column - wcs.crpix[0];
    const rowOffset = row - wcs.crpix[1];
    const x = wcs.cdelt[0] * (wcs.pc[0][0] * columnOffset + wcs.pc[0][1] * rowOffset);
    const y = wcs.cdelt[1] * (wcs.pc[1][0] * columnOffset + wcs.pc[1][1] * rowOffset);
    return [(x + wcs.crval[0]) * scale[0], (y + wcs.crval[1]) * scale[1]];
  };
  // FITS pixel i has its centre at i, so the image edges are at 0.5 and N + 0.5.
  return [
    corner(0.5, 0.5),
    corner(0.5, height + 0.5),
    corner(width + 0.5, height + 0.5),
    corner(width + 0.5, 0.5)
  ];
}

/** Returns the factor from a FITS angle unit to arcseconds. */
function getArcsecFactor(unit: string): number {
  switch (unit.trim().toLowerCase()) {
    case 'deg':
      return 3600;
    case 'arcmin':
      return 60;
    case 'mas':
      return 0.001;
    default:
      return 1;
  }
}

/** Returns YAW_FLIP as a number. 0 when absent. */
function getYawFlip(header: FITSHeader): number {
  const value = header.get('YAW_FLIP');
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return 0;
}

/** Returns the channel of a SUVI file URL. */
function getChannelOfUrl(url: string): SUVIChannel | null {
  const match = /suvi-l2-ci(\d{3})/.exec(url);
  return match && (SUVI_CHANNELS as readonly string[]).includes(match[1])
    ? (match[1] as SUVIChannel)
    : null;
}

/** Parses an ISO time. A time without a zone is UTC. */
function parseUTC(text: unknown): Date | null {
  if (typeof text !== 'string' || !text) return null;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(text);
  const date = new Date(hasZone ? text : `${text}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a time as `YYYY-MM-DD HH:MM UTC`. */
function formatTime(date: Date): string {
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/** Returns true when the page URL has `?test`. */
function hasTestQuery(): boolean {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');
}

/** With `?test`, returns the ArrayBuffer in `globalThis.__SUVI_TEST_FRAME__`. */
function getQueryTestFrame(): ArrayBuffer | undefined {
  if (!hasTestQuery()) return undefined;
  const frame = (globalThis as {__SUVI_TEST_FRAME__?: unknown}).__SUVI_TEST_FRAME__;
  return frame instanceof ArrayBuffer ? frame : undefined;
}

/** Style of the panel. */
const panelStyle: React.CSSProperties = {
  position: 'absolute',
  top: 20,
  right: 20,
  zIndex: 10,
  width: 340,
  maxWidth: 'calc(100% - 40px)',
  maxHeight: 'calc(100% - 40px)',
  overflowY: 'auto',
  boxSizing: 'border-box',
  padding: 18,
  border: '1px solid rgba(255, 179, 107, 0.28)',
  borderRadius: 14,
  background: 'rgba(16, 10, 6, 0.9)',
  boxShadow: '0 16px 50px rgba(0, 0, 0, 0.5)',
  color: '#f6efe8',
  fontFamily: 'system-ui, sans-serif',
  fontSize: 13,
  lineHeight: 1.45
};

/** Style of the panel buttons. */
const buttonStyle: React.CSSProperties = {
  appearance: 'none',
  minWidth: 58,
  padding: '5px 9px',
  border: '1px solid rgba(255, 179, 107, 0.42)',
  borderRadius: 7,
  background: 'rgba(255, 150, 70, 0.14)',
  color: '#f6efe8',
  cursor: 'pointer',
  font: 'inherit',
  fontWeight: 650
};

/** Style of a note in the panel. */
const noteStyle: React.CSSProperties = {
  marginTop: 10,
  padding: 8,
  borderRadius: 8,
  background: 'rgba(255, 210, 122, 0.12)',
  color: '#ffe2a8'
};

/** Style of an error in the panel. */
const errorStyle: React.CSSProperties = {
  marginTop: 10,
  padding: 10,
  borderRadius: 8,
  background: '#481925',
  color: '#ffc7d1'
};

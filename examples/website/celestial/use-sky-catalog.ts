// SPDX-License-Identifier: MIT
import type {LoadProgress} from './loading-status';
import {useEffect, useRef, useState} from 'react';
import {SkySample} from './sky-sample';
import {openGaia, type GaiaHatsSource} from './gaia-hats';
import {getHiPSTile} from '@loaders.gl/scientific/hips';
import {getSkyDirection} from './hips-layer';
import {coversSkyField, padSkyField, type SkyField} from './sky-coverage';

const ROOT = 'https://hipscat.cds.unistra.fr/HiPSCatService/I/355/gaiadr3';
const POINTS_PER_TILE = 1500;
const TILE_LIMIT = 16;
const CACHE_LIMIT = 48;
type Point = [longitude: number, latitude: number];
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

type SkyTile = {
  /** Padded projected area used for sampling. */
  field: SkyField;
  /** All parts of the partition were eligible for the reservoir. */
  whole: boolean;
  /** Current sample, replaced whenever a chunk is ready. */
  points: Point[];
};
type PendingTile = SkyTile & {
  /** Abort only when this particular tile is no longer useful. */
  controller: AbortController;
  /** Completion shared by consecutive camera positions. */
  done: Promise<void>;
  /** Publish partial batches to the most recent field. */
  publish: () => void;
};
const skyCache = new Map<string, SkyTile>();

/** Keep whole partitions on pans, but resample for finer zoom levels. */
function canReuse(tile: SkyTile, field: SkyField) {
  return (
    coversSkyField(tile.field, field) ||
    (tile.whole &&
      field[2] >= tile.field[2] / 2 &&
      field[2] * field[3] >= (tile.field[2] * tile.field[3]) / 2)
  );
}

/** Sample one bounded partition while the camera and the other readers move independently. */
async function readSkyTile(url: string, tile: PendingTile, source?: GaiaHatsSource) {
  const {signal} = tile.controller;
  if (!url.endsWith('.parquet')) {
    tile.points = await loadTile(url, signal);
    return;
  }
  if (!source) throw new Error('Gaia partition index is missing');
  const sample = new SkySample(...tile.field, POINTS_PER_TILE);
  let batches = 0;
  for await (const batch of source.readPartition(url, signal, false, true)) {
    if (signal.aborted) return;
    sample.add(batch);
    if (batches++ % 24 === 0 && sample.points.length) {
      tile.points = sample.points.slice();
      tile.publish();
    }
  }
  // Curved polar edges can extend beyond all four HEALPix corners.
  // Decide coverage from the rows, and only after the last batch.
  tile.whole = sample.includesAllDirections;
  tile.points = sample.points;
}

type SkySelection = {
  /** Center-first URLs for this field. */
  urls: string[];
  /** Longitude, latitude, width in degrees and aspect ratio for clipping. */
  footprint: SkyField;
};

/** Precompute a center-first grid once per catalog format. */
function createOffsets(steps: number) {
  const offsets: Point[] = [];
  for (let column = -steps; column <= steps; column++) {
    for (let row = -steps; row <= steps; row++)
      offsets.push([column / (2 * steps), row / (2 * steps)]);
  }
  offsets.sort(([x, y], [otherX, otherY]) => x * x + y * y - otherX * otherX - otherY * otherY);

  return offsets;
}
const HATS_OFFSETS = createOffsets(24);
const HIPS_OFFSETS = createOffsets(4);

/** Choose a bounded set of neighboring partitions on the survey tangent plane. */
function selectSkyTiles(
  longitude: number,
  latitude: number,
  field: number,
  fieldHeight: number,
  hats?: GaiaHatsSource
): SkySelection {
  const order = Math.max(1, Math.min(11, Math.floor(Math.log2(100 / field))));
  const urls = new Set<string>();

  const offsets = hats ? HATS_OFFSETS : HIPS_OFFSETS;
  const planeWidth = 2 * Math.tan((field * RADIANS_PER_DEGREE) / 2);
  for (const [east, north] of offsets) {
    if (urls.size >= TILE_LIMIT) break;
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
      urls.add(`${ROOT}/Norder${order}/Dir${Math.floor(pixel / 10000) * 10000}/Npix${pixel}.tsv`);
    }
  }

  return {urls: [...urls], footprint: [longitude, latitude, field, fieldHeight / field]};
}

/** Debounce field changes and stream clipped, cached sky points independently of DSS2. */
export function useSkyCatalog(
  center: Point,
  field: number,
  fieldHeight: number,
  format: string,
  showStars: boolean
) {
  const [longitude, latitude] = center;
  const [hatsSource, setHatsSource] = useState<GaiaHatsSource>();
  const [catalogSize, setCatalogSize] = useState<number>();
  const [selection, setSelection] = useState<SkySelection>();
  const pending = useRef(new Map<string, PendingTile>());
  useEffect(() => {
    const active = pending.current;
    return () => {
      for (const tile of active.values()) tile.controller.abort();
      active.clear();
    };
  }, []);
  const [tiles, setTiles] = useState<Point[][]>([]);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState<LoadProgress>();
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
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
      const hats = format === 'hats' ? hatsSource : undefined;

      const next = selectSkyTiles(longitude, latitude, field, fieldHeight, hats);
      // A tile may have been retained from an older field than the last selection.
      const covered = next.urls.every((url) => {
        const tile = pending.current.get(url) ?? skyCache.get(url);
        return !tile || canReuse(tile, next.footprint);
      });
      setSelection((previous) => {
        // Ignore subpixel motion and floating-point round trips through deck.gl zoom.
        if (
          covered &&
          previous &&
          previous.urls.length === next.urls.length &&
          previous.urls.every((url) => next.urls.includes(url)) &&
          coversSkyField(padSkyField(previous.footprint), next.footprint)
        )
          return previous;
        return next;
      });
    }, 150);
    return () => clearTimeout(timeout);
  }, [longitude, latitude, field, fieldHeight, format, hatsSource, showStars]);

  useEffect(() => {
    const active = pending.current;
    const requested = showStars ? selection : undefined;
    for (const [url, tile] of active) {
      if (!requested?.urls.includes(url) || !canReuse(tile, requested.footprint)) {
        tile.controller.abort();
        active.delete(url);
      }
    }
    if (!requested) return;
    const {urls, footprint} = requested;
    const displayed = new Map<string, Point[]>();
    let current = true;
    let missed = 0;
    const queue: string[] = [];
    for (const url of urls) {
      // Reattach existing readers before allocating any new worker slots.
      if (active.has(url)) {
        queue.unshift(url);
        continue;
      }
      const cached = skyCache.get(url);
      if (cached && canReuse(cached, footprint)) {
        skyCache.delete(url);
        skyCache.set(url, cached);
        displayed.set(url, cached.points);
      } else queue.push(url);
    }

    const total = urls.length;
    let completed = total - queue.length;
    setProgress({completed, total});

    /** Attach to a retained scan or start a new reader for an uncovered tile. */
    async function scan(url: string) {
      let tile = active.get(url);
      if (!tile) {
        const field = padSkyField(footprint);
        tile = {
          field,
          whole: !url.endsWith('.parquet'),
          points: [],
          controller: new AbortController(),
          done: Promise.resolve(),
          publish: () => {}
        };
        active.set(url, tile);
        tile.done = readSkyTile(url, tile, hatsSource);
      }
      const sample = tile;
      sample.publish = () => {
        if (!current || !sample.points.length) return;
        displayed.set(url, sample.points);
        setTiles([...displayed.values()]);
      };
      sample.publish();
      try {
        await sample.done;
        if (!current || sample.controller.signal.aborted) return;
        skyCache.delete(url);
        completed++;
        setProgress({completed, total});
        skyCache.set(url, {field: sample.field, whole: sample.whole, points: sample.points});
        if (skyCache.size > CACHE_LIMIT) skyCache.delete(skyCache.keys().next().value!);
        displayed.set(url, sample.points);
        setTiles([...displayed.values()]);
      } catch (error) {
        if (current && !sample.controller.signal.aborted)
          setStatus(`${++missed} Gaia tile requests failed. ${String(error)}`);
      } finally {
        if (current && active.get(url) === sample) active.delete(url);
      }
    }
    /** Keep at most four scans active, including reads retained across pans. */
    async function worker() {
      while (current && queue.length) await scan(queue.shift()!);
    }
    if (displayed.size || !queue.length) setTiles([...displayed.values()]);
    setStatus('');
    setLoading(Boolean(queue.length));
    void Promise.all(Array.from({length: 4}, worker)).then(() => {
      if (current) {
        setTiles([...displayed.values()]);
        setLoading(false);
      }
    });
    return () => {
      current = false;
    };
  }, [selection, hatsSource, attempt, showStars]);

  return {
    tiles,
    progress,
    loading,
    status,
    catalogSize,
    retry: () => setAttempt((previous) => previous + 1)
  };
}

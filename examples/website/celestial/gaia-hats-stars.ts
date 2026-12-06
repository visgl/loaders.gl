// SPDX-License-Identifier: MIT
import {getHiPSTile} from '@loaders.gl/scientific/hips';
import {OrbitViewport, type OrbitViewState} from '@deck.gl/core';
import {getEquatorialPosition, type SkyObject} from './catalog';
import {GaiaHatsSource} from './gaia-hats';

/** Representative directions for exploring selected parts of the live catalog. */
export const GAIA_REGIONS = [
  {name: 'Galactic center', longitude: 266.4, latitude: -29},
  {name: 'Orion', longitude: 83.8, latitude: -5.4},
  {name: 'Galactic north pole', longitude: 192.9, latitude: 27.1}
] as const;

/** Maximum number of active HATS partitions, including the one under the center. */
export const ACTIVE_SECTOR_LIMIT = 12;
/** Maximum retained stars per angular subdivision. A partition has 256 subdivisions. */
const STARS_PER_CELL = 24;
/** Update the renderer periodically without rebuilding its buffers for every batch. */
const BATCHES_PER_UPDATE = 12;

/** Select adaptive partitions by sampling the orbit viewport at the target depth. */
export function selectGaiaSectors(
  source: GaiaHatsSource,
  view: OrbitViewState,
  width: number,
  height: number
): string[] {
  const viewport = new OrbitViewport({
    ...view,
    width,
    height,
    orbitAxis: 'Z',
    orthographic: true,
    fovy: 1
  });
  const depth = viewport.project(view.target)[2];
  const urls = new Set<string>();
  const axis = Array.from({length: 41}, (_, index) => index / 40 - 0.5);
  const samples = axis.flatMap((horizontal) => axis.map((vertical) => [horizontal, vertical]));
  samples.sort(
    ([firstX, firstY], [secondX, secondY]) =>
      Math.hypot(firstX * width, firstY * height) - Math.hypot(secondX * width, secondY * height)
  );
  for (const [horizontal, vertical] of samples) {
    const [x, y, z] = viewport.unproject([
      (0.5 + horizontal) * width,
      (0.5 + vertical) * height,
      depth
    ]);
    if (Math.hypot(x, y, z) < 1e-6) continue;
    const longitude = (Math.atan2(y, x) * 180) / Math.PI;
    const latitude = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
    const url = source.getPartitionUrl(longitude, latitude);
    if (url) urls.add(url);
    if (urls.size === ACTIVE_SECTOR_LIMIT) break;
  }
  return [...urls];
}

/** Incremental display data and counts for a single partition. */
export type GaiaStarSector = {url: string; rows: number; stars: SkyObject[]};

/** Scan projected columns and retain a bounded sample across each sector. */
export async function* readGaiaStarSector(
  source: GaiaHatsSource,
  url: string,
  signal: AbortSignal
) {
  const order = Number(/\/Norder=(\d+)\//.exec(url)?.[1]);
  const sampleOrder = Math.min(order + 4, 24);
  const cells = new Map<number, {seen: number; stars: SkyObject[]}>();
  let rows = 0;
  let batchCount = 0;
  for await (const batch of source.readPartition(url, signal)) {
    const rightAscensions = batch.getChild('ra')!;
    const declinations = batch.getChild('dec')!;
    const parallaxes = batch.getChild('parallax')!;
    const errors = batch.getChild('parallax_error')!;
    const magnitudes = batch.getChild('phot_g_mean_mag')!;
    const colors = batch.getChild('bp_rp')!;
    const identifiers = batch.getChild('source_id')!;

    for (let row = 0; row < batch.numRows; row++) {
      const parallax = parallaxes.get(row);
      const uncertainty = errors.get(row);
      const apparentG = magnitudes.get(row);
      const rightAscension = rightAscensions.get(row);
      const declination = declinations.get(row);
      if (
        !(uncertainty > 0 && parallax / uncertainty > 20) ||
        !Number.isFinite(apparentG) ||
        !Number.isFinite(rightAscension) ||
        !Number.isFinite(declination)
      )
        continue;
      const distance = 1000 / parallax;
      const color = colors.get(row);
      const {pixel} = getHiPSTile(sampleOrder, rightAscension, declination);
      let cell = cells.get(pixel);
      if (!cell) {
        cell = {seen: 0, stars: []};
        cells.set(pixel, cell);
      }
      cell.seen++;
      // Reservoir sampling spreads the retained points through a cell's sorted rows.
      const slot =
        cell.seen <= STARS_PER_CELL ? cell.seen - 1 : Math.floor(Math.random() * cell.seen);
      if (slot >= STARS_PER_CELL) continue;
      cell.stars[slot] = {
        name: `Gaia DR3 ${identifiers.get(row)}`,
        classification: 'Gaia DR3 source',
        catalog: 'stars',
        rightAscension,
        declination,
        distance,
        apparentG,
        absoluteG: apparentG - 5 * Math.log10(distance / 10),
        bpRp: Number.isFinite(color) ? color : undefined,
        position: getEquatorialPosition(rightAscension, declination, distance)
      };
    }
    rows += batch.numRows;
    if (++batchCount % BATCHES_PER_UPDATE === 0) {
      yield {url, rows, stars: [...cells.values()].flatMap((cell) => cell.stars)};
    }
  }
  if (batchCount % BATCHES_PER_UPDATE || batchCount === 0) {
    yield {url, rows, stars: [...cells.values()].flatMap((cell) => cell.stars)};
  }
}

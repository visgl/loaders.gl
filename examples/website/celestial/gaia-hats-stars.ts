// SPDX-License-Identifier: MIT
import {getHiPSTile} from '@loaders.gl/scientific/hips';
import {OrbitViewport, type OrbitViewState} from '@deck.gl/core';
import {getEquatorialPosition, type SkyObject} from './catalog';
import {GaiaHatsSource} from './gaia-hats';

/** Keep the Magellanic Clouds inside the orthographic depth range at maximum zoom. */
export const ATLAS_PROJECTION = {
  orbitAxis: 'Z',
  orthographic: true,
  fovy: 0.0008,
  far: 150000
} as const;

/** Motion priors in mas/year for the two nearby galaxies with resolved Gaia populations. */
export const CLOUDS = {
  LMC: {east: 1.85, north: 0.234, radius: 6500},
  SMC: {east: 0.797, north: -1.22, radius: 4500}
} as const;

/** Match a catalog galaxy with its proper-motion selection. */
export function getCloud(object?: SkyObject) {
  return object && (object.name === 'LMC' || object.name === 'SMC')
    ? {...CLOUDS[object.name], galaxy: object}
    : undefined;
}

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

/** Select adaptive partitions by sampling the orbit viewport on a plane in front of the Sun. */
export function selectGaiaSectors(
  source: GaiaHatsSource,
  view: OrbitViewState,
  width: number,
  height: number,
  cloud = false
): string[] {
  const viewport = new OrbitViewport({
    ...view,
    width,
    height,
    ...ATLAS_PROJECTION
  });
  // A plane through the Sun would select a different radial wedge for every
  // pixel. Offset it along the sightline, preserving the user's lateral pan.
  const orbit = ((view.rotationOrbit ?? 0) * Math.PI) / 180;
  const pitch = ((view.rotationX ?? 0) * Math.PI) / 180;
  const direction = [
    Math.sin(orbit) * Math.cos(pitch),
    Math.cos(orbit) * Math.cos(pitch),
    -Math.sin(pitch)
  ];
  const targetDepth = direction.reduce((sum, value, index) => sum + value * view.target[index], 0);
  const center = direction.map(
    (value, index) => view.target[index] + value * Math.max(0, 550 - targetDepth)
  );
  const depth = viewport.project(cloud ? view.target : center)[2];
  const limit = cloud
    ? ACTIVE_SECTOR_LIMIT
    : Math.min(ACTIVE_SECTOR_LIMIT, Math.max(3, Math.ceil(3 * 2 ** ((view.zoom + 1.65) / 2))));
  const span = cloud ? 1 : Math.min(1, (180 * 2 ** view.zoom) / Math.max(width, height));
  const urls = new Set<string>();
  const axis = Array.from({length: 41}, (_, index) => index / 40 - 0.5);
  const samples = axis.flatMap((horizontal) => axis.map((vertical) => [horizontal, vertical]));
  samples.sort(
    ([firstX, firstY], [secondX, secondY]) =>
      Math.hypot(firstX * width, firstY * height) - Math.hypot(secondX * width, secondY * height)
  );
  for (const [horizontal, vertical] of samples) {
    const [x, y, z] = viewport.unproject([
      (0.5 + horizontal * span) * width,
      (0.5 + vertical * span) * height,
      depth
    ]);
    if (Math.hypot(x, y, z) < 1e-6) continue;
    const longitude = (Math.atan2(y, x) * 180) / Math.PI;
    const latitude = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
    const url = source.getPartitionUrl(longitude, latitude);
    if (url) urls.add(url);
    if (urls.size === limit) break;
  }
  return [...urls];
}

/** Incremental display data and counts for a single partition. */
export type GaiaStarSector = {url: string; rows: number; stars: SkyObject[]};

/** Scan projected columns and retain a bounded sample across each sector. */
export async function* readGaiaStarSector(
  source: GaiaHatsSource,
  url: string,
  signal: AbortSignal,
  cloud?: ReturnType<typeof getCloud>
) {
  const order = Number(/\/Norder=(\d+)\//.exec(url)?.[1]);
  const sampleOrder = Math.min(order + 4, 24);
  const capacity = cloud ? 96 : STARS_PER_CELL;
  const cells = new Map<number, {seen: number; stars: SkyObject[]}>();
  let rows = 0;
  let batchCount = 0;
  for await (const batch of source.readPartition(url, signal, Boolean(cloud))) {
    const rightAscensions = batch.getChild('ra')!;
    const declinations = batch.getChild('dec')!;
    const parallaxes = batch.getChild('parallax')!;
    const motionEast = cloud ? batch.getChild('pmra') : null;
    const motionNorth = cloud ? batch.getChild('pmdec') : null;
    const errors = batch.getChild('parallax_error')!;
    const magnitudes = batch.getChild('phot_g_mean_mag')!;
    const colors = batch.getChild('bp_rp')!;
    const identifiers = batch.getChild('source_id')!;

    for (let row = 0; row < batch.numRows; row++) {
      // Thin the dense Cloud uniformly before the per-cell cap to retain density contrasts.
      if (cloud && (rows + row) % 32 !== 0) continue;
      const parallax = parallaxes.get(row);
      const uncertainty = errors.get(row);
      const apparentG = magnitudes.get(row);
      const rightAscension = rightAscensions.get(row);
      const declination = declinations.get(row);
      if (
        !(uncertainty > 0) ||
        !Number.isFinite(parallax) ||
        !Number.isFinite(apparentG) ||
        !Number.isFinite(rightAscension) ||
        !Number.isFinite(declination)
      )
        continue;
      if (cloud) {
        const east = motionEast?.get(row);
        const north = motionNorth?.get(row);
        // Approximate membership only. Gaia Collaboration 2018, DOI 10.1051/0004-6361/201832698.
        if (
          !Number.isFinite(east) ||
          !Number.isFinite(north) ||
          Math.hypot(east - cloud.east, north - cloud.north) > 1.0 ||
          Math.abs(parallax - 1000 / cloud.galaxy.distance) > 3 * uncertainty
        )
          continue;
        const position = getEquatorialPosition(rightAscension, declination, cloud.galaxy.distance);
        if (
          Math.hypot(...position.map((value, index) => value - cloud.galaxy.position[index])) >
          cloud.radius
        )
          continue;
      } else if (parallax / uncertainty <= 20) continue;
      const distance = cloud ? cloud.galaxy.distance : 1000 / parallax;
      const color = colors.get(row);
      const {pixel} = getHiPSTile(sampleOrder, rightAscension, declination);
      let cell = cells.get(pixel);
      if (!cell) {
        cell = {seen: 0, stars: []};
        cells.set(pixel, cell);
      }
      cell.seen++;
      // Reservoir sampling spreads the retained points through a cell's sorted rows.
      const slot = cell.seen <= capacity ? cell.seen - 1 : Math.floor(Math.random() * cell.seen);
      if (slot >= capacity) continue;
      cell.stars[slot] = {
        name: `Gaia DR3 ${identifiers.get(row)}`,
        sample: 'stream',
        cloudName: cloud?.galaxy.name,
        classification: cloud
          ? `${cloud.galaxy.name} candidate · assumed distance`
          : 'Gaia DR3 source',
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
    if (++batchCount % BATCHES_PER_UPDATE === 0 || (cloud && batchCount === 1)) {
      yield {url, rows, stars: [...cells.values()].flatMap((cell) => cell.stars)};
    }
  }
  if (batchCount % BATCHES_PER_UPDATE || batchCount === 0) {
    yield {url, rows, stars: [...cells.values()].flatMap((cell) => cell.stars)};
  }
}

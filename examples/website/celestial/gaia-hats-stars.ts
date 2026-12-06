// SPDX-License-Identifier: MIT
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
/** Each scan stops after this many Arrow batches. */
const BATCH_LIMIT = 24;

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
  for (const horizontal of [0.5, 0.25, 0.75, 0.05, 0.95]) {
    for (const vertical of [0.5, 0.25, 0.75, 0.05, 0.95]) {
      const [x, y, z] = viewport.unproject([horizontal * width, vertical * height, depth]);
      if (Math.hypot(x, y, z) < 1e-6) continue;
      const longitude = (Math.atan2(y, x) * 180) / Math.PI;
      const latitude = (Math.atan2(z, Math.hypot(x, y)) * 180) / Math.PI;
      const url = source.getPartitionUrl(longitude, latitude);
      if (url) urls.add(url);
      if (urls.size === ACTIVE_SECTOR_LIMIT) return [...urls];
    }
  }
  return [...urls];
}

/** Incremental display data and counts for a single partition. */
export type GaiaStarSector = {url: string; rows: number; stars: SkyObject[]};

/** Stream and convert a bounded series of batches from a published sector. */
export async function* readGaiaStarSector(
  source: GaiaHatsSource,
  url: string,
  signal: AbortSignal
) {
  let batchCount = 0;
  for await (const batch of source.readPartition(url, signal)) {
    const rightAscensions = batch.getChild('ra')!;
    const declinations = batch.getChild('dec')!;
    const parallaxes = batch.getChild('parallax')!;
    const errors = batch.getChild('parallax_error')!;
    const magnitudes = batch.getChild('phot_g_mean_mag')!;
    const colors = batch.getChild('bp_rp')!;
    const identifiers = batch.getChild('source_id')!;
    const stars: SkyObject[] = [];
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
      stars.push({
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
      });
    }
    yield {url, rows: batch.numRows, stars};
    if (++batchCount >= BATCH_LIMIT) break;
  }
}

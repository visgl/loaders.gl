// SPDX-License-Identifier: MIT
import {load} from '@loaders.gl/core';
import {CSVLoader} from '@loaders.gl/tables/csv';
import type {ObjectRowTable} from '@loaders.gl/core/schema';

/** Local snapshots have a shared schema and retain their original catalog identities. */
export const CATALOGS = {
  stars: {
    label: 'Gaia stars',
    url: new URL('./data/stars.csv', import.meta.url),
    color: [169, 202, 255]
  },
  planets: {
    label: 'Exoplanet hosts',
    url: new URL('./data/planets.csv', import.meta.url),
    color: [94, 231, 187]
  },
  holes: {
    label: 'Black-hole binaries',
    url: new URL('./data/black-holes.csv', import.meta.url),
    color: [236, 140, 231]
  },
  galaxies: {
    label: 'Nearby galaxies',
    url: new URL('./data/galaxies.csv', import.meta.url),
    color: [255, 196, 124]
  }
} as const;
/** Identifier of a catalog available in the celestial atlas. */
export type Catalog = keyof typeof CATALOGS;
/** One selectable catalog entry with a heliocentric position measured in parsecs. */
export type SkyObject = {
  /** Object name shown in the atlas. */
  name: string;
  /** Human-readable classification from the source catalog. */
  classification: string;
  /** Data source determines the star layer independently of the displayed classification. */
  sample?: 'overview' | 'stream';
  /** Galaxy whose common distance was assumed for this candidate. */
  cloudName?: string;
  /** Catalog that supplied this object. */
  catalog: Catalog;
  /** Equatorial right ascension in degrees. */
  rightAscension: number;
  /** Equatorial declination in degrees. */
  declination: number;
  /** Estimated heliocentric distance in parsecs. */
  distance: number;
  /** Gaia mean apparent magnitude in the G band. */
  apparentG?: number;
  /** G magnitude at 10 pc from the distance modulus, without extinction correction. */
  absoluteG?: number;
  /** Difference between blue- and red-photometer magnitudes, when available. */
  bpRp?: number;
  /** Estimated dark-companion mass in solar masses (Gaia DR4 m2). */
  massSolar?: number;
  /** Catalog major diameter in kiloparsecs, when measured. */
  diameterKpc?: number;
  /** Apparent minor-to-major axis ratio. */
  axisRatio?: number;
  /** Broad light profile used by the illustrative marker. */
  profile?: string;
  /** Heliocentric Cartesian position in parsecs. */
  position: [number, number, number];
};

/** Convert equatorial directions in degrees to a heliocentric Cartesian position in parsecs. */
export function getEquatorialPosition(
  rightAscension: number,
  declination: number,
  distance: number
): [number, number, number] {
  const longitude = (rightAscension * Math.PI) / 180;
  const latitude = (declination * Math.PI) / 180;
  const radius = distance * Math.cos(latitude);
  return [
    radius * Math.cos(longitude),
    radius * Math.sin(longitude),
    distance * Math.sin(latitude)
  ];
}

/** Read catalog rows and convert equatorial directions to Cartesian coordinates. */
export async function loadCatalog(catalog: Catalog, signal: AbortSignal): Promise<SkyObject[]> {
  const result = (await load(CATALOGS[catalog].url.href, CSVLoader, {
    core: {worker: false, fetch: {signal}},
    csv: {shape: 'object-row-table', dynamicTyping: false}
  })) as ObjectRowTable;
  return result.data.map((row) => {
    const rightAscension = Number(row.rightAscension);
    const declination = Number(row.declination);
    const distance = Number(row.distanceParsecs);
    const apparentG = row.gMagnitude ? Number(row.gMagnitude) : undefined;
    const morphology = row.morphologyType ? Number(row.morphologyType) : NaN;
    const profile = !Number.isFinite(morphology)
      ? 'unknown'
      : morphology < 1
        ? 'smooth'
        : morphology > 8
          ? 'irregular'
          : 'spiral';
    return {
      catalog,
      name: String(row.name),
      classification: String(row.classification),
      rightAscension,
      declination,
      distance,
      apparentG,
      absoluteG: apparentG === undefined ? undefined : apparentG - 5 * Math.log10(distance / 10),
      bpRp: row.bpRp ? Number(row.bpRp) : undefined,
      profile,
      massSolar: Number(row.massSolar) || undefined,
      diameterKpc: Number(row.diameterKpc) || undefined,
      axisRatio: Number(row.axisRatio) || undefined,
      position: getEquatorialPosition(rightAscension, declination, distance)
    };
  });
}

/** Display distances in the most readable astronomical unit. */
export function formatDistance(parsecs: number): string {
  const divisor = parsecs >= 1e6 ? 1e6 : parsecs >= 1e3 ? 1e3 : 1;
  return `${Number((parsecs / divisor).toPrecision(3))} ${divisor === 1e6 ? 'Mpc' : divisor === 1e3 ? 'kpc' : 'pc'}`;
}

/** Read the packed all-sky Gaia sample independently of the nearby catalogs. */
export async function loadOverview(signal: AbortSignal): Promise<SkyObject[]> {
  const response = await fetch(new URL('./data/overview.bin', import.meta.url), {signal});
  if (!response.ok) throw new Error(`Gaia overview: ${response.status}`);
  const records = new DataView(await response.arrayBuffer());
  const stars: SkyObject[] = [];
  for (let offset = 0; offset < records.byteLength; offset += 28) {
    const rightAscension = records.getFloat32(offset + 8, true);
    const declination = records.getFloat32(offset + 12, true);
    const distance = 1000 / records.getFloat32(offset + 16, true);
    const apparentG = records.getFloat32(offset + 20, true);
    const color = records.getFloat32(offset + 24, true);
    stars.push({
      name: `Gaia DR3 ${records.getBigUint64(offset, true)}`,
      classification: 'Gaia DR3 overview',
      sample: 'overview',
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
  return stars;
}

/** Catalog display order shared by layer construction and the legend. */
export const CATALOG_KEYS = Object.keys(CATALOGS) as Catalog[];

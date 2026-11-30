// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {FITSHeader} from '@loaders.gl/scientific/fits';

/**
 * Observer geometry of one solar image.
 * Lengths are in metres. Angles are in degrees.
 */
export type SolarGeometry = {
  /** Distance from the observer to the Sun centre. */
  dsun: number;
  /** Solar radius. */
  rsun: number;
  /** Heliographic latitude of the observer (B0). */
  b0: number;
  /** Heliographic longitude of the observer (L0). */
  l0: number;
  /** Image roll angle. The grid functions do not apply it. */
  crota: number;
};

/** Radians per degree. */
const DEGREES = Math.PI / 180;
/** Arcseconds per radian. */
const ARCSEC_PER_RADIAN = (180 / Math.PI) * 3600;

/**
 * Reads the observer geometry from a FITS header.
 * Uses DSUN_OBS, RSUN_REF, HGLT_OBS (else SOLAR_B0), HGLN_OBS (else 0) and CROTA (else 0).
 */
export function getSolarGeometry(header: Pick<FITSHeader, 'getNumber'>): SolarGeometry {
  return {
    dsun: header.getNumber('DSUN_OBS') ?? 149597870700,
    rsun: header.getNumber('RSUN_REF') ?? 696000000,
    b0: header.getNumber('HGLT_OBS') ?? header.getNumber('SOLAR_B0') ?? 0,
    l0: header.getNumber('HGLN_OBS') ?? 0,
    crota: header.getNumber('CROTA') ?? 0
  };
}

/** Returns the angular radius of the Sun in arcseconds: asin(rsun / dsun). */
export function getAngularRadius(geometry: SolarGeometry): number {
  return Math.asin(geometry.rsun / geometry.dsun) * ARCSEC_PER_RADIAN;
}

/**
 * Converts a point on the solar surface to helioprojective coordinates.
 *
 * The method follows Thompson (2006), "Coordinate systems for solar image data",
 * Astronomy & Astrophysics 449, 791. Section 2.1 defines Stonyhurst heliographic coordinates,
 * section 3.1 heliocentric-cartesian and section 4.1 helioprojective-cartesian coordinates.
 * Section 7 (Coordinate Conversions) gives the two conversions:
 * - Heliographic (Stonyhurst) longitude and latitude to heliocentric Cartesian
 *   x, y, z, with the observer latitude B0 and longitude L0, at radius rsun.
 *   x = R cos(lat) sin(lon - L0)
 *   y = R (sin(lat) cos(B0) - cos(lat) cos(lon - L0) sin(B0))
 *   z = R (sin(lat) sin(B0) + cos(lat) cos(lon - L0) cos(B0))
 * - Heliocentric Cartesian to helioprojective, with observer distance D.
 *   Tx = atan2(x, D - z), Ty = asin(y / sqrt(x^2 + y^2 + (D - z)^2))
 *
 * The exact limb plane is z = R^2 / D. This code uses z >= 0 (the plane through the Sun centre),
 * so a point at 90 degrees from the disk centre counts as visible. The difference is 0.27 degrees
 * of longitude, and the projected point stays inside the limb.
 *
 * @param lon Heliographic longitude in degrees (Stonyhurst: 0 is the Sun-Earth line).
 * @param lat Heliographic latitude in degrees.
 * @returns [Tx, Ty] in arcseconds, or null on the far side.
 */
export function heliographicToHelioprojective(
  lon: number,
  lat: number,
  geometry: SolarGeometry
): [number, number] | null {
  const {dsun, rsun} = geometry;
  const phi = (lon - geometry.l0) * DEGREES;
  const theta = lat * DEGREES;
  const b0 = geometry.b0 * DEGREES;

  const x = rsun * Math.cos(theta) * Math.sin(phi);
  const y =
    rsun * (Math.sin(theta) * Math.cos(b0) - Math.cos(theta) * Math.cos(phi) * Math.sin(b0));
  const z =
    rsun * (Math.sin(theta) * Math.sin(b0) + Math.cos(theta) * Math.cos(phi) * Math.cos(b0));

  if (z < 0) {
    return null;
  }
  const depth = dsun - z;
  const distance = Math.sqrt(x * x + y * y + depth * depth);
  return [Math.atan2(x, depth) * ARCSEC_PER_RADIAN, Math.asin(y / distance) * ARCSEC_PER_RADIAN];
}

/**
 * Returns latitude and longitude lines in helioprojective arcseconds.
 * Lines on the far side are dropped. A line splits where it passes behind the limb.
 */
export function getGridLines(
  geometry: SolarGeometry,
  stepDegrees = 15
): Array<Array<[number, number]>> {
  const lines: Array<Array<[number, number]>> = [];
  const sampleStep = 2;

  const trace = (points: Array<[number, number]>) => {
    let current: Array<[number, number]> = [];
    for (const [lon, lat] of points) {
      const projected = heliographicToHelioprojective(lon, lat, geometry);
      if (projected) {
        current.push(projected);
      } else {
        if (current.length > 1) lines.push(current);
        current = [];
      }
    }
    if (current.length > 1) lines.push(current);
  };

  // Lines of constant latitude.
  for (let lat = -90 + stepDegrees; lat < 90; lat += stepDegrees) {
    const points: Array<[number, number]> = [];
    for (let lon = geometry.l0 - 180; lon <= geometry.l0 + 180; lon += sampleStep) {
      points.push([lon, lat]);
    }
    trace(points);
  }
  // Lines of constant longitude.
  for (let lon = -180; lon < 180; lon += stepDegrees) {
    const points: Array<[number, number]> = [];
    for (let lat = -90; lat <= 90; lat += sampleStep) {
      points.push([lon, lat]);
    }
    trace(points);
  }
  return lines;
}

/** Returns the solar limb as a closed circle of helioprojective points in arcseconds. */
export function getLimb(geometry: SolarGeometry, segments = 180): Array<[number, number]> {
  const radius = getAngularRadius(geometry);
  const points: Array<[number, number]> = [];
  for (let index = 0; index <= segments; index++) {
    const angle = (index / segments) * 2 * Math.PI;
    points.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
  return points;
}

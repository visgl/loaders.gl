// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {GeoBoundingBox} from './tileset-2d/types';

/** Converts a position in the grid CRS to [longitude, latitude], or returns null. */
export type TileMatrixToLngLat = (
  position: readonly [number, number]
) => [number, number] | number[] | null;

/** A CRS for which the culling box has an exact closed form. */
export type TileMatrixCullProjection =
  | {
      /** WGS84 longitude and latitude in degrees; grid x is the longitude. */
      type: 'geographic';
    }
  | {
      /** Spherical Web Mercator in meters on the WGS84 datum. */
      type: 'web-mercator';
    }
  | {
      /** Polar stereographic in meters. */
      type: 'polar-stereographic';
      /** Grid position of the pole. */
      polePosition: readonly [number, number];
    };

/** Pad in degrees on every side for floating-point noise (about 10 micrometers). */
const FLOATING_POINT_PADDING_DEGREES = 1e-10;
/** A latitude larger than 90 by this much is not a floating-point rounding of 90. */
const FLOATING_POINT_NOISE_DEGREES = 1e-12;
/** A latitude this close to +/-90 degrees means that the tile touches a pole. */
const POLE_LATITUDE_TOLERANCE_DEGREES = 1e-7;
/** Largest difference in degrees between `toLngLat` and the closed form at a tile corner. */
const CORNER_MATCH_TOLERANCE_DEGREES = 1e-7;
/** Half of the Web Mercator world width in meters. */
const WEB_MERCATOR_HALF_WIDTH = 20037508.342789244;

/** EPSG codes of WGS84 longitude, latitude grids (canonical X/Y is longitude, latitude). */
const GEOGRAPHIC_EPSG_CODES = new Set(['4326']);
/** EPSG and ESRI codes of spherical Web Mercator. */
const WEB_MERCATOR_EPSG_CODES = new Set(['3857', '3785', '900913', '102100', '102113']);
/** OGC CRS84 identifiers, without case. */
const CRS84_PATTERN =
  /^(?:CRS:84|OGC:CRS84|urn:ogc:def:crs:OGC:[^:]*:CRS84|https?:\/\/www\.opengis\.net\/def\/crs\/OGC\/[^/]+\/CRS84)$/i;

/** Returns the EPSG code of `EPSG:<code>` and the OGC EPSG URI and URN forms, else null. */
function getEpsgCode(crs: string): string | null {
  return (
    /^(?:EPSG:+|urn:ogc:def:crs:EPSG:[^:]*:|https?:\/\/www\.opengis\.net\/def\/crs\/EPSG\/[^/]+\/)(\d+)$/i.exec(
      crs.trim()
    )?.[1] || null
  );
}

/**
 * Returns the CRS of a TileMatrixSet if the culling box has an exact closed form for it, else
 * null. The CRSs are:
 * - Geographic: `EPSG:4326` and OGC CRS84 (`CRS:84`, `OGC:CRS84` and the OGC URI and URN forms).
 * - Web Mercator: EPSG 3857, 3785, 900913, 102100 and 102113.
 * - Polar stereographic: see {@link getPolarStereographicPolePosition}.
 * Any other identifier, including PROJ strings for these projections, gives null.
 */
export function getTileMatrixCullProjection(crs: string): TileMatrixCullProjection | null {
  const epsgCode = getEpsgCode(crs);
  if (CRS84_PATTERN.test(crs.trim()) || (epsgCode && GEOGRAPHIC_EPSG_CODES.has(epsgCode))) {
    return {type: 'geographic'};
  }
  if (epsgCode && WEB_MERCATOR_EPSG_CODES.has(epsgCode)) return {type: 'web-mercator'};
  const polePosition = getPolarStereographicPolePosition(crs);
  return polePosition ? {type: 'polar-stereographic', polePosition} : null;
}

/** Grid positions of the pole for polar stereographic EPSG codes. */
const POLAR_STEREOGRAPHIC_POLE_POSITIONS: Record<string, readonly [number, number]> = {
  // Antarctic, NSIDC south and north, Arctic and IBCAO polar stereographic.
  3031: [0, 0],
  3411: [0, 0],
  3412: [0, 0],
  3413: [0, 0],
  3976: [0, 0],
  3995: [0, 0],
  3996: [0, 0],
  // Universal Polar Stereographic north and south.
  5041: [2000000, 2000000],
  5042: [2000000, 2000000],
  32661: [2000000, 2000000],
  32761: [2000000, 2000000]
};

/**
 * Returns the grid position of the pole if the CRS identifier names a polar stereographic
 * projection, else null. Accepts `EPSG:<code>`, the OGC EPSG URI and URN forms, and PROJ strings
 * with `+proj=stere +lat_0=90` or `+lat_0=-90`, or `+proj=ups`, in meters without `+axis`.
 * The culling box checks the result: `toLngLat` must convert it to a pole.
 */
export function getPolarStereographicPolePosition(crs: string): readonly [number, number] | null {
  const epsgCode = getEpsgCode(crs);
  if (epsgCode) return POLAR_STEREOGRAPHIC_POLE_POSITIONS[epsgCode] || null;
  if (!crs.trim().startsWith('+')) return null;
  const parameters = new Map<string, string>();
  for (const token of crs.trim().split(/\s+/)) {
    const [key, value = ''] = token.replace(/^\+/, '').split('=');
    parameters.set(key, value);
  }
  const units = parameters.get('units');
  if (
    (units !== undefined && units !== 'm') ||
    parameters.has('to_meter') ||
    parameters.has('axis')
  ) {
    return null;
  }
  if (parameters.get('proj') === 'ups') return [2000000, 2000000];
  const latitudeOfOrigin = Number(parameters.get('lat_0'));
  if (parameters.get('proj') !== 'stere' || Math.abs(latitudeOfOrigin) !== 90) return null;
  const position: [number, number] = [
    Number(parameters.get('x_0') || 0),
    Number(parameters.get('y_0') || 0)
  ];
  return position.every(Number.isFinite) ? position : null;
}

/**
 * Returns a geographic box that contains the whole tile `[left, bottom, right, top]`, or null.
 *
 * The box is exact only for the CRSs that {@link getTileMatrixCullProjection} knows. For any
 * other CRS (`projection` null), the function returns null. A sampled search over an arbitrary
 * converter cannot prove that a box contains the tile, so there is no such search.
 *
 * Grid coordinates are in canonical X/Y order (x east, y north), as in the TileMatrix adapter.
 * - Geographic: the box is the native rectangle, with latitudes clamped to [-90, 90].
 * - Web Mercator: longitude is linear in x, and latitude increases monotonically with y. The box
 *   is the closed-form inverse of the corners.
 * - Polar stereographic: latitude is monotone in the grid distance from the pole, and longitude
 *   is the direction from the pole. The pole clamped into the tile gives the poleward latitude,
 *   and the corners give the other bounds. A tile that contains the pole covers all longitudes
 *   and extends to the pole.
 *
 * The geographic and Web Mercator boxes come from the CRS definition, not from `toLngLat`. The
 * function converts the four corners with `toLngLat`, and returns null if a corner differs from
 * the closed form by more than 1e-7 degrees. This check finds a swapped axis order or a wrong
 * CRS identifier. It does not prove that `toLngLat` is the inverse of the CRS between the
 * corners. The polar box uses `toLngLat` at the corners and at the point nearest the pole. It is
 * exact if `toLngLat` is a polar stereographic inverse, and the function returns null if the
 * pole position does not convert to a latitude within 1e-7 degrees of +/-90.
 *
 * Each side gets a pad of 1e-10 degrees for floating-point noise. When the tile crosses the
 * antimeridian, `east` is larger than 180. A box 360 degrees or more wide covers all longitudes.
 *
 * Returns null if the converter throws, or returns null, a non-finite value or a latitude outside
 * [-90, 90], at any position that it converts. Cost: 4 to 6 conversions.
 */
export function getTileMatrixCullBoundingBox(
  bounds: readonly [left: number, bottom: number, right: number, top: number],
  toLngLat: TileMatrixToLngLat,
  projection: TileMatrixCullProjection | null
): GeoBoundingBox | null {
  try {
    switch (projection?.type) {
      case 'geographic':
        return computeClosedFormCullBoundingBox(bounds, toLngLat, ([x, y]) => [x, y], 90);
      case 'web-mercator':
        return computeClosedFormCullBoundingBox(bounds, toLngLat, inverseWebMercator, Infinity);
      case 'polar-stereographic':
        return computePolarCullBoundingBox(bounds, toLngLat, projection.polePosition);
      default:
        // No conservative bound is known for this CRS, so the tile must not be culled.
        return null;
    }
  } catch {
    // A converter that fails gives no conservative bound.
    return null;
  }
}

/** Converts a Web Mercator position in meters to [longitude, latitude] in degrees. */
function inverseWebMercator([x, y]: readonly [number, number]): [number, number] {
  return [
    (x / WEB_MERCATOR_HALF_WIDTH) * 180,
    (Math.atan(Math.sinh((y / WEB_MERCATOR_HALF_WIDTH) * Math.PI)) * 180) / Math.PI
  ];
}

/**
 * Computes the culling box for a CRS in which longitude increases with x and depends only on x,
 * and latitude increases with y and depends only on y. The corners then give the exact bounds.
 * `maximumY` clamps y first: a geographic grid can extend past a pole, where no positions exist.
 * Returns null if `toLngLat` does not match `inverse` at the corners; throws if it fails.
 */
function computeClosedFormCullBoundingBox(
  [left, bottom, right, top]: readonly [number, number, number, number],
  toLngLat: TileMatrixToLngLat,
  inverse: (position: readonly [number, number]) => [number, number],
  maximumY: number
): GeoBoundingBox | null {
  const clampY = (y: number) => Math.max(-maximumY, Math.min(maximumY, y));
  for (const [x, y] of [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top]
  ] as const) {
    const position: [number, number] = [x, clampY(y)];
    const expected = inverse(position);
    const [longitude, latitude] = convertPosition(toLngLat, position);
    if (
      Math.abs(unwrapLongitude(longitude, expected[0]) - expected[0]) >
        CORNER_MATCH_TOLERANCE_DEGREES ||
      Math.abs(latitude - expected[1]) > CORNER_MATCH_TOLERANCE_DEGREES
    ) {
      return null;
    }
  }
  const [west, south] = inverse([left, clampY(bottom)]);
  const [east, north] = inverse([right, clampY(top)]);
  return normalizeBox(
    west - FLOATING_POINT_PADDING_DEGREES,
    south - FLOATING_POINT_PADDING_DEGREES,
    east + FLOATING_POINT_PADDING_DEGREES,
    north + FLOATING_POINT_PADDING_DEGREES
  );
}

/**
 * Computes the exact culling box of a tile in a polar stereographic grid. Returns null if
 * `toLngLat` does not put a pole at `polePosition`; throws if the converter fails.
 */
function computePolarCullBoundingBox(
  [left, bottom, right, top]: readonly [number, number, number, number],
  toLngLat: TileMatrixToLngLat,
  [poleX, poleY]: readonly [number, number]
): GeoBoundingBox | null {
  const poleLatitude = convertPosition(toLngLat, [poleX, poleY])[1];
  if (Math.abs(poleLatitude) < 90 - POLE_LATITUDE_TOLERANCE_DEGREES) return null;
  const poleward = Math.sign(poleLatitude);
  const corners = [
    convertPosition(toLngLat, [left, bottom]),
    convertPosition(toLngLat, [right, bottom]),
    convertPosition(toLngLat, [right, top]),
    convertPosition(toLngLat, [left, top])
  ];
  // The farthest point of the tile from the pole is a corner.
  const equatorwardLatitude =
    poleward * Math.min(...corners.map(([, latitude]) => poleward * latitude));
  const nearestX = Math.min(Math.max(poleX, left), right);
  const nearestY = Math.min(Math.max(poleY, bottom), top);
  if (nearestX === poleX && nearestY === poleY) {
    // The tile contains the pole.
    return poleward < 0
      ? {
          west: -180,
          south: -90,
          east: 180,
          north: equatorwardLatitude + FLOATING_POINT_PADDING_DEGREES
        }
      : {
          west: -180,
          south: equatorwardLatitude - FLOATING_POINT_PADDING_DEGREES,
          east: 180,
          north: 90
        };
  }
  const polewardLatitude = convertPosition(toLngLat, [nearestX, nearestY])[1];
  // Seen from a pole outside the tile, the tile spans less than 180 degrees of direction, and
  // the extreme directions are at corners.
  const longitudes = corners.map(([longitude]) => unwrapLongitude(longitude, corners[0][0]));
  const south = Math.min(polewardLatitude, equatorwardLatitude);
  const north = Math.max(polewardLatitude, equatorwardLatitude);
  return normalizeBox(
    Math.min(...longitudes) - FLOATING_POINT_PADDING_DEGREES,
    south - FLOATING_POINT_PADDING_DEGREES,
    Math.max(...longitudes) + FLOATING_POINT_PADDING_DEGREES,
    north + FLOATING_POINT_PADDING_DEGREES
  );
}

/** Converts one grid position and validates the result; throws if the conversion fails. */
function convertPosition(
  toLngLat: TileMatrixToLngLat,
  position: [number, number]
): [number, number] {
  const lngLat = toLngLat(position);
  const longitude = lngLat?.[0];
  const latitude = lngLat?.[1];
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude!) > 90 + FLOATING_POINT_NOISE_DEGREES
  ) {
    throw new Error('Invalid toLngLat result.');
  }
  return [longitude!, Math.max(-90, Math.min(90, latitude!))];
}

/**
 * Moves the box center into [-180, 180] and clamps the latitudes. A box that then reaches west of
 * -180 by more than the noise pad crosses the antimeridian, and moves east so that east > 180
 * marks the crossing.
 */
function normalizeBox(west: number, south: number, east: number, north: number): GeoBoundingBox {
  if (east - west >= 360) {
    return {west: -180, south: Math.max(-90, south), east: 180, north: Math.min(90, north)};
  }
  let worldOffset = 360 * Math.round((west + east) / 720);
  if (west - worldOffset < -180 - 2 * FLOATING_POINT_PADDING_DEGREES) worldOffset -= 360;
  return {
    west: west - worldOffset,
    south: Math.max(-90, south),
    east: east - worldOffset,
    north: Math.min(90, north)
  };
}

/** Returns the longitude, moved by whole turns to within 180 degrees of the reference. */
function unwrapLongitude(longitude: number, reference: number): number {
  return longitude - 360 * Math.round((longitude - reference) / 360);
}

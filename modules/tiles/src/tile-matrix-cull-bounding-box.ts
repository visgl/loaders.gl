// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {GeoBoundingBox} from './tileset-2d/types';

/** Converts a position in the grid CRS to [longitude, latitude], or returns null. */
export type TileMatrixToLngLat = (
  position: readonly [number, number]
) => [number, number] | number[] | null;

/** Number of equal segments sampled on each tile edge before the extremum search. */
const EDGE_SEGMENT_COUNT = 16;
/** Conversions per golden-section search; the bracket shrinks to 0.618^28, about 1.4e-6. */
const SEARCH_ITERATION_COUNT = 30;
/** Distance of the corner probe from the corner, as a fraction of one segment. */
const CORNER_PROBE_FRACTION = 1e-6;
/** Pad in degrees on every side for floating-point noise (about 10 micrometers). */
const FLOATING_POINT_PADDING_DEGREES = 1e-10;
/** Pad in degrees for an extremum that the search finds inside an edge (about 1 cm). */
const INTERIOR_EXTREMUM_PADDING_DEGREES = 1e-7;
/** A search result must exceed the samples by more than this to count as an interior extremum. */
const FLOATING_POINT_NOISE_DEGREES = 1e-12;
/** A latitude this close to +/-90 degrees means that the tile touches a pole. */
const POLE_LATITUDE_TOLERANCE_DEGREES = 1e-7;
/**
 * A boundary closer to a pole than this fraction of the largest latitude step between boundary
 * samples counts as touching the pole. The search can miss an extremum by about 3e-6 of a segment
 * (the last bracket or the corner probe). Next to a pole that miss is first order in latitude,
 * so the guard is 300 times larger.
 */
const NEAR_POLE_STEP_FRACTION = 1e-3;
/** Inverse of the golden ratio. */
const GOLDEN_RATIO_INVERSE = (Math.sqrt(5) - 1) / 2;

/** Running extremes of one function along the tile boundary. */
type Extremes = {
  /** Lowest value found. */
  minimum: number;
  /** Highest value found. */
  maximum: number;
  /** True when the lowest value came from a search inside an edge. */
  minimumIsInterior: boolean;
  /** True when the highest value came from a search inside an edge. */
  maximumIsInterior: boolean;
};

/**
 * Returns a geographic box that contains the whole tile `[left, bottom, right, top]`, or null.
 *
 * Latitude and longitude have no critical points away from the poles. If `toLngLat` is
 * continuous and one-to-one on the tile, their extremes over a pole-free tile are therefore on
 * the tile boundary. This function finds them edge by edge:
 * - It samples 16 segments on each straight edge in the grid CRS.
 * - It finds the true extremum near each sampled local extremum with a golden-section search.
 *   A corner is an extremum only if a probe next to it does not exceed it.
 * - The search assumes that latitude and unwrapped longitude have at most one extremum per
 *   segment, which holds for the edges of tiles in standard projections.
 *
 * Padding policy: a sampled extremum, for example at a corner, gets a pad of 1e-10 degrees for
 * floating-point noise. An extremum that the search finds inside an edge gets a pad of 1e-7
 * degrees (about 1 cm), which is much larger than the search tolerance. Latitudes are clamped
 * to [-90, 90].
 *
 * Poles: if the unwrapped boundary longitude turns by 360 degrees, the tile contains a pole.
 * A boundary in one hemisphere encloses the pole of that hemisphere. The box then covers all
 * longitudes and extends to that pole. A boundary that crosses the equator extends the box to both
 * poles.
 *
 * Near a pole: the colatitude along an edge that passes next to a pole has a sharp minimum, and
 * the search can stop short of it by about 3e-6 of a segment. A boundary latitude closer to a
 * pole than 1e-3 of the largest latitude step between boundary samples (and at least 1e-7
 * degrees) therefore counts as touching the pole. The box then extends to that pole and covers
 * all longitudes. This bound assumes that the scale of `toLngLat` changes little within a tile.
 *
 * Antimeridian: longitudes are unwrapped along the boundary. When the tile crosses the
 * antimeridian, `east` is larger than 180. Otherwise the box is in [-180, 180], apart from the
 * noise pad at a tile edge on the antimeridian.
 *
 * Returns null if the converter throws, returns null, a non-finite value or a latitude outside
 * [-90, 90] at any probe. Cost: 64 boundary samples, up to 8 corner probes, 30 conversions for
 * each interior extremum (usually zero to two).
 */
export function getTileMatrixCullBoundingBox(
  bounds: readonly [left: number, bottom: number, right: number, top: number],
  toLngLat: TileMatrixToLngLat
): GeoBoundingBox | null {
  try {
    return computeCullBoundingBox(bounds, toLngLat);
  } catch {
    // A converter that fails anywhere on the tile gives no conservative bound.
    return null;
  }
}

/** Computes the culling box; throws if the converter fails. */
function computeCullBoundingBox(
  [left, bottom, right, top]: readonly [number, number, number, number],
  toLngLat: TileMatrixToLngLat
): GeoBoundingBox {
  // Counter-clockwise in the grid CRS (x right, y up).
  const corners: [number, number][] = [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top]
  ];
  /** Returns the grid position at a fraction along one edge. */
  const getEdgePosition = (edge: number, fraction: number): [number, number] => {
    const start = corners[edge];
    const end = corners[(edge + 1) % corners.length];
    return [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction];
  };
  /** Converts one grid position and validates the result. */
  const convert = (position: [number, number]): [number, number] => {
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
  };

  // Sample the ring and unwrap longitudes so that consecutive samples differ by at most 180.
  const sampleCount = corners.length * EDGE_SEGMENT_COUNT;
  const latitudes: number[] = [];
  const longitudes: number[] = [];
  let firstLngLat: [number, number] = [0, 0];
  for (let sample = 0; sample <= sampleCount; sample++) {
    // The ring closes on the first corner, so reuse its conversion.
    const [longitude, latitude] =
      sample === sampleCount
        ? firstLngLat
        : convert(
            getEdgePosition(
              Math.floor(sample / EDGE_SEGMENT_COUNT),
              (sample % EDGE_SEGMENT_COUNT) / EDGE_SEGMENT_COUNT
            )
          );
    if (sample === 0) firstLngLat = [longitude, latitude];
    latitudes.push(latitude);
    longitudes.push(sample === 0 ? longitude : unwrapLongitude(longitude, longitudes[sample - 1]));
  }
  const winding = longitudes[sampleCount] - longitudes[0];

  const latitudeExtremes = createExtremes(latitudes);
  const longitudeExtremes = createExtremes(longitudes);
  for (let edge = 0; edge < corners.length; edge++) {
    const offset = edge * EDGE_SEGMENT_COUNT;
    const edgeLatitudes = latitudes.slice(offset, offset + EDGE_SEGMENT_COUNT + 1);
    const edgeLongitudes = longitudes.slice(offset, offset + EDGE_SEGMENT_COUNT + 1);
    // Latitude and longitude probe the same corner points, so cache each conversion.
    const conversions = new Map<number, [number, number]>();
    /** Converts the position at a fraction along this edge. */
    const evaluate = (fraction: number): [number, number] => {
      let lngLat = conversions.get(fraction);
      if (!lngLat) {
        lngLat = convert(getEdgePosition(edge, fraction));
        conversions.set(fraction, lngLat);
      }
      return lngLat;
    };
    refineEdgeExtremes(edgeLatitudes, fraction => evaluate(fraction)[1], latitudeExtremes);
    refineEdgeExtremes(
      edgeLongitudes,
      (fraction, reference) => unwrapLongitude(evaluate(fraction)[0], reference),
      longitudeExtremes
    );
  }

  let south = padExtreme(latitudeExtremes.minimum, -1, latitudeExtremes.minimumIsInterior);
  let north = padExtreme(latitudeExtremes.maximum, 1, latitudeExtremes.maximumIsInterior);
  let west = padExtreme(longitudeExtremes.minimum, -1, longitudeExtremes.minimumIsInterior);
  let east = padExtreme(longitudeExtremes.maximum, 1, longitudeExtremes.maximumIsInterior);

  // Next to a pole, latitude along an edge has a sharp minimum of colatitude, and the search
  // with a fixed budget can stop short of it. Extend such a box to the pole instead.
  let largestLatitudeStep = 0;
  for (let sample = 0; sample < sampleCount; sample++) {
    const step = Math.abs(latitudes[sample + 1] - latitudes[sample]);
    largestLatitudeStep = Math.max(largestLatitudeStep, step);
  }
  const poleTolerance = Math.max(
    POLE_LATITUDE_TOLERANCE_DEGREES,
    NEAR_POLE_STEP_FRACTION * largestLatitudeStep
  );
  const touchesSouthPole = south <= -90 + poleTolerance;
  const touchesNorthPole = north >= 90 - poleTolerance;
  // The unwrapped boundary longitude turns by +/-360 degrees around an enclosed pole.
  const enclosesPole = Math.abs(winding) > 180;
  if (enclosesPole) {
    // A boundary in one hemisphere encloses the pole of that hemisphere. A boundary that crosses
    // the equator could enclose either pole, so the box then extends to both.
    if (north < 0) {
      south = -90;
    } else if (south > 0) {
      north = 90;
    } else {
      south = -90;
      north = 90;
    }
  }
  if (touchesSouthPole) south = -90;
  if (touchesNorthPole) north = 90;
  if (enclosesPole || touchesSouthPole || touchesNorthPole || east - west >= 360) {
    return {west: -180, south: Math.max(-90, south), east: 180, north: Math.min(90, north)};
  }

  // Move the box center into [-180, 180]. A box that then reaches west of -180 by more than the
  // noise pad crosses the antimeridian, and moves east so that east > 180 marks the crossing.
  let worldOffset = 360 * Math.round((west + east) / 720);
  if (west - worldOffset < -180 - 2 * FLOATING_POINT_PADDING_DEGREES) worldOffset -= 360;
  west -= worldOffset;
  east -= worldOffset;
  return {west, south: Math.max(-90, south), east, north: Math.min(90, north)};
}

/** Returns the longitude, moved by whole turns to within 180 degrees of the reference. */
function unwrapLongitude(longitude: number, reference: number): number {
  return longitude - 360 * Math.round((longitude - reference) / 360);
}

/** Starts the running extremes from the samples. */
function createExtremes(values: number[]): Extremes {
  return {
    minimum: Math.min(...values),
    maximum: Math.max(...values),
    minimumIsInterior: false,
    maximumIsInterior: false
  };
}

/** Moves an extreme outward: by the interior pad if the search found it inside an edge, else by the noise pad. */
function padExtreme(value: number, direction: 1 | -1, isInterior: boolean): number {
  const padding = isInterior ? INTERIOR_EXTREMUM_PADDING_DEGREES : FLOATING_POINT_PADDING_DEGREES;
  return value + direction * padding;
}

/**
 * Searches each sampled local extremum of one function along one edge and updates the extremes.
 * `evaluate(fraction, reference)` returns the function at a fraction along the edge; the
 * reference is the sampled value next to it, which unwraps longitudes.
 */
function refineEdgeExtremes(
  values: number[],
  evaluate: (fraction: number, reference: number) => number,
  extremes: Extremes
): void {
  const last = values.length - 1;
  for (const direction of [1, -1] as const) {
    for (let sample = 0; sample <= last; sample++) {
      const value = direction * values[sample];
      const previous = sample > 0 ? direction * values[sample - 1] : -Infinity;
      const next = sample < last ? direction * values[sample + 1] : -Infinity;
      // A local extremum that is not on a flat run of equal samples.
      if (value < previous || value < next || (value === previous && value === next)) {
        continue;
      }
      let start = Math.max(0, sample - 1) / last;
      let end = Math.min(last, sample + 1) / last;
      if (sample === 0 || sample === last) {
        // At a corner, search only if the function still rises into the edge. A probe that
        // rounds to the corner value can hide a rise, so it also starts the search.
        const probe = (sample === 0 ? CORNER_PROBE_FRACTION : last - CORNER_PROBE_FRACTION) / last;
        if (direction * evaluate(probe, values[sample]) < value) continue;
        start = sample === 0 ? 0 : (last - 1) / last;
        end = sample === 0 ? 1 / last : 1;
      }
      const found =
        direction *
        searchMaximum(fraction => direction * evaluate(fraction, values[sample]), start, end);
      if (direction > 0 && found > extremes.maximum + FLOATING_POINT_NOISE_DEGREES) {
        extremes.maximum = found;
        extremes.maximumIsInterior = true;
      } else if (direction < 0 && found < extremes.minimum - FLOATING_POINT_NOISE_DEGREES) {
        extremes.minimum = found;
        extremes.minimumIsInterior = true;
      }
    }
  }
}

/** Returns the largest value that a golden-section search finds in [start, end]. */
function searchMaximum(evaluate: (fraction: number) => number, start: number, end: number): number {
  let lower = start;
  let upper = end;
  let first = upper - GOLDEN_RATIO_INVERSE * (upper - lower);
  let second = lower + GOLDEN_RATIO_INVERSE * (upper - lower);
  let firstValue = evaluate(first);
  let secondValue = evaluate(second);
  for (let iteration = 2; iteration < SEARCH_ITERATION_COUNT; iteration++) {
    if (firstValue < secondValue) {
      lower = first;
      first = second;
      firstValue = secondValue;
      second = lower + GOLDEN_RATIO_INVERSE * (upper - lower);
      secondValue = evaluate(second);
    } else {
      upper = second;
      second = first;
      secondValue = firstValue;
      first = upper - GOLDEN_RATIO_INVERSE * (upper - lower);
      firstValue = evaluate(first);
    }
  }
  return Math.max(firstValue, secondValue);
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {DataSource, type DataSourceOptions} from '@loaders.gl/core/loader-utils';

/** A NESTED HEALPix tile in the survey's native celestial frame. */
export type HiPSTile = {
  /** Subdivision depth, starting at the twelve base faces. */
  order: number;
  /** NESTED cell number at this order. */
  pixel: number;
};

/** Parsed metadata for a HiPS image survey with browser-readable tiles. */
export type HiPSImageMetadata = {
  /** Survey title from the properties document. */
  title: string;
  /** Coordinate frame of sky directions supplied to getHiPSTile. */
  frame: string;
  /** Shallowest published tile order. */
  minOrder: number;
  /** Deepest published tile order. */
  maxOrder: number;
  /** Preferred browser-readable file extension. */
  extension: 'jpg' | 'png';
  /** Native tile width in pixels, if published. */
  tileWidth?: number;
  /** Fraction of the sky covered, if published. */
  skyFraction?: number;
};

/** Reject orders whose NESTED indices exceed JavaScript's safe integer range. */
function validateOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0 || order > 24) {
    throw new RangeError('HiPS order must be an integer between 0 and 24');
  }
}

/** Locates a longitude and latitude (degrees, in the survey frame) in the NESTED HEALPix grid. */
export function getHiPSTile(order: number, longitude: number, latitude: number): HiPSTile {
  validateOrder(order);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || Math.abs(latitude) > 90) {
    throw new RangeError('Invalid sky coordinates');
  }
  const side = 2 ** order;
  const quadrant = (((longitude % 360) + 360) % 360) / 90;
  const height = Math.sin((latitude * Math.PI) / 180);
  let face: number;
  let east: number;
  let north: number;
  if (Math.abs(height) <= 2 / 3) {
    const ascending = Math.floor(side * (0.5 + quadrant - height * 0.75));
    const descending = Math.floor(side * (0.5 + quadrant + height * 0.75));
    const ascendingFace = Math.floor(ascending / side);
    const descendingFace = Math.floor(descending / side);
    face =
      ascendingFace === descendingFace
        ? (ascendingFace % 4) + 4
        : ascendingFace < descendingFace
          ? ascendingFace % 4
          : (descendingFace % 4) + 8;
    east = descending % side;
    north = side - 1 - (ascending % side);
  } else {
    face = Math.floor(quadrant);
    const fraction = quadrant - face;
    const polarRadius = side * Math.sqrt(6) * Math.sin(((90 - Math.abs(latitude)) * Math.PI) / 360);
    const ascending = Math.min(side - 1, Math.floor(fraction * polarRadius));
    const descending = Math.min(side - 1, Math.floor((1 - fraction) * polarRadius));
    if (height > 0) {
      east = side - 1 - descending;
      north = side - 1 - ascending;
    } else {
      face += 8;
      east = ascending;
      north = descending;
    }
  }
  let pixel = face * side * side;
  for (let bit = 0; bit < order; bit++) {
    pixel += (((east >> bit) & 1) + 2 * ((north >> bit) & 1)) * 4 ** bit;
  }
  return {order, pixel};
}

/** Return the four native HEALPix cell vertices as longitude/latitude pairs in degrees.
 * Edges between these vertices follow the HEALPix projection and can be curved on the sphere.
 */
export function getHiPSTileCorners({order, pixel}: HiPSTile): [number, number][] {
  validateOrder(order);
  const side = 2 ** order;
  if (!Number.isSafeInteger(pixel) || pixel < 0 || pixel >= 12 * side * side) {
    throw new RangeError('Invalid HEALPix pixel');
  }
  const face = Math.floor(pixel / (side * side));
  let nested = pixel % (side * side);
  let east = 0;
  let north = 0;
  for (let bit = 0; bit < order; bit++) {
    east += (nested % 2) * 2 ** bit;
    north += (Math.floor(nested / 2) % 2) * 2 ** bit;
    nested = Math.floor(nested / 4);
  }
  const ringOrigin = Math.floor(face / 4) + 2;
  const longitudeOrigin = 2 * (face % 4) + (ringOrigin === 3 ? 0 : 1);
  return [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1]
  ].map(([eastOffset, northOffset]) => {
    const ring = ringOrigin * side - east - eastOffset - north - northOffset;
    const polarRing = Math.min(ring, 4 * side - ring, side);
    const latitude =
      polarRing < side
        ? (ring < side ? 1 : -1) *
          (90 - (2 * Math.asin(polarRing / side / Math.sqrt(6)) * 180) / Math.PI)
        : (Math.asin(((2 - ring / side) * 2) / 3) * 180) / Math.PI;
    const longitude =
      longitudeOrigin + (polarRing ? (east + eastOffset - north - northOffset) / polarRing : 0);
    return [(longitude * 45 + 360) % 360, latitude];
  });
}

/** Experimental reader for the properties and JPEG/PNG tiles of an IVOA HiPS image survey. */
export class HiPSImageSource extends DataSource<string, DataSourceOptions> {
  /** Open a survey at its root directory URL. */
  constructor(url: string, options: DataSourceOptions = {}) {
    let end = url.length;
    while (url[end - 1] === '/') end--;
    super(url.slice(0, end), options);
  }

  /** Read and validate the survey properties before selecting a tile format or order. */
  async getMetadata(signal?: AbortSignal): Promise<HiPSImageMetadata> {
    const response = await this.fetch(`${this.url}/properties`, {signal});
    if (!response.ok) throw new Error(`HiPS properties request failed (${response.status})`);
    const properties = new Map<string, string>();
    for (const line of (await response.text()).split(/\r?\n/)) {
      const match = /^\s*([^#=\s]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (match) properties.set(match[1], match[2]);
    }
    const formats = properties.get('hips_tile_format')?.split(/\s+/) || [];
    const extension = formats.includes('jpeg')
      ? 'jpg'
      : formats.includes('png')
        ? 'png'
        : undefined;
    if (properties.get('dataproduct_type') !== 'image' || !extension) {
      throw new Error('Expected a HiPS image survey with JPEG or PNG tiles');
    }
    const minOrder = Number(properties.get('hips_order_min') ?? 0);
    const maxOrder = Number(properties.get('hips_order'));
    validateOrder(minOrder);
    validateOrder(maxOrder);
    const frame = properties.get('hips_frame');
    if (!frame || minOrder > maxOrder) throw new Error('Invalid HiPS frame or order range');
    const tileWidth = Number(properties.get('hips_tile_width'));
    const skyFraction = Number(properties.get('moc_sky_fraction'));
    return {
      title: properties.get('obs_title') || this.url,
      frame,
      minOrder,
      maxOrder,
      extension,
      ...(Number.isSafeInteger(tileWidth) && tileWidth > 0 ? {tileWidth} : {}),
      ...(skyFraction >= 0 && skyFraction <= 1 ? {skyFraction} : {})
    };
  }

  /** Fetch a native image tile, returning null for uncovered cells (HTTP 404). */
  async getTile(
    {order, pixel}: HiPSTile,
    metadata: HiPSImageMetadata,
    signal?: AbortSignal
  ): Promise<Blob | null> {
    validateOrder(order);
    if (
      order < metadata.minOrder ||
      order > metadata.maxOrder ||
      !Number.isSafeInteger(pixel) ||
      pixel < 0 ||
      pixel >= 12 * 4 ** order
    ) {
      throw new RangeError('Invalid tile for this HiPS survey');
    }
    const directory = Math.floor(pixel / 10000) * 10000;
    const response = await this.fetch(
      `${this.url}/Norder${order}/Dir${directory}/Npix${pixel}.${metadata.extension}`,
      {signal}
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`HiPS tile request failed (${response.status})`);
    return response.blob();
  }
}

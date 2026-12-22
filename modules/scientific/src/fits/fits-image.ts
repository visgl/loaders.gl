// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {FITSHeader} from './fits-header';
import {DEFAULT_FITS_MAX_PIXELS} from './fits-options';

export {DEFAULT_FITS_MAX_PIXELS} from './fits-options';

/** Pixel array of a FITS image. */
export type FITSImage = {
  /** Axis lengths as `[NAXISn, ..., NAXIS1]`. The slowest axis comes first. */
  shape: number[];
  /** Pixels in FITS order. The first row is FITS row 1. */
  data:
    | Float32Array
    | Float64Array
    | Uint8Array
    | Int16Array
    | Uint16Array
    | Int32Array
    | BigInt64Array;
  /** BITPIX value of the stored data. */
  bitpix: number;
  /** True when the pixels come from a tile compressed image. */
  compressed: boolean;
};

/** Options of `decodeFITSImage`. */
export type FITSImageDecodeOptions = {
  /** Index of the HDU, used in error messages. Default 0. */
  hduIndex?: number;
  /** Largest pixel count to allocate. Default `DEFAULT_FITS_MAX_PIXELS`. */
  maxPixels?: number;
  /**
   * When true and BLANK is present, an integer image returns `Float32Array` (BITPIX 8 and 16)
   * or `Float64Array` (BITPIX 32 and 64) with NaN for each BLANK pixel. Default false.
   */
  blankToNaN?: boolean;
};

/**
 * Checks a pixel count against the `fits.maxPixels` limit before an allocation.
 * @param pixelCount Number of pixels of the image.
 * @param hduIndex Index of the HDU, used in error messages.
 * @param maxPixels Largest pixel count.
 * @throws Error when `maxPixels` is not a finite number >= 0, or when the pixel count is
 * larger than `maxPixels`.
 */
export function checkFITSPixelCount(
  pixelCount: number,
  hduIndex: number,
  maxPixels: number = DEFAULT_FITS_MAX_PIXELS
): void {
  if (typeof maxPixels !== 'number' || !Number.isFinite(maxPixels) || maxPixels < 0) {
    throw new Error(`FITS HDU ${hduIndex}: fits.maxPixels ${maxPixels} is not valid`);
  }
  if (pixelCount > maxPixels) {
    throw new Error(
      `FITS HDU ${hduIndex}: image of ${pixelCount} pixels is larger than fits.maxPixels ${maxPixels}`
    );
  }
}

/** Valid BITPIX values (FITS Standard 4.0, section 4.4.1.1). */
const BITPIX_VALUES = [8, 16, 32, 64, -32, -64];

/**
 * Checks the structural keywords of an HDU header before any size is computed.
 * @param header An HDU header.
 * @param hduIndex Index of the HDU, used in error messages.
 * @throws Error when BITPIX, NAXIS, NAXISn, PCOUNT or GCOUNT is not valid.
 */
export function validateFITSHeader(header: FITSHeader, hduIndex: number): void {
  const fail = (key: string): never => {
    throw new Error(`FITS HDU ${hduIndex}: ${key} ${header.get(key)} is not valid`);
  };
  const bitpix = header.getNumber('BITPIX');
  if (bitpix === undefined || !BITPIX_VALUES.includes(bitpix)) {
    fail('BITPIX');
  }
  const axisCount = header.getNumber('NAXIS');
  if (axisCount === undefined || !Number.isInteger(axisCount) || axisCount < 0 || axisCount > 999) {
    fail('NAXIS');
  }
  for (let axis = 1; axis <= (axisCount as number); axis++) {
    const length = header.getNumber(`NAXIS${axis}`);
    if (length === undefined || !Number.isInteger(length) || length < 0) {
      fail(`NAXIS${axis}`);
    }
  }
  const parameterCount = header.getNumber('PCOUNT') ?? 0;
  if (header.has('PCOUNT') && (!Number.isInteger(parameterCount) || parameterCount < 0)) {
    fail('PCOUNT');
  }
  const groupCount = header.getNumber('GCOUNT') ?? 1;
  if (header.has('GCOUNT') && (!Number.isInteger(groupCount) || groupCount < 1)) {
    fail('GCOUNT');
  }
}

/**
 * Reads the axis lengths of a header as `[NAXISn, ..., NAXIS1]`.
 * @param header An HDU header.
 * @returns The shape. Empty when NAXIS is 0.
 */
export function getFITSShape(header: FITSHeader): number[] {
  const axisCount = header.getNumber('NAXIS') ?? 0;
  const shape: number[] = [];
  for (let axis = axisCount; axis >= 1; axis--) {
    shape.push(header.getNumber(`NAXIS${axis}`) ?? 0);
  }
  return shape;
}

/**
 * Returns the size of the data of one HDU in bytes, before padding.
 * The size is `|BITPIX|/8 x GCOUNT x (PCOUNT + NAXIS1 x ... x NAXISn)`.
 * @param header An HDU header.
 * @returns The data size in bytes. 0 when NAXIS is 0 or absent. Not a safe integer when the
 * axis lengths overflow, so check the result with `Number.isSafeInteger`.
 */
export function getFITSDataSize(header: FITSHeader): number {
  const axisCount = header.getNumber('NAXIS') ?? 0;
  if (axisCount === 0) {
    return 0;
  }
  const bitpix = Math.abs(header.getNumber('BITPIX') ?? 0);
  const groupCount = header.getNumber('GCOUNT') ?? 1;
  const parameterCount = header.getNumber('PCOUNT') ?? 0;
  const pixelCount = getFITSShape(header).reduce((product, length) => product * length, 1);
  return (bitpix / 8) * groupCount * (parameterCount + pixelCount);
}

/**
 * Decodes the data of an uncompressed FITS image.
 * Applies BSCALE, BZERO and BLANK as the FITS Standard describes.
 * @param bytes The data bytes of the HDU, big-endian.
 * @param header The header of the HDU.
 * @param options HDU index for error messages, the `maxPixels` limit and `blankToNaN`.
 * @returns The image.
 * @throws Error when BITPIX is not valid, the bytes are too short, or the image has more
 * pixels than `maxPixels`.
 */
export function decodeFITSImage(
  bytes: Uint8Array,
  header: FITSHeader,
  options: FITSImageDecodeOptions = {}
): FITSImage {
  const bitpix = header.getNumber('BITPIX');
  if (bitpix === undefined || !BITPIX_VALUES.includes(bitpix)) {
    throw new Error(`FITS BITPIX ${bitpix} is not valid`);
  }
  const shape = getFITSShape(header);
  const count = shape.reduce((product, length) => product * length, 1);
  checkFITSPixelCount(count, options.hduIndex ?? 0, options.maxPixels);
  const size = Math.abs(bitpix) / 8;
  if (bytes.length < count * size) {
    throw new Error(`FITS image needs ${count * size} bytes, has ${bytes.length}`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const scale = header.getNumber('BSCALE') ?? 1;
  const zero = header.getNumber('BZERO') ?? 0;
  const blank = header.getNumber('BLANK');
  const isScaled = scale !== 1 || zero !== 0;
  // With blankToNaN, an integer image with BLANK takes the float path below, also when it is
  // not scaled. The float path writes NaN for each BLANK pixel and `value x 1 + 0` for the
  // others, which is exact in the output type.
  const isBlankToNaN = options.blankToNaN === true && bitpix > 0 && blank !== undefined;

  if (bitpix === 16 && scale === 1 && zero === 32768 && !isBlankToNaN) {
    const data = new Uint16Array(count);
    for (let index = 0; index < count; index++) {
      data[index] = view.getInt16(index * 2, false) + 32768;
    }
    return {shape, data, bitpix, compressed: false};
  }

  if (!isScaled && !isBlankToNaN) {
    return {
      shape,
      data: readRaw(view, bitpix, count),
      bitpix,
      compressed: false
    };
  }

  const isIntegerType = bitpix > 0;
  const data =
    bitpix === 8 || bitpix === 16 || bitpix === -32
      ? new Float32Array(count)
      : new Float64Array(count);
  for (let index = 0; index < count; index++) {
    const raw = readSample(view, bitpix, index);
    data[index] =
      isIntegerType && blank !== undefined && Number(raw) === blank
        ? NaN
        : Number(raw) * scale + zero;
  }
  return {shape, data, bitpix, compressed: false};
}

/** Reads all samples without scaling. */
function readRaw(view: DataView, bitpix: number, count: number): FITSImage['data'] {
  switch (bitpix) {
    case 8:
      return new Uint8Array(view.buffer, view.byteOffset, count).slice();
    case 16: {
      const data = new Int16Array(count);
      for (let index = 0; index < count; index++) {
        data[index] = view.getInt16(index * 2, false);
      }
      return data;
    }
    case 32: {
      const data = new Int32Array(count);
      for (let index = 0; index < count; index++) {
        data[index] = view.getInt32(index * 4, false);
      }
      return data;
    }
    case 64: {
      const data = new BigInt64Array(count);
      for (let index = 0; index < count; index++) {
        data[index] = view.getBigInt64(index * 8, false);
      }
      return data;
    }
    case -32: {
      const data = new Float32Array(count);
      for (let index = 0; index < count; index++) {
        data[index] = view.getFloat32(index * 4, false);
      }
      return data;
    }
    default: {
      const data = new Float64Array(count);
      for (let index = 0; index < count; index++) {
        data[index] = view.getFloat64(index * 8, false);
      }
      return data;
    }
  }
}

/** Reads one sample as a number or bigint. */
function readSample(view: DataView, bitpix: number, index: number): number | bigint {
  switch (bitpix) {
    case 8:
      return view.getUint8(index);
    case 16:
      return view.getInt16(index * 2, false);
    case 32:
      return view.getInt32(index * 4, false);
    case 64:
      return view.getBigInt64(index * 8, false);
    case -32:
      return view.getFloat32(index * 4, false);
    default:
      return view.getFloat64(index * 8, false);
  }
}

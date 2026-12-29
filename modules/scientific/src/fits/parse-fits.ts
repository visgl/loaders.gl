// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {parseFITSHeader, type FITSHeader} from './fits-header';
import {decodeFITSImage, getFITSDataSize, validateFITSHeader, type FITSImage} from './fits-image';
import {
  decodeCompressedImage,
  mapFITSCompressedImageHeader,
  splitFITSBinaryTable
} from './fits-tile-compression';
import {DEFAULT_FITS_MAX_PIXELS, type FITSLoaderOptions} from './fits-options';

export type {FITSLoaderOptions} from './fits-options';

/** Size of one FITS block in bytes. */
const BLOCK_SIZE = 2880;

/** One header and data unit of a FITS file. */
export type FITSHDU = {
  /** Position of the HDU in the file. The primary HDU is 0. */
  index: number;
  /** Kind of HDU. */
  type: 'primary' | 'image' | 'bintable' | 'table' | 'unknown';
  /** The header of the HDU. */
  header: FITSHeader;
  /** The decoded image, or null when the HDU holds no image or was not selected. */
  image: FITSImage | null;
};

/** All HDUs of a FITS file. */
export type FITSData = {
  /** HDUs in file order. */
  hdus: FITSHDU[];
};

/**
 * Parses a FITS file into its HDUs.
 * @param arrayBuffer File bytes.
 * @param options Loader options.
 * @returns The HDUs with headers and decoded images.
 * @throws Error when the file is not FITS or the data of an HDU is truncated.
 */
export async function parseFITS(
  arrayBuffer: ArrayBuffer,
  options?: FITSLoaderOptions
): Promise<FITSData> {
  const bytes = new Uint8Array(arrayBuffer);
  const selected = options?.fits?.hdus;
  const maxPixels = options?.fits?.maxPixels ?? DEFAULT_FITS_MAX_PIXELS;
  if (typeof maxPixels !== 'number' || !Number.isFinite(maxPixels) || maxPixels < 0) {
    throw new Error(`FITS fits.maxPixels ${maxPixels} is not valid`);
  }
  const blankToNaN = options?.fits?.blankToNaN ?? false;
  if (typeof blankToNaN !== 'boolean') {
    throw new Error(`FITS fits.blankToNaN ${blankToNaN} is not valid`);
  }
  const hdus: FITSHDU[] = [];
  let offset = 0;

  // An empty buffer and a buffer of other data both fail here.
  if (new TextDecoder().decode(bytes.subarray(0, 6)) !== 'SIMPLE') {
    throw new Error('FITS file does not start with SIMPLE = T');
  }
  while (offset < bytes.length) {
    const index = hdus.length;
    if (index > 0 && isPadding(bytes, offset)) {
      break;
    }
    const {header: hduHeader, dataOffset} = parseFITSHeader(bytes, offset);
    let header = hduHeader;
    if (index === 0 && header.get('SIMPLE') !== true) {
      throw new Error('FITS file does not start with SIMPLE = T');
    }
    validateFITSHeader(header, index);
    const type = getHDUType(header, index);
    const size = getFITSDataSize(header);
    if (!Number.isSafeInteger(size)) {
      throw new Error(`FITS HDU ${index}: data size ${size} is not valid`);
    }
    if (dataOffset + size > bytes.length) {
      throw new Error(
        `FITS HDU ${index} is truncated: needs ${size} bytes, file has ${Math.max(0, bytes.length - dataOffset)}`
      );
    }

    let image: FITSImage | null = null;
    const isSelected = !selected || selected.includes(index);
    const dataBytes = bytes.subarray(dataOffset, dataOffset + size);
    if (type === 'bintable' && header.get('ZIMAGE') === true) {
      // A BINTABLE with ZIMAGE = T holds a tile compressed image.
      if (isSelected) {
        const {tableBytes, heapBytes} = splitFITSBinaryTable(dataBytes, header, index);
        ({header, image} = await decodeCompressedImage(
          tableBytes,
          heapBytes,
          header,
          index,
          maxPixels,
          blankToNaN
        ));
      } else {
        header = mapFITSCompressedImageHeader(header, index);
      }
      hdus.push({index, type: 'image', header, image});
    } else {
      if (isSelected && (type === 'primary' || type === 'image') && size > 0) {
        image = decodeFITSImage(dataBytes, header, {hduIndex: index, maxPixels, blankToNaN});
      }
      hdus.push({index, type, header, image});
    }

    const nextOffset = dataOffset + Math.ceil(size / BLOCK_SIZE) * BLOCK_SIZE;
    if (nextOffset <= offset) {
      throw new Error(`FITS HDU ${index}: next HDU offset does not advance`);
    }
    offset = nextOffset;
  }
  return {hdus};
}

/** Finds the HDU type from XTENSION. */
function getHDUType(header: FITSHeader, index: number): FITSHDU['type'] {
  if (index === 0) {
    return 'primary';
  }
  switch (header.getString('XTENSION')) {
    case 'BINTABLE':
      return 'bintable';
    case 'TABLE':
      return 'table';
    case 'IMAGE':
      return 'image';
    default:
      return 'unknown';
  }
}

/** Returns true when all bytes from offset are 0x00, or all are 0x20. */
function isPadding(bytes: Uint8Array, offset: number): boolean {
  const first = bytes[offset];
  if (first !== 0 && first !== 0x20) {
    return false;
  }
  for (let index = offset; index < bytes.length; index++) {
    if (bytes[index] !== first) {
      return false;
    }
  }
  return true;
}

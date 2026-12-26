// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Decoder for tile compressed images, written from the FITS Tiled Image Compression
// Convention (Pence et al., registered FITS convention) and FITS Standard 4.0, section 7.3.

import {FITSHeader, type FITSCard} from './fits-header';
import {
  checkFITSPixelCount,
  decodeFITSImage,
  validateFITSHeader,
  type FITSImage
} from './fits-image';
import {DEFAULT_FITS_MAX_PIXELS} from './fits-options';

/** Number of values in the dither random table. */
const RANDOM_COUNT = 10000;
/** Default null value of quantized pixels. */
const DEFAULT_NULL_VALUE = -2147483647;
/**
 * Largest output-to-input size ratio of deflate. One 258 byte match costs at least 2 bits.
 * A tile that claims more output than this cannot be valid gzip data.
 */
const MAX_DEFLATE_RATIO = 1032;
/** Extra output bytes that the bound above allows for small tiles. */
const DEFLATE_SLACK = 1024;
/** Size of the input slices that gunzip writes to the decompression stream. */
const GUNZIP_SLICE_SIZE = 16 * 1024;
/** Valid ZBITPIX values. */
const BITPIX_VALUES = [8, 16, 32, 64, -32, -64];
/** Supported compression types. */
const COMPRESSION_TYPES = ['GZIP_1', 'GZIP_2', 'NOCOMPRESS'];

/** Byte widths of the binary table column types (FITS Standard 4.0, table 18). */
const TYPE_SIZES: Record<string, number> = {
  L: 1,
  B: 1,
  A: 1,
  I: 2,
  J: 4,
  K: 8,
  E: 4,
  D: 8,
  C: 8,
  M: 16,
  P: 8,
  Q: 16
};

/** Keywords of the compressed table that the image header does not keep. */
const REMOVED_KEYS = new Set([
  'XTENSION',
  'BITPIX',
  'PCOUNT',
  'GCOUNT',
  'TFIELDS',
  'THEAP',
  'CHECKSUM',
  'DATASUM',
  'ZIMAGE',
  'ZCMPTYPE',
  'ZBITPIX',
  'ZNAXIS',
  'ZMASKCMP',
  'ZQUANTIZ',
  'ZDITHER0',
  'ZSIMPLE',
  'ZTENSION',
  'ZEXTEND',
  'ZBLOCKED',
  'ZPCOUNT',
  'ZGCOUNT',
  'ZHECKSUM',
  'ZDATASUM',
  'ZSCALE',
  'ZZERO',
  'ZBLANK'
]);
/** Indexed keywords of the compressed table that the image header does not keep. */
const REMOVED_KEY_PATTERN =
  /^(NAXIS\d+|ZNAXIS\d+|ZTILE\d+|ZNAME\d+|ZVAL\d+|T(TYPE|FORM|UNIT|NULL|SCAL|ZERO|DISP|DIM|DMIN|DMAX|LMIN|LMAX)\d+)$/;

/** One column of a binary table. */
type Column = {
  /** TFORMn text. */
  format: string;
  /** Byte offset of the field in a row. */
  offset: number;
  /** Data type code. For P and Q, the code of the array elements. */
  type: string;
  /** Descriptor size code: 'P', 'Q', or '' for a fixed size field. */
  descriptor: '' | 'P' | 'Q';
  /** Repeat count. */
  repeat: number;
  /** Index of the column, starting at 1. */
  number: number;
  /** TTYPEn in upper case, or `column n` when TTYPEn is absent. */
  name: string;
};

/** The structure of a tile compressed image, read from the keywords. */
type CompressedImageLayout = {
  bitpix: number;
  /** Axis lengths, NAXIS1 first. */
  axes: number[];
  /** Tile lengths, ZTILE1 first. */
  tiles: number[];
  compression: string;
  quantize: 'NONE' | 'NO_DITHER' | 'SUBTRACTIVE_DITHER_1';
  dither0: number;
};

/** The dither random table, made on first use by `getFITSRandomValues`. */
let randomValues: Float64Array | null = null;

/**
 * Returns the 10000 random values of the subtractive dither algorithm.
 * The convention makes them with the Park-Miller minimal standard generator:
 * seed 1, multiplier 16807, modulus 2147483647. Each value is `seed / modulus`.
 * The convention gives 1043618065 as the seed after 10000 steps, as a check.
 * @returns The table. Do not change it: the result is shared.
 */
export function getFITSRandomValues(): Float64Array {
  if (!randomValues) {
    const modulus = 2147483647;
    const values = new Float64Array(RANDOM_COUNT);
    let seed = 1;
    for (let index = 0; index < RANDOM_COUNT; index++) {
      const product = 16807 * seed;
      seed = product - modulus * Math.floor(product / modulus);
      values[index] = seed / modulus;
    }
    randomValues = values;
  }
  return randomValues;
}

/**
 * Splits the data of a binary table HDU into the main table and the heap.
 * @param dataBytes The data bytes of the HDU, without padding.
 * @param header The header of the HDU.
 * @param hduIndex Index of the HDU, used in error messages.
 * @returns The table bytes (NAXIS1 x NAXIS2) and the heap bytes, which start at THEAP.
 * @throws Error when NAXIS1, NAXIS2, PCOUNT or THEAP is not valid for the data.
 */
export function splitFITSBinaryTable(
  dataBytes: Uint8Array,
  header: FITSHeader,
  hduIndex: number
): {tableBytes: Uint8Array; heapBytes: Uint8Array} {
  const fail = (key: string): never => {
    throw new Error(`FITS HDU ${hduIndex}: ${key} ${header.get(key)} is not valid`);
  };
  const rowLength = header.getNumber('NAXIS1');
  const rowCount = header.getNumber('NAXIS2');
  if (!isCount(rowLength)) {
    fail('NAXIS1');
  }
  if (!isCount(rowCount)) {
    fail('NAXIS2');
  }
  const tableLength = (rowLength as number) * (rowCount as number);
  const parameterCount = header.getNumber('PCOUNT') ?? 0;
  if (!Number.isSafeInteger(tableLength) || tableLength + parameterCount > dataBytes.length) {
    throw new Error(
      `FITS HDU ${hduIndex}: table needs ${tableLength + parameterCount} bytes, has ${dataBytes.length}`
    );
  }
  const heapStart = header.has('THEAP') ? header.getNumber('THEAP') : tableLength;
  if (
    !isCount(heapStart) ||
    (heapStart as number) < tableLength ||
    (heapStart as number) > tableLength + parameterCount
  ) {
    fail('THEAP');
  }
  return {
    tableBytes: dataBytes.subarray(0, tableLength),
    heapBytes: dataBytes.subarray(heapStart as number, tableLength + parameterCount)
  };
}

/**
 * Maps the header of a compressed image table to the header of the image.
 * `ZBITPIX` becomes `BITPIX` and `ZNAXISn` becomes `NAXISn`. The tile, compression and
 * table keywords are removed. WCS and all other keywords are kept in their order.
 * For an integer image, a `ZBLANK` keyword becomes `BLANK` when `BLANK` is absent.
 * @param header The header of the BINTABLE HDU with `ZIMAGE = T`.
 * @param hduIndex Index of the HDU, used in error messages.
 * @returns The image header.
 * @throws Error when ZBITPIX, ZNAXIS, ZNAXISn, ZPCOUNT or ZGCOUNT is not valid.
 */
export function mapFITSCompressedImageHeader(header: FITSHeader, hduIndex: number): FITSHeader {
  const {bitpix, axes} = readImageAxes(header, hduIndex);
  const parameterCount = header.getNumber('ZPCOUNT');
  if (header.has('ZPCOUNT') && !isCount(parameterCount)) {
    throw new Error(`FITS HDU ${hduIndex}: ZPCOUNT ${header.get('ZPCOUNT')} is not valid`);
  }
  const groupCount = header.getNumber('ZGCOUNT');
  if (header.has('ZGCOUNT') && (!isCount(groupCount) || (groupCount as number) < 1)) {
    throw new Error(`FITS HDU ${hduIndex}: ZGCOUNT ${header.get('ZGCOUNT')} is not valid`);
  }
  const cards: FITSCard[] = [
    {key: 'XTENSION', value: header.getString('ZTENSION') ?? 'IMAGE'},
    {key: 'BITPIX', value: bitpix},
    {key: 'NAXIS', value: axes.length},
    ...axes.map((length, axis) => ({key: `NAXIS${axis + 1}`, value: length})),
    {key: 'PCOUNT', value: parameterCount ?? 0},
    {key: 'GCOUNT', value: groupCount ?? 1}
  ];
  if (header.has('ZHECKSUM')) {
    cards.push({key: 'CHECKSUM', value: header.get('ZHECKSUM') ?? null});
  }
  if (header.has('ZDATASUM')) {
    cards.push({key: 'DATASUM', value: header.get('ZDATASUM') ?? null});
  }
  for (const card of header.cards) {
    if (
      card.key !== 'NAXIS' &&
      !REMOVED_KEYS.has(card.key) &&
      !REMOVED_KEY_PATTERN.test(card.key)
    ) {
      cards.push(card);
    }
  }
  const blank = header.get('ZBLANK');
  if (bitpix > 0 && blank !== undefined && !Number.isSafeInteger(blank)) {
    throw new Error(`FITS HDU ${hduIndex}: ZBLANK ${blank} is not valid`);
  }
  if (bitpix > 0 && typeof blank === 'number' && !header.has('BLANK')) {
    cards.push({key: 'BLANK', value: blank});
  }
  const imageHeader = new FITSHeader(cards);
  validateFITSHeader(imageHeader, hduIndex);
  return imageHeader;
}

/**
 * Decodes a tile compressed image (FITS Tiled Image Compression Convention).
 * Supports `ZCMPTYPE` `GZIP_1`, `GZIP_2` and `NOCOMPRESS`, and `ZQUANTIZ` absent,
 * `NONE` (lossless), `NO_DITHER` and `SUBTRACTIVE_DITHER_1`. `SUBTRACTIVE_DITHER_1` requires
 * `ZDITHER0` (an integer from 1 to 10000). All table values are checked before use.
 * @param tableBytes The main table bytes (NAXIS1 x NAXIS2).
 * @param heapBytes The heap bytes, starting at THEAP.
 * @param header The header of the BINTABLE HDU with `ZIMAGE = T`.
 * @param hduIndex Index of the HDU, used in error messages.
 * @param maxPixels Largest pixel count of the image. Larger images throw before allocation.
 * @param blankToNaN When true, an integer image with BLANK returns float pixels with NaN for
 * each BLANK pixel. Default false.
 * @returns The image header and the image.
 * @throws Error when a value is not valid or not supported, when a tile is damaged, or when the
 * image is larger than `maxPixels` or than the compressed data allows.
 */
export async function decodeCompressedImage(
  tableBytes: Uint8Array,
  heapBytes: Uint8Array,
  header: FITSHeader,
  hduIndex: number = 0,
  maxPixels: number = DEFAULT_FITS_MAX_PIXELS,
  blankToNaN: boolean = false
): Promise<{header: FITSHeader; image: FITSImage}> {
  const prefix = `FITS HDU ${hduIndex}`;
  let imageHeader = mapFITSCompressedImageHeader(header, hduIndex);
  const layout = readLayout(header, hduIndex);
  const {columns, rowWidth: columnWidth} = readColumns(header, hduIndex);
  const rowLength = header.getNumber('NAXIS1') as number;
  const rowCount = header.getNumber('NAXIS2') as number;
  if (header.getNumber('BITPIX') !== 8 || header.getNumber('NAXIS') !== 2) {
    throw new Error(`${prefix}: a compressed image table needs BITPIX 8 and NAXIS 2`);
  }
  if (columnWidth !== rowLength) {
    throw new Error(
      `${prefix}: NAXIS1 ${rowLength} does not match the column widths ${columnWidth}`
    );
  }
  if (tableBytes.length < rowLength * rowCount) {
    throw new Error(
      `${prefix}: table needs ${rowLength * rowCount} bytes, has ${tableBytes.length}`
    );
  }

  const tileCounts = layout.axes.map((length, axis) => Math.ceil(length / layout.tiles[axis]));
  const tileCount = tileCounts.reduce((product, count) => product * count, 1);
  if (tileCount !== rowCount) {
    throw new Error(`${prefix}: tile count ${tileCount} does not match ${rowCount} table rows`);
  }
  const pixelCount = layout.axes.reduce((product, length) => product * length, 1);
  const isQuantized = layout.quantize !== 'NONE';
  const imageWordSize = Math.abs(layout.bitpix) / 8;
  if (!Number.isSafeInteger(pixelCount * imageWordSize)) {
    throw new Error(`${prefix}: image size ${pixelCount} pixels is not valid`);
  }
  checkFITSPixelCount(pixelCount, hduIndex, maxPixels);

  const dataColumn = getDescriptorColumn(columns, 'COMPRESSED_DATA', hduIndex);
  const fallbackColumn = getDescriptorColumn(columns, 'GZIP_COMPRESSED_DATA', hduIndex);
  if (!dataColumn) {
    throw new Error(`${prefix}: compressed image table has no COMPRESSED_DATA column`);
  }
  for (const name of ['NULL_PIXEL_MASK', 'UNCOMPRESSED_DATA']) {
    if (columns.has(name)) {
      throw new Error(`${prefix}: column ${name} is not supported`);
    }
  }
  const scaleColumn = getScalarColumn(columns, 'ZSCALE', hduIndex);
  const zeroColumn = getScalarColumn(columns, 'ZZERO', hduIndex);
  const blankColumn = getScalarColumn(columns, 'ZBLANK', hduIndex);
  if (isQuantized && !scaleColumn && !header.has('ZSCALE')) {
    throw new Error(`${prefix}: quantized image has no ZSCALE`);
  }
  if (isQuantized && !zeroColumn && !header.has('ZZERO')) {
    throw new Error(`${prefix}: quantized image has no ZZERO`);
  }

  const table = new DataView(tableBytes.buffer, tableBytes.byteOffset, tableBytes.byteLength);
  const geometry = {axes: layout.axes, tiles: layout.tiles, tileCounts};

  // First pass: check every descriptor and tile length before any large allocation.
  /** The checked input of one tile. */
  type TileSource = {
    /** Heap bytes of the tile. */
    bytes: Uint8Array;
    /** True when the bytes come from the GZIP_COMPRESSED_DATA column. */
    isFallback: boolean;
    /** Byte length of the tile after decompression. */
    expectedLength: number;
  };
  const sources: TileSource[] = [];
  for (let row = 0; row < rowCount; row++) {
    const rowOffset = row * rowLength;
    const tilePixelCount = getTileDimensions(geometry, row).reduce(
      (product, length) => product * length,
      1
    );
    let bytes = readDescriptor(table, rowOffset, dataColumn, heapBytes, row, hduIndex);
    let isFallback = false;
    if (bytes.length === 0 && fallbackColumn) {
      bytes = readDescriptor(table, rowOffset, fallbackColumn, heapBytes, row, hduIndex);
      isFallback = true;
    }
    const wordSize = isQuantized && !isFallback ? 4 : imageWordSize;
    const expectedLength = tilePixelCount * wordSize;
    const isGzip = isFallback || layout.compression !== 'NOCOMPRESS';
    if (bytes.length === 0 && expectedLength > 0) {
      throw new Error(`${prefix}: row ${row + 1} has no COMPRESSED_DATA or GZIP_COMPRESSED_DATA`);
    }
    if (!isGzip && bytes.length !== expectedLength) {
      throw new Error(
        `${prefix}: row ${row + 1} has ${bytes.length} bytes, expected ${expectedLength}`
      );
    }
    if (isGzip && expectedLength > bytes.length * MAX_DEFLATE_RATIO + DEFLATE_SLACK) {
      throw new Error(
        `${prefix}: row ${row + 1} cannot decompress ${bytes.length} bytes to ${expectedLength} bytes`
      );
    }
    sources.push({bytes, isFallback, expectedLength});
  }

  // Rows can point at the same heap bytes. Bound the total output by the unique gzip input.
  const gzipSources = sources.filter(
    source => source.isFallback || layout.compression !== 'NOCOMPRESS'
  );
  const neededLength = gzipSources.reduce((sum, source) => sum + source.expectedLength, 0);
  const uniqueLength = getUniqueByteCount(
    gzipSources.map(source => source.bytes),
    heapBytes
  );
  const allowedLength = uniqueLength * MAX_DEFLATE_RATIO + gzipSources.length * DEFLATE_SLACK;
  if (neededLength > allowedLength) {
    throw new Error(
      `${prefix}: image needs ${neededLength} bytes, compressed data allows at most ${allowedLength}`
    );
  }

  // An integer image with a ZBLANK column: each tile can use its own null value, but the
  // image has one BLANK. When the tiles disagree, mark the null pixels while decoding, then
  // choose a BLANK that no valid sample uses, so a valid sample never becomes a null.
  const isIntegerImage = layout.bitpix > 0;
  let rowBlanks: number[] | null = null;
  let nullMask: Uint8Array | null = null;
  if (isIntegerImage && blankColumn && rowCount > 0) {
    const headerBlank = imageHeader.get('BLANK');
    if (headerBlank !== undefined && !Number.isSafeInteger(headerBlank)) {
      throw new Error(`${prefix}: BLANK ${headerBlank} is not valid`);
    }
    rowBlanks = [];
    for (let row = 0; row < rowCount; row++) {
      rowBlanks.push(readIntegerBlank(table, row, blankColumn, prefix, rowLength));
    }
    const preferred = (headerBlank as number | undefined) ?? rowBlanks[0];
    if (rowBlanks.every(value => value === preferred)) {
      rowBlanks = null;
      if (!imageHeader.has('BLANK')) {
        imageHeader = new FITSHeader([...imageHeader.cards, {key: 'BLANK', value: preferred}]);
      }
    } else {
      try {
        nullMask = new Uint8Array(pixelCount);
      } catch {
        throw new Error(`${prefix}: image of ${pixelCount} pixels is too large`);
      }
    }
  }

  let floatData: Float32Array | Float64Array | null = null;
  let rawBytes: Uint8Array | null = null;
  try {
    if (isQuantized) {
      floatData =
        layout.bitpix === -32 ? new Float32Array(pixelCount) : new Float64Array(pixelCount);
    } else {
      rawBytes = new Uint8Array(pixelCount * imageWordSize);
    }
  } catch {
    throw new Error(`${prefix}: image of ${pixelCount} pixels is too large`);
  }

  const random = layout.quantize === 'SUBTRACTIVE_DITHER_1' ? getFITSRandomValues() : null;
  for (let row = 0; row < rowCount; row++) {
    const {bytes, isFallback, expectedLength} = sources[row];
    let tileBytes =
      isFallback || layout.compression !== 'NOCOMPRESS'
        ? await gunzipExact(bytes, expectedLength, `${prefix}: row ${row + 1}`)
        : bytes;
    const wordSize = isQuantized && !isFallback ? 4 : imageWordSize;
    if (!isFallback && layout.compression === 'GZIP_2') {
      tileBytes = unshuffleBytes(tileBytes, wordSize);
    }
    if (rawBytes && rowBlanks && nullMask) {
      const rowBlank = rowBlanks[row];
      const view = new DataView(tileBytes.buffer, tileBytes.byteOffset, tileBytes.byteLength);
      forEachTileRun(geometry, row, (imageStart, tileStart, length) => {
        for (let index = 0; index < length; index++) {
          if (readIntegerWord(view, tileStart + index, wordSize) === rowBlank) {
            nullMask![imageStart + index] = 1;
          }
        }
      });
    }
    const tileView = new DataView(tileBytes.buffer, tileBytes.byteOffset, tileBytes.byteLength);

    if (rawBytes) {
      forEachTileRun(geometry, row, (imageStart, tileStart, length) => {
        rawBytes!.set(
          tileBytes.subarray(tileStart * wordSize, (tileStart + length) * wordSize),
          imageStart * wordSize
        );
      });
      continue;
    }

    // Write the values of the tile straight into the image: no per-tile value array.
    let readValue: (index: number) => number;
    if (isFallback) {
      // GZIP_COMPRESSED_DATA holds the float values losslessly, with no byte shuffle.
      readValue =
        wordSize === 4
          ? index => tileView.getFloat32(index * 4, false)
          : index => tileView.getFloat64(index * 8, false);
    } else {
      const rowOffset = row * rowLength;
      const scale = scaleColumn
        ? readScalar(table, rowOffset, scaleColumn)
        : (header.getNumber('ZSCALE') as number);
      const zero = zeroColumn
        ? readScalar(table, rowOffset, zeroColumn)
        : (header.getNumber('ZZERO') as number);
      const nullValue = blankColumn
        ? readScalar(table, rowOffset, blankColumn)
        : (header.getNumber('ZBLANK') ?? DEFAULT_NULL_VALUE);
      if (!Number.isFinite(scale) || !Number.isFinite(zero)) {
        throw new Error(`${prefix}: row ${row + 1} ZSCALE or ZZERO is not valid`);
      }
      readValue = createDequantizer(
        tileView,
        {scale, zero, nullValue, random},
        row,
        layout.dither0
      );
    }
    const output = floatData as Float32Array | Float64Array;
    forEachTileRun(geometry, row, (imageStart, tileStart, length) => {
      for (let index = 0; index < length; index++) {
        output[imageStart + index] = readValue(tileStart + index);
      }
    });
  }

  if (rawBytes && rowBlanks && nullMask) {
    const blank = chooseIntegerBlank(rawBytes, nullMask, imageWordSize, layout.bitpix, [
      ...(imageHeader.has('BLANK') ? [imageHeader.get('BLANK') as number] : []),
      ...rowBlanks
    ]);
    if (blank === undefined) {
      throw new Error(`${prefix}: no BLANK value is free of valid samples`);
    }
    const view = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
    for (let index = 0; index < pixelCount; index++) {
      if (nullMask[index]) {
        writeIntegerWord(view, index, imageWordSize, blank);
      }
    }
    imageHeader = new FITSHeader([
      ...imageHeader.cards.filter(card => card.key !== 'BLANK'),
      {key: 'BLANK', value: blank}
    ]);
  }

  if (rawBytes) {
    // With blankToNaN, an integer image with BLANK needs the float output of decodeFITSImage.
    const isBlankToNaN = blankToNaN && isIntegerImage && imageHeader.has('BLANK');
    const data = isBlankToNaN ? null : viewBigEndianImage(rawBytes, layout.bitpix, imageHeader);
    if (data) {
      return {
        header: imageHeader,
        image: {shape: [...layout.axes].reverse(), data, bitpix: layout.bitpix, compressed: true}
      };
    }
    const image = decodeFITSImage(rawBytes, imageHeader, {hduIndex, maxPixels, blankToNaN});
    return {header: imageHeader, image: {...image, compressed: true}};
  }
  return {
    header: imageHeader,
    image: {
      shape: [...layout.axes].reverse(),
      data: floatData as Float32Array | Float64Array,
      bitpix: layout.bitpix,
      compressed: true
    }
  };
}

/**
 * Returns a function that converts the quantized integers of one tile to float values.
 *
 * NO_DITHER: `value = I x ZSCALE + ZZERO`.
 * SUBTRACTIVE_DITHER_1: `value = (I - R + 0.5) x ZSCALE + ZZERO`. R comes from the random
 * table. For tile n (n starts at 1), the seed index is `(n - 1 + ZDITHER0 - 1) mod 10000`,
 * and the first table index is `floor(table[seed index] x 500)`. Each pixel of the tile, null
 * pixels included, uses the next table value. At the end of the table, the seed index goes up
 * by 1 (back to 0 after 9999), and the table index starts again at
 * `floor(table[seed index] x 500)`.
 * A pixel with the null value becomes NaN.
 * @param tileView The decompressed big-endian 32 bit integers of the tile.
 * @param parameters Scale, zero, null value and the random table (null for NO_DITHER).
 * @param row Table row of the tile, starting at 0.
 * @param dither0 ZDITHER0.
 * @returns A function from a tile pixel index to its value. With dither, call it for the
 * pixel indexes 0, 1, 2 and so on, in order: the dither state moves one step on each call.
 */
function createDequantizer(
  tileView: DataView,
  parameters: {scale: number; zero: number; nullValue: number; random: Float64Array | null},
  row: number,
  dither0: number
): (index: number) => number {
  const {scale, zero, nullValue, random} = parameters;
  if (!random) {
    return index => {
      const integer = tileView.getInt32(index * 4, false);
      return integer === nullValue ? NaN : integer * scale + zero;
    };
  }
  let seedIndex = (row + dither0 - 1) % RANDOM_COUNT;
  let randomIndex = Math.floor(random[seedIndex] * 500);
  return index => {
    const integer = tileView.getInt32(index * 4, false);
    const offset = random[randomIndex];
    randomIndex++;
    if (randomIndex === RANDOM_COUNT) {
      seedIndex = (seedIndex + 1) % RANDOM_COUNT;
      randomIndex = Math.floor(random[seedIndex] * 500);
    }
    return integer === nullValue ? NaN : (integer - offset + 0.5) * scale + zero;
  };
}

/** True when this platform stores typed array values little-endian. */
const IS_LITTLE_ENDIAN = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * Returns the image as a typed array view of `rawBytes`, without a second full copy.
 * Swaps the bytes of each value in place to the platform order. For BITPIX 16 with
 * BZERO 32768 and BSCALE 1, flips the sign bit in place and returns a Uint16Array.
 * @param rawBytes Big-endian image bytes, owned by the decoder. The function changes them.
 * @param bitpix BITPIX of the image.
 * @param imageHeader The image header, for BSCALE and BZERO.
 * @returns The view, or null when BSCALE or BZERO needs a float output.
 */
function viewBigEndianImage(
  rawBytes: Uint8Array,
  bitpix: number,
  imageHeader: FITSHeader
): FITSImage['data'] | null {
  const scale = imageHeader.getNumber('BSCALE') ?? 1;
  const zero = imageHeader.getNumber('BZERO') ?? 0;
  const isUnsigned16 = bitpix === 16 && scale === 1 && zero === 32768;
  if (!isUnsigned16 && (scale !== 1 || zero !== 0)) {
    return null;
  }
  const wordSize = Math.abs(bitpix) / 8;
  if (IS_LITTLE_ENDIAN && wordSize > 1) {
    for (let start = 0; start < rawBytes.length; start += wordSize) {
      for (let low = start, high = start + wordSize - 1; low < high; low++, high--) {
        const byte = rawBytes[low];
        rawBytes[low] = rawBytes[high];
        rawBytes[high] = byte;
      }
    }
  }
  const {buffer, byteOffset} = rawBytes;
  const count = rawBytes.length / wordSize;
  if (isUnsigned16) {
    const data = new Uint16Array(buffer, byteOffset, count);
    for (let index = 0; index < count; index++) {
      data[index] ^= 0x8000;
    }
    return data;
  }
  switch (bitpix) {
    case 8:
      return rawBytes;
    case 16:
      return new Int16Array(buffer, byteOffset, count);
    case 32:
      return new Int32Array(buffer, byteOffset, count);
    case 64:
      return new BigInt64Array(buffer, byteOffset, count);
    case -32:
      return new Float32Array(buffer, byteOffset, count);
    default:
      return new Float64Array(buffer, byteOffset, count);
  }
}

/** Reads and checks ZBITPIX, ZNAXIS and ZNAXISn. */
function readImageAxes(header: FITSHeader, hduIndex: number): {bitpix: number; axes: number[]} {
  const fail = (key: string): never => {
    throw new Error(`FITS HDU ${hduIndex}: ${key} ${header.get(key)} is not valid`);
  };
  const bitpix = header.getNumber('ZBITPIX');
  if (bitpix === undefined || !BITPIX_VALUES.includes(bitpix)) {
    fail('ZBITPIX');
  }
  const axisCount = header.getNumber('ZNAXIS');
  if (!isCount(axisCount) || (axisCount as number) < 1 || (axisCount as number) > 999) {
    fail('ZNAXIS');
  }
  const axes: number[] = [];
  for (let axis = 1; axis <= (axisCount as number); axis++) {
    const length = header.getNumber(`ZNAXIS${axis}`);
    if (!isCount(length)) {
      fail(`ZNAXIS${axis}`);
    }
    axes.push(length as number);
  }
  return {bitpix: bitpix as number, axes};
}

/** Reads and checks the compression keywords. */
function readLayout(header: FITSHeader, hduIndex: number): CompressedImageLayout {
  const prefix = `FITS HDU ${hduIndex}`;
  const {bitpix, axes} = readImageAxes(header, hduIndex);
  const tiles = axes.map((length, axis) => {
    const key = `ZTILE${axis + 1}`;
    const tile = header.has(key) ? header.getNumber(key) : axis === 0 ? length : 1;
    if (!isCount(tile) || (tile as number) < 1) {
      throw new Error(`${prefix}: ${key} ${header.get(key)} is not valid`);
    }
    return tile as number;
  });
  const compression = header.get('ZCMPTYPE');
  if (typeof compression !== 'string' || !COMPRESSION_TYPES.includes(compression)) {
    throw new Error(`${prefix}: ZCMPTYPE ${compression} is not supported`);
  }

  let quantize: CompressedImageLayout['quantize'] = 'NONE';
  let dither0 = 1;
  if (bitpix < 0) {
    const mode = header.get('ZQUANTIZ');
    if (mode === undefined) {
      // Files without ZQUANTIZ are quantized without dither when ZSCALE is present.
      const hasScale = header.has('ZSCALE') || hasColumn(header, 'ZSCALE');
      quantize = hasScale ? 'NO_DITHER' : 'NONE';
    } else if (mode === 'NONE' || mode === 'NO_DITHER' || mode === 'SUBTRACTIVE_DITHER_1') {
      quantize = mode;
    } else {
      throw new Error(`${prefix}: ZQUANTIZ ${mode} is not supported`);
    }
    if (quantize === 'SUBTRACTIVE_DITHER_1') {
      const value = header.getNumber('ZDITHER0');
      if (!isCount(value) || (value as number) < 1 || (value as number) > RANDOM_COUNT) {
        throw new Error(`${prefix}: ZDITHER0 ${header.get('ZDITHER0')} is not valid`);
      }
      dither0 = value as number;
    }
  }
  return {bitpix, axes, tiles, compression, quantize, dither0};
}

/** Returns true when a column with this TTYPE is present. */
function hasColumn(header: FITSHeader, name: string): boolean {
  const fieldCount = header.getNumber('TFIELDS') ?? 0;
  for (let field = 1; field <= Math.min(fieldCount, 999); field++) {
    if (header.getString(`TTYPE${field}`)?.trim().toUpperCase() === name) {
      return true;
    }
  }
  return false;
}

/**
 * Reads and checks TFIELDS, TTYPEn and TFORMn.
 * Returns the columns by upper case name (the first column wins for a repeated name), and
 * the sum of all column widths.
 */
function readColumns(
  header: FITSHeader,
  hduIndex: number
): {columns: Map<string, Column>; rowWidth: number} {
  const prefix = `FITS HDU ${hduIndex}`;
  const fieldCount = header.getNumber('TFIELDS');
  if (!isCount(fieldCount) || (fieldCount as number) > 999) {
    throw new Error(`${prefix}: TFIELDS ${header.get('TFIELDS')} is not valid`);
  }
  const columns = new Map<string, Column>();
  let offset = 0;
  for (let number = 1; number <= (fieldCount as number); number++) {
    const format = header.getString(`TFORM${number}`);
    if (format === undefined) {
      throw new Error(`${prefix}: TFIELDS ${fieldCount} is not valid: TFORM${number} is missing`);
    }
    const name = header.getString(`TTYPE${number}`)?.trim().toUpperCase() || `column ${number}`;
    const column = parseColumnFormat(format.trim(), number, offset, name, hduIndex);
    offset += getColumnWidth(column);
    if (!Number.isSafeInteger(offset)) {
      throw new Error(`${prefix}: TFORM${number} ${format} is not valid`);
    }
    if (!columns.has(name)) {
      columns.set(name, column);
    }
  }
  return {columns, rowWidth: offset};
}

/** Parses TFORMn (FITS Standard 4.0, section 7.3.2). */
function parseColumnFormat(
  format: string,
  number: number,
  offset: number,
  name: string,
  hduIndex: number
): Column {
  const invalid = () => new Error(`FITS HDU ${hduIndex}: TFORM${number} ${format} is not valid`);
  const match = /^(\d*)([LXBIJKAEDCMPQ])(.*)$/.exec(format);
  if (!match) {
    throw invalid();
  }
  const repeat = match[1] === '' ? 1 : Number(match[1]);
  if (!Number.isSafeInteger(repeat)) {
    throw invalid();
  }
  const code = match[2];
  if (code === 'P' || code === 'Q') {
    const element = /^([LXBIJKAEDCM])(\(\d*\))?$/.exec(match[3]);
    if (!element) {
      throw invalid();
    }
    if (repeat !== 1) {
      throw new Error(`FITS HDU ${hduIndex}: TFORM${number} ${format} is not supported`);
    }
    return {format, offset, type: element[1], descriptor: code, repeat, number, name};
  }
  return {format, offset, type: code, descriptor: '', repeat, number, name};
}

/** Returns the width of a column in bytes. */
function getColumnWidth(column: Column): number {
  if (column.descriptor) {
    return TYPE_SIZES[column.descriptor] * column.repeat;
  }
  if (column.type === 'X') {
    return Math.ceil(column.repeat / 8);
  }
  return TYPE_SIZES[column.type] * column.repeat;
}

/** Returns a byte array descriptor column (1PB or 1QB), or undefined when absent. */
function getDescriptorColumn(
  columns: Map<string, Column>,
  name: string,
  hduIndex: number
): Column | undefined {
  const column = columns.get(name);
  if (column && (!column.descriptor || column.type !== 'B')) {
    throw new Error(
      `FITS HDU ${hduIndex}: TFORM${column.number} ${column.format} is not supported`
    );
  }
  return column;
}

/** Returns a one-value numeric column, or undefined when absent. */
function getScalarColumn(
  columns: Map<string, Column>,
  name: string,
  hduIndex: number
): Column | undefined {
  const column = columns.get(name);
  if (
    column &&
    (column.descriptor !== '' ||
      column.repeat !== 1 ||
      !['I', 'J', 'K', 'E', 'D'].includes(column.type))
  ) {
    throw new Error(
      `FITS HDU ${hduIndex}: TFORM${column.number} ${column.format} is not supported`
    );
  }
  return column;
}

/** Reads one numeric field of a row. */
function readScalar(table: DataView, rowOffset: number, column: Column): number {
  const at = rowOffset + column.offset;
  switch (column.type) {
    case 'I':
      return table.getInt16(at, false);
    case 'J':
      return table.getInt32(at, false);
    case 'K':
      return Number(table.getBigInt64(at, false));
    case 'E':
      return table.getFloat32(at, false);
    default:
      return table.getFloat64(at, false);
  }
}

/**
 * Reads a P or Q array descriptor (FITS Standard 4.0, section 7.3.5) and returns its heap bytes.
 * @throws Error when the count or the offset is negative, or the array is outside the heap.
 */
function readDescriptor(
  table: DataView,
  rowOffset: number,
  column: Column,
  heap: Uint8Array,
  row: number,
  hduIndex: number
): Uint8Array {
  const at = rowOffset + column.offset;
  let count: number;
  let offset: number;
  if (column.descriptor === 'P') {
    count = table.getInt32(at, false);
    offset = table.getInt32(at + 4, false);
  } else {
    count = toSafeNumber(table.getBigInt64(at, false));
    offset = toSafeNumber(table.getBigInt64(at + 8, false));
  }
  const label = `FITS HDU ${hduIndex}: row ${row + 1} ${column.name} descriptor (count ${count}, offset ${offset})`;
  if (!(count >= 0) || !(offset >= 0)) {
    throw new Error(`${label} is not valid`);
  }
  if (count + offset > heap.length) {
    throw new Error(`${label} is outside the heap of ${heap.length} bytes`);
  }
  return heap.subarray(offset, offset + count);
}

/** Converts a bigint to a number. Returns NaN when it is not a safe integer. */
function toSafeNumber(value: bigint): number {
  return value >= 0n && value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : NaN;
}

/** Returns true for a non-negative safe integer. */
function isCount(value: number | undefined): boolean {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0;
}

/** Geometry of the tile grid. */
type TileGeometry = {axes: number[]; tiles: number[]; tileCounts: number[]};

/** Returns the lengths of one tile, NAXIS1 first. Edge tiles can be smaller. */
function getTileDimensions(geometry: TileGeometry, tileIndex: number): number[] {
  const dimensions: number[] = [];
  let remainder = tileIndex;
  for (let axis = 0; axis < geometry.axes.length; axis++) {
    const position = remainder % geometry.tileCounts[axis];
    remainder = Math.floor(remainder / geometry.tileCounts[axis]);
    const origin = position * geometry.tiles[axis];
    dimensions.push(Math.min(geometry.tiles[axis], geometry.axes[axis] - origin));
  }
  return dimensions;
}

/**
 * Calls back once for each run of pixels along axis 1 in one tile.
 * Tiles are in FITS order: the tile index along axis 1 changes fastest.
 * @param callback Receives the image pixel index, the tile pixel index and the run length.
 */
function forEachTileRun(
  geometry: TileGeometry,
  tileIndex: number,
  callback: (imageStart: number, tileStart: number, length: number) => void
): void {
  const {axes, tiles, tileCounts} = geometry;
  const axisCount = axes.length;
  const origin: number[] = [];
  const dimensions = getTileDimensions(geometry, tileIndex);
  let remainder = tileIndex;
  for (let axis = 0; axis < axisCount; axis++) {
    origin.push((remainder % tileCounts[axis]) * tiles[axis]);
    remainder = Math.floor(remainder / tileCounts[axis]);
  }
  const strides: number[] = [];
  let stride = 1;
  for (let axis = 0; axis < axisCount; axis++) {
    strides.push(stride);
    stride *= axes[axis];
  }
  const runLength = dimensions[0];
  const runCount = dimensions.slice(1).reduce((product, length) => product * length, 1);
  const counter = new Array<number>(axisCount).fill(0);
  for (let run = 0; run < runCount; run++) {
    let imageStart = origin[0];
    for (let axis = 1; axis < axisCount; axis++) {
      imageStart += (origin[axis] + counter[axis]) * strides[axis];
    }
    callback(imageStart, run * runLength, runLength);
    for (let axis = 1; axis < axisCount; axis++) {
      counter[axis]++;
      if (counter[axis] < dimensions[axis]) {
        break;
      }
      counter[axis] = 0;
    }
  }
}

/** Reverses the GZIP_2 byte shuffle: all first bytes of the values come first, and so on. */
function unshuffleBytes(bytes: Uint8Array, size: number): Uint8Array {
  if (size === 1) {
    return bytes;
  }
  const count = bytes.length / size;
  const result = new Uint8Array(bytes.length);
  for (let byte = 0; byte < size; byte++) {
    const source = byte * count;
    for (let index = 0; index < count; index++) {
      result[index * size + byte] = bytes[source + index];
    }
  }
  return result;
}

/** Returns the number of heap bytes that the ranges cover. Shared bytes count once. */
function getUniqueByteCount(ranges: Uint8Array[], heap: Uint8Array): number {
  const intervals = ranges
    .filter(range => range.length > 0)
    .map(range => [
      range.byteOffset - heap.byteOffset,
      range.byteOffset - heap.byteOffset + range.length
    ])
    .sort((left, right) => left[0] - right[0]);
  let total = 0;
  let end = -1;
  for (const [start, stop] of intervals) {
    if (start >= end) {
      total += stop - start;
      end = stop;
    } else if (stop > end) {
      total += stop - end;
      end = stop;
    }
  }
  return total;
}

/**
 * Reads the ZBLANK column of one row of an integer image.
 * @throws Error when the value is not a safe integer.
 */
function readIntegerBlank(
  table: DataView,
  row: number,
  column: Column,
  prefix: string,
  rowLength: number
): number {
  const value = readScalar(table, row * rowLength, column);
  if (!Number.isSafeInteger(value)) {
    throw new Error(`${prefix}: row ${row + 1} ZBLANK ${value} is not valid`);
  }
  return value;
}

/** Reads integer word `index` of a big-endian image or tile. BITPIX 8 is unsigned. */
function readIntegerWord(view: DataView, index: number, size: number): number {
  const at = index * size;
  switch (size) {
    case 1:
      return view.getUint8(at);
    case 2:
      return view.getInt16(at, false);
    case 4:
      return view.getInt32(at, false);
    default:
      // A 64-bit value outside the safe range cannot equal a safe-integer BLANK.
      return Number(view.getBigInt64(at, false));
  }
}

/** Writes integer word `index` of a big-endian image. */
function writeIntegerWord(view: DataView, index: number, size: number, value: number): void {
  const at = index * size;
  switch (size) {
    case 1:
      view.setUint8(at, value);
      break;
    case 2:
      view.setInt16(at, value, false);
      break;
    case 4:
      view.setInt32(at, value, false);
      break;
    default:
      view.setBigInt64(at, BigInt(value), false);
  }
}

/**
 * Returns a BLANK value that no valid (not null) sample of the image uses.
 * Tries the `preferred` values in order, then the values from the low end of the BITPIX range.
 * @returns undefined when every value of the range is a valid sample (BITPIX 8 only).
 */
function chooseIntegerBlank(
  bytes: Uint8Array,
  nullMask: Uint8Array,
  size: number,
  bitpix: number,
  preferred: number[]
): number | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const used = new Set<number>();
  for (let index = 0; index < nullMask.length; index++) {
    if (!nullMask[index]) {
      used.add(readIntegerWord(view, index, size));
    }
  }
  const [min, max] = INTEGER_RANGES[bitpix];
  for (const value of preferred) {
    if (value >= min && value <= max && !used.has(value)) {
      return value;
    }
  }
  // At most used.size values are taken, so this loop ends after used.size + 1 steps.
  for (let value = min; value <= max && value <= min + used.size; value++) {
    if (!used.has(value)) {
      return value;
    }
  }
  return undefined;
}

/** The values a BLANK can take for each integer BITPIX. 64-bit is limited to safe integers. */
const INTEGER_RANGES: Record<number, [number, number]> = {
  8: [0, 255],
  16: [-32768, 32767],
  32: [-2147483648, 2147483647],
  64: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]
};

/**
 * Decompresses gzip data to exactly `expectedLength` bytes.
 * Writes the input in 16 KiB slices and reads the output while it writes, so little output
 * is held before the length check. Stops and throws as soon as the output is too long.
 * @param label Start of error messages, naming the HDU and the row.
 */
async function gunzipExact(
  bytes: Uint8Array,
  expectedLength: number,
  label: string
): Promise<Uint8Array> {
  const result = new Uint8Array(expectedLength);
  const stream = new DecompressionStream('gzip');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();
  const writing = (async () => {
    for (let start = 0; start < bytes.length; start += GUNZIP_SLICE_SIZE) {
      await writer.write(bytes.slice(start, start + GUNZIP_SLICE_SIZE));
    }
    await writer.close();
  })();
  // Errors of the write side also reach the read side. Do not leave this promise unhandled.
  writing.catch(() => {});
  let length = 0;
  let isTooLong = false;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) {
        break;
      }
      if (length + value.length > expectedLength) {
        isTooLong = true;
        break;
      }
      result.set(value, length);
      length += value.length;
    }
  } catch (error) {
    throw new Error(`${label} gzip data is not valid: ${(error as Error).message}`);
  }
  if (isTooLong) {
    await reader.cancel().catch(() => {});
    throw new Error(`${label} decompresses to more than ${expectedLength} bytes`);
  }
  if (length !== expectedLength) {
    throw new Error(`${label} decompresses to ${length} bytes, expected ${expectedLength}`);
  }
  return result;
}

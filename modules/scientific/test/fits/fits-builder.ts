// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** Test helper that writes FITS bytes (FITS Standard 4.0, section 4). */

const BLOCK_SIZE = 2880;
const CARD_SIZE = 80;
const FITS_NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[EeDd][+-]?\d+)?$/;

/** Pads or cuts text to 80 characters. */
function padCard(text: string): string {
  return text.padEnd(CARD_SIZE, ' ').slice(0, CARD_SIZE);
}

/**
 * Writes one 80 character header card.
 * Numbers and booleans are written natively. A string that starts with `'` or `(`, or that
 * is a FITS number, is written raw. Other strings are quoted. A key longer than 8 characters
 * is a full card line (such as a COMMENT card) and is written as is.
 */
export function card(key: string, value?: string | number | boolean, comment?: string): string {
  if (key.length > 8) {
    return padCard(key);
  }
  let valueText = '';
  if (typeof value === 'boolean') {
    valueText = (value ? 'T' : 'F').padStart(20, ' ');
  } else if (typeof value === 'number') {
    valueText = String(value).padStart(20, ' ');
  } else if (typeof value === 'string') {
    if (value.startsWith("'") || value.startsWith('(') || FITS_NUMBER.test(value)) {
      valueText = value.length < 20 ? value.padStart(20, ' ') : value;
    } else {
      const quoted = `'${value.replace(/'/g, "''").padEnd(8, ' ')}'`;
      valueText = quoted.length < 20 ? quoted.padEnd(20, ' ') : quoted;
    }
  }
  const text = `${key.padEnd(8, ' ')}= ${valueText}${comment ? ` / ${comment}` : ''}`;
  return padCard(text);
}

/** Builds a FITS file. Pads headers with spaces and data with zero bytes to 2880 bytes. */
export function buildFITS(hdus: Array<{cards: string[]; data?: Uint8Array}>): ArrayBuffer {
  const parts: Uint8Array[] = [];
  const encoder = new TextEncoder();
  for (const hdu of hdus) {
    const headerText = [...hdu.cards, 'END'].map(padCard).join('');
    const headerLength = Math.ceil(headerText.length / BLOCK_SIZE) * BLOCK_SIZE;
    parts.push(encoder.encode(headerText.padEnd(headerLength, ' ')));
    if (hdu.data) {
      const dataLength = Math.ceil(hdu.data.length / BLOCK_SIZE) * BLOCK_SIZE;
      const data = new Uint8Array(dataLength);
      data.set(hdu.data);
      parts.push(data);
    }
  }
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result.buffer;
}

/** Encodes numbers as big-endian bytes of the given FITS type. */
export function bigEndian(
  type: 'int8' | 'int16' | 'int32' | 'int64' | 'float32' | 'float64',
  values: number[] | bigint[]
): Uint8Array {
  const sizes = {int8: 1, int16: 2, int32: 4, int64: 8, float32: 4, float64: 8};
  const size = sizes[type];
  const bytes = new Uint8Array(values.length * size);
  const view = new DataView(bytes.buffer);
  values.forEach((value, index) => {
    const at = index * size;
    switch (type) {
      case 'int8':
        view.setInt8(at, Number(value));
        break;
      case 'int16':
        view.setInt16(at, Number(value), false);
        break;
      case 'int32':
        view.setInt32(at, Number(value), false);
        break;
      case 'int64':
        view.setBigInt64(at, BigInt(value), false);
        break;
      case 'float32':
        view.setFloat32(at, Number(value), false);
        break;
      case 'float64':
        view.setFloat64(at, Number(value), false);
        break;
    }
  });
  return bytes;
}

/** Options of `buildCompressedImageHDU`. */
export type CompressedImageOptions = {
  /** Image width (ZNAXIS1). */
  width: number;
  /** Image height (ZNAXIS2). One tile per row. */
  height: number;
  /** Pixel values in FITS order. */
  values: ArrayLike<number>;
  /** ZCMPTYPE. Other strings are written as is, with GZIP_1 data. */
  cmp: 'GZIP_1' | 'GZIP_2' | 'NOCOMPRESS' | string;
  /** ZBITPIX of the image. Default -32. Quantization needs a float ZBITPIX. */
  bitpix?: 8 | 16 | 32 | 64 | -32 | -64;
  /** Quantization of the float values. Absent: lossless tiles. */
  quantize?: {
    mode: 'NO_DITHER' | 'SUBTRACTIVE_DITHER_1';
    scale: number;
    zero: number;
    dither0?: number;
    /** Write ZSCALE and ZZERO as keywords instead of columns. */
    asKeywords?: boolean;
  };
  /** Pixel indexes stored as the null value -2147483647. Needs `quantize`. */
  nulls?: number[];
  /** Rows stored losslessly with GZIP_1 in GZIP_COMPRESSED_DATA. */
  fallbackRows?: number[];
  /** Write 1QB descriptors instead of 1PB. */
  useQDescriptors?: boolean;
  /** ZBLANK of an integer image: one keyword value, or one value per row in a 1J column. */
  integerBlank?: number | number[];
  /** Point all rows at the heap bytes of row 1. */
  shareFirstRow?: boolean;
};

const NULL_VALUE = -2147483647;

/** Compresses bytes with gzip. */
export async function gzipBytes(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Shuffles the bytes of values: all first bytes, then all second bytes, and so on. */
export function shuffleBytes(bytes: Uint8Array, size: number): Uint8Array {
  const count = bytes.length / size;
  const result = new Uint8Array(bytes.length);
  for (let index = 0; index < count; index++) {
    for (let byte = 0; byte < size; byte++) {
      result[byte * count + index] = bytes[index * size + byte];
    }
  }
  return result;
}

/**
 * Makes the 10000 values of the Park-Miller table of the tiled image compression convention.
 * Written separately from the loader so the tests check the loader.
 */
export function makeTestRandomValues(): Float64Array {
  const values = new Float64Array(10000);
  let seed = 1;
  for (let index = 0; index < 10000; index++) {
    const product = 16807 * seed;
    seed = product - 2147483647 * Math.floor(product / 2147483647);
    values[index] = seed / 2147483647;
  }
  return values;
}

/** Big-endian value types of the ZBITPIX values that the builder writes. */
const BITPIX_TYPES = {
  8: 'int8',
  16: 'int16',
  32: 'int32',
  64: 'int64',
  [-32]: 'float32',
  [-64]: 'float64'
} as const;

/**
 * Builds a tile compressed image HDU (a BINTABLE with ZIMAGE = T) with one tile per row.
 * @returns An HDU for `buildFITS`.
 */
export async function buildCompressedImageHDU(
  options: CompressedImageOptions
): Promise<{cards: string[]; data: Uint8Array}> {
  const {width, height, values, cmp, quantize, nulls = [], fallbackRows = []} = options;
  const bitpix = options.bitpix ?? -32;
  const rawType = BITPIX_TYPES[bitpix];
  const random = makeTestRandomValues();
  const hasFallback = fallbackRows.length > 0;
  const hasScaleColumns = Boolean(quantize && !quantize.asKeywords);
  const hasBlankColumn = Array.isArray(options.integerBlank);
  const descriptorSize = options.useQDescriptors ? 16 : 8;
  const descriptorCode = options.useQDescriptors ? 'Q' : 'P';
  const heapParts: Uint8Array[] = [];
  const rows: Array<{data: [number, number]; fallback: [number, number]}> = [];
  let heapLength = 0;
  const addToHeap = (bytes: Uint8Array): [number, number] => {
    const at = heapLength;
    heapParts.push(bytes);
    heapLength += bytes.length;
    return [bytes.length, at];
  };

  for (let row = 0; row < height; row++) {
    const rowValues = Array.from({length: width}, (_, column) => values[row * width + column]);
    if (fallbackRows.includes(row)) {
      const fallback = addToHeap(await gzipBytes(bigEndian(rawType, rowValues)));
      rows.push({data: [0, 0], fallback});
      continue;
    }
    if (options.shareFirstRow && row > 0) {
      rows.push({data: rows[0].data, fallback: [0, 0]});
      continue;
    }
    let tileBytes: Uint8Array;
    let size = Math.abs(bitpix) / 8;
    if (quantize) {
      size = 4;
      let seedIndex = (row + (quantize.dither0 ?? 1) - 1) % 10000;
      let randomIndex = Math.floor(random[seedIndex] * 500);
      const integers = rowValues.map((value, column) => {
        const offset = random[randomIndex];
        randomIndex++;
        if (randomIndex === 10000) {
          seedIndex = (seedIndex + 1) % 10000;
          randomIndex = Math.floor(random[seedIndex] * 500);
        }
        if (nulls.includes(row * width + column)) {
          return NULL_VALUE;
        }
        const scaled = (value - quantize.zero) / quantize.scale;
        return quantize.mode === 'NO_DITHER'
          ? Math.round(scaled)
          : Math.round(scaled + offset - 0.5);
      });
      tileBytes = bigEndian('int32', integers);
    } else {
      tileBytes = bigEndian(rawType, rowValues);
    }
    if (cmp === 'GZIP_2') {
      tileBytes = await gzipBytes(shuffleBytes(tileBytes, size));
    } else if (cmp !== 'NOCOMPRESS') {
      tileBytes = await gzipBytes(tileBytes);
    }
    rows.push({data: addToHeap(tileBytes), fallback: [0, 0]});
  }

  const rowLength =
    descriptorSize * (hasFallback ? 2 : 1) + (hasScaleColumns ? 16 : 0) + (hasBlankColumn ? 4 : 0);
  const table = new Uint8Array(rowLength * height);
  const view = new DataView(table.buffer);
  rows.forEach((row, index) => {
    let at = index * rowLength;
    const writeDescriptor = ([count, offset]: [number, number]) => {
      if (options.useQDescriptors) {
        view.setBigInt64(at, BigInt(count), false);
        view.setBigInt64(at + 8, BigInt(offset), false);
      } else {
        view.setInt32(at, count, false);
        view.setInt32(at + 4, offset, false);
      }
      at += descriptorSize;
    };
    writeDescriptor(row.data);
    if (hasFallback) {
      writeDescriptor(row.fallback);
    }
    if (quantize && hasScaleColumns) {
      view.setFloat64(at, quantize.scale, false);
      view.setFloat64(at + 8, quantize.zero, false);
      at += 16;
    }
    if (hasBlankColumn) {
      view.setInt32(at, (options.integerBlank as number[])[index], false);
    }
  });

  const columns: Array<[string, string]> = [[`COMPRESSED_DATA`, `1${descriptorCode}B`]];
  if (hasFallback) {
    columns.push(['GZIP_COMPRESSED_DATA', `1${descriptorCode}B`]);
  }
  if (hasScaleColumns) {
    columns.push(['ZSCALE', '1D'], ['ZZERO', '1D']);
  }
  if (hasBlankColumn) {
    columns.push(['ZBLANK', '1J']);
  }
  const cards = [
    card('XTENSION', 'BINTABLE'),
    card('BITPIX', 8),
    card('NAXIS', 2),
    card('NAXIS1', rowLength),
    card('NAXIS2', height),
    card('PCOUNT', heapLength),
    card('GCOUNT', 1),
    card('TFIELDS', columns.length),
    ...columns.flatMap(([name, format], index) => [
      card(`TTYPE${index + 1}`, name),
      card(`TFORM${index + 1}`, format)
    ]),
    card('ZIMAGE', true),
    card('ZCMPTYPE', cmp),
    card('ZBITPIX', bitpix),
    card('ZNAXIS', 2),
    card('ZNAXIS1', width),
    card('ZNAXIS2', height),
    card('ZTILE1', width),
    card('ZTILE2', 1),
    ...(quantize ? [card('ZQUANTIZ', quantize.mode)] : []),
    ...(quantize?.dither0 !== undefined ? [card('ZDITHER0', quantize.dither0)] : []),
    ...(quantize?.asKeywords ? [card('ZSCALE', quantize.scale), card('ZZERO', quantize.zero)] : []),
    ...(typeof options.integerBlank === 'number' ? [card('ZBLANK', options.integerBlank)] : []),
    card('EXTNAME', 'COMPRESSED_IMAGE'),
    card('CDELT1', 2.5)
  ];
  const data = new Uint8Array(table.length + heapLength);
  data.set(table);
  let offset = table.length;
  for (const part of heapParts) {
    data.set(part, offset);
    offset += part.length;
  }
  return {cards, data};
}

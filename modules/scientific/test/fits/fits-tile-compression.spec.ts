// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect} from 'vitest';
import {FITSLoaderWithParser} from '../../src/fits-loader';
import {getFITSRandomValues} from '../../src/fits/fits-tile-compression';
import {parseFITS} from '../../src/fits/parse-fits';
import {
  bigEndian,
  buildCompressedImageHDU,
  buildFITS,
  card,
  type CompressedImageOptions
} from './fits-builder';

const PRIMARY = {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]};
const VALUES = new Float32Array([
  1.234, 5.5, 7.01, -3.3, 0, 12.345, 9.99, 4.444, 100.1, 2.2, -8.75, 6.66
]);

/** Builds a FITS file with a primary HDU and one compressed image HDU. */
async function buildFile(
  options: Partial<CompressedImageOptions> = {},
  patch?: (cards: string[]) => string[]
) {
  const hdu = await buildCompressedImageHDU({
    width: 4,
    height: 3,
    values: VALUES,
    cmp: 'GZIP_1',
    ...options
  });
  return buildFITS([PRIMARY, {cards: patch ? patch(hdu.cards) : hdu.cards, data: hdu.data}]);
}

/** Replaces the card of one key. */
function replaceCard(key: string, value: string | number | boolean) {
  return (cards: string[]) =>
    cards.map(text => (text.startsWith(key.padEnd(8, ' ')) ? card(key, value) : text));
}

test('FITS decodes GZIP_2 NO_DITHER tile compressed images', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const result = await FITSLoaderWithParser.parse(await buildFile({cmp: 'GZIP_2', quantize}));
  const hdu = result.hdus[1];
  expect(hdu.type).toBe('image');
  const image = hdu.image!;
  expect(image.data).toBeInstanceOf(Float32Array);
  expect(image.shape).toEqual([3, 4]);
  expect(image.compressed).toBe(true);
  expect(image.bitpix).toBe(-32);
  VALUES.forEach((value, index) => {
    const expected = Math.round((value - 5) / 0.01) * 0.01 + 5;
    expect(image.data[index]).toBeCloseTo(expected, 4);
  });
  expect(hdu.header.get('XTENSION')).toBe('IMAGE');
  expect(hdu.header.get('BITPIX')).toBe(-32);
  expect(hdu.header.get('NAXIS')).toBe(2);
  expect(hdu.header.get('NAXIS1')).toBe(4);
  expect(hdu.header.get('NAXIS2')).toBe(3);
  expect(hdu.header.get('CDELT1')).toBe(2.5);
  expect(hdu.header.get('EXTNAME')).toBe('COMPRESSED_IMAGE');
  for (const key of [
    'TTYPE1',
    'TFORM1',
    'TFIELDS',
    'ZIMAGE',
    'ZBITPIX',
    'ZTILE1',
    'ZCMPTYPE',
    'ZQUANTIZ'
  ]) {
    expect(hdu.header.has(key)).toBe(false);
  }
});

test('FITS decodes GZIP_1 lossless float32 images exactly', async () => {
  const image = (await FITSLoaderWithParser.parse(await buildFile({cmp: 'GZIP_1'}))).hdus[1].image!;
  expect(Array.from(image.data as Float32Array)).toEqual(Array.from(VALUES));
});

test('FITS decodes GZIP_1 images with 1QB descriptors', async () => {
  const file = await buildFile({cmp: 'GZIP_1', useQDescriptors: true});
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(Array.from(image.data as Float32Array)).toEqual(Array.from(VALUES));
});

test('FITS decodes NOCOMPRESS images exactly', async () => {
  const image = (await FITSLoaderWithParser.parse(await buildFile({cmp: 'NOCOMPRESS'}))).hdus[1]
    .image!;
  expect(Array.from(image.data as Float32Array)).toEqual(Array.from(VALUES));
});

test('FITS decodes the quantized null value as NaN', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const file = await buildFile({cmp: 'GZIP_2', quantize, nulls: [6]});
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(Number.isNaN(image.data[6])).toBe(true);
  expect(Number.isNaN(image.data[5])).toBe(false);
});

test('FITS uses the ZBLANK keyword as the quantized null value', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const file = await buildFile({cmp: 'GZIP_1', quantize, nulls: [2]}, cards => [
    ...cards,
    card('ZBLANK', -2147483647)
  ]);
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(Number.isNaN(image.data[2])).toBe(true);
});

test('FITS removes SUBTRACTIVE_DITHER_1 dither', async () => {
  const quantize = {mode: 'SUBTRACTIVE_DITHER_1' as const, scale: 0.5, zero: 1, dither0: 1};
  const image = (await FITSLoaderWithParser.parse(await buildFile({cmp: 'GZIP_2', quantize})))
    .hdus[1].image!;
  VALUES.forEach((value, index) => {
    expect(Math.abs(Number(image.data[index]) - value)).toBeLessThanOrEqual(0.25 + 1e-5);
  });
});

test('FITS SUBTRACTIVE_DITHER_1 uses ZDITHER0 for the tile start', async () => {
  const quantize = {mode: 'SUBTRACTIVE_DITHER_1' as const, scale: 0.5, zero: 1, dither0: 9999};
  const image = (await FITSLoaderWithParser.parse(await buildFile({cmp: 'GZIP_1', quantize})))
    .hdus[1].image!;
  VALUES.forEach((value, index) => {
    expect(Math.abs(Number(image.data[index]) - value)).toBeLessThanOrEqual(0.25 + 1e-5);
  });
});

test('FITS random table matches the Park-Miller check value', () => {
  const values = getFITSRandomValues();
  expect(values.length).toBe(10000);
  expect(Math.round(values[9999] * 2147483647)).toBe(1043618065);
  expect(values[0]).toBeCloseTo(16807 / 2147483647, 15);
});

test('FITS reads GZIP_COMPRESSED_DATA when COMPRESSED_DATA is empty', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const file = await buildFile({cmp: 'GZIP_2', quantize, fallbackRows: [1]});
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(Array.from((image.data as Float32Array).subarray(4, 8))).toEqual(
    Array.from(VALUES.subarray(4, 8))
  );
  expect(image.data[0]).toBeCloseTo(Math.round((VALUES[0] - 5) / 0.01) * 0.01 + 5, 4);
});

test('FITS maps the header of a compressed HDU that is not selected', async () => {
  const result = await FITSLoaderWithParser.parse(await buildFile(), {fits: {hdus: [0]}});
  expect(result.hdus[1].type).toBe('image');
  expect(result.hdus[1].image).toBeNull();
  expect(result.hdus[1].header.get('NAXIS1')).toBe(4);
});

test('FITS rejects RICE_1', async () => {
  await expect(FITSLoaderWithParser.parse(await buildFile({cmp: 'RICE_1'}))).rejects.toThrow(
    /RICE_1 is not supported/
  );
});

test('FITS rejects SUBTRACTIVE_DITHER_2', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const file = await buildFile({quantize}, replaceCard('ZQUANTIZ', 'SUBTRACTIVE_DITHER_2'));
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    'FITS HDU 1: ZQUANTIZ SUBTRACTIVE_DITHER_2 is not supported'
  );
});

test.each([
  ['ZNAXIS', 0, /HDU 1: ZNAXIS 0 is not valid/],
  ['ZNAXIS', 1000, /HDU 1: ZNAXIS 1000 is not valid/],
  ['ZNAXIS1', -4, /HDU 1: ZNAXIS1 -4 is not valid/],
  ['ZNAXIS1', 1.5, /HDU 1: ZNAXIS1 1.5 is not valid/],
  ['ZTILE1', 0, /HDU 1: ZTILE1 0 is not valid/],
  ['ZTILE2', 2, /HDU 1: tile count 2 does not match 3 table rows/],
  ['ZBITPIX', 12, /HDU 1: ZBITPIX 12 is not valid/],
  ['TFORM1', '1PJ', /HDU 1: TFORM1 1PJ is not supported/],
  ['TFORM1', '2PB', /HDU 1: TFORM1 2PB is not supported/],
  ['TFORM1', '1Z', /HDU 1: TFORM1 1Z is not valid/],
  ['TFIELDS', 2, /HDU 1: TFIELDS 2 is not valid/],
  ['NAXIS1', 7, /HDU 1: NAXIS1 7 does not match/],
  ['ZDITHER0', 0, /HDU 1: ZDITHER0 0 is not valid/]
])('FITS rejects %s %s', async (key, value, error) => {
  const quantize = {mode: 'SUBTRACTIVE_DITHER_1' as const, scale: 0.5, zero: 1, dither0: 1};
  const file = await buildFile(key === 'ZDITHER0' ? {quantize} : {}, replaceCard(key, value));
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(error);
});

/** Builds a file and changes the bytes of its table. */
async function buildPatchedFile(patch: (view: DataView, tableOffset: number) => void) {
  const file = await buildFile({cmp: 'GZIP_1'});
  // Primary header: 1 block. Compressed header: 1 block. Table starts after 2 blocks.
  patch(new DataView(file), 2880 * 2);
  return file;
}

test('FITS rejects a descriptor outside the heap', async () => {
  const file = await buildPatchedFile((view, at) => view.setInt32(at + 4, 1_000_000, false));
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    /HDU 1: row 1 COMPRESSED_DATA descriptor .* is outside the heap/
  );
});

test('FITS rejects a negative descriptor count', async () => {
  const file = await buildPatchedFile((view, at) => view.setInt32(at, -1, false));
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(/HDU 1: row 1 COMPRESSED_DATA/);
});

test('FITS rejects a tile with the wrong length', async () => {
  const hdu = await buildCompressedImageHDU({width: 4, height: 3, values: VALUES, cmp: 'GZIP_1'});
  const file = buildFITS([
    PRIMARY,
    {cards: replaceCard('ZNAXIS1', 3)(replaceCard('ZTILE1', 3)(hdu.cards)), data: hdu.data}
  ]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    /HDU 1: row 1 decompresses to more than 12 bytes/
  );
});

test('FITS rejects a NOCOMPRESS tile with the wrong length', async () => {
  const hdu = await buildCompressedImageHDU({
    width: 4,
    height: 3,
    values: VALUES,
    cmp: 'NOCOMPRESS'
  });
  const file = buildFITS([
    PRIMARY,
    {cards: replaceCard('ZNAXIS1', 5)(replaceCard('ZTILE1', 5)(hdu.cards)), data: hdu.data}
  ]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    /HDU 1: row 1 has 16 bytes, expected 20/
  );
});

test('FITS rejects a tile that is not gzip data', async () => {
  const hdu = await buildCompressedImageHDU({
    width: 4,
    height: 3,
    values: VALUES,
    cmp: 'NOCOMPRESS'
  });
  const file = buildFITS([
    PRIMARY,
    {cards: replaceCard('ZCMPTYPE', 'GZIP_1')(hdu.cards), data: hdu.data}
  ]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(/HDU 1: row 1/);
});

test('FITS places 2 x 2 tiles with smaller edge tiles in an int16 image', async () => {
  // 3 x 3 image with 2 x 2 tiles: 4 tiles of 2x2, 1x2, 2x1 and 1x1 pixels.
  const image = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9]
  ];
  const tiles = [[1, 2, 4, 5], [3, 6], [7, 8], [9]];
  const heap = bigEndian('int16', tiles.flat());
  const table = new Uint8Array(8 * tiles.length);
  const view = new DataView(table.buffer);
  let heapOffset = 0;
  tiles.forEach((tile, row) => {
    view.setInt32(row * 8, tile.length * 2, false);
    view.setInt32(row * 8 + 4, heapOffset, false);
    heapOffset += tile.length * 2;
  });
  const data = new Uint8Array(table.length + heap.length);
  data.set(table);
  data.set(heap, table.length);
  const cards = [
    card('XTENSION', 'BINTABLE'),
    card('BITPIX', 8),
    card('NAXIS', 2),
    card('NAXIS1', 8),
    card('NAXIS2', 4),
    card('PCOUNT', heap.length),
    card('GCOUNT', 1),
    card('TFIELDS', 1),
    card('TTYPE1', 'COMPRESSED_DATA'),
    card('TFORM1', '1PB'),
    card('ZIMAGE', true),
    card('ZCMPTYPE', 'NOCOMPRESS'),
    card('ZBITPIX', 16),
    card('ZNAXIS', 2),
    card('ZNAXIS1', 3),
    card('ZNAXIS2', 3),
    card('ZTILE1', 2),
    card('ZTILE2', 2),
    card('BZERO', 10)
  ];
  const result = await FITSLoaderWithParser.parse(buildFITS([PRIMARY, {cards, data}]));
  const decoded = result.hdus[1].image!;
  expect(decoded.shape).toEqual([3, 3]);
  expect(decoded.bitpix).toBe(16);
  expect(decoded.compressed).toBe(true);
  expect(Array.from(decoded.data as Int16Array)).toEqual(image.flat().map(value => value + 10));
});

// Fix round 1

test('FITS rejects rows that share one small gzip range', async () => {
  const width = 1280;
  const height = 1000;
  const hdu = await buildCompressedImageHDU({
    width,
    height,
    values: new Float32Array(width * height),
    cmp: 'GZIP_1',
    shareFirstRow: true
  });
  const file = buildFITS([PRIMARY, hdu]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    /FITS HDU 1: image needs 5120000 bytes, compressed data allows at most \d+/
  );
});

test('FITS decodes a SUVI size image with the default maxPixels', async () => {
  const size = 1280;
  const values = new Float32Array(size * size).map((_, index) => Math.sin(index / 1000) * 100);
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 0};
  const hdu = await buildCompressedImageHDU({
    width: size,
    height: size,
    values,
    cmp: 'GZIP_2',
    quantize
  });
  const image = (await FITSLoaderWithParser.parse(buildFITS([PRIMARY, hdu]))).hdus[1].image!;
  expect(image.shape).toEqual([size, size]);
  expect(Number(image.data[size * size - 1])).toBeCloseTo(values[size * size - 1], 2);
});

test('FITS rejects a compressed image larger than fits.maxPixels', async () => {
  const file = await buildFile();
  await expect(FITSLoaderWithParser.parse(file, {fits: {maxPixels: 11}})).rejects.toThrow(
    'FITS HDU 1: image of 12 pixels is larger than fits.maxPixels 11'
  );
});

test('FITS rejects an uncompressed image larger than fits.maxPixels', async () => {
  const file = buildFITS([
    {
      cards: [
        card('SIMPLE', true),
        card('BITPIX', 8),
        card('NAXIS', 2),
        card('NAXIS1', 3),
        card('NAXIS2', 2)
      ],
      data: new Uint8Array(6)
    }
  ]);
  await expect(FITSLoaderWithParser.parse(file, {fits: {maxPixels: 5}})).rejects.toThrow(
    'FITS HDU 0: image of 6 pixels is larger than fits.maxPixels 5'
  );
  const result = await FITSLoaderWithParser.parse(file, {fits: {maxPixels: 6}});
  expect(result.hdus[0].image!.shape).toEqual([2, 3]);
});

test('FITS decodes GZIP_2 int16 images losslessly', async () => {
  const values = [1, -2, 300, -32768, 32767, 0, 7, 8, 9, 10, 11, -12];
  const file = await buildFile({cmp: 'GZIP_2', bitpix: 16, values});
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(image.data).toBeInstanceOf(Int16Array);
  expect(image.bitpix).toBe(16);
  expect(Array.from(image.data as Int16Array)).toEqual(values);
});

test('FITS decodes GZIP_2 float64 images losslessly', async () => {
  const values = Array.from({length: 12}, (_, index) => Math.PI * (index - 5) * 1e-7);
  const file = await buildFile({cmp: 'GZIP_2', bitpix: -64, values});
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(image.data).toBeInstanceOf(Float64Array);
  expect(Array.from(image.data as Float64Array)).toEqual(values);
});

test('FITS reads ZSCALE and ZZERO keywords', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5, asKeywords: true};
  const file = await buildFile({cmp: 'GZIP_2', quantize});
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  VALUES.forEach((value, index) => {
    expect(Number(image.data[index])).toBeCloseTo(Math.round((value - 5) / 0.01) * 0.01 + 5, 4);
  });
});

test('FITS removes dither from a tile with more than 10000 pixels', async () => {
  const width = 12000;
  const values = new Float32Array(width).map((_, index) => Math.cos(index / 7) * 50);
  const quantize = {mode: 'SUBTRACTIVE_DITHER_1' as const, scale: 0.5, zero: 1, dither0: 5};
  const hdu = await buildCompressedImageHDU({width, height: 1, values, cmp: 'GZIP_2', quantize});
  const image = (await FITSLoaderWithParser.parse(buildFITS([PRIMARY, hdu]))).hdus[1].image!;
  let largestError = 0;
  values.forEach((value, index) => {
    largestError = Math.max(largestError, Math.abs(Number(image.data[index]) - value));
  });
  expect(largestError).toBeLessThanOrEqual(0.25 + 1e-5);
});

test('FITS maps the ZBLANK keyword of an integer image to BLANK', async () => {
  const values = [1, -5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const file = await buildFile({cmp: 'GZIP_1', bitpix: 16, values, integerBlank: -5});
  const result = await FITSLoaderWithParser.parse(file, {fits: {hdus: [0]}});
  expect(result.hdus[1].header.get('BLANK')).toBe(-5);
  const decoded = (await FITSLoaderWithParser.parse(file)).hdus[1];
  expect(decoded.header.get('BLANK')).toBe(-5);
  expect(Array.from(decoded.image!.data as Int16Array)).toEqual(values);
});

test('FITS applies a ZBLANK column of an integer image per tile', async () => {
  const values = [1, -1, 3, 4, 5, -2, -1, 8, -3, 10, 11, 12];
  const file = await buildFile({cmp: 'GZIP_2', bitpix: 16, values, integerBlank: [-1, -2, -3]});
  const decoded = (await FITSLoaderWithParser.parse(file)).hdus[1];
  // Row 2 has a valid -1 (index 6), so -1 cannot be the image BLANK. Row 2's -2 is free.
  expect(decoded.header.get('BLANK')).toBe(-2);
  expect(Array.from(decoded.image!.data as Int16Array)).toEqual([
    1, -2, 3, 4, 5, -2, -1, 8, -2, 10, 11, 12
  ]);
});

test('FITS keeps a valid sample that equals the ZBLANK of another tile', async () => {
  // Row 1 has ZBLANK -1 and row 2 has ZBLANK -2. The -1 at index 6 is a valid sample of row 2.
  const values = [1, -1, 3, 4, 5, -2, -1, 8, 9, 10, 11, 12];
  const file = await buildFile({cmp: 'GZIP_2', bitpix: 16, values, integerBlank: [-1, -2, -2]});
  const decoded = (await parseFITS(file)).hdus[1];
  const blank = decoded.header.get('BLANK');
  const data = Array.from(decoded.image!.data as Int16Array);
  expect(data[6]).toBe(-1);
  expect(blank).not.toBe(-1);
  expect([1, 5].map(index => data[index])).toEqual([blank, blank]);
  expect(data.filter(value => value === blank)).toHaveLength(2);

  // With scaling, the nulls become NaN and the valid -1 stays a number.
  const scaled = await buildFile(
    {cmp: 'GZIP_2', bitpix: 16, values, integerBlank: [-1, -2, -2]},
    cards => [...cards, card('BSCALE', 2), card('BZERO', 0)]
  );
  const image = (await parseFITS(scaled)).hdus[1].image!;
  const scaledData = Array.from(image.data as ArrayLike<number>);
  expect(scaledData[6]).toBe(-2);
  expect(
    scaledData.map((value, index) => (Number.isNaN(value) ? index : -1)).filter(i => i >= 0)
  ).toEqual([1, 5]);
});

test.each([
  ['ZPCOUNT', -1],
  ['ZPCOUNT', 1.5],
  ['ZGCOUNT', 0]
])('FITS rejects %s %s', async (key, value) => {
  const file = await buildFile({}, cards => [...cards, card(key, value)]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    `FITS HDU 1: ${key} ${value} is not valid`
  );
});

test('FITS accepts a duplicate TTYPE in the last column', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const file = await buildFile({cmp: 'GZIP_1', quantize}, cards => [
    ...replaceCard('TTYPE3', 'ZSCALE')(cards),
    card('ZZERO', 5)
  ]);
  const image = (await FITSLoaderWithParser.parse(file)).hdus[1].image!;
  expect(Number(image.data[0])).toBeCloseTo(Math.round((VALUES[0] - 5) / 0.01) * 0.01 + 5, 4);
});

// Fix round 2

test('FITS does not change the input bytes when it maps a ZBLANK column', async () => {
  const values = [1, -1, 3, 4, 5, -2, -1, 8, -3, 10, 11, 12];
  const file = await buildFile({
    cmp: 'NOCOMPRESS',
    bitpix: 16,
    values,
    integerBlank: [-1, -2, -3]
  });
  const before = new Uint8Array(file).slice();
  const result = await parseFITS(file);
  expect(Array.from(result.hdus[1].image!.data as Int16Array)).toEqual([
    1, -2, 3, 4, 5, -2, -1, 8, -2, 10, 11, 12
  ]);
  expect(new Uint8Array(file)).toEqual(before);
});

test('FITS rejects a ZBLANK column value that is not an integer', async () => {
  const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const file = await buildFile(
    {cmp: 'GZIP_1', bitpix: 16, values, integerBlank: [-1, -2, -3]},
    replaceCard('TFORM2', '1E')
  );
  // Rows are 12 bytes: an 8 byte descriptor, then the 4 byte ZBLANK field.
  const view = new DataView(file);
  [-1, 1.5, -3].forEach((value, row) => view.setFloat32(2880 * 2 + row * 12 + 8, value, false));
  await expect(parseFITS(file)).rejects.toThrow('FITS HDU 1: row 2 ZBLANK 1.5 is not valid');
});

test('FITS rejects a ZBLANK keyword that is not an integer for an integer image', async () => {
  const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const file = await buildFile({cmp: 'GZIP_1', bitpix: 16, values}, cards => [
    ...cards,
    card('ZBLANK', 2.5)
  ]);
  await expect(parseFITS(file)).rejects.toThrow('FITS HDU 1: ZBLANK 2.5 is not valid');
});

test.each([
  [-1],
  [Number.NaN],
  [Number.POSITIVE_INFINITY],
  ['10' as unknown as number]
])('FITS rejects fits.maxPixels %s', async maxPixels => {
  const file = await buildFile();
  await expect(parseFITS(file, {fits: {maxPixels}})).rejects.toThrow(
    `fits.maxPixels ${maxPixels} is not valid`
  );
});

// Final review fixes

test('FITS rejects an UNCOMPRESSED_DATA column', async () => {
  const file = await buildFile(
    {cmp: 'GZIP_1', fallbackRows: [1]},
    replaceCard('TTYPE2', 'UNCOMPRESSED_DATA')
  );
  await expect(parseFITS(file)).rejects.toThrow(
    'FITS HDU 1: column UNCOMPRESSED_DATA is not supported'
  );
});

test('FITS finds a ZSCALE column with a padded TTYPE when ZQUANTIZ is absent', async () => {
  const quantize = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};
  const file = await buildFile({cmp: 'GZIP_1', quantize}, cards =>
    replaceCard('TTYPE2', "' ZSCALE'")(cards).filter(text => !text.startsWith('ZQUANTIZ'))
  );
  const image = (await parseFITS(file)).hdus[1].image!;
  for (let index = 0; index < VALUES.length; index++) {
    expect(image.data[index]).toBeCloseTo(Math.round((VALUES[index] - 5) / 0.01) * 0.01 + 5, 4);
  }
});

test.each([
  [8, Uint8Array, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 127]],
  [16, Int16Array, [1, -2, 3, -4, 5, -6, 7, -8, 9, -10, 11, -32768]],
  [32, Int32Array, [1, -2, 3, -4, 5, -6, 7, -8, 9, -10, 11, -2147483648]]
] as const)('FITS decodes a lossless BITPIX %s compressed image', async (bitpix, ArrayType, values) => {
  for (const cmp of ['GZIP_1', 'GZIP_2', 'NOCOMPRESS']) {
    const file = await buildFile({cmp, bitpix, values: values as unknown as number[]});
    const before = new Uint8Array(file).slice();
    const image = (await parseFITS(file)).hdus[1].image!;
    expect(image.data).toBeInstanceOf(ArrayType);
    expect(image.data.length).toBe(12);
    expect(Array.from(image.data as ArrayLike<number>)).toEqual(values);
    expect(image.compressed).toBe(true);
    expect(new Uint8Array(file)).toEqual(before);
  }
});

test('FITS applies BZERO 32768 and BSCALE to a compressed int16 image', async () => {
  const values = [-32768, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 32767];
  const unsigned = await buildFile({cmp: 'GZIP_2', bitpix: 16, values}, cards => [
    ...cards,
    card('BZERO', 32768)
  ]);
  const unsignedImage = (await parseFITS(unsigned)).hdus[1].image!;
  expect(unsignedImage.data).toBeInstanceOf(Uint16Array);
  expect(Array.from(unsignedImage.data as Uint16Array)).toEqual(values.map(value => value + 32768));

  const scaled = await buildFile({cmp: 'NOCOMPRESS', bitpix: 16, values}, cards => [
    ...cards,
    card('BSCALE', 2),
    card('BZERO', 1)
  ]);
  const scaledImage = (await parseFITS(scaled)).hdus[1].image!;
  expect(scaledImage.data).toBeInstanceOf(Float32Array);
  expect(Array.from(scaledImage.data as Float32Array)).toEqual(values.map(value => value * 2 + 1));
});

/** Returns the constructor name and the bytes of a typed array, to compare two outputs. */
function bytesOf(data: ArrayBufferView): [string, number[]] {
  return [
    data.constructor.name,
    Array.from(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
  ];
}

test('FITS fits.blankToNaN false keeps compressed integer output byte-equal', async () => {
  const values = [1, -1, 3, 4, 5, -2, -1, 8, -3, 10, 11, 12];
  for (const integerBlank of [-1, [-1, -2, -3]]) {
    const file = await buildFile({cmp: 'GZIP_2', bitpix: 16, values, integerBlank});
    const plain = (await parseFITS(file)).hdus[1].image!.data;
    const off = (await parseFITS(file, {fits: {blankToNaN: false}})).hdus[1].image!.data;
    expect(bytesOf(off)).toEqual(bytesOf(plain));
  }
});

test.each([
  [8, Float32Array, [1, 250, 3, 4, 5, 6, 7, 8, 250, 10, 11, 12], 250],
  [16, Float32Array, [1, -5, 3, 4, 5, 6, 7, 8, -5, 10, 11, -32768], -5],
  [32, Float64Array, [1, -5, 3, 4, 5, 6, 7, 8, -5, 10, 11, 2147483647], -5]
] as const)('FITS fits.blankToNaN maps a ZBLANK keyword to NaN for compressed BITPIX %s', async (bitpix, ArrayType, values, integerBlank) => {
  const file = await buildFile({cmp: 'GZIP_1', bitpix, values, integerBlank});
  const decoded = (await parseFITS(file, {fits: {blankToNaN: true}})).hdus[1];
  expect(decoded.image!.data).toBeInstanceOf(ArrayType);
  expect(decoded.image!.compressed).toBe(true);
  expect(decoded.header.get('BLANK')).toBe(integerBlank);
  expect(Array.from(decoded.image!.data as ArrayLike<number>)).toEqual(
    values.map(value => (value === integerBlank ? NaN : value))
  );
});

test('FITS fits.blankToNaN maps per-tile ZBLANK values to NaN', async () => {
  // Row 2 has a valid -1 (index 6) that equals the ZBLANK of row 1. It stays a number.
  const values = [1, -1, 3, 4, 5, -2, -1, 8, -3, 10, 11, 12];
  const file = await buildFile({cmp: 'GZIP_2', bitpix: 16, values, integerBlank: [-1, -2, -3]});
  const data = (await parseFITS(file, {fits: {blankToNaN: true}})).hdus[1].image!.data;
  expect(data).toBeInstanceOf(Float32Array);
  expect(Array.from(data as Float32Array)).toEqual([1, NaN, 3, 4, 5, NaN, -1, 8, NaN, 10, 11, 12]);
});

test('FITS fits.blankToNaN maps BLANK to NaN in a compressed image with BZERO 32768', async () => {
  const values = [-32768, 7, -32761, 32767, 0, 1, 2, 3, 4, 5, 6, 7];
  const file = await buildFile({cmp: 'GZIP_1', bitpix: 16, values, integerBlank: 7}, cards => [
    ...cards,
    card('BZERO', 32768)
  ]);
  const plain = (await parseFITS(file)).hdus[1].image!.data;
  expect(plain).toBeInstanceOf(Uint16Array);
  const data = (await parseFITS(file, {fits: {blankToNaN: true}})).hdus[1].image!.data;
  expect(data).toBeInstanceOf(Float32Array);
  expect(Array.from(data as Float32Array)).toEqual(
    values.map(value => (value === 7 ? NaN : value + 32768))
  );
});

test('FITS fits.blankToNaN does not change a compressed float image', async () => {
  const file = await buildFile({cmp: 'GZIP_1'}, cards => [...cards, card('BLANK', 0)]);
  const plain = (await parseFITS(file)).hdus[1].image!.data;
  const data = (await parseFITS(file, {fits: {blankToNaN: true}})).hdus[1].image!.data;
  expect(bytesOf(data)).toEqual(bytesOf(plain));
});

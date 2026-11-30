// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect} from 'vitest';
import {FITSHeader, type FITSCard} from '../../src/fits/fits-header';
import {
  decodeCompressedImage,
  mapFITSCompressedImageHeader,
  splitFITSBinaryTable
} from '../../src/fits/fits-tile-compression';
import {parseFITS} from '../../src/fits/parse-fits';
import {
  buildCompressedImageHDU,
  buildFITS,
  card,
  type CompressedImageOptions
} from './fits-builder';

const PRIMARY = {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]};
const VALUES = new Float32Array([
  1.234, 5.5, 7.01, -3.3, 0, 12.345, 9.99, 4.444, 100.1, 2.2, -8.75, 6.66
]);
const INTEGERS = [1, -1, 3, 4, 5, -2, -1, 8, -3, 10, 11, 12];
/** Byte offset of the table in a file with one primary block and one compressed header block. */
const TABLE_OFFSET = 2880 * 2;

/** Builds a FITS file with a primary HDU and one 4 x 3 compressed image HDU. */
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

/** Removes the cards of the keys. */
function removeCards(...keys: string[]) {
  return (cards: string[]) =>
    cards.filter(text => !keys.some(key => text.startsWith(key.padEnd(8))));
}

/** Builds a header from key and value pairs. */
function headerOf(values: Record<string, FITSCard['value']>): FITSHeader {
  return new FITSHeader(Object.entries(values).map(([key, value]) => ({key, value})));
}

/** Expected value of a NO_DITHER pixel. */
function quantized(value: number, scale = 0.01, zero = 5): number {
  return Math.round((value - zero) / scale) * scale + zero;
}

const NO_DITHER = {mode: 'NO_DITHER' as const, scale: 0.01, zero: 5};

test('splitFITSBinaryTable checks NAXIS1, NAXIS2, the length and THEAP', () => {
  const data = new Uint8Array(20);
  const table = {XTENSION: 'BINTABLE', NAXIS1: 4, NAXIS2: 2};
  expect(() => splitFITSBinaryTable(data, headerOf({...table, NAXIS1: -1}), 3)).toThrow(
    'FITS HDU 3: NAXIS1 -1 is not valid'
  );
  expect(() => splitFITSBinaryTable(data, headerOf({...table, NAXIS2: 1.5}), 3)).toThrow(
    'FITS HDU 3: NAXIS2 1.5 is not valid'
  );
  expect(() => splitFITSBinaryTable(data, headerOf({...table, PCOUNT: 20}), 3)).toThrow(
    'FITS HDU 3: table needs 28 bytes, has 20'
  );
  expect(() => splitFITSBinaryTable(data, headerOf({...table, PCOUNT: 8, THEAP: 4}), 3)).toThrow(
    'FITS HDU 3: THEAP 4 is not valid'
  );
  expect(() => splitFITSBinaryTable(data, headerOf({...table, PCOUNT: 8, THEAP: 17}), 3)).toThrow(
    'FITS HDU 3: THEAP 17 is not valid'
  );
  const {tableBytes, heapBytes} = splitFITSBinaryTable(
    data,
    headerOf({...table, PCOUNT: 8, THEAP: 10}),
    3
  );
  expect(tableBytes.length).toBe(8);
  expect(heapBytes.length).toBe(6);
  expect(splitFITSBinaryTable(data, headerOf(table), 3).heapBytes.length).toBe(0);
});

test('mapFITSCompressedImageHeader keeps ZHECKSUM and ZDATASUM as CHECKSUM and DATASUM', () => {
  const header = headerOf({
    XTENSION: 'BINTABLE',
    ZBITPIX: -32,
    ZNAXIS: 1,
    ZNAXIS1: 3,
    ZHECKSUM: 'abc',
    ZDATASUM: '123',
    CHECKSUM: 'table',
    TTYPE1: 'COMPRESSED_DATA'
  });
  const imageHeader = mapFITSCompressedImageHeader(header, 0);
  expect(imageHeader.get('CHECKSUM')).toBe('abc');
  expect(imageHeader.get('DATASUM')).toBe('123');
  expect(imageHeader.has('TTYPE1')).toBe(false);
  expect(imageHeader.get('XTENSION')).toBe('IMAGE');
});

test('decodeCompressedImage checks the table BITPIX and the table length', async () => {
  const table = {
    XTENSION: 'BINTABLE',
    NAXIS: 2,
    NAXIS1: 8,
    NAXIS2: 1,
    TFIELDS: 1,
    TTYPE1: 'COMPRESSED_DATA',
    TFORM1: '1PB',
    ZIMAGE: true,
    ZCMPTYPE: 'GZIP_1',
    ZBITPIX: 16,
    ZNAXIS: 1,
    ZNAXIS1: 4
  };
  await expect(
    decodeCompressedImage(new Uint8Array(8), new Uint8Array(0), headerOf({...table, BITPIX: 16}))
  ).rejects.toThrow('FITS HDU 0: a compressed image table needs BITPIX 8 and NAXIS 2');
  await expect(
    decodeCompressedImage(new Uint8Array(4), new Uint8Array(0), headerOf({...table, BITPIX: 8}))
  ).rejects.toThrow('FITS HDU 0: table needs 8 bytes, has 4');
});

test('decodeCompressedImage rejects an image size that is not a safe integer', async () => {
  const header = headerOf({
    XTENSION: 'BINTABLE',
    BITPIX: 8,
    NAXIS: 2,
    NAXIS1: 8,
    NAXIS2: 1,
    TFIELDS: 1,
    TTYPE1: 'COMPRESSED_DATA',
    TFORM1: '1PB',
    ZIMAGE: true,
    ZCMPTYPE: 'GZIP_1',
    ZBITPIX: -64,
    ZNAXIS: 1,
    ZNAXIS1: 2 ** 52
  });
  await expect(decodeCompressedImage(new Uint8Array(8), new Uint8Array(0), header)).rejects.toThrow(
    'FITS HDU 0: image size 4503599627370496 pixels is not valid'
  );
});

test('decodeCompressedImage rejects a tile that cannot decompress to its size', async () => {
  const table = new Uint8Array(8);
  new DataView(table.buffer).setInt32(0, 10, false);
  const header = headerOf({
    XTENSION: 'BINTABLE',
    BITPIX: 8,
    NAXIS: 2,
    NAXIS1: 8,
    NAXIS2: 1,
    TFIELDS: 1,
    TTYPE1: 'COMPRESSED_DATA',
    TFORM1: '1PB',
    ZIMAGE: true,
    ZCMPTYPE: 'GZIP_1',
    ZBITPIX: -32,
    ZNAXIS: 1,
    ZNAXIS1: 1_000_000
  });
  await expect(decodeCompressedImage(table, new Uint8Array(10), header)).rejects.toThrow(
    'FITS HDU 0: row 1 cannot decompress 10 bytes to 4000000 bytes'
  );
});

test('FITS rejects a table without a COMPRESSED_DATA column', async () => {
  await expect(parseFITS(await buildFile({}, replaceCard('TTYPE1', 'OTHER')))).rejects.toThrow(
    'FITS HDU 1: compressed image table has no COMPRESSED_DATA column'
  );
  // A column without TTYPE gets the name `column n`.
  await expect(parseFITS(await buildFile({}, removeCards('TTYPE1')))).rejects.toThrow(
    'FITS HDU 1: compressed image table has no COMPRESSED_DATA column'
  );
});

test.each([
  ['TTYPE2', 'ZSCALE'],
  ['TTYPE3', 'ZZERO']
])('FITS rejects a quantized image without %s %s', async (key, name) => {
  const file = await buildFile({quantize: NO_DITHER}, replaceCard(key, 'OTHER'));
  await expect(parseFITS(file)).rejects.toThrow(`FITS HDU 1: quantized image has no ${name}`);
});

test('FITS rejects an empty COMPRESSED_DATA row without a fallback column', async () => {
  const file = await buildFile();
  new DataView(file).setInt32(TABLE_OFFSET, 0, false);
  await expect(parseFITS(file)).rejects.toThrow(
    'FITS HDU 1: row 1 has no COMPRESSED_DATA or GZIP_COMPRESSED_DATA'
  );
});

test('FITS rejects a tile that decompresses to fewer bytes than the tile needs', async () => {
  const hdu = await buildCompressedImageHDU({width: 4, height: 3, values: VALUES, cmp: 'GZIP_1'});
  const file = buildFITS([
    PRIMARY,
    {cards: replaceCard('ZNAXIS1', 5)(replaceCard('ZTILE1', 5)(hdu.cards)), data: hdu.data}
  ]);
  await expect(parseFITS(file)).rejects.toThrow(
    'FITS HDU 1: row 1 decompresses to 16 bytes, expected 20'
  );
});

test('FITS rejects rows whose gzip ranges overlap in part', async () => {
  const file = await buildFile();
  const view = new DataView(file);
  // Row 2 has the length of row 1 and starts one byte after row 1 starts.
  view.setInt32(TABLE_OFFSET + 8, view.getInt32(TABLE_OFFSET, false), false);
  view.setInt32(TABLE_OFFSET + 8 + 4, view.getInt32(TABLE_OFFSET + 4, false) + 1, false);
  await expect(parseFITS(file)).rejects.toThrow(/FITS HDU 1: row 2/);
});

test('FITS rejects a BLANK that is not an integer with a ZBLANK column', async () => {
  const file = await buildFile(
    {cmp: 'GZIP_1', bitpix: 16, values: INTEGERS, integerBlank: [-1, -2, -3]},
    cards => [...cards, card('BLANK', 2.5)]
  );
  await expect(parseFITS(file)).rejects.toThrow('FITS HDU 1: BLANK 2.5 is not valid');
});

test('FITS decodes quantized float64 images, with a float64 fallback row', async () => {
  const file = await buildFile({
    cmp: 'GZIP_2',
    bitpix: -64,
    quantize: NO_DITHER,
    fallbackRows: [2]
  });
  const image = (await parseFITS(file)).hdus[1].image!;
  expect(image.data).toBeInstanceOf(Float64Array);
  expect(image.data[0]).toBeCloseTo(quantized(VALUES[0]), 10);
  expect(Array.from((image.data as Float64Array).subarray(8, 12))).toEqual(
    Array.from(VALUES.subarray(8, 12))
  );
});

test('FITS reads the quantized null value from a ZBLANK column', async () => {
  const nullValue = -2147483647;
  const file = await buildFile({
    quantize: NO_DITHER,
    nulls: [1, 6],
    integerBlank: [nullValue, nullValue, nullValue]
  });
  const data = (await parseFITS(file)).hdus[1].image!.data as Float32Array;
  expect(data[1]).toBeNaN();
  expect(data[6]).toBeNaN();
  expect(data[0]).toBeCloseTo(quantized(VALUES[0]), 4);
});

test('FITS maps the null value of a dithered tile to NaN', async () => {
  const quantize = {mode: 'SUBTRACTIVE_DITHER_1' as const, scale: 0.01, zero: 5, dither0: 3};
  const data = (await parseFITS(await buildFile({quantize, nulls: [0, 11]}))).hdus[1].image!
    .data as Float32Array;
  expect(data[0]).toBeNaN();
  expect(data[11]).toBeNaN();
  expect(data[1]).toBeCloseTo(VALUES[1], 1);
});

test('FITS rejects a ZSCALE column value that is not finite', async () => {
  const file = await buildFile({quantize: NO_DITHER});
  // Rows are 24 bytes: an 8 byte descriptor, then ZSCALE and ZZERO as 1D.
  new DataView(file).setFloat64(TABLE_OFFSET + 24 + 8, Number.NaN, false);
  await expect(parseFITS(file)).rejects.toThrow('FITS HDU 1: row 2 ZSCALE or ZZERO is not valid');
});

test('FITS reads a ZZERO column of type 1K', async () => {
  const file = await buildFile({quantize: NO_DITHER}, replaceCard('TFORM3', '1K'));
  const view = new DataView(file);
  for (let row = 0; row < 3; row++) {
    view.setBigInt64(TABLE_OFFSET + row * 24 + 16, 5n, false);
  }
  const data = (await parseFITS(file)).hdus[1].image!.data as Float32Array;
  expect(data[0]).toBeCloseTo(quantized(VALUES[0]), 4);
});

test('FITS reads a ZBLANK column of type 1I', async () => {
  const file = await buildFile(
    {cmp: 'GZIP_1', bitpix: 16, values: INTEGERS, integerBlank: [-1, -2, -3]},
    cards => [
      ...replaceCard('TFIELDS', 3)(replaceCard('TFORM2', '1I')(cards)),
      card('TTYPE3', 'PAD'),
      card('TFORM3', '2A')
    ]
  );
  // 1I reads the first 2 bytes of each big-endian 1J value: -1 for -1, -2 and -3.
  const decoded = (await parseFITS(file)).hdus[1];
  expect(decoded.header.get('BLANK')).toBe(-1);
  expect(Array.from(decoded.image!.data as Int16Array)).toEqual(INTEGERS);
});

test.each([
  [
    8,
    Uint8Array,
    [1, 9, 3, 4, 5, 8, 9, 8, 7, 10, 11, 12],
    [9, 8, 7],
    [1, 8, 3, 4, 5, 8, 9, 8, 8, 10, 11, 12]
  ],
  [32, Int32Array, INTEGERS, [-1, -2, -3], [1, -2, 3, 4, 5, -2, -1, 8, -2, 10, 11, 12]],
  [64, BigInt64Array, INTEGERS, [-1, -2, -3], [1, -2, 3, 4, 5, -2, -1, 8, -2, 10, 11, 12]]
] as const)('FITS applies a ZBLANK column to a BITPIX %s image', async (bitpix, ArrayType, values, integerBlank, expected) => {
  const file = await buildFile({
    cmp: 'GZIP_2',
    bitpix,
    values: values as unknown as number[],
    integerBlank: integerBlank as unknown as number[]
  });
  const image = (await parseFITS(file)).hdus[1].image!;
  expect(image.data).toBeInstanceOf(ArrayType);
  expect(Array.from(image.data as ArrayLike<number | bigint>, Number)).toEqual(expected);
});

test('FITS uses the default tile size when ZTILEn is absent', async () => {
  const file = await buildFile({cmp: 'GZIP_1'}, removeCards('ZTILE1', 'ZTILE2'));
  const image = (await parseFITS(file)).hdus[1].image!;
  expect(Array.from(image.data as Float32Array)).toEqual(Array.from(VALUES));
});

test.each([
  ['TFIELDS absent', removeCards('TFIELDS'), 'FITS HDU 1: TFIELDS undefined is not valid'],
  ['TFORM PB', replaceCard('TFORM1', 'PB'), null],
  ['TFORM 1PZ', replaceCard('TFORM1', '1PZ'), 'FITS HDU 1: TFORM1 1PZ is not valid'],
  [
    'TFORM repeat not safe',
    replaceCard('TFORM1', '99999999999999999999B'),
    'FITS HDU 1: TFORM1 99999999999999999999B is not valid'
  ],
  [
    'TFORM width sum not safe',
    replaceCard('TFORM2', '9007199254740991B'),
    'FITS HDU 1: TFORM2 9007199254740991B is not valid'
  ],
  ['ZSCALE as bits', replaceCard('TFORM2', '64X'), 'FITS HDU 1: TFORM2 64X is not supported']
] as const)('FITS checks %s', async (_name, patch, error) => {
  const file = await buildFile({quantize: NO_DITHER}, patch);
  if (error) {
    await expect(parseFITS(file)).rejects.toThrow(error);
  } else {
    const data = (await parseFITS(file)).hdus[1].image!.data as Float32Array;
    expect(data[0]).toBeCloseTo(quantized(VALUES[0]), 4);
  }
});

test('FITS rejects a 1QB descriptor with a negative count', async () => {
  const file = await buildFile({useQDescriptors: true});
  new DataView(file).setBigInt64(TABLE_OFFSET, -1n, false);
  await expect(parseFITS(file)).rejects.toThrow(
    'FITS HDU 1: row 1 COMPRESSED_DATA descriptor (count NaN, offset 0) is not valid'
  );
});

test('FITS reads a GZIP_1 tile larger than one gunzip slice', async () => {
  const width = 20000;
  const values = Array.from({length: width}, (_, index) => Math.sin(index) * 1000);
  const file = await buildFile({width, height: 1, values, bitpix: -64});
  const data = (await parseFITS(file)).hdus[1].image!.data as Float64Array;
  expect(data[12345]).toBe(values[12345]);
});

test('parseFITS rejects bytes after the last HDU that are not padding', async () => {
  const base = new Uint8Array(buildFITS([PRIMARY]));
  const file = new Uint8Array(base.length + 2880);
  file.set(base);
  file[file.length - 1] = 1;
  await expect(parseFITS(file.buffer)).rejects.toThrow('has no END card');
});

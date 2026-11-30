// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect} from 'vitest';
import {FITSHeader} from '../../src/fits/fits-header';
import {
  checkFITSPixelCount,
  decodeFITSImage,
  getFITSDataSize,
  getFITSShape
} from '../../src/fits/fits-image';
import {parseFITS} from '../../src/fits/parse-fits';
import {bigEndian, buildFITS, card} from './fits-builder';

/** Builds a header from key and value pairs. */
function headerOf(values: Record<string, number>): FITSHeader {
  return new FITSHeader(Object.entries(values).map(([key, value]) => ({key, value})));
}

/** Builds a one-HDU file with a 1D image of the given values. */
function imageFile(bitpix: number, data: Uint8Array, length: number, extra: string[] = []) {
  return buildFITS([
    {
      cards: [
        card('SIMPLE', true),
        card('BITPIX', bitpix),
        card('NAXIS', 1),
        card('NAXIS1', length),
        ...extra
      ],
      data
    }
  ]);
}

const SCALED_CASES: Array<
  [number, 'int32' | 'int64' | 'float32' | 'float64', unknown, number[] | bigint[]]
> = [
  [32, 'int32', Float64Array, [2, -4, 6]],
  [64, 'int64', Float64Array, [2n, -4n, 6n]],
  [-32, 'float32', Float32Array, [2, -4, 6]],
  [-64, 'float64', Float64Array, [2, -4, 6]]
];

test.each(
  SCALED_CASES
)('applies BSCALE and BZERO to BITPIX %s', async (bitpix, type, ArrayType, values) => {
  const file = imageFile(bitpix, bigEndian(type, values), 3, [
    card('BSCALE', 0.5),
    card('BZERO', 10)
  ]);
  const image = (await parseFITS(file)).hdus[0].image!;
  expect(image.data).toBeInstanceOf(ArrayType as any);
  expect(Array.from(image.data as ArrayLike<number>)).toEqual([11, 8, 13]);
});

test('scaled BITPIX 8 gives Float32Array', async () => {
  const file = imageFile(8, new Uint8Array([0, 10, 255]), 3, [card('BZERO', -128)]);
  const image = (await parseFITS(file)).hdus[0].image!;
  expect(image.data).toBeInstanceOf(Float32Array);
  expect(Array.from(image.data as Float32Array)).toEqual([-128, -118, 127]);
});

test('scaled BITPIX 32 and 64 map BLANK to NaN', async () => {
  for (const [bitpix, type] of [
    [32, 'int32'],
    [64, 'int64']
  ] as const) {
    const values = type === 'int64' ? [1n, -99n, 3n] : [1, -99, 3];
    const file = imageFile(bitpix, bigEndian(type, values), 3, [
      card('BZERO', 1),
      card('BLANK', -99)
    ]);
    const data = (await parseFITS(file)).hdus[0].image!.data as Float64Array;
    expect(data[0]).toBe(2);
    expect(data[1]).toBeNaN();
    expect(data[2]).toBe(4);
  }
});

test('a float image ignores BLANK', async () => {
  const file = imageFile(-32, bigEndian('float32', [1, -99, 3]), 3, [
    card('BSCALE', 2),
    card('BLANK', -99)
  ]);
  const data = (await parseFITS(file)).hdus[0].image!.data as Float32Array;
  expect(Array.from(data)).toEqual([2, -198, 6]);
});

test('unscaled integer output keeps the BLANK value', async () => {
  const int16 = imageFile(16, bigEndian('int16', [1, -1, 3]), 3, [card('BLANK', -1)]);
  expect(Array.from((await parseFITS(int16)).hdus[0].image!.data as Int16Array)).toEqual([
    1, -1, 3
  ]);
  // BZERO 32768 and BSCALE 1 give Uint16Array. BLANK keeps its offset value.
  const uint16 = imageFile(16, bigEndian('int16', [-32768, 7, 0]), 3, [
    card('BZERO', 32768),
    card('BLANK', 7)
  ]);
  const data = (await parseFITS(uint16)).hdus[0].image!.data;
  expect(data).toBeInstanceOf(Uint16Array);
  expect(Array.from(data as Uint16Array)).toEqual([0, 32775, 32768]);
});

test('accepts a last HDU without the trailing padding', async () => {
  const file = new Uint8Array(imageFile(8, new Uint8Array([4, 5, 6]), 3));
  const unpadded = file.slice(0, 2880 + 3);
  const image = (await parseFITS(unpadded.buffer)).hdus[0].image!;
  expect(Array.from(image.data as Uint8Array)).toEqual([4, 5, 6]);
});

test('decodeFITSImage checks BITPIX and the byte count', () => {
  expect(() => decodeFITSImage(new Uint8Array(4), headerOf({BITPIX: 12, NAXIS: 0}))).toThrow(
    'FITS BITPIX 12 is not valid'
  );
  expect(() => decodeFITSImage(new Uint8Array(4), new FITSHeader([]))).toThrow(
    'FITS BITPIX undefined is not valid'
  );
  expect(() =>
    decodeFITSImage(new Uint8Array(4), headerOf({BITPIX: 16, NAXIS: 1, NAXIS1: 3}))
  ).toThrow('FITS image needs 6 bytes, has 4');
});

test('checkFITSPixelCount checks maxPixels', () => {
  expect(() => checkFITSPixelCount(10, 2, -1)).toThrow(
    'FITS HDU 2: fits.maxPixels -1 is not valid'
  );
  expect(() => checkFITSPixelCount(10, 2, 9)).toThrow(
    'FITS HDU 2: image of 10 pixels is larger than fits.maxPixels 9'
  );
  expect(() => checkFITSPixelCount(10, 2)).not.toThrow();
});

test('getFITSDataSize and getFITSShape use the defaults of absent keywords', () => {
  expect(getFITSDataSize(headerOf({BITPIX: 16, NAXIS: 0}))).toBe(0);
  expect(getFITSDataSize(new FITSHeader([]))).toBe(0);
  expect(getFITSDataSize(headerOf({NAXIS: 1, NAXIS1: 3}))).toBe(0);
  expect(getFITSDataSize(headerOf({BITPIX: -64, NAXIS: 2, NAXIS1: 3, NAXIS2: 2}))).toBe(48);
  expect(
    getFITSDataSize(headerOf({BITPIX: 8, NAXIS: 2, NAXIS1: 3, NAXIS2: 2, PCOUNT: 4, GCOUNT: 2}))
  ).toBe(20);
  expect(getFITSShape(headerOf({NAXIS: 2, NAXIS1: 3}))).toEqual([0, 3]);
  expect(getFITSShape(new FITSHeader([]))).toEqual([]);
});

test('parseFITS rejects a file that does not start with SIMPLE = T', async () => {
  const file = buildFITS([{cards: [card('SIMPLE', false), card('BITPIX', 8), card('NAXIS', 0)]}]);
  await expect(parseFITS(file)).rejects.toThrow('FITS file does not start with SIMPLE = T');
});

test('parseFITS marks an ASCII TABLE HDU', async () => {
  const file = buildFITS([
    {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]},
    {
      cards: [
        card('XTENSION', 'TABLE'),
        card('BITPIX', 8),
        card('NAXIS', 2),
        card('NAXIS1', 4),
        card('NAXIS2', 1),
        card('PCOUNT', 0),
        card('GCOUNT', 1),
        card('TFIELDS', 0)
      ],
      data: new TextEncoder().encode('1234')
    }
  ]);
  const result = await parseFITS(file);
  expect(result.hdus[1].type).toBe('table');
  expect(result.hdus[1].image).toBeNull();
});

test('parseFITS rejects an empty buffer', async () => {
  await expect(parseFITS(new ArrayBuffer(0))).rejects.toThrow(
    'FITS file does not start with SIMPLE = T'
  );
});

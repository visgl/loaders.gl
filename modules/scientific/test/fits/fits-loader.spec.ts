// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect, vi} from 'vitest';
import {parse} from '@loaders.gl/core';
import {log} from '@loaders.gl/core/loader-utils';
import {FITSLoader} from '../../src/fits-loader-types';
import {FITSLoaderWithParser} from '../../src/fits-loader';
import {bigEndian, buildFITS, card} from './fits-builder';

type IntType = 'int8' | 'int16' | 'int32' | 'float32' | 'float64';

/** Builds a primary HDU with a 3 x 2 image. */
function image3x2(bitpix: number, data: Uint8Array, extra: string[] = []) {
  return {
    cards: [
      card('SIMPLE', true),
      card('BITPIX', bitpix),
      card('NAXIS', 2),
      card('NAXIS1', 3),
      card('NAXIS2', 2),
      ...extra
    ],
    data
  };
}

const CASES: Array<[number, IntType, unknown]> = [
  [8, 'int8', Uint8Array],
  [16, 'int16', Int16Array],
  [32, 'int32', Int32Array],
  [-32, 'float32', Float32Array],
  [-64, 'float64', Float64Array]
];

for (const [bitpix, type, ArrayType] of CASES) {
  test(`FITS reads BITPIX ${bitpix} images`, async () => {
    const values = [1, 2, 3, 4, 5, 6];
    const result = await FITSLoaderWithParser.parse(
      buildFITS([image3x2(bitpix, bigEndian(type, values))])
    );
    const image = result.hdus[0].image!;
    expect(image.data).toBeInstanceOf(ArrayType as any);
    expect(Array.from(image.data as ArrayLike<number>)).toEqual(values);
    expect(image.shape).toEqual([2, 3]);
    expect(image.bitpix).toBe(bitpix);
    expect(image.compressed).toBe(false);
    expect(result.hdus[0].type).toBe('primary');
  });
}

test('FITS reads BITPIX 64 as BigInt64Array', async () => {
  const result = await FITSLoaderWithParser.parse(
    buildFITS([image3x2(64, bigEndian('int64', [1n, -2n, 3n, 4n, 5n, 6n]))])
  );
  expect(result.hdus[0].image!.data).toBeInstanceOf(BigInt64Array);
});

test('FITS BZERO 32768 gives Uint16Array', async () => {
  const stored = [-32768, 32767, 0, 1, 2, 3];
  const result = await FITSLoaderWithParser.parse(
    buildFITS([image3x2(16, bigEndian('int16', stored), [card('BZERO', 32768), card('BSCALE', 1)])])
  );
  const data = result.hdus[0].image!.data;
  expect(data).toBeInstanceOf(Uint16Array);
  expect(Array.from(data as Uint16Array)).toEqual([0, 65535, 32768, 32769, 32770, 32771]);
});

test('FITS applies BSCALE and BZERO and maps BLANK to NaN', async () => {
  const result = await FITSLoaderWithParser.parse(
    buildFITS([
      image3x2(16, bigEndian('int16', [2, -1, 4, 6, 8, 10]), [
        card('BSCALE', 0.5),
        card('BZERO', 10),
        card('BLANK', -1)
      ])
    ])
  );
  const data = result.hdus[0].image!.data as Float32Array;
  expect(data).toBeInstanceOf(Float32Array);
  expect(data[0]).toBe(11);
  expect(data[1]).toBeNaN();
  expect(data[5]).toBe(15);
});

test('FITS finds image extensions after an empty primary HDU', async () => {
  const extension = (value: number) => ({
    cards: [
      card('XTENSION', 'IMAGE'),
      card('BITPIX', 16),
      card('NAXIS', 2),
      card('NAXIS1', 3),
      card('NAXIS2', 2),
      card('PCOUNT', 0),
      card('GCOUNT', 1)
    ],
    data: bigEndian('int16', [value, value, value, value, value, value])
  });
  const file = buildFITS([
    {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]},
    extension(7),
    extension(9)
  ]);
  const result = await FITSLoaderWithParser.parse(file);
  expect(result.hdus.length).toBe(3);
  expect(result.hdus[0].image).toBeNull();
  expect(result.hdus[1].type).toBe('image');
  expect(Array.from(result.hdus[2].image!.data as Int16Array)[0]).toBe(9);

  const only = await FITSLoaderWithParser.parse(file, {fits: {hdus: [2]}});
  expect(only.hdus.length).toBe(3);
  expect(only.hdus[1].image).toBeNull();
  expect(only.hdus[2].image).not.toBeNull();
});

test('FITS skips a BINTABLE HDU and finds the next HDU', async () => {
  const file = buildFITS([
    {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]},
    {
      cards: [
        card('XTENSION', 'BINTABLE'),
        card('BITPIX', 8),
        card('NAXIS', 2),
        card('NAXIS1', 4),
        card('NAXIS2', 3),
        card('PCOUNT', 0),
        card('GCOUNT', 1),
        card('TFIELDS', 1)
      ],
      data: new Uint8Array(12)
    },
    {
      cards: [
        card('XTENSION', 'IMAGE'),
        card('BITPIX', 8),
        card('NAXIS', 1),
        card('NAXIS1', 2),
        card('PCOUNT', 0),
        card('GCOUNT', 1)
      ],
      data: new Uint8Array([5, 6])
    }
  ]);
  const result = await FITSLoaderWithParser.parse(file);
  expect(result.hdus.map(hdu => hdu.type)).toEqual(['primary', 'bintable', 'image']);
  expect(result.hdus[1].image).toBeNull();
  expect(Array.from(result.hdus[2].image!.data as Uint8Array)).toEqual([5, 6]);
});

test('FITS throws when the data is truncated', async () => {
  // 36 x 20 float32 pixels fill exactly one 2880 byte block.
  const file = buildFITS([
    {
      cards: [
        card('SIMPLE', true),
        card('BITPIX', -32),
        card('NAXIS', 2),
        card('NAXIS1', 36),
        card('NAXIS2', 20)
      ],
      data: new Uint8Array(2880)
    }
  ]);
  await expect(FITSLoaderWithParser.parse(file.slice(0, file.byteLength - 100))).rejects.toThrow(
    /HDU 0 is truncated: needs 2880 bytes, file has 2780/
  );
});

test('FITS loader metadata and preload', async () => {
  expect(FITSLoader.id).toBe('fits');
  expect(FITSLoader.extensions).toEqual(['fits', 'fit', 'fts']);
  const loader = await FITSLoader.preload();
  expect(typeof loader.parse).toBe('function');
});

/** Builds a one-HDU file whose primary header has the given overrides. */
function badHeaderFile(cards: string[]) {
  return buildFITS([{cards: [card('SIMPLE', true), ...cards]}]);
}

const BAD_HEADERS: Array<[string, string[]]> = [
  ['NAXIS1 -5', [card('BITPIX', 8), card('NAXIS', 1), card('NAXIS1', -5)]],
  ['NAXIS 1000', [card('BITPIX', 8), card('NAXIS', 1000)]],
  ['NAXIS1 2.5', [card('BITPIX', 8), card('NAXIS', 1), card('NAXIS1', 2.5)]],
  ['BITPIX 12', [card('BITPIX', 12), card('NAXIS', 0)]],
  ['GCOUNT 0', [card('BITPIX', 8), card('NAXIS', 0), card('GCOUNT', 0)]]
];

for (const [name, cards] of BAD_HEADERS) {
  test(`FITS rejects ${name}`, async () => {
    await expect(FITSLoaderWithParser.parse(badHeaderFile(cards))).rejects.toThrow(
      /FITS HDU 0: .* is not valid/
    );
  });
}

test('FITS marks an unknown extension type and skips its data', async () => {
  const file = buildFITS([
    {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]},
    {
      cards: [
        card('XTENSION', 'A3DTABLE'),
        card('BITPIX', 8),
        card('NAXIS', 1),
        card('NAXIS1', 4),
        card('PCOUNT', 0),
        card('GCOUNT', 1)
      ],
      data: new Uint8Array(4)
    },
    {
      cards: [
        card('XTENSION', 'IMAGE'),
        card('BITPIX', 8),
        card('NAXIS', 1),
        card('NAXIS1', 1),
        card('PCOUNT', 0),
        card('GCOUNT', 1)
      ],
      data: new Uint8Array([9])
    }
  ]);
  const result = await FITSLoaderWithParser.parse(file);
  expect(result.hdus.map(hdu => hdu.type)).toEqual(['primary', 'unknown', 'image']);
  expect(result.hdus[1].image).toBeNull();
});

test('FITS ignores trailing zero or space blocks', async () => {
  const base = new Uint8Array(buildFITS([image3x2(8, new Uint8Array([1, 2, 3, 4, 5, 6]))]));
  for (const fill of [0, 0x20]) {
    const file = new Uint8Array(base.length + 2880);
    file.set(base);
    file.fill(fill, base.length);
    const result = await FITSLoaderWithParser.parse(file.buffer);
    expect(result.hdus.length).toBe(1);
  }
});

test('FITS rejects a data size that is not a safe integer', async () => {
  const file = badHeaderFile([
    card('BITPIX', 8),
    card('NAXIS', 3),
    card('NAXIS1', 0),
    card('NAXIS2', '1e308'),
    card('NAXIS3', '1e308')
  ]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(
    /FITS HDU 0: data size NaN is not valid/
  );
});

test('FITS rejects PCOUNT -1', async () => {
  const file = badHeaderFile([card('BITPIX', 8), card('NAXIS', 0), card('PCOUNT', -1)]);
  await expect(FITSLoaderWithParser.parse(file)).rejects.toThrow(/PCOUNT -1 is not valid/);
});

test('FITS rejects files of only zeros or spaces', async () => {
  for (const fill of [0, 0x20]) {
    const bytes = new Uint8Array(2880).fill(fill);
    await expect(FITSLoaderWithParser.parse(bytes.buffer)).rejects.toThrow(
      /does not start with SIMPLE/
    );
  }
});

test('FITS options validate without a "not recognized" warning', async () => {
  expect(FITSLoader.options.fits).toEqual({hdus: undefined, maxPixels: 2 ** 28, blankToNaN: false});
  const level = log.level;
  const warn = vi.spyOn(log, 'warn');
  try {
    log.level = 1;
    const file = buildFITS([image3x2(8, new Uint8Array([1, 2, 3, 4, 5, 6]))]);
    const result = await parse(file, FITSLoader, {
      fits: {hdus: [0], maxPixels: 100, blankToNaN: true}
    });
    expect(result.hdus[0].image).not.toBeNull();
    const messages = warn.mock.calls.map(call => String(call[0]));
    expect(messages.filter(message => message.includes('not recognized'))).toEqual([]);
  } finally {
    log.level = level;
    warn.mockRestore();
  }
});

// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect} from 'vitest';
import {parseFITSHeader} from '../../src/fits/fits-header';
import {getFITSWCS} from '../../src/fits/fits-wcs';
import {buildFITS, card} from './fits-builder';

function headerOf(cards: string[]) {
  const bytes = new Uint8Array(buildFITS([{cards: [card('SIMPLE', true), ...cards]}]));
  return parseFITSHeader(bytes, 0).header;
}

test('reads the SUVI style WCS', () => {
  const header = headerOf([
    card('BITPIX', -32),
    card('NAXIS', 2),
    card('NAXIS1', 1280),
    card('NAXIS2', 1280),
    card('CTYPE1', 'HPLN-TAN'),
    card('CTYPE2', 'HPLT-TAN'),
    card('CUNIT1', 'arcsec'),
    card('CUNIT2', 'arcsec'),
    card('CRPIX1', 640.5),
    card('CRPIX2', 640.5),
    card('CRVAL1', 0),
    card('CRVAL2', 0),
    card('CDELT1', 2.5),
    card('CDELT2', 2.5),
    card('CROTA', 0),
    card('PC1_1', 1),
    card('PC1_2', 0),
    card('PC2_1', 0),
    card('PC2_2', 1)
  ]);
  expect(getFITSWCS(header)).toEqual({
    ctype: ['HPLN-TAN', 'HPLT-TAN'],
    cunit: ['arcsec', 'arcsec'],
    crpix: [640.5, 640.5],
    crval: [0, 0],
    cdelt: [2.5, 2.5],
    pc: [
      [1, 0],
      [0, 1]
    ]
  });
});

test('builds the matrix from CROTA2', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CROTA2', 90)
  ]);
  const wcs = getFITSWCS(header)!;
  expect(wcs.pc[0][0]).toBeCloseTo(0, 12);
  expect(wcs.pc[0][1]).toBeCloseTo(-1, 12);
  expect(wcs.pc[1][0]).toBeCloseTo(1, 12);
  expect(wcs.pc[1][1]).toBeCloseTo(0, 12);
  expect(wcs.cdelt).toEqual([1, 1]);
  expect(wcs.crpix).toEqual([0, 0]);
  expect(wcs.cunit).toEqual(['', '']);
});

test('CD matrix wins over PC', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CDELT1', 9),
    card('PC1_1', 5),
    card('CD1_1', 0.5),
    card('CD1_2', 0.1),
    card('CD2_1', -0.1),
    card('CD2_2', 0.5)
  ]);
  const wcs = getFITSWCS(header)!;
  expect(wcs.cdelt).toEqual([1, 1]);
  expect(wcs.pc).toEqual([
    [0.5, 0.1],
    [-0.1, 0.5]
  ]);
});

test('uses PC with CDELT', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CDELT1', 2),
    card('CDELT2', 3),
    card('PC1_2', 0.25)
  ]);
  const wcs = getFITSWCS(header)!;
  expect(wcs.cdelt).toEqual([2, 3]);
  expect(wcs.pc).toEqual([
    [1, 0.25],
    [0, 1]
  ]);
});

test('returns null without two axes or CTYPE1', () => {
  expect(getFITSWCS(headerOf([card('NAXIS', 0), card('CTYPE1', 'X')]))).toBeNull();
  expect(getFITSWCS(headerOf([card('NAXIS', 2)]))).toBeNull();
});

test('builds the legacy CROTA2 matrix with CDELT ratio terms', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CDELT1', -2),
    card('CDELT2', 1),
    card('CROTA2', 30)
  ]);
  const wcs = getFITSWCS(header)!;
  const cos = Math.cos(Math.PI / 6);
  const sin = Math.sin(Math.PI / 6);
  expect(wcs.cdelt).toEqual([-2, 1]);
  expect(wcs.pc[0][0]).toBeCloseTo(cos, 12);
  // -sin x CDELT2 / CDELT1 = -0.5 x 1 / -2 = 0.25
  expect(wcs.pc[0][1]).toBeCloseTo(0.25, 12);
  expect(wcs.pc[0][1]).toBeCloseTo(-sin * (1 / -2), 12);
  // sin x CDELT1 / CDELT2 = 0.5 x -2 / 1 = -1
  expect(wcs.pc[1][0]).toBeCloseTo(-1, 12);
  expect(wcs.pc[1][1]).toBeCloseTo(cos, 12);
});

test('uses CROTA when CROTA2 is absent, and CROTA2 wins over CROTA', () => {
  const base = [card('NAXIS', 2), card('CTYPE1', 'X'), card('CTYPE2', 'Y')];
  const onlyCrota = getFITSWCS(headerOf([...base, card('CROTA', 90)]))!;
  expect(onlyCrota.pc[0][1]).toBeCloseTo(-1, 12);
  expect(onlyCrota.pc[1][0]).toBeCloseTo(1, 12);
  const both = getFITSWCS(headerOf([...base, card('CROTA', 90), card('CROTA2', 0)]))!;
  expect(both.pc).toEqual([
    [1, -0],
    [0, 1]
  ]);
});

test('guards a CDELT of 0 in the CROTA2 ratio terms', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CDELT1', 0),
    card('CDELT2', 2),
    card('CROTA2', 90)
  ]);
  const wcs = getFITSWCS(header)!;
  for (const row of wcs.pc) {
    for (const value of row) {
      expect(Number.isFinite(value)).toBe(true);
    }
  }
  expect(wcs.pc[0][1]).toBeCloseTo(-1, 12);
  expect(wcs.pc[1][0]).toBeCloseTo(1, 12);
});

test('a partial CD matrix uses 0 for the missing keys', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CD1_1', 0.5)
  ]);
  expect(getFITSWCS(header)!.pc).toEqual([
    [0.5, 0],
    [0, 0]
  ]);
});

test('a CDELT that is not a number falls back to 1', () => {
  const header = headerOf([
    card('NAXIS', 2),
    card('CTYPE1', 'X'),
    card('CTYPE2', 'Y'),
    card('CDELT1', 'abc'),
    card('CDELT2', 3),
    card('CROTA2', 90)
  ]);
  const wcs = getFITSWCS(header)!;
  expect(wcs.cdelt).toEqual([1, 3]);
  expect(wcs.pc[0][1]).toBeCloseTo(-3, 12);
  expect(wcs.pc[1][0]).toBeCloseTo(1 / 3, 12);
});

test('uses the identity matrix without CD, PC or CROTA keywords', () => {
  const header = headerOf([card('NAXIS', 2), card('CTYPE1', 'X'), card('CDELT1', 4)]);
  expect(getFITSWCS(header)).toEqual({
    ctype: ['X', ''],
    cunit: ['', ''],
    crpix: [0, 0],
    crval: [0, 0],
    cdelt: [4, 1],
    pc: [
      [1, 0],
      [0, 1]
    ]
  });
});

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

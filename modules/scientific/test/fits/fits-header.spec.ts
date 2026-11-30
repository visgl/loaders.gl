// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect} from 'vitest';
import {parseFITSHeader} from '../../src/fits/fits-header';
import {buildFITS, card} from './fits-builder';

test('parses typed values, comments and the data offset', () => {
  const bytes = new Uint8Array(
    buildFITS([
      {
        cards: [
          card('SIMPLE', true),
          card('BITPIX', -32),
          card('NAXIS', 0),
          card('CDELT1', '2.5D0'),
          card('OBJECT', "Sun's disk", 'target'),
          card('BLANK1'),
          'COMMENT   first note',
          card('CPLX', '(1.0, 2.0)')
        ]
      }
    ])
  );
  const {header, dataOffset} = parseFITSHeader(bytes, 0);
  expect(header.get('SIMPLE')).toBe(true);
  expect(header.get('BITPIX')).toBe(-32);
  expect(header.getNumber('CDELT1')).toBe(2.5);
  expect(header.get('OBJECT')).toBe("Sun's disk");
  expect(header.getString('OBJECT')).toBe("Sun's disk");
  expect(header.cards.find(headerCard => headerCard.key === 'OBJECT')?.comment).toBe('target');
  expect(header.get('BLANK1')).toBeNull();
  expect(header.get('CPLX')).toBe('(1.0, 2.0)');
  expect(header.has('NAXIS')).toBe(true);
  expect(header.has('MISSING')).toBe(false);
  expect(header.get('COMMENT')).toBeUndefined();
  expect(header.cards.some(headerCard => headerCard.key === 'COMMENT')).toBe(true);
  expect(dataOffset).toBe(2880);
});

test('joins CONTINUE long strings', () => {
  const bytes = new Uint8Array(
    buildFITS([
      {
        cards: [
          card('SIMPLE', true),
          card('LONGSTR', "'abc&'"),
          "CONTINUE  'def&'",
          "CONTINUE  'ghi'"
        ]
      }
    ])
  );
  expect(parseFITSHeader(bytes, 0).header.get('LONGSTR')).toBe('abcdefghi');
});

test('a header with no END throws', () => {
  expect(() => parseFITSHeader(new Uint8Array(2880).fill(32), 0)).toThrow(/no END card/);
});

test('a header longer than one block', () => {
  const cards = [card('SIMPLE', true), ...Array.from({length: 39}, (_, i) => card(`K${i}`, i))];
  expect(parseFITSHeader(new Uint8Array(buildFITS([{cards}])), 0).dataOffset).toBe(5760);
});

test('parses a header at a non-zero offset', () => {
  const first = new Uint8Array(buildFITS([{cards: [card('SIMPLE', true)]}]));
  const second = new Uint8Array(buildFITS([{cards: [card('XTENSION', 'IMAGE'), card('A', 7)]}]));
  const bytes = new Uint8Array(first.length + second.length);
  bytes.set(first);
  bytes.set(second, first.length);
  const {header, dataOffset} = parseFITSHeader(bytes, first.length);
  expect(header.get('XTENSION')).toBe('IMAGE');
  expect(header.getNumber('A')).toBe(7);
  expect(dataOffset).toBe(first.length + 2880);
  expect(() => parseFITSHeader(bytes.subarray(0, 2880 + 100), 2880)).toThrow(
    'FITS header at byte 2880 has no END card'
  );
});

test('unquotes strings and the last duplicate wins', () => {
  const bytes = new Uint8Array(
    buildFITS([
      {
        cards: [
          card('Q', "it's"),
          card('Q', 'second'),
          card('E', ''),
          card('F', false),
          card('X', 1.5e-3)
        ]
      }
    ])
  );
  const {header} = parseFITSHeader(bytes, 0);
  expect(header.get('Q')).toBe('second');
  expect(header.get('E')).toBe('');
  expect(header.get('F')).toBe(false);
  expect(header.getNumber('X')).toBeCloseTo(0.0015);
  expect(header.getNumber('Q')).toBeUndefined();
  expect(header.getString('X')).toBeUndefined();
});

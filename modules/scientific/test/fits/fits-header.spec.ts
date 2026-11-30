// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {test, expect} from 'vitest';
import {FITS_NUMBER, FITSHeader, parseFITSHeader} from '../../src/fits/fits-header';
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

/** Parses one header from cards. */
function parseCards(cards: string[]) {
  return parseFITSHeader(new Uint8Array(buildFITS([{cards}])), 0);
}

test('a slash inside a quoted string is not a comment', () => {
  const {header} = parseCards([card('SIMPLE', true), card('PATH', "'a/b/c' / the path")]);
  expect(header.get('PATH')).toBe('a/b/c');
  expect(header.cards[1].comment).toBe('the path');
});

test('reads the comment of a CONTINUE card', () => {
  const {header} = parseCards([
    card('SIMPLE', true),
    card('LONGSTR', "'abc&'", 'first'),
    "CONTINUE  'def' / last part"
  ]);
  expect(header.get('LONGSTR')).toBe('abcdef');
  expect(header.cards[1].comment).toBe('last part');
});

test('a CONTINUE after the end of a long string is a commentary card', () => {
  const {header} = parseCards([
    card('SIMPLE', true),
    card('LONGSTR', "'abc&'"),
    "CONTINUE  'def'",
    "CONTINUE  'ghi'"
  ]);
  expect(header.get('LONGSTR')).toBe('abcdef');
  expect(header.has('CONTINUE')).toBe(false);
  expect(header.get('CONTINUE')).toBeUndefined();
  expect(header.cards.map(headerCard => headerCard.key)).toEqual(['SIMPLE', 'LONGSTR', 'CONTINUE']);
  expect(header.cards[2].value).toBe("'ghi'");
});

test('a stray CONTINUE and a CONTINUE without a string do not enter the look-up', () => {
  const {header} = parseCards([
    card('SIMPLE', true),
    "CONTINUE  'stray'",
    card('LONGSTR', "'abc&'"),
    'CONTINUE  42'
  ]);
  expect(header.has('CONTINUE')).toBe(false);
  expect(header.get('LONGSTR')).toBe('abc&');
  expect(header.cards.filter(headerCard => headerCard.key === 'CONTINUE').length).toBe(2);
});

test('HIERARCH cards stay in cards but not in the look-up', () => {
  const {header} = parseCards([card('SIMPLE', true), 'HIERARCH ESO DET CHIP = 5 / chip']);
  expect(header.has('HIERARCH')).toBe(false);
  expect(header.get('HIERARCH')).toBeUndefined();
  expect(header.cards[1]).toEqual({
    key: 'HIERARCH',
    value: 'ESO DET CHIP = 5 / chip',
    isCommentary: true
  });
});

test('an END card at the exact end of a block', () => {
  // 35 cards and END fill one 2880 byte block.
  const cards = [card('SIMPLE', true), ...Array.from({length: 34}, (_, i) => card(`K${i}`, i))];
  const bytes = new Uint8Array(buildFITS([{cards}]));
  expect(bytes.length).toBe(2880);
  const {header, dataOffset} = parseFITSHeader(bytes, 0);
  expect(dataOffset).toBe(2880);
  expect(header.cards.length).toBe(35);
});

test('reads a big integer, a negative D exponent and an unterminated quote', () => {
  const {header} = parseCards([
    card('SIMPLE', true),
    card('BIG', '12345678901234567890'),
    card('SMALL', '-1.5D-3'),
    "OPEN    = 'no end"
  ]);
  expect(header.getNumber('BIG')).toBe(12345678901234567890);
  expect(header.getNumber('SMALL')).toBeCloseTo(-0.0015, 12);
  expect(header.get('OPEN')).toBe('no end');
  expect(header.cards[3].comment).toBeUndefined();
});

test('a FITSHeader built from cards skips commentary cards in the look-up', () => {
  const header = new FITSHeader([
    {key: 'A', value: 1},
    {key: 'HIERARCH', value: 'X = 2', isCommentary: true},
    {key: 'COMMENT', value: 'note'}
  ]);
  expect(header.get('A')).toBe(1);
  expect(header.has('HIERARCH')).toBe(false);
  expect(header.has('COMMENT')).toBe(false);
  expect(header.cards.length).toBe(3);
});

test('reads the comment of an unquoted value', () => {
  const {header} = parseCards([card('SIMPLE', true), card('EXPTIME', 1.5, 'seconds')]);
  expect(header.get('EXPTIME')).toBe(1.5);
  expect(header.cards[1].comment).toBe('seconds');
});

test('the number pattern runs in linear time on long digit runs', () => {
  const digits = `0${'00'.repeat(40000)}x`;
  const started = performance.now();
  expect(FITS_NUMBER.test(digits)).toBe(false);
  expect(performance.now() - started).toBeLessThan(200);
  for (const text of ['1', '-1.', '+.5', '2.5D0', '1E-3', '007']) {
    expect(FITS_NUMBER.test(text)).toBe(true);
  }
  for (const text of ['.', '1..2', 'E5', '1E', '+']) {
    expect(FITS_NUMBER.test(text)).toBe(false);
  }
});

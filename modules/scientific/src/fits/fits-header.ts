// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** Size of one FITS header card in bytes. */
const CARD_SIZE = 80;
/** Size of one FITS block in bytes. */
const BLOCK_SIZE = 2880;
/** Keys that hold free text and cannot be read with `get`. */
const COMMENTARY_KEYS = new Set(['', 'COMMENT', 'HISTORY']);
/**
 * A FITS integer or real number (FITS Standard 4.0, sections 4.2.3 and 4.2.4).
 * The exponent letter can be E or D, in upper or lower case.
 * Each string has only one way to match, so the test runs in linear time.
 */
export const FITS_NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[EeDd][+-]?\d+)?$/;

/** The value of a FITS header card. */
export type FITSHeaderValue = string | number | boolean | null;

/** One FITS header card. */
export type FITSCard = {
  /** Keyword. Empty for a blank keyword. */
  key: string;
  /** Parsed value. Commentary cards hold their text as a string. */
  value: FITSHeaderValue;
  /** Text after the `/` of the card, when present. */
  comment?: string;
  /**
   * True for a card with no value indicator (`= ` in columns 9 and 10), such as COMMENT,
   * HISTORY, a blank keyword, HIERARCH or a CONTINUE that does not continue a string.
   * The `value` holds the text of columns 9 to 80. `get` and `has` skip the card.
   */
  isCommentary?: boolean;
};

/** The cards of one FITS header with typed look-up by keyword. */
export class FITSHeader {
  /** All cards in file order, without the `END` card. */
  readonly cards: FITSCard[];
  /** Values of the keyword cards by key. Commentary cards are not in the map. */
  private readonly values = new Map<string, FITSHeaderValue>();

  /**
   * Creates a header from cards. The last card wins when a key repeats.
   * Cards with `isCommentary` and the COMMENT, HISTORY and blank keys are not in the look-up.
   */
  constructor(cards: FITSCard[] = []) {
    this.cards = cards;
    for (const card of cards) {
      if (!card.isCommentary && !COMMENTARY_KEYS.has(card.key)) {
        this.values.set(card.key, card.value);
      }
    }
  }

  /** Returns the value of a keyword, or `undefined` when the keyword is absent. */
  get(key: string): FITSHeaderValue | undefined {
    return this.values.get(key);
  }

  /** Returns the value when it is a number. */
  getNumber(key: string): number | undefined {
    const value = this.values.get(key);
    return typeof value === 'number' ? value : undefined;
  }

  /** Returns the value when it is a string. */
  getString(key: string): string | undefined {
    const value = this.values.get(key);
    return typeof value === 'string' ? value : undefined;
  }

  /** Returns true when the keyword is present. */
  has(key: string): boolean {
    return this.values.has(key);
  }
}

/**
 * Parses one FITS header.
 * Reads 80 byte cards in 2880 byte blocks until the `END` card.
 * @param bytes File bytes.
 * @param offset Byte offset of the header start.
 * @returns The header and the byte offset of the next block.
 * @throws Error when the bytes end before an `END` card.
 */
export function parseFITSHeader(
  bytes: Uint8Array,
  offset: number
): {header: FITSHeader; dataOffset: number} {
  const cards: FITSCard[] = [];
  let cardCount = 0;
  let isLongString = false;
  let foundEnd = false;

  for (let cardOffset = offset; cardOffset + CARD_SIZE <= bytes.length; cardOffset += CARD_SIZE) {
    cardCount++;
    const text = decodeCard(bytes, cardOffset);
    const key = text.slice(0, 8).trimEnd();
    if (key === 'END' && text.slice(8).trim() === '') {
      foundEnd = true;
      break;
    }
    const hasValue = text.slice(8, 10) === '= ';

    if (key === 'CONTINUE' && !hasValue && isLongString) {
      const previous = cards[cards.length - 1];
      const continuation = parseValueField(text.slice(10));
      if (typeof continuation.value === 'string') {
        previous.value = `${(previous.value as string).slice(0, -1)}${continuation.value}`;
        if (continuation.comment !== undefined) {
          previous.comment = continuation.comment;
        }
        isLongString = continuation.value.endsWith('&');
        continue;
      }
    }
    isLongString = false;

    if (COMMENTARY_KEYS.has(key) || !hasValue) {
      cards.push({key, value: text.slice(8).trim(), isCommentary: true});
      continue;
    }
    const {value, comment} = parseValueField(text.slice(10));
    const card: FITSCard = {key, value};
    if (comment !== undefined) {
      card.comment = comment;
    }
    cards.push(card);
    isLongString =
      typeof value === 'string' &&
      value.endsWith('&') &&
      text.slice(10).trimStart().startsWith("'");
  }

  if (!foundEnd) {
    throw new Error(`FITS header at byte ${offset} has no END card`);
  }
  const blockCount = Math.ceil((cardCount * CARD_SIZE) / BLOCK_SIZE);
  return {header: new FITSHeader(cards), dataOffset: offset + blockCount * BLOCK_SIZE};
}

/** Decodes the 80 bytes of one card as ASCII. */
function decodeCard(bytes: Uint8Array, offset: number): string {
  let text = '';
  for (let index = 0; index < CARD_SIZE; index++) {
    text += String.fromCharCode(bytes[offset + index]);
  }
  return text;
}

/** Parses the value field and the optional comment of a card (columns 11 to 80). */
function parseValueField(field: string): {value: FITSHeaderValue; comment?: string} {
  const trimmed = field.trimStart();
  if (trimmed.startsWith("'")) {
    let value = '';
    let index = 1;
    while (index < trimmed.length) {
      if (trimmed[index] === "'") {
        if (trimmed[index + 1] === "'") {
          value += "'";
          index += 2;
          continue;
        }
        break;
      }
      value += trimmed[index];
      index++;
    }
    return {value: value.trimEnd(), comment: readComment(trimmed.slice(index + 1))};
  }
  const slashIndex = trimmed.indexOf('/');
  const valueText = (slashIndex < 0 ? trimmed : trimmed.slice(0, slashIndex)).trim();
  const comment = slashIndex < 0 ? undefined : trimmed.slice(slashIndex + 1).trim();
  return {value: parseUnquotedValue(valueText), comment};
}

/** Returns the comment after a `/` in text, or undefined. */
function readComment(text: string): string | undefined {
  const slashIndex = text.indexOf('/');
  return slashIndex < 0 ? undefined : text.slice(slashIndex + 1).trim();
}

/** Parses a value that is not a quoted string. */
function parseUnquotedValue(text: string): FITSHeaderValue {
  if (text === '') {
    return null;
  }
  if (text === 'T') {
    return true;
  }
  if (text === 'F') {
    return false;
  }
  if (FITS_NUMBER.test(text)) {
    return Number(text.replace(/[Dd]/, 'E'));
  }
  return text;
}

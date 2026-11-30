// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** Test helper that writes FITS bytes (FITS Standard 4.0, section 4). */

const BLOCK_SIZE = 2880;
const CARD_SIZE = 80;
const FITS_NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([EeDd][+-]?\d+)?$/;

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

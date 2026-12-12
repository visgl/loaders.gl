// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {concatenateArrayBuffersFromArray} from '@loaders.gl/core/loader-utils';
import {getPngMetadata} from './binary-image-api';

/** Descriptive metadata from an embedded ICC profile. */
export type ImageICCProfile = {
  /** Profile description from the ICC v2 or v4 desc tag. */
  name: string;
  /** Best-effort hint based on the name alone, absent for unrecognized profiles. */
  colorSpace?: 'srgb' | 'display-p3';
};

/**
 * Reads the embedded ICC description without decoding pixels or applying a color transform.
 * @param image Encoded JPEG, PNG or WebP data.
 * @returns Profile metadata or null if no supported description can be read.
 */
export async function getImageICCProfile(
  image: Blob | ArrayBuffer | DataView
): Promise<ImageICCProfile | null> {
  const data =
    image instanceof DataView
      ? image
      : new DataView(image instanceof ArrayBuffer ? image : await image.arrayBuffer());
  const profile = await readProfile(data);
  if (!profile || profile.byteLength < 132 || profile.getUint32(36) !== 0x61637370) return null; // acsp
  const size = profile.getUint32(0);
  const count = profile.getUint32(128);
  if (size > profile.byteLength || 132 + count * 12 > size) return null;
  for (let index = 0; index < count; index++) {
    const entry = 132 + 12 * index;
    if (profile.getUint32(entry) !== 0x64657363) continue; // desc
    const offset = profile.getUint32(entry + 4);
    const length = profile.getUint32(entry + 8);
    if (offset < 132 + count * 12 || offset + length > size || length < 12) return null;
    const tag = new DataView(profile.buffer, profile.byteOffset + offset, length);
    const localized = tag.getUint32(0) === 0x6d6c7563; // mluc, first localized string
    if (localized && (length < 28 || !tag.getUint32(8) || tag.getUint32(12) !== 12)) return null;
    if (!localized && tag.getUint32(0) !== 0x64657363) return null;
    const start = localized ? tag.getUint32(24) : 12;
    const bytes = tag.getUint32(localized ? 20 : 8);
    if (localized && (start < 16 + tag.getUint32(8) * 12 || bytes % 2)) return null;
    if (start + bytes > length || bytes > 4096) return null;
    const name = new TextDecoder(localized ? 'utf-16be' : 'ascii')
      .decode(new Uint8Array(tag.buffer, tag.byteOffset + start, bytes))
      .replace(/\0+$/, '')
      .trim();
    if (!name) return null;
    if (/^sRGB(?: IEC61966-2\.1)?$/i.test(name)) return {name, colorSpace: 'srgb'};
    if (/^Display P3$/i.test(name)) return {name, colorSpace: 'display-p3'};
    return {name};
  }
  return null;
}

/** Locate a profile within the encoded image header. */
async function readProfile(data: DataView): Promise<DataView | null> {
  if (data.byteLength < 12) return null;
  if (data.getUint16(0) === 0xffd8) return readJpegProfile(data);
  const webp = data.getUint32(0) === 0x52494646 && data.getUint32(8) === 0x57454250;
  if (!webp && !getPngMetadata(data)) return null;
  const end = webp ? data.getUint32(4, true) + 8 : data.byteLength;
  if (end > data.byteLength) return null;
  for (let offset = webp ? 12 : 8; offset + 8 <= end; ) {
    const type = data.getUint32(offset + (webp ? 0 : 4));
    const length = data.getUint32(offset + (webp ? 4 : 0), webp);
    const start = data.byteOffset + offset + 8;
    offset += 8 + length + (webp ? length % 2 : 4);
    if (offset > end || type === 0x49444154) return null; // IDAT
    if (webp && type === 0x49434350) return new DataView(data.buffer, start, length); // ICCP
    if (!webp && type === 0x69434350)
      return readPngProfile(new Uint8Array(data.buffer, start, length)); // iCCP
  }
  return null;
}

/** Inflate PNG iCCP payloads with a bounded output size. */
async function readPngProfile(chunk: Uint8Array): Promise<DataView | null> {
  const limit = 16 * 1024 * 1024;
  if (chunk.length > limit || typeof DecompressionStream === 'undefined') return null;
  const separator = chunk.subarray(0, 80).indexOf(0);
  if (separator < 1 || chunk[separator + 1] !== 0) return null;
  const compressed = chunk.slice(separator + 2);
  const reader = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'))
    .getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) return new DataView(concatenateArrayBuffersFromArray(parts));
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
  } catch {
    return null;
  }
}

/** JPEG APP2 segments are numbered from one and may arrive out of order. */
function readJpegProfile(data: DataView): DataView | null {
  const parts: Uint8Array[] = [];
  let count = 0;
  let received = 0;
  for (let offset = 2; offset + 4 <= data.byteLength; ) {
    if (data.getUint8(offset++) !== 0xff) return null;
    while (offset < data.byteLength && data.getUint8(offset) === 0xff) offset++;
    if (offset + 3 > data.byteLength) return null;
    const marker = data.getUint8(offset++);
    if (marker === 0xda || marker === 0xd9) break;
    const length = data.getUint16(offset);
    if (length < 2 || offset + length > data.byteLength) return null;
    if (marker === 0xe2 && length > 16) {
      const segment = new Uint8Array(data.buffer, data.byteOffset + offset + 2, length - 2);
      if (new TextDecoder().decode(segment.subarray(0, 12)) === 'ICC_PROFILE\0') {
        const index = segment[12] - 1;
        if (count && count !== segment[13]) return null;
        count = segment[13];
        if (index < 0 || index >= count || parts[index]) return null;
        parts[index] = segment.subarray(14);
        if (++received === count) return new DataView(concatenateArrayBuffersFromArray(parts));
      }
    }
    offset += length;
  }
  return null;
}

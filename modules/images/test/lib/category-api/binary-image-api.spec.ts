// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {fetchFile} from '@loaders.gl/core';
import {getBinaryImageMetadata, getImageICCProfile} from '@loaders.gl/images/api';
const readFile = (url: string): Promise<ArrayBuffer> =>
  fetchFile(url).then(response => response.arrayBuffer());
let imagesPromise: Promise<ArrayBuffer[]> | null = null;
const imageMap: {
  [mimeType: string]: ArrayBuffer;
} = {};
export async function loadImages() {
  imagesPromise =
    imagesPromise ||
    Promise.all([
      readFile('@loaders.gl/images/test/data/img1-preview.png').then(
        data => (imageMap['image/png'] = data)
      ),
      readFile('@loaders.gl/images/test/data/img1-preview.jpeg').then(
        data => (imageMap['image/jpeg'] = data)
      ),
      readFile('@loaders.gl/images/test/data/img1-preview.gif').then(
        data => (imageMap['image/gif'] = data)
      ),
      readFile('@loaders.gl/images/test/data/img1-preview.bmp').then(
        data => (imageMap['image/bmp'] = data)
      ),
      readFile('@loaders.gl/images/test/data/avif/hato.profile0.8bpc.yuv420.avif').then(
        data => (imageMap['image/avif'] = data)
      )
    ]);
  await imagesPromise;
  return imageMap;
}
test('getBinaryImageMetadata#mimeType', async () => {
  const images = await loadImages();
  for (const mimeType in images) {
    const metadata = getBinaryImageMetadata(images[mimeType]);
    expect(metadata && metadata.mimeType, `getBinaryImageMetadata(${mimeType})`).toBe(mimeType);
  }
});
test('getBinaryImageMetadata#size', async () => {
  const images = await loadImages();
  for (const imageType in images) {
    const dimensions = getBinaryImageMetadata(images[imageType]);
    expect(dimensions, `got image metadata for ${imageType.toUpperCase()}`).toBeTruthy();
    if (dimensions) {
      expect(dimensions.mimeType, `width, should work with ${imageType.toUpperCase()} files`).toBe(
        imageType
      );
      if (dimensions.mimeType !== 'image/avif') {
        expect(dimensions.width, `width, should work with ${imageType.toUpperCase()} files`).toBe(
          480
        );
        expect(dimensions.height, `height, should work with ${imageType.toUpperCase()} files`).toBe(
          320
        );
      }
    }
  }
});
// Try to avoid false positives
test('isBinaryImage#bmp detection edge case', () => {
  const arrayBuffer = new ArrayBuffer(4);
  const dataView = new DataView(arrayBuffer);
  const LITTLE_ENDIAN = true;
  // Encodes as 0x424D3EC4 and when written as little endian stored as 0xC4 0x3E 0x4D 0x42,
  // which matches BMP's magic characters.
  dataView.setFloat32(0, -761.207153, LITTLE_ENDIAN);
  expect(dataView.getUint16(0, LITTLE_ENDIAN), 'Test data written correctly').toBe(0x4d42);
  expect(getBinaryImageMetadata(arrayBuffer), 'image/bmp').toBeFalsy();
});
test('isBinaryImage#jpeg detection edge case', async () => {
  const arrayBuffer = new ArrayBuffer(4);
  const dataView = new DataView(arrayBuffer);
  const LITTLE_ENDIAN = true;
  // Encodes as 0xC224D8FF and when written as little endian stored // as 0xFF 0xD8 0x24 0xC2
  dataView.setFloat32(0, -41.211910247802734, LITTLE_ENDIAN);
  expect(dataView.getUint16(0), 'Test data written correctly').toBe(0xffd8);
  expect(
    getBinaryImageMetadata(arrayBuffer),
    'getBinaryImageMetadata fails with floating point data matching first 2 bytes of jpeg magic'
  ).toBeFalsy();
  // Encodes as 0xC2FFD8FF and when written as little endian stored // as 0xFF 0xD8 0xFF 0xC2
  dataView.setFloat32(0, -127.92382049560547, LITTLE_ENDIAN);
  expect(dataView.getUint32(0), 'Test data written correctly').toBe(0xffd8ffc2);
  // False positive case!
  expect(
    getBinaryImageMetadata(arrayBuffer),
    'getBinaryImageMetadata has a false positive with floating point data matching first 3 bytes of jpeg magic'
  ).toBeFalsy();
});

/** A complete 2x2 RGBA PNG signature and IHDR chunk, including its CRC. */
function createPngHeader(): Uint8Array {
  return new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 2, 0, 0, 0, 2, 8, 6, 0,
    0, 0, 114, 182, 13, 36
  ]);
}

test('PNG metadata requires a complete header and respects DataView subviews', () => {
  const header = createPngHeader();
  const storage = new Uint8Array(header.length + 2);
  storage.set(header, 1);
  expect(getBinaryImageMetadata(new DataView(storage.buffer, 1, header.length))).toEqual({
    mimeType: 'image/png',
    width: 2,
    height: 2
  });
});

test.each([
  0, 4, 8, 12, 16, 24, 32
])('PNG metadata rejects a %s-byte truncated header', byteLength => {
  const header = createPngHeader();
  expect(getBinaryImageMetadata(new DataView(header.buffer, 0, byteLength))).toBeNull();
});

test.each([
  {label: 'first signature word', byteOffset: 0},
  {label: 'remaining signature word', byteOffset: 4},
  {label: 'IHDR length', byteOffset: 8},
  {label: 'IHDR chunk type', byteOffset: 12}
])('PNG metadata rejects invalid $label', ({byteOffset}) => {
  const header = createPngHeader();
  header[byteOffset] = 255;
  expect(getBinaryImageMetadata(header.buffer)).toBeNull();
});

test('JPEG metadata reads big-endian EXIF and ignores malformed orientation records', () => {
  // Big-endian EXIF with one SHORT orientation tag, followed by a 4 × 2 JPEG frame header.
  const jpeg = Uint8Array.from([
    0xff, 0xd8, 0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1,
    0x12, 0, 3, 0, 0, 0, 1, 0, 8, 0, 0, 0, 0, 0, 0, 0xff, 0xc0, 0, 11, 8, 0, 2, 0, 4, 1, 1, 0x11, 0
  ]);
  const dimensions = {mimeType: 'image/jpeg', width: 4, height: 2};
  expect(getBinaryImageMetadata(jpeg.buffer)).toEqual({...dimensions, orientation: 8});

  for (const [offset, value] of [
    [6, 0], // APP1 with a non-EXIF signature
    [12, 0], // Unknown TIFF byte order
    [19, 255], // Directory beyond the APP1 segment
    [19, 24], // Directory count fits, but its first entry is truncated
    [23, 0], // Unrelated TIFF tag
    [31, 9] // Orientation outside the defined range
  ]) {
    const malformed = jpeg.slice();
    malformed[offset] = value;
    if (offset === 19 && value === 24) malformed[37] = 1;
    expect(getBinaryImageMetadata(malformed.buffer)).toEqual(dimensions);
  }
  const truncated = jpeg.slice(0, 24);
  expect(getBinaryImageMetadata(truncated.buffer)).toBeNull();
});

test('ICC descriptions are opt-in and absent from untagged images', async () => {
  const images = await loadImages();
  expect(await getImageICCProfile(images['image/jpeg'])).toEqual({
    name: 'sRGB',
    colorSpace: 'srgb'
  });
  expect(await getImageICCProfile(images['image/gif'])).toBeNull();
  expect(await getImageICCProfile(new ArrayBuffer(0))).toBeNull();
});

/** Minimal ICC v4 header with one localized description. */
function createProfile(name: string) {
  const bytes = new Uint8Array(172 + name.length * 2);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, bytes.length);
  bytes.set(new TextEncoder().encode('acsp'), 36);
  view.setUint32(128, 1);
  bytes.set(new TextEncoder().encode('desc'), 132);
  view.setUint32(136, 144);
  view.setUint32(140, bytes.length - 144);
  bytes.set(new TextEncoder().encode('mluc'), 144);
  view.setUint32(152, 1);
  view.setUint32(156, 12);
  bytes.set(new TextEncoder().encode('enUS'), 160);
  view.setUint32(164, name.length * 2);
  view.setUint32(168, 28);
  for (let i = 0; i < name.length; i++) view.setUint16(172 + i * 2, name.charCodeAt(i));
  return bytes;
}

test('PNG reads the compressed profile description, ignoring the chunk keyword', async () => {
  const header = (await loadImages())['image/png'].slice(0, 33);
  const stream = new Blob([createProfile('Display P3')])
    .stream()
    .pipeThrough(new CompressionStream('deflate'));
  const compressed = await new Response(stream).arrayBuffer();
  const prefix = new Uint8Array([0, 0, 0, 0, 105, 67, 67, 80, 65, 0, 0]);
  new DataView(prefix.buffer).setUint32(0, 3 + compressed.byteLength);
  const png = new Blob([header, prefix, compressed, new Uint8Array(4)]);
  expect(await getImageICCProfile(png)).toEqual({name: 'Display P3', colorSpace: 'display-p3'});
  expect(await getImageICCProfile(png.slice(0, -1))).toBeNull();
  expect(
    await getImageICCProfile(new Blob([header, prefix, new Uint8Array(compressed.byteLength + 4)]))
  ).toBeNull();
});

test('JPEG reassembles numbered APP2 segments and rejects incomplete profiles', async () => {
  const profile = createProfile('Studio RGB');
  const segment = (index: number, part: Uint8Array) => [
    255,
    226,
    0,
    part.length + 16,
    ...new TextEncoder().encode('ICC_PROFILE'),
    0,
    index,
    2,
    ...part
  ];
  const first = segment(1, profile.slice(0, 100));
  const second = segment(2, profile.slice(100));
  const jpeg = (...parts: number[][]) =>
    new Uint8Array([255, 216, ...parts.flat(), 255, 217]).buffer;
  expect(await getImageICCProfile(jpeg(second, first))).toEqual({name: 'Studio RGB'});
  expect(await getImageICCProfile(jpeg(first))).toBeNull();
  expect(await getImageICCProfile(jpeg(second, second))).toBeNull();
});

test('WebP honors DataView boundaries and rejects out-of-range ICC tags', async () => {
  const profile = createProfile('Display P3');
  const bytes = new Uint8Array(1 + 20 + profile.length);
  const view = new DataView(bytes.buffer, 1);
  bytes.set(new TextEncoder().encode('RIFF    WEBPICCP'), 1);
  view.setUint32(4, view.byteLength - 8, true);
  view.setUint32(16, profile.length, true);
  bytes.set(profile, 21);
  expect(await getImageICCProfile(view)).toEqual({name: 'Display P3', colorSpace: 'display-p3'});
  view.setUint32(20 + 136, 0xffffffff);
  expect(await getImageICCProfile(view)).toBeNull();
});

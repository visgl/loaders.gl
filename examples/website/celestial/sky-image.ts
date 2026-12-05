// SPDX-License-Identifier: MIT
import {
  getHiPSTile,
  type HiPSImageSource,
  type HiPSImageMetadata
} from '@loaders.gl/scientific/hips';
import type {SkyObject} from './catalog';

/** Size of the north-up, east-left optical finder chart in display pixels. */
const WIDTH = 240;
/** Decode the eight pairs of Morton bits within a tile into JPEG column and row. */
function getSampleOffset(nested: number): number {
  let column = 0;
  let row = 0;
  for (let bit = 0; bit < 8; bit++) {
    row |= ((nested >> (2 * bit)) & 1) << bit;
    column |= ((nested >> (2 * bit + 1)) & 1) << bit;
  }
  return (row * 256 + column) * 4;
}
const SAMPLE_OFFSETS = Uint32Array.from({length: 65536}, (_, index) => getSampleOffset(index));

/** Assemble the DSS tiles intersecting a tangent plane centered on a catalog direction. */
export async function renderSkyImage(
  source: HiPSImageSource,
  metadata: HiPSImageMetadata,
  object: SkyObject,
  order: number,
  signal: AbortSignal
): Promise<Blob | null> {
  const longitude = (object.rightAscension * Math.PI) / 180;
  const latitude = (object.declination * Math.PI) / 180;
  const sineLatitude = Math.sin(latitude);
  const cosineLatitude = Math.cos(latitude);
  const planeWidth = 2 * Math.tan(((100 / 2 ** order) * Math.PI) / 360);
  const samples = new Map<number, number[]>();
  for (let row = 0; row < WIDTH; row++) {
    const north = (0.5 - (row + 0.5) / WIDTH) * planeWidth;
    for (let column = 0; column < WIDTH; column++) {
      const east = (0.5 - (column + 0.5) / WIDTH) * planeWidth;
      const horizontal = cosineLatitude - north * sineLatitude;
      const skyLongitude = longitude + Math.atan2(east, horizontal);
      const skyLatitude = Math.atan2(
        sineLatitude + north * cosineLatitude,
        Math.hypot(horizontal, east)
      );
      const finePixel = getHiPSTile(
        order + 8,
        (skyLongitude * 180) / Math.PI,
        (skyLatitude * 180) / Math.PI
      ).pixel;
      const pixel = Math.floor(finePixel / 65536);
      let offsets = samples.get(pixel);
      if (!offsets) {
        offsets = [];
        samples.set(pixel, offsets);
      }
      offsets.push((row * WIDTH + column) * 4, SAMPLE_OFFSETS[finePixel % 65536]);
    }
  }
  const output = new ImageData(WIDTH, WIDTH);
  const covered = await Promise.all(
    Array.from(samples, async ([pixel, offsets]) => {
      const blob = await source.getTile({order, pixel}, metadata, signal);
      if (!blob) return false;
      const bitmap = await createImageBitmap(blob);
      try {
        signal.throwIfAborted();
        const tile = new OffscreenCanvas(256, 256).getContext('2d')!;
        tile.drawImage(bitmap, 0, 0, 256, 256);
        const data = tile.getImageData(0, 0, 256, 256).data;
        for (let index = 0; index < offsets.length; index += 2) {
          const target = offsets[index];
          const sample = offsets[index + 1];
          output.data[target] = data[sample];
          output.data[target + 1] = data[sample + 1];
          output.data[target + 2] = data[sample + 2];
          output.data[target + 3] = data[sample + 3];
        }
        return true;
      } finally {
        bitmap.close();
      }
    })
  );
  if (!covered.some(Boolean)) return null;
  signal.throwIfAborted();
  const canvas = new OffscreenCanvas(WIDTH, WIDTH);
  canvas.getContext('2d')!.putImageData(output, 0, 0);
  return canvas.convertToBlob();
}

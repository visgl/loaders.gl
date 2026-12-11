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

/** Reproject native HEALPix tiles onto a north-up, east-left tangent plane. */
export async function composeSkyImage({
  rightAscension,
  declination,
  planeWidth,
  aspect,
  width,
  height,
  order,
  readTile,
  preview,
  onProgress,
  signal
}: {
  rightAscension: number;
  declination: number;
  planeWidth: number;
  aspect: number;
  width: number;
  height: number;
  order: number;
  /** Coarse coverage for pixels awaiting detailed tiles. */
  preview?: HTMLCanvasElement;
  /** Publish independent snapshots while tiles refine. */
  onProgress?: (image: HTMLCanvasElement) => void;
  readTile: (pixel: number) => Promise<Uint8ClampedArray | null>;
  signal: AbortSignal;
}): Promise<HTMLCanvasElement | null> {
  const longitude = (rightAscension * Math.PI) / 180;
  const latitude = (declination * Math.PI) / 180;
  const sineLatitude = Math.sin(latitude);
  const cosineLatitude = Math.cos(latitude);
  const samples = new Map<number, number[]>();
  for (let row = 0; row < height; row++) {
    const north = (0.5 - (row + 0.5) / height) * planeWidth * aspect;
    for (let column = 0; column < width; column++) {
      const east = (0.5 - (column + 0.5) / width) * planeWidth;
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
      offsets.push((row * width + column) * 4, SAMPLE_OFFSETS[finePixel % 65536]);
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  if (preview) context.drawImage(preview, 0, 0, width, height);
  const output = preview ? context.getImageData(0, 0, width, height) : new ImageData(width, height);
  let lastUpdate = 0;
  const queue = [...samples];
  let covered = false;
  await Promise.all(
    Array.from({length: 4}, async () => {
      while (queue.length) {
        signal.throwIfAborted();
        const [pixel, offsets] = queue.shift()!;
        const data = await readTile(pixel);
        signal.throwIfAborted();
        if (!data) continue;
        covered = true;
        for (let index = 0; index < offsets.length; index += 2) {
          const target = offsets[index];
          const sample = offsets[index + 1];
          output.data[target] = data[sample];
          output.data[target + 1] = data[sample + 1];
          output.data[target + 2] = data[sample + 2];
          output.data[target + 3] = data[sample + 3];
        }
        if (onProgress && performance.now() - lastUpdate > 120) {
          lastUpdate = performance.now();
          const snapshot = canvas.cloneNode(false) as HTMLCanvasElement;
          snapshot.getContext('2d')!.putImageData(output, 0, 0);
          onProgress(snapshot);
        }
      }
    })
  );
  signal.throwIfAborted();
  if (!covered) return null;
  context.putImageData(output, 0, 0);
  return canvas;
}

/** Decode a JPEG or PNG survey tile to the sampling grid. */
export async function decodeSkyTile(blob: Blob | null): Promise<Uint8ClampedArray | null> {
  if (!blob) return null;
  const bitmap = await createImageBitmap(blob);
  try {
    const context = new OffscreenCanvas(256, 256).getContext('2d')!;
    context.drawImage(bitmap, 0, 0, 256, 256);
    return context.getImageData(0, 0, 256, 256).data;
  } finally {
    bitmap.close();
  }
}

/** Assemble a DSS finder chart centered on a catalog direction. */
export async function renderSkyImage(
  source: HiPSImageSource,
  metadata: HiPSImageMetadata,
  object: SkyObject,
  order: number,
  signal: AbortSignal
): Promise<Blob | null> {
  const image = await composeSkyImage({
    rightAscension: object.rightAscension,
    declination: object.declination,
    planeWidth: 2 * Math.tan(((100 / 2 ** order) * Math.PI) / 360),
    width: WIDTH,
    height: WIDTH,
    aspect: 1,
    order,
    signal,
    readTile: async (pixel) => decodeSkyTile(await source.getTile({order, pixel}, metadata, signal))
  });
  return image ? new Promise((resolve) => image.toBlob(resolve)) : null;
}

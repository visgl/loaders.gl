// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {FITSImage} from '@loaders.gl/scientific/fits';
import type {SUVIChannel} from './suvi-files';

/** An RGBA colour with components from 0 to 255. */
export type RGBA = [number, number, number, number];

/** An RGB colour with components from 0 to 255. */
type RGB = [number, number, number];

/**
 * Colour stops of each channel, from black to white through one hue family.
 * Each stop is equal to or lighter than the stop before it in all three components.
 * Thus the relative luminance increases along the ramp, and a reader without colour vision
 * can read the image from its lightness.
 * The example made these ramps. They do not copy a published palette.
 */
const CHANNEL_STOPS: Record<SUVIChannel, RGB[]> = {
  // Green.
  '094': [
    [0, 0, 0],
    [8, 60, 24],
    [60, 160, 70],
    [170, 230, 160],
    [255, 255, 255]
  ],
  // Teal.
  '131': [
    [0, 0, 0],
    [0, 50, 64],
    [20, 140, 150],
    [140, 220, 220],
    [255, 255, 255]
  ],
  // Gold.
  '171': [
    [0, 0, 0],
    [70, 45, 0],
    [190, 140, 20],
    [245, 215, 120],
    [255, 255, 255]
  ],
  // Bronze.
  '195': [
    [0, 0, 0],
    [80, 25, 5],
    [200, 90, 30],
    [250, 180, 120],
    [255, 255, 255]
  ],
  // Blue.
  '284': [
    [0, 0, 0],
    [15, 25, 85],
    [60, 100, 200],
    [160, 190, 250],
    [255, 255, 255]
  ],
  // Red.
  '304': [
    [0, 0, 0],
    [90, 10, 5],
    [210, 60, 30],
    [255, 170, 120],
    [255, 255, 255]
  ]
};

/** Number of colours in one lookup table. Index 0 is transparent. */
const TABLE_SIZE = 256;
/** Colour of NaN (no data). */
const TRANSPARENT: RGBA = [0, 0, 0, 0];
/** Lookup tables by channel, made on first use. */
const tables = new Map<SUVIChannel, Uint8Array>();

/** Returns the RGBA lookup table of a channel. Index 0 is transparent. */
function getTable(channel: SUVIChannel): Uint8Array {
  let table = tables.get(channel);
  if (!table) {
    const stops = CHANNEL_STOPS[channel];
    table = new Uint8Array(TABLE_SIZE * 4);
    for (let index = 1; index < TABLE_SIZE; index++) {
      const position = ((index - 1) / (TABLE_SIZE - 2)) * (stops.length - 1);
      const stop = Math.min(stops.length - 2, Math.floor(position));
      const fraction = position - stop;
      for (let component = 0; component < 3; component++) {
        const from = stops[stop][component];
        const to = stops[stop + 1][component];
        table[index * 4 + component] = Math.round(from + (to - from) * fraction);
      }
      table[index * 4 + 3] = 255;
    }
    tables.set(channel, table);
  }
  return table;
}

/**
 * Converts a value to a table index on a log scale.
 * Returns 0 (transparent) for NaN, and 1 (the darkest colour) for values <= 0.
 */
function getScale(range: [number, number]): (value: number) => number {
  const low = Math.log10(range[0] > 0 ? range[0] : 1e-12);
  let high = Math.log10(range[1] > 0 ? range[1] : 1);
  if (!(high > low)) {
    high = low + 1;
  }
  const factor = (TABLE_SIZE - 2) / (high - low);
  return (value: number) => {
    if (Number.isNaN(value)) {
      return 0;
    }
    if (!(value > 0)) {
      return 1;
    }
    const step = Math.round((Math.log10(value) - low) * factor);
    return 1 + Math.max(0, Math.min(TABLE_SIZE - 2, step));
  };
}

/**
 * Returns the colour of one pixel value on a log scale.
 * @param channel SUVI channel. Each channel has its own colour map.
 * @param value Pixel value.
 * @param range Values at the dark end and at the light end of the colour map.
 * @returns RGBA colour. NaN (no data) gives transparent `[0, 0, 0, 0]`. Values <= 0 give the
 *   darkest colour of the map.
 */
export function getChannelColor(
  channel: SUVIChannel,
  value: number,
  range: [number, number]
): RGBA {
  const index = getScale(range)(value);
  if (index === 0) {
    return [...TRANSPARENT];
  }
  const table = getTable(channel);
  return [table[index * 4], table[index * 4 + 1], table[index * 4 + 2], table[index * 4 + 3]];
}

/** Returns a CSS gradient of the colour map of a channel, dark on the left. */
export function getColorRampCSS(channel: SUVIChannel): string {
  const stops = CHANNEL_STOPS[channel].map(
    ([red, green, blue]) => `rgb(${red}, ${green}, ${blue})`
  );
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

/**
 * Converts an image to colour table indices on a log scale.
 * Flips the rows, so FITS row 1 is the bottom row of the result.
 * @returns One index for each pixel. Index 0 is transparent.
 */
export function imageToColorIndices(image: FITSImage, range: [number, number]): Uint8Array {
  const [height, width] = image.shape;
  const scale = getScale(range);
  const indices = new Uint8Array(width * height);
  const data = image.data;
  const isBigInt = data instanceof BigInt64Array;
  for (let row = 0; row < height; row++) {
    const source = row * width;
    const target = (height - 1 - row) * width;
    for (let column = 0; column < width; column++) {
      const value = isBigInt
        ? Number((data as BigInt64Array)[source + column])
        : (data as Exclude<FITSImage['data'], BigInt64Array>)[source + column];
      indices[target + column] = scale(value);
    }
  }
  return indices;
}

/** Colours table indices with the colour map of a channel. */
export function colorIndicesToRGBA(
  indices: Uint8Array,
  width: number,
  height: number,
  channel: SUVIChannel
): ImageData {
  const table = getTable(channel);
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let pixel = 0; pixel < indices.length; pixel++) {
    const index = indices[pixel] * 4;
    const target = pixel * 4;
    rgba[target] = table[index];
    rgba[target + 1] = table[index + 1];
    rgba[target + 2] = table[index + 2];
    rgba[target + 3] = table[index + 3];
  }
  return new ImageData(rgba, width, height);
}

/**
 * Colours a 2D FITS image on a log scale.
 * Flips the rows, so FITS row 1 is at the bottom of the picture.
 * @param image Image from the FITS loader, in FITS row order.
 * @param channel SUVI channel. Each channel has its own colour map.
 * @param range Values at the dark end and at the light end of the colour map.
 */
export function imageToRGBA(
  image: FITSImage,
  channel: SUVIChannel,
  range: [number, number]
): ImageData {
  const [height, width] = image.shape;
  return colorIndicesToRGBA(imageToColorIndices(image, range), width, height, channel);
}

/**
 * Returns percentiles of the finite values of an array.
 * Reads an evenly spaced sample of at most `sampleSize` values, so the result is deterministic.
 * @param fractions Percentiles as fractions from 0 to 1.
 * @returns One value for each fraction, or NaN for each when no value is finite.
 */
export function getPercentiles(
  data: ArrayLike<number>,
  fractions: number[],
  sampleSize = 65536
): number[] {
  const step = Math.max(1, Math.ceil(data.length / sampleSize));
  const sample: number[] = [];
  for (let index = 0; index < data.length; index += step) {
    const value = data[index];
    if (Number.isFinite(value)) {
      sample.push(value);
    }
  }
  if (sample.length === 0) {
    return fractions.map(() => Number.NaN);
  }
  sample.sort((a, b) => a - b);
  return fractions.map(fraction => {
    const position = Math.min(1, Math.max(0, fraction)) * (sample.length - 1);
    return sample[Math.round(position)];
  });
}

/**
 * Finds the display range of one frame for a log scale: about the 1st and the 99.5th
 * percentile of the finite pixels. Bright outliers do not set the range, so the corona fades
 * smoothly.
 * When the low percentile is not positive, the low end is the 1st percentile of the positive
 * pixels, because a log scale needs a positive value.
 * @returns The range, or `[1, 10]` when no pixel is positive.
 */
export function getAutoRange(data: ArrayLike<number>): [number, number] {
  let [low, high] = getPercentiles(data, [0.01, 0.995]);
  if (!(high > 0)) {
    return [1, 10];
  }
  if (!(low > 0)) {
    const positive: number[] = [];
    const step = Math.max(1, Math.ceil(data.length / 65536));
    for (let index = 0; index < data.length; index += step) {
      if (data[index] > 0 && Number.isFinite(data[index])) {
        positive.push(data[index]);
      }
    }
    [low] = getPercentiles(positive, [0.01]);
  }
  if (!(high > low)) {
    high = low * 10;
  }
  return [low, high];
}

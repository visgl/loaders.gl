// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import type {FITSImage} from '@loaders.gl/scientific/fits';
import {
  getAutoRange,
  getChannelColor,
  getPercentiles,
  imageToRGBA
} from '../../../examples/website/suvi-sun/src/colormaps';
import {SUVI_CHANNELS} from '../../../examples/website/suvi-sun/src/suvi-files';

/** Relative luminance of an sRGB colour (WCAG 2 definition). */
function luminance([red, green, blue]: number[]): number {
  const linear = (value: number) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

test('getChannelColor gives transparent for NaN and the darkest colour for 0 and less', () => {
  for (const channel of SUVI_CHANNELS) {
    expect(getChannelColor(channel, Number.NaN, [1, 1000])).toEqual([0, 0, 0, 0]);
    const darkest = getChannelColor(channel, 1, [1, 1000]);
    expect(darkest[3]).toBe(255);
    expect(getChannelColor(channel, 0, [1, 1000])).toEqual(darkest);
    expect(getChannelColor(channel, -1, [1, 1000])).toEqual(darkest);
    expect(getChannelColor(channel, Number.NEGATIVE_INFINITY, [1, 1000])).toEqual(darkest);
  }
});

test('getChannelColor never gets darker as the value increases', () => {
  for (const channel of SUVI_CHANNELS) {
    let previous = -1;
    for (const value of [
      -5,
      0,
      ...Array.from({length: 501}, (_, step) => 10 ** (-1 + step / 100))
    ]) {
      const color = getChannelColor(channel, value, [1, 1000]);
      expect(color[3]).toBe(255);
      const current = luminance(color);
      expect(current).toBeGreaterThanOrEqual(previous);
      previous = current;
    }
    // The ramp goes from dark to light.
    expect(luminance(getChannelColor(channel, 1, [1, 1000]))).toBeLessThan(0.02);
    expect(luminance(getChannelColor(channel, 1000, [1, 1000]))).toBeGreaterThan(0.8);
  }
});

test('the channels use different colour maps', () => {
  const middles = SUVI_CHANNELS.map(channel => getChannelColor(channel, 30, [1, 1000]).join(','));
  expect(new Set(middles).size).toBe(SUVI_CHANNELS.length);
});

test('imageToRGBA puts FITS row 1 in the bottom row', () => {
  const image: FITSImage = {
    shape: [2, 2],
    // FITS row 1 (bottom): NaN and 1000. FITS row 2 (top): 1 and 1.
    data: new Float32Array([Number.NaN, 1000, 1, 1]),
    bitpix: -32,
    compressed: false
  };
  const rgba = imageToRGBA(image, '304', [1, 1000]);
  expect(rgba.width).toBe(2);
  expect(rgba.height).toBe(2);
  const alpha = (x: number, y: number) => rgba.data[(y * 2 + x) * 4 + 3];
  const red = (x: number, y: number) => rgba.data[(y * 2 + x) * 4];
  // ImageData row 0 is the top of the picture: FITS row 2.
  expect(alpha(0, 0)).toBe(255);
  expect(alpha(1, 0)).toBe(255);
  // ImageData row 1 is the bottom of the picture: FITS row 1.
  expect(alpha(0, 1)).toBe(0);
  expect(alpha(1, 1)).toBe(255);
  expect(red(1, 1)).toBeGreaterThan(red(0, 0));
});

test('getPercentiles reads percentiles of the finite values', () => {
  const data = new Float32Array(1001);
  for (let index = 0; index <= 1000; index++) {
    data[index] = index;
  }
  data[7] = Number.NaN;
  data[8] = Number.POSITIVE_INFINITY;
  const [low, middle, high] = getPercentiles(data, [0.01, 0.5, 0.995]);
  expect(low).toBe(12);
  expect(middle).toBe(501);
  expect(high).toBe(995);
  // The sample is evenly spaced, so the result does not change between calls.
  const large = Float32Array.from({length: 300000}, (_, index) => (index * 7919) % 100003);
  expect(getPercentiles(large, [0.01, 0.995])).toEqual(getPercentiles(large, [0.01, 0.995]));
  expect(getPercentiles(new Float32Array([Number.NaN]), [0.5])[0]).toBeNaN();
});

test('getAutoRange uses the 1st and 99.5th percentile, not the extremes', () => {
  const data = new Float32Array(1000);
  for (let index = 0; index < data.length; index++) {
    data[index] = index + 1;
  }
  // Outliers do not set the range.
  data[0] = 1e-6;
  data[999] = 1e9;
  const [low, high] = getAutoRange(data);
  expect(low).toBeGreaterThan(5);
  expect(low).toBeLessThan(15);
  expect(high).toBeGreaterThan(990);
  expect(high).toBeLessThan(1000);
});

test('getAutoRange keeps a positive low end when many pixels are 0 or less', () => {
  const data = new Float32Array(1000);
  for (let index = 0; index < data.length; index++) {
    data[index] = index < 400 ? -1 : index;
  }
  const [low, high] = getAutoRange(data);
  expect(low).toBeGreaterThan(0);
  expect(high).toBeGreaterThan(low);
  expect(getAutoRange(new Float32Array([Number.NaN, 0, -5]))).toEqual([1, 10]);
});

test('getAutoRange handles all-NaN and constant frames', () => {
  expect(getAutoRange(new Float32Array(100).fill(Number.NaN))).toEqual([1, 10]);
  expect(getAutoRange(new Float32Array(100).fill(5))).toEqual([5, 50]);
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterAll, afterEach, beforeAll, expect, test, vi} from 'vitest';
import React, {act} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {
  buildCompressedImageHDU,
  buildFITS,
  card
} from '../modules/scientific/test/fits/fits-builder';

// Keep the test fast and offline: no GPU device, and the layers go to this mock.
const deckMock = vi.hoisted(() => ({layers: [] as any[]}));
vi.mock('@deck.gl/react', () => ({
  DeckGL: (props: any) => {
    deckMock.layers = props.layers;
    return null;
  },
  Html: () => null
}));
import App from '../examples/website/suvi-sun/app';

beforeAll(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true));
afterAll(() => vi.unstubAllGlobals());

let root: Root | undefined;
let container: HTMLDivElement | undefined;
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

/** Builds a small synthetic SUVI-like frame: a bright disk on a dark sky. */
async function buildTestFrame(): Promise<ArrayBuffer> {
  const size = 32;
  const values = new Float32Array(size * size);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const radius = Math.hypot(column - 15.5, row - 15.5);
      values[row * size + column] = radius < 10 ? 1 + row : 0.01;
    }
  }
  const hdu = await buildCompressedImageHDU({
    width: size,
    height: size,
    values,
    cmp: 'GZIP_2',
    quantize: {mode: 'NO_DITHER', scale: 0.001, zero: 0}
  });
  const cards = [
    ...hdu.cards,
    card('CTYPE1', 'HPLN-TAN'),
    card('CTYPE2', 'HPLT-TAN'),
    card('CUNIT1', 'arcsec'),
    card('CUNIT2', 'arcsec'),
    card('CRPIX1', 16.5),
    card('CRPIX2', 16.5),
    card('CDELT1', 100.0),
    card('CDELT2', 100.0),
    card('DSUN_OBS', 1.47e11),
    card('RSUN_REF', 6.96e8),
    card('HGLT_OBS', 1.5),
    card('DATE-OBS', '2026-11-29T12:00:00.000Z'),
    card('YAW_FLIP', 0)
  ];
  return buildFITS([
    {cards: [card('SIMPLE', true), card('BITPIX', 8), card('NAXIS', 0)]},
    {cards, data: hdu.data}
  ]);
}

test('the SUVI example shows a synthetic frame without NOAA', async () => {
  const testFrame = await buildTestFrame();
  container = document.createElement('div');
  container.style.cssText = 'width: 640px; height: 480px';
  document.body.append(container);
  root = createRoot(container);
  await act(async () =>
    root!.render(
      React.createElement(App, {
        testFrames: [
          {time: new Date('2026-11-29T11:45:00Z'), data: testFrame},
          {time: new Date('2026-11-29T12:00:00Z'), data: testFrame}
        ]
      })
    )
  );

  await expect
    .poll(
      () => container!.querySelector('[data-frames-loaded]')?.getAttribute('data-frames-loaded'),
      {
        timeout: 10000
      }
    )
    .toBe('1');

  const bitmap = deckMock.layers.find(layer => layer?.id === 'suvi-image');
  expect(bitmap).toBeTruthy();
  const image = bitmap.props.image as ImageData;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d')!;
  context.putImageData(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let opaque = 0;
  for (let index = 3; index < pixels.length; index += 4) {
    if (pixels[index] > 0) opaque++;
  }
  expect(opaque).toBeGreaterThan(0);

  // Bounds in arcsec from the WCS. The image edges are at pixel 0.5 and 32.5:
  // x from (0.5 - 16.5) * 100 to (32.5 - 16.5) * 100.
  expect(bitmap.props.bounds).toEqual([
    [-1600, -1600],
    [-1600, 1600],
    [1600, 1600],
    [1600, -1600]
  ]);
  expect(deckMock.layers.some(layer => layer?.id === 'suvi-grid')).toBe(true);
  expect(container.textContent).toContain('2026-11-29 12:00 UTC');
  expect(container.textContent).toContain('Not for operational use.');
  expect(container.textContent).toContain('The Sun, last 24 hours of data');
  expect(container.textContent).toContain('Shown: 2026-11-29 11:45 UTC to 2026-11-29 12:00 UTC');
  expect(container.textContent).not.toContain('YAW_FLIP');
});

test('with ?test and no frame, the example says that the test frame is missing', async () => {
  const previousUrl = location.href;
  history.replaceState(null, '', `${location.pathname}?test`);
  try {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root!.render(React.createElement(App)));
    await expect
      .poll(() => container!.textContent)
      .toContain('No test frame. Give a testFrame prop.');
  } finally {
    history.replaceState(null, '', previousUrl);
  }
});

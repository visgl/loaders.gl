// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {
  loadBasisEncoderModule,
  loadBasisTranscoderModule
} from '../../../../src/lib/parsers/basis-module-loader';

test.each([
  ['basis_transcoder', loadBasisTranscoderModule],
  ['basis_encoder', loadBasisEncoderModule]
] as const)('starts both %s requests before awaiting either one', async (name, loadModule) => {
  const wasmBinary = new ArrayBuffer(8);
  const factory = vi.fn(async () => ({initializeBasis: vi.fn()}));
  const modules = {[`${name}.js`]: Promise.resolve(factory)};
  // Keep the getter non-enumerable so registering modules doesn't read the binary.
  const getBinary = vi.fn(() => wasmBinary);
  Object.defineProperty(modules, `${name}.wasm`, {get: getBinary});

  const pending = loadModule({modules});
  const started = getBinary.mock.calls.length;
  await pending;

  expect(started).toBe(1);
  expect(factory).toHaveBeenCalledWith({wasmBinary});
});

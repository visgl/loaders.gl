// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterEach, expect, test, vi} from 'vitest';
import {log, type Loader} from '@loaders.gl/core/loader-utils';
import {selectLoader, selectLoaderSync} from '../../../src/lib/api/select-loader';
import {registerLoaders, _unregisterLoaders} from '../../../src/lib/api/register-loaders';

afterEach(() => {
  vi.restoreAllMocks();
});

function loader(module: string, version: string): Loader {
  return {
    id: module,
    module,
    name: module,
    version,
    extensions: [module],
    mimeTypes: [],
    options: {}
  };
}

test.each([
  ['mvt', 'tiles/mvt'],
  ['las', 'pointclouds/las'],
  ['3d-tiles', 'tiles-3d/3d-tiles'],
  ['i3s', 'tiles-3d/i3s'],
  ['csv', 'tables/csv']
])('selected v4 %s loader warns about its new import', (module, replacement) => {
  const emit = vi.fn();
  const warn = vi.spyOn(log, 'warn').mockReturnValue(emit);
  const old = loader(module, '4.5.5');

  expect(selectLoaderSync('file.' + module, old)).toBe(old);
  expect(warn).toHaveBeenCalledOnce();
  expect(warn).toHaveBeenCalledWith(expect.stringContaining(`@loaders.gl/${replacement}`));
  expect(emit).toHaveBeenCalledOnce();
});

test('both selection APIs warn only once for a selected legacy version', async () => {
  const emit = vi.fn();
  const warn = vi.spyOn(log, 'warn').mockReturnValue(emit);
  const old = loader('mvt', '4.5.4');
  const modern = loader('json', '5.0.11');

  expect(selectLoaderSync('data.json', [old, modern])).toBe(modern);
  expect(warn).not.toHaveBeenCalled();

  expect(await selectLoader('tile.mvt', [old])).toBe(old);
  expect(selectLoaderSync('tile.mvt', [old])).toBe(old);
  expect(await selectLoader('tile.mvt', {...old})).toEqual(old);
  expect(warn).toHaveBeenCalledOnce();
  expect(emit).toHaveBeenCalledOnce();
});

test('modern loaders and independent custom loader versions do not warn', () => {
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());

  for (const candidate of [
    loader('mvt', '5.0.11'),
    loader('mvt', 'latest'),
    loader('custom-loader', '4.5.5')
  ]) {
    expect(selectLoaderSync('', candidate)).toBe(candidate);
  }
  expect(warn).not.toHaveBeenCalled();
});

test('registered legacy loaders warn only when chosen', () => {
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());
  const old = loader('las', '4.5.3');
  try {
    registerLoaders(old);
    expect(warn).not.toHaveBeenCalled();
    expect(selectLoaderSync('file.unknown', [], {core: {nothrow: true}})).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    expect(selectLoaderSync('file.las')).toBe(old);
    expect(warn).toHaveBeenCalledOnce();
  } finally {
    _unregisterLoaders();
  }
});

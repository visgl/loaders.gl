// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterEach, expect, test, vi} from 'vitest';
import {MemoryLog} from 'probe.gl/log';
import {parse, parseSync} from '@loaders.gl/core';
import {log, type Loader, type LoaderWithParser} from '@loaders.gl/core/loader-utils';
import {selectLoader, selectLoaderSync} from '../../../src/lib/api/select-loader';
import {registerLoaders, _unregisterLoaders} from '../../../src/lib/api/register-loaders';
import {
  getGlobalLoaderOptions,
  normalizeOptions,
  setGlobalOptions
} from '../../../src/lib/loader-utils/option-utils';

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

test.each([
  ['sync forced', selectLoaderSync, true],
  ['sync matched', selectLoaderSync, false],
  ['async forced', selectLoader, true],
  ['async matched', selectLoader, false]
] as const)('%s selection directs the warning to the operation logger', async (_, select, forced) => {
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());
  const operationLog = new MemoryLog();
  const old = loader('mvt', '4.5.2');
  const options = {core: {log: operationLog}};
  const candidates = forced ? old : [old];

  expect(await select('tile.mvt', candidates, options)).toBe(old);
  expect(await select('tile.mvt', candidates, options)).toBe(old);
  expect(operationLog.messages).toEqual([
    expect.objectContaining({
      type: 'warning',
      message: expect.stringContaining('@loaders.gl/tiles/mvt')
    })
  ]);
  expect(warn).not.toHaveBeenCalled();
});

test('null and normalized null loggers suppress but do not consume the warning', async () => {
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());
  const old = loader('las', '4.5.2');
  const silentOptions = {core: {log: null}};
  const normalizedOptions = normalizeOptions(silentOptions, old);

  expect(await selectLoader('file.las', old, silentOptions)).toBe(old);
  expect(selectLoaderSync('file.las', [old], normalizedOptions)).toBe(old);
  expect(warn).not.toHaveBeenCalled();

  expect(selectLoaderSync('file.las', old)).toBe(old);
  expect(await selectLoader('file.las', [old])).toBe(old);
  expect(warn).toHaveBeenCalledOnce();
});

test('different operation loggers retain independent warnings', () => {
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());
  const old = loader('csv', '4.5.2');
  const firstLog = new MemoryLog();
  const secondLog = new MemoryLog();

  selectLoaderSync('file.csv', old);
  selectLoaderSync('file.csv', old, {core: {log: firstLog}});
  selectLoaderSync('file.csv', old, {core: {log: secondLog}});
  selectLoaderSync('file.csv', old, {core: {log: firstLog}});
  selectLoaderSync('file.csv', old);

  expect(warn).toHaveBeenCalledOnce();
  expect(firstLog.messages).toHaveLength(1);
  expect(secondLog.messages).toHaveLength(1);
});

test('global logger is used unless operation options override it', () => {
  const previousOptions = getGlobalLoaderOptions();
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());
  const globalLog = new MemoryLog();
  const operationLog = new MemoryLog();
  const old = loader('i3s', '4.5.2');
  try {
    setGlobalOptions({core: {log: null}});
    expect(selectLoaderSync('file.i3s', old)).toBe(old);
    expect(warn).not.toHaveBeenCalled();

    setGlobalOptions({core: {log: globalLog}});
    selectLoaderSync('file.i3s', old, {core: {log: null}});
    expect(globalLog.messages).toHaveLength(0);
    selectLoaderSync('file.i3s', old);
    selectLoaderSync('file.i3s', old, {core: {log: operationLog}});
    selectLoaderSync('file.i3s', old);
    expect(globalLog.messages).toHaveLength(1);
    expect(operationLog.messages).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
  } finally {
    setGlobalOptions(previousOptions);
  }
});

test('parse and parseSync respect warning loggers without changing the parsed result', async () => {
  const warn = vi.spyOn(log, 'warn').mockReturnValue(vi.fn());
  const operationLog = new MemoryLog();
  const old: LoaderWithParser = {
    ...loader('mvt', '4.5.1'),
    parse: async buffer => buffer.byteLength,
    parseSync: buffer => buffer.byteLength
  };
  const bytes = new ArrayBuffer(3);

  expect(await parse(bytes, old, {core: {log: null, worker: false}})).toBe(3);
  expect(parseSync(bytes, old, {core: {log: operationLog}})).toBe(3);
  expect(await parse(bytes, old, {core: {log: operationLog, worker: false}})).toBe(3);
  expect(operationLog.messages).toEqual([
    expect.objectContaining({
      type: 'warning',
      message: expect.stringContaining('@loaders.gl/tiles/mvt')
    })
  ]);
  expect(warn).not.toHaveBeenCalled();
});

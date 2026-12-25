// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {MemoryLog} from 'probe.gl/log';
import {afterEach, expect, test, vi} from 'vitest';
import {NullLoader, parse} from '@loaders.gl/core';
import type {LoaderWithParser} from '@loaders.gl/core/loader-utils';
import {REMOVED_LOADER_OPTIONS} from '../../../src/lib/loader-utils/option-defaults';
import {
  getGlobalLoaderState,
  normalizeOptions,
  setGlobalOptions
} from '../../../src/lib/loader-utils/option-utils';
import {probeLog} from '../../../src/lib/loader-utils/loggers';

afterEach(() => vi.restoreAllMocks());

test('validation emits actionable scoped suggestions and deprecation warnings', () => {
  const level = probeLog.level;
  const emit = vi.fn();
  const warn = vi.spyOn(probeLog, 'warn').mockReturnValue(emit);
  const loader = {
    id: 'boundary-options',
    name: 'Boundary options',
    module: 'core',
    version: 'latest',
    extensions: ['boundary'],
    mimeTypes: [],
    options: {chunkCount: {size: 1}, 'boundary-options': {known: true}},
    deprecatedOptions: {'boundary-options': {removed: 'boundary-options.known'}}
  };
  try {
    probeLog.level = 1;
    normalizeOptions(
      {
        chunkCount: 2,
        CHUNK: 3,
        unrelated: 4,
        'boundary-options': {removed: true, unknown: true, workerUrl: 'memory-worker'},
        unrelatedScope: {allowed: true}
      },
      loader,
      [loader]
    );
    expect(warn.mock.calls.map(call => call[0])).toEqual([
      "Top level loader option 'chunkCount' not recognized. Did you mean 'boundary-options.chunkCount'?",
      "Top level loader option 'CHUNK' not recognized. Did you mean 'boundary-options.chunkCount'?",
      "Top level loader option 'unrelated' not recognized. ",
      "boundary-options loader option 'boundary-options.removed' no longer supported, use 'boundary-options.known'",
      "boundary-options loader option 'boundary-options.unknown' not recognized. "
    ]);
    expect(emit).toHaveBeenCalledTimes(5);
    warn.mockClear();
    probeLog.level = 0;
    normalizeOptions({'boundary-options': {removed: true, unknown: true}}, loader, [loader]);
    expect(warn).not.toHaveBeenCalled();
  } finally {
    probeLog.level = level;
  }
});

test.each(
  Object.entries(REMOVED_LOADER_OPTIONS)
)('removed top-level option %s warns once at log level 0 and names %s', (key, replacement) => {
  expect(probeLog.level).toBe(0);
  const log = new MemoryLog();
  // Tiles share one options object, and callers can also build a new one for each request.
  const options = {[key]: {}, core: {log}};
  normalizeOptions(options, NullLoader);
  normalizeOptions(options, NullLoader);
  normalizeOptions({...options}, NullLoader);
  expect(REMOVED_LOADER_OPTIONS, 'the replacement is not removed too').not.toHaveProperty(
    replacement
  );
  expect(log.messages.map(({type, message}) => [type, message])).toEqual([
    ['warning', `Top level loader option '${key}' no longer supported, use '${replacement}'`]
  ]);
});

test('only removed top-level options warn at log level 0', () => {
  const log = new MemoryLog();
  const warn = vi.spyOn(probeLog, 'warn');
  normalizeOptions(
    {
      core: {log, worker: false, fetch: {headers: {}}},
      signal: new AbortController().signal,
      onProgress: () => {},
      modules: {},
      unknown: true,
      null: {fetch: true}
    },
    NullLoader
  );
  expect(log.messages).toEqual([]);
  expect(warn).not.toHaveBeenCalled();
});

test('removed option warnings use the caller, global, or default logger', () => {
  const emit = vi.fn();
  const warn = vi.spyOn(probeLog, 'warn').mockReturnValue(emit);
  const state = getGlobalLoaderState();
  const {globalOptions} = state;
  const globalLog = new MemoryLog();
  try {
    normalizeOptions({worker: false}, NullLoader);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledTimes(1);
    normalizeOptions({worker: false, core: {log: null}}, NullLoader);

    setGlobalOptions({headers: {}, core: {log: globalLog}});
    expect(globalLog.messages.map(({message}) => message)).toEqual([
      "Top level loader option 'headers' no longer supported, use 'core.fetch.headers'"
    ]);
    normalizeOptions({worker: false}, NullLoader);
    expect(globalLog.messages).toHaveLength(2);

    setGlobalOptions({core: {log: null}});
    normalizeOptions({worker: false}, NullLoader);
    expect(warn).toHaveBeenCalledTimes(1);
  } finally {
    state.globalOptions = globalOptions;
  }
});

test('nested parsing does not repeat removed option warnings', async () => {
  const log = new MemoryLog();
  const loader = {
    ...NullLoader,
    id: 'nested-options',
    parse: async (data, options, context) =>
      await context?._parse(data, NullLoader, options, context)
  } as LoaderWithParser;
  const options = {headers: {authorization: 'token'}, core: {log, worker: false}};
  await parse(new ArrayBuffer(1), loader, options);
  await parse(new ArrayBuffer(1), loader, options);
  expect(log.messages.map(({message}) => message)).toEqual([
    "Top level loader option 'headers' no longer supported, use 'core.fetch.headers'"
  ]);
});

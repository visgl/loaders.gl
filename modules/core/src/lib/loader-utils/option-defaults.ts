// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {LoaderOptions} from '@loaders.gl/core/loader-utils';
import {isBrowser} from '@loaders.gl/core/loader-utils';
import {probeLog} from './loggers';

export const DEFAULT_LOADER_OPTIONS: LoaderOptions = {
  searchParams: undefined,
  core: {
    baseUrl: undefined,
    // baseUrl
    fetch: null,
    requestScheduler: undefined,
    rangeRequestScheduler: undefined,
    supportsSuffixRangeRequests: undefined,
    mimeType: undefined,
    fallbackMimeType: undefined,
    ignoreRegisteredLoaders: undefined,
    nothrow: false,
    shape: undefined,
    log: probeLog,
    useLocalLibraries: false,
    subloaders: undefined,

    CDN: 'https://unpkg.com/@loaders.gl',
    worker: true, // By default, use worker if provided by loader.
    workerThreshold: 0.1,
    workerInBatches: undefined,
    maxConcurrency: 3, // How many worker instances should be created for each loader.
    maxMobileConcurrency: 1, // How many worker instances should be created for each loader on mobile devices.
    reuseWorkers: isBrowser, // By default reuse workers in browser (Node.js refuses to terminate if browsers are running)
    _nodeWorkers: false, // By default do not support node workers
    _workerType: '', // 'test' to use locally generated workers

    batchSize: 'auto',
    batchMaxRowsPerSecond: 0,
    metadata: false, // TODO - currently only implemented for parseInBatches, adds initial metadata batch,
    transforms: []
  }
};

export const REMOVED_LOADER_OPTIONS = {
  // Removed top-level aliases
  baseUri: 'core.baseUrl',
  baseUrl: 'core.baseUrl',
  fetch: 'core.fetch',
  mimeType: 'core.mimeType',
  fallbackMimeType: 'core.fallbackMimeType',
  ignoreRegisteredLoaders: 'core.ignoreRegisteredLoaders',
  nothrow: 'core.nothrow',
  log: 'core.log',
  useLocalLibraries: 'core.useLocalLibraries',

  CDN: 'core.CDN',
  worker: 'core.worker',
  workerThreshold: 'core.workerThreshold',
  workerTransferBufferCopy: 'core.workerTransferBufferCopy',
  maxConcurrency: 'core.maxConcurrency',
  maxMobileConcurrency: 'core.maxMobileConcurrency',
  reuseWorkers: 'core.reuseWorkers',
  _nodeWorkers: 'core._nodeWorkers',
  _workerType: 'core._workerType',
  _worker: 'core._workerType',

  shape: 'core.shape',
  batchSize: 'core.batchSize',
  batchDebounceMs: '(removed; use core.batchMaxRowsPerSecond)',
  metadata: 'core.metadata',
  transforms: 'core.transforms',

  // Older deprecations
  throws: 'nothrow',
  dataType: '(no longer used)',
  uri: 'core.baseUrl',

  // Warn if fetch options are used on toplevel
  method: 'core.fetch.method',
  headers: 'core.fetch.headers',
  body: 'core.fetch.body',
  mode: 'core.fetch.mode',
  credentials: 'core.fetch.credentials',
  cache: 'core.fetch.cache',
  redirect: 'core.fetch.redirect',
  referrer: 'core.fetch.referrer',
  referrerPolicy: 'core.fetch.referrerPolicy',
  integrity: 'core.fetch.integrity',
  keepalive: 'core.fetch.keepalive',
  signal: 'core.fetch.signal'
};

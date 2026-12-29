// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {TaskRunner, preloadTasks, type InitializedTask, type TaskRunControls} from '@math.gl/tasks';
import type {WorkerObject, WorkerOptions, CallerThreadContext, WorkerJobContext} from '../../types';
import {getConfiguredWorkerURL, getCustomWorkerURL, getWorkerURL} from './get-worker-url';
import {normalizeTaskProgress, type WorkerTask, type WorkerTaskPayload} from './task-runtime';
import {getTransferList, getTransferListForWriter} from '../worker-utils/get-transfer-list';
import {isBrowser, isMobile} from '../env-utils/globals';

/** Loader processing options mapped onto public task controls. */
export type ProcessOnWorkerOptions = WorkerOptions & {
  /** Parser options to send independently of the worker routing controls. */
  parserOptions?: Record<string, unknown>;
};
/** Code preload cancellation controls; preloading does not reserve workers. */
export type PreloadWorkerOptions = Pick<TaskRunControls, 'signal'>;

/** Capacity retained weakly by a descriptor, with active-request accounting for shutdown. */
type RunnerState = {
  /** Public runtime owning execution capacity. */
  runner: TaskRunner;
  /** Queued and active loader requests. */
  requests: number;
  /** Keep idle workers reachable by destroyWorkerTasks until they expire. */
  expiry?: ReturnType<typeof setTimeout>;
};

/**
 * Retain initialized browser code between nearby tile requests. 120 s kept three MVT workers
 * across a four-view route on TVs, where 30 s let them stop between views.
 */
const IDLE_MS = 120_000;
let runners = new WeakMap<WorkerObject, RunnerState>();
const activeRunners = new Set<RunnerState>();
/** Fallback shims only for nullable legacy factories; URL tasks are owned by math.gl. */
const moduleWorkerUrls = new Map<string, string>();

/** Checks worker availability and explicit loader routing without creating a worker. */
export function canProcessOnWorker(worker: WorkerObject, options: WorkerOptions = {}): boolean {
  const supported = isBrowser ? typeof Worker !== 'undefined' : Boolean(options._nodeWorkers);
  return Boolean(
    supported &&
      options.worker &&
      (worker.worker || worker.loadWorker || getConfiguredWorkerURL(worker, options))
  );
}

/** Checks the loader and selected custom worker's stateful stream capability. */
export function canProcessOnWorkerInBatches(
  worker: WorkerObject,
  options: WorkerOptions = {}
): boolean {
  if (!canProcessOnWorker(worker, options)) return false;
  if (options.workerInBatches !== undefined) return options.workerInBatches;
  return Boolean(worker.workerInBatches && !getConfiguredWorkerURL(worker, options));
}

/**
 * Runs one loader request and closes its task handle. A pending input lets the
 * task initialize while the caller reads the data.
 */
export async function processOnWorker(
  worker: WorkerObject,
  data: any,
  options: ProcessOnWorkerOptions = {},
  context: CallerThreadContext = {},
  jobContext: WorkerJobContext = {}
): Promise<any> {
  const controller = new AbortController();
  const signal = options.signal
    ? AbortSignal.any([options.signal, controller.signal])
    : controller.signal;
  const sessionPromise = openSession(worker, {...options, signal}, context, jobContext);
  // Observe startup failure immediately, but keep input errors first as in serial parsing.
  void sessionPromise.catch(() => {});
  try {
    const input = data instanceof Promise ? await waitForInput(data, signal) : data;
    const session = await sessionPromise;
    const result = await session.handle.runTask(
      {value: input},
      {
        ...getControls(options),
        options: getParserOptions(options)
      }
    );
    return result.value;
  } catch (error) {
    controller.abort(error);
    throw error;
  } finally {
    const session = await sessionPromise.catch(() => undefined);
    await session?.close();
  }
}

/** Releases the task on cancellation even when the input producer ignores the signal. */
async function waitForInput<T>(input: Promise<T>, signal: AbortSignal): Promise<T> {
  let onAbort: () => void;
  try {
    const aborted = new Promise<never>((_resolve, reject) => {
      onAbort = () => reject(signal.reason);
      signal.addEventListener('abort', onAbort, {once: true});
      if (signal.aborted) {
        onAbort();
      }
    });
    return await Promise.race([input, aborted]);
  } finally {
    signal.removeEventListener('abort', onAbort!);
  }
}

/** Runs an entire input stream on one task handle with demand-driven backpressure. */
export async function* processOnWorkerInBatches<InputBatch = any, OutputBatch = any>(
  worker: WorkerObject,
  input: AsyncIterable<InputBatch> | Iterable<InputBatch>,
  options: ProcessOnWorkerOptions = {},
  context: CallerThreadContext = {},
  jobContext: WorkerJobContext = {}
): AsyncIterable<OutputBatch> {
  const taskInput = wrapInput(input, (options.inputOwnership ?? 'transfer') === 'transfer');
  let session: Awaited<ReturnType<typeof openSession>> | undefined;
  try {
    session = await openSession(worker, options, context, jobContext);
    for await (const result of session.handle.runTaskInBatches(taskInput, {
      ...getControls(options),
      options: getParserOptions(options)
    }))
      yield result.value;
  } finally {
    // Own the input before acquiring a worker, but never let slow cleanup hide the original failure.
    const closingInput = taskInput.return?.();
    void closingInput?.catch(() => {});
    await session?.close();
  }
}

/** Loads worker code through math.gl without retaining a parser instance or worker pool. */
export async function preloadWorker(
  worker: WorkerObject,
  options: WorkerOptions = {},
  preloadOptions: PreloadWorkerOptions = {}
): Promise<void> {
  await preloadTasks([getTask(worker, options)], {
    execution: 'worker',
    signal: preloadOptions.signal ?? options.signal
  });
}

/** Terminates loader task runners and releases their queued requests and active handles. */
export async function destroyWorkerTasks(reason?: unknown): Promise<void> {
  const previous = [...activeRunners];
  activeRunners.clear();
  for (const state of previous) clearTimeout(state.expiry);
  runners = new WeakMap();
  const previousUrls = [...moduleWorkerUrls.values()];
  moduleWorkerUrls.clear();
  try {
    await Promise.all(previous.map(state => state.runner.terminate(reason)));
  } finally {
    for (const workerUrl of previousUrls) URL.revokeObjectURL(workerUrl);
  }
}

/** Creates a task descriptor using public factories or the loaders.gl artifact URL. */
function getTask(worker: WorkerObject, options: WorkerOptions): WorkerTask {
  if (options.source || options.core?.source)
    throw new Error(
      'Inline legacy worker source is unsupported; use a TaskRunner worker URL or factory'
    );
  const create = !getCustomWorkerURL(worker, options) && isBrowser ? worker.loadWorker : undefined;
  return {
    id: `${worker.module}:${worker.id}`,
    initialize: state => state,
    worker: {
      ...(create
        ? {create: () => create() ?? createModuleWorker(getWorkerURL(worker, options))}
        : {url: resolveWorkerURL(getWorkerURL(worker, options))}),
      ...(isBrowser &&
      !create &&
      worker.workerReusable &&
      options.reuseWorkers !== false &&
      options.core?.reuseWorkers !== false
        ? {reuseVersion: worker.version}
        : {}),
      capabilities: {atomic: true, streaming: true}
    }
  };
}

/** Makes a browser worker URL absolute, so idle workers are keyed on the script they run. */
function resolveWorkerURL(url: string): string {
  const baseURL = globalThis.document?.baseURI ?? globalThis.location?.href;
  return isBrowser && baseURL ? new URL(url, baseURL).href : url;
}

/** Maps only supported lifecycle controls; parser options stay separate. */
function getControls(options: WorkerOptions): TaskRunControls {
  return {
    execution: 'worker',
    signal: options.signal,
    inputOwnership: options.inputOwnership ?? 'transfer',
    outputOwnership: options.outputOwnership ?? 'transfer',
    onProgress: options.onProgress
      ? progress => options.onProgress?.(normalizeTaskProgress(progress))
      : undefined
  };
}

/** Removes caller-only callbacks before options cross the task boundary. */
function getParserOptions(options: ProcessOnWorkerOptions): Record<string, any> {
  const {signal, onProgress, parserOptions, ...workerOptions} = options;
  return getTransferListForWriter(parserOptions ?? workerOptions);
}

/** Opens one task-owned callback channel and guarantees cleanup if initialization fails. */
async function openSession(
  worker: WorkerObject,
  options: WorkerOptions,
  context: CallerThreadContext,
  jobContext: WorkerJobContext
) {
  options.signal?.throwIfAborted();
  const task = getTask(worker, options);
  let state = runners.get(worker);
  if (!state) {
    state = {
      runner: new TaskRunner({
        workerIdleTimeoutMs: IDLE_MS,
        maxConcurrency: isMobile
          ? (options.maxMobileConcurrency ?? 1)
          : (options.maxConcurrency ?? 3)
      }),
      requests: 0
    };
    runners.set(worker, state);
  }
  const runnerState = state;
  const channel = context.process ? new MessageChannel() : undefined;
  const callbackController = new AbortController();
  let channelClosed = false;
  /** Cancels caller-thread work when the owning request is aborted. */
  const abortCallbacks = () => callbackController.abort(options.signal?.reason);
  options.signal?.addEventListener('abort', abortCallbacks, {once: true});
  /** Prevents late callback replies after the task releases its channel. */
  const closeChannel = () => {
    channelClosed = true;
    options.signal?.removeEventListener('abort', abortCallbacks);
    callbackController.abort();
    channel?.port1.close();
    channel?.port2.close();
  };
  if (channel) {
    channel.port1.onmessage = async ({data}) => {
      try {
        const value = await context.process!(
          data.input,
          data.options,
          {
            signal: callbackController.signal,
            throwIfAborted: () => callbackController.signal.throwIfAborted()
          },
          data.context
        );
        if (!channelClosed && !callbackController.signal.aborted)
          channel.port1.postMessage({identifier: data.identifier, value}, getTransferList(value));
      } catch (error) {
        if (channelClosed || callbackController.signal.aborted) return;
        channel.port1.postMessage({
          identifier: data.identifier,
          error: {
            name: error instanceof Error ? error.name : 'Error',
            message: error instanceof Error ? error.message : String(error)
          }
        });
      }
    };
    channel.port1.start();
  }
  clearTimeout(runnerState.expiry);
  runnerState.requests++;
  activeRunners.add(runnerState);
  let released = false;
  /** Releases strong shutdown ownership after the last queued or active request. */
  const releaseRunner = () => {
    if (released) return;
    released = true;
    runnerState.requests--;
    if (!runnerState.requests) {
      if (worker.workerReusable && isBrowser && activeRunners.has(runnerState)) {
        runnerState.expiry = setTimeout(() => activeRunners.delete(runnerState), IDLE_MS);
      } else {
        activeRunners.delete(runnerState);
      }
    }
  };
  let handle: InitializedTask<WorkerTask>;
  try {
    handle = await runnerState.runner.initializeTask(
      task,
      {
        context: structuredClone(jobContext),
        ...(channel ? {port: channel.port2} : {})
      },
      // The callback port is setup state, independent of the caller's payload ownership.
      {...getControls(options), inputOwnership: 'transfer'}
    );
  } catch (error) {
    releaseRunner();
    closeChannel();
    throw error;
  }
  return {
    handle,
    /** Releases the worker and callback channel on success, failure, and early stream return. */
    async close() {
      try {
        closeChannel();
        await handle.close();
      } finally {
        releaseRunner();
      }
    }
  };
}

/** Maps iterator values without hiding return() behind an async generator's blocked next(). */
function wrapInput<Input>(
  input: Iterable<Input> | AsyncIterable<Input>,
  transfer: boolean
): AsyncIterableIterator<WorkerTaskPayload> {
  const iterator =
    Symbol.asyncIterator in input ? input[Symbol.asyncIterator]() : input[Symbol.iterator]();
  let inputClosed = false;
  return {
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      if (inputClosed) return {done: true as const, value: undefined};
      const next = await iterator.next();
      if (next.done || inputClosed) {
        inputClosed = true;
        return {done: true as const, value: undefined};
      }
      return {
        done: false as const,
        value: {value: transfer ? isolateSlicedBinaryView(next.value) : next.value}
      };
    },
    async return() {
      if (!inputClosed) {
        inputClosed = true;
        await iterator.return?.();
      }
      return {done: true as const, value: undefined};
    }
  };
}

/** Copies a subview before transfer so sibling input fragments retain their backing buffer. */
function isolateSlicedBinaryView(input: unknown): unknown {
  if (!ArrayBuffer.isView(input) || input.byteLength === input.buffer.byteLength) {
    return input;
  }
  const bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength).slice();
  if (input instanceof Uint8Array) return bytes;
  const View = input.constructor as new (buffer: ArrayBuffer) => ArrayBufferView;
  return new View(bytes.buffer);
}

/** Imports cross-origin entrypoints through a same-origin module shim without evaluating fetched source. */
function createModuleWorker(url: string): Worker {
  const resolved = new URL(url, globalThis.document?.baseURI ?? globalThis.location.href);
  let workerUrl = resolved.href;
  if (/^https?:$/.test(resolved.protocol) && resolved.origin !== globalThis.location.origin) {
    let shimUrl = moduleWorkerUrls.get(resolved.href);
    if (!shimUrl) {
      shimUrl = URL.createObjectURL(
        new Blob([`import ${JSON.stringify(resolved.href)};`], {type: 'application/javascript'})
      );
      moduleWorkerUrls.set(resolved.href, shimUrl);
    }
    workerUrl = shimUrl;
  }
  return new Worker(workerUrl, {type: 'module'});
}

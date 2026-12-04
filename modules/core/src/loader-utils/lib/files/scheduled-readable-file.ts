// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  RangeRequestScheduler,
  type RangeRequestSchedulerProps
} from '../request-utils/range-request-scheduler';
import {waitForPromiseWithSignal} from '../request-utils/abort-utils';
import type {ReadableFile, Stat} from './file';

/** Options for scheduling reads against one underlying file. */
export type ScheduledReadableFileOptions = {
  /** Shared scheduler. Closing the wrapper does not finalize it. */
  scheduler?: RangeRequestScheduler;
  /** Options for a private scheduler when no shared scheduler is supplied. */
  schedulerProps?: RangeRequestSchedulerProps;
};

/** Adds range coalescing and concurrency limits to a random-access file. Owns the file. */
export class ScheduledReadableFile implements ReadableFile {
  /** Underlying file used for exact reads and file metadata. */
  readonly file: ReadableFile;
  /** Scheduler used for logical reads through this wrapper. */
  readonly scheduler: RangeRequestScheduler;
  /** Keeps reads isolated even when multiple wrappers use the same URL. */
  private readonly isolationKey = {};
  /** Cancels only requests owned by this wrapper. */
  private readonly controller = new AbortController();
  /** Shares closure across callers. */
  private closePromise?: Promise<void>;

  /** Wraps a file and creates a private scheduler unless a shared one is supplied. */
  constructor(file: ReadableFile, options: ScheduledReadableFileOptions = {}) {
    this.file = file;
    this.scheduler =
      options.scheduler ??
      new RangeRequestScheduler({
        coalesceDelayMs: 0,
        ...options.schedulerProps
      });
  }

  /** Underlying file handle. */
  get handle(): unknown {
    return this.file.handle;
  }

  /** Underlying file URL. */
  get url(): string {
    return this.file.url;
  }

  /** Current file length in bytes, when known. */
  get size(): number {
    return this.file.size;
  }

  /** Current file length as a bigint, when known. */
  get bigsize(): bigint {
    return this.file.bigsize;
  }

  /** Returns file metadata, delegating to the underlying file when available. */
  async stat(): Promise<Stat> {
    this.controller.signal.throwIfAborted();
    return this.file.stat?.() ?? {size: this.size, bigsize: this.bigsize, isDirectory: false};
  }

  /** Schedules a read and returns a standalone buffer for the requested slice. */
  async read(offset: number | bigint = 0, length = 0, signal?: AbortSignal): Promise<ArrayBuffer> {
    const readSignal = signal
      ? AbortSignal.any([signal, this.controller.signal])
      : this.controller.signal;
    readSignal.throwIfAborted();
    const start = Number(offset);
    const size =
      this.bigsize > 0n
        ? this.bigsize
        : this.file.stat
          ? (await waitForPromiseWithSignal(this.file.stat(), readSignal)).bigsize
          : undefined;
    if (size !== undefined && start + length > Number(size)) {
      throw new Error('Byte range extends beyond the end of the file');
    }
    return this.scheduler.scheduleRequest({
      sourceId: this.url,
      isolationKey: this.isolationKey,
      offset: start,
      length,
      signal: readSignal,
      fetchRange: this.readRange
    });
  }

  /** Stable transport callback for coalesced requests owned by this wrapper. */
  private readonly readRange = (offset: number, length: number, signal?: AbortSignal) =>
    this.file.read(offset, length, signal);

  /** Cancels this wrapper's reads and closes the underlying file once. */
  close(): Promise<void> {
    this.controller.abort();
    this.closePromise ??= this.file.close();
    return this.closePromise;
  }
}

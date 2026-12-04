// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {ReadableFile, Stat, HttpFileTelemetry} from '@loaders.gl/core/loader-utils';
import {
  HttpFile,
  RangeRequestCache,
  RangeRequestScheduler,
  ScheduledReadableFile
} from '@loaders.gl/core/loader-utils';
import type {ParquetObjectVersion, ParquetRangeRequestOptions} from '../../parquet-source-types';

/** Length of the Parquet magic header read when a file opens. */
const PARQUET_HEADER_BYTES = 4;

/**
 * Bytes speculatively read from the end of a file when it opens. The value fits with the header in
 * the 64 KiB range cache and covers the trailer and most small footers. Files smaller than twice
 * this value are not prefetched.
 */
const PARQUET_TAIL_PREFETCH_BYTES = 32_768;

/** Fetch signature used by the range file. */
type FetchLike = (url: string, options?: RequestInit) => Promise<Response>;

type ParquetRangeFileOptions = {
  /** Fetch implementation used for every HTTP range. */
  fetch: FetchLike;
  /** Headers forwarded to every HTTP range. */
  headers?: HeadersInit;
  /** Range coalescing and diagnostics configuration. */
  rangeRequests?: ParquetRangeRequestOptions;
  /** Tail bytes prefetched at open. */
  footerPrefetchBytes?: number;
  /** Receives source-local transport telemetry deltas. */
  onTelemetry?: (event: ParquetRangeTelemetryEvent) => void;
  /** Known object length. With `objectVersion` it avoids the opening probe. */
  byteLength?: number;
  /** Known object validators; every response is checked against them. */
  objectVersion?: ParquetObjectVersion;
  /**
   * Whether the caller supplied the footer that byte offsets were planned from. When set, the
   * header is not prefetched and identity mismatches are reported as a stale footer.
   */
  suppliedFooter?: boolean;
};

type ParquetRangeTelemetryEvent = {
  /** Transport operation that produced this event. */
  type: 'range-request' | 'cache-hit';
  /** Number of transport requests contributed by this event. */
  rangeRequestCount?: number;
  /** Number of transport bytes requested by this event. */
  requestedBytes?: number;
  /** Number of response bytes downloaded by this event. */
  downloadedBytes?: number;
  /** Number of cache hits contributed by this event. */
  cacheHits?: number;
  /** Network duration contributed by this event. */
  networkDurationMs?: number;
  /** Number of failed requests contributed by this event. */
  failedRangeRequestCount?: number;
  /** Number of aborted requests contributed by this event. */
  abortedRangeRequestCount?: number;
  /** Error associated with a failed range request. */
  error?: unknown;
};

/** Cached Parquet file adapter; Core owns HTTP headers, validation and scheduling. */
export class ParquetRangeFile implements ReadableFile {
  /** URL used as the file handle. */
  readonly handle: string;
  /** Remote object URL. */
  readonly url: string;
  /** Core transport, including CORS-hidden Content-Range fallback. */
  private readonly file: HttpFile;
  /** Whether the remote host supports suffix ranges. */
  private readonly supportsSuffixRanges: boolean;
  /** Tail prefetch byte budget. */
  private readonly footerPrefetchBytes: number;
  /** Start of prefetched tail bytes, when available. */
  private tailOffset?: number;
  /** Scheduler-backed reader used for normal range access. */
  private readonly scheduledFile: ScheduledReadableFile;
  /** Bounded cache for repeated metadata and small reads. */
  private readonly cache: RangeRequestCache;
  /** Persistent signal aborting both discovery and reads when closed. */
  private readonly closeController = new AbortController();
  /** Source-local telemetry sink. */
  private readonly onTelemetry?: (event: ParquetRangeTelemetryEvent) => void;
  /** Last reported counters, shared across concurrent reads to avoid double counting. */
  private reportedTelemetry: HttpFileTelemetry;
  /** Whether the adapter has been closed. */
  private closed = false;
  /** Whether reads are planned from a caller-supplied footer. */
  private readonly suppliedFooter: boolean;

  /** Creates a lazy file using Core's response-side consistency checks. */
  constructor(url: string, options: ParquetRangeFileOptions) {
    this.handle = url;
    this.url = url;
    this.onTelemetry = options.onTelemetry;
    this.suppliedFooter = Boolean(options.suppliedFooter);
    this.supportsSuffixRanges = options.rangeRequests?.supportsSuffixRanges ?? false;
    this.footerPrefetchBytes = options.footerPrefetchBytes ?? PARQUET_TAIL_PREFETCH_BYTES;
    if (
      !Number.isSafeInteger(this.footerPrefetchBytes) ||
      this.footerPrefetchBytes < 0 ||
      this.footerPrefetchBytes > Number.MAX_SAFE_INTEGER - PARQUET_HEADER_BYTES
    ) {
      throw new Error('Parquet footerPrefetchBytes must be a non-negative safe byte budget');
    }
    // Do not add format-specific conditional headers: they can force a failing
    // CORS preflight. HttpFile validates visible response validators and preserves
    // explicit caller headers.
    this.file = new HttpFile(url, {
      fetch: this.suppliedFooter
        ? async (url, init) => {
            const response = await options.fetch(url, init);
            if (response.status === 206 && !response.headers.has('Content-Range')) {
              const version = this.file.getIdentitySnapshot() ?? options.objectVersion;
              if (version?.lastModified && !version.etag) {
                await response.body?.cancel().catch(() => {});
                throw new Error(
                  'Cannot verify supplied Parquet footer: Last-Modified alone requires a visible Content-Range to check object length'
                );
              }
            }
            return response;
          }
        : options.fetch,
      byteLength: options.byteLength,
      etag: options.objectVersion?.etag,
      lastModified: options.objectVersion?.lastModified,
      consistency:
        this.suppliedFooter && (options.objectVersion?.etag || options.objectVersion?.lastModified)
          ? 'strict'
          : undefined,
      onTelemetry: (counters, error) => this.reportTelemetry(counters, error),
      fetchOptions: {headers: options.headers, signal: this.closeController.signal}
    });
    this.scheduledFile = new ScheduledReadableFile(this.file, {
      scheduler: RangeRequestScheduler.from(options.rangeRequests?.scheduler, {
        coalesceMaxGapBytes: 0
      })
    });
    this.reportedTelemetry = this.file.getTelemetry();
    this.cache = new RangeRequestCache({
      maxBytes: Math.max(65_536, this.footerPrefetchBytes + PARQUET_HEADER_BYTES),
      onEvent: event => {
        if (event.type === 'hit') this.onTelemetry?.({type: 'cache-hit', cacheHits: 1});
      }
    });
  }

  /** Total remote object size after opening. */
  get size(): number {
    return this.file.size;
  }
  /** Total remote object size as a bigint. */
  get bigsize(): bigint {
    return this.file.bigsize;
  }
  /** Validators pinned by Core during discovery. */
  get objectVersion(): ParquetObjectVersion {
    const identity = this.file.getIdentitySnapshot();
    return {etag: identity?.etag, lastModified: identity?.lastModified};
  }

  /** Opens with a header read, or a suffix read when the caller opts into it. */
  async open(signal?: AbortSignal): Promise<this> {
    this.assertOpen();
    try {
      if (this.suppliedFooter) {
        await this.file.open(signal);
      } else if (this.supportsSuffixRanges && this.footerPrefetchBytes > 0) {
        const tail = await this.scheduleOpeningRange(undefined, this.footerPrefetchBytes, signal);
        this.cacheTail(tail);
        const header =
          this.tailOffset === 0
            ? tail.slice(0, PARQUET_HEADER_BYTES)
            : await this.scheduleOpeningRange(0, PARQUET_HEADER_BYTES, signal);
        this.cache.set(this.url, 0, header);
      } else {
        const header = await this.scheduleOpeningRange(0, PARQUET_HEADER_BYTES, signal);
        this.cache.set(this.url, 0, header);
        if (this.footerPrefetchBytes > 0 && this.size / 2 >= this.footerPrefetchBytes) {
          this.cacheTail(
            await this.scheduleOpeningRange(
              this.size - this.footerPrefetchBytes,
              this.footerPrefetchBytes,
              signal
            )
          );
        }
      }
      return this;
    } catch (error) {
      throw this.getStaleFooterError(error);
    } finally {
      this.reportTelemetry();
    }
  }

  /** Schedules an exact startup read without requiring a separate size probe. */
  private scheduleOpeningRange(
    offset: number | undefined,
    length: number,
    signal?: AbortSignal
  ): Promise<ArrayBuffer> {
    return this.scheduledFile.scheduler.scheduleRequest({
      sourceId: this.url,
      // Startup reads remain exact and a suffix range has no known absolute offset yet.
      isolationKey: {},
      offset: offset ?? 0,
      length,
      signal: signal
        ? AbortSignal.any([signal, this.closeController.signal])
        : this.closeController.signal,
      fetchRange: async (_offset, count, transportSignal) => {
        if (offset !== undefined) {
          return this.file.read(offset, count, transportSignal);
        }
        const arrayBuffer = await this.file.readSuffix(count, transportSignal);
        // A short suffix contains the entire object and is a valid range from zero.
        return {arrayBuffer, sourceByteLength: this.file.size};
      }
    });
  }

  /** Retains an exact tail range for trailer and footer reads. */
  private cacheTail(tail: ArrayBuffer): void {
    this.tailOffset = this.size - tail.byteLength;
    this.cache.set(this.url, this.tailOffset, tail);
  }

  /** Reads through the cache while Core coalesces and validates transport reads. */
  async read(
    start: number | bigint = 0,
    length: number = this.size - Number(start),
    signal?: AbortSignal
  ): Promise<ArrayBuffer> {
    this.assertOpen();
    const offset = Number(start);
    if (
      !Number.isSafeInteger(offset) ||
      !Number.isSafeInteger(length) ||
      offset < 0 ||
      length < 0 ||
      offset + length > this.size
    ) {
      throw new Error('Parquet byte range exceeds the object length or is invalid');
    }
    try {
      if (
        this.tailOffset !== undefined &&
        offset < this.tailOffset &&
        offset + length > this.tailOffset
      ) {
        const prefixLength = this.tailOffset - offset;
        const tail = await this.cache.get(this.url, this.tailOffset, length - prefixLength, signal);
        if (tail) {
          const prefix = await this.read(offset, prefixLength, signal);
          const result = new Uint8Array(length);
          result.set(new Uint8Array(prefix));
          result.set(new Uint8Array(tail), prefixLength);
          return result.buffer;
        }
      }
      return await this.cache.read({
        sourceId: this.url,
        offset,
        length,
        signal,
        fetchRange: (rangeOffset, rangeLength, cacheSignal) =>
          this.scheduledFile.read(rangeOffset, rangeLength, cacheSignal)
      });
    } catch (error) {
      throw this.getStaleFooterError(error);
    } finally {
      this.reportTelemetry();
    }
  }

  /** Returns pinned file information. */
  async stat(): Promise<Stat> {
    this.assertOpen();
    return this.file.stat();
  }

  /** Aborts active HTTP work and clears cached data. */
  async close(): Promise<void> {
    if (!this.closed) {
      this.closed = true;
      this.closeController.abort();
      this.cache.clear();
      await this.scheduledFile.close();
    }
  }

  /** Reports cumulative Core counters as non-overlapping source-local deltas. */
  private reportTelemetry(current = this.file.getTelemetry(), error?: unknown): void {
    const previous = this.reportedTelemetry;
    this.reportedTelemetry = current;
    if (
      Object.keys(current).every(
        key => current[key as keyof HttpFileTelemetry] === previous[key as keyof HttpFileTelemetry]
      )
    )
      return;
    this.onTelemetry?.({
      type: 'range-request',
      error,
      rangeRequestCount: current.requestCount - previous.requestCount,
      requestedBytes: current.requestedBytes - previous.requestedBytes,
      downloadedBytes: current.downloadedBytes - previous.downloadedBytes,
      networkDurationMs: current.networkTimeMs - previous.networkTimeMs,
      failedRangeRequestCount:
        current.errorCount + current.abortCount - previous.errorCount - previous.abortCount,
      abortedRangeRequestCount: current.abortCount - previous.abortCount
    });
  }

  /** Explains identity mismatches against a supplied footer as a stale footer. */
  private getStaleFooterError(error: unknown): unknown {
    if (
      this.suppliedFooter &&
      error instanceof Error &&
      /HTTP file (length|ETag|Last-Modified value) changed|HTTP byte-range response is missing the pinned|expected 206, received 416/.test(
        error.message
      )
    ) {
      return new Error(
        `Parquet object does not match the supplied footer (stale footer?): ${error.message}`,
        {cause: error}
      );
    }
    return error;
  }

  /** Rejects operations after close, including cache hits. */
  private assertOpen(): void {
    if (this.closed) throw new Error('Parquet source is closed');
  }
}

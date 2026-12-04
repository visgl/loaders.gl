// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import {Stats} from 'probe.gl/stats';

import {Scheduler} from './scheduler';

/** Typed snapshot of the byte-range scheduler counters stored in a probe.gl `Stats` object. */
export type RangeStats = {
  /** Number of caller-requested byte ranges. */
  logicalRanges: number;
  /** Number of queue flushes that produced at least one transport request. */
  rangeBatches: number;
  /** Number of merged byte ranges requested from the transport. */
  transportRanges: number;
  /** Number of merged byte ranges that completed successfully. */
  completedTransportRanges: number;
  /** Number of logical ranges eliminated by coalescing. */
  coalescedRanges: number;
  /** Number of bytes requested by callers before coalescing. */
  requestedBytes: number;
  /** Number of bytes requested from the transport after coalescing and expansion. */
  transportBytes: number;
  /** Number of bytes read from transport responses. */
  responseBytes: number;
  /** Aggregate time spent awaiting transport requests, in milliseconds. */
  networkTimeMs: number;
  /** Number of transport-requested bytes that were not part of logical caller requests. */
  overfetchBytes: number;
  /** Number of transport ranges that failed. */
  failedTransportRanges: number;
  /** Number of logical byte ranges aborted before completion. */
  abortedLogicalRanges: number;
  /** Number of transport responses that returned a full-object fallback. */
  fullResponseFallbacks: number;
};

/** Options for the byte-range request scheduler. */
export type RangeRequestSchedulerProps = {
  /** Fixed window from the first queued range; later arrivals and completions do not extend it. */
  coalesceDelayMs?: number;
  /** Maximum byte gap that can be over-fetched when expanding one range to include the next request. */
  coalesceMaxGapBytes?: number;
  /** Maximum total byte length of one merged range request. */
  coalesceMaxBytes?: number;
  /** Optional scheduler for sharing network slots with general request tasks. */
  requestScheduler?: Scheduler;
  /** Maximum simultaneous transports; defaults to six. */
  maxConcurrency?: number;
  /** Maximum unsettled logical requests; defaults to 4096. */
  maxQueueSize?: number;
  /** Maximum individual logical range length; defaults to 64 MiB. */
  maxRangeBytes?: number;
  /** Lifetime budget for merged transport spans, including gaps and failed/canceled reads; default MAX_SAFE_INTEGER. */
  maxTotalBytes?: number;
  /** Optional probe.gl Stats object that receives range batching counters. */
  stats?: Stats;
  /** Optional event callback for range batching diagnostics. */
  onEvent?: (event: RangeRequestEvent) => void;
};

/** A shared range scheduler or options for creating a private one. */
export type RangeRequestSchedulerOptions = RangeRequestScheduler | RangeRequestSchedulerProps;

/** One logical byte-range request handled by `RangeRequestScheduler.scheduleRequest()`. */
export type RangeRequest = {
  /** Stable identifier for the remote byte-range-addressable resource. */
  sourceId: string;
  /** Start byte offset. */
  offset: number;
  /** Number of bytes to read. */
  length: number;
  /** Optional caller abort signal. */
  signal?: AbortSignal;
  /** Requests only coalesce when this key is identical. Defaults to the shared source identifier. */
  isolationKey?: unknown;
  /** Fetches bytes for this source. */
  fetchRange: (
    offset: number,
    length: number,
    signal?: AbortSignal
  ) => Promise<ArrayBuffer | RangeRequestTransportResult>;
};

/** HTTP byte-range request handled by `RangeRequestScheduler.fetch()`. */
export type RangeFetchRequest = {
  /** URL of the remote byte-range-addressable resource. */
  url: string;
  /** Optional stable identifier for the remote resource; defaults to `url`. */
  sourceId?: string;
  /** Start byte offset. */
  offset: number;
  /** Number of bytes to read. */
  length: number;
  /** Optional caller abort signal. */
  signal?: AbortSignal;
  /** Requests only coalesce when this key is identical. Omit it to isolate this fetch call. */
  isolationKey?: unknown;
  /** Optional fetch implementation for tests or host environments. */
  fetch?: (url: string, options?: RequestInit) => Promise<Response>;
  /** Optional fetch options merged into the transport request. */
  fetchOptions?: RequestInit;
};

/** Transport result plus diagnostics for one merged byte-range request. */
export type RangeRequestTransportResult = {
  /** Bytes returned by the transport. */
  arrayBuffer: ArrayBuffer;
  /** HTTP status code or transport-specific equivalent. */
  status?: number;
  /** Total source length, when known. Used to validate a response clamped at end of file. */
  sourceByteLength?: number;
  /** Number of response bytes read from the transport before slicing. */
  transportBytes?: number;
  /** Time spent awaiting this transport request, in milliseconds. */
  networkTimeMs?: number;
  /** True when the transport returned the complete object and the requested range was sliced locally. */
  fullResponse?: boolean;
};

/** Diagnostic event emitted by the byte-range request scheduler. */
export type RangeRequestEvent = {
  /** Event type. */
  type: 'queued' | 'batch' | 'request' | 'response' | 'error' | 'abort';
  /** Stable identifier for the remote byte-range-addressable resource. */
  sourceId?: string;
  /** Start byte offset of a merged transport request. */
  offset?: number;
  /** Byte length of a merged transport request. */
  length?: number;
  /** Number of caller requests in a batch or merged request. */
  logicalRequestCount?: number;
  /** Number of merged transport requests created for a batch. */
  transportRequestCount?: number;
  /** Sum of caller-requested bytes. */
  logicalBytes?: number;
  /** Bytes requested from the transport after merging and expansion. */
  transportBytes?: number;
  /** Bytes returned by the transport before slicing. */
  responseBytes?: number;
  /** Time spent awaiting the transport request, in milliseconds. */
  networkTimeMs?: number;
  /** Bytes fetched only to bridge nearby requested ranges. */
  overfetchBytes?: number;
  /** HTTP status code or transport-specific equivalent. */
  status?: number;
  /** True when the transport returned the complete object and a requested range was sliced locally. */
  fullResponse?: boolean;
  /** Error thrown by one merged transport request. */
  error?: unknown;
};

type PendingRequest = RangeRequest & {
  resolve: (arrayBuffer: ArrayBuffer) => void;
  reject: (error: unknown) => void;
  settled: boolean;
  abortListener?: () => void;
  onAbort?: () => void;
};

type MergedRequest = {
  sourceId: string;
  isolationKey: unknown;
  offset: number;
  endOffset: number;
  fetchRange: RangeRequest['fetchRange'];
  requests: PendingRequest[];
};

/** probe.gl `Stats` counter names used for typed range scheduler snapshots. */
const RANGE_STATS_KEYS: Record<keyof RangeStats, string> = {
  logicalRanges: 'Logical Range Requests',
  rangeBatches: 'Range Request Batches',
  transportRanges: 'Transport Ranges Created',
  completedTransportRanges: 'Range Transport Requests Completed',
  coalescedRanges: 'Coalesced Logical Ranges',
  requestedBytes: 'Logical Range Request Bytes',
  transportBytes: 'Range Transport Bytes Requested',
  responseBytes: 'Range Response Bytes',
  networkTimeMs: 'Range Network Time',
  overfetchBytes: 'Range Overfetch Bytes',
  failedTransportRanges: 'Range Transport Requests Failed',
  abortedLogicalRanges: 'Aborted Logical Range Requests',
  fullResponseFallbacks: 'Full Response Fallbacks'
};

const DEFAULT_PROPS: Required<Omit<RangeRequestSchedulerProps, 'requestScheduler'>> = {
  coalesceDelayMs: 0,
  coalesceMaxGapBytes: 65536,
  coalesceMaxBytes: 8388608,
  maxConcurrency: 6,
  maxQueueSize: 4096,
  maxRangeBytes: 64 * 1024 * 1024,
  maxTotalBytes: Number.MAX_SAFE_INTEGER,
  stats: createRangeStats('range-request-scheduler-default'),
  onEvent: () => {}
};

/**
 * Coalesces nearby byte range requests and carves the merged response back
 * into the originally requested byte ranges.
 */
export class RangeRequestScheduler extends Scheduler {
  /** Runtime scheduler configuration with defaults filled in. */
  readonly props: Required<
    Omit<RangeRequestSchedulerProps, 'stats' | 'onEvent' | 'requestScheduler'>
  >;
  /** Runtime counters for range batching and transport behavior. */
  readonly stats: Stats;
  /** Optional event callback for range batching diagnostics. */
  readonly onEvent?: (event: RangeRequestEvent) => void;

  private pendingRequests: PendingRequest[] = [];
  /** Merged transports waiting for a concurrency slot. */
  private transportQueue: MergedRequest[] = [];
  /** Number of active transports. */
  private activeTransports = 0;
  /** Bytes reserved by started transports; failures and cancellation do not refund this budget. */
  private reservedTransportBytes = 0;
  /** Number of unsettled logical requests. */
  private queuedRequests = 0;
  /** Unsettled requests retained until completion or disposal. */
  private logicalRequests = new Set<PendingRequest>();
  /** Controllers for transports owned by this scheduler. */
  private transportControllers = new Set<AbortController>();
  /** Cancels ordinary tasks owned by this instance when it is finalized. */
  private readonly taskLifetime = new AbortController();
  /** Disposal prevents further enqueueing. */
  private finalized = false;
  /** Pending batch window, independent of in-flight transport requests. */
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  /** Reuses a caller-owned scheduler or creates one with optional source defaults. */
  static from(
    scheduler?: RangeRequestSchedulerOptions,
    defaults?: RangeRequestSchedulerProps
  ): RangeRequestScheduler {
    return scheduler instanceof RangeRequestScheduler
      ? scheduler
      : new RangeRequestScheduler({...defaults, ...scheduler});
  }

  /** Creates a scheduler for one group of byte-range-addressable resources. */
  constructor(props: RangeRequestSchedulerProps = {}) {
    const options = {
      coalesceDelayMs: props.coalesceDelayMs ?? DEFAULT_PROPS.coalesceDelayMs,
      coalesceMaxGapBytes: props.coalesceMaxGapBytes ?? DEFAULT_PROPS.coalesceMaxGapBytes,
      coalesceMaxBytes: props.coalesceMaxBytes ?? DEFAULT_PROPS.coalesceMaxBytes,
      maxConcurrency: props.maxConcurrency ?? 6,
      maxQueueSize: props.maxQueueSize ?? 4096,
      maxRangeBytes: props.maxRangeBytes ?? 64 * 1024 * 1024,
      maxTotalBytes: props.maxTotalBytes ?? DEFAULT_PROPS.maxTotalBytes
    };
    super(options, props.requestScheduler);
    this.props = options;
    for (const value of [
      this.props.maxConcurrency,
      this.props.maxQueueSize,
      this.props.maxRangeBytes,
      this.props.maxTotalBytes
    ]) {
      if (!Number.isSafeInteger(value) || value <= 0)
        throw new Error('Range scheduler limits must be positive integers');
    }
    this.stats = props.stats || createRangeStats('range-request-scheduler');
    this.onEvent = props.onEvent;
    initializeStats(this.stats);
  }

  /** Runs an ordinary task through the shared slots for this range scheduler. */
  override scheduleTask<ResultT>(
    task: (signal?: AbortSignal) => Promise<ResultT>,
    signal?: AbortSignal
  ): Promise<ResultT> {
    if (this.finalized) return Promise.reject(new Error('Range scheduler is finalized'));
    const taskSignal = signal
      ? AbortSignal.any([signal, this.taskLifetime.signal])
      : this.taskLifetime.signal;
    return super.scheduleTask(task, taskSignal);
  }

  /**
   * Enqueues one byte range request and resolves with the exact requested byte slice.
   */
  scheduleRequest(request: RangeRequest): Promise<ArrayBuffer> {
    if (this.finalized) return Promise.reject(new Error('Range scheduler is finalized'));
    if (
      !Number.isSafeInteger(request.offset) ||
      request.offset < 0 ||
      !Number.isSafeInteger(request.length) ||
      request.length > this.props.maxRangeBytes ||
      !Number.isSafeInteger(request.offset + request.length)
    )
      return Promise.reject(new Error('Invalid or oversized byte range'));
    if (this.queuedRequests >= this.props.maxQueueSize)
      return Promise.reject(new Error('Range scheduler queue limit exceeded'));
    if (request.length < 0) {
      return Promise.reject(new Error('Byte range length cannot be negative'));
    }

    if (request.signal?.aborted) {
      return Promise.reject(request.signal.reason ?? createAbortError());
    }

    if (request.length === 0) {
      return Promise.resolve(new ArrayBuffer(0));
    }

    this.queuedRequests++;
    let pendingRequest: PendingRequest;
    const promise = new Promise<ArrayBuffer>((resolve, reject) => {
      pendingRequest = {...request, resolve, reject, settled: false};
      this.logicalRequests.add(pendingRequest);
      if (request.signal) {
        pendingRequest.abortListener = () => {
          this.abortRequest(pendingRequest);
          pendingRequest.onAbort?.();
        };
        request.signal.addEventListener('abort', pendingRequest.abortListener, {once: true});
      }
      this.pendingRequests.push(pendingRequest);
    });

    this.trackEvent({
      type: 'queued',
      sourceId: request.sourceId,
      offset: request.offset,
      length: request.length,
      logicalRequestCount: 1,
      logicalBytes: request.length
    });

    this.scheduleFlush();
    return promise.finally(() => {
      if (pendingRequest.abortListener)
        request.signal?.removeEventListener('abort', pendingRequest.abortListener);
      this.queuedRequests--;
      this.logicalRequests.delete(pendingRequest);
    });
  }

  /**
   * Enqueues one HTTP byte-range request and resolves with the exact requested byte slice.
   */
  fetch(request: RangeFetchRequest): Promise<ArrayBuffer> {
    const fetchFunction = request.fetch || globalThis.fetch;
    return this.scheduleRequest({
      sourceId: request.sourceId || request.url,
      offset: request.offset,
      length: request.length,
      signal: request.signal,
      // Different fetch calls may carry different credentials or transport implementations.
      // Sharing is therefore opt-in through an explicit common isolation key.
      isolationKey: request.isolationKey ?? {},
      fetchRange: (offset, length, signal) =>
        fetchHttpRange({
          url: request.url,
          offset,
          length,
          signal,
          fetch: fetchFunction,
          fetchOptions: request.fetchOptions
        })
    });
  }

  /** Immediately starts loading the currently queued requests. */
  flush(): void {
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    const pendingRequests = this.pendingRequests;
    this.pendingRequests = [];

    const activeRequests = pendingRequests.filter(request => {
      if (request.settled || request.signal?.aborted) {
        this.abortRequest(request);
        return false;
      }
      return true;
    });

    const mergedRequests = this.mergeRequests(activeRequests);
    if (activeRequests.length > 0) {
      this.trackBatch(activeRequests, mergedRequests);
    }
    this.transportQueue.push(...mergedRequests);
    this.startQueuedTransports();
  }

  /** Cancels owned work and releases queued resources; borrowed users must not finalize shared schedulers. */
  finalize(): void {
    this.finalized = true;
    if (this.flushTimer !== null) clearTimeout(this.flushTimer);
    this.flushTimer = null;
    for (const request of this.logicalRequests) {
      this.abortRequest(request);
      if (request.abortListener)
        request.signal?.removeEventListener('abort', request.abortListener);
    }
    for (const controller of this.transportControllers) controller.abort();
    this.taskLifetime.abort();
    this.transportQueue = [];
    this.pendingRequests = [];
    this.logicalRequests.clear();
  }

  /** Starts transports while respecting the configured concurrency bound. */
  private startQueuedTransports(): void {
    while (this.activeTransports < this.props.maxConcurrency && this.transportQueue.length) {
      const request = this.transportQueue.shift()!;
      this.activeTransports++;
      void this.fetchMergedRequest(request).finally(() => {
        this.activeTransports--;
        this.startQueuedTransports();
      });
    }
  }

  /** Starts a fixed batch window only when no flush is already scheduled. */
  private scheduleFlush(): void {
    if (this.flushTimer !== null) {
      return;
    }

    this.flushTimer = setTimeout(() => this.flush(), this.props.coalesceDelayMs);
  }

  /** Sorts active requests and combines requests for the same source when thresholds allow. */
  private mergeRequests(requests: PendingRequest[]): MergedRequest[] {
    requests.sort((left, right) => {
      if (left.sourceId !== right.sourceId) {
        return left.sourceId < right.sourceId ? -1 : 1;
      }
      return left.offset - right.offset;
    });

    const mergedRequests: MergedRequest[] = [];

    for (const request of requests) {
      const requestEndOffset = request.offset + request.length;
      const lastMergedRequest = mergedRequests[mergedRequests.length - 1];

      if (lastMergedRequest && canMergeRequests(lastMergedRequest, request, this.props)) {
        lastMergedRequest.endOffset = Math.max(lastMergedRequest.endOffset, requestEndOffset);
        lastMergedRequest.requests.push(request);
      } else {
        mergedRequests.push({
          sourceId: request.sourceId,
          isolationKey: request.isolationKey ?? request.sourceId,
          offset: request.offset,
          endOffset: requestEndOffset,
          fetchRange: request.fetchRange,
          requests: [request]
        });
      }
    }

    return mergedRequests;
  }

  /** Loads one merged range and resolves each child request with its sliced bytes. */
  private async fetchMergedRequest(mergedRequest: MergedRequest): Promise<void> {
    const {fetchRange, requests} = mergedRequest;
    let {offset, endOffset} = mergedRequest;
    let dispatchedRequests = requests;
    const abortController = new AbortController();
    this.transportControllers.add(abortController);
    let requestStartTime = getTimestamp();
    const abortTransportIfUnused = () => {
      if (requests.every(request => request.settled || request.signal?.aborted)) {
        abortController.abort();
      }
    };

    try {
      for (const request of requests) {
        request.onAbort = abortTransportIfUnused;
      }
      abortTransportIfUnused();
      if (requests.every(request => request.settled)) {
        return;
      }

      /** Reserves bytes and records a request when its physical transfer starts. */
      const startTransport = async (transportSignal?: AbortSignal) => {
        dispatchedRequests = requests.filter(request => !request.settled);
        if (dispatchedRequests.length !== requests.length) {
          ({offset, endOffset} = getMergedRangeBounds(dispatchedRequests));
        }
        requestStartTime = getTimestamp();
        const length = endOffset - offset;
        const logicalBytes = getLogicalRequestBytes(dispatchedRequests);
        if (length > this.props.maxTotalBytes - this.reservedTransportBytes)
          throw new RangeError('Range request total byte limit exceeded');
        this.reservedTransportBytes += length;
        this.trackEvent({
          type: 'request',
          sourceId: mergedRequest.sourceId,
          offset,
          length,
          logicalRequestCount: dispatchedRequests.length,
          logicalBytes,
          transportBytes: length,
          overfetchBytes: Math.max(length - logicalBytes, 0)
        });
        return fetchRange(offset, length, transportSignal ?? abortController.signal);
      };
      const transportResult = normalizeTransportResult(
        await this.scheduleBatchedTask(startTransport, abortController.signal)
      );
      const {arrayBuffer} = transportResult;
      const length = endOffset - offset;
      const logicalBytes = getLogicalRequestBytes(dispatchedRequests);
      const isClampedFullResponse =
        transportResult.fullResponse && offset === 0 && arrayBuffer.byteLength < length;
      const isClampedEndOfFile =
        arrayBuffer.byteLength < length &&
        Number.isSafeInteger(transportResult.sourceByteLength) &&
        offset + arrayBuffer.byteLength === transportResult.sourceByteLength;
      if (arrayBuffer.byteLength !== length && !isClampedFullResponse && !isClampedEndOfFile) {
        throw new Error(
          `Byte-range transport returned ${arrayBuffer.byteLength} bytes; expected ${length}`
        );
      }
      const networkTimeMs = transportResult.networkTimeMs ?? getTimestamp() - requestStartTime;

      this.trackEvent({
        type: 'response',
        sourceId: mergedRequest.sourceId,
        offset,
        length,
        logicalRequestCount: dispatchedRequests.length,
        logicalBytes,
        transportBytes: length,
        responseBytes: transportResult.transportBytes ?? arrayBuffer.byteLength,
        networkTimeMs,
        overfetchBytes: Math.max(length - logicalBytes, 0),
        status: transportResult.status,
        fullResponse: transportResult.fullResponse
      });

      for (const request of requests) {
        if (request.settled) {
          continue;
        }

        const start = request.offset - offset;
        request.settled = true;
        request.resolve(arrayBuffer.slice(start, start + request.length));
      }
    } catch (error) {
      if (!abortController.signal.aborted) {
        this.trackEvent({
          type: 'error',
          sourceId: mergedRequest.sourceId,
          offset,
          length: endOffset - offset,
          logicalRequestCount: dispatchedRequests.length,
          logicalBytes: getLogicalRequestBytes(dispatchedRequests),
          networkTimeMs: getTimestamp() - requestStartTime,
          error
        });
      }

      for (const request of requests) {
        if (request.settled) {
          continue;
        }
        if (request.signal?.aborted) {
          this.abortRequest(request);
        } else {
          request.settled = true;
          request.reject(error);
        }
      }
    } finally {
      this.transportControllers.delete(abortController);
      for (const request of requests) {
        if (request.abortListener) {
          request.signal?.removeEventListener('abort', request.abortListener);
        }
        request.onAbort = undefined;
      }
    }
  }

  /** Rejects and tracks one logical request exactly once when its caller aborts. */
  private abortRequest(request: PendingRequest): void {
    if (request.settled) {
      return;
    }
    request.settled = true;
    this.pendingRequests = this.pendingRequests.filter(pending => pending !== request);
    for (const group of this.transportQueue) {
      group.requests = group.requests.filter(pending => !pending.settled);
      if (group.requests.length) {
        Object.assign(group, getMergedRangeBounds(group.requests));
      }
    }
    this.transportQueue = this.transportQueue.filter(group => group.requests.length > 0);
    request.reject(request.signal?.reason ?? createAbortError());
    this.trackEvent({
      type: 'abort',
      sourceId: request.sourceId,
      offset: request.offset,
      length: request.length,
      logicalRequestCount: 1,
      logicalBytes: request.length
    });
  }

  /** Emits one event to Stats and to the optional callback. */
  private trackEvent(event: RangeRequestEvent): void {
    trackStatsEvent(this.stats, event);
    try {
      this.onEvent?.(event);
    } catch {
      // Diagnostics must not change transport behavior or orphan queued requests.
    }
  }

  /** Emits one batch event after logical requests have been merged. */
  private trackBatch(activeRequests: PendingRequest[], mergedRequests: MergedRequest[]): void {
    const logicalBytes = getLogicalRequestBytes(activeRequests);
    const transportBytes = mergedRequests.reduce(
      (sum, mergedRequest) => sum + mergedRequest.endOffset - mergedRequest.offset,
      0
    );
    this.trackEvent({
      type: 'batch',
      logicalRequestCount: activeRequests.length,
      transportRequestCount: mergedRequests.length,
      logicalBytes,
      transportBytes,
      overfetchBytes: Math.max(transportBytes - logicalBytes, 0)
    });
  }
}

/**
 * Tracks range batching events in a probe.gl Stats object.
 */
export function trackStatsEvent(stats: Stats, event: RangeRequestEvent): void {
  if ((event.type === 'response' || event.type === 'error') && event.networkTimeMs !== undefined) {
    stats.get(RANGE_STATS_KEYS.networkTimeMs, 'time').addTime(event.networkTimeMs);
  }

  switch (event.type) {
    case 'queued':
      stats.get(RANGE_STATS_KEYS.logicalRanges, 'count').incrementCount();
      stats.get(RANGE_STATS_KEYS.requestedBytes, 'count').addCount(event.logicalBytes || 0);
      break;
    case 'batch':
      stats.get(RANGE_STATS_KEYS.rangeBatches, 'count').incrementCount();
      stats.get('Logical Ranges Batched', 'count').addCount(event.logicalRequestCount || 0);
      stats
        .get(RANGE_STATS_KEYS.transportRanges, 'count')
        .addCount(event.transportRequestCount || 0);
      stats
        .get(RANGE_STATS_KEYS.coalescedRanges, 'count')
        .addCount(
          Math.max((event.logicalRequestCount || 0) - (event.transportRequestCount || 0), 0)
        );
      stats.get(RANGE_STATS_KEYS.transportBytes, 'count').addCount(event.transportBytes || 0);
      stats.get(RANGE_STATS_KEYS.overfetchBytes, 'count').addCount(event.overfetchBytes || 0);
      break;
    case 'response':
      stats.get(RANGE_STATS_KEYS.completedTransportRanges, 'count').incrementCount();
      stats.get(RANGE_STATS_KEYS.responseBytes, 'count').addCount(event.responseBytes || 0);
      if (event.fullResponse) {
        stats.get(RANGE_STATS_KEYS.fullResponseFallbacks, 'count').incrementCount();
      }
      break;
    case 'error':
      stats.get(RANGE_STATS_KEYS.failedTransportRanges, 'count').incrementCount();
      break;
    case 'abort':
      stats.get(RANGE_STATS_KEYS.abortedLogicalRanges, 'count').incrementCount();
      break;
    default:
  }
}

/** Creates a probe.gl `Stats` object initialized with byte-range scheduler counters. */
export function createRangeStats(id = 'range-request-scheduler'): Stats {
  const stats = new Stats({id});
  initializeStats(stats);
  return stats;
}

/** Reads byte-range scheduler counters from a probe.gl `Stats` object. */
export function getRangeStats(stats: Stats): RangeStats {
  return {
    logicalRanges: stats.get(RANGE_STATS_KEYS.logicalRanges).count,
    rangeBatches: stats.get(RANGE_STATS_KEYS.rangeBatches).count,
    transportRanges: stats.get(RANGE_STATS_KEYS.transportRanges).count,
    completedTransportRanges: stats.get(RANGE_STATS_KEYS.completedTransportRanges).count,
    coalescedRanges: stats.get(RANGE_STATS_KEYS.coalescedRanges).count,
    requestedBytes: stats.get(RANGE_STATS_KEYS.requestedBytes).count,
    transportBytes: stats.get(RANGE_STATS_KEYS.transportBytes).count,
    responseBytes: stats.get(RANGE_STATS_KEYS.responseBytes).count,
    networkTimeMs: stats.get(RANGE_STATS_KEYS.networkTimeMs).time,
    overfetchBytes: stats.get(RANGE_STATS_KEYS.overfetchBytes).count,
    failedTransportRanges: stats.get(RANGE_STATS_KEYS.failedTransportRanges).count,
    abortedLogicalRanges: stats.get(RANGE_STATS_KEYS.abortedLogicalRanges).count,
    fullResponseFallbacks: stats.get(RANGE_STATS_KEYS.fullResponseFallbacks).count
  };
}

/** Issues one HTTP range request and parses range-related status/header behavior. */
export async function fetchHttpRange(
  request: Required<Pick<RangeFetchRequest, 'url' | 'fetch'>> &
    Pick<RangeFetchRequest, 'offset' | 'length' | 'signal' | 'fetchOptions'>
): Promise<RangeRequestTransportResult> {
  const abortContext = createAbortableFetchContext(request.signal);
  const requestStartTime = getTimestamp();

  try {
    let fullResponse = false;
    let response = await request.fetch(
      request.url,
      createRangeFetchOptions(
        request.fetchOptions,
        request.offset,
        request.length,
        abortContext.signal
      )
    );

    if (response.status === 416 && request.offset === 0) {
      const actualLength = parseUnsatisfiedContentRange(response.headers.get('Content-Range'));
      if (!actualLength) {
        throw new Error('Missing content-length on 416 response');
      }
      response = await request.fetch(
        request.url,
        createRangeFetchOptions(request.fetchOptions, 0, actualLength, abortContext.signal)
      );
      fullResponse = true;
    }

    if (response.status === 200) {
      abortContext.abort();
      await cancelIgnoredRangeResponse(response);
      throw new Error('Byte-range request failed: server returned 200 instead of 206');
    }

    if (response.status !== 206 && !response.ok) {
      throw new Error(`Bad response code: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const contentRangeHeader = response.headers.get('Content-Range');
    const contentRange = parseSatisfiedContentRange(contentRangeHeader);
    if (contentRangeHeader && !contentRange) {
      throw new Error(`Invalid Content-Range header: ${contentRangeHeader}`);
    }
    if (contentRange) {
      const responseLength = contentRange.endOffset - contentRange.offset + 1;
      const requestedEndOffset = request.offset + request.length - 1;
      if (
        contentRange.offset !== request.offset ||
        contentRange.endOffset > requestedEndOffset ||
        responseLength !== arrayBuffer.byteLength ||
        (contentRange.sourceByteLength !== undefined &&
          contentRange.endOffset >= contentRange.sourceByteLength)
      ) {
        throw new Error(`Content-Range does not match requested range: ${contentRangeHeader}`);
      }
    }
    return {
      arrayBuffer,
      status: response.status,
      sourceByteLength: contentRange?.sourceByteLength,
      transportBytes: arrayBuffer.byteLength,
      networkTimeMs: getTimestamp() - requestStartTime,
      fullResponse
    };
  } finally {
    abortContext.removeAbortListener();
  }
}

/** Returns true when a new request can be folded into an existing merged request. */
function canMergeRequests(
  mergedRequest: MergedRequest,
  request: RangeRequest,
  props: Required<Omit<RangeRequestSchedulerProps, 'stats' | 'onEvent' | 'requestScheduler'>>
): boolean {
  if (mergedRequest.sourceId !== request.sourceId) {
    return false;
  }
  if (mergedRequest.isolationKey !== (request.isolationKey ?? request.sourceId)) {
    return false;
  }

  const requestEndOffset = request.offset + request.length;
  const gapBytes = request.offset - mergedRequest.endOffset;
  const mergedBytes = Math.max(mergedRequest.endOffset, requestEndOffset) - mergedRequest.offset;

  return gapBytes <= props.coalesceMaxGapBytes && mergedBytes <= props.coalesceMaxBytes;
}

/** Returns the smallest contiguous span covering the remaining logical reads. */
function getMergedRangeBounds(requests: RangeRequest[]): {offset: number; endOffset: number} {
  return {
    offset: Math.min(...requests.map(request => request.offset)),
    endOffset: Math.max(...requests.map(request => request.offset + request.length))
  };
}

/** Initializes the Stats keys used by the range scheduler. */
function initializeStats(stats: Stats): void {
  stats.get(RANGE_STATS_KEYS.logicalRanges, 'count');
  stats.get(RANGE_STATS_KEYS.requestedBytes, 'count');
  stats.get(RANGE_STATS_KEYS.rangeBatches, 'count');
  stats.get('Logical Ranges Batched', 'count');
  stats.get(RANGE_STATS_KEYS.transportRanges, 'count');
  stats.get(RANGE_STATS_KEYS.coalescedRanges, 'count');
  stats.get(RANGE_STATS_KEYS.transportBytes, 'count');
  stats.get(RANGE_STATS_KEYS.completedTransportRanges, 'count');
  stats.get(RANGE_STATS_KEYS.responseBytes, 'count');
  stats.get(RANGE_STATS_KEYS.networkTimeMs, 'time');
  stats.get(RANGE_STATS_KEYS.overfetchBytes, 'count');
  stats.get(RANGE_STATS_KEYS.fullResponseFallbacks, 'count');
  stats.get(RANGE_STATS_KEYS.failedTransportRanges, 'count');
  stats.get(RANGE_STATS_KEYS.abortedLogicalRanges, 'count');
}

/** Returns the sum of the caller-requested byte lengths. */
function getLogicalRequestBytes(requests: {length: number}[]): number {
  return requests.reduce((sum, request) => sum + request.length, 0);
}

/** Normalizes legacy ArrayBuffer fetch results and diagnostic transport results. */
function normalizeTransportResult(
  result: ArrayBuffer | RangeRequestTransportResult
): RangeRequestTransportResult {
  return result instanceof ArrayBuffer ? {arrayBuffer: result} : result;
}

/** Creates fetch options for one HTTP byte-range request while preserving caller headers. */
function createRangeFetchOptions(
  fetchOptions: RequestInit | undefined,
  offset: number,
  length: number,
  signal: AbortSignal
): RequestInit {
  return {
    ...fetchOptions,
    signal,
    headers: {
      ...getHeadersObject(fetchOptions?.headers),
      Range: `bytes=${offset}-${offset + length - 1}`
    }
  };
}

/** Copies supported HeadersInit values into a plain object so Range can be merged in. */
function getHeadersObject(headers?: HeadersInit): Record<string, string> {
  if (!headers) {
    return {};
  }
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return headers;
}

/** Parses a `Content-Range: bytes *\/<length>` header from an unsatisfied range response. */
function parseUnsatisfiedContentRange(contentRange: string | null): number | null {
  const match = contentRange?.match(/^bytes \*\/(\d+)$/);
  return match ? Number(match[1]) : null;
}

/** Parses a `Content-Range: bytes <start>-<end>/<length-or-*>` response header. */
function parseSatisfiedContentRange(contentRange: string | null): {
  offset: number;
  endOffset: number;
  sourceByteLength?: number;
} | null {
  const match = contentRange?.match(/^bytes (\d+)-(\d+)\/(\d+|\*)$/);
  if (!match) {
    return null;
  }
  const offset = Number(match[1]);
  const endOffset = Number(match[2]);
  const sourceByteLength = match[3] === '*' ? undefined : Number(match[3]);
  if (
    !Number.isSafeInteger(offset) ||
    !Number.isSafeInteger(endOffset) ||
    offset > endOffset ||
    (sourceByteLength !== undefined && !Number.isSafeInteger(sourceByteLength))
  ) {
    return null;
  }
  return {offset, endOffset, sourceByteLength};
}

/** Creates an inner abort controller that follows an optional parent signal and can cancel one fetch. */
function createAbortableFetchContext(parentSignal?: AbortSignal): {
  signal: AbortSignal;
  abort: () => void;
  removeAbortListener: () => void;
} {
  const abortController = new AbortController();
  const abortListener = () => abortController.abort(parentSignal?.reason);
  if (parentSignal?.aborted) {
    abortController.abort(parentSignal?.reason);
  } else {
    parentSignal?.addEventListener('abort', abortListener, {once: true});
  }
  return {
    signal: abortController.signal,
    abort: () => abortController.abort(),
    removeAbortListener: () => parentSignal?.removeEventListener('abort', abortListener)
  };
}

/** Cancels a response body when a server ignores a `Range` header and starts sending the whole archive. */
async function cancelIgnoredRangeResponse(response: Response): Promise<void> {
  await response.body?.cancel().catch(() => {});
}

/** Returns a high-resolution timestamp when available. */
function getTimestamp(): number {
  return globalThis.performance?.now() ?? Date.now();
}

/** Creates a conventional abort error without requiring DOMException in every host. */
function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('Request aborted', 'AbortError');
  }
  const error = new Error('Request aborted');
  error.name = 'AbortError';
  return error;
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Stats} from 'probe.gl/stats';

type Handle = any;
type DoneFunction = () => any;
/** Computes queue priority from the handle supplied when scheduling. */
type GetPriorityFunction<HandleT = Handle> = (handle: HandleT) => number;
type RequestResult = {
  done: DoneFunction;
} | null;

/** RequestScheduler Options */
export type RequestSchedulerProps = {
  id?: string;
  throttleRequests?: boolean;
  /** Maximum number of simultaneous active requests. */
  maxConcurrency?: number;
  /** Quiet period in milliseconds after the most recent new request. Completions do not restart it. */
  debounceTimeMs?: number;
};

const STAT_QUEUED_REQUESTS = 'Queued Requests';
const STAT_ACTIVE_REQUESTS = 'Active Requests';
const STAT_CANCELLED_REQUESTS = 'Cancelled Requests';
const STAT_QUEUED_REQUESTS_EVER = 'Queued Requests Ever';
const STAT_ACTIVE_REQUESTS_EVER = 'Active Requests Ever';

const DEFAULT_PROPS: Required<RequestSchedulerProps> = {
  id: 'request-scheduler',
  /** Specifies if the request scheduler should throttle incoming requests, mainly for comparative testing. */
  throttleRequests: true,
  /** The maximum number of simultaneous active requests. Un-throttled requests do not observe this limit. */
  maxConcurrency: 6,
  /**
   * Specifies a debounce time, in milliseconds. All requests are queued, until no new requests have
   * been added to the queue for this amount of time.
   */
  debounceTimeMs: 0
};

/** Tracks one request */
type Request = {
  handle: Handle;
  priority: number;
  getPriority: GetPriorityFunction;
  resolve?: (value: any) => any;
};

/**
 * Used to issue a request, without having them "deeply queued" by the browser.
 * @todo - Track requests globally, across multiple servers
 */
export default class RequestScheduler {
  readonly props: Required<RequestSchedulerProps>;
  readonly stats: Stats;
  activeRequestCount: number = 0;

  /** Tracks the number of active requests and prioritizes/cancels queued requests. */
  private requestQueue: Request[] = [];
  private requestMap: Map<Handle, Promise<RequestResult>> = new Map();
  /** Pending arrival debounce or next-tick refill; only new arrivals replace this timer. */
  private updateTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(props: RequestSchedulerProps = {}) {
    this.props = {...DEFAULT_PROPS, ...props};

    // Returns the statistics used by the request scheduler.
    this.stats = new Stats({id: this.props.id});
    this.stats.get(STAT_QUEUED_REQUESTS);
    this.stats.get(STAT_ACTIVE_REQUESTS);
    this.stats.get(STAT_CANCELLED_REQUESTS);
    this.stats.get(STAT_QUEUED_REQUESTS_EVER);
    this.stats.get(STAT_ACTIVE_REQUESTS_EVER);
  }

  /**
   * Update scheduler props. Preserves active and queued requests.
   */
  setProps(props: Omit<RequestSchedulerProps, 'id'>): void {
    if (props.throttleRequests !== undefined) {
      this.props.throttleRequests = props.throttleRequests;
    }
    if (props.maxConcurrency !== undefined) {
      this.props.maxConcurrency = props.maxConcurrency;
    }
    if (props.debounceTimeMs !== undefined) {
      this.props.debounceTimeMs = props.debounceTimeMs;
    }
  }

  /**
   * Called by an application that wants to issue a request, without having it deeply queued by the browser
   *
   * When the returned promise resolved, it is OK for the application to issue a request.
   * The promise resolves to an object that contains a `done` method.
   * When the application's request has completed (or failed), the application must call the `done` function
   *
   * @param handle
   * @param getPriority will be called when request "slots" open up,
   *    allowing the caller to update priority or cancel the request
   *    Lowest nonnegative value executes first, priority < 0 cancels the request
   * @returns a promise
   *   - resolves to a object (with a `done` field) when the request can be issued without queueing,
   *   - resolves to `null` if the request has been cancelled (by the callback return < 0).
   *     In this case the application should not issue the request
   */
  scheduleRequest<HandleT>(
    handle: HandleT,
    getPriority: GetPriorityFunction<HandleT> = () => 0
  ): Promise<RequestResult> {
    // Allows throttling to be disabled
    if (!this.props.throttleRequests) {
      return Promise.resolve({done: () => {}});
    }

    // dedupe
    if (this.requestMap.has(handle)) {
      return this.requestMap.get(handle) as Promise<any>;
    }

    const request: Request = {handle, priority: 0, getPriority};
    const promise = new Promise<RequestResult>(resolve => {
      // @ts-ignore
      request.resolve = resolve;
      return request;
    });

    this.requestQueue.push(request);
    this.requestMap.set(handle, promise);
    this._issueNewRequests();
    return promise;
  }

  /**
   * Runs an async task in a request slot and releases the slot when the task settles.
   * An aborted queued task is removed immediately. An active task keeps its slot
   * until it finishes and receives the signal so it can cancel its own work.
   */
  async scheduleTask<ResultT>(
    task: (signal?: AbortSignal) => Promise<ResultT>,
    signal?: AbortSignal
  ): Promise<ResultT> {
    signal?.throwIfAborted();
    const handle = {};
    const queued = this.scheduleRequest(handle);
    /** Removes this task if it has not been issued. */
    const cancelQueued = () => this.cancelQueuedTask(handle);
    signal?.addEventListener('abort', cancelQueued, {once: true});
    let slot: RequestResult;
    try {
      slot = await queued;
    } finally {
      signal?.removeEventListener('abort', cancelQueued);
    }
    if (!slot) {
      throw signal?.reason ?? new DOMException('Request canceled', 'AbortError');
    }
    try {
      signal?.throwIfAborted();
      const result = await task(signal);
      signal?.throwIfAborted();
      return result;
    } finally {
      slot.done();
    }
  }

  /** Removes an aborted task before it takes a slot and settles its queued grant. */
  private cancelQueuedTask(handle: object): void {
    const index = this.requestQueue.findIndex(request => request.handle === handle);
    if (index < 0) return;
    const [request] = this.requestQueue.splice(index, 1);
    this.requestMap.delete(handle);
    request.resolve?.(null);
  }

  // PRIVATE

  _issueRequest(request: Request): Promise<any> {
    const {handle, resolve} = request;
    let isDone = false;

    const done = () => {
      // can only be called once
      if (!isDone) {
        isDone = true;

        // Stop tracking a request - it has completed, failed, cancelled etc
        this.requestMap.delete(handle);
        this.activeRequestCount--;
        this.scheduleRefill();
      }
    };

    // Track this request
    this.activeRequestCount++;

    return resolve ? resolve({done}) : Promise.resolve({done});
  }

  /** Refills freed slots on the next tick while preserving any pending arrival debounce. */
  private scheduleRefill(): void {
    if (this.updateTimer !== null) {
      return;
    }
    this.updateTimer = setTimeout(() => this._issueNewRequestsAsync(), 0);
  }

  /** Restarts the quiet period when a new request enters the queue. */
  _issueNewRequests(): void {
    if (this.updateTimer !== null) {
      clearTimeout(this.updateTimer);
    }
    this.updateTimer = setTimeout(() => this._issueNewRequestsAsync(), this.props.debounceTimeMs);
  }

  /** Clears timer ownership before updating priorities and dispatching queued requests. */
  _issueNewRequestsAsync() {
    if (this.updateTimer !== null) {
      clearTimeout(this.updateTimer);
    }
    this.updateTimer = null;

    const freeSlots = Math.max(this.props.maxConcurrency - this.activeRequestCount, 0);

    if (freeSlots === 0) {
      return;
    }

    this._updateAllRequests();

    // Resolve pending promises for the top-priority requests
    for (let i = 0; i < freeSlots; ++i) {
      const request = this.requestQueue.shift();
      if (request) {
        this._issueRequest(request); // eslint-disable-line @typescript-eslint/no-floating-promises
      }
    }

    // Uncomment to debug
    // console.log(`${freeSlots} free slots, ${this.requestQueue.length} queued requests`);
  }

  /** Ensure all requests have updated priorities, and that no longer valid requests are cancelled */
  _updateAllRequests() {
    const requestQueue = this.requestQueue;
    for (let i = 0; i < requestQueue.length; ++i) {
      const request = requestQueue[i];
      if (!this._updateRequest(request)) {
        // Remove the element and make sure to adjust the counter to account for shortened array
        requestQueue.splice(i, 1);
        this.requestMap.delete(request.handle);
        i--;
      }
    }

    // Sort the remaining requests based on priority
    requestQueue.sort((a, b) => a.priority - b.priority);
  }

  /** Update a single request by calling the callback */
  _updateRequest(request) {
    request.priority = request.getPriority(request.handle); // eslint-disable-line callback-return

    // by returning a negative priority, the callback cancels the request
    if (request.priority < 0) {
      request.resolve(null);
      return false;
    }
    return true;
  }
}

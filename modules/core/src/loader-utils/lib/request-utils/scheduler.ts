// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** Concurrency and admission options for a scheduler. */
export type SchedulerProps = {
  /** Whether the scheduler limits concurrent tasks. */
  throttleRequests?: boolean;
  /** Maximum number of simultaneous active tasks. */
  maxConcurrency?: number;
  /** Quiet period in milliseconds after the most recent new request. */
  debounceTimeMs?: number;
};

/** Computes the priority of a queued request. */
export type RequestPriority = (handle?: unknown) => number;

/** A reserved request slot. */
export type RequestSlot = {
  /** Releases the slot. Calling twice has no effect. */
  done: () => void;
};

/** One queued admission request. */
type Request = {
  handle: unknown;
  priority: number;
  getPriority: RequestPriority;
  resolve: (slot: RequestSlot | null) => void;
};

/** Owns admission, cancellation, and the physical concurrency limit for request tasks. */
export abstract class Scheduler {
  /** Number of occupied slots, including tasks waiting for a borrowed scheduler. */
  activeRequestCount = 0;
  /** Requests waiting for an admission slot. */
  private requestQueue: Request[] = [];
  /** Grants by caller handle for deduplicating legacy leases. */
  private requestMap = new Map<unknown, Promise<RequestSlot | null>>();
  /** Pending arrival debounce or next-tick refill. */
  private updateTimer: ReturnType<typeof setTimeout> | null = null;

  /** Initializes the local slots and optionally shares a second limit with other schedulers. */
  protected constructor(
    private readonly slotProps: SchedulerProps & {maxConcurrency: number},
    private readonly sharedScheduler?: Scheduler
  ) {}

  /** Queues a legacy lease or an ordinary task for admission. */
  protected acquireRequest(
    handle: unknown,
    getPriority: RequestPriority = () => 0
  ): Promise<RequestSlot | null> {
    // Allows throttling to be disabled
    if (this.slotProps.throttleRequests === false) {
      return Promise.resolve({done: () => {}});
    }

    // dedupe
    if (this.requestMap.has(handle)) {
      return this.requestMap.get(handle)!;
    }

    let request!: Request;
    const promise = new Promise<RequestSlot | null>(resolve => {
      request = {handle, priority: 0, getPriority, resolve};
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
    const queued = this.acquireRequest(handle);
    /** Removes this task if it has not been issued. */
    const cancelQueued = () => this.cancelQueuedTask(handle);
    signal?.addEventListener('abort', cancelQueued, {once: true});
    let slot: RequestSlot | null;
    try {
      slot = await queued;
    } finally {
      signal?.removeEventListener('abort', cancelQueued);
    }
    if (!slot) {
      throw signal?.reason ?? new DOMException('Request canceled', 'AbortError');
    }
    return await this.runTask(task, signal, slot);
  }

  /**
   * Runs work that has already waited for a subclass batch window.
   * Tasks already in the admission queue keep their place.
   */
  protected scheduleBatchedTask<ResultT>(
    task: (signal?: AbortSignal) => Promise<ResultT>,
    signal?: AbortSignal
  ): Promise<ResultT> {
    if (this.requestQueue.length || this.activeRequestCount >= this.slotProps.maxConcurrency) {
      return this.scheduleTask(task, signal);
    }
    return this.runTask(task, signal, this.createSlot({}));
  }

  /** Runs the callback and holds its local slot until the transfer settles. */
  private async runTask<ResultT>(
    task: (signal?: AbortSignal) => Promise<ResultT>,
    signal: AbortSignal | undefined,
    slot: RequestSlot
  ): Promise<ResultT> {
    try {
      signal?.throwIfAborted();
      const result = this.sharedScheduler
        ? await this.sharedScheduler.scheduleTask(task, signal)
        : await task(signal);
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
    request.resolve(null);
  }

  /** Reserves a slot and returns an idempotent release callback. */
  private createSlot(handle: unknown): RequestSlot {
    this.activeRequestCount++;
    let released = false;
    return {
      done: () => {
        if (released) return;
        released = true;
        this.requestMap.delete(handle);
        this.activeRequestCount--;
        this.scheduleRefill();
      }
    };
  }

  /** Refills freed slots on the next tick while preserving any pending arrival debounce. */
  private scheduleRefill(): void {
    if (this.updateTimer !== null) {
      return;
    }
    this.updateTimer = setTimeout(() => this._issueNewRequestsAsync(), 0);
  }

  /** Restarts the quiet period when a new request enters the queue. */
  private _issueNewRequests(): void {
    if (this.updateTimer !== null) {
      clearTimeout(this.updateTimer);
    }
    this.updateTimer = setTimeout(
      () => this._issueNewRequestsAsync(),
      this.slotProps.debounceTimeMs
    );
  }

  /** Clears timer ownership before updating priorities and dispatching queued requests. */
  private _issueNewRequestsAsync(): void {
    if (this.updateTimer !== null) {
      clearTimeout(this.updateTimer);
    }
    this.updateTimer = null;

    const freeSlots = Math.max(this.slotProps.maxConcurrency - this.activeRequestCount, 0);

    if (freeSlots === 0) {
      return;
    }

    this._updateAllRequests();

    // Resolve pending promises for the top-priority requests
    for (let i = 0; i < freeSlots; ++i) {
      const request = this.requestQueue.shift();
      if (request) {
        request.resolve(this.createSlot(request.handle));
      }
    }
  }

  /** Ensure all requests have updated priorities, and that no longer valid requests are cancelled */
  private _updateAllRequests(): void {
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
  private _updateRequest(request: Request): boolean {
    request.priority = request.getPriority(request.handle);

    // by returning a negative priority, the callback cancels the request
    if (request.priority < 0) {
      request.resolve(null);
      return false;
    }
    return true;
  }
}

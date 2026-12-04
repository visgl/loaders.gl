// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {Stats} from 'probe.gl/stats';
import {Scheduler, type RequestPriority, type RequestSlot, type SchedulerProps} from './scheduler';

/** RequestScheduler Options */
export type RequestSchedulerProps = SchedulerProps & {
  id?: string;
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

/** Schedules general requests with handle deduplication and dynamic priority. */
export default class RequestScheduler extends Scheduler {
  /** Current scheduler options. */
  readonly props: Required<RequestSchedulerProps>;
  /** General request diagnostics. */
  readonly stats: Stats;

  /** Creates a general request scheduler with its own concurrency limit. */
  constructor(props: RequestSchedulerProps = {}) {
    const options = {...DEFAULT_PROPS, ...props};
    super(options);
    this.props = options;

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
   *    Lower numeric priorities execute first, priority < 0 cancels the request
   * @returns a promise
   *   - resolves to a object (with a `done` field) when the request can be issued without queueing,
   *   - resolves to `null` if the request has been cancelled (by the callback return < 0).
   *     In this case the application should not issue the request
   */
  scheduleRequest(
    handle: unknown,
    getPriority: RequestPriority = () => 0
  ): Promise<RequestSlot | null> {
    return this.acquireRequest(handle, getPriority);
  }
}

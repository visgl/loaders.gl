---
title: RequestScheduler
description: Queue and reprioritize outstanding resource requests without flooding browser connections or service endpoints.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  eyebrow="Loader utilities / request scheduling"
  title="Control when outstanding work gets a network slot."
  description="RequestScheduler does not fetch resources itself. It coordinates the moment an application is allowed to issue a request, and it can reevaluate priority as the camera, viewport, or application state changes."
  tone="orange"
  meta={['Concurrency limits', 'Dynamic priorities', 'Cancellation-aware']}
  links={[
    {label: 'Loader utilities', to: '/docs/modules/core/loader-utils'},
    {label: '3D Tiles priorities', to: '/docs/modules/tiles-3d/3d-tiles/concepts/request-scheduling-and-priorities'},
    {label: 'Request cache', to: '/docs/modules/core/loader-utils/api-reference/request-cache'}
  ]}
/>

<DocOrientation
  eyebrow="Request coordination"
  title="Issue many requests without issuing them all at once."
  description="Applications can describe work immediately, then let the scheduler decide which request starts when capacity is available. Priority callbacks are reevaluated as pending work and application state change."
  tone="orange"
  items={[
    {label: 'Queue', value: 'Register work that is ready to be issued.'},
    {label: 'Limit', value: 'Keep active requests within a configured concurrency.'},
    {label: 'Prioritize', value: 'Reevaluate outstanding work when a slot opens.'},
    {label: 'Complete', value: 'Release the token so the next queued request can proceed.'}
  ]}
/>

<ReferenceBoundary
  title="RequestScheduler reference"
  description="The detailed reference covers construction, scheduling tokens, priority callbacks, throttling, cancellation, and completion lifecycle."
  tone="orange"
/>

<p className="badges">
  <img src="https://img.shields.io/badge/From-v2.2-blue.svg?style=flat-square" alt="From-v2.2" /> 
</p>

The request scheduler enables an application to "issue" a large number of requests without flooding the browser's limited request queue.

A getPriority callback is called on all outstanding requests whenever a slot frees up, allowing the application to reprioritize or even cancel "issued" requests if the application state has changed.

Note: The request scheduler does not actually issue requests, it just lets apps know when the request can be issued without overwhelming the connection and the server.

A primary use case is to let the app reprioritize or cancel requests if circumstances change before the request can be scheduled.

- Some information on browser [request throttling](https://docs.pushtechnology.com/cloud/latest/manual/html/designguide/solution/support/connection_limitations.html)

## Usage

To schedule a request so that it can be issued at a time when it can be immediately processed.

```typescript
const URL = '...';
const requestToken = await requestScheduler.scheduleRequest(URL);
if (requestToken) {
  await fetch(URL);
  requestToken.done(); // NOTE: **must** be called for the next request in queue to resolve
}
```

## Methods

### Public scheduler base

`Scheduler` owns the queue, concurrency limit, and task cancellation for both `RequestScheduler`
and `RangeRequestScheduler`. Either subclass can be used as `core.requestScheduler`. The common
entry point is `scheduleTask(task, signal?)`. The subclasses also expose their own methods for
general request leases and byte-range reads.

### constructor(options?: object)

- `id`?: string;
- `throttleRequests`?: boolean; — Whether to throttle requests.
- `maxConcurrency`?: number; — Maximum concurrent requests to be opened by this scheduler. Additional requests are queued until an open request has completed.
- `debounceTimeMs`?: number; — Queue requests until no new requests have been added for at least `debounceTimeMs` milliseconds.

Each new queued request restarts the debounce window. Completing a request does not restart
or bypass a pending window. Once the window has expired, freed slots are refilled on the next
event-loop tick without another debounce delay.

This differs from [RangeRequestScheduler](./range-request-scheduler.md), whose `coalesceDelayMs`
starts a fixed batching window with the first queued range and is not extended by later arrivals.

Use `maxConcurrency` in place of `maxRequests` and `debounceTimeMs` in place of `debounceTime`
when configuring `RequestScheduler` directly.

When `throttleRequests` is disabled, `maxConcurrency` and `debounceTimeMs` options have no effect.

### `scheduleTask(task, signal?)`

Runs an async callback when a slot is available and returns its result. The scheduler releases the
slot when the callback resolves or rejects.

```ts
const bytes = await scheduler.scheduleTask(async signal => {
  const response = await fetch(url, {signal});
  return response.arrayBuffer();
}, abortSignal);
```

Aborting queued work removes it immediately. An active callback receives the same signal and keeps
its slot until it settles, so canceling a wait cannot start a replacement while the transfer is
still active. Schedule the network transfer itself, including consumption of the response body.

### `scheduleRequest(handle: any, getPriority?: () => number): Promise<{done: () => any)}>`

Called by an application that wants to issue a request, without having it deeply queued by the browser

When the returned promise resolved, it is OK for the application to issue a request.
The promise resolves to an object that contains a `done` method.
When the application's request has completed (or failed), the application must call the `done` function

Parameters

- `handle` an arbitrary handle to identify the request, e.g. a URL string
- `getPriority` will be called when request "slots" open up,
  allowing the caller to update priority or cancel the request
  Highest priority executes first, priority < 0 cancels the request

Returns a promise that

- resolves to an object (with a `done` field) when the request can be issued without queueing. The application should issue the request and call `done()` when completed.
- resolves to `null` if the request has been cancelled (by the callback return < 0).
  In this case the application should not issue the request.

### `setProps(props: object): void`

Updates scheduler properties without recreating the instance. This preserves active and queued requests.

Parameters:

- `throttleRequests`?: boolean — Whether to throttle requests
- `maxConcurrency`?: number — Maximum concurrent requests
- `debounceTimeMs`?: number — Debounce time in milliseconds

Note: The `id` property cannot be updated after construction as it's tied to the stats tracker.

This is useful when you need to dynamically adjust throttling behavior, for example during a transition when otherwise many tile requests would be issued.

## About Request Priorities

The `getPriority` callback controls priority of requests and also cancellation of outstanding requests.

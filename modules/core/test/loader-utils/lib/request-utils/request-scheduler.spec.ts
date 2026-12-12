// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {RequestScheduler} from '@loaders.gl/core/loader-utils';
import {expect, test, vi} from 'vitest';
import {advanceTimersAndFlush, createDeferred, withFakeTimers} from '@loaders.gl/test-utils/vitest';

type RequestToken = NonNullable<Awaited<ReturnType<RequestScheduler['scheduleRequest']>>>;

async function flushScheduler(delay = 0): Promise<void> {
  await advanceTimersAndFlush(delay);
}

async function expectIssuedRequest(
  requestPromise: ReturnType<RequestScheduler['scheduleRequest']>,
  message: string
): Promise<RequestToken> {
  const requestToken = await requestPromise;
  expect(requestToken, message).toBeTruthy();
  return requestToken as RequestToken;
}

async function flushAndExpectIssuedRequest(
  requestPromise: ReturnType<RequestScheduler['scheduleRequest']>,
  message: string,
  delay = 0
): Promise<RequestToken> {
  await flushScheduler(delay);
  return await expectIssuedRequest(requestPromise, message);
}

test('RequestScheduler#constructor', () => {
  const requestScheduler = new RequestScheduler();
  expect(requestScheduler).toBeTruthy();
});
test('RequestScheduler#scheduleRequest', async () => {
  await withFakeTimers(async () => {
    const requestScheduler = new RequestScheduler({maxConcurrency: 1});
    expect(requestScheduler).toBeTruthy();

    const firstRequestToken = await flushAndExpectIssuedRequest(
      requestScheduler.scheduleRequest({id: 1}),
      'issues the first request'
    );

    expect(requestScheduler.activeRequestCount, 'active request count').toBe(1);
    firstRequestToken.done();
    expect(requestScheduler.activeRequestCount, 'active request count').toBe(0);
    firstRequestToken.done();
    expect(requestScheduler.activeRequestCount, 'active request count').toBe(0);

    const cancelledRequestPromise = requestScheduler.scheduleRequest({id: 2}, () => -1);
    await flushScheduler();
    await expect(
      cancelledRequestPromise,
      'cancels request with negative priority'
    ).resolves.toBeNull();
    expect(requestScheduler.activeRequestCount, 'active request count').toBe(0);

    let priority4 = 0;
    const thirdRequestPromise = requestScheduler.scheduleRequest({id: 3});
    const fourthRequestPromise = requestScheduler.scheduleRequest({id: 4}, () => priority4);

    const thirdRequestToken = await flushAndExpectIssuedRequest(
      thirdRequestPromise,
      'issues queued request'
    );

    expect(requestScheduler.activeRequestCount, 'active request count').toBe(1);
    priority4 = -1;
    thirdRequestToken.done();
    expect(requestScheduler.activeRequestCount, 'active request count').toBe(0);

    await flushScheduler();
    await expect(fourthRequestPromise, 'cancels reprioritized request').resolves.toBeNull();
    expect(requestScheduler.activeRequestCount, 'active request count').toBe(0);
  });
});
test('RequestScheduler#debounce', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 0, maxConcurrency: 1});
    const schedulerDebounced = new RequestScheduler({debounceTimeMs: 10, maxConcurrency: 1});
    const request1 = scheduler.scheduleRequest({id: 1});
    const request2 = schedulerDebounced.scheduleRequest({id: 2});
    const request3 = schedulerDebounced.scheduleRequest({id: 3});

    await flushScheduler();
    expect(scheduler.activeRequestCount, 'issues default request').toBe(1);
    expect(schedulerDebounced.activeRequestCount, 'delays debounced requests').toBe(0);

    await flushScheduler(10);
    expect(
      schedulerDebounced.activeRequestCount,
      'issues first debounced request after delay'
    ).toBe(1);

    const token1 = await expectIssuedRequest(request1, 'issues first request');
    const token2 = await expectIssuedRequest(request2, 'issues second request');

    token1.done();
    token2.done();
    expect(scheduler.activeRequestCount, 'no active requests on scheduler #1').toBe(0);
    expect(schedulerDebounced.activeRequestCount, 'no active requests on scheduler #2').toBe(0);

    await flushScheduler(10);
    expect(
      schedulerDebounced.activeRequestCount,
      'issues final debounced request after delay'
    ).toBe(1);
    const token3 = await expectIssuedRequest(request3, 'issues final debounced request');
    token3.done();
  });
});
test('RequestScheduler#debounce - completed requests do not restart the debounce', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 10, maxConcurrency: 1});
    const request1 = scheduler.scheduleRequest({id: 1});
    const request2 = scheduler.scheduleRequest({id: 2});

    await flushScheduler(10);
    const token1 = await expectIssuedRequest(request1, 'issues first request after debounce');

    // Nothing new was queued, so the freed slot should be filled straight away
    token1.done();
    await flushScheduler();
    expect(scheduler.activeRequestCount, 'issues queued request without waiting again').toBe(1);
    const token2 = await expectIssuedRequest(request2, 'issues second request');
    token2.done();
  });
});
test('RequestScheduler#setProps - update maxConcurrency', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({maxConcurrency: 2});
    const request1 = scheduler.scheduleRequest({id: 1});
    const request2 = scheduler.scheduleRequest({id: 2});
    const request3 = scheduler.scheduleRequest({id: 3});

    await flushScheduler();

    expect(scheduler.activeRequestCount, 'issues 2 requests initially').toBe(2);
    scheduler.setProps({maxConcurrency: 3});

    const [token1, token2] = await Promise.all([
      expectIssuedRequest(request1, 'issues first request'),
      expectIssuedRequest(request2, 'issues second request')
    ]);
    token1.done();
    token2.done();

    await flushScheduler();
    expect(scheduler.activeRequestCount, 'issues 3rd request after maxConcurrency increased').toBe(
      1
    );
    const token3 = await expectIssuedRequest(
      request3,
      'issues 3rd request after maxConcurrency increased'
    );
    token3.done();
  });
});
test('RequestScheduler#setProps - update debounceTimeMs', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 0, maxConcurrency: 1});
    const request1 = scheduler.scheduleRequest({id: 1});

    await flushScheduler();

    expect(scheduler.activeRequestCount, 'issues request immediately with debounceTimeMs: 0').toBe(
      1
    );
    const token1 = await expectIssuedRequest(request1, 'issues immediate request');
    token1.done();

    scheduler.setProps({debounceTimeMs: 10});
    const request2 = scheduler.scheduleRequest({id: 2});

    await flushScheduler();
    expect(scheduler.activeRequestCount, 'delays request with debounceTimeMs: 10').toBe(0);

    await flushScheduler(10);
    expect(scheduler.activeRequestCount, 'issues request after debounce delay').toBe(1);
    const token2 = await expectIssuedRequest(request2, 'issues debounced request');
    token2.done();
  });
});
test('RequestScheduler#setProps - update throttleRequests', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({throttleRequests: true, maxConcurrency: 1});
    const request1 = scheduler.scheduleRequest({id: 1});
    const request2 = scheduler.scheduleRequest({id: 2});

    await flushScheduler();

    expect(scheduler.activeRequestCount, 'throttles with throttleRequests: true').toBe(1);
    const token1 = await expectIssuedRequest(request1, 'issues first request');
    token1.done();

    scheduler.setProps({throttleRequests: false});
    const request3 = scheduler.scheduleRequest({id: 3});
    const token3 = await expectIssuedRequest(
      request3,
      'issues request immediately with throttleRequests: false'
    );
    expect(scheduler.activeRequestCount, 'unthrottled requests are not tracked').toBe(0);
    token3.done();

    await flushScheduler();

    const token2 = await expectIssuedRequest(request2, 'queued request resolves after slot frees');
    token2.done();
  });
});
test('RequestScheduler#setProps - preserves active requests', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({maxConcurrency: 2});
    const request1 = scheduler.scheduleRequest({id: 1});
    const request2 = scheduler.scheduleRequest({id: 2});

    await flushScheduler();

    expect(scheduler.activeRequestCount, 'issues 2 requests').toBe(2);
    scheduler.setProps({maxConcurrency: 1});
    expect(scheduler.activeRequestCount, 'preserves active requests after setProps').toBe(2);

    const [token1, token2] = await Promise.all([
      expectIssuedRequest(request1, 'preserves first active request'),
      expectIssuedRequest(request2, 'preserves second active request')
    ]);
    token1.done();
    token2.done();
    expect(scheduler.activeRequestCount, 'completes all active requests').toBe(0);

    const request3 = scheduler.scheduleRequest({id: 3});
    const request4 = scheduler.scheduleRequest({id: 4});

    await flushScheduler();
    expect(scheduler.activeRequestCount, 'new requests respect updated maxConcurrency').toBe(1);
    const token3 = await expectIssuedRequest(request3, 'issues first queued request');
    token3.done();

    await flushScheduler();
    expect(scheduler.activeRequestCount, 'issues queued request after slot frees').toBe(1);
    const token4 = await expectIssuedRequest(request4, 'issues second queued request');
    token4.done();
  });
});

test('RequestScheduler#new arrivals restart the quiet period', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 10, maxConcurrency: 2});
    const firstRequest = scheduler.scheduleRequest('first');
    await advanceTimersAndFlush(5);
    const secondRequest = scheduler.scheduleRequest('second');
    await advanceTimersAndFlush(9);
    expect(scheduler.activeRequestCount).toBe(0);
    await advanceTimersAndFlush(1);
    expect(scheduler.activeRequestCount).toBe(2);
    (await firstRequest)!.done();
    (await secondRequest)!.done();
  });
});

test('RequestScheduler#completion preserves the pending quiet-period deadline', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 10, maxConcurrency: 1});
    const firstRequest = scheduler.scheduleRequest('first');
    await advanceTimersAndFlush(10);
    const firstToken = await expectIssuedRequest(firstRequest, 'issues first request');
    const secondRequest = scheduler.scheduleRequest('second');
    await advanceTimersAndFlush(5);
    firstToken.done();
    await advanceTimersAndFlush(4);
    expect(scheduler.activeRequestCount, 'does not bypass the quiet period').toBe(0);
    await advanceTimersAndFlush(1);
    expect(scheduler.activeRequestCount, 'does not extend the quiet period').toBe(1);
    (await secondRequest)!.done();
  });
});

test('RequestScheduler#new arrivals replace a pending next-tick refill', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 10, maxConcurrency: 2});
    const firstRequest = scheduler.scheduleRequest('first');
    await advanceTimersAndFlush(10);
    (await firstRequest)!.done();
    const secondRequest = scheduler.scheduleRequest('second');
    await advanceTimersAndFlush(9);
    expect(scheduler.activeRequestCount).toBe(0);
    await advanceTimersAndFlush(1);
    expect(scheduler.activeRequestCount).toBe(1);
    (await secondRequest)!.done();
  });
});

test('RequestScheduler#refills all freed slots after a debounce expires at capacity', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({debounceTimeMs: 10, maxConcurrency: 2});
    const firstRequest = scheduler.scheduleRequest('first');
    const secondRequest = scheduler.scheduleRequest('second');
    await advanceTimersAndFlush(10);
    const thirdRequest = scheduler.scheduleRequest('third');
    const fourthRequest = scheduler.scheduleRequest('fourth');
    await advanceTimersAndFlush(10);
    expect(scheduler.activeRequestCount).toBe(2);
    (await firstRequest)!.done();
    (await secondRequest)!.done();
    await advanceTimersAndFlush();
    expect(scheduler.activeRequestCount).toBe(2);
    (await thirdRequest)!.done();
    (await fourthRequest)!.done();
  });
});

test('RequestScheduler removes an aborted task even when all slots are occupied', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({maxConcurrency: 1});
    const grant = scheduler.scheduleRequest({});
    await advanceTimersAndFlush();
    const slot = await expectIssuedRequest(grant, 'acquires the only slot');
    const controller = new AbortController();
    const task = vi.fn(async () => undefined);
    const queued = scheduler.scheduleTask(task, controller.signal);

    controller.abort();
    await expect(queued).rejects.toBe(controller.signal.reason);
    expect(task).not.toHaveBeenCalled();
    expect(scheduler.activeRequestCount).toBe(1);

    slot.done();
    await advanceTimersAndFlush();
    expect(scheduler.activeRequestCount).toBe(0);
  });
});

test('RequestScheduler holds a cancelled task slot until the active callback settles', async () => {
  await withFakeTimers(async () => {
    const scheduler = new RequestScheduler({maxConcurrency: 1});
    const controller = new AbortController();
    const response = createDeferred<void>();
    const read = vi.fn(() => response.promise);
    const active = scheduler.scheduleTask(read, controller.signal);
    await advanceTimersAndFlush();
    expect(read).toHaveBeenCalledWith(controller.signal);

    const nextTask = vi.fn(async () => 'next');
    const pending = scheduler.scheduleTask(nextTask);
    controller.abort();
    const cancellation = expect(active).rejects.toBe(controller.signal.reason);
    await advanceTimersAndFlush();
    expect(nextTask).not.toHaveBeenCalled();

    response.resolve();
    await cancellation;
    await advanceTimersAndFlush();
    await expect(pending).resolves.toBe('next');
    expect(scheduler.activeRequestCount).toBe(0);
  });
});

test('scheduleRequest infers the handle passed to the priority callback', async () => {
  const scheduler = new RequestScheduler();
  const handle = {rank: 2};
  const token = await scheduler.scheduleRequest(handle, queued => {
    expect(queued).toBe(handle);
    return queued.rank;
  });
  expect(token).toBeTruthy();
  token?.done();
});

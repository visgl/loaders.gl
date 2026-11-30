// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterAll, afterEach, beforeAll, expect, test, vi} from 'vitest';
import React, {act, useEffect, useState} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {FrameCache} from '../../../examples/website/suvi-sun/src/frame-cache';
import {
  type FramePlayerState,
  type FrameSource,
  useFramePlayer
} from '../../../examples/website/suvi-sun/src/frame-player';

beforeAll(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true));
afterAll(() => vi.unstubAllGlobals());

/** The hook state and the index of one render. */
type Snapshot = FramePlayerState<string> & {
  index: number;
  setIndex: (index: number) => void;
  playing: boolean;
};

/** Props of the test component. */
type HarnessProps = {
  cache: FrameSource<string>;
  urls: string[];
  playing: boolean;
  initialIndex?: number;
  onRender: (snapshot: Snapshot) => void;
};

/** Renders the hook and reports each state. */
function Harness(props: HarnessProps) {
  const [index, setIndex] = useState(props.initialIndex ?? 0);
  const [playing, setPlaying] = useState(props.playing);
  useEffect(() => setPlaying(props.playing), [props.playing]);
  const state = useFramePlayer({
    cache: props.cache,
    urls: props.urls,
    index,
    setIndex,
    playing,
    delayMs: 5,
    onStop: () => setPlaying(false)
  });
  props.onRender({...state, index, setIndex, playing});
  return null;
}

let root: Root | undefined;
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
});

/** Mounts the harness. Returns a function that gives the latest snapshot. */
async function mount(props: Omit<HarnessProps, 'onRender'>) {
  let latest: Snapshot | undefined;
  const history: Snapshot[] = [];
  const onRender = (snapshot: Snapshot) => {
    latest = snapshot;
    history.push(snapshot);
  };
  root = createRoot(document.createElement('div'));
  await act(async () => root!.render(React.createElement(Harness, {...props, onRender})));
  const rerender = async (next: Partial<Omit<HarnessProps, 'onRender'>>) =>
    act(async () => root!.render(React.createElement(Harness, {...props, ...next, onRender})));
  return {latest: () => latest!, history, rerender};
}

/** A frame source whose loads the test resolves by hand. */
function makeManualSource() {
  const pending = new Map<string, (frame: string) => void>();
  const source: FrameSource<string> = {
    get: url => new Promise<string>(resolve => pending.set(url, resolve)),
    prefetch: () => {}
  };
  return {source, resolve: (url: string) => pending.get(url)!(`frame ${url}`)};
}

const URLS_AB = ['a', 'b'];

test('a late frame after a fast scrub is not shown', async () => {
  const {source, resolve} = makeManualSource();
  const harness = await mount({cache: source, urls: URLS_AB, playing: false});
  // Scrub from "a" to "b" before "a" loads.
  await act(async () => harness.latest().setIndex(1));
  await act(async () => resolve('b'));
  expect(harness.latest().shown?.url).toBe('b');
  // "a" arrives late. It must not replace "b".
  await act(async () => resolve('a'));
  expect(harness.latest().shown?.url).toBe('b');
  expect(harness.latest().isSettled).toBe(true);
});

const URLS_ABC = ['a', 'b', 'c'];

test('play skips a frame that fails and goes on', async () => {
  const cache = new FrameCache<string>(async url => {
    if (url === 'b') throw new Error('HTTP 500');
    return `frame ${url}`;
  });
  const harness = await mount({cache, urls: URLS_ABC, playing: true});
  await expect
    .poll(() => harness.history.some(snapshot => snapshot.shown?.url === 'c'), {timeout: 2000})
    .toBe(true);
  expect(harness.history.some(snapshot => snapshot.shown?.url === 'b')).toBe(false);
  expect(harness.latest().skippedCount).toBeGreaterThanOrEqual(1);
  expect(harness.latest().frameError).toBeNull();
});

test('a failed frame shows an error, which clears when a frame shows', async () => {
  const cache = new FrameCache<string>(async url => {
    if (url === 'b') throw new Error('HTTP 500');
    return `frame ${url}`;
  });
  const harness = await mount({cache, urls: URLS_ABC, playing: false, initialIndex: 1});
  await expect.poll(() => harness.latest().frameError).toBe('HTTP 500');
  // The failed slot is settled, so it does not block play.
  expect(harness.latest().isSettled).toBe(true);
  expect(harness.latest().skippedCount).toBe(0);

  await act(async () => harness.latest().setIndex(0));
  await expect.poll(() => harness.latest().shown?.url).toBe('a');
  expect(harness.latest().frameError).toBeNull();

  // Select the failed slot again. "a" stays on the screen.
  await act(async () => harness.latest().setIndex(1));
  await expect.poll(() => harness.latest().frameError).toBe('HTTP 500');
  expect(harness.history.some(snapshot => snapshot.shown?.url === 'c')).toBe(false);

  // Only play past the failed slot "b" can show "c".
  await harness.rerender({playing: true});
  await expect
    .poll(() => harness.history.some(snapshot => snapshot.shown?.url === 'c'), {timeout: 2000})
    .toBe(true);
  const firstC = harness.history.findIndex(snapshot => snapshot.shown?.url === 'c');
  expect(harness.history[firstC - 1].shown?.url).toBe('a');
});

test('play stops when frames fail in a row, and waits between failures', async () => {
  const URLS = Array.from({length: 10}, (_, index) => `u${index}`);
  const calls: Array<{url: string; time: number}> = [];
  const cache = new FrameCache<string>(async url => {
    calls.push({url, time: performance.now()});
    throw new Error('HTTP 503');
  });
  const harness = await mount({cache, urls: URLS, playing: true});
  await expect.poll(() => harness.latest().playing, {timeout: 2000}).toBe(false);
  // Wait longer than some frame intervals: no more loads come.
  await new Promise(resolve => setTimeout(resolve, 100));
  expect(calls.length).toBeLessThanOrEqual(5);
  expect(calls.length).toBe(5);
  expect(harness.latest().stopMessage).toMatch(/5 frames in a row failed/);
  expect(harness.latest().stopMessage).toMatch(/HTTP 503/);
  // Each step after a failure waits the frame interval (5 ms).
  for (let index = 1; index < calls.length; index++) {
    expect(calls[index].time - calls[index - 1].time).toBeGreaterThanOrEqual(4);
  }
});

test('the failure count resets when a frame shows', async () => {
  const calls: string[] = [];
  // Two of every three frames fail. Play must not stop.
  const cache = new FrameCache<string>(async url => {
    calls.push(url);
    if (!url.endsWith('0') && !url.endsWith('3') && !url.endsWith('6')) {
      throw new Error('HTTP 503');
    }
    return `frame ${url}`;
  });
  const URLS = Array.from({length: 9}, (_, index) => `u${index}`);
  const harness = await mount({cache, urls: URLS, playing: true});
  await expect
    .poll(() => harness.history.some(snapshot => snapshot.shown?.url === 'u6'), {timeout: 3000})
    .toBe(true);
  expect(harness.latest().playing).toBe(true);
  expect(harness.latest().stopMessage).toBeNull();
});

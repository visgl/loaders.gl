// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterAll, afterEach, beforeAll, expect, test, vi} from 'vitest';
import React, {act, useState} from 'react';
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
  const state = useFramePlayer({
    cache: props.cache,
    urls: props.urls,
    index,
    setIndex,
    playing: props.playing,
    delayMs: 5
  });
  props.onRender({...state, index, setIndex});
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
  const harness = await mount({cache, urls: URLS_AB, playing: false, initialIndex: 1});
  await expect.poll(() => harness.latest().frameError).toBe('HTTP 500');
  // The failed slot is settled, so it does not block play.
  expect(harness.latest().isSettled).toBe(true);
  expect(harness.latest().skippedCount).toBe(0);

  await act(async () => harness.latest().setIndex(0));
  await expect.poll(() => harness.latest().shown?.url).toBe('a');
  expect(harness.latest().frameError).toBeNull();

  // Play from the failed slot goes on to the next slot.
  await act(async () => harness.latest().setIndex(1));
  await harness.rerender({playing: true});
  await expect
    .poll(() => harness.history.filter(snapshot => snapshot.shown?.url === 'a').length > 1, {
      timeout: 2000
    })
    .toBe(true);
});

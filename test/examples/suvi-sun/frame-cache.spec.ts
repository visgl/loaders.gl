// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {FrameCache} from '../../../examples/website/suvi-sun/src/frame-cache';

test('FrameCache.get calls load once for parallel calls', async () => {
  const calls: string[] = [];
  const cache = new FrameCache(async (url: string) => {
    calls.push(url);
    await new Promise(resolve => setTimeout(resolve, 5));
    return {url};
  });
  const [first, second] = await Promise.all([cache.get('a'), cache.get('a')]);
  expect(first).toBe(second);
  expect(calls).toEqual(['a']);
  await cache.get('a');
  expect(calls).toEqual(['a']);
});

test('FrameCache evicts the least recently used item past the limit', async () => {
  const calls: string[] = [];
  const cache = new FrameCache(async (url: string) => {
    calls.push(url);
    return url;
  }, 2);
  await cache.get('a');
  await cache.get('b');
  // Use "a" again, so "b" is now the least recently used item.
  await cache.get('a');
  await cache.get('c');
  expect(calls).toEqual(['a', 'b', 'c']);
  await cache.get('a');
  expect(calls).toEqual(['a', 'b', 'c']);
  await cache.get('b');
  expect(calls).toEqual(['a', 'b', 'c', 'b']);
});

test('FrameCache forgets a failed load, so a later get tries again', async () => {
  let attempts = 0;
  const cache = new FrameCache(async (url: string) => {
    attempts++;
    if (attempts === 1) {
      throw new Error('network');
    }
    return url;
  });
  await expect(cache.get('a')).rejects.toThrow('network');
  await expect(cache.get('a')).resolves.toBe('a');
  expect(attempts).toBe(2);
});

test('FrameCache.prefetch starts loads and ignores errors', async () => {
  const calls: string[] = [];
  const cache = new FrameCache(async (url: string) => {
    calls.push(url);
    if (url === 'bad') {
      throw new Error('bad');
    }
    return url;
  });
  cache.prefetch(['a', 'bad', 'b']);
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(calls).toEqual(['a', 'bad', 'b']);
  await cache.get('b');
  expect(calls).toEqual(['a', 'bad', 'b']);
});

test('FrameCache keeps 100 frames by default', async () => {
  const calls: string[] = [];
  const cache = new FrameCache(async (url: string) => {
    calls.push(url);
    return url;
  });
  for (let index = 0; index <= 100; index++) {
    await cache.get(`u${index}`);
  }
  // u0 is the least recently used frame. Item 101 removed it.
  await cache.get('u1');
  expect(calls).toHaveLength(101);
  await cache.get('u0');
  expect(calls).toHaveLength(102);
});

test('FrameCache.removeFrames removes the frames that match', async () => {
  const calls: string[] = [];
  const cache = new FrameCache(async (url: string) => {
    calls.push(url);
    return url;
  });
  await cache.get('ci171/a');
  await cache.get('ci304/b');
  cache.removeFrames(url => !url.startsWith('ci304/'));
  await cache.get('ci304/b');
  expect(calls).toEqual(['ci171/a', 'ci304/b']);
  await cache.get('ci171/a');
  expect(calls).toEqual(['ci171/a', 'ci304/b', 'ci171/a']);
});

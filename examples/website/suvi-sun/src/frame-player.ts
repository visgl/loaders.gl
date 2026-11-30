// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {useEffect, useRef, useState} from 'react';

/** Gives frames by URL. `FrameCache` is one. */
export type FrameSource<Frame> = {
  /** Returns the frame of a URL. */
  get(url: string): Promise<Frame>;
  /** Starts to load frames. */
  prefetch(urls: string[]): void;
};

/** Options of `useFramePlayer`. */
export type FramePlayerOptions<Frame> = {
  /** Source of the frames. */
  cache: FrameSource<Frame>;
  /** URLs of the frames, in time order. Keep the array identity while the list is the same. */
  urls: string[];
  /** Selected frame. */
  index: number;
  /** Sets the selected frame. */
  setIndex: (update: (index: number) => number) => void;
  /** True while the frames play. */
  playing: boolean;
  /** Time that each frame stays on the screen during play. Default 250 ms. */
  delayMs?: number;
  /** Number of frames to load before play reaches them. Default 8. */
  prefetchCount?: number;
};

/** State of `useFramePlayer`. */
export type FramePlayerState<Frame> = {
  /** The frame on the screen and its URL. Stays on the screen until the next frame is ready. */
  shown: {url: string; frame: Frame} | null;
  /** True when the selected frame is on the screen, or when its load failed. */
  isSettled: boolean;
  /** Error of the selected frame, when its load failed while paused. */
  frameError: string | null;
  /** Number of frames that failed and that play skipped. */
  skippedCount: number;
};

/**
 * Loads and shows the selected frame, and plays the frames.
 * - A frame that arrives after the user selected another frame is not shown.
 * - During play, a frame that fails is skipped. While paused, it gives `frameError`.
 * - A failed frame counts as settled, so it does not stop play.
 * A new `urls` array resets the state.
 */
export function useFramePlayer<Frame>(options: FramePlayerOptions<Frame>): FramePlayerState<Frame> {
  const {cache, urls, index, setIndex, playing, delayMs = 250, prefetchCount = 8} = options;
  const [shown, setShown] = useState<{url: string; frame: Frame} | null>(null);
  const [failure, setFailure] = useState<{url: string; message: string} | null>(null);
  const [skippedCount, setSkippedCount] = useState(0);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const url: string | undefined = urls[index];

  // Reset when the frame list changes.
  useEffect(() => {
    setShown(null);
    setFailure(null);
    setSkippedCount(0);
  }, [urls]);

  // Load the selected frame. Ignore a frame that arrives after the selection changed.
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    cache.get(url).then(
      frame => {
        if (cancelled) return;
        setShown({url, frame});
        setFailure(null);
      },
      (error: unknown) => {
        if (cancelled) return;
        setFailure({url, message: error instanceof Error ? error.message : String(error)});
        if (playingRef.current && urls.length > 1) {
          setSkippedCount(count => count + 1);
          setIndex(current => (current + 1) % urls.length);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [cache, url, urls, setIndex]);

  const isSettled = Boolean(url) && (shown?.url === url || failure?.url === url);

  // Play: go to the next frame when the selected frame is settled.
  useEffect(() => {
    if (!playing || urls.length < 2) return;
    const nextUrls: string[] = [];
    for (let step = 1; step <= prefetchCount; step++) {
      nextUrls.push(urls[(index + step) % urls.length]);
    }
    cache.prefetch(nextUrls);
    if (!isSettled) return;
    const timeout = globalThis.setTimeout(
      () => setIndex(current => (current + 1) % urls.length),
      delayMs
    );
    return () => globalThis.clearTimeout(timeout);
  }, [cache, delayMs, index, isSettled, playing, prefetchCount, setIndex, urls]);

  return {
    shown,
    isSettled,
    frameError: failure && failure.url === url && !playing ? failure.message : null,
    skippedCount
  };
}

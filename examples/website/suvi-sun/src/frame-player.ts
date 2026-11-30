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
  /** Called when play must stop because too many frames failed in a row. */
  onStop?: () => void;
};

/** Largest number of frames in a row that can fail before play stops. */
const MAX_FAILURES_IN_A_ROW = 5;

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
  /** Why play stopped, when too many frames failed in a row. Clears when play starts again. */
  stopMessage: string | null;
};

/**
 * Loads and shows the selected frame, and plays the frames.
 * - A frame that arrives after the user selected another frame is not shown.
 * - During play, a frame that fails is skipped after the normal frame delay. While paused, it gives
 *   `frameError`.
 * - A failed frame counts as settled, so it does not block play.
 * - When min(urls.length, 5) frames fail in a row, play stops: `onStop` is called and
 *   `stopMessage` tells why. A frame that shows resets the count.
 * - Prefetch starts only from a frame that shows, and skips URLs that failed.
 * A new `urls` array resets the state.
 */
export function useFramePlayer<Frame>(options: FramePlayerOptions<Frame>): FramePlayerState<Frame> {
  const {cache, urls, index, setIndex, playing, delayMs = 250, prefetchCount = 8} = options;
  const [shown, setShown] = useState<{url: string; frame: Frame} | null>(null);
  const [failure, setFailure] = useState<{url: string; message: string} | null>(null);
  const [skippedCount, setSkippedCount] = useState(0);
  const [stopMessage, setStopMessage] = useState<string | null>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const onStopRef = useRef(options.onStop);
  onStopRef.current = options.onStop;
  /** Number of frames in a row that failed during play. */
  const failuresInARow = useRef(0);
  /** URLs that failed. Prefetch skips them. */
  const failedUrls = useRef(new Set<string>());
  const url: string | undefined = urls[index];

  // Reset when the frame list changes.
  useEffect(() => {
    setShown(null);
    setFailure(null);
    setSkippedCount(0);
    setStopMessage(null);
    failuresInARow.current = 0;
    failedUrls.current.clear();
  }, [urls]);

  // A new play starts with a new count.
  useEffect(() => {
    if (playing) {
      setStopMessage(null);
      failuresInARow.current = 0;
    }
  }, [playing]);

  // Load the selected frame. Ignore a frame that arrives after the selection changed.
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    cache.get(url).then(
      frame => {
        if (cancelled) return;
        failuresInARow.current = 0;
        failedUrls.current.delete(url);
        setShown({url, frame});
        setFailure(null);
      },
      (error: unknown) => {
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error);
        failedUrls.current.add(url);
        // The failed slot is now settled. Play steps on after the normal delay.
        setFailure({url, message});
        if (playingRef.current && urls.length > 1) {
          setSkippedCount(count => count + 1);
          failuresInARow.current++;
          const limit = Math.min(urls.length, MAX_FAILURES_IN_A_ROW);
          if (failuresInARow.current >= limit) {
            setStopMessage(
              `Play stopped: ${failuresInARow.current} frames in a row failed. Last error: ${message}`
            );
            failuresInARow.current = 0;
            onStopRef.current?.();
          }
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [cache, url, urls]);

  const isShown = Boolean(url) && shown?.url === url;
  const isSettled = isShown || (Boolean(url) && failure?.url === url);

  // Play: go to the next frame when the selected frame is settled.
  useEffect(() => {
    if (!playing || urls.length < 2) return;
    if (isShown) {
      const nextUrls: string[] = [];
      for (let step = 1; step <= prefetchCount; step++) {
        const nextUrl = urls[(index + step) % urls.length];
        if (!failedUrls.current.has(nextUrl)) {
          nextUrls.push(nextUrl);
        }
      }
      cache.prefetch(nextUrls);
    }
    if (!isSettled) return;
    const timeout = globalThis.setTimeout(
      () => setIndex(current => (current + 1) % urls.length),
      delayMs
    );
    return () => globalThis.clearTimeout(timeout);
  }, [cache, delayMs, index, isSettled, isShown, playing, prefetchCount, setIndex, urls]);

  return {
    shown,
    isSettled,
    frameError: failure && failure.url === url && !playing ? failure.message : null,
    skippedCount,
    stopMessage
  };
}

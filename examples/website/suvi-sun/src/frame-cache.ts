// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/**
 * Keeps loaded frames by URL, so play does not load a frame two times.
 * Parallel calls for one URL share one load. Past `limit` items, the cache removes the least
 * recently used item. A failed load leaves the cache, so a later call tries again.
 */
export class FrameCache<Frame> {
  /** Loads one frame. */
  private readonly load: (url: string) => Promise<Frame>;
  /** Largest number of frames to keep. */
  private readonly limit: number;
  /** Frames by URL. A Map keeps insertion order: the first key is the least recently used one. */
  private readonly items = new Map<string, Promise<Frame>>();

  /**
   * @param load Loads one frame.
   * @param limit Largest number of frames to keep. Default 100.
   */
  constructor(load: (url: string) => Promise<Frame>, limit = 100) {
    this.load = load;
    this.limit = limit;
  }

  /** Returns the frame of a URL. Loads it when the cache does not have it. */
  get(url: string): Promise<Frame> {
    let item = this.items.get(url);
    if (item) {
      // Move the item to the most recently used end.
      this.items.delete(url);
      this.items.set(url, item);
      return item;
    }
    item = this.load(url);
    this.items.set(url, item);
    item.catch(() => {
      if (this.items.get(url) === item) {
        this.items.delete(url);
      }
    });
    while (this.items.size > this.limit) {
      const oldest = this.items.keys().next().value as string;
      this.items.delete(oldest);
    }
    return item;
  }

  /** Starts to load frames that are not in the cache. Ignores errors. */
  prefetch(urls: string[]): void {
    for (const url of urls) {
      if (!this.items.has(url)) {
        this.get(url).catch(() => {});
      }
    }
  }

  /** Removes the frames whose URL matches. A load in progress for such a URL continues. */
  removeFrames(predicate: (url: string) => boolean): void {
    for (const url of [...this.items.keys()]) {
      if (predicate(url)) {
        this.items.delete(url);
      }
    }
  }
}

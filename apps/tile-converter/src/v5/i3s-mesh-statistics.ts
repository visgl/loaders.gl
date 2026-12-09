// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {StatsInfo} from '@loaders.gl/tiles-3d/i3s';

/** Maximum distinct categories retained per feature column. */
const MAX_CATEGORIES = 64;

/** Bounds the strings retained across every column for unique-value symbology. */
const MAX_CATEGORY_CHARACTERS = 128 * 1024;

/** Collects layer statistics from the values written to I3S attribute resources. */
export class I3SMeshStatistics {
  /** Per-field accumulators, keyed by attribute storage key. */
  private readonly columns = new Map<string, StatsInfo>();
  /** Exact category counts while the distinct value set fits the retention budget. */
  private readonly frequencies = new Map<string, Map<string | number, number> | null>();
  /** Number of retained category string code units across all fields. */
  private retainedCharacters = 0;

  /** Adds one column of encoded I3S values, ignoring nulls and repeated object IDs. */
  add(
    key: string,
    values: ArrayLike<string | number | bigint | null>,
    includeRow?: Uint8Array
  ): void {
    const statistics = this.columns.get(key) ?? {count: 0, totalValuesCount: 0};
    this.columns.set(key, statistics);
    for (let row = 0; row < values.length; row++) {
      const value = values[row];
      if (value === null || (includeRow && !includeRow[row])) continue;
      statistics.totalValuesCount!++;
      statistics.count!++;
      if (typeof value === 'number') {
        const count = statistics.count!;
        statistics.min = Math.min(statistics.min ?? value, value);
        statistics.max = Math.max(statistics.max ?? value, value);
        statistics.avg = (statistics.avg ?? value) * ((count - 1) / count) + value / count;
        const sum = (count === 1 ? 0 : (statistics.sum ?? Infinity)) + value;
        statistics.sum = Number.isFinite(sum) ? sum : undefined;
      }
      this.addCategory(key, typeof value === 'bigint' ? String(value) : value);
    }
  }

  /** Returns exact category counts for fields whose categories remained within budget. */
  get(key: string): StatsInfo {
    const counts = this.frequencies.get(key);
    return {
      ...this.columns.get(key),
      ...(counts?.size
        ? {
            mostFrequentValues: [...counts]
              .map(([value, count]) => ({value, count}))
              .sort((first, second) => second.count - first.count)
          }
        : {})
    };
  }

  /** Adds a category or drops that field's frequencies once they cannot remain exact. */
  private addCategory(key: string, value: string | number): void {
    const previous = this.frequencies.get(key);
    if (previous === null) return;
    const counts = previous ?? new Map<string | number, number>();
    const count = counts.get(value);
    if (count !== undefined) {
      counts.set(value, count + 1);
      return;
    }
    const length = typeof value === 'string' ? value.length : 0;
    if (
      counts.size >= MAX_CATEGORIES ||
      this.retainedCharacters + length > MAX_CATEGORY_CHARACTERS
    ) {
      for (const category of counts.keys())
        if (typeof category === 'string') this.retainedCharacters -= category.length;
      this.frequencies.set(key, null);
      return;
    }
    this.retainedCharacters += length;
    counts.set(value, 1);
    this.frequencies.set(key, counts);
  }
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** One line about the source and licence of a feed. */
export type FeedAttribution = {
  /** Text before the link. */
  prefix: string;
  /** Optional link to the data source. */
  link?: {
    /** Link text. */
    label: string;
    /** Link target. */
    url: string;
  };
  /** Text after the link. */
  suffix?: string;
};

/** A feed URL or a local file. */
export type FeedSource = string | File;

/** The selected GTFS Schedule source and its provenance. */
export type ScheduleSelection = {
  /** URL or file to load. */
  source: FeedSource;
  /** Source and licence of the Schedule data. */
  attributions: FeedAttribution[];
};

/** The selected GTFS Realtime source, its provenance, and its refresh behavior. */
export type RealtimeSelection = {
  /** URL or file to load. */
  source: FeedSource;
  /** Source and licence of the vehicle positions. */
  attributions: FeedAttribution[];
  /** Whether the vehicle positions are simulated instead of observed. */
  simulatedVehicles: boolean;
  /** Whether to request the vehicle positions again at the refresh interval. */
  refresh: boolean;
};

/** The parts of an example feed that describe its two sources. */
export type ExampleFeedSources = {
  /** GTFS Schedule ZIP URL. */
  scheduleUrl: string;
  /** GTFS Realtime VehiclePositions URL. */
  realtimeUrl: string;
  /** Source and licence of the Schedule data. */
  scheduleAttributions: FeedAttribution[];
  /** Source and licence of the vehicle positions. */
  realtimeAttributions: FeedAttribution[];
  /** Whether the vehicle positions are simulated instead of observed. */
  simulatedVehicles: boolean;
  /** Whether the vehicle positions URL is a live feed that changes over time. */
  refresh: boolean;
};

/** Selects the Schedule source of an example feed, with the example's attribution. */
export function getExampleScheduleSelection(feed: ExampleFeedSources): ScheduleSelection {
  return {source: feed.scheduleUrl, attributions: feed.scheduleAttributions};
}

/** Selects the Realtime source of an example feed, with the example's provenance and refresh. */
export function getExampleRealtimeSelection(feed: ExampleFeedSources): RealtimeSelection {
  return {
    source: feed.realtimeUrl,
    attributions: feed.realtimeAttributions,
    simulatedVehicles: feed.simulatedVehicles,
    refresh: feed.refresh
  };
}

/** Selects a user-supplied Schedule URL or file. Its provenance is unknown. */
export function getCustomScheduleSelection(source: FeedSource): ScheduleSelection {
  return {source, attributions: []};
}

/**
 * Selects a user-supplied Realtime URL or file. Its provenance is unknown, its vehicles are
 * treated as observed, and only a URL is polled because a file cannot change.
 */
export function getCustomRealtimeSelection(source: FeedSource): RealtimeSelection {
  return {source, attributions: [], simulatedVehicles: false, refresh: typeof source === 'string'};
}

/** Returns the refresh interval for a Realtime selection, or `undefined` to load it once. */
export function getRealtimeRefreshInterval(
  selection: RealtimeSelection,
  refreshInterval: number
): number | undefined {
  return selection.refresh && typeof selection.source === 'string' ? refreshInterval : undefined;
}

/** Combines the attributions of the selected sources, Schedule first, without duplicate lines. */
export function getFeedAttributions(
  schedule: ScheduleSelection,
  realtime: RealtimeSelection
): FeedAttribution[] {
  const attributions = new Map<string, FeedAttribution>();
  for (const attribution of [...schedule.attributions, ...realtime.attributions]) {
    attributions.set(getAttributionKey(attribution), attribution);
  }
  return [...attributions.values()];
}

/** Returns a stable key that identifies an attribution line. */
export function getAttributionKey({prefix, link, suffix}: FeedAttribution): string {
  return JSON.stringify([prefix, link?.label, link?.url, suffix]);
}

/**
 * Decides whether the Helsinki sample loads from the generated local `public/sample-data` files.
 * Only the Vite development server serves them, and only when the developer opts in with
 * `VITE_GTFS_LOCAL_DATA=true` (or `1`), because the files are git-ignored.
 */
export function shouldUseLocalSampleData(
  isDevelopmentServer: boolean,
  localDataSetting: string | boolean | undefined
): boolean {
  if (!isDevelopmentServer) return false;
  const value = String(localDataSetting ?? '')
    .trim()
    .toLowerCase();
  return value === 'true' || value === '1';
}

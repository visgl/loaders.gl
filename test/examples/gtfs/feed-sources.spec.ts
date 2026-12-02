// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {describe, expect, test} from 'vitest';
import {
  type ExampleFeedSources,
  type FeedAttribution,
  getCustomRealtimeSelection,
  getCustomScheduleSelection,
  getExampleRealtimeSelection,
  getExampleScheduleSelection,
  getFeedAttributions,
  getRealtimeRefreshInterval,
  shouldUseLocalSampleData
} from '../../../examples/website/gtfs/feed-sources';

/** Refresh interval passed to the refresh helper, in milliseconds. */
const REFRESH_INTERVAL = 15_000;

/** HSL Schedule attribution, as in the Helsinki example feed. */
const HSL_SCHEDULE: FeedAttribution = {
  prefix: 'Schedule: subset of ',
  link: {label: 'HSL open data', url: 'https://www.hsl.fi/en/opendata'},
  suffix: ', © Helsingin seudun liikenne HSL, CC BY 4.0.'
};

/** Simulated-vehicle notice, as in the Helsinki example feed. */
const SIMULATED_VEHICLES: FeedAttribution = {
  prefix: 'Vehicles: simulated along the route shapes, not real positions.'
};

/** Attribution that the MBTA example uses for both sources. */
const MBTA: FeedAttribution = {
  prefix: 'Transit data: ',
  link: {label: 'MBTA', url: 'https://www.mbta.com/developers'}
};

/** A static sample with simulated vehicles, like the Helsinki example feed. */
const HELSINKI: ExampleFeedSources = {
  scheduleUrl: 'https://example.test/helsinki/hsl-sample-gtfs.zip',
  realtimeUrl: 'https://example.test/helsinki/hsl-simulated-vehicle-positions.pb',
  scheduleAttributions: [HSL_SCHEDULE],
  realtimeAttributions: [SIMULATED_VEHICLES],
  simulatedVehicles: true,
  refresh: false
};

/** A live feed with one attribution for both sources, like the MBTA example feed. */
const LIVE: ExampleFeedSources = {
  scheduleUrl: '/feeds/mbta/MBTA_GTFS.zip',
  realtimeUrl: '/feeds/mbta/realtime/VehiclePositions.pb',
  scheduleAttributions: [MBTA],
  realtimeAttributions: [MBTA],
  simulatedVehicles: false,
  refresh: true
};

describe('GTFS example feed provenance', () => {
  test('an example feed keeps the provenance of each source', () => {
    const schedule = getExampleScheduleSelection(HELSINKI);
    const realtime = getExampleRealtimeSelection(HELSINKI);
    expect(schedule).toEqual({source: HELSINKI.scheduleUrl, attributions: [HSL_SCHEDULE]});
    expect(realtime).toEqual({
      source: HELSINKI.realtimeUrl,
      attributions: [SIMULATED_VEHICLES],
      simulatedVehicles: true,
      refresh: false
    });
    expect(getFeedAttributions(schedule, realtime)).toEqual([HSL_SCHEDULE, SIMULATED_VEHICLES]);
    expect(getRealtimeRefreshInterval(realtime, REFRESH_INTERVAL)).toBeUndefined();
  });

  test('replacing only the schedule keeps the simulated static realtime snapshot', () => {
    const schedule = getCustomScheduleSelection('https://example.test/other-gtfs.zip');
    const realtime = getExampleRealtimeSelection(HELSINKI);
    expect(realtime.simulatedVehicles).toBe(true);
    expect(getFeedAttributions(schedule, realtime)).toEqual([SIMULATED_VEHICLES]);
    expect(getRealtimeRefreshInterval(realtime, REFRESH_INTERVAL)).toBeUndefined();
  });

  test('replacing only the realtime source keeps the schedule attribution', () => {
    const schedule = getExampleScheduleSelection(HELSINKI);
    const realtimeUrl = getCustomRealtimeSelection('https://example.test/vehicle-positions.pb');
    expect(realtimeUrl).toEqual({
      source: 'https://example.test/vehicle-positions.pb',
      attributions: [],
      simulatedVehicles: false,
      refresh: true
    });
    expect(getFeedAttributions(schedule, realtimeUrl)).toEqual([HSL_SCHEDULE]);
    expect(getRealtimeRefreshInterval(realtimeUrl, REFRESH_INTERVAL)).toBe(REFRESH_INTERVAL);
  });

  test('a dropped realtime file is observed and is not polled', () => {
    const file = new File([new Uint8Array([0x0a, 0x00])], 'vehicles.pb');
    const realtime = getCustomRealtimeSelection(file);
    expect(realtime.source).toBe(file);
    expect(realtime.simulatedVehicles).toBe(false);
    expect(realtime.refresh).toBe(false);
    expect(getRealtimeRefreshInterval(realtime, REFRESH_INTERVAL)).toBeUndefined();
    expect(
      getRealtimeRefreshInterval({...getExampleRealtimeSelection(LIVE), source: file}, 1)
    ).toBeUndefined();
  });

  test('a live example feed polls and shows a shared attribution once', () => {
    const schedule = getExampleScheduleSelection(LIVE);
    const realtime = getExampleRealtimeSelection(LIVE);
    expect(getFeedAttributions(schedule, realtime)).toEqual([MBTA]);
    expect(getRealtimeRefreshInterval(realtime, REFRESH_INTERVAL)).toBe(REFRESH_INTERVAL);
  });

  test('a live schedule with the simulated snapshot shows both attributions', () => {
    const schedule = getExampleScheduleSelection(LIVE);
    const realtime = getExampleRealtimeSelection(HELSINKI);
    expect(getFeedAttributions(schedule, realtime)).toEqual([MBTA, SIMULATED_VEHICLES]);
  });
});

describe('GTFS example local sample data opt-in', () => {
  test.each([
    [true, 'true', true],
    [true, 'TRUE', true],
    [true, ' 1 ', true],
    [true, true, true],
    [true, undefined, false],
    [true, '', false],
    [true, 'false', false],
    [true, '0', false],
    [true, 'yes', false],
    [false, 'true', false],
    [false, true, false]
  ])('development server %s with setting %j loads local files: %s', (isDevelopment, setting, expected) => {
    expect(shouldUseLocalSampleData(isDevelopment, setting)).toBe(expected);
  });
});

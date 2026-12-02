// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/**
 * Creates the Helsinki sample feed for the GTFS example.
 *
 * Usage, from `examples/website/gtfs`:
 *
 * ```sh
 * curl -L -o /tmp/hsl.zip https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip
 * node scripts/create-sample-feed.ts /tmp/hsl.zip public/sample-data/helsinki [timestamp]
 * ```
 *
 * The script keeps the main tram lines, the metro and the Suomenlinna ferry from the HSL
 * GTFS Schedule feed (CC BY 4.0, © Helsingin seudun liikenne HSL). It keeps one representative
 * trip per route direction, adds route colors, and writes `hsl-sample-gtfs.zip`. It also writes
 * `hsl-simulated-vehicle-positions.pb`, a GTFS Realtime snapshot with simulated vehicles that are
 * evenly spaced along the kept shapes. The optional timestamp, in seconds since the epoch, sets the
 * snapshot time; it defaults to the current time. The script needs the `unzip` and `zip` commands.
 */

import {execFileSync, spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {
  encodeFeed,
  encodeFloat,
  encodeInteger,
  encodeMessage,
  encodeString
} from './encode-vehicle-positions.ts';

/** A CSV row keyed by column name. */
type Row = Record<string, string>;

/** A parsed CSV table that keeps its column order. */
type Table = {
  /** Column names in file order. */
  columns: string[];
  /** Rows keyed by column name. */
  rows: Row[];
};

/** Route colors by GTFS route type, written to the sample because the HSL feed has none. */
const ROUTE_COLORS: Record<string, string> = {
  '0': '00985F',
  '1': 'FF6319',
  '4': '00B9E4'
};
/** Distance between simulated vehicles on one shape, in meters. */
const VEHICLE_SPACING = 2_000;
/** Mean Earth radius, in meters. */
const EARTH_RADIUS = 6_371_000;
/** GTFS Realtime `IN_TRANSIT_TO` vehicle stop status. */
const IN_TRANSIT_TO = 2;

/** Splits one CSV line, including quoted values that contain commas. */
function parseLine(line: string): string[] {
  const values: string[] = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (quoted) {
      if (character === '"' && line[index + 1] === '"') {
        value += '"';
        index++;
      } else if (character === '"') {
        quoted = false;
      } else {
        value += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ',') {
      values.push(value);
      value = '';
    } else {
      value += character;
    }
  }
  values.push(value);
  return values;
}

/** Quotes a CSV value when needed. */
function formatValue(value = ''): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** Streams the lines of one file in a ZIP archive. */
async function* readLines(zipPath: string, fileName: string): AsyncGenerator<string> {
  const unzip = spawn('unzip', ['-p', zipPath, fileName]);
  const lines = createInterface({input: unzip.stdout, crlfDelay: Number.POSITIVE_INFINITY});
  let first = true;
  for await (const line of lines) {
    yield first ? line.replace(/^\uFEFF/, '') : line;
    first = false;
  }
}

/** Reads the rows of one GTFS table that match a filter. */
async function readTable(
  zipPath: string,
  fileName: string,
  keep: (row: Row) => boolean = () => true,
  quickFilter?: (line: string) => boolean
): Promise<Table> {
  let columns: string[] | undefined;
  const rows: Row[] = [];
  for await (const line of readLines(zipPath, fileName)) {
    if (!columns) {
      columns = parseLine(line);
    } else if (line && (!quickFilter || quickFilter(line))) {
      const values = parseLine(line);
      const row = Object.fromEntries(columns.map((column, index) => [column, values[index] ?? '']));
      if (keep(row)) rows.push(row);
    }
  }
  return {columns: columns ?? [], rows};
}

/** Writes a GTFS table. */
function writeTable(directory: string, fileName: string, {columns, rows}: Table): void {
  const lines = [columns.join(',')];
  for (const row of rows) lines.push(columns.map(column => formatValue(row[column])).join(','));
  writeFileSync(join(directory, fileName), `${lines.join('\n')}\n`);
}

/** Returns the distance between two coordinates, in meters. */
function getDistance([longitude1, latitude1]: number[], [longitude2, latitude2]: number[]) {
  const latitude = (((latitude1 + latitude2) / 2) * Math.PI) / 180;
  const deltaX = (((longitude2 - longitude1) * Math.PI) / 180) * Math.cos(latitude);
  const deltaY = ((latitude2 - latitude1) * Math.PI) / 180;
  return Math.hypot(deltaX, deltaY) * EARTH_RADIUS;
}

/** Returns the compass bearing from one coordinate to another, in degrees. */
function getBearing([longitude1, latitude1]: number[], [longitude2, latitude2]: number[]) {
  const latitude = (((latitude1 + latitude2) / 2) * Math.PI) / 180;
  const deltaX = (longitude2 - longitude1) * Math.cos(latitude);
  const deltaY = latitude2 - latitude1;
  return ((Math.atan2(deltaX, deltaY) * 180) / Math.PI + 360) % 360;
}

/** Selects the main tram lines, the metro lines and the Suomenlinna ferry. */
function isSampleRoute({route_type: routeType, route_short_name: shortName}: Row): boolean {
  if (routeType === '0') return /^\d+$/.test(shortName);
  if (routeType === '1') return shortName === 'M1' || shortName === 'M2';
  return routeType === '4' && shortName === '19';
}

/** Creates the sample Schedule ZIP and the simulated VehiclePositions snapshot. */
async function main(zipPath: string, outputDirectory: string, timestamp: number): Promise<void> {
  const routes = await readTable(zipPath, 'routes.txt', isSampleRoute);
  const routeById = new Map(routes.rows.map(route => [route.route_id, route]));
  for (const route of routes.rows) {
    route.route_color = ROUTE_COLORS[route.route_type];
    route.route_text_color = 'FFFFFF';
  }
  routes.columns.push('route_color', 'route_text_color');

  const allTrips = await readTable(zipPath, 'trips.txt', trip => routeById.has(trip.route_id));
  const shapeCounts = new Map<string, Map<string, number>>();
  for (const trip of allTrips.rows) {
    const key = `${trip.route_id}:${trip.direction_id}`;
    const counts = shapeCounts.get(key) ?? new Map<string, number>();
    counts.set(trip.shape_id, (counts.get(trip.shape_id) ?? 0) + 1);
    shapeCounts.set(key, counts);
  }
  const shapeIds = new Set(
    [...shapeCounts.values()].map(
      counts => [...counts].sort((left, right) => right[1] - left[1])[0][0]
    )
  );
  const tripRows = new Map<string, Row>();
  for (const trip of allTrips.rows) {
    if (shapeIds.has(trip.shape_id) && !tripRows.has(trip.shape_id)) {
      tripRows.set(trip.shape_id, trip);
    }
  }
  const trips: Table = {columns: allTrips.columns, rows: [...tripRows.values()]};
  const tripIds = new Set(trips.rows.map(trip => trip.trip_id));
  const serviceIds = new Set(trips.rows.map(trip => trip.service_id));

  const shapes = await readTable(zipPath, 'shapes.txt', shape => shapeIds.has(shape.shape_id));
  const stopTimes = await readTable(
    zipPath,
    'stop_times.txt',
    stopTime => tripIds.has(stopTime.trip_id),
    line => tripIds.has(line.slice(0, line.indexOf(',')))
  );
  const stopIds = new Set(stopTimes.rows.map(stopTime => stopTime.stop_id));
  const platformStops = await readTable(zipPath, 'stops.txt', stop => stopIds.has(stop.stop_id));
  const parentIds = new Set(platformStops.rows.map(stop => stop.parent_station.trim()));
  const stops = await readTable(
    zipPath,
    'stops.txt',
    stop => stopIds.has(stop.stop_id) || parentIds.has(stop.stop_id)
  );
  const calendar = await readTable(zipPath, 'calendar.txt', row => serviceIds.has(row.service_id));
  const calendarDates = await readTable(zipPath, 'calendar_dates.txt', row =>
    serviceIds.has(row.service_id)
  );
  const agency = await readTable(zipPath, 'agency.txt');
  const feedInfo = await readTable(zipPath, 'feed_info.txt');
  for (const row of feedInfo.rows) row.feed_version += ' (loaders.gl sample subset)';

  mkdirSync(outputDirectory, {recursive: true});
  const scheduleDirectory = mkdtempSync(join(tmpdir(), 'hsl-sample-'));
  writeTable(scheduleDirectory, 'agency.txt', agency);
  writeTable(scheduleDirectory, 'routes.txt', routes);
  writeTable(scheduleDirectory, 'trips.txt', trips);
  writeTable(scheduleDirectory, 'shapes.txt', shapes);
  writeTable(scheduleDirectory, 'stop_times.txt', stopTimes);
  writeTable(scheduleDirectory, 'stops.txt', stops);
  writeTable(scheduleDirectory, 'calendar.txt', calendar);
  writeTable(scheduleDirectory, 'calendar_dates.txt', calendarDates);
  writeTable(scheduleDirectory, 'feed_info.txt', feedInfo);
  writeTable(scheduleDirectory, 'attributions.txt', {
    columns: ['attribution_id', 'organization_name', 'is_producer', 'attribution_url'],
    rows: [
      {
        attribution_id: 'hsl',
        organization_name: 'Helsingin seudun liikenne HSL (CC BY 4.0)',
        is_producer: '1',
        attribution_url: 'https://www.hsl.fi/en/opendata'
      }
    ]
  });
  const schedulePath = resolve(outputDirectory, 'hsl-sample-gtfs.zip');
  rmSync(schedulePath, {force: true});
  const tableFiles = readdirSync(scheduleDirectory).map(fileName =>
    join(scheduleDirectory, fileName)
  );
  execFileSync('zip', ['-j', '-X', '-q', schedulePath, ...tableFiles]);
  rmSync(scheduleDirectory, {recursive: true});

  const stopById = new Map(stops.rows.map(stop => [stop.stop_id, stop]));
  const stopIdsByTrip = new Map<string, string[]>();
  for (const stopTime of stopTimes.rows) {
    const tripStopIds = stopIdsByTrip.get(stopTime.trip_id) ?? [];
    tripStopIds.push(stopTime.stop_id);
    stopIdsByTrip.set(stopTime.trip_id, tripStopIds);
  }
  const pointsByShape = new Map<string, Row[]>();
  for (const point of shapes.rows) {
    const points = pointsByShape.get(point.shape_id) ?? [];
    points.push(point);
    pointsByShape.set(point.shape_id, points);
  }

  const entities: number[][] = [];
  for (const trip of trips.rows) {
    const route = routeById.get(trip.route_id);
    const coordinates = (pointsByShape.get(trip.shape_id) ?? [])
      .sort((left, right) => Number(left.shape_pt_sequence) - Number(right.shape_pt_sequence))
      .map(point => [Number(point.shape_pt_lon), Number(point.shape_pt_lat)]);
    const tripStops = (stopIdsByTrip.get(trip.trip_id) ?? []).flatMap(stopId => {
      const stop = stopById.get(stopId);
      return stop ? [{stopId, coordinates: [Number(stop.stop_lon), Number(stop.stop_lat)]}] : [];
    });
    let traveled = 0;
    let nextVehicle = trip.direction_id === '1' ? VEHICLE_SPACING / 2 : VEHICLE_SPACING / 4;
    for (let index = 1; index < coordinates.length; index++) {
      const start = coordinates[index - 1];
      const end = coordinates[index];
      const length = getDistance(start, end);
      while (length > 0 && nextVehicle <= traveled + length) {
        const fraction = (nextVehicle - traveled) / length;
        const position = [
          start[0] + (end[0] - start[0]) * fraction,
          start[1] + (end[1] - start[1]) * fraction
        ];
        const nextStop = tripStops.reduce((nearest, stop) =>
          getDistance(stop.coordinates, position) < getDistance(nearest.coordinates, position)
            ? stop
            : nearest
        );
        const vehicleNumber = entities.length + 1;
        const speed = route?.route_type === '1' ? 16 : 6 + (vehicleNumber % 5);
        entities.push(
          encodeMessage(
            2,
            encodeString(1, `simulated-${vehicleNumber}`),
            encodeMessage(
              4,
              encodeMessage(
                1,
                encodeString(5, trip.route_id),
                encodeInteger(6, Number(trip.direction_id))
              ),
              encodeMessage(
                2,
                encodeFloat(1, position[1]),
                encodeFloat(2, position[0]),
                encodeFloat(3, getBearing(start, end)),
                encodeFloat(5, speed)
              ),
              encodeInteger(4, IN_TRANSIT_TO),
              encodeString(7, nextStop.stopId),
              encodeMessage(
                8,
                encodeString(1, `simulated-${vehicleNumber}`),
                encodeString(2, `${route?.route_short_name} (simulated)`)
              )
            )
          )
        );
        nextVehicle += VEHICLE_SPACING;
      }
      traveled += length;
    }
  }
  const vehiclePositions = encodeFeed(
    [encodeInteger(2, 0), encodeInteger(3, timestamp)],
    ...entities
  );
  writeFileSync(resolve(outputDirectory, 'hsl-simulated-vehicle-positions.pb'), vehiclePositions);
  console.log(
    `${routes.rows.length} routes, ${trips.rows.length} trips, ${shapeIds.size} shapes, ` +
      `${stops.rows.length} stops, ${entities.length} simulated vehicles`
  );
}

const [zipPath, outputDirectory, timestampArgument] = process.argv.slice(2);
if (!zipPath || !outputDirectory) {
  console.error(
    'Usage: node scripts/create-sample-feed.ts <hsl.zip> <output directory> [timestamp]'
  );
  process.exit(1);
}
await main(
  zipPath,
  outputDirectory,
  timestampArgument ? Number(timestampArgument) : Math.floor(Date.now() / 1000)
);

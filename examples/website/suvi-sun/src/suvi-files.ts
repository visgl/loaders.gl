// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** The six SUVI Level 2 composite image channels, named by wavelength in angstrom. */
export const SUVI_CHANNELS = ['094', '131', '171', '195', '284', '304'] as const;

/** One SUVI channel name. */
export type SUVIChannel = (typeof SUVI_CHANNELS)[number];

/** Root URL of the NOAA GOES-19 SUVI Level 2 archive. */
export const SUVI_ROOT =
  'https://data.ngdc.noaa.gov/platforms/solar-space-observing-satellites/goes/goes19/l2/data';

/** One file in the archive with the start time of its exposure. */
export type SUVIFile = {url: string; start: Date};

/**
 * Matches the link of one SUVI L2 composite FITS file in an NCEI directory listing.
 * Groups: the link, then the start year, month, day, hour, minute and second (UTC).
 */
const FILE_PATTERN =
  /href="([^"]*dn_suvi-l2-ci[^"]*_s(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z_e[^"]*_v[^"]*\.fits)"/g;

/** Returns the URL of the directory that holds one UTC day of files for one channel. */
export function getDayUrl(channel: SUVIChannel, day: Date): string {
  const year = day.getUTCFullYear();
  const month = String(day.getUTCMonth() + 1).padStart(2, '0');
  const date = String(day.getUTCDate()).padStart(2, '0');
  return `${SUVI_ROOT}/suvi-l2-ci${channel}/${year}/${month}/${date}/`;
}

/** Reads FITS file links from an HTML directory listing. Returns the files sorted by start time. */
export function parseDirectoryListing(html: string, baseUrl: string): SUVIFile[] {
  const files: SUVIFile[] = [];
  for (const match of html.matchAll(FILE_PATTERN)) {
    const [, href, year, month, day, hour, minute, second] = match;
    const start = new Date(Date.UTC(+year, +month - 1, +day, +hour, +minute, +second));
    files.push({url: new URL(href, baseUrl).toString(), start});
  }
  return files.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * Picks one file for each time step, going back from the step at or before `end`.
 * A step takes the nearest file within half a step. A step with no such file gives no frame.
 * The result is in time order.
 */
export function selectFrames(
  files: SUVIFile[],
  end: Date,
  hours = 24,
  stepMinutes = 15
): {time: Date; url: string}[] {
  const stepMs = stepMinutes * 60_000;
  const toleranceMs = stepMs / 2;
  const anchor = Math.floor(end.getTime() / stepMs) * stepMs;
  const count = Math.round((hours * 60) / stepMinutes);
  const frames: {time: Date; url: string}[] = [];
  for (let index = count - 1; index >= 0; index--) {
    const time = anchor - index * stepMs;
    let best: SUVIFile | null = null;
    let bestDistance = Infinity;
    for (const file of files) {
      const distance = Math.abs(file.start.getTime() - time);
      if (distance < bestDistance) {
        best = file;
        bestDistance = distance;
      }
    }
    if (best && bestDistance <= toleranceMs) {
      frames.push({time: new Date(time), url: best.url});
    }
  }
  return frames;
}

/** The number of days that `listRecentFiles` goes back at most, today included. */
export const MAX_SEARCH_DAYS = 15;

/**
 * Lists the files of the newest posted UTC days for one channel.
 * NOAA NCEI posts each day as one batch, usually about one day later, but sometimes several days
 * later. The function lists today and the days before it, `days` days at a time, and goes back
 * until a group of days has files, for at most `maxDays` days.
 * The day listings of one group load in parallel.
 * When the `hours` window before the newest file starts before the oldest day of the group,
 * the function also lists the day before the group, if `maxDays` allows it.
 * An error on that day keeps the files of the group.
 * `fetchText` returns the page text, or `null` when the day has no directory (HTTP 404).
 * When `fetchText` throws for one day, that day gives no files and `onDayError` receives the error.
 * @param days Number of days to list in parallel, today included. Default 3.
 * @param maxDays Number of days to go back at most, today included. Default `MAX_SEARCH_DAYS`.
 * @param hours Length of the time window that the files must cover. Default 24.
 * @returns The files, sorted by start time. Empty when no day has files.
 * @throws Error when `fetchText` throws for all days of a group.
 */
export async function listRecentFiles(
  channel: SUVIChannel,
  now: Date,
  fetchText: (url: string) => Promise<string | null>,
  onDayError?: (url: string, error: unknown) => void,
  days = 3,
  maxDays = MAX_SEARCH_DAYS,
  hours = 24
): Promise<SUVIFile[]> {
  for (let first = 0; first < maxDays; first += days) {
    const last = Math.min(first + days, maxDays);
    const files = await listDays(channel, now, first, last, fetchText, onDayError);
    if (files.length > 0) {
      const windowStart = files[files.length - 1].start.getTime() - hours * 3600_000;
      if (last < maxDays && windowStart < getDayStart(now, last - 1)) {
        const extra = await listDays(channel, now, last, last + 1, fetchText, onDayError).catch(
          () => []
        );
        return [...extra, ...files];
      }
      return files;
    }
  }
  return [];
}

/** Returns the start (UTC midnight) of the day `day` days before `now`, in milliseconds. */
function getDayStart(now: Date, day: number): number {
  const date = new Date(now.getTime() - day * 24 * 3600_000);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Lists the days from `first` to `last - 1` days before `now`, in parallel. */
async function listDays(
  channel: SUVIChannel,
  now: Date,
  first: number,
  last: number,
  fetchText: (url: string) => Promise<string | null>,
  onDayError?: (url: string, error: unknown) => void
): Promise<SUVIFile[]> {
  const urls: string[] = [];
  for (let day = last - 1; day >= first; day--) {
    urls.push(getDayUrl(channel, new Date(now.getTime() - day * 24 * 3600_000)));
  }
  const results = await Promise.allSettled(urls.map(url => fetchText(url)));
  const files: SUVIFile[] = [];
  const errors: unknown[] = [];
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      errors.push(result.reason);
      onDayError?.(urls[index], result.reason);
    } else if (result.value !== null) {
      files.push(...parseDirectoryListing(result.value, urls[index]));
    }
  });
  if (errors.length === urls.length) {
    const message = errors.map(error => (error instanceof Error ? error.message : String(error)));
    throw new Error(`Cannot read the SUVI file lists: ${message.join('; ')}`);
  }
  return files.sort((a, b) => a.start.getTime() - b.start.getTime());
}

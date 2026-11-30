// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/** The six SUVI Level 2 composite image channels, named by wavelength in angstrom. */
export const SUVI_CHANNELS = [
  "094",
  "131",
  "171",
  "195",
  "284",
  "304",
] as const;

/** One SUVI channel name. */
export type SUVIChannel = (typeof SUVI_CHANNELS)[number];

/** Root URL of the NOAA GOES-19 SUVI Level 2 archive. */
export const SUVI_ROOT =
  "https://data.ngdc.noaa.gov/platforms/solar-space-observing-satellites/goes/goes19/l2/data";

/** One file in the archive with the start time of its exposure. */
export type SUVIFile = { url: string; start: Date };

const FILE_PATTERN =
  /href="([^"]*dn_suvi-l2-ci[^"]*_s(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z_e[^"]*_v[^"]*\.fits)"/g;

/** Returns the URL of the directory that holds one UTC day of files for one channel. */
export function getDayUrl(channel: SUVIChannel, day: Date): string {
  const year = day.getUTCFullYear();
  const month = String(day.getUTCMonth() + 1).padStart(2, "0");
  const date = String(day.getUTCDate()).padStart(2, "0");
  return `${SUVI_ROOT}/suvi-l2-ci${channel}/${year}/${month}/${date}/`;
}

/** Reads FITS file links from an HTML directory listing. Returns the files sorted by start time. */
export function parseDirectoryListing(
  html: string,
  baseUrl: string,
): SUVIFile[] {
  const files: SUVIFile[] = [];
  for (const match of html.matchAll(FILE_PATTERN)) {
    const [, href, year, month, day, hour, minute, second] = match;
    const start = new Date(
      Date.UTC(+year, +month - 1, +day, +hour, +minute, +second),
    );
    files.push({ url: new URL(href, baseUrl).toString(), start });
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
  stepMinutes = 15,
): { time: Date; url: string }[] {
  const stepMs = stepMinutes * 60_000;
  const toleranceMs = stepMs / 2;
  const anchor = Math.floor(end.getTime() / stepMs) * stepMs;
  const count = Math.round((hours * 60) / stepMinutes);
  const frames: { time: Date; url: string }[] = [];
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
      frames.push({ time: new Date(time), url: best.url });
    }
  }
  return frames;
}

/**
 * Lists the files of today and yesterday (UTC) for one channel.
 * `fetchText` returns the page text, or `null` when the day has no directory (HTTP 404).
 */
export async function listRecentFiles(
  channel: SUVIChannel,
  now: Date,
  fetchText: (url: string) => Promise<string | null>,
): Promise<SUVIFile[]> {
  const yesterday = new Date(now.getTime() - 24 * 3600_000);
  const files: SUVIFile[] = [];
  for (const day of [yesterday, now]) {
    const url = getDayUrl(channel, day);
    const html = await fetchText(url);
    if (html !== null) {
      files.push(...parseDirectoryListing(html, url));
    }
  }
  return files.sort((a, b) => a.start.getTime() - b.start.getTime());
}

import {expect, test} from 'vitest';
import {
  getDayUrl,
  listRecentFiles,
  MAX_SEARCH_DAYS,
  parseDirectoryListing,
  selectFrames,
  SUVI_ROOT
} from '../../../examples/website/suvi-sun/src/suvi-files';

const name = (stamp: string) => `dn_suvi-l2-ci195_g19_s${stamp}Z_e20261129T000400Z_v1-0-0.fits`;

test('getDayUrl builds the channel and day directory', () => {
  expect(getDayUrl('195', new Date('2026-11-29T05:00:00Z'))).toBe(
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/29/`
  );
});

test('parseDirectoryListing keeps FITS links and sorts them', () => {
  const html = `<a href="../">up</a>
    <a href="${name('20261129T001000')}">b</a>
    <a href="readme.txt">c</a>
    <a href="${name('20261129T000000')}">a</a>`;
  const files = parseDirectoryListing(html, 'https://example.com/dir/');
  expect(files).toHaveLength(2);
  expect(files[0].start.toISOString()).toBe('2026-11-29T00:00:00.000Z');
  expect(files[1].start.toISOString()).toBe('2026-11-29T00:10:00.000Z');
  expect(files[0].url).toBe(`https://example.com/dir/${name('20261129T000000')}`);
});

function makeFiles(startMs: number, endMs: number, skip?: [number, number]) {
  const files: {url: string; start: Date}[] = [];
  for (let t = startMs; t <= endMs; t += 4 * 60_000) {
    if (skip && t >= skip[0] && t < skip[1]) continue;
    files.push({url: `u${t}`, start: new Date(t)});
  }
  return files;
}

test('selectFrames gives 96 frames from 4-minute files', () => {
  const end = Date.parse('2026-11-29T12:00:00Z');
  const files = makeFiles(end - 25 * 3600_000, end);
  const frames = selectFrames(files, new Date(end));
  expect(frames).toHaveLength(96);
  for (const frame of frames) {
    const file = files.find(f => f.url === frame.url)!;
    expect(Math.abs(file.start.getTime() - frame.time.getTime())).toBeLessThanOrEqual(7.5 * 60_000);
  }
  expect(frames[0].time.getTime()).toBeLessThan(frames[95].time.getTime());
});

test('selectFrames skips quarter hours inside a gap', () => {
  const end = Date.parse('2026-11-29T12:00:00Z');
  const gap: [number, number] = [end - 10 * 3600_000, end - 8 * 3600_000];
  const files = makeFiles(end - 25 * 3600_000, end, gap);
  const frames = selectFrames(files, new Date(end));
  expect(frames.length).toBeLessThan(96);
  expect(frames.length).toBeGreaterThanOrEqual(96 - 8 - 2);
  const middle = frames.filter(
    f => f.time.getTime() > gap[0] + 10 * 60_000 && f.time.getTime() < gap[1] - 10 * 60_000
  );
  expect(middle).toHaveLength(0);
});

test('listRecentFiles survives a missing day', async () => {
  const now = new Date('2026-11-29T00:03:00Z');
  const requested: string[] = [];
  const files = await listRecentFiles('195', now, async url => {
    requested.push(url);
    return url.includes('/2026/11/28/') ? `<a href="${name('20261128T235600')}">x</a>` : null;
  });
  expect(requested).toHaveLength(3);
  expect(files).toHaveLength(1);
  expect(files[0].start.toISOString()).toBe('2026-11-28T23:56:00.000Z');
});

test('listRecentFiles requests all days in parallel', async () => {
  const now = new Date('2026-11-29T05:00:00Z');
  const requested: string[] = [];
  let release: () => void = () => {};
  const gate = new Promise<void>(resolve => (release = resolve));
  const result = listRecentFiles('195', now, async url => {
    requested.push(url);
    if (requested.length === 3) release();
    await gate;
    return null;
  });
  await expect(result).resolves.toEqual([]);
  expect(requested.slice(0, 3)).toEqual([
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/27/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/28/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/29/`
  ]);
});

test('listRecentFiles goes back until a group of days has files', async () => {
  // NOAA has posted up to 2026-11-30, and nothing of the 3 days after it.
  const now = new Date('2026-12-03T05:00:00Z');
  const requested: string[] = [];
  const files = await listRecentFiles('195', now, async url => {
    requested.push(url);
    return url.includes('/2026/11/30/') ? `<a href="${name('20261130T235600')}">x</a>` : null;
  });
  expect(files.map(file => file.start.toISOString())).toEqual(['2026-11-30T23:56:00.000Z']);
  expect(requested).toEqual([
    `${SUVI_ROOT}/suvi-l2-ci195/2026/12/01/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/12/02/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/12/03/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/28/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/29/`,
    `${SUVI_ROOT}/suvi-l2-ci195/2026/11/30/`
  ]);
});

test('listRecentFiles stops after MAX_SEARCH_DAYS days', async () => {
  const now = new Date('2026-12-03T05:00:00Z');
  const requested: string[] = [];
  const files = await listRecentFiles('195', now, async url => {
    requested.push(url);
    return null;
  });
  expect(files).toEqual([]);
  expect(requested).toHaveLength(MAX_SEARCH_DAYS);
  expect(new Set(requested).size).toBe(MAX_SEARCH_DAYS);
  expect(requested).toContain(`${SUVI_ROOT}/suvi-l2-ci195/2026/11/19/`);
  expect(requested).not.toContain(`${SUVI_ROOT}/suvi-l2-ci195/2026/11/18/`);
});

test('listRecentFiles keeps the other day when one day fails', async () => {
  const now = new Date('2026-11-29T05:00:00Z');
  const errors: string[] = [];
  const files = await listRecentFiles(
    '195',
    now,
    async url => {
      if (url.includes('/2026/11/28/')) throw new Error('offline');
      return url.includes('/2026/11/29/') ? `<a href="${name('20261129T040000')}">x</a>` : null;
    },
    (url, error) => errors.push(`${url} ${(error as Error).message}`)
  );
  expect(files).toHaveLength(1);
  expect(errors).toEqual([`${SUVI_ROOT}/suvi-l2-ci195/2026/11/28/ offline`]);
});

test('listRecentFiles throws when all days fail', async () => {
  const now = new Date('2026-11-29T05:00:00Z');
  await expect(
    listRecentFiles('195', now, async () => {
      throw new Error('offline');
    })
  ).rejects.toThrow(/offline/);
});

/** A directory listing with one file every 4 minutes from `start` to `end` (inclusive). */
function listing(start: string, end: string) {
  const stamps: string[] = [];
  for (let t = Date.parse(start); t <= Date.parse(end); t += 4 * 60_000) {
    stamps.push(new Date(t).toISOString().replace(/[-:]/g, '').slice(0, 15));
  }
  return stamps.map(stamp => `<a href="${name(stamp)}">x</a>`).join('\n');
}

test('listRecentFiles lists one more day when the 24-hour window starts before the group', async () => {
  // The newest group has 2026-11-28 only through 06:00 UTC. 2026-11-27 is complete.
  const now = new Date('2026-11-30T05:00:00Z');
  const requested: string[] = [];
  const files = await listRecentFiles('195', now, async url => {
    requested.push(url);
    if (url.includes('/2026/11/28/'))
      return listing('2026-11-28T00:00:00Z', '2026-11-28T06:00:00Z');
    if (url.includes('/2026/11/27/'))
      return listing('2026-11-27T00:00:00Z', '2026-11-27T23:56:00Z');
    return null;
  });
  expect(requested).toHaveLength(4);
  expect(requested[3]).toBe(`${SUVI_ROOT}/suvi-l2-ci195/2026/11/27/`);
  expect(selectFrames(files, files[files.length - 1].start)).toHaveLength(96);
});

test('listRecentFiles keeps the group when the extra day fails', async () => {
  const now = new Date('2026-11-30T05:00:00Z');
  const errors: string[] = [];
  const files = await listRecentFiles(
    '195',
    now,
    async url => {
      if (url.includes('/2026/11/27/')) throw new Error('offline');
      return url.includes('/2026/11/28/')
        ? listing('2026-11-28T00:00:00Z', '2026-11-28T06:00:00Z')
        : null;
    },
    url => errors.push(url)
  );
  expect(files[0].start.toISOString()).toBe('2026-11-28T00:00:00.000Z');
  expect(errors).toEqual([`${SUVI_ROOT}/suvi-l2-ci195/2026/11/27/`]);
});

test('listRecentFiles lists no extra day past maxDays', async () => {
  const now = new Date('2026-11-30T05:00:00Z');
  const requested: string[] = [];
  await listRecentFiles(
    '195',
    now,
    async url => {
      requested.push(url);
      return url.includes('/2026/11/28/')
        ? listing('2026-11-28T00:00:00Z', '2026-11-28T06:00:00Z')
        : null;
    },
    undefined,
    3,
    3
  );
  expect(requested).toHaveLength(3);
});

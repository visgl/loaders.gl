// SPDX-License-Identifier: MIT
import {RequestCache} from '@loaders.gl/core/loader-utils';
import {getHiPSTile} from '@loaders.gl/scientific/hips';
import {ParquetSource} from '@loaders.gl/tables/parquet/bundled';

/** Public STScI mirror of the Gaia DR3 HATS catalog. */
export const GAIA_HATS_ROOT = 'https://stpubdata.s3.amazonaws.com/gaia/gaia_dr3/public/hats/gaia';

const COLUMNS = [
  'source_id',
  'ra',
  'dec',
  'parallax',
  'parallax_error',
  'phot_g_mean_mag',
  'bp_rp'
];

/** Match equatorial coordinates to published adaptive partitions and read their Gaia columns. */
export class GaiaHatsSource {
  /** Partition orders sorted from most to least detailed. */
  private readonly orders: number[];
  /** Published NESTED pixel numbers grouped by order. */
  private readonly partitions: Map<number, Set<number>>;

  /** Open an already fetched HATS partition index. */
  constructor(
    readonly root: string,
    index: string
  ) {
    this.partitions = new Map();
    const [header, ...rows] = index.trim().split(/\r?\n/);
    if (header !== 'Norder,Npix') throw new Error('Expected a HATS partition index');
    for (const row of rows) {
      const [order, pixel] = row.split(',').map(Number);
      if (
        !Number.isInteger(order) ||
        order < 0 ||
        order > 24 ||
        !Number.isSafeInteger(pixel) ||
        pixel < 0 ||
        pixel >= 12 * 4 ** order
      ) {
        throw new Error(`Invalid HATS partition: ${row}`);
      }
      if (!this.partitions.has(order)) this.partitions.set(order, new Set());
      this.partitions.get(order)!.add(pixel);
    }
    this.orders = [...this.partitions.keys()].sort((left, right) => right - left);
  }

  /** Fetch only the catalog's partition index. */
  static async open(root = GAIA_HATS_ROOT, signal?: AbortSignal): Promise<GaiaHatsSource> {
    root = root.replace(/\/+$/, '');
    const response = await fetch(`${root}/partition_info.csv`, {signal});
    if (!response.ok) throw new Error(`Gaia partition index request failed (${response.status})`);
    return new GaiaHatsSource(root, await response.text());
  }

  /** Return the Parquet partition containing one sky direction, if covered. */
  getPartitionUrl(longitude: number, latitude: number): string | undefined {
    for (const order of this.orders) {
      const {pixel} = getHiPSTile(order, longitude, latitude);
      if (this.partitions.get(order)?.has(pixel)) {
        return `${this.root}/dataset/Norder=${order}/Dir=${Math.floor(pixel / 10000) * 10000}/Npix=${pixel}.parquet`;
      }
    }
    return undefined;
  }

  /** Stream projected Arrow batches from the original remote file and close on early exit. */
  async *readPartition(
    url: string,
    signal?: AbortSignal,
    includeMotion = false,
    skyOnly = false
  ): AsyncGenerator<import('apache-arrow').RecordBatch> {
    const source = new ParquetSource(url, {core: {worker: false, fetch: fetchGaia}});
    try {
      yield* source.read({
        columns: skyOnly ? ['ra', 'dec'] : includeMotion ? [...COLUMNS, 'pmra', 'pmdec'] : COLUMNS,
        batchSize: 4096,
        concurrency: 1,
        signal
      });
    } finally {
      await source.close();
    }
  }
}

/** Both views share the same immutable public release, index and exact range responses. */
const indexes = new RequestCache<GaiaHatsSource>({maxEntries: 1});
const ranges = new RequestCache<{data: ArrayBuffer; headers: Headers}>({
  maxEntries: 512,
  maxBytes: 96 * 1024 * 1024,
  getByteLength: (entry) => entry.data.byteLength
});

/** Reuse the partition index across mounts with independent cancellation. */
export function openGaia(signal: AbortSignal) {
  return indexes.getOrLoad(
    GAIA_HATS_ROOT,
    (shared) => GaiaHatsSource.open(GAIA_HATS_ROOT, shared),
    signal
  );
}

/** Cache only exact, successful reads against the public DR3 release. */
async function fetchGaia(url: string, options: RequestInit = {}) {
  const range = new Headers(options.headers).get('range');
  const match = range?.match(/^bytes=(\d+)-(\d+)$/);
  if (!url.startsWith(GAIA_HATS_ROOT + '/') || !match || (options.method || 'GET') !== 'GET')
    return fetch(url, options);
  const result = await ranges.getOrLoad(
    url + '#' + range,
    async (signal) => {
      const response = await fetch(url, {...options, signal});
      if (response.status !== 206) {
        await response.body?.cancel();
        throw new Error('Expected Gaia partial content, got ' + response.status);
      }
      const data = await response.arrayBuffer();
      if (data.byteLength !== Number(match[2]) - Number(match[1]) + 1)
        throw new Error('Incomplete Gaia range');
      return {data, headers: response.headers};
    },
    options.signal ?? undefined
  );
  return new Response(result.data, {status: 206, headers: result.headers});
}

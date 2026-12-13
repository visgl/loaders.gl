// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {GetTileParameters} from '@loaders.gl/core/loader-utils';

/** Coordinates accepted for a single tilemap lookup. */
export type TileAddress = Pick<GetTileParameters, 'x' | 'y' | 'z' | 'tileMatrix'>;

/** Validate the entire batch before starting any requests. */
export function validateTileAddresses(tiles: readonly TileAddress[]): void {
  for (const {x, y, z, tileMatrix} of tiles) {
    if (
      ![x, y, z].every(n => Number.isSafeInteger(n) && n >= 0) ||
      (tileMatrix !== undefined && !/^(0|[1-9][0-9]*)$/.test(tileMatrix))
    ) {
      throw new RangeError('ArcGIS Tilemap requires nonnegative integer coordinates and levels');
    }
  }
}

/** Return null for a missing bundle (422) and undefined for unsupported Tilemap endpoints. */
export async function readTilemap(
  response: Response
): Promise<Record<string, unknown> | undefined | null> {
  if (response.status === 422) return null;
  if ([404, 405, 501].includes(response.status)) return undefined;
  if (!response.ok) throw new Error(`ArcGIS Tilemap request failed: ${response.status}`);
  const body = await response.json();
  if (body?.error) {
    if (body.error.code === 422) return null;
    if ([404, 405, 501].includes(body.error.code)) return undefined;
    throw new Error(`ArcGIS Tilemap request failed: ${body.error.code}`);
  }
  return body;
}

/** Query aligned blocks once per batch. Clipped or malformed cells remain unknown. */
export async function getBlockAvailability(
  tiles: readonly TileAddress[],
  getBlockURL: (tile: TileAddress, size: number) => string,
  fetchBlock: (url: string) => Promise<Response>
): Promise<(boolean | undefined)[]> {
  const size = 8;
  const groups = new Map<string, number[]>();
  for (const [index, tile] of tiles.entries()) {
    const x = tile.x - (tile.x % size);
    const y = tile.y - (tile.y % size);
    const url = getBlockURL({...tile, x, y}, size);
    const indices = groups.get(url) ?? [];
    indices.push(index);
    groups.set(url, indices);
  }
  const result = tiles.map(() => undefined as boolean | undefined);
  for (const [url, indices] of groups) {
    const block = await readTilemap(await fetchBlock(url));
    if (block === null) {
      for (const index of indices) result[index] = false;
      continue;
    }
    const location = block?.location as Record<string, number> | undefined;
    const data = block?.data;
    if (!location || !Array.isArray(data)) continue;
    const {left, top, width, height} = location;
    const first = tiles[indices[0]];
    if (
      left !== first.x - (first.x % size) ||
      top !== first.y - (first.y % size) ||
      ![width, height].every(n => Number.isInteger(n) && n > 0 && n <= size) ||
      data.length !== width * height
    )
      continue;
    for (const index of indices) {
      const x = tiles[index].x - left;
      const y = tiles[index].y - top;
      if (x >= width || y >= height) continue;
      const value = data[y * width + x];
      if (value === 0 || value === 1) result[index] = value === 1;
    }
  }
  return result;
}

/** Read a vector index in NW, NE, SW, SE order. External subtrees (2) are unknown. */
export function getVectorAvailability(
  index: unknown,
  level: number,
  x: number,
  y: number
): boolean | undefined {
  if (level > 53 || x >= 2 ** level || y >= 2 ** level) return undefined;
  let node = index;
  for (let depth = level; depth > 0; depth--) {
    if (node === 0 || node === 1) return false;
    if (!Array.isArray(node) || node.length !== 4) return undefined;
    const step = 2 ** (depth - 1);
    node = node[2 * (Math.floor(y / step) % 2) + (Math.floor(x / step) % 2)];
  }
  if (node === 0) return false;
  if (node === 1 || (Array.isArray(node) && node.length === 4)) return true;
  return undefined;
}

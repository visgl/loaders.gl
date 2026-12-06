// SPDX-License-Identifier: MIT
import {useEffect, useRef, useState} from 'react';
import {HiPSImageSource, type HiPSImageMetadata} from '@loaders.gl/scientific/hips';
import {composeSkyImage, decodeSkyTile} from './sky-image';

const DSS = new HiPSImageSource('https://alasky.cds.unistra.fr/DSS/DSSColor');
const CACHE_SIZE = 64;

/** Fetch coarse DSS coverage first, then refine the current view using cached HiPS tiles. */
export function useDssBackground(
  enabled: boolean,
  longitude: number,
  latitude: number,
  field: number,
  aspect: number
) {
  const cache = useRef(new Map<string, Uint8ClampedArray | null>());
  const [metadata, setMetadata] = useState<HiPSImageMetadata>();
  const [frame, setFrame] = useState<{key: string; image: HTMLCanvasElement; order: number}>();
  const [status, setStatus] = useState('');
  const key = [longitude, latitude, field, aspect].join('/');
  useEffect(() => {
    const controller = new AbortController();
    DSS.getMetadata(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setMetadata(value);
      },
      (error) => {
        if (!controller.signal.aborted) setStatus(String(error));
      }
    );
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!enabled || !metadata) return;
    const controller = new AbortController();
    const {signal} = controller;
    const order = Math.max(
      metadata.minOrder,
      Math.min(metadata.maxOrder, 16, Math.ceil(Math.log2(100 / field)))
    );
    const timer = setTimeout(async () => {
      setStatus('');
      try {
        for (const level of new Set([Math.max(metadata.minOrder, order - 2), order])) {
          const image = await composeSkyImage({
            rightAscension: longitude,
            declination: latitude,
            planeWidth: 2 * Math.tan((field * Math.PI) / 360),
            aspect,
            width: 384,
            height: Math.max(1, Math.min(512, Math.round(384 * aspect))),
            order: level,
            signal,
            readTile: async (pixel) => {
              const tileKey = `${level}/${pixel}`;
              const tiles = cache.current;
              const data = tiles.has(tileKey)
                ? tiles.get(tileKey)!
                : await decodeSkyTile(await DSS.getTile({order: level, pixel}, metadata, signal));
              signal.throwIfAborted();
              tiles.delete(tileKey);
              tiles.set(tileKey, data);
              if (tiles.size > CACHE_SIZE) tiles.delete(tiles.keys().next().value!);
              return data;
            }
          });
          if (image && !signal.aborted) setFrame({key, image, order: level});
        }
      } catch (error) {
        if (!signal.aborted) setStatus(String(error));
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, metadata, key, longitude, latitude, field, aspect]);

  const gigapixels =
    metadata?.tileWidth && metadata.skyFraction !== undefined
      ? (12 * 4 ** metadata.maxOrder * metadata.tileWidth ** 2 * metadata.skyFraction) / 1e9
      : undefined;
  return {frame: frame?.key === key ? frame : undefined, gigapixels, status};
}

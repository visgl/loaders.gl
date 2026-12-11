// SPDX-License-Identifier: MIT
import {useEffect, useRef, useState} from 'react';
import {HiPSImageSource, type HiPSImageMetadata} from '@loaders.gl/scientific/hips';
import {composeSkyImage, decodeSkyTile} from './sky-image';

/** Native DSS2 color survey shared by both renderers. */
export const DSS = new HiPSImageSource('https://alasky.cds.unistra.fr/DSS/DSSColor');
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
  const [frame, setFrame] = useState<{
    key: string;
    field: number;
    longitude: number;
    latitude: number;
    aspect: number;
    image: HTMLCanvasElement;
    order: number;
  }>();
  const [status, setStatus] = useState('');
  const key = [longitude, latitude, field, aspect].join('/');
  useEffect(() => {
    const controller = new AbortController();
    if (!enabled || metadata) return;
    DSS.getMetadata(controller.signal).then(
      (value) => {
        if (!controller.signal.aborted) setMetadata(value);
      },
      (error) => {
        if (!controller.signal.aborted) setStatus(String(error));
      }
    );
    return () => controller.abort();
  }, [enabled, metadata]);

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
        let preview: HTMLCanvasElement | undefined;
        for (const level of new Set([Math.max(metadata.minOrder, order - 2), order])) {
          const image = await composeSkyImage({
            rightAscension: longitude,
            declination: latitude,
            planeWidth: 2 * Math.tan((field * Math.PI) / 360),
            aspect,
            width: level === order ? 768 : 384,
            height: Math.max(1, Math.min(1024, Math.round((level === order ? 768 : 384) * aspect))),
            order: level,
            signal,
            preview: level === order ? preview : undefined,
            onProgress:
              level === order && preview
                ? (image) => {
                    if (!signal.aborted)
                      setFrame({key, field, longitude, latitude, aspect, image, order: level});
                  }
                : undefined,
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
          if (image) preview = image;
          if (image && !signal.aborted)
            setFrame({key, field, longitude, latitude, aspect, image, order: level});
        }
        if (!preview && !signal.aborted) setStatus('No DSS2 coverage');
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
  return {frame, current: frame?.key === key, gigapixels, status};
}

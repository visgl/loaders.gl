// SPDX-License-Identifier: MIT
import type {LoadProgress} from './loading-status';
import React, {useEffect, useRef, useState} from 'react';
import type {OrbitViewState} from '@deck.gl/core';
import type {Catalog, SkyObject} from './catalog';
import {
  getCloud,
  readGaiaStarSector,
  selectGaiaSectors,
  type GaiaStarSector
} from './gaia-hats-stars';
import {openGaia, type GaiaHatsSource} from './gaia-hats';
const sectorCache = new Map<string, GaiaStarSector>();

/** Follow the camera, preserving in-flight reads for sectors still on screen. */
export function useAtlasStream({
  view,
  mapSize,
  cloud,
  liveGaia,
  orbit,
  catalogs,
  overview
}: {
  view: OrbitViewState;
  mapSize: {width: number; height: number};
  cloud: ReturnType<typeof getCloud>;
  liveGaia: boolean;
  orbit: boolean;
  catalogs: Partial<Record<Catalog, SkyObject[]>>;
  overview: SkyObject[];
}) {
  const pending = useRef(new Map<string, AbortController>());
  const partial = useRef(new Map<string, GaiaStarSector>());
  const refresh = useRef<() => void>(() => {});
  const queue = useRef<string[]>([]);
  useEffect(
    () => () => {
      for (const controller of pending.current.values()) controller.abort();
      pending.current.clear();
    },
    []
  );
  const [sectors, setSectors] = useState<GaiaStarSector[]>([]);
  const [hatsStatus, setHatsStatus] = useState('');
  const [progress, setProgress] = useState<LoadProgress>();
  const [hatsLoading, setHatsLoading] = useState(false);
  const [hatsSource, setHatsSource] = useState<GaiaHatsSource>();
  const prefix = cloud ? cloud.galaxy.name + ':' : '';
  useEffect(() => {
    if (!liveGaia || hatsSource) return;
    const controller = new AbortController();
    setHatsLoading(true);
    setHatsStatus('');
    openGaia(controller.signal).then(
      (source) => {
        if (!controller.signal.aborted) setHatsSource(source);
      },
      (reason) => {
        if (!controller.signal.aborted) {
          setHatsStatus(String(reason));
          setHatsLoading(false);
        }
      }
    );
    return () => controller.abort();
  }, [liveGaia, hatsSource]);
  const [sectorKey, setSectorKey] = useState('');
  const lastQuery = useRef<OrbitViewState | undefined>(undefined);
  useEffect(() => {
    if (!liveGaia || !hatsSource || !mapSize.width || !mapSize.height) return;
    const previous = lastQuery.current;
    // Ignore sub-pixel jitter and small drags near partition boundaries.
    if (
      previous &&
      previous.zoom === view.zoom &&
      previous.rotationX === view.rotationX &&
      previous.rotationOrbit === view.rotationOrbit &&
      Math.hypot(...view.target.map((value, index) => value - previous.target[index])) *
        2 ** view.zoom <
        6
    )
      return;
    if (
      orbit &&
      previous &&
      Math.abs((view.rotationOrbit || 0) - (previous.rotationOrbit || 0)) < 2
    )
      return;
    const timeout = setTimeout(
      () => {
        lastQuery.current = view;
        setSectorKey(
          selectGaiaSectors(hatsSource, view, mapSize.width, mapSize.height, Boolean(cloud))
            .map((url) => prefix + url)
            .join('\n')
        );
      },
      orbit ? 0 : 250
    );
    return () => clearTimeout(timeout);
  }, [liveGaia, hatsSource, view, mapSize, cloud, prefix, orbit]);
  useEffect(() => {
    const requested =
      liveGaia && hatsSource && sectorKey && sectorKey.startsWith(prefix + 'http')
        ? sectorKey.split('\n')
        : [];
    const cache = sectorCache;
    const active = pending.current;
    const samples = partial.current;
    for (const [url, controller] of active) {
      if (!requested.includes(url)) {
        controller.abort();
        active.delete(url);
        samples.delete(url);
      }
    }
    queue.current = requested.filter((url) => !cache.has(url) && !active.has(url));
    for (const url of requested) {
      const cached = cache.get(url);
      if (cached) {
        cache.delete(url);
        cache.set(url, cached);
      }
    }
    if (!liveGaia) {
      lastQuery.current = undefined;
      setSectorKey('');
    }
    if (!hatsSource) return;
    setHatsStatus('');
    /** Keep partially read partitions on screen while adjacent scans are scheduled. */
    function publish() {
      setSectors(requested.flatMap((url) => cache.get(url) || samples.get(url) || []));
      const total = requested.length;
      const completed = requested.filter((url) => cache.has(url)).length;
      setProgress((previous) =>
        previous?.total === total && previous.completed === completed
          ? previous
          : {completed, total}
      );
      setHatsLoading(Boolean(active.size || queue.current.length));
    }
    /** Fill free slots without restarting overlapping scans after a camera change. */
    function schedule() {
      while (active.size < (cloud ? 2 : 3) && queue.current.length) {
        const url = queue.current.shift()!;
        const controller = new AbortController();
        active.set(url, controller);
        void scan(url, controller);
      }
      publish();
    }
    /** Commit only complete samples to the bounded cache. */
    async function scan(url: string, controller: AbortController) {
      try {
        for await (const sample of readGaiaStarSector(
          hatsSource!,
          url.slice(prefix.length),
          controller.signal,
          cloud
        )) {
          if (controller.signal.aborted) return;
          samples.set(url, sample);
          refresh.current();
        }
        if (controller.signal.aborted) return;
        const sector = samples.get(url);
        if (sector) cache.set(url, sector);
        if (cache.size > 24) cache.delete(cache.keys().next().value!);
      } catch (error) {
        if (!controller.signal.aborted) setHatsStatus(String(error));
      } finally {
        if (!controller.signal.aborted) {
          samples.delete(url);
          active.delete(url);
          refresh.current();
        }
      }
    }
    refresh.current = schedule;
    schedule();
  }, [liveGaia, hatsSource, sectorKey, cloud, prefix]);
  const hatsStars = React.useMemo(() => sectors.flatMap((sector) => sector.stars), [sectors]);
  const overviewNames = React.useMemo(
    () => new Set([...overview, ...(catalogs.stars || [])].map((star) => star.name)),
    [overview, catalogs.stars]
  );
  const detailStars = React.useMemo(
    () =>
      liveGaia
        ? hatsStars.filter(
            (star) => star.cloudName === cloud?.galaxy.name && !overviewNames.has(star.name)
          )
        : [],
    [liveGaia, hatsStars, overviewNames, cloud]
  );

  return {
    sectors,
    progress,
    hatsStatus,
    hatsLoading,
    sectorKey,
    detailStars,
    openingIndex: !hatsSource
  };
}

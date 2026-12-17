// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import {CATALOG_KEYS, loadCatalog, loadOverview, type Catalog, type SkyObject} from './catalog';
import {createModelAtlas} from './models';
import type {BrightnessMode} from './photometry';
import {getCloud} from './gaia-hats-stars';
import {DESTINATIONS, galaxyView, useAtlasCamera} from './use-atlas-camera';
import {useAtlasStream} from './use-atlas-stream';
import {useGalaxyImage} from './galaxy-image';

/** Assemble the state shared by the deck.gl canvas and the docked controls. */
export function useAtlas(assetPath: string) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [catalogs, setCatalogs] = useState<Partial<Record<Catalog, SkyObject[]>>>({});
  const [overview, setOverview] = useState<SkyObject[]>([]);
  const [exposure, setExposure] = useState(1);
  const [visible, setVisible] = useState<Record<Catalog, boolean>>({
    stars: true,
    planets: false,
    holes: false,
    galaxies: true
  });
  const [atlas] = useState(createModelAtlas);
  const [brightness, setBrightness] = useState<BrightnessMode>('absolute');
  const [showAxis, setShowAxis] = useState(true);
  const [photographs, setPhotographs] = useState(true);
  const [error, setError] = useState('');
  const [streaming, setStreaming] = useState(true);
  const [mapSize, setMapSize] = useState({width: 0, height: 0});
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const observer = new ResizeObserver(([entry]) =>
      setMapSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height
      })
    );
    observer.observe(map);
    return () => observer.disconnect();
  }, []);

  const camera = useAtlasCamera(catalogs.galaxies, mapSize.height, setVisible, setStreaming);
  const {galaxy, density, view, orbit, setFocus, setView} = camera;
  useEffect(() => {
    const controller = new AbortController();
    loadOverview(controller.signal)
      .then(setOverview)
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    Promise.all(
      CATALOG_KEYS.map(async (key) => [key, await loadCatalog(key, controller.signal)] as const)
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        const loaded = Object.fromEntries(entries);
        setCatalogs(loaded);
        const destination = new URLSearchParams(window.location.search).get('target');
        const galaxy = loaded.galaxies?.find((item: SkyObject) =>
          item.name === 'Andromeda (M31)'
            ? destination === 'm31-3d'
            : item.name.toLowerCase() + '-3d' === destination
        );
        if (galaxy) {
          setFocus(galaxy);
          setView(galaxyView(galaxy, mapRef.current?.clientHeight || 700));
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(String(reason));
      });
    return () => controller.abort();
  }, []);
  const highlights = [
    ...(catalogs.planets || []),
    ...(catalogs.holes || []),
    ...(catalogs.galaxies || []).filter((object) =>
      DESTINATIONS.some(({name}) => name === object.name)
    )
  ];
  const cloud = React.useMemo(() => getCloud(galaxy), [galaxy]);
  const liveGaia =
    !density && streaming && visible.stars && (cloud ? view.zoom > -7 : !galaxy && view.zoom > -4);

  const stream = useAtlasStream({view, mapSize, cloud, liveGaia, orbit, catalogs, overview});
  const {detailStars, hatsLoading, openingIndex} = stream;
  const loadingMessage =
    liveGaia && hatsLoading
      ? !openingIndex
        ? 'Streaming Gaia stars…'
        : 'Opening Gaia partition index…'
      : !error && (!catalogs.stars || !overview.length)
        ? 'Loading catalogs…'
        : '';
  const survey = useGalaxyImage(
    galaxy,
    photographs && visible.galaxies,
    view,
    detailStars.length,
    Math.max(mapSize.width, mapSize.height)
  );
  const waitingForImage =
    galaxy && photographs && visible.galaxies && !survey.layer && !survey.status;

  return {
    assetPath,
    camera,
    stream,
    atlas,
    mapRef,
    catalogs,
    overview,
    exposure,
    setExposure,
    visible,
    setVisible,
    brightness,
    setBrightness,
    showAxis,
    setShowAxis,
    photographs,
    setPhotographs,
    error,
    highlights,
    streaming,
    setStreaming,
    cloud,
    liveGaia,
    loadingMessage,
    survey,
    waitingForImage
  };
}
/** Shared view state inferred from the hook to keep the example's components in sync. */
export type AtlasState = ReturnType<typeof useAtlas>;

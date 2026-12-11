// SPDX-License-Identifier: MIT
import React, {useEffect, useRef, useState} from 'react';
import type {OrbitViewState} from '@deck.gl/core';
import type {Catalog, SkyObject} from './catalog';
import {getCloud} from './gaia-hats-stars';

export const HOME: OrbitViewState = {
  target: [0, 0, 0],
  rotationX: -61,
  rotationOrbit: 59,
  zoom: -1.65,
  minZoom: -18,
  maxZoom: 8
};
export const DESTINATIONS = [
  {
    name: 'LMC',
    label: 'LMC',
    title: 'Large Magellanic Cloud (LMC)',
    image: 'lmc.jpg'
  },
  {
    name: 'SMC',
    label: 'SMC',
    title: 'Small Magellanic Cloud (SMC)',
    image: 'smc.jpg'
  },
  {
    name: 'Andromeda (M31)',
    label: 'M31',
    title: 'Andromeda (M31)',
    image: 'm31.jpg'
  }
];
/** Frame a galaxy with east to the left and north upwards, matching DSS2. */
export function galaxyView(galaxy: SkyObject, height: number): OrbitViewState {
  return {
    ...HOME,
    target: galaxy.position,
    rotationOrbit: 90 - galaxy.rightAscension,
    rotationX: -galaxy.declination,
    zoom: Math.max(
      -18,
      Math.min(8, Math.log2((height * 0.81) / ((galaxy.diameterKpc || 1) * 1000)))
    )
  };
}
export const STOPS = [
  {label: 'Nearby stars', zoom: 3.5},
  {label: 'Gaia overview', zoom: HOME.zoom},
  {label: 'Local Group', zoom: -12},
  {label: 'Nearby galaxies', zoom: -15.5}
];

/** Own the orbit, focus, picking state and cancellable flights for the 3D view. */
export function useAtlasCamera(
  galaxies: SkyObject[] | undefined,
  height: number,
  setVisible: React.Dispatch<React.SetStateAction<Record<Catalog, boolean>>>,
  setStreaming: (value: boolean) => void
) {
  const [view, setView] = useState(HOME);
  const [focus, setFocus] = useState<SkyObject>();
  const [density, setDensity] = useState<'Face-on' | 'Edge-on'>();
  const [orbit, setOrbit] = useState(false);
  const [tour, setTour] = useState(-1);
  /** Give manual navigation priority over scheduled motion. */
  function stopMotion() {
    cancelAnimationFrame(flight.current);
    setTour(-1);
    setOrbit(false);
    setDensity(undefined);
  }
  const flight = useRef(0);
  useEffect(() => () => cancelAnimationFrame(flight.current), []);
  const [selection, setSelection] = useState<SkyObject>();
  const [hover, setHover] = useState<{object: SkyObject; x: number; y: number}>();
  useEffect(() => {
    if (!selection) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelection(undefined);
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [selection]);
  const galaxy = React.useMemo(() => {
    /** Resolve imagery only around the current orbit target. */
    const near = (item: SkyObject) =>
      Math.hypot(...view.target.map((value, index) => value - item.position[index])) <
      Math.max(300, (item.diameterKpc || 1) * 750);
    if (focus && near(focus)) return focus;
    return galaxies?.find(
      (item) => DESTINATIONS.some(({name}) => name === item.name) && near(item)
    );
  }, [focus, galaxies, view.target]);
  /** Pull back during long flights so both endpoints remain in context. */
  function navigate(destination: OrbitViewState, object?: SkyObject) {
    cancelAnimationFrame(flight.current);
    setHover(undefined);
    setSelection(undefined);
    setFocus(object?.catalog === 'galaxies' ? object : undefined);
    const start = performance.now();
    const distance = Math.hypot(
      ...destination.target.map((value, index) => value - view.target[index])
    );
    const middle = Math.min(
      view.zoom,
      destination.zoom,
      Math.log2((height || 700) / Math.max(distance, 1))
    );
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500;
    const angle =
      (((((destination.rotationOrbit ?? 0) - (view.rotationOrbit ?? 0)) % 360) + 540) % 360) - 180;
    /** Ease the orbit and zoom around the midpoint of the flight. */
    function animate(now: number) {
      const time = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      if (time >= 1) {
        setView(destination);
        if (object && object.catalog !== 'galaxies') setSelection(object);
        return;
      }
      const fraction = time * time * (3 - 2 * time);
      const weight = Math.sin(Math.PI * time);
      const blend = (from: number, to: number) => from + (to - from) * fraction;
      setView({
        ...HOME,
        target: destination.target.map((value, index) => blend(view.target[index], value)) as [
          number,
          number,
          number
        ],
        rotationOrbit: (view.rotationOrbit || 0) + angle * fraction,
        rotationX: blend(view.rotationX || 0, destination.rotationX || 0),
        zoom: blend(view.zoom, destination.zoom) * (1 - weight) + middle * weight
      });
      flight.current = requestAnimationFrame(animate);
    }
    flight.current = requestAnimationFrame(animate);
  }
  /** Center the camera on a picked object, keeping the target in the orbit plane. */
  function approach(object: SkyObject) {
    setVisible((previous) => ({
      ...previous,
      [object.catalog]: true,
      ...(getCloud(object) ? {stars: true} : {})
    }));
    if (getCloud(object)) setStreaming(true);
    navigate(
      object.catalog === 'galaxies'
        ? galaxyView(object, height || 700)
        : {
            ...HOME,
            target: object.position,
            rotationX: view.rotationX,
            rotationOrbit: view.rotationOrbit,
            zoom: Math.min(8, Math.max(2, view.zoom + 2))
          },
      object
    );
  }
  useEffect(() => {
    if (!orbit) return;
    const timer = setInterval(
      () =>
        setView((previous) => ({
          ...previous,
          rotationOrbit: ((previous.rotationOrbit || 0) + 0.075) % 360
        })),
      50
    );
    return () => clearInterval(timer);
  }, [orbit]);
  useEffect(() => {
    if (tour < 0) return;
    if (tour < 2) navigate({...HOME, zoom: STOPS[tour].zoom});
    else {
      const destination = galaxies?.find((item) => item.name === DESTINATIONS[tour - 2].name);
      if (destination) approach(destination);
    }
    const timer = setTimeout(() => setTour(tour === DESTINATIONS.length + 1 ? -1 : tour + 1), 8500);
    return () => clearTimeout(timer);
  }, [tour]);

  return {
    view,
    setView,
    focus,
    setFocus,
    galaxy,
    density,
    setDensity,
    orbit,
    setOrbit,
    tour,
    setTour,
    stopMotion,
    selection,
    setSelection,
    hover,
    setHover,
    navigate,
    approach
  };
}

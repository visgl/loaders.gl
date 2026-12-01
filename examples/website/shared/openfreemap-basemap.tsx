// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import React from 'react';
import {BasemapLayer} from '@tangram.gl/basemap-layers';

/** Creates a non-pickable OpenFreeMap basemap to place before the example's data layers. */
export function createOpenFreeMapBasemap(style: 'positron' | 'dark'): BasemapLayer {
  return new BasemapLayer({
    id: 'openfreemap-basemap',
    style: `https://tiles.openfreemap.org/styles/${style}`,
    pickable: false
  });
}

/** Shows the OpenFreeMap tile attribution on standalone and embedded maps. */
export function OpenFreeMapAttribution() {
  return (
    <div
      style={{
        position: 'absolute',
        right: 0,
        bottom: 0,
        padding: '0 5px',
        background: 'rgba(255, 255, 255, 0.9)',
        fontSize: 11
      }}
    >
      <a href="https://openfreemap.org/">OpenFreeMap</a> · ©{' '}
      <a href="https://openmaptiles.org/">OpenMapTiles</a> · Data from{' '}
      <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
    </div>
  );
}

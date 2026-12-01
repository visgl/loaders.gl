// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import React from 'react';
import {BasemapLayer} from '@tangram.gl/basemap-layers';

/** OpenFreeMap styles used by the raster examples. */
type OpenFreeMapStyle = 'positron' | 'dark';

/** Creates a non-pickable OpenFreeMap basemap to place before the example's data layers. */
export function createOpenFreeMapBasemap(style: OpenFreeMapStyle): BasemapLayer {
  return new BasemapLayer({
    id: 'openfreemap-basemap',
    style: `https://tiles.openfreemap.org/styles/${style}`,
    pickable: false
  });
}

/** Opens attribution links without replacing the example page. */
const attributionLinkProps = {
  target: '_blank',
  rel: 'noopener noreferrer',
  style: {color: 'inherit', textDecoration: 'underline'}
} as const;

/** Shows the OpenFreeMap tile attribution in the basemap's color scheme. */
export function OpenFreeMapAttribution({style}: {style: OpenFreeMapStyle}) {
  return (
    <div
      style={{
        position: 'absolute',
        right: 0,
        bottom: 0,
        padding: '0 5px',
        background: style === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)',
        color: style === 'dark' ? '#dce6ef' : '#203047',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 11
      }}
    >
      <a {...attributionLinkProps} href="https://openfreemap.org/">OpenFreeMap</a> · ©{' '}
      <a {...attributionLinkProps} href="https://openmaptiles.org/">OpenMapTiles</a> · Data from{' '}
      <a {...attributionLinkProps} href="https://www.openstreetmap.org/copyright">
        OpenStreetMap
      </a>
    </div>
  );
}

// SPDX-License-Identifier: MIT
import React from 'react';
import type {Viewport} from '@deck.gl/core';
import {getEquatorialPosition} from './catalog';

/** Approximate J2000 position of Sagittarius A* using the GRAVITY distance of 8.277 kpc. */
export const GALACTIC_CENTER = getEquatorialPosition(266.41684, -29.00781, 8277);
/** IAU Galactic north pole expressed in equatorial coordinates. */
const NORTH = getEquatorialPosition(192.85948, 27.12825, 1);

/** Project an unbounded line through Sgr A*; the orthographic viewport clips its visible span. */
export function GalacticAxis({viewport}: {viewport: Viewport}) {
  const {width, height} = viewport;
  const [centerX, centerY] = viewport.project(GALACTIC_CENTER);
  const [poleX, poleY] = viewport.project(
    GALACTIC_CENTER.map((value, index) => value + NORTH[index] * 1000)
  );
  const length = Math.hypot(poleX - centerX, poleY - centerY);
  if (length < 1e-9) return null;
  const east = (poleX - centerX) / length,
    down = (poleY - centerY) / length;
  const along = (width / 2 - centerX) * east + (height / 2 - centerY) * down;
  const x = centerX + along * east,
    y = centerY + along * down,
    span = Math.hypot(width, height);
  return (
    <svg
      aria-label="Galactic pole axis through Sagittarius A*"
      width={width}
      height={height}
      style={{pointerEvents: 'none', overflow: 'hidden'}}
    >
      <line
        x1={x - span * east}
        y1={y - span * down}
        x2={x + span * east}
        y2={y + span * down}
        stroke="#a8c9df"
        strokeOpacity={0.32}
        strokeWidth={1}
      />
    </svg>
  );
}

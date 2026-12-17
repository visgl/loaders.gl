// SPDX-License-Identifier: MIT
import React from 'react';
import type {SkyObject} from './catalog';

/** Count the fixed sample in a solar-centered square, with Galactic north up in profile. */
export function countStars(stars: SkyObject[], edgeOn: boolean) {
  const bins = new Uint32Array(200 * 200);
  const longitude = (192.85948 * Math.PI) / 180;
  const latitude = (27.12825 * Math.PI) / 180;
  let total = 0;
  for (const {
    position: [x, y, z]
  } of stars) {
    const across = y * Math.cos(longitude) - x * Math.sin(longitude);
    const along = x * Math.cos(longitude) + y * Math.sin(longitude);
    const up = edgeOn
      ? along * Math.cos(latitude) + z * Math.sin(latitude)
      : z * Math.cos(latitude) - along * Math.sin(latitude);
    const column = Math.floor(across / 40) + 100;
    const row = 99 - Math.floor(up / 40);
    if (column >= 0 && column < 200 && row >= 0 && row < 200) {
      bins[row * 200 + column]++;
      total++;
    }
  }
  return {bins, total, maximum: Math.max(...bins)};
}

/** Keep empty bins transparent and avoid interpolating counts between cells. */
export function Density({stars, edgeOn}: {stars: SkyObject[]; edgeOn: boolean}) {
  const {bins, total, maximum} = React.useMemo(() => countStars(stars, edgeOn), [stars, edgeOn]);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, 200, 200);
    bins.forEach((count, index) => {
      if (!count) return;
      const fraction = Math.log1p(count) / Math.log1p(maximum);
      context.fillStyle =
        'rgb(' +
        255 * fraction ** 2 +
        ',' +
        (62 + 190 * fraction) +
        ',' +
        (130 + 125 * fraction) +
        ')';
      context.fillRect(index % 200, Math.floor(index / 200), 1, 1);
    });
  }, [bins, maximum]);
  return (
    <section className="gaia-density">
      <strong>Solar neighborhood · {edgeOn ? 'Edge-on' : 'Face-on'}</strong>
      <canvas width={200} height={200} ref={canvas} aria-label="Projected Gaia sample counts" />
      <span>{total.toLocaleString()} sampled stars · 8 kpc across</span>
      <span>1 – {maximum} per 40 pc square · logarithmic color</span>
      <small>
        Fixed overview only. Parallax selection limits distant counts. Empty cells may contain
        unobserved stars.
      </small>
    </section>
  );
}

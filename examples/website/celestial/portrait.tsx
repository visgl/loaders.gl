// SPDX-License-Identifier: MIT
import React, {useEffect, useRef} from 'react';
import type {SkyObject} from './catalog';
import {getStarColor} from './photometry';

/** Render a small illustrative portrait only while an object is selected. */
export function Portrait({object}: {object: SkyObject}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const image = context.createImageData(192, 144);
    const color = getStarColor(object);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    /** Approximate the wrapped far disk and limb light in normalized image coordinates. */
    function draw() {
      if (!context) return;
      const phase = reduced.matches ? 0 : performance.now() / 1700;
      for (let index = 0; index < 192 * 144; index++) {
        const horizontal = ((index % 192) - 96) / 56;
        const vertical = (Math.floor(index / 192) - 72) / 56;
        const radius = Math.hypot(horizontal, vertical);
        const depth = Math.sqrt(Math.max(0, 1 - radius * radius));
        const longitude = Math.atan2(horizontal, depth) + phase;
        let red, green, blue;
        if (object.catalog === 'holes') {
          const bend = 0.39 / Math.max(0.04, radius * radius);
          const east = horizontal * (1 - bend);
          const north = vertical * (1 - bend);
          const distance = Math.hypot(east, north * 5);
          const azimuth = Math.atan2(north * 5, east);
          const disk = Math.exp(-(((distance - 0.89) / 0.41) ** 2));
          const ripple = Math.sin(6 * azimuth + 19 * distance - (7 * phase) / (distance + 0.2));
          const light =
            radius < 0.48
              ? 0
              : disk * (1 + 0.23 * ripple) * (1 - 0.47 * horizontal) +
                0.88 * Math.exp(-(((radius - 0.5) / 0.025) ** 2));
          red = 420 * light;
          green = 218 * light;
          blue = 116 * light * light;
        } else if (object.catalog === 'planets') {
          const sun = Math.max(0, 0.64 * depth - 0.62 * horizontal - 0.45 * vertical);
          const scatter = Math.exp(-Math.abs(1 - radius) * 23) * (0.23 + sun);
          const bands =
            0.5 + 0.5 * Math.sin(31 * vertical + Math.sin(4 * longitude + 9 * vertical));
          const surface = radius < 1 ? 0.09 + sun : 0;
          red = surface * (165 + 85 * bands) + 82 * scatter;
          green = surface * (88 + 115 * bands) + 170 * scatter;
          blue = surface * (64 + 102 * bands) + 320 * scatter;
        } else {
          const cells =
            Math.sin(34 * longitude + Math.sin(70 * vertical)) *
            Math.cos(58 * vertical + Math.sin(20 * longitude));
          const intensity =
            radius < 1 ? 0.64 + 0.54 * depth + 0.11 * cells : 0.48 * Math.exp(-11 * (radius - 1));
          red = color[0] * intensity;
          green = color[1] * intensity;
          blue = color[2] * intensity;
        }
        image.data[index * 4] = red;
        image.data[index * 4 + 1] = green;
        image.data[index * 4 + 2] = blue;
        image.data[index * 4 + 3] = 255;
      }
      context.putImageData(image, 0, 0);
    }
    draw();
    if (reduced.matches) return;
    const timer = setInterval(draw, 66);
    return () => clearInterval(timer);
  }, [object]);
  return <canvas ref={canvas} width={192} height={144} aria-label="Illustrative model" />;
}

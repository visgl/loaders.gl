// SPDX-License-Identifier: MIT
import type {SkyObject} from './catalog';

/** Atlas cells have transparent borders to isolate the mipmapped symbols. */
const CELL_SIZE = 128;
const FLATTENING = [0.22, 0.42, 0.65, 0.9];

/** Choose an illustrative profile using the catalog morphology and apparent axial ratio. */
export function getModelName(object: SkyObject): string {
  if (object.catalog === 'planets') return 'planet';
  if (object.catalog === 'holes') return 'black-hole';
  const ratio = object.axisRatio || 0.75;
  const bin = FLATTENING.reduce(
    (best, value, index) =>
      Math.abs(value - ratio) < Math.abs(FLATTENING[best] - ratio) ? index : best,
    0
  );
  return `${object.profile}-${bin}`;
}

/** Readable screen diameter with a physical-size contribution when the galaxy is resolved. */
export function getModelSize(object: SkyObject, zoom: number): number {
  if (object.catalog === 'holes' && object.massSolar)
    return object.massSolar * 3.6 * Math.max(0.08, 2 ** Math.min(0, zoom + 4));
  if (object.catalog !== 'galaxies')
    return Math.max(4, Math.min(30, 30 * 2 ** Math.min(0, zoom + 4)));
  const diameter = object.diameterKpc || 1;
  return Math.min(72, Math.max(10 + 3.5 * Math.log2(1 + diameter), diameter * 1000 * 2 ** zoom));
}

/** Render a Lambert-shaded banded sphere, a black-hole silhouette, or a galaxy light profile. */
function paintModel(context: CanvasRenderingContext2D, model: string, ratio: number) {
  const image = context.createImageData(CELL_SIZE, CELL_SIZE);
  for (let row = 0; row < CELL_SIZE; row++)
    for (let column = 0; column < CELL_SIZE; column++) {
      const horizontal = (column + 0.5 - CELL_SIZE / 2) / (CELL_SIZE * 0.46);
      const vertical = (row + 0.5 - CELL_SIZE / 2) / (CELL_SIZE * 0.46);
      const east = horizontal * 0.94 - vertical * 0.342;
      const north = horizontal * 0.342 + vertical * 0.94;
      let red = 0,
        green = 0,
        blue = 0,
        opacity = 0;
      if (model === 'planet') {
        const radiusSquared = (east * east + north * north) / 0.76;
        if (radiusSquared > 1) continue;
        const depth = Math.sqrt(1 - radiusSquared);
        const light = 0.16 + 0.84 * Math.max(0, -0.55 * east - 0.45 * north + 0.66 * depth);
        const band = 0.5 + 0.5 * Math.sin(28 * north + 0.85 * Math.sin(5 * east + 3 * north));
        red = (182 + 62 * band) * light;
        green = (111 + 100 * band) * light;
        blue = (86 + 96 * band) * light;
        opacity = Math.min(1, (1 - Math.sqrt(radiusSquared)) * 50);
      } else if (model === 'black-hole') {
        const radius = Math.hypot(east, north);
        // The far side bends above the shadow. The approaching limb appears hotter.
        const diskRadius = Math.hypot(east, north / 0.18);
        const disk = Math.exp(-((diskRadius - 0.63) ** 2) / 0.055);
        const arcRadius = Math.hypot(east, north / (north < 0 ? 1.1 : 0.72));
        const arc = Math.exp(-((arcRadius - 0.44) ** 2) / 0.0045);
        const approaching = Math.max(0, Math.min(1, 0.5 - east));
        const light = Math.min(
          1,
          ((north > 0 || radius > 0.42 ? disk : 0) + arc) * (0.58 + approaching)
        );
        red = 255;
        green = 108 + 135 * light;
        blue = 40 + 150 * light * approaching;
        opacity = light;
        if (radius < 0.39) {
          red *= light;
          green *= light;
          blue *= light;
          opacity = 1;
        }
      } else {
        const radius = Math.hypot(east, north / ratio);
        if (radius > 1) continue;
        const angle = Math.atan2(north / ratio, east);
        const core = Math.exp(-8 * radius);
        const envelope = Math.exp(-2.2 * radius) * (1 - radius);
        const arms =
          model === 'spiral' ? 0.5 + 0.5 * Math.cos(2 * angle - 9 * Math.log1p(3 * radius)) : 0;
        const knots =
          model === 'irregular'
            ? 0.5 +
              0.5 * Math.sin(east * 15 + 3 * Math.sin((11 * north) / ratio)) * Math.cos(6 * angle)
            : 0;
        const structure = arms + knots;
        red = 210 + 45 * core;
        green = 178 + 70 * core + 22 * structure;
        blue = 144 + 90 * core + 100 * structure;
        opacity = Math.min(
          1,
          2.4 * core + envelope * (model === 'smooth' ? 2.4 : 0.9 + 3 * structure)
        );
      }
      const offset = 4 * (row * CELL_SIZE + column);
      image.data[offset] = red;
      image.data[offset + 1] = green;
      image.data[offset + 2] = blue;
      image.data[offset + 3] = opacity * 255;
    }
  context.putImageData(image, 0, 0);
}

/** Build one small shared icon texture; individual catalog rows never allocate textures. */
export function createModelAtlas() {
  const profiles = ['smooth', 'spiral', 'irregular', 'unknown'];
  const entries = profiles.flatMap((profile) =>
    FLATTENING.map((ratio, index) => ({name: `${profile}-${index}`, profile, ratio}))
  );
  entries.push(
    ...['planet', 'black-hole', 'star'].map((profile) => ({name: profile, profile, ratio: 1}))
  );
  const atlas = document.createElement('canvas');
  atlas.width = CELL_SIZE * 4;
  atlas.height = CELL_SIZE * Math.ceil(entries.length / 4);
  const context = atlas.getContext('2d')!;
  const tile = document.createElement('canvas');
  tile.width = tile.height = CELL_SIZE;
  const tileContext = tile.getContext('2d')!;
  const mapping: Record<
    string,
    {x: number; y: number; width: number; height: number; mask: boolean}
  > = {};
  const portraits: Record<string, string> = {};
  entries.forEach(({name, profile, ratio}, index) => {
    if (profile === 'star') {
      const center = CELL_SIZE / 2;
      tileContext.clearRect(0, 0, CELL_SIZE, CELL_SIZE);
      const glow = tileContext.createRadialGradient(center, center, 0, center, center, center - 2);
      for (const [distance, alpha] of [
        [0, 1],
        [0.22, 1],
        [0.42, 0.65],
        [0.7, 0.15],
        [1, 0]
      ]) {
        glow.addColorStop(distance, `rgba(255,255,255,${alpha})`);
      }
      tileContext.fillStyle = glow;
      tileContext.fillRect(0, 0, CELL_SIZE, CELL_SIZE);
    } else {
      paintModel(tileContext, profile, ratio);
    }
    const x = (index % 4) * CELL_SIZE,
      y = Math.floor(index / 4) * CELL_SIZE;
    context.drawImage(tile, x, y);
    mapping[name] = {x, y, width: CELL_SIZE, height: CELL_SIZE, mask: profile === 'star'};
    if (profile === 'planet' || profile === 'black-hole' || name === 'spiral-2')
      portraits[name] = tile.toDataURL();
  });
  return {image: atlas.toDataURL(), mapping, portraits};
}

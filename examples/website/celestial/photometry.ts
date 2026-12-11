// SPDX-License-Identifier: MIT
import type {SkyObject} from './catalog';

/** Gaia magnitudes compared at 10 pc or as observed from Earth. */
export type BrightnessMode = 'absolute' | 'apparent';

/** Illustrative display colors sampled along Gaia's BP minus RP magnitude axis. */
const PALETTE = [
  [-0.4, 147, 184, 255],
  [0.35, 210, 225, 255],
  [0.85, 255, 246, 222],
  [1.6, 255, 212, 157],
  [2.7, 255, 166, 111],
  [4.5, 223, 108, 82]
];

/** Interpolate a display hue from BP−RP, with neutral gray for missing color. */
export function getStarColor(star: SkyObject): [number, number, number] {
  if (star.bpRp === undefined) return [178, 178, 178];
  const color = Math.max(PALETTE[0][0], Math.min(PALETTE[PALETTE.length - 1][0], star.bpRp));
  const end = PALETTE.findIndex((stop) => stop[0] >= color);
  const upper = PALETTE[end],
    lower = PALETTE[Math.max(0, end - 1)];
  const fraction = end ? (color - lower[0]) / (upper[0] - lower[0]) : 0;
  const channel = (index: number) =>
    Math.round(lower[index] + fraction * (upper[index] - lower[index]));
  return [channel(1), channel(2), channel(3)];
}

/** Compress the magnitude range into visible screen diameters for the soft star sprites. */
export function getStarSize(star: SkyObject, mode: BrightnessMode): number {
  const magnitude = mode === 'absolute' ? star.absoluteG : star.apparentG;
  if (magnitude === undefined) return 5;
  const reference = mode === 'absolute' ? 0 : 11;
  return 4 + 78 / (1 + 2 ** ((magnitude - reference + 1.9) / 1.32));
}

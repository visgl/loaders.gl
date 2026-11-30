// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {FITSHeader} from './fits-header';

/** Linear world coordinate system of a two dimensional FITS image (FITS Standard 4.0, section 8). */
export type FITSWCS = {
  /** Coordinate types of axis 1 and axis 2. */
  ctype: [string, string];
  /** Units of axis 1 and axis 2. Empty when absent. */
  cunit: [string, string];
  /** Reference pixel, 1-based as in FITS. */
  crpix: [number, number];
  /** World coordinate at the reference pixel. */
  crval: [number, number];
  /** Coordinate step per pixel. `[1, 1]` when a CD matrix gives the scale. */
  cdelt: [number, number];
  /** Rotation and skew matrix. Rows are world axes, columns are pixel axes. */
  pc: [[number, number], [number, number]];
};

/**
 * Reads the linear WCS of a two dimensional FITS image header.
 *
 * Precedence: CDi_j matrix, then PCi_j with CDELTi, then CROTA2 or CROTA, then identity.
 * A missing CDi_j key is 0. A missing or non-numeric CDELTi is 1.
 *
 * CROTA2 (or CROTA when CROTA2 is absent) uses the legacy definition, which keeps the CDELT
 * ratio terms (Calabretta and Greisen 2002, section 6.1):
 * `PC1_1 = cos`, `PC1_2 = -sin x CDELT2 / CDELT1`, `PC2_1 = sin x CDELT1 / CDELT2`,
 * `PC2_2 = cos`. When CDELT1 or CDELT2 is 0, the ratio is 1.
 * @param header Header of an image HDU.
 * @returns The WCS, or null when `NAXIS` is below 2 or `CTYPE1` is absent.
 */
export function getFITSWCS(header: FITSHeader): FITSWCS | null {
  const axisCount = header.getNumber('NAXIS');
  if (axisCount === undefined || axisCount < 2 || !header.has('CTYPE1')) {
    return null;
  }
  const readNumber = (key: string, fallback: number): number => header.getNumber(key) ?? fallback;
  const readString = (key: string): string => header.getString(key) ?? '';

  let cdelt: [number, number] = [readNumber('CDELT1', 1), readNumber('CDELT2', 1)];
  let pc: [[number, number], [number, number]];
  if (['CD1_1', 'CD1_2', 'CD2_1', 'CD2_2'].some(key => header.has(key))) {
    cdelt = [1, 1];
    pc = [
      [readNumber('CD1_1', 0), readNumber('CD1_2', 0)],
      [readNumber('CD2_1', 0), readNumber('CD2_2', 0)]
    ];
  } else if (['PC1_1', 'PC1_2', 'PC2_1', 'PC2_2'].some(key => header.has(key))) {
    pc = [
      [readNumber('PC1_1', 1), readNumber('PC1_2', 0)],
      [readNumber('PC2_1', 0), readNumber('PC2_2', 1)]
    ];
  } else {
    const rotation = header.getNumber('CROTA2') ?? header.getNumber('CROTA');
    if (rotation !== undefined) {
      const angle = (rotation * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const [step1, step2] = cdelt;
      const hasRatio = step1 !== 0 && step2 !== 0;
      const secondOverFirst = hasRatio ? step2 / step1 : 1;
      const firstOverSecond = hasRatio ? step1 / step2 : 1;
      pc = [
        [cos, -sin * secondOverFirst],
        [sin * firstOverSecond, cos]
      ];
    } else {
      pc = [
        [1, 0],
        [0, 1]
      ];
    }
  }
  return {
    ctype: [readString('CTYPE1'), readString('CTYPE2')],
    cunit: [readString('CUNIT1'), readString('CUNIT2')],
    crpix: [readNumber('CRPIX1', 0), readNumber('CRPIX2', 0)],
    crval: [readNumber('CRVAL1', 0), readNumber('CRVAL2', 0)],
    cdelt,
    pc
  };
}

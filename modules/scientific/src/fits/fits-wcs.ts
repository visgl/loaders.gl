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
 * Precedence: CDi_j matrix, then PCi_j with CDELTi, then CROTA2 or CROTA, then identity.
 * @param header Header of an image HDU.
 * @returns The WCS, or null when `NAXIS` is below 2 or `CTYPE1` is absent.
 */
export function getFITSWCS(header: FITSHeader): FITSWCS | null {
  const naxis = header.getNumber('NAXIS');
  if (naxis === undefined || naxis < 2 || !header.has('CTYPE1')) {
    return null;
  }
  const num = (key: string, fallback: number): number => header.getNumber(key) ?? fallback;
  const str = (key: string): string => header.getString(key) ?? '';

  let cdelt: [number, number] = [num('CDELT1', 1), num('CDELT2', 1)];
  let pc: [[number, number], [number, number]];
  if (['CD1_1', 'CD1_2', 'CD2_1', 'CD2_2'].some(key => header.has(key))) {
    cdelt = [1, 1];
    pc = [
      [num('CD1_1', 0), num('CD1_2', 0)],
      [num('CD2_1', 0), num('CD2_2', 0)]
    ];
  } else if (['PC1_1', 'PC1_2', 'PC2_1', 'PC2_2'].some(key => header.has(key))) {
    pc = [
      [num('PC1_1', 1), num('PC1_2', 0)],
      [num('PC2_1', 0), num('PC2_2', 1)]
    ];
  } else {
    const rotation = header.getNumber('CROTA2') ?? header.getNumber('CROTA');
    if (rotation !== undefined) {
      const angle = (rotation * Math.PI) / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      pc = [
        [cos, -sin],
        [sin, cos]
      ];
    } else {
      pc = [
        [1, 0],
        [0, 1]
      ];
    }
  }
  return {
    ctype: [str('CTYPE1'), str('CTYPE2')],
    cunit: [str('CUNIT1'), str('CUNIT2')],
    crpix: [num('CRPIX1', 0), num('CRPIX2', 0)],
    crval: [num('CRVAL1', 0), num('CRVAL2', 0)],
    cdelt,
    pc
  };
}

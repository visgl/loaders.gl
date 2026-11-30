import {expect, test} from 'vitest';
import {
  getAngularRadius,
  getGridLines,
  getLimb,
  getSolarGeometry,
  heliographicToHelioprojective,
  type SolarGeometry
} from '../../../examples/website/suvi-sun/src/solar-grid';

const geometry: SolarGeometry = {
  dsun: 147591230676.813,
  rsun: 696260000,
  b0: 0,
  l0: 0,
  crota: 0
};

test('getSolarGeometry reads header values with fallbacks', () => {
  const values: Record<string, number> = {
    DSUN_OBS: 1.5e11,
    RSUN_REF: 6.96e8,
    SOLAR_B0: 3
  };
  const result = getSolarGeometry({getNumber: (key: string) => values[key]});
  expect(result).toEqual({
    dsun: 1.5e11,
    rsun: 6.96e8,
    b0: 3,
    l0: 0,
    crota: 0
  });
});

test('getAngularRadius is about 973 arcsec', () => {
  expect(Math.abs(getAngularRadius(geometry) - 973)).toBeLessThan(0.5);
});

test('disk centre maps to the origin', () => {
  const [x, y] = heliographicToHelioprojective(0, 0, geometry)!;
  expect(Math.abs(x)).toBeLessThan(1e-6);
  expect(Math.abs(y)).toBeLessThan(1e-6);
});

test('east and west limb points lie on the limb', () => {
  const [x, y] = heliographicToHelioprojective(90, 0, geometry)!;
  expect(Math.abs(Math.hypot(x, y) - getAngularRadius(geometry))).toBeLessThan(0.5);
});

test('far side gives null', () => {
  expect(heliographicToHelioprojective(180, 0, geometry)).toBeNull();
});

test('equator is a horizontal line when b0 is zero', () => {
  for (let lon = -80; lon <= 80; lon += 10) {
    const [, y] = heliographicToHelioprojective(lon, 0, geometry)!;
    expect(Math.abs(y)).toBeLessThan(0.01);
  }
});

test('positive b0 moves the north pole toward the disk centre', () => {
  const tilted = {...geometry, b0: 7};
  const [, y] = heliographicToHelioprojective(0, 90, tilted)!;
  expect(y).toBeGreaterThan(0);
  expect(y).toBeLessThan(getAngularRadius(geometry));
});

test('grid lines stay inside the limb and the limb is closed', () => {
  const radius = getAngularRadius(geometry);
  const lines = getGridLines({...geometry, b0: 5, l0: 10});
  expect(lines.length).toBeGreaterThan(10);
  for (const line of lines) {
    for (const [x, y] of line) {
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(radius + 0.5);
    }
  }
  const limb = getLimb(geometry, 90);
  expect(limb).toHaveLength(91);
  expect(limb[0][0]).toBeCloseTo(limb[90][0], 6);
});

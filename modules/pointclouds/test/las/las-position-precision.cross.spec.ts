// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {MemoryLog} from 'probe.gl/log';
import {parse} from '@loaders.gl/core';
import {makeMeshArrowTable} from '@loaders.gl/core/schema-utils';
import {LASLoader} from '@loaders.gl/pointclouds/las';
import {LASWriter} from '@loaders.gl/pointclouds/las/bundled';
import {parseLAS, parseLASInBatches} from '../../src/las/lib/typescript/parse-las';
import {
  getFloat32Step,
  getLASFloat32PrecisionWarning
} from '../../src/las/lib/las-position-precision';

/** UTM-like positions: Float32 steps are 0.03125 m in X and 0.5 m in Y. */
const UTM_POSITIONS = [500000.12, 4900000.34, 12.5, 500010.56, 4900020.78, 13.25];
/** Local positions that Float32 holds at centimeter scale. */
const LOCAL_POSITIONS = [1.25, 2.5, 3.75, 100.5, 200.25, 10.125];

/** Encode a two-point LAS file with centimeter coordinate scale. */
function encodeLAS(positions: number[]): ArrayBuffer {
  const mesh = makeMeshArrowTable({
    POSITION: {value: new Float64Array(positions), size: 3}
  });
  return LASWriter.encodeSync!(mesh, {las: {scale: [0.01, 0.01, 0.01]}});
}

/** Return the warning texts that a memory log received. */
function getWarnings(log: MemoryLog): string[] {
  return log.messages
    .filter(message => message.type === 'warning')
    .map(message => String(message.message));
}

/** Yield small fragments so that the header arrives over several input chunks. */
function* splitInput(arrayBuffer: ArrayBuffer): Iterable<Uint8Array> {
  const bytes = new Uint8Array(arrayBuffer);
  for (let byteOffset = 0; byteOffset < bytes.length; byteOffset += 64) {
    yield bytes.subarray(byteOffset, byteOffset + 64);
  }
}

test('getFloat32Step returns the Float32 spacing at a magnitude', () => {
  expect(getFloat32Step(0)).toBe(0);
  expect(getFloat32Step(Number.NaN)).toBe(0);
  expect(getFloat32Step(1)).toBe(2 ** -23);
  expect(getFloat32Step(4_900_000)).toBe(0.5);
  expect(getFloat32Step(-4_900_000)).toBe(0.5);
  expect(Math.fround(4_900_000.25)).not.toBe(4_900_000.25);
});

test('getLASFloat32PrecisionWarning compares the header bounds with the scale', () => {
  const header = {
    pointsOffset: 0,
    pointsFormatId: 0,
    pointsStructSize: 20,
    pointsCount: 1,
    scale: [0.01, 0.01, 0.01] as [number, number, number],
    offset: [0, 0, 0] as [number, number, number],
    mins: [500000, 4900000, 0],
    maxs: [500010, 4900020, 10],
    totalToRead: 1,
    totalRead: 0,
    hasColor: false
  };
  expect(getLASFloat32PrecisionWarning(header)).toMatch(/axis X: Float32 step 0\.03125/);
  expect(getLASFloat32PrecisionWarning({...header, scale: [1, 1, 1]})).toBeNull();
  expect(getLASFloat32PrecisionWarning({...header, mins: undefined, maxs: undefined})).toBeNull();
  expect(
    getLASFloat32PrecisionWarning({...header, mins: [0, 4900000, 0], maxs: [10, 4900020, 10]})
  ).toMatch(/axis Y: Float32 step 0\.5 at 4900020/);
});

test('parseLAS warns once when Float32 positions lose the header precision', () => {
  const arrayBuffer = encodeLAS(UTM_POSITIONS);

  const log = new MemoryLog();
  parseLAS(arrayBuffer, {core: {log}});
  const warnings = getWarnings(log);
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toMatch(/Float32 positions lose precision/);
  expect(warnings[0]).toMatch(/las\.fp64: true/);

  const fp64Log = new MemoryLog();
  const table = parseLAS(arrayBuffer, {core: {log: fp64Log}, las: {fp64: true}});
  expect(getWarnings(fp64Log)).toEqual([]);
  const positions = table.data.getChild('POSITION')!.data[0].children[0].values;
  expect(positions).toBeInstanceOf(Float64Array);
  expect(positions[1]).toBeCloseTo(4900000.34, 6);
});

test('parseLAS does not warn for small coordinates', () => {
  const log = new MemoryLog();
  parseLAS(encodeLAS(LOCAL_POSITIONS), {core: {log}});
  expect(getWarnings(log)).toEqual([]);
});

test('parseLASInBatches warns once per stream', async () => {
  const log = new MemoryLog();
  let batchCount = 0;
  for await (const batch of parseLASInBatches(splitInput(encodeLAS(UTM_POSITIONS)), {
    core: {log, batchSize: 1}
  })) {
    batchCount += batch.data.numRows > 0 ? 1 : 0;
  }
  expect(batchCount).toBe(2);
  expect(getWarnings(log)).toHaveLength(1);

  const fp64Log = new MemoryLog();
  for await (const batch of parseLASInBatches(splitInput(encodeLAS(UTM_POSITIONS)), {
    core: {log: fp64Log, batchSize: 1},
    las: {fp64: true}
  })) {
    void batch;
  }
  expect(getWarnings(fp64Log)).toEqual([]);
});

test('LASLoader passes the operation log to the precision warning', async () => {
  const log = new MemoryLog();
  await parse(encodeLAS(UTM_POSITIONS), LASLoader, {core: {worker: false, log}});
  expect(getWarnings(log)).toHaveLength(1);
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {beforeAll, describe, expect, test} from 'vitest';
import type {Table} from 'apache-arrow';
import {fetchFile, parse, selectLoader} from '@loaders.gl/core';
import {
  getSWMMOutputTable as getPublicSWMMOutputTable,
  SWMMOutputLoader
} from '@loaders.gl/graphs/swmm';
import {SWMMOutputLoaderWithParser} from '../src/swmm-output-loader';
import {getSWMMOutputTable, parseSWMMOut} from '../src/lib/parse-swmm-out';
import {getSWMMTable, parseSWMMInp} from '../src/lib/parse-swmm-inp';
import type {SWMMOutputTables} from '../src/swmm-types';
import example1Inp from './data/swmm/Example1.inp?raw';
import example1Reference from './data/swmm/example1-reference.json';

/** URL of the binary Example1 results fixture. */
const EXAMPLE1_OUT_URL = '@loaders.gl/graphs/test/data/swmm/Example1.out';

/** Milliseconds in one second. */
const MILLISECONDS_PER_SECOND = 1000;

/** Half of the last digit of a value that the `.rpt` file rounds to 2 decimals. */
const REPORT_ROUNDING = 0.005;

/** Half of the last digit of a toolkit value that the reference rounds to 4 decimals. */
const TOOLKIT_ROUNDING = 0.00005;

/** Returns the maximum of one list cell. */
function getMaximum(values: ArrayLike<number>): number {
  return Math.max(...Array.from(values));
}

/** Returns the maximum of one variable for every object of a result table, by object id. */
function getMaximumById(table: Table, variable: string): Record<string, number> {
  const ids = table.getChild('id')!;
  const column = table.getChild(variable)!;
  const maxima: Record<string, number> = {};
  for (let row = 0; row < table.numRows; row++) {
    maxima[ids.get(row) as string] = getMaximum(column.get(row));
  }
  return maxima;
}

/** Returns a copy of the fixture bytes. */
function copyBytes(data: ArrayBuffer): ArrayBuffer {
  return data.slice(0);
}

describe('parseSWMMOut', () => {
  let example1Out: ArrayBuffer;
  let tables: SWMMOutputTables;

  beforeAll(async () => {
    example1Out = await (await fetchFile(EXAMPLE1_OUT_URL)).arrayBuffer();
    tables = parseSWMMOut(example1Out);
  });

  test('reads Example1 metadata and times', () => {
    expect(tables.shape).toBe('tables');
    expect(tables.tables.map(entry => entry.name)).toEqual([
      'metadata',
      'times',
      'subcatchmentResults',
      'nodeResults',
      'linkResults',
      'systemResults'
    ]);

    const metadata = getSWMMOutputTable(tables, 'metadata');
    expect(metadata.numRows).toBe(1);
    const row = metadata.get(0)!.toJSON();
    expect(row.version).toBe(52004);
    expect(row.flowUnits).toBe('CFS');
    expect(row.periodCount).toBe(example1Reference.periodCount);
    expect(row.reportStepSeconds).toBe(example1Reference.reportStepSeconds);
    expect(row.errorCode).toBe(0);

    const startTime = Date.parse(`${example1Reference.startDate}Z`);
    const stepMilliseconds = example1Reference.reportStepSeconds * MILLISECONDS_PER_SECOND;
    expect(Number(row.startDate)).toBe(startTime);

    const times = getSWMMOutputTable(tables, 'times').getChild('time')!;
    expect(times.length).toBe(example1Reference.periodCount);
    expect(Number(times.get(0))).toBe(startTime + stepMilliseconds);
    expect(Number(times.get(times.length - 1))).toBe(
      startTime + example1Reference.periodCount * stepMilliseconds
    );
  });

  test('reads object ids in file order', () => {
    expect(getSWMMOutputTable(tables, 'subcatchmentResults').getChild('id')!.toArray()).toEqual(
      example1Reference.subcatchmentIds
    );
    expect(getSWMMOutputTable(tables, 'nodeResults').getChild('id')!.toArray()).toEqual(
      example1Reference.nodeIds
    );
    expect(getSWMMOutputTable(tables, 'linkResults').getChild('id')!.toArray()).toEqual(
      example1Reference.linkIds
    );
  });

  test('results match the report summaries', () => {
    const linkMaxFlow = getMaximumById(getSWMMOutputTable(tables, 'linkResults'), 'flow');
    const nodeMaxDepth = getMaximumById(getSWMMOutputTable(tables, 'nodeResults'), 'depth');
    const references = [
      {
        maxima: linkMaxFlow,
        periodMaxima: example1Reference.linkMaxFlowPeriods,
        reportMaxima: example1Reference.linkMaxFlow
      },
      {
        maxima: nodeMaxDepth,
        periodMaxima: example1Reference.nodeMaxDepthPeriods,
        reportMaxima: example1Reference.nodeMaxDepth
      }
    ];
    for (const {maxima, periodMaxima, reportMaxima} of references) {
      expect(Object.keys(maxima).sort()).toEqual(Object.keys(reportMaxima).sort());
      for (const [id, maximum] of Object.entries(maxima)) {
        // The SWMM output toolkit reads the same reporting periods.
        expect(
          Math.abs(maximum - periodMaxima[id as keyof typeof periodMaxima])
        ).toBeLessThanOrEqual(TOOLKIT_ROUNDING);
        // The .rpt maximum comes from all routing steps, so it is an upper bound.
        expect(maximum).toBeLessThanOrEqual(
          reportMaxima[id as keyof typeof reportMaxima] + REPORT_ROUNDING
        );
      }
    }
  });

  test('maps base variables with pollutants present', () => {
    const pollutantColumns = ['pollutant:TSS', 'pollutant:Lead'];
    const columnNames = (table: Table) => table.schema.fields.map(field => field.name);
    expect(columnNames(getSWMMOutputTable(tables, 'subcatchmentResults'))).toEqual([
      'id',
      'rainfall',
      'snowDepth',
      'evaporation',
      'infiltration',
      'runoff',
      'groundwaterFlow',
      'groundwaterElevation',
      'soilMoisture',
      ...pollutantColumns
    ]);
    expect(columnNames(getSWMMOutputTable(tables, 'nodeResults'))).toEqual([
      'id',
      'depth',
      'head',
      'volume',
      'lateralInflow',
      'totalInflow',
      'flooding',
      ...pollutantColumns
    ]);
    expect(columnNames(getSWMMOutputTable(tables, 'linkResults'))).toEqual([
      'id',
      'flow',
      'depth',
      'velocity',
      'volume',
      'capacity',
      ...pollutantColumns
    ]);
    const systemResults = getSWMMOutputTable(tables, 'systemResults');
    expect(systemResults.numRows).toBe(1);
    expect(columnNames(systemResults)).toEqual([
      'airTemperature',
      'rainfall',
      'snowDepth',
      'infiltration',
      'runoff',
      'dryWeatherInflow',
      'groundwaterInflow',
      'rdiiInflow',
      'directInflow',
      'totalLateralInflow',
      'flooding',
      'outflow',
      'storage',
      'evaporation',
      'potentialEvaporation'
    ]);
    const depth = getSWMMOutputTable(tables, 'nodeResults').getChild('depth')!;
    expect(depth.get(0).length).toBe(example1Reference.periodCount);
  });

  test('joins results to the times table and to the input tables', () => {
    const periodCount = example1Reference.periodCount;
    expect(getSWMMOutputTable(tables, 'times').numRows).toBe(periodCount);
    const input = parseSWMMInp(example1Inp);
    const joins = [
      ['subcatchmentResults', 'subcatchments'],
      ['nodeResults', 'nodes'],
      ['linkResults', 'edges']
    ] as const;
    for (const [outputName, inputName] of joins) {
      const results = getSWMMOutputTable(tables, outputName);
      // Every result ID names an object of the input file.
      const inputIds = new Set(getSWMMTable(input, inputName).getChild('id')!.toArray());
      const resultIds = Array.from(results.getChild('id')!.toArray() as string[]);
      expect(resultIds.length).toBeGreaterThan(0);
      expect(resultIds.filter(id => !inputIds.has(id))).toEqual([]);
      // The list size is the period count of this run.
      for (const field of results.schema.fields.filter(field => field.name !== 'id')) {
        expect(String(field.type)).toBe(`FixedSizeList[${periodCount}]<Float32>`);
      }
    }
  });

  test('gives one period value with the documented column access', () => {
    const nodeResults = getPublicSWMMOutputTable(tables, 'nodeResults');
    expect(nodeResults).toBe(getSWMMOutputTable(tables, 'nodeResults'));
    const depth = nodeResults.getChild('depth')!;
    const row = 0;
    const period = 3;
    // `get(row)` returns an Arrow Vector, so index it with `get(period)`.
    expect(depth.get(row)[period]).toBeUndefined();
    expect(depth.get(row).get(period)).toBe(depth.get(row).toArray()[period]);
    expect(typeof depth.get(row).get(period)).toBe('number');
    expect(() => getPublicSWMMOutputTable(tables, 'unknown' as 'times')).toThrow(/unknown/);
  });

  test('reads a variable subset', () => {
    const subset = parseSWMMOut(example1Out, {variables: {node: ['depth']}});
    const nodeResults = getSWMMOutputTable(subset, 'nodeResults');
    expect(nodeResults.schema.fields.map(field => field.name)).toEqual(['id', 'depth']);
    expect(getMaximumById(nodeResults, 'depth')).toEqual(
      getMaximumById(getSWMMOutputTable(tables, 'nodeResults'), 'depth')
    );
    expect(getSWMMOutputTable(subset, 'linkResults').schema.fields.length).toBe(
      getSWMMOutputTable(tables, 'linkResults').schema.fields.length
    );
    expect(() => parseSWMMOut(example1Out, {variables: {link: ['flow', 'speed']}})).toThrow(
      /speed/
    );
  });

  test('rejects bad files', () => {
    const badMagic = copyBytes(example1Out);
    new DataView(badMagic).setInt32(0, 1, true);
    expect(() => parseSWMMOut(badMagic)).toThrow(/magic number/);

    const truncated = example1Out.slice(0, Math.floor(example1Out.byteLength / 2));
    expect(() => parseSWMMOut(truncated)).toThrow(/truncated/);

    const failedRun = copyBytes(example1Out);
    // The error code is the fifth of the six int32 values of the closing record.
    new DataView(failedRun).setInt32(failedRun.byteLength - 8, 1, true);
    expect(() => parseSWMMOut(failedRun)).toThrow(/error code 1/);
  });
});

describe('SWMMOutputLoader', () => {
  let example1Out: ArrayBuffer;

  beforeAll(async () => {
    example1Out = await (await fetchFile(EXAMPLE1_OUT_URL)).arrayBuffer();
  });

  test('keeps the root loader metadata-only', () => {
    expect('parseSync' in SWMMOutputLoader).toBe(false);
    expect(SWMMOutputLoader.id).toBe('swmm-out');
    expect(SWMMOutputLoader.extensions).toEqual(['out']);
    expect(SWMMOutputLoader.binary).toBe(true);
  });

  test('preloads the parser through the metadata loader', async () => {
    const expected = parseSWMMOut(copyBytes(example1Out));
    const loaded = await parse(copyBytes(example1Out), SWMMOutputLoader);
    expect(loaded.tables.map(entry => entry.name)).toEqual(
      expected.tables.map(entry => entry.name)
    );
    expect(getSWMMOutputTable(loaded, 'nodeResults').numRows).toBe(
      getSWMMOutputTable(expected, 'nodeResults').numRows
    );
  });

  test('parses with the loader options', async () => {
    const tables = await parse(copyBytes(example1Out), SWMMOutputLoaderWithParser, {
      'swmm-out': {variables: {link: ['flow']}}
    });
    expect(
      getSWMMOutputTable(tables, 'linkResults').schema.fields.map(field => field.name)
    ).toEqual(['id', 'flow']);
  });

  test('selects the loader by extension and by content', async () => {
    expect(await selectLoader('model.out', [SWMMOutputLoader])).toBe(SWMMOutputLoader);
    expect(await selectLoader(copyBytes(example1Out), [SWMMOutputLoader])).toBe(SWMMOutputLoader);
  });
});

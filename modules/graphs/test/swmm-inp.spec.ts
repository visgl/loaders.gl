// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {beforeAll, describe, expect, test} from 'vitest';
import type {Table} from 'apache-arrow';
import {getSWMMTable, parseSWMMInp} from '../src/lib/parse-swmm-inp';
import type {SWMMTables} from '../src/swmm-types';
import example1Inp from './data/swmm/Example1.inp?raw';
import example1Reference from './data/swmm/example1-reference.json';

/** One table row as a plain object. */
type Row = Record<string, unknown>;

/** Reads all rows of a table as plain objects. */
function getRows(table: Table): Row[] {
  return table.toArray().map(row => {
    const json = row.toJSON() as Row;
    for (const column of ['vertices', 'polygon']) {
      if (json[column]) {
        json[column] = Array.from(json[column] as Iterable<Iterable<number>>, vertex =>
          Array.from(vertex)
        );
      }
    }
    return json;
  });
}

/** Small model with LF line ends, a quoted name and a trailing comment. */
const SMALL_MODEL_LF = `[JUNCTIONS]
;;Name Elevation MaxDepth
J1 10 4 0 0 0 ; trailing comment
"J 2" 8 4 0 0 0

[OUTFALLS]
O1 5 FREE NO

[CONDUITS]
C1 J1 "J 2" 100 0.013 0 0 0 0
C2 "J 2" O1 200 0.015 0 0 0 0

[XSECTIONS]
C1 CIRCULAR 1.5 0 0 0 1
C2 CIRCULAR 2 0 0 0 2

[COORDINATES]
J1 1 2
"J 2" 3 4

[VERTICES]
C1 1.5 2.5
C1 2.5 3.5
`;

/** The small model with mixed-case headers, tabs and CRLF line ends. */
const SMALL_MODEL_MESSY = SMALL_MODEL_LF.replace(/\[JUNCTIONS\]/, '[junctions]')
  .replace('[CONDUITS]', '[Conduits]')
  .replace(/ (?=(?:[^"\n]*"[^"\n]*")*[^"\n]*$)/gm, '\t')
  .replace(/\n/g, '\r\n');

describe('SWMM .inp parser', () => {
  let example1: SWMMTables;
  beforeAll(() => {
    example1 = parseSWMMInp(example1Inp);
  });

  test('parses Example1 nodes and edges', () => {
    const nodes = getSWMMTable(example1, 'nodes');
    const edges = getSWMMTable(example1, 'edges');
    expect(nodes.numRows).toBe(example1Reference.counts.nodes);
    expect(edges.numRows).toBe(example1Reference.counts.links);
    expect(getRows(nodes).map(row => row.id)).toEqual(example1Reference.nodeIds);
    expect(getRows(edges).map(row => row.id)).toEqual(example1Reference.linkIds);

    const junction = getRows(nodes).find(row => row.id === '10');
    expect(junction).toMatchObject({kind: 'junction', invertElevation: 995, maxDepth: 3});
    const outfall = getRows(nodes).find(row => row.id === '18');
    expect(outfall).toMatchObject({kind: 'outfall', invertElevation: 975, maxDepth: null});
    const conduit = getRows(edges).find(row => row.id === '1');
    expect(conduit).toMatchObject({
      kind: 'conduit',
      sourceId: '9',
      targetId: '10',
      length: 400,
      roughness: 0.01,
      shape: 'CIRCULAR',
      geom1: 1.5,
      barrels: 1
    });
  });

  test('joins coordinates and vertices', () => {
    const node = getRows(getSWMMTable(example1, 'nodes')).find(row => row.id === '9');
    expect(node).toMatchObject({x: 4042.11, y: 9600});
    const tables = parseSWMMInp(SMALL_MODEL_LF);
    const edges = getRows(getSWMMTable(tables, 'edges'));
    expect(edges[0].vertices).toEqual([
      [1.5, 2.5],
      [2.5, 3.5]
    ]);
    expect(edges[1].vertices).toEqual([]);
    const nodes = getRows(getSWMMTable(tables, 'nodes'));
    expect(nodes.find(row => row.id === 'J 2')).toMatchObject({x: 3, y: 4});
    expect(nodes.find(row => row.id === 'O1')).toMatchObject({x: null, y: null});
  });

  test('accepts CRLF, tabs, trailing comments and lower-case headers', () => {
    const plain = parseSWMMInp(SMALL_MODEL_LF);
    const messy = parseSWMMInp(SMALL_MODEL_MESSY);
    for (const name of ['nodes', 'edges'] as const) {
      expect(getRows(getSWMMTable(messy, name))).toEqual(getRows(getSWMMTable(plain, name)));
    }
    expect(getRows(getSWMMTable(plain, 'nodes'))[1].id).toBe('J 2');
  });

  test('keeps references to undeclared objects', () => {
    const text = `[JUNCTIONS]
J1 10 4 0 0 0

[CONDUITS]
C1 J1 X9 100 0.013 0 0 0 0

[XSECTIONS]
L99 CIRCULAR 1 0 0 0 1
`;
    const tables = parseSWMMInp(text);
    const edges = getRows(getSWMMTable(tables, 'edges'));
    expect(edges).toHaveLength(1);
    expect(edges[0].targetId).toBe('X9');
    expect(edges[0].barrels).toBeNull();
    const unparsed = getRows(getSWMMTable(tables, 'unparsed'));
    expect(
      unparsed.some(row => row.section === 'XSECTIONS' && /^L99\b/.test(String(row.line)))
    ).toBe(true);
  });

  test('maps outfall fields per outfall type', () => {
    const outfall = getRows(getSWMMTable(example1, 'nodes')).find(row => row.id === '18');
    expect(JSON.parse(outfall?.attributes as string)).toEqual({outfallType: 'FREE', gated: 'NO'});
    const tables = parseSWMMInp(`[OUTFALLS]
OF1 5 FIXED 12.5 YES Sub1
OF2 6 NORMAL
`);
    const rows = getRows(getSWMMTable(tables, 'nodes'));
    expect(JSON.parse(rows[0].attributes as string)).toEqual({
      outfallType: 'FIXED',
      stageData: '12.5',
      gated: 'YES',
      routeTo: 'Sub1'
    });
    expect(JSON.parse(rows[1].attributes as string)).toEqual({outfallType: 'NORMAL'});
  });

  test('maps storage and divider fields', () => {
    const tables = parseSWMMInp(`[STORAGE]
S1 10 5 1 FUNCTIONAL 100 2 50 0.5 0.1
S2 11 6 0 TABULAR Curve1 0.25
[DIVIDERS]
D1 12 C1 CUTOFF 3.5 4 1 0.5 0
D2 13 C2 OVERFLOW 4 0 0 0
`);
    const rows = getRows(getSWMMTable(tables, 'nodes'));
    expect(rows[0]).toMatchObject({
      kind: 'storage',
      invertElevation: 10,
      maxDepth: 5,
      initialDepth: 1,
      surchargeDepth: 0.5,
      pondedArea: null
    });
    expect(JSON.parse(rows[0].attributes as string)).toEqual({
      storageShape: 'FUNCTIONAL',
      parameter1: '100',
      parameter2: '2',
      parameter3: '50',
      evaporationFraction: '0.1'
    });
    expect(rows[1]).toMatchObject({kind: 'storage', surchargeDepth: 0.25, pondedArea: null});
    expect(JSON.parse(rows[1].attributes as string)).toEqual({
      storageShape: 'TABULAR',
      parameter1: 'Curve1'
    });
    expect(rows[2]).toMatchObject({
      kind: 'divider',
      maxDepth: 4,
      initialDepth: 1,
      surchargeDepth: 0.5,
      pondedArea: 0
    });
    expect(JSON.parse(rows[2].attributes as string)).toEqual({
      divertedLink: 'C1',
      dividerType: 'CUTOFF',
      parameter1: '3.5'
    });
    expect(rows[3]).toMatchObject({maxDepth: 4, initialDepth: 0, pondedArea: 0});
  });

  test('maps pump, orifice, weir and outlet fields', () => {
    const tables = parseSWMMInp(`[PUMPS]
P1 A B Curve1 ON 1.5 0.5
[ORIFICES]
OR1 A B SIDE 2 0.65 YES 4
[WEIRS]
W1 A B ROADWAY 3 3.33 NO 2 3.1 YES 20 PAVED Curve2
[OUTLETS]
OT1 A B 1.5 TABULAR/HEAD Rating1 YES
OT2 A B 2.5 FUNCTIONAL/DEPTH 0.7 1.2 NO
`);
    const rows = getRows(getSWMMTable(tables, 'edges'));
    expect(rows[0]).toMatchObject({kind: 'pump', sourceId: 'A', targetId: 'B'});
    expect(JSON.parse(rows[0].attributes as string)).toEqual({
      pumpCurve: 'Curve1',
      initialStatus: 'ON',
      startupDepth: '1.5',
      shutoffDepth: '0.5'
    });
    expect(rows[1]).toMatchObject({kind: 'orifice', inletOffset: 2});
    expect(JSON.parse(rows[1].attributes as string)).toEqual({
      orificeType: 'SIDE',
      dischargeCoefficient: '0.65',
      gated: 'YES',
      closeTime: '4'
    });
    expect(rows[2]).toMatchObject({kind: 'weir', inletOffset: 3});
    expect(JSON.parse(rows[2].attributes as string)).toEqual({
      weirType: 'ROADWAY',
      dischargeCoefficient: '3.33',
      gated: 'NO',
      endContractions: '2',
      endCoefficient: '3.1',
      surcharge: 'YES',
      roadWidth: '20',
      roadSurface: 'PAVED',
      coefficientCurve: 'Curve2'
    });
    expect(rows[3]).toMatchObject({kind: 'outlet', inletOffset: 1.5});
    expect(JSON.parse(rows[3].attributes as string)).toEqual({
      outletType: 'TABULAR/HEAD',
      curveId: 'Rating1',
      gated: 'YES'
    });
    expect(rows[4]).toMatchObject({kind: 'outlet', inletOffset: 2.5});
    expect(JSON.parse(rows[4].attributes as string)).toEqual({
      outletType: 'FUNCTIONAL/DEPTH',
      coefficient: '0.7',
      exponent: '1.2',
      gated: 'NO'
    });
  });

  test('parses Example1 subcatchments', () => {
    const subcatchments = getRows(getSWMMTable(example1, 'subcatchments'));
    expect(subcatchments).toHaveLength(example1Reference.counts.subcatchments);
    expect(subcatchments.map(row => row.id)).toEqual(example1Reference.subcatchmentIds);
    // Values from the `.inp` text: "1  RG1  9  10  50  500  0.01  0".
    expect(subcatchments[0]).toMatchObject({
      id: '1',
      rainGage: 'RG1',
      outletId: '9',
      area: 10,
      imperviousPercent: 50,
      width: 500,
      slope: 0.01,
      nImperv: 0.001,
      nPerv: 0.1,
      sImperv: 0.05,
      sPerv: 0.05,
      percentZero: 25
    });
    // Subcatchment 1 has 7 rows in [Polygons].
    const polygon = subcatchments[0].polygon as number[][];
    expect(polygon).toHaveLength(7);
    expect(polygon[0]).toEqual([3936.84, 6905.26]);
    expect(JSON.parse(subcatchments[0].infiltration as string)).toEqual({
      maxRate: '0.35',
      minRate: '0.25',
      decay: '4.14',
      dryTime: '0.50',
      maxInfil: '0'
    });
    // Every Example1 row is consumed: no subcatchment row is left in `unparsed`.
    const unparsedSections = getRows(getSWMMTable(example1, 'unparsed')).map(row => row.section);
    for (const section of ['SUBCATCHMENTS', 'SUBAREAS', 'INFILTRATION', 'POLYGONS']) {
      expect(unparsedSections).not.toContain(section);
    }
  });

  test('names infiltration fields per model and keeps a row method token', () => {
    const tables = parseSWMMInp(`[OPTIONS]
INFILTRATION GREEN_AMPT

[RAINGAGES]
G1 VOLUME 0:15 1.0 TIMESERIES T1

[SUBCATCHMENTS]
A G1 O1 5 20 100 1 0
B G1 O1 5 20 100 1 0
C G1 O1 5 20 100 1 0

[INFILTRATION]
A 3.5 0.5 0.25
B 80 0.5 7 CURVE_NUMBER
C 3.5 0.5 0.25
Z 1 2 3
`);
    const rows = getRows(getSWMMTable(tables, 'subcatchments'));
    expect(JSON.parse(rows[0].infiltration as string)).toEqual({
      suction: '3.5',
      conductivity: '0.5',
      initialDeficit: '0.25'
    });
    expect(JSON.parse(rows[1].infiltration as string)).toEqual({
      curveNumber: '80',
      conductivity: '0.5',
      dryTime: '7',
      method: 'CURVE_NUMBER'
    });
    // No [SUBAREAS] and no [Polygons] rows: nullable columns are null, polygon is empty.
    expect(rows[0]).toMatchObject({percentZero: null, nImperv: null, polygon: []});
    const unparsed = getRows(getSWMMTable(tables, 'unparsed'));
    expect(unparsed).toContainEqual({section: 'INFILTRATION', line: 'Z 1 2 3'});
    const horton = parseSWMMInp(`[SUBCATCHMENTS]
A G1 O1 5 20 100 1 0

[INFILTRATION]
A 3 0.5 4 7
`);
    expect(
      JSON.parse(getRows(getSWMMTable(horton, 'subcatchments'))[0].infiltration as string)
    ).toEqual({maxRate: '3', minRate: '0.5', decay: '4', dryTime: '7'});
  });

  test('parses rain gauges, time series and options', () => {
    const gauges = getRows(getSWMMTable(example1, 'raingages'));
    expect(gauges).toEqual([
      {
        id: 'RG1',
        format: 'INTENSITY',
        interval: '1:00',
        snowCatch: 1,
        source: 'TIMESERIES TS1'
      }
    ]);
    const options = getRows(getSWMMTable(example1, 'options'));
    expect(options).toContainEqual({section: 'OPTIONS', key: 'FLOW_UNITS', value: 'CFS'});
    expect(options).toContainEqual({section: 'TITLE', key: 'line1', value: 'Example 1'});
    expect(options).toContainEqual({section: 'MAP', key: 'Units', value: 'None'});
    expect(options).toContainEqual({
      section: 'MAP',
      key: 'DIMENSIONS',
      value: '0.000 0.000 10000.000 10000.000'
    });
    const series = getRows(getSWMMTable(example1, 'timeseries'));
    expect(series).toHaveLength(11);
    expect(series[1]).toEqual({name: 'TS1', date: null, time: '1:00', value: 0.25});

    const tables = parseSWMMInp(`[TIMESERIES]
S1 01/05/2024 6:30 1.5
S1 7:00 2.5
S2 FILE "rain data.dat"
`);
    expect(getRows(getSWMMTable(tables, 'timeseries'))).toEqual([
      {name: 'S1', date: '01/05/2024', time: '6:30', value: 1.5},
      {name: 'S1', date: null, time: '7:00', value: 2.5},
      {name: 'S2', date: null, time: 'rain data.dat', value: null}
    ]);
  });

  test('keeps a line of an unknown section in unparsed', () => {
    const tables = parseSWMMInp('[REPORT]\nNODES ALL\n[FOO]\nbar 1 2\n');
    const unparsed = getRows(getSWMMTable(tables, 'unparsed'));
    expect(unparsed).toContainEqual({section: 'FOO', line: 'bar 1 2'});
    expect(unparsed).toContainEqual({section: 'REPORT', line: 'NODES ALL'});
  });

  test('throws for a missing table', () => {
    expect(() => getSWMMTable(example1, 'unknown' as 'nodes')).toThrow();
  });
});

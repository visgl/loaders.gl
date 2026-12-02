// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {describe, expect, test} from 'vitest';
import {parse, parseSync, selectLoader} from '@loaders.gl/core';
import {getSWMMTable as getPublicSWMMTable, SWMMLoader} from '@loaders.gl/graphs/swmm';
import {SWMMLoaderWithParser} from '../src/swmm-loader';
import {getSWMMTable, parseSWMMInp} from '../src/lib/parse-swmm-inp';
import example1Inp from './data/swmm/Example1.inp?raw';

describe('SWMMLoader', () => {
  test('keeps the root loader metadata-only', () => {
    expect('parseSync' in SWMMLoader).toBe(false);
    expect(SWMMLoader.id).toBe('swmm');
    expect(SWMMLoader.extensions).toEqual(['inp']);
  });

  test('exports getSWMMTable from the metadata subpath', () => {
    const tables = parseSWMMInp(example1Inp);
    expect(getPublicSWMMTable(tables, 'nodes')).toBe(getSWMMTable(tables, 'nodes'));
    expect(() => getPublicSWMMTable(tables, 'unknown' as 'nodes')).toThrow(/unknown/);
  });

  test('parses to the same tables as parseSWMMInp', async () => {
    const expected = parseSWMMInp(example1Inp);
    const tables = await parse(example1Inp, SWMMLoaderWithParser);
    expect(tables.shape).toBe('tables');
    expect(tables.tables.map(entry => entry.name)).toEqual(
      expected.tables.map(entry => entry.name)
    );
    expect(
      getSWMMTable(tables, 'nodes')
        .toArray()
        .map(row => row.toJSON())
    ).toEqual(
      getSWMMTable(expected, 'nodes')
        .toArray()
        .map(row => row.toJSON())
    );
    expect(getSWMMTable(parseSync(example1Inp, SWMMLoaderWithParser), 'edges').numRows).toBe(
      getSWMMTable(expected, 'edges').numRows
    );
  });

  test('preloads the parser through the metadata loader', async () => {
    const expected = parseSWMMInp(example1Inp);
    const tables = await parse(example1Inp, SWMMLoader);
    expect(tables.tables.map(entry => entry.name)).toEqual(
      expected.tables.map(entry => entry.name)
    );
    expect(getSWMMTable(tables, 'nodes').numRows).toBe(getSWMMTable(expected, 'nodes').numRows);
  });

  test('parses binary input', async () => {
    const data = new TextEncoder().encode(example1Inp).buffer as ArrayBuffer;
    const tables = await parse(data, SWMMLoaderWithParser);
    expect(getSWMMTable(tables, 'nodes').numRows).toBe(
      getSWMMTable(parseSWMMInp(example1Inp), 'nodes').numRows
    );
  });

  test('stores the CRS in the schema metadata', async () => {
    const tables = await parse(example1Inp, SWMMLoaderWithParser, {
      swmm: {crs: 'EPSG:32164'}
    });
    for (const name of ['nodes', 'edges', 'subcatchments'] as const) {
      expect(getSWMMTable(tables, name).schema.metadata.get('swmm:crs')).toBe('EPSG:32164');
    }
    const plain = await parse(example1Inp, SWMMLoaderWithParser);
    expect(getSWMMTable(plain, 'nodes').schema.metadata.has('swmm:crs')).toBe(false);
  });

  test('selects the loader by extension and by content', async () => {
    expect(await selectLoader('model.inp', [SWMMLoader])).toBe(SWMMLoader);
    const buffer = new TextEncoder().encode('[TITLE]\nExample\n').buffer as ArrayBuffer;
    expect(await selectLoader(buffer, [SWMMLoader])).toBe(SWMMLoader);
    expect(await selectLoader('[JUNCTIONS]\nJ1 1 2\n', [SWMMLoader])).toBe(SWMMLoader);
  });
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Checks getFlowPath() on the EPA Example1 fixture and on the packaged Sioux Falls data.
// Not part of CI: the repository vitest config only collects modules/** and test/**.
// Run it from the repository root:
//   npx vitest run --root examples/website/swmm src/flow-path.spec.ts

// Node local file paths need the loaders.gl polyfills.
import '@loaders.gl/core/polyfills';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseSync} from '@loaders.gl/core';
import {SWMMLoaderWithParser} from '@loaders.gl/graphs/swmm-loader';
import {getSWMMTable} from '@loaders.gl/graphs/swmm';
import {beforeAll, describe, expect, test} from 'vitest';
import {getFlowPath} from './flow-path';
import {loadModel, type SWMMModel} from './load-model';

/** Folder of this spec. */
const SOURCE_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
/** EPA SWMM Example1 input file of the graphs module tests. */
const EXAMPLE1_PATH = path.join(
  SOURCE_DIRECTORY,
  '../../../../modules/graphs/test/data/swmm/Example1.inp'
);

describe('getFlowPath on Example1', () => {
  const tables = parseSync(fs.readFileSync(EXAMPLE1_PATH, 'utf8'), SWMMLoaderWithParser);
  const edges = getSWMMTable(tables, 'edges');

  test('follows the links from node 9 to the outfall 18', () => {
    expect(getFlowPath({edges}, '9')).toEqual({
      nodeIds: ['9', '10', '21', '22', '16', '24', '17', '18'],
      edgeIds: ['1', '6', '7', '8', '15', '16', '10']
    });
  });

  test('returns one node and no links at the outfall', () => {
    expect(getFlowPath({edges}, '18')).toEqual({nodeIds: ['18'], edgeIds: []});
  });
});

describe('getFlowPath on the Sioux Falls model', () => {
  let model: SWMMModel;
  let kinds: Map<string, string>;

  beforeAll(async () => {
    model = await loadModel(path.join(SOURCE_DIRECTORY, '..', 'data'));
    const ids = model.nodes.getChild('id')!.toArray() as string[];
    const nodeKinds = model.nodes.getChild('kind')!.toArray() as string[];
    kinds = new Map(ids.map((id, row) => [id, nodeKinds[row]]));
  });

  test('every path ends at an outfall', () => {
    for (const id of kinds.keys()) {
      const flowPath = getFlowPath(model, id);
      expect(flowPath.edgeIds).toHaveLength(flowPath.nodeIds.length - 1);
      expect(kinds.get(flowPath.nodeIds[flowPath.nodeIds.length - 1])).toBe('outfall');
    }
  });

  test('stops at a boundary outfall', () => {
    expect(getFlowPath(model, 'BND_P5206')).toEqual({nodeIds: ['BND_P5206'], edgeIds: []});
  });
});

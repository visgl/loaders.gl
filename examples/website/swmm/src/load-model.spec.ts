// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Checks loadModel() on the packaged Sioux Falls data in ../data/.
// Not part of CI: the repository vitest config only collects modules/** and test/**.
// Run it from the repository root:
//   npx vitest run --root examples/website/swmm src/load-model.spec.ts

// Node local file paths need the loaders.gl polyfills.
import '@loaders.gl/core/polyfills';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {getSWMMOutputTable} from '@loaders.gl/graphs/swmm';
import {beforeAll, describe, expect, test} from 'vitest';
import {
  getPeakFloodingPeriod,
  getRainfall,
  getResultValues,
  loadModel,
  type SWMMModel
} from './load-model';

/** Folder of the packaged example data. */
const DATA_DIRECTORY = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');

/** Junctions and outfalls in the model (README, result of the 2026-11-30 run). */
const NODE_COUNT = 613;
/** Conduits in the model. */
const EDGE_COUNT = 638;
/** Subcatchments in the model. */
const SUBCATCHMENT_COUNT = 360;
/** Reporting periods: 8 hours at 5-minute steps. */
const PERIOD_COUNT = 96;

/**
 * The sink discharge `002AL0001` in model coordinates (EPSG:32164, US survey feet) and in WGS84,
 * from the City of Sioux Falls Storm map service, layer 4 (discharge), queried on 2026-11-30:
 * https://gis.siouxfalls.gov/arcgis/rest/services/Data/Storm/MapServer/4/query?where=UNITID%3D%27002AL0001%27&returnGeometry=true&outSR=4326&f=json
 */
const SINK = {
  id: '002AL0001',
  modelPosition: [2241619.19, 15813556.67],
  longitude: -96.732991273338186,
  latitude: 43.510305969703722
};

/** Allowed distance between the converted and the city WGS84 position, in metres. */
const POSITION_TOLERANCE_METERS = 0.1;

/** Returns the approximate distance between two nearby WGS84 positions, in metres. */
function getDistanceMeters(
  [longitude1, latitude1]: [number, number],
  [longitude2, latitude2]: [number, number]
): number {
  const metersPerDegree = 111_320;
  const deltaX =
    (longitude1 - longitude2) * metersPerDegree * Math.cos((latitude1 * Math.PI) / 180);
  const deltaY = (latitude1 - latitude2) * metersPerDegree;
  return Math.hypot(deltaX, deltaY);
}

for (const scenario of ['2yr', '10yr'] as const) {
  describe(`loadModel on the Sioux Falls ${scenario} data`, () => {
    let model: SWMMModel;

    beforeAll(async () => {
      model = await loadModel(DATA_DIRECTORY, scenario);
    });

    test('has the network and one result per period', () => {
      expect(model.nodes.numRows).toBe(NODE_COUNT);
      expect(model.edges.numRows).toBe(EDGE_COUNT);
      expect(model.subcatchments.numRows).toBe(SUBCATCHMENT_COUNT);
      expect(model.times).toHaveLength(PERIOD_COUNT);
      expect(model.times[1] - model.times[0]).toBe(5 * 60 * 1000);
      expect(getRainfall(model)).toHaveLength(PERIOD_COUNT);
      expect(getPeakFloodingPeriod(model)).toBeGreaterThan(0);
      expect(model.nodes.schema.metadata.get('swmm:crs')).toBe('EPSG:32164');
      expect(model.terrain.bounds).toHaveLength(4);
    });

    test('has flooding nodes at the peak flooding period', () => {
      const peakPeriod = getPeakFloodingPeriod(model);
      const flooding = getResultValues(
        getSWMMOutputTable(model.results, 'nodeResults'),
        'flooding'
      );
      let floodingNodeCount = 0;
      for (let row = 0; row < model.nodes.numRows; row++) {
        if (flooding[row * PERIOD_COUNT + peakPeriod] > 0.001) {
          floodingNodeCount++;
        }
      }
      expect(floodingNodeCount).toBeGreaterThan(0);
    });

    test('converts the sink position to the WGS84 value of the city service', () => {
      const ids = model.nodes.getChild('id')!.toArray() as string[];
      const row = ids.indexOf(SINK.id);
      expect(row).toBeGreaterThanOrEqual(0);
      const x = model.nodes.getChild('x')!.get(row) as number;
      const y = model.nodes.getChild('y')!.get(row) as number;
      expect([x, y]).toEqual(SINK.modelPosition);

      const position = model.toLngLat(x, y);
      const distance = getDistanceMeters(position, [SINK.longitude, SINK.latitude]);
      expect(distance).toBeLessThan(POSITION_TOLERANCE_METERS);
    });
  });
}

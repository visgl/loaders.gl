// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {fetchFile, parse} from '@loaders.gl/core';
import {destroyWorkerTasks} from '@loaders.gl/core/worker-utils';
import {MVTLoader} from '@loaders.gl/tiles/mvt';

test('MVT parses use one browser worker with separate layer filters', async () => {
  const response = await fetchFile('@loaders.gl/tiles/mvt/test/data/mvt/points_4-2-6.mvt');
  const bytes = await response.arrayBuffer();
  await destroyWorkerTasks();
  const post = vi.spyOn(Worker.prototype, 'postMessage');
  const terminate = vi.spyOn(Worker.prototype, 'terminate');
  try {
    for (const layer of ['layer0', 'missing']) {
      const result = await parse(bytes.slice(0), MVTLoader, {
        core: {worker: true, _workerType: 'test'},
        mvt: {shape: 'geojson-table', layers: [layer]}
      });
      expect(result.features).toHaveLength(layer === 'layer0' ? 1 : 0);
    }
    expect(new Set(post.mock.contexts).size).toBe(1);
    expect(terminate).not.toHaveBeenCalled();
    await destroyWorkerTasks();
    expect(terminate).toHaveBeenCalledTimes(1);
  } finally {
    post.mockRestore();
    terminate.mockRestore();
    await destroyWorkerTasks();
  }
});

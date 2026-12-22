// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Its own file, so the module-level texture probe cache starts empty.
import {expect, test, vi} from 'vitest';
import I3SNodePagesTiles from '../../../src/i3s/lib/helpers/i3s-nodepages-tiles';
import {TEST_LAYER_URL, TILESET_STUB} from '../test-utils/load-utils';

test('I3SNodePagesTiles probes texture formats once, after retrying a probe that got no context', () => {
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValueOnce(null);
  try {
    for (let index = 0; index < 4; index++) {
      new I3SNodePagesTiles(TILESET_STUB(), TEST_LAYER_URL, {});
    }
    // The first probe gets no context and is not cached; the second gets one and is reused.
    // Browsers cap live WebGL contexts, so reloading tilesets must not create one each time.
    const webglContextCount = getContext.mock.calls.filter(([type]) => type === 'webgl').length;
    expect(webglContextCount).toBe(2);
  } finally {
    getContext.mockRestore();
  }
});

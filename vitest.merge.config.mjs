// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// Replay the project names from the coverage blobs without loading test setup or browser providers.
const projectNames = ['node', 'headless (chromium)', 'slow-node', 'slow-headless (chromium)'];

export default {
  test: {
    projects: projectNames.map(name => ({test: {name}})),
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json', 'json-summary']
    }
  }
};

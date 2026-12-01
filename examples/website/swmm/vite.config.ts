// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {defineConfig} from 'vite';

/** Vite configuration using the repository's source aliases. Vitest uses it for the spec too. */
export default defineConfig({
  resolve: {tsconfigPaths: true}
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {execSync} from 'node:child_process';
import {resolve} from 'node:path';
import {defineConfig} from 'vite';
import {getWorkspaceSourceAliases} from '../../../scripts/workspace-package-aliases.ts';

/** Builds the worker asset before Vite resolves imports in a Parquet range-query example. */
export function defineParquetExampleConfig(repositoryRoot: string) {
  return defineConfig(() => {
    execSync('npm run --silent build-source-worker-parquet', {
      cwd: resolve(repositoryRoot, 'modules/tables'),
      stdio: 'inherit'
    });

    return {
      resolve: {
        extensions: ['.ts', '.tsx', '.mjs', '.js', '.jsx', '.json'],
        alias: getWorkspaceSourceAliases('@loaders.gl', repositoryRoot)
      },
      server: {open: true}
    };
  });
}

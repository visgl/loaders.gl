// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {afterEach, expect, test} from 'vitest';
import YAML from 'yaml';

const workflow = YAML.parse(readFileSync('.github/workflows/release.yml', 'utf8'));
const verificationScript = workflow.jobs.build.steps.find(
  step => step.name === 'Verify clean release checkout'
).run;
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0))
    rmSync(directory, {recursive: true, force: true});
});

/** Creates a clean release checkout with one tracked source file. */
function createReleaseFixture(): string {
  const directory = mkdtempSync(path.join(tmpdir(), 'loaders-release-'));
  temporaryDirectories.push(directory);
  writeFileSync(path.join(directory, 'source.js'), 'export const value = 1;\n');
  execFileSync('git', ['init', '--quiet'], {cwd: directory});
  execFileSync('git', ['add', '.'], {cwd: directory});
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Release test',
      '-c',
      'user.email=release@example.invalid',
      'commit',
      '--quiet',
      '-m',
      'Reviewed fixture'
    ],
    {cwd: directory}
  );
  return directory;
}

test('release checkout accepts a clean tree', () => {
  execFileSync('bash', ['-e', '-c', verificationScript], {cwd: createReleaseFixture()});
});

test('release checkout refuses tracked source changes', () => {
  const directory = createReleaseFixture();
  writeFileSync(path.join(directory, 'source.js'), 'export const value = 2;\n');
  expect(() =>
    execFileSync('bash', ['-e', '-c', verificationScript], {cwd: directory, stdio: 'pipe'})
  ).toThrow();
});

test('release runs both hermetic slow projects in separate processes before publishing', () => {
  const commands = workflow.jobs.slow_tests.steps
    .map(step => step.run)
    .filter(command => command?.includes('--project slow-'));
  expect(commands).toEqual([
    'yarn exec vitest run --config vitest.config.ts --project slow-node --maxWorkers=1',
    'yarn exec vitest run --config vitest.config.ts --project slow-headless --maxWorkers=1'
  ]);
  expect(workflow.jobs.release.needs).toContain('slow_tests');
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import {readFileSync} from 'node:fs';
import {expect, test} from 'vitest';
import {parse} from 'yaml';
import {checkResults} from '../scripts/ci-gate.mjs';

const workflow = readFileSync(new URL('../.github/workflows/test.yml', import.meta.url), 'utf8');
const {jobs} = parse(workflow);
const gate = jobs['required-ci'];

test('the aggregate gate rejects failed, cancelled, missing and unexpectedly skipped jobs', () => {
  for (const eventName of [
    'pull_request',
    'merge_group',
    'push',
    'schedule',
    'workflow_dispatch'
  ]) {
    const needs: Record<string, {result?: string}> = Object.fromEntries(
      gate.needs.map((name: string) => [
        name,
        {
          result:
            name === 'external-tests' && !['schedule', 'workflow_dispatch'].includes(eventName)
              ? 'skipped'
              : 'success'
        }
      ])
    );
    expect(checkResults(needs, eventName)).toEqual([]);
    for (const name of Object.keys(needs)) {
      for (const result of ['success', 'failure', 'cancelled', 'skipped', undefined]) {
        const changed = structuredClone(needs);
        changed[name].result = result;
        expect(
          checkResults(changed, eventName).length === 0,
          `${eventName}/${name}/${result}`
        ).toBe(result === needs[name].result);
      }
      const missing = structuredClone(needs);
      delete missing[name];
      expect(checkResults(missing, eventName).length).toBeGreaterThan(0);
    }
  }
});
test('merge groups run the same workflow and required gate without PR-only guards', () => {
  expect(workflow).toMatch(/merge_group:\n    types: \[checks_requested\]/);
  expect(gate.name).toBe('Required CI');
  expect(gate.if).toBe('always()');
  expect([...gate.needs].sort()).toEqual(
    Object.keys(jobs)
      .filter(name => name !== 'required-ci' && name !== 'coveralls')
      .sort()
  );
  const commands = gate.steps.map((step: {run?: string}) => step.run);
  expect(commands).toContain('node scripts/ci-gate.mjs');
  expect(commands).toContain('yarn test-coverage-check');
  expect(commands.indexOf('node scripts/ci-gate.mjs')).toBeLessThan(
    commands.indexOf('yarn test-coverage-check')
  );
  expect(gate['continue-on-error']).toBeUndefined();
  expect(gate.steps.every((step: Record<string, unknown>) => !step['continue-on-error'])).toBe(
    true
  );
  expect(workflow).toMatch(
    /github.workflow.*github.event_name.*github.event.pull_request.number \|\| github.run_id/
  );
  expect(workflow).toMatch(
    /LOADERS_GL_TEST_BASE_REF:.*github.base_ref \|\| github.event.merge_group.base_ref/
  );
});

test('Coveralls runs after Required CI and cannot block it', () => {
  const coveralls = jobs.coveralls;
  expect(gate.needs).not.toContain('coveralls');
  expect(coveralls.needs).toBe('required-ci');
  expect(coveralls.if).toBe(
    "${{ github.event_name != 'merge_group' && !cancelled() && needs.required-ci.result == 'success' }}"
  );
  expect(coveralls['continue-on-error']).toBe(true);
  expect(coveralls['timeout-minutes']).toBe(3);
});

test('test matrix jobs finish independently while their aggregate result stays required', () => {
  expect(jobs.test.strategy['fail-fast']).toBe(false);
  expect(gate.needs).toContain('test');
});

test('stable workflow artifact names can be reused on job retries', () => {
  const artifactNames = [
    'coverage-blob-${{ matrix.coverage-flag }}',
    'test-profile-${{ matrix.profile-name }}',
    'merged-coverage',
    'coverage-blob-slow',
    'package-build'
  ];
  const artifacts = Object.values(jobs)
    .flatMap(
      (job: {steps: {uses?: string; with?: {name?: string; overwrite?: boolean}}[]}) => job.steps
    )
    .filter(step => step.uses?.startsWith('actions/upload-artifact@'))
    .map(step => step.with);
  for (const name of artifactNames) {
    expect(artifacts.filter(artifact => artifact?.name === name)).toEqual([
      expect.objectContaining({overwrite: true})
    ]);
  }
});

test('coverage merging requires a blob from each coverage producer', () => {
  const expected = jobs.test.strategy.matrix.include
    .filter((entry: {coverage: boolean}) => entry.coverage)
    .map((entry: {'coverage-flag': string}) => `blob-${entry['coverage-flag']}.json`);
  const verify = gate.steps.find(
    (step: {name: string}) => step.name === 'Verify required coverage blobs'
  );
  expect(verify.env.EXPECTED_COVERAGE_BLOBS.trim().split(/\s+/).sort()).toEqual(
    [...expected, 'blob-slow.json'].sort()
  );
  expect(gate.steps.indexOf(verify)).toBeLessThan(
    gate.steps.findIndex((step: {name: string}) => step.name === 'Merge browser and Node coverage')
  );
});

test('the focused coverage installer uses the same Vitest and Vite versions as the test jobs', () => {
  const rootManifest = JSON.parse(
    readFileSync(new URL('../package.json', import.meta.url), 'utf8')
  );
  const coverageManifest = JSON.parse(
    readFileSync(new URL('./ci-coverage-tools/package.json', import.meta.url), 'utf8')
  );
  expect(coverageManifest.dependencies).toEqual({
    '@vitest/coverage-v8': rootManifest.devDependencies['@vitest/coverage-v8'],
    vite: rootManifest.devDependencies.vite,
    vitest: rootManifest.devDependencies.vitest
  });
});

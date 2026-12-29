# Publishing loaders.gl

Public packages under `modules/*` and `apps/*` share the version in `lerna.json`.
Publish 5.0 prereleases, including release candidates, with the `beta` dist-tag. Publish 5.0.0 with the `latest` dist-tag. Private workspaces are not published.

## Current package setup

All 22 public workspace packages already exist on npm. The next coordinated release is
5.0.0. Private workspaces stay version-aligned but are not published.

The standalone config, XML, textures, video, and Draco packages have been
consolidated into documents, images, and scene. Publish the current workspace
packages; do not recreate removed packages. See the upgrade guide for import migrations.

## Bootstrap a package

Trusted publishing requires the package to exist on npm first. A maintainer with
write access to the `@loaders.gl` scope must authenticate with `npm login` and
complete npm's browser/2FA prompts. Use a clean checkout of the reviewed release
revision and verify its package versions and dependencies before publishing.

For a newly introduced package, use its directory and the reviewed release version.
The documents beta.2 bootstrap below is a historical example:

```sh
yarn
yarn build
yarn build-apps
yarn build-workers
yarn test-node
yarn test-headless
yarn lint fix
node scripts/check-built-versions.mjs
npm pack ./modules/documents --dry-run
npm view @loaders.gl/documents@5.0.0-beta.2 version
```

If npm reports that this exact version does not exist, the maintainer can perform
its initial publication:

```sh
npm publish ./modules/documents --access public --tag beta
```

Only publish versions absent from the registry. If the version already exists,
skip initial publication and inspect its trusted-publisher configuration instead.
Do not replace the `latest` tag with a prerelease.

## Configure trusted publishing

Use npm 11.15.0 or newer with a 2FA-enabled maintainer account. Inspect existing
relationships before creating one:

```sh
npm trust list @loaders.gl/documents
npm trust github @loaders.gl/documents --repo visgl/loaders.gl --file release.yml --allow-publish
```

The equivalent package settings on npmjs.com are:

- Provider: GitHub Actions
- Organization: `visgl`
- Repository: `loaders.gl`
- Workflow filename: `release.yml`
- Environment: leave empty (the release job does not declare an environment)
- Allow direct publishing: enabled

New trusted publishers must complete their **first successful OIDC publication
within two days**. A manual bootstrap publication does not validate the subsequent
trusted-publisher configuration. Schedule the first tagged workflow release within
that window. npm's `trust list` can still show an expired relationship with the
expected repository, workflow, and permissions; matching fields alone do not prove
that it is usable.

If that first-publication window was missed, revoke the unvalidated relationship
using its ID from `npm trust list`, recreate the same repository/workflow relationship,
and publish a new version through the workflow within two days. Do not recreate
already validated relationships merely because a later release fails.

If a matching, validated relationship already exists, keep it. Review any different existing
relationship before replacing it. Verify the saved configuration with `npm trust
list` for each new package. Existing packages should retain their configured
relationships.

## Tagged release

The release workflow uses GitHub-hosted runners, npm 11, and `id-token: write`
for npm trusted publishing. The npm relationship must name exactly
`visgl/loaders.gl` and `release.yml`; no long-lived npm token is needed.

1. Merge the reviewed version, dependency pins, lockfile, and changelog preparation
   into latest master. Keep `NPM_TAG` set to `beta` and fixture URLs on master.
2. Verify all checks on the merged revision, then tag that exact master commit
   `v5.0.0` and push the tag. Do not run `yarn publish-beta` after a
   version-preparation PR: it increments the version again and pushes a tag.
3. The workflow builds packages, workers, and apps once and verifies embedded
   versions and the exact release tag. Node tests, browser shards, hermetic slow
   tests, and npm publishing restore the same build artifact.
4. A separate finalization job verifies every public workspace version and distribution
   tag in the registry before creating the GitHub release announcement. It checks
   up to 60 times at 15-second intervals, allowing about 15 minutes for propagation.
   Missing versions, incorrect tags, and registry request failures still fail the job.

If publication is interrupted, check which packages were uploaded and allow
their npm metadata to propagate before rerunning the failed publishing job. The
retry restores the existing release build. A duplicate transparency-log entry
(HTTP 409) can interrupt provenance creation; inspect the package/version and
retry missing publications without disabling provenance or changing the tag.
An upload log or an "already published" response does not replace public registry
verification.

If only finalization fails, rerun that job. It reads the registry before installing
announcement dependencies and does not rebuild or republish any packages. If metadata
has not propagated after the bounded wait, keep the release incomplete and inspect
the reported versions and tags before retrying. The successful publishing job supplies
the distribution tag to finalization; a failed publishing job cannot announce a release.

If the workflow itself needs repair, merge that repair into master, then
dispatch release.yml from master with release_tag set to the original tag. Every
job checks out that immutable tag; the branch guard checks the selected source
commit against master/release ancestry, and tag/version validation still applies. Already published versions are skipped by `lerna publish from-package`.
An existing GitHub announcement is retained, so it cannot block the npm retry.
Do not delete or move the release tag, and do not test trusted publishing by
republishing an existing version.

See [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) and
[`npm trust`](https://docs.npmjs.com/cli/v11/commands/npm-trust/).

After the build, the release build job runs `git diff --exit-code HEAD`. If the build
changes a tracked file, the job fails and the workflow does not publish.

The v5.0.0-beta.3 tag was retained after its publishing attempt failed before any
npm publication. Beta.4 includes the subsequent master changes and publishing repair.

## Stable patch release

A stable patch release (for example 5.0.11) publishes master fixes from the
`<major.minor>-release` branch. The 5.0.11 release used these steps. In the examples,
`5.0` is the release line, `5.0.10` is the previous release, and `5.0.11` is the new release.

1. Find the new master commits. Use the first-parent history of master since the last
   release cut. The last cut is the newest master commit that is in the previous release:

   ```sh
   git fetch origin
   git log --first-parent --reverse --oneline <last-cut>..origin/master
   ```

   Do not pick a commit again if the release branch already has it in a different form.
   To check this, run `git apply --reverse --check` with the master patch on the release branch.

2. Make a branch from the release branch. Cherry-pick the commits one at a time, oldest first:

   ```sh
   git switch -c release/5.0.11-backports origin/5.0-release
   git cherry-pick -x <sha>
   ```

   Keep one commit for each master PR. The `-x` option records the master SHA in each
   commit, so the next release can find its cut. If a pick has a conflict in a
   `package.json` file or `yarn.lock`, keep the release-branch `@loaders.gl/*` pins and
   take the other master changes. If a pick has a conflict in `CHANGELOG.md`, keep the
   release-branch changelog. Put the entry in the new version section in step 4.

3. Audit the branch. After the picks, the tree must differ from master only in
   release-specific files: versions, internal pins, `CHANGELOG.md`, `NPM_TAG`,
   `LOADERS_GL_FIXTURE_BRANCH` and this file.

   ```sh
   git diff --stat origin/master HEAD
   LOADERS_GL_TEST_BASE_REF=5.0-release yarn test-audit
   ```

4. Add one separate version commit, for example "Prepare loaders.gl 5.0.11 for publishing".
   This commit contains only release changes:
   - The version in `lerna.json` and in each public package.
   - The exact internal `@loaders.gl/*` pins in `modules/*`, `apps/*` and
     `examples-experimental/*`. `lerna version` does not change `examples-experimental/`.
     For 5.0.11, a text replace of `5.0.10` with `5.0.11` changed all of these files.
   - `yarn.lock`. Run `yarn install --immutable` to make sure that the lockfile agrees
     with the new versions.
   - A new `### v5.0.11` section in `CHANGELOG.md`.

   Make sure that `NPM_TAG` in `modules/core/src/constants/index.ts` is `latest` and that
   `LOADERS_GL_FIXTURE_BRANCH` names the release branch.

5. Open a PR from the branch into `5.0-release`. Wait until all checks pass and a
   maintainer reviews the PR.

6. Merge the PR without a squash. A squash merge loses the separate commits.
   The repository allows only squash merges. When the PR head is a direct descendant of
   `origin/5.0-release`, fast-forward the release branch to the PR head. GitHub then
   marks the PR as merged:

   ```sh
   git push origin <pr-head-sha>:refs/heads/5.0-release
   ```

   Git rejects this push if it is not a fast-forward. Do not force the push. If a
   maintainer uses a rebase merge, the commits get new SHAs. In that case, use the
   commit on `origin/5.0-release` in step 7, not the local commit.

7. Tag the merged version commit and push the tag:

   ```sh
   git fetch origin
   git tag -a v5.0.11 -m v5.0.11 <merged-version-commit>
   git push origin v5.0.11
   ```

   The tag must be on a commit that is on `origin/5.0-release`. The tag name must be
   `v` followed by the version in `lerna.json`.

8. The tag starts `release.yml`. The 5.0.11 run took approximately 25 minutes:
   - `check_branch` continues only if the tagged commit is on `origin/master` or on an
     `origin/*-release` branch.
   - `build` installs with `yarn install --immutable` and runs `yarn build`,
     `yarn build-workers` and `yarn build-apps`. Then it checks for a clean tree,
     checks the embedded package versions, and checks that the tag agrees with `lerna.json`.
   - `node_tests`, `browser_tests` (3 shards) and `slow_tests` use the same build artifact.
   - `release` gets the dist-tag from `get-npm-dist-tag.js`. A version without a `-` that
     is equal to or newer than the npm `latest` version gets `latest`. A patch for an
     older minor version gets `v<major>.<minor>-latest`. Then
     `lerna publish from-package` publishes with npm trusted publishing (OIDC,
     `id-token: write`). No npm token is necessary.
   - `finalize_release` runs `scripts/verify-published-packages.mjs` with the dist-tag,
     and then makes the GitHub release.

9. Check npm:

   ```sh
   npm view @loaders.gl/core@5.0.11 version
   npm view @loaders.gl/core dist-tags
   ```

   For 5.0.11, the `latest` tag showed the new version approximately 10 minutes after
   lerna reported the publication.

If you find a bug during a release, do not fix it on the release branch only. Merge the
fix into master first. Then cherry-pick it into the next patch release.

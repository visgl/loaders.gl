// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {zstdCompressSync} from 'node:zlib';
import {expect, test} from 'vitest';

test('CI build restore drains padding after the tar end marker', () => {
  const directory = mkdtempSync(join(tmpdir(), 'loaders-ci-archive-'));
  try {
    const outputDirectory = join(directory, 'output');
    const contents = 'compiled package output';
    const archivePath = join(directory, 'package-build.tar.zst');
    mkdirSync(outputDirectory);
    writeFileSync(join(directory, 'fixture.js'), contents);
    const tar = execFileSync('tar', ['-cf', '-', 'fixture.js'], {cwd: directory});
    // Delay decompressor EOF beyond the point where tar normally stops reading.
    const paddedTar = Buffer.concat([tar, Buffer.alloc(8 * 1024 * 1024)]);
    writeFileSync(archivePath, zstdCompressSync(paddedTar));

    execFileSync(process.execPath, [resolve('scripts/restore-ci-build.mjs'), archivePath], {
      cwd: outputDirectory
    });
    expect(readFileSync(join(outputDirectory, 'fixture.js'), 'utf8')).toBe(contents);
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});

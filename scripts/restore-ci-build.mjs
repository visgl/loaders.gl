// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {createReadStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {pipeline} from 'node:stream/promises';
import {createZstdDecompress} from 'node:zlib';

const archivePath = process.argv[2];
const tar = spawn('tar', ['-xf', '-'], {stdio: ['pipe', 'inherit', 'inherit']});
const [exitCode] = await Promise.all([
  once(tar, 'close').then(([code]) => code),
  pipeline(createReadStream(archivePath), createZstdDecompress(), tar.stdin)
]);

if (exitCode !== 0) {
  throw new Error(`Could not extract ${archivePath} (tar exit code ${exitCode})`);
}

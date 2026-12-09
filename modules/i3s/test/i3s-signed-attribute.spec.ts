// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {parseI3STileAttribute} from '../src/lib/parsers/parse-i3s-attribute';

test('I3S reads signed Int32 values while retaining unsigned object IDs', () => {
  const buffer = new ArrayBuffer(16);
  const view = new DataView(buffer);
  view.setUint32(0, 3, true);
  view.setInt32(4, -8, true);
  view.setInt32(8, -32000000, true);
  view.setInt32(12, 2147483647, true);

  expect(
    parseI3STileAttribute(buffer, {attributeName: 'height', attributeType: 'Int32'}).height
  ).toEqual(new Int32Array([-8, -32000000, 2147483647]));
  expect(
    parseI3STileAttribute(buffer, {attributeName: 'OBJECTID', attributeType: 'Oid32'}).OBJECTID
  ).toEqual(new Uint32Array([4294967288, 4262967296, 2147483647]));
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Format} from '@loaders.gl/core/loader-utils';

/** Number of leading bytes that the format test reads. */
const TOPOJSON_TEST_BYTE_LENGTH = 1024;

/** Matches the `"type": "Topology"` member of a TopoJSON root object. */
const TOPOJSON_TYPE_PATTERN = /"type"\s*:\s*"Topology"/;

/**
 * Tells if a buffer starts like a TopoJSON document.
 *
 * @param arrayBuffer - Leading bytes of the input.
 * @returns `true` when the bytes start a JSON object with `"type": "Topology"`.
 */
function testTopoJSON(arrayBuffer: ArrayBuffer): boolean {
  const byteLength = Math.min(arrayBuffer.byteLength, TOPOJSON_TEST_BYTE_LENGTH);
  const text = new TextDecoder().decode(new Uint8Array(arrayBuffer, 0, byteLength));
  return text.trimStart().startsWith('{') && TOPOJSON_TYPE_PATTERN.test(text);
}

/** TopoJSON topological geospatial JSON format. */
export const TopoJSONFormat = {
  name: 'TopoJSON',
  id: 'topojson',
  module: 'geospatial',
  encoding: 'json',
  format: 'topojson',
  extensions: ['topojson'],
  mimeTypes: ['application/topo+json'],
  category: 'geometry',
  text: true,
  tests: [testTopoJSON]
} as const satisfies Format;

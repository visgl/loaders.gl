// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {
  ArrayRowTable,
  Feature,
  GeoJSONTable,
  Geometry,
  ObjectRowTable,
  Schema
} from '@loaders.gl/core/schema';
import {getTableLength, getTableRowAsObject} from '@loaders.gl/core/schema-utils';
import {getGeoMetadata} from '@loaders.gl/core/schema';
import {convertWKBToGeometry} from '@loaders.gl/core/arrow-geometry/geometry-codecs';
import {convertWKTToGeometry} from '@loaders.gl/core/arrow-geometry/geometry-codecs';

/**
 * Converts a WKB- or WKT-encoded table to a GeoJSON table.
 * @param table Source table.
 * @param schema Source schema, including the default geometry column when available.
 * @param geometryColumn Selected column and encoding. Defaults to the schema's primary geometry.
 */
export function convertWKBTableToGeoJSON(
  table: ArrayRowTable | ObjectRowTable,
  schema: Schema,
  geometryColumn?: {
    /** Name of the column to use as the feature geometry. */
    name: string;
    /** Geometry encoding. Omission uses WKB. */
    encoding?: string;
  }
): GeoJSONTable {
  if (!geometryColumn) {
    const geoMetadata = getGeoMetadata(schema.metadata);
    const primaryColumn = geoMetadata?.primary_column;
    if (!primaryColumn) {
      throw new Error('no geometry column');
    }

    const columnMetadata = geoMetadata.columns?.[primaryColumn];
    if (!columnMetadata) {
      throw new Error(`missing metadata for geometry column "${primaryColumn}"`);
    }
    geometryColumn = {name: primaryColumn, encoding: columnMetadata.encoding};
  }
  const {name, encoding} = geometryColumn;

  const features: Feature[] = [];
  const length = getTableLength(table);
  for (let rowIndex = 0; rowIndex < length; rowIndex++) {
    const row = getTableRowAsObject(table, rowIndex);
    const geometry = parseGeometry(row[name], encoding);
    delete row[name];
    features.push({type: 'Feature', geometry: geometry!, properties: row});
  }

  return {shape: 'geojson-table', schema, type: 'FeatureCollection', features};
}

function parseGeometry(geometry: unknown, encoding?: string): Geometry | null {
  if (geometry == null) {
    return null;
  }
  switch (encoding?.toLowerCase()) {
    case 'wkt':
      return convertWKTToGeometry(geometry as string) || null;

    case 'wkb':
    default: {
      const arrayBuffer = ArrayBuffer.isView(geometry)
        ? geometry.buffer.slice(geometry.byteOffset, geometry.byteOffset + geometry.byteLength)
        : (geometry as ArrayBuffer);
      return convertWKBToGeometry(arrayBuffer);
    }
  }
}

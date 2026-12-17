// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table} from 'apache-arrow';
import type {ReadableFile} from '@loaders.gl/core/loader-utils';
import {
  getGeoMetadata,
  parseJSONStringMetadata,
  type Feature,
  type GeoArrowEncoding,
  type GeoJSONTable,
  type GeoJSONTableBatch,
  type Schema
} from '@loaders.gl/core/schema';
import {decodeGeoArrowGeometryColumn} from '@loaders.gl/core/arrow-geometry/geojson-table';
import {convertArrowToTable} from '@loaders.gl/core/schema-utils';

import type {ParquetLoaderOptions} from '../../parquet-loader-options';
import {getGeoArrowEncodingFromGeoParquet} from '../geo/geospatial-metadata';
import {
  parseParquetFileToArrowWithJs,
  parseParquetFileToArrowInBatchesWithJs
} from './parse-parquet-to-arrow-js';

/** The column selected for GeoJSON conversion. */
type GeometryColumn = {
  /** Column name in the projected Arrow table. */
  name: string;
  /** GeoArrow encoding used by the geometry decoder. */
  encoding: GeoArrowEncoding;
};

export async function parseGeoParquetFile(
  file: ReadableFile,
  options?: ParquetLoaderOptions
): Promise<GeoJSONTable> {
  let geometryColumn!: GeometryColumn;
  const arrowTable = await parseParquetFileToArrowWithJs(file, options, schema => {
    geometryColumn = selectGeometryColumn(schema, options);
  });
  return convertGeoParquetArrowToGeoJSON(arrowTable, geometryColumn);
}

export async function* parseGeoParquetFileInBatches(
  file: ReadableFile,
  options?: ParquetLoaderOptions
): AsyncIterable<GeoJSONTableBatch> {
  let geometryColumn!: GeometryColumn;
  const tableBatches = parseParquetFileToArrowInBatchesWithJs(file, options, schema => {
    geometryColumn = selectGeometryColumn(schema, options);
  });

  for await (const batch of tableBatches) {
    const geojsonTable = convertGeoParquetArrowToGeoJSON(batch, geometryColumn);
    yield {
      batchType: 'data',
      shape: geojsonTable.shape,
      type: geojsonTable.type,
      schema: geojsonTable.schema,
      features: geojsonTable.features,
      length: batch.numRows
    };
  }
}

/** Selects a geometry from the full schema and checks that projection retains it. */
function selectGeometryColumn(schema: Schema, options?: ParquetLoaderOptions): GeometryColumn {
  const geoMetadata = getGeoMetadata(schema.metadata);
  const candidates = new Map<string, string | undefined>();

  for (const field of schema.fields) {
    const columnMetadata = geoMetadata?.columns?.[field.name];
    const logicalType = field.metadata?.logicalType;
    const nativeType = logicalType && parseJSONStringMetadata(logicalType);
    if (nativeType && (nativeType.type === 'GEOMETRY' || nativeType.type === 'GEOGRAPHY')) {
      candidates.set(field.name, 'WKB');
    } else if (columnMetadata) {
      candidates.set(field.name, columnMetadata.encoding);
    }
  }

  let name = options?.parquet?.geometryColumn ?? geoMetadata?.primary_column;
  if (name === undefined) {
    const names = Array.from(candidates.keys());
    if (names.length > 1) {
      throw new Error(
        `Multiple geometry columns (${names.join(', ')}). Set parquet.geometryColumn for GeoJSON output.`
      );
    }
    [name] = names;
  }
  if (name === undefined) {
    throw new Error('no geometry column');
  }
  if (!candidates.has(name)) {
    throw new Error(`Geometry column "${name}" is missing or has no geometry annotation`);
  }
  const columns = options?.parquet?.columns;
  if (columns?.length && !columns.includes(name)) {
    throw new Error(
      `Geometry column "${name}" must be included in parquet.columns for GeoJSON output`
    );
  }
  const parquetEncoding = candidates.get(name) || 'wkb';
  const encoding =
    parquetEncoding.toLowerCase() === 'wkt'
      ? 'geoarrow.wkt'
      : getGeoArrowEncodingFromGeoParquet(parquetEncoding);
  if (!encoding) {
    throw new Error(
      `Geometry column "${name}" uses encoding "${parquetEncoding}", which is unsupported for GeoJSON output`
    );
  }
  return {name, encoding};
}

/** Decodes the selected Arrow vector while preserving GeoParquet's row property representation. */
function convertGeoParquetArrowToGeoJSON(
  arrowTable: Table,
  geometryColumn: GeometryColumn
): GeoJSONTable {
  const {name, encoding} = geometryColumn;
  const column = arrowTable.getChild(name);
  if (!column) {
    throw new Error(`Could not find geometry column "${name}"`);
  }

  const {data, schema} = convertArrowToTable(arrowTable, 'object-row-table');
  const geometries = arrowTable.numRows ? decodeGeoArrowGeometryColumn(column, encoding) : [];
  const features = data.map((properties, rowIndex): Feature => {
    delete properties[name];
    return {type: 'Feature', geometry: geometries[rowIndex] as Feature['geometry'], properties};
  });
  return {shape: 'geojson-table', type: 'FeatureCollection', schema, features};
}

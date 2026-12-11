// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {ReadableFile} from '@loaders.gl/core/loader-utils';
import {
  getGeoMetadata,
  parseJSONStringMetadata,
  type GeoJSONTable,
  type GeoJSONTableBatch,
  type ObjectRowTable,
  type Schema
} from '@loaders.gl/core/schema';
import {convertWKBTableToGeoJSON} from '@loaders.gl/core/arrow-geometry/wkb-table';
import {convertArrowToTable} from '@loaders.gl/core/schema-utils';

import type {ParquetLoaderOptions} from '../../parquet-loader-options';
import {
  parseParquetFileToArrowWithJs,
  parseParquetFileToArrowInBatchesWithJs
} from './parse-parquet-to-arrow-js';

/** The column selected for GeoJSON conversion. */
type GeometryColumn = NonNullable<Parameters<typeof convertWKBTableToGeoJSON>[2]>;

export async function parseGeoParquetFile(
  file: ReadableFile,
  options?: ParquetLoaderOptions
): Promise<GeoJSONTable> {
  let geometryColumn: GeometryColumn | undefined;
  const arrowTable = await parseParquetFileToArrowWithJs(file, options, schema => {
    geometryColumn = selectGeometryColumn(schema, options);
  });
  const objectRowTable = convertArrowToTable(arrowTable, 'object-row-table') as ObjectRowTable;
  return convertWKBTableToGeoJSON(objectRowTable, objectRowTable.schema!, geometryColumn);
}

export async function* parseGeoParquetFileInBatches(
  file: ReadableFile,
  options?: ParquetLoaderOptions
): AsyncIterable<GeoJSONTableBatch> {
  let geometryColumn: GeometryColumn | undefined;
  const tableBatches = parseParquetFileToArrowInBatchesWithJs(file, options, schema => {
    geometryColumn = selectGeometryColumn(schema, options);
  });

  for await (const batch of tableBatches) {
    const objectRowTable = convertArrowToTable(batch, 'object-row-table') as ObjectRowTable;
    const geojsonTable = convertWKBTableToGeoJSON(
      objectRowTable,
      objectRowTable.schema!,
      geometryColumn
    );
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
  const encoding = candidates.get(name);
  if (encoding && !['wkb', 'wkt'].includes(encoding.toLowerCase())) {
    throw new Error(
      `Geometry column "${name}" uses encoding "${encoding}", which is unsupported for GeoJSON output`
    );
  }
  return {name, encoding};
}

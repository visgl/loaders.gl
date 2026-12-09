// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';
import type {ArrayType, DataType, Field, Schema} from '@loaders.gl/core/schema';
import {
  convertSchemaToArrow,
  convertTable,
  deserializeArrowField
} from '@loaders.gl/core/schema-utils';
import type {ParquetRowGroup} from '../../parquetjs/schema/declare';
import type {ParquetSchema} from '../../parquetjs/schema/schema';
import {PARQUET_LOGICAL_TYPES} from '../../parquetjs/schema/types';
import {viewTimestampStorageData} from '../../../lib/arrow-timestamp-storage';
import {
  hasStandardNestedCollection,
  normalizeLegacyArrowValue,
  normalizeNestedParquetValue
} from './normalize-parquet-collections';

/** Materializes source columns, unwrapping standard collections before Arrow conversion. */
export function materializeParquetArrowColumns(
  parquetSchema: ParquetSchema,
  rowGroup: ParquetRowGroup,
  schema: Schema
): Record<string, ArrayType> {
  const collectionFields = schema.fields
    .filter(field => typeof field.type === 'object' && parquetSchema.fields[field.name]?.fields)
    .map(field => deserializeArrowField(field))
    .filter(field => hasStandardNestedCollection(parquetSchema.fields[field.name], field.type));
  // Timestamps stay exact counts; `convertParquetColumnsToArrow` stores them unchanged.
  const options = {preserveTimestampCounts: true};
  if (!collectionFields.length) {
    return parquetSchema.materializeColumns(rowGroup, options);
  }

  const collectionNames = new Set(collectionFields.map(field => field.name));
  const collectionColumns: ParquetRowGroup['columnData'] = {};
  const otherColumns: ParquetRowGroup['columnData'] = {};
  for (const [key, column] of Object.entries(rowGroup.columnData)) {
    const columns = collectionNames.has(parquetSchema.findFieldBranch(key)[0].name)
      ? collectionColumns
      : otherColumns;
    columns[key] = column;
  }
  const columns = parquetSchema.materializeColumns(
    {...rowGroup, columnData: otherColumns},
    options
  );
  const rows = parquetSchema.materializeRows({...rowGroup, columnData: collectionColumns}, options);
  for (const field of collectionFields) {
    const parquetField = parquetSchema.findField(field.name);
    columns[field.name] = rows.map(row =>
      normalizeLegacyArrowValue(
        normalizeNestedParquetValue(row[field.name], parquetField, field.type),
        field
      )
    );
  }
  return columns;
}

/**
 * Converts columns from `materializeParquetArrowColumns` to Arrow. Timestamp counts are built as
 * Int64 storage and viewed with their timestamp types, because Arrow's timestamp builders take
 * epoch milliseconds.
 */
export function convertParquetColumnsToArrow(
  schema: Schema,
  columns: Record<string, ArrayType>
): arrow.Table {
  const storageSchema = {...schema, fields: schema.fields.map(getTimestampStorageField)};
  const table = convertTable(
    {shape: 'columnar-table', schema: storageSchema, data: columns},
    'arrow'
  );
  if (storageSchema.fields.every((field, index) => field === schema.fields[index])) return table;
  const arrowSchema = convertSchemaToArrow(schema);
  const structType = new arrow.Struct(arrowSchema.fields);
  return new arrow.Table(
    arrowSchema,
    table.batches.map(
      batch => new arrow.RecordBatch(arrowSchema, viewTimestampStorageData(batch.data, structType))
    )
  );
}

/**
 * Converts the timestamp counts of top-level columns to the dates that Parquet predicates
 * compare, leaving the exact columns unchanged.
 */
export function convertTimestampColumnsToDates(
  parquetSchema: ParquetSchema,
  columns: Record<string, ArrayType>
): Record<string, ArrayType> {
  let predicateColumns = columns;
  for (const [name, values] of Object.entries(columns)) {
    const field = parquetSchema.fields[name];
    const logicalType = field && !field.fields && (field.originalType || field.primitiveType);
    const fromPrimitive =
      logicalType && logicalType.startsWith('TIMESTAMP_')
        ? PARQUET_LOGICAL_TYPES[logicalType].fromPrimitive
        : undefined;
    if (fromPrimitive) {
      predicateColumns = predicateColumns === columns ? {...columns} : predicateColumns;
      predicateColumns[name] = Array.from(values as ArrayLike<unknown>, value =>
        value === null || value === undefined ? value : fromPrimitive(value, field)
      );
    }
  }
  return predicateColumns;
}

/** Replaces timestamp types in a serialized field with the Int64 type of their storage. */
function getTimestampStorageField(field: Field): Field {
  const type = getTimestampStorageDataType(field.type);
  return type === field.type ? field : {...field, type};
}

/** Returns a serialized type with timestamps replaced by Int64, or the same type without any. */
function getTimestampStorageDataType(type: DataType): DataType {
  if (typeof type === 'string') return type.startsWith('timestamp-') ? 'int64' : type;
  if (type.type === 'timestamp') return 'int64';
  if (!('children' in type)) return type;
  const children = type.children.map(getTimestampStorageField);
  return children.every((child, index) => child === type.children[index])
    ? type
    : {...type, children};
}

/** Checks whether a projection includes a native GeoArrow list geometry. */
export function hasNativeGeoArrowList(schema: Schema): boolean {
  return schema.fields.some(
    field =>
      typeof field.type === 'object' &&
      field.type.type === 'list' &&
      field.metadata?.['ARROW:extension:name']?.startsWith('geoarrow.')
  );
}

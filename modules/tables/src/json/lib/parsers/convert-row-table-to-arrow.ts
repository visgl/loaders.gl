// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {updateNativeArrowTableMetadata} from '@loaders.gl/core/schema-utils';
import {getJSONContainerMetadata} from './json-container-metadata';
import type {
  ArrayRowTable,
  Field,
  Feature,
  ObjectRowTable,
  Schema,
  TableBatch
} from '@loaders.gl/core/schema';
import {
  type LegacyGeoJSONCRS,
  convertFeaturesToGeoArrowTable,
  makeGeoArrowFeatureRows,
  makeGeoArrowFeatureSchema
} from '@loaders.gl/core/arrow-geometry/feature-table';
import {
  ArrowTableBuilder,
  convertArrowToSchema,
  convertSchemaToArrow,
  makeArrowRecordBatch,
  type ArrowViewTypeMode
} from '@loaders.gl/core/schema-utils';
import * as arrow from 'apache-arrow';

type PrimitiveArrowDataType = 'null' | 'bool' | 'float64' | 'utf8' | 'date-millisecond';

type ArrowLikeDataType =
  | PrimitiveArrowDataType
  | {
      type: 'list';
      children: [ArrowLikeField];
    }
  | {
      type: 'struct';
      children: ArrowLikeField[];
    };

type ArrowLikeField = {
  name: string;
  type: ArrowLikeDataType;
  nullable: boolean;
};

/** Schema input accepted by JSON Arrow conversion. */
export type JSONArrowSchema = Schema | arrow.Schema;

/** Controls how JSON Arrow conversion handles values that do not match the active schema. */
export type ArrowConversionOptions = {
  /** Controls whether supported Arrow runtimes should use BinaryView and Utf8View columns. */
  viewTypes?: ArrowViewTypeMode;
  /** Behavior when a row value does not match the schema field type. */
  onTypeMismatch?: 'error' | 'null';
  /** Behavior when a row omits a schema field or array column. */
  onMissingField?: 'error' | 'null';
  /** Behavior when a row contains a field or array column that is not in the schema. */
  onExtraField?: 'error' | 'drop';
  /** Behavior when a number must be converted to an integer Arrow field. */
  integerConversion?: 'clamp-and-round' | 'null' | 'warn' | 'error';
  /** Behavior when a number must be converted to a Utf8 Arrow field. */
  utf8Conversion?: 'number-to-string' | 'error';
  /** Whether recovered conversion issues should be logged once per issue kind and field path. */
  logRecoveries?: boolean;
};

/** Options for JSON row-table to Arrow table conversion. */
export type JSONArrowConversionOptions = {
  /** Optional schema to convert against instead of inferring from the current rows. */
  schema?: JSONArrowSchema;
  /** Optional conversion recovery policy. */
  arrowConversion?: ArrowConversionOptions;
  /** Loader log object used for non-spammy recovery warnings. */
  log?: any;
  /** Internal compatibility mode for rows used to infer the current schema. */
  allowMissingNullableFields?: boolean;
};

/** Options for GeoJSON feature to GeoArrow table conversion. */
export type GeoJSONArrowConversionOptions = JSONArrowConversionOptions & {
  /** Geometry column name to use when converting GeoJSON feature rows to GeoArrow WKB. */
  geoarrowGeometryColumn?: string;
  /** Optional legacy GeoJSON root CRS metadata to preserve on GeoArrow output. */
  crs?: LegacyGeoJSONCRS | null;
  /** Preferred encoding for Arrow geometry output. */
  geoarrow?: {encodingPreference?: import('@loaders.gl/core/schema').GeoArrowEncodingPreference};
};

type NormalizedArrowConversionOptions = Required<ArrowConversionOptions>;

type ConversionWarningKind =
  | 'type-mismatch'
  | 'missing-field'
  | 'extra-field'
  | 'integer-conversion';

type ConversionLogger = {
  warn: (kind: ConversionWarningKind, path: string, message: string) => void;
};

const DEFAULT_ARROW_CONVERSION_OPTIONS: NormalizedArrowConversionOptions = {
  viewTypes: 'never',
  onTypeMismatch: 'error',
  onMissingField: 'error',
  onExtraField: 'error',
  integerConversion: 'error',
  utf8Conversion: 'error',
  logRecoveries: true
};

/** Streams native Arrow batches against the declared or first inferred NDJSON schema. */
export async function* makeNDJSONArrowBatchIterator(
  batches: AsyncIterable<TableBatch>,
  options?: JSONArrowConversionOptions
): AsyncIterable<arrow.RecordBatch> {
  let frozenSchema: Schema | null = options?.schema
    ? normalizeJSONArrowSchema(options.schema)
    : null;

  let emitted = false;
  for await (const batch of batches) {
    const rowBatch = batch as ObjectRowTable | ArrayRowTable;
    const arrowTable = convertRowTableToArrowTable(rowBatch, {
      ...options,
      schema: frozenSchema || undefined
    });

    if (!frozenSchema && arrowTable.numRows > 0) {
      frozenSchema = convertArrowToSchema(arrowTable.schema);
    }

    emitted = true;
    if (arrowTable.batches.length) {
      yield* arrowTable.batches;
    } else {
      yield new arrow.RecordBatch(arrowTable.schema, undefined);
    }
  }
  if (!emitted) {
    const data = convertRowTableToArrowTable(
      {shape: 'object-row-table', data: []},
      {...options, schema: frozenSchema || undefined}
    );
    yield data.batches[0] ?? new arrow.RecordBatch(data.schema, undefined);
  }
}

/** Converts row-table data batches to Arrow batches while preserving metadata batches. */
export async function* convertTableBatchesToArrow<TBatch extends {batchType?: string}>(
  batches: AsyncIterable<TableBatch | TBatch>,
  options?: JSONArrowConversionOptions
): AsyncIterable<arrow.RecordBatch | TBatch> {
  let frozenSchema: Schema | null = options?.schema
    ? normalizeJSONArrowSchema(options.schema)
    : null;

  let containerMetadata: Record<string, string> = {};
  let emittedMetadata: string | undefined;
  for await (const batch of batches) {
    if (batch.batchType !== 'data') {
      const metadataBatch = batch as {container?: unknown; jsonpath?: string};
      containerMetadata = {
        ...containerMetadata,
        ...getJSONContainerMetadata(metadataBatch.container, metadataBatch.jsonpath)
      };
      if (
        batch.batchType === 'final-result' &&
        emittedMetadata !== JSON.stringify(containerMetadata)
      ) {
        const emptyTable = convertRowTableToArrowTable(
          {shape: 'object-row-table', data: []},
          {...options, schema: frozenSchema || undefined}
        );
        yield* updateNativeArrowTableMetadata(emptyTable, containerMetadata).batches;
      }
      yield batch as TBatch;
      continue;
    }

    const rowBatch = batch as unknown as ObjectRowTable | ArrayRowTable;
    if (rowBatch.shape !== 'object-row-table' && rowBatch.shape !== 'array-row-table') {
      throw new Error('JSONLoader: Arrow output requires row-table data batches');
    }

    const arrowTable = convertRowTableToArrowTable(rowBatch, {
      ...options,
      schema: frozenSchema || undefined
    });

    if (!frozenSchema && arrowTable.numRows > 0) {
      frozenSchema = convertArrowToSchema(arrowTable.schema);
    }

    const refinedTable = updateNativeArrowTableMetadata(arrowTable, containerMetadata);
    emittedMetadata = JSON.stringify(containerMetadata);
    const jsonpath = (batch as {jsonpath?: string}).jsonpath;
    for (const recordBatch of refinedTable.batches) {
      if (jsonpath) recordBatch.metadata.set('jsonpath', String(jsonpath));
      yield recordBatch;
    }
  }
}

/** Converts GeoJSON features to a GeoArrow WKB Arrow table using JSON Arrow schema policies. */
export function convertGeoJSONFeaturesToArrowTable(
  features: Feature[],
  options?: GeoJSONArrowConversionOptions
): arrow.Table {
  if (
    options?.geoarrow?.encodingPreference &&
    options.geoarrow.encodingPreference !== 'geoarrow.wkb'
  ) {
    const geometryColumnName = options.geoarrowGeometryColumn || 'geometry';
    const normalizedSchema = options.schema ? normalizeJSONArrowSchema(options.schema) : undefined;
    const propertySchema = normalizedSchema
      ? {
          fields: normalizedSchema.fields.filter(field => field.name !== geometryColumnName),
          metadata: normalizedSchema.metadata
        }
      : undefined;
    return convertFeaturesToGeoArrowTable(features, {
      geometryColumnName,
      propertySchema,
      crs: options.crs,
      geoarrow: {encodingPreference: options.geoarrow.encodingPreference}
    });
  }
  const geometryColumnName = options?.geoarrowGeometryColumn || 'geometry';
  const inferredSchema = makeGeoArrowFeatureSchema(features, {
    geometryColumnName,
    encoding: 'wkb',
    crs: options?.crs
  });
  const schema = options?.schema
    ? applyGeoArrowMetadataToSuppliedSchema(
        normalizeJSONArrowSchema(options.schema),
        inferredSchema,
        geometryColumnName
      )
    : inferredSchema;
  validateGeoArrowSchema(schema, geometryColumnName);

  return convertRowTableToArrowTable(
    {
      shape: 'object-row-table',
      schema,
      data: makeGeoArrowFeatureRows(features, {geometryColumnName, encoding: 'wkb'})
    },
    {
      ...options,
      schema,
      allowMissingNullableFields: options?.schema === undefined
    }
  );
}

/** Converts a row table to an Arrow table with recursive JSON schema inference. */
export function convertRowTableToArrowTable(
  table: ObjectRowTable | ArrayRowTable,
  options?: JSONArrowConversionOptions
): arrow.Table {
  const schema = options?.schema
    ? normalizeJSONArrowSchema(options.schema)
    : deduceJSONArrowSchema(table);
  const conversionOptions = normalizeArrowConversionOptions(options?.arrowConversion);
  const conversionLogger = makeConversionLogger(options?.log, conversionOptions.logRecoveries);
  const allowMissingNullableFields =
    options?.allowMissingNullableFields ?? options?.schema === undefined;

  if (schema.fields.length === 0) {
    validateEmptySchemaRowTable(table, conversionOptions, conversionLogger);
    return makeEmptyFieldArrowTable(schema, table.data.length);
  }

  const arrowTableBuilder = new ArrowTableBuilder(schema, {
    viewTypes: conversionOptions.viewTypes
  });

  const normalizationOptions = {allowMissingNullableFields};
  switch (table.shape) {
    case 'array-row-table':
      for (const row of table.data) {
        arrowTableBuilder.addArrayRow(
          normalizeArrayRowForArrow(
            row,
            schema,
            conversionOptions,
            conversionLogger,
            normalizationOptions
          )
        );
      }
      break;
    case 'object-row-table': {
      const schemaFieldNames = new Set(schema.fields.map(field => field.name));
      const normalizedValues = new Array<unknown>(schema.fields.length);
      for (const row of table.data) {
        normalizeObjectRowForArrow(
          row,
          schema,
          schemaFieldNames,
          normalizedValues,
          conversionOptions,
          conversionLogger,
          normalizationOptions
        );
        // ArrowTableBuilder consumes the values synchronously, so the array can be reused.
        arrowTableBuilder.addArrayRow(normalizedValues);
      }
      break;
    }
    default:
      throw new Error('invalid row table shape');
  }

  return arrowTableBuilder.finishTable();
}

/** Validates that all observed row values are compatible with the supplied Arrow schema. */
export function validateRowTableAgainstArrowSchema(
  table: ObjectRowTable | ArrayRowTable,
  schema: Schema
): void {
  convertRowTableToArrowTable(table, {schema, arrowConversion: DEFAULT_ARROW_CONVERSION_OPTIONS});
}

/** Normalizes an accepted JSON Arrow schema input to a serializable loaders.gl schema. */
export function normalizeJSONArrowSchema(schema: JSONArrowSchema): Schema {
  return schema instanceof arrow.Schema ? convertArrowToSchema(schema) : schema;
}

function applyGeoArrowMetadataToSuppliedSchema(
  schema: Schema,
  inferredSchema: Schema,
  geometryColumnName: string
): Schema {
  const inferredGeometryField = inferredSchema.fields.find(
    field => field.name === geometryColumnName
  );

  return {
    ...schema,
    fields: schema.fields.map(field =>
      field.name === geometryColumnName
        ? {
            ...field,
            metadata: {
              ...(field.metadata || {}),
              ...(inferredGeometryField?.metadata || {})
            }
          }
        : field
    ),
    metadata: {
      ...(schema.metadata || {}),
      ...(inferredSchema.metadata?.geo ? {geo: inferredSchema.metadata.geo} : {})
    }
  };
}

function validateGeoArrowSchema(schema: Schema, geometryColumnName: string): void {
  const geometryField = schema.fields.find(field => field.name === geometryColumnName);

  if (!geometryField) {
    throw new Error(
      `JSONLoader: GeoJSON Arrow schema must include geometry field "${geometryColumnName}"`
    );
  }

  if (geometryField.type !== 'binary' && geometryField.type !== 'binary-view') {
    throw new Error(
      `JSONLoader: GeoJSON Arrow geometry field "${geometryColumnName}" must have binary type`
    );
  }
}

function normalizeArrowConversionOptions(
  options?: ArrowConversionOptions
): NormalizedArrowConversionOptions {
  return {
    ...DEFAULT_ARROW_CONVERSION_OPTIONS,
    ...options
  };
}

function makeConversionLogger(log: any, enabled: boolean): ConversionLogger {
  const warnedKeys = new Set<string>();

  return {
    warn: (kind: ConversionWarningKind, path: string, message: string) => {
      if (!enabled) {
        return;
      }

      const warningKey = `${kind}:${path}`;
      if (warnedKeys.has(warningKey)) {
        return;
      }
      warnedKeys.add(warningKey);

      if (typeof log?.once === 'function') {
        log.once(message)();
        return;
      }

      if (typeof log?.warn === 'function') {
        log.warn(message)();
      }
    }
  };
}

function validateEmptySchemaRowTable(
  table: ObjectRowTable | ArrayRowTable,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger
): void {
  for (const row of table.data) {
    if (table.shape === 'array-row-table') {
      for (let columnIndex = 0; columnIndex < row.length; columnIndex++) {
        handleExtraField(
          `column${columnIndex + 1}`,
          conversionOptions,
          conversionLogger,
          'JSONLoader: incompatible Arrow schema, unexpected column index 0'
        );
      }
      continue;
    }

    for (const columnName of Object.keys(row)) {
      handleExtraField(
        columnName,
        conversionOptions,
        conversionLogger,
        `JSONLoader: incompatible Arrow schema, unexpected field ${columnName}`
      );
    }
  }
}

export function makeEmptyFieldArrowTable(schema: Schema, rowCount: number): arrow.Table {
  const arrowSchema = convertSchemaToArrow(schema);
  const arrowData = new arrow.Data(new arrow.Struct([]), 0, rowCount, 0, undefined, []);
  const arrowRecordBatch = makeArrowRecordBatch(arrowSchema, arrowData);

  return new arrow.Table(arrowSchema, [arrowRecordBatch]);
}

/** Builds a loaders.gl schema for nested JSON rows. */
function deduceJSONArrowSchema(table: ObjectRowTable | ArrayRowTable): Schema {
  let fields: ArrowLikeField[] = [];

  if (table.shape === 'array-row-table') {
    for (const row of table.data) {
      fields = mergeStructFields(fields, getStructChildren(inferArrayRowField(row).type), 'row');
    }
  } else {
    for (const row of table.data) {
      fields = mergeStructFields(fields, getStructChildren(inferObjectRowField(row).type), 'row');
    }
  }

  return {
    fields: fields.map(field => toSchemaField(field)),
    metadata: table.schema?.metadata || {}
  };
}

/** Infers one synthetic struct field from an array row. */
function inferArrayRowField(row: unknown[]): ArrowLikeField {
  const fields = row.map((value, columnIndex) =>
    inferValueField(`column${columnIndex + 1}`, value)
  );
  return {
    name: 'row',
    type: {
      type: 'struct',
      children: fields
    },
    nullable: false
  };
}

/** Infers one synthetic struct field from an object row. */
function inferObjectRowField(row: {[columnName: string]: unknown}): ArrowLikeField {
  const fields = Object.entries(row).map(([columnName, value]) =>
    inferValueField(columnName, value)
  );
  return {
    name: 'row',
    type: {
      type: 'struct',
      children: fields
    },
    nullable: false
  };
}

/** Infers a field from one JSON value. */
function inferValueField(name: string, value: unknown): ArrowLikeField {
  if (value === null || value === undefined) {
    return {name, type: 'null', nullable: true};
  }

  if (Array.isArray(value)) {
    let itemField: ArrowLikeField = {name: 'item', type: 'null', nullable: true};
    for (const itemValue of value) {
      itemField = mergeFields(itemField, inferValueField('item', itemValue), `${name}[]`);
    }
    return {
      name,
      type: {
        type: 'list',
        children: [itemField]
      },
      nullable: false
    };
  }

  if (value instanceof Date) {
    return {name, type: 'date-millisecond', nullable: false};
  }

  switch (typeof value) {
    case 'number':
      return {name, type: 'float64', nullable: false};
    case 'boolean':
      return {name, type: 'bool', nullable: false};
    case 'string':
      return {name, type: 'utf8', nullable: false};
    case 'object':
      return {
        name,
        type: {
          type: 'struct',
          children: Object.entries(value as {[key: string]: unknown}).map(([key, childValue]) =>
            inferValueField(key, childValue)
          )
        },
        nullable: false
      };
    default:
      throw new Error(`Unsupported JSON value type at ${name}: ${typeof value}`);
  }
}

/** Merges two struct field lists while tracking nullable missing fields. */
function mergeStructFields(
  leftFields: ArrowLikeField[],
  rightFields: ArrowLikeField[],
  path: string
): ArrowLikeField[] {
  const mergedFields = leftFields.map(field => cloneField(field));
  const mergedFieldIndex = new Map(mergedFields.map((field, index) => [field.name, index]));
  const rightFieldNames = new Set<string>();

  for (const rightField of rightFields) {
    rightFieldNames.add(rightField.name);
    const leftFieldIndex = mergedFieldIndex.get(rightField.name);
    if (leftFieldIndex === undefined) {
      mergedFields.push({...cloneField(rightField), nullable: true});
      mergedFieldIndex.set(rightField.name, mergedFields.length - 1);
      continue;
    }

    mergedFields[leftFieldIndex] = mergeFields(
      mergedFields[leftFieldIndex],
      rightField,
      `${path}.${rightField.name}`
    );
  }

  for (const field of mergedFields) {
    if (!rightFieldNames.has(field.name)) {
      field.nullable = true;
    }
  }

  return mergedFields;
}

/** Merges two field definitions observed at different rows or nesting levels. */
function mergeFields(
  leftField: ArrowLikeField,
  rightField: ArrowLikeField,
  path: string
): ArrowLikeField {
  if (leftField.name !== rightField.name) {
    throw new Error(`JSONLoader: incompatible field merge at ${path}`);
  }

  if (leftField.type === 'null') {
    return {
      name: leftField.name,
      type: cloneDataType(rightField.type),
      nullable: true
    };
  }

  if (rightField.type === 'null') {
    return {
      name: leftField.name,
      type: cloneDataType(leftField.type),
      nullable: true
    };
  }

  return {
    name: leftField.name,
    type: mergeDataTypes(leftField.type, rightField.type, path),
    nullable: leftField.nullable || rightField.nullable
  };
}

/** Merges two non-null Arrow-like data types, rejecting incompatible shapes. */
function mergeDataTypes(
  leftType: ArrowLikeDataType,
  rightType: ArrowLikeDataType,
  path: string
): ArrowLikeDataType {
  if (typeof leftType === 'string' || typeof rightType === 'string') {
    if (leftType === rightType) {
      return cloneDataType(leftType);
    }
    throw new Error(
      `JSONLoader: incompatible Arrow field types at ${path}: ${formatDataType(leftType)} vs ${formatDataType(rightType)}`
    );
  }

  if (leftType.type !== rightType.type) {
    throw new Error(
      `JSONLoader: incompatible Arrow field types at ${path}: ${formatDataType(leftType)} vs ${formatDataType(rightType)}`
    );
  }

  switch (leftType.type) {
    case 'list':
      return {
        type: 'list',
        children: [mergeFields(leftType.children[0], rightType.children[0], `${path}[]`)]
      };

    case 'struct':
      return {
        type: 'struct',
        children: mergeStructFields(leftType.children, rightType.children, path)
      };

    default:
      throw new Error(`JSONLoader: unsupported Arrow field type at ${path}`);
  }
}

/** Returns struct children or an empty list when the type is not a struct. */
function getStructChildren(type: ArrowLikeDataType): ArrowLikeField[] {
  return typeof type === 'object' && type.type === 'struct' ? type.children : [];
}

/** Converts an inferred field to a loaders.gl schema field. */
function toSchemaField(field: ArrowLikeField): Field {
  return {
    name: field.name,
    type: toSchemaDataType(field.type),
    nullable: field.nullable
  };
}

/** Converts one inferred Arrow-like type to a loaders.gl data type. */
function toSchemaDataType(type: ArrowLikeDataType): Field['type'] {
  if (typeof type === 'string') {
    return type;
  }

  switch (type.type) {
    case 'list':
      return {
        type: 'list',
        children: [toSchemaField(type.children[0])]
      };

    case 'struct':
      return {
        type: 'struct',
        children: type.children.map(child => toSchemaField(child))
      };

    default:
      throw new Error('JSONLoader: unsupported inferred Arrow type');
  }
}

/** Accumulates the existing JSON type-inference rules from decoded fields. */
export function makeJSONArrowSchemaInferer(): {
  addFields(fields: ReadonlyMap<string, unknown>, order: readonly string[]): void;
  getSchema(): Schema;
} {
  let inferred: ArrowLikeField[] = [];
  return {
    addFields(fields, order) {
      const observed = order.map(name => inferValueField(name, fields.get(name)));
      inferred = mergeStructFields(inferred, observed, 'row');
    },
    getSchema() {
      return {fields: inferred.map(field => toSchemaField(field)), metadata: {}};
    }
  };
}

/** Applies the row conversion policy to cells beyond the declared positional schema. */
export function makeJSONArrowExtraCellHandler(options: JSONArrowConversionOptions) {
  const conversion = normalizeArrowConversionOptions(options.arrowConversion);
  const log = makeConversionLogger(options.log, conversion.logRecoveries);
  return (index: number) =>
    handleExtraField(
      `column${index + 1}`,
      conversion,
      log,
      `JSONLoader: incompatible Arrow schema, unexpected column index ${index}`
    );
}

/** Applies the same value conversion policy used by the Arrow column writer. */
export function makeJSONArrowPredicateValueReader(
  field: Schema['fields'][number],
  options: JSONArrowConversionOptions
) {
  const conversion = normalizeArrowConversionOptions(options.arrowConversion);
  const log = makeConversionLogger(options.log, conversion.logRecoveries);
  return (fields: ReadonlyMap<string, unknown>): unknown =>
    normalizeValueForArrow(
      field,
      fields.get(field.name),
      field.name,
      fields.has(field.name),
      conversion,
      log,
      {allowMissingNullableFields: options.allowMissingNullableFields ?? false}
    );
}

/** Writes lexically decoded fields directly into an existing Arrow builder. */
export function makeJSONArrowFieldAppender(
  builder: ArrowTableBuilder,
  schema: Schema,
  options: JSONArrowConversionOptions
): (fields: ReadonlyMap<string, unknown>) => void {
  const schemaFieldNames = new Set(schema.fields.map(field => field.name));
  const conversionOptions = normalizeArrowConversionOptions(options.arrowConversion);
  const conversionLogger = makeConversionLogger(options.log, conversionOptions.logRecoveries);
  const normalizationOptions = {
    allowMissingNullableFields: options.allowMissingNullableFields ?? false
  };
  const values = new Array<unknown>(schema.fields.length);
  return fields => {
    for (const name of fields.keys()) {
      if (!schemaFieldNames.has(name)) {
        handleExtraField(
          name,
          conversionOptions,
          conversionLogger,
          `JSONLoader: incompatible Arrow schema, unexpected field ${name}`
        );
      }
    }
    for (let index = 0; index < schema.fields.length; index++) {
      const field = schema.fields[index];
      values[index] = normalizeValueForArrow(
        field,
        fields.get(field.name),
        field.name,
        fields.has(field.name),
        conversionOptions,
        conversionLogger,
        normalizationOptions
      );
    }
    builder.addArrayRow(values);
  };
}

/** Writes an object's normalized values to a reusable array in Arrow schema order. */
function normalizeObjectRowForArrow(
  row: {[columnName: string]: unknown},
  schema: Schema,
  schemaFieldNames: ReadonlySet<string>,
  normalizedValues: unknown[],
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger,
  normalizationOptions: {allowMissingNullableFields: boolean}
): void {
  for (const columnName of Object.keys(row)) {
    if (!schemaFieldNames.has(columnName)) {
      handleExtraField(
        columnName,
        conversionOptions,
        conversionLogger,
        `JSONLoader: incompatible Arrow schema, unexpected field ${columnName}`
      );
    }
  }

  for (let fieldIndex = 0; fieldIndex < schema.fields.length; fieldIndex++) {
    const field = schema.fields[fieldIndex];
    normalizedValues[fieldIndex] = normalizeValueForArrow(
      field,
      row[field.name],
      field.name,
      Object.prototype.hasOwnProperty.call(row, field.name),
      conversionOptions,
      conversionLogger,
      normalizationOptions
    );
  }
}

/** Normalizes one array row against the active Arrow schema. */
function normalizeArrayRowForArrow(
  row: unknown[],
  schema: Schema,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger,
  normalizationOptions: {allowMissingNullableFields: boolean}
): unknown[] {
  if (row.length > schema.fields.length) {
    for (let fieldIndex = schema.fields.length; fieldIndex < row.length; fieldIndex++) {
      handleExtraField(
        `column${fieldIndex + 1}`,
        conversionOptions,
        conversionLogger,
        `JSONLoader: incompatible Arrow schema, unexpected column index ${fieldIndex}`
      );
    }
  }

  return schema.fields.map((field, fieldIndex) =>
    normalizeValueForArrow(
      field,
      row[fieldIndex],
      field.name,
      fieldIndex < row.length,
      conversionOptions,
      conversionLogger,
      normalizationOptions
    )
  );
}

/** Normalizes nested values so Arrow builders receive explicit `null`s. */
function normalizeValueForArrow(
  field: Field,
  value: unknown,
  path: string,
  hasValue: boolean,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger,
  normalizationOptions: {allowMissingNullableFields: boolean}
): unknown {
  if (!hasValue) {
    return recoverMissingField(
      field,
      path,
      conversionOptions,
      conversionLogger,
      normalizationOptions
    );
  }

  if (value === null || value === undefined) {
    if (field.nullable || field.type === 'null') {
      return null;
    }
    return recoverTypeMismatch(
      field,
      path,
      conversionOptions,
      conversionLogger,
      `JSONLoader: incompatible Arrow field at ${path}, expected ${formatFieldType(field)}`
    );
  }

  if (typeof field.type === 'string') {
    if (isPrimitiveValueCompatible(value, field.type)) {
      return field.type === 'int64' || field.type === 'uint64' ? BigInt(value as number) : value;
    }
    if (
      (field.type === 'utf8' || field.type === 'utf8-view') &&
      typeof value === 'number' &&
      conversionOptions.utf8Conversion === 'number-to-string'
    ) {
      return String(value);
    }
    if (isIntegerFieldType(field.type) && typeof value === 'number') {
      const recoveredValue = recoverIntegerConversion(
        field,
        value,
        path,
        conversionOptions,
        conversionLogger
      );
      return recoveredValue !== null && (field.type === 'int64' || field.type === 'uint64')
        ? BigInt(recoveredValue)
        : recoveredValue;
    }
    return recoverTypeMismatch(
      field,
      path,
      conversionOptions,
      conversionLogger,
      `JSONLoader: incompatible Arrow field at ${path}, expected ${formatPrimitiveExpectation(field.type)}`
    );
  }

  switch (field.type.type) {
    case 'timestamp':
      // Timestamps with a timezone accept the same Date values as `timestamp-*` fields.
      return value instanceof Date
        ? value
        : recoverTypeMismatch(
            field,
            path,
            conversionOptions,
            conversionLogger,
            `JSONLoader: incompatible Arrow field at ${path}, expected Date`
          );

    case 'list':
      const listFieldType = field.type as Extract<Field['type'], {type: 'list'}>;
      if (!Array.isArray(value)) {
        return recoverTypeMismatch(
          field,
          path,
          conversionOptions,
          conversionLogger,
          `JSONLoader: incompatible Arrow field at ${path}, expected list`
        );
      }

      return value.map((itemValue, itemIndex) =>
        normalizeValueForArrow(
          listFieldType.children[0],
          itemValue,
          `${path}[${itemIndex}]`,
          true,
          conversionOptions,
          conversionLogger,
          normalizationOptions
        )
      );

    case 'struct':
      const structFieldType = field.type as Extract<Field['type'], {type: 'struct'}>;
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return recoverTypeMismatch(
          field,
          path,
          conversionOptions,
          conversionLogger,
          `JSONLoader: incompatible Arrow field at ${path}, expected struct`
        );
      }

      const structFieldNames = new Set(structFieldType.children.map(childField => childField.name));
      for (const key of Object.keys(value as {[key: string]: unknown})) {
        if (!structFieldNames.has(key)) {
          handleExtraField(
            `${path}.${key}`,
            conversionOptions,
            conversionLogger,
            `JSONLoader: incompatible Arrow schema, unexpected field ${path}.${key}`
          );
        }
      }

      const normalizedStruct: {[key: string]: unknown} = {};
      for (const childField of structFieldType.children) {
        const childRow = value as {[key: string]: unknown};
        normalizedStruct[childField.name] = normalizeValueForArrow(
          childField,
          childRow[childField.name],
          `${path}.${childField.name}`,
          Object.prototype.hasOwnProperty.call(childRow, childField.name),
          conversionOptions,
          conversionLogger,
          normalizationOptions
        );
      }
      return normalizedStruct;

    default:
      throw new Error(`JSONLoader: unsupported Arrow composite field ${path}`);
  }
}

function recoverMissingField(
  field: Field,
  path: string,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger,
  normalizationOptions: {allowMissingNullableFields: boolean}
): null {
  if (
    (normalizationOptions.allowMissingNullableFields ||
      conversionOptions.onMissingField === 'null') &&
    field.nullable
  ) {
    if (!normalizationOptions.allowMissingNullableFields) {
      conversionLogger.warn(
        'missing-field',
        path,
        `JSONLoader: missing Arrow field ${path}; writing null`
      );
    }
    return null;
  }

  throw new Error(`JSONLoader: incompatible Arrow schema, missing field ${path}`);
}

function recoverTypeMismatch(
  field: Field,
  path: string,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger,
  errorMessage: string
): null {
  if (conversionOptions.onTypeMismatch === 'null' && field.nullable) {
    conversionLogger.warn(
      'type-mismatch',
      path,
      `JSONLoader: incompatible Arrow field at ${path}; writing null`
    );
    return null;
  }

  throw new Error(errorMessage);
}

function recoverIntegerConversion(
  field: Field,
  value: number,
  path: string,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger
): number | null {
  switch (conversionOptions.integerConversion) {
    case 'clamp-and-round':
      return clampAndRoundIntegerValue(value, field.type as string);

    case 'warn':
      conversionLogger.warn(
        'integer-conversion',
        path,
        `JSONLoader: integer Arrow field at ${path} received ${value}; clamping and rounding`
      );
      return clampAndRoundIntegerValue(value, field.type as string);

    case 'null':
      if (field.nullable) {
        conversionLogger.warn(
          'integer-conversion',
          path,
          `JSONLoader: integer Arrow field at ${path} received ${value}; writing null`
        );
        return null;
      }
      break;

    case 'error':
      break;

    default:
  }

  throw new Error(
    `JSONLoader: incompatible Arrow field at ${path}, expected ${formatPrimitiveExpectation(field.type as string)}`
  );
}

function handleExtraField(
  path: string,
  conversionOptions: NormalizedArrowConversionOptions,
  conversionLogger: ConversionLogger,
  errorMessage: string
): void {
  if (conversionOptions.onExtraField === 'drop') {
    conversionLogger.warn(
      'extra-field',
      path,
      `JSONLoader: extra Arrow field ${path}; dropping value`
    );
    return;
  }

  throw new Error(errorMessage);
}

/** Returns whether a JSON value can be added to one primitive Arrow field type. */
function isPrimitiveValueCompatible(value: unknown, type: string): boolean {
  switch (type) {
    case 'null':
      return value === null;

    case 'bool':
      return typeof value === 'boolean';

    case 'int':
    case 'int8':
    case 'int16':
    case 'int32':
    case 'int64':
    case 'uint8':
    case 'uint16':
    case 'uint32':
    case 'uint64':
      return (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        Number.isFinite(value) &&
        isIntegerValueInRange(value, type)
      );

    case 'float':
    case 'float16':
    case 'float32':
    case 'float64':
      return typeof value === 'number';

    case 'utf8':
    case 'utf8-view':
      return typeof value === 'string';

    case 'date-millisecond':
    case 'date-day':
    case 'time-second':
    case 'time-millisecond':
    case 'time-microsecond':
    case 'time-nanosecond':
    case 'timestamp-second':
    case 'timestamp-millisecond':
    case 'timestamp-microsecond':
    case 'timestamp-nanosecond':
      return value instanceof Date;

    case 'binary':
    case 'binary-view':
      return value instanceof ArrayBuffer || ArrayBuffer.isView(value);
  }

  throw new Error(`JSONLoader: unsupported Arrow primitive field type ${type}`);
}

function isIntegerFieldType(type: string): boolean {
  switch (type) {
    case 'int':
    case 'int8':
    case 'int16':
    case 'int32':
    case 'int64':
    case 'uint8':
    case 'uint16':
    case 'uint32':
    case 'uint64':
      return true;
    default:
      return false;
  }
}

function isIntegerValueInRange(value: number, type: string): boolean {
  const range = getIntegerTypeRange(type);
  return value >= range.minimum && value <= range.maximum;
}

function clampAndRoundIntegerValue(value: number, type: string): number {
  const range = getIntegerTypeRange(type);
  const roundedValue = Math.round(value);

  if (Number.isNaN(roundedValue)) {
    return range.minimum;
  }

  return Math.min(range.maximum, Math.max(range.minimum, roundedValue));
}

function getIntegerTypeRange(type: string): {minimum: number; maximum: number} {
  switch (type) {
    case 'int8':
      return {minimum: -128, maximum: 127};
    case 'int16':
      return {minimum: -32768, maximum: 32767};
    case 'int32':
      return {minimum: -2147483648, maximum: 2147483647};
    case 'uint8':
      return {minimum: 0, maximum: 255};
    case 'uint16':
      return {minimum: 0, maximum: 65535};
    case 'uint32':
      return {minimum: 0, maximum: 4294967295};
    case 'uint64':
      return {minimum: 0, maximum: Number.MAX_SAFE_INTEGER};
    case 'int':
    case 'int64':
      return {minimum: Number.MIN_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER};
    default:
      throw new Error(`JSONLoader: unsupported Arrow integer field type ${type}`);
  }
}

function formatPrimitiveExpectation(type: string): string {
  switch (type) {
    case 'bool':
      return 'boolean';
    case 'utf8':
    case 'utf8-view':
      return 'string';
    case 'date-day':
    case 'date-millisecond':
    case 'time-second':
    case 'time-millisecond':
    case 'time-microsecond':
    case 'time-nanosecond':
    case 'timestamp-second':
    case 'timestamp-millisecond':
    case 'timestamp-microsecond':
    case 'timestamp-nanosecond':
      return 'Date';
    case 'binary':
    case 'binary-view':
      return 'binary';
    case 'null':
      return 'null';
    case 'int':
    case 'int8':
    case 'int16':
    case 'int32':
    case 'int64':
    case 'uint8':
    case 'uint16':
    case 'uint32':
    case 'uint64':
      return 'integer';
    default:
      return 'number';
  }
}

function formatFieldType(field: Field): string {
  return typeof field.type === 'string' ? formatPrimitiveExpectation(field.type) : field.type.type;
}

/** Clones one inferred field so merge steps do not mutate shared state. */
function cloneField(field: ArrowLikeField): ArrowLikeField {
  return {
    name: field.name,
    type: cloneDataType(field.type),
    nullable: field.nullable
  };
}

/** Clones one inferred Arrow-like data type. */
function cloneDataType(type: ArrowLikeDataType): ArrowLikeDataType {
  if (typeof type === 'string') {
    return type;
  }

  switch (type.type) {
    case 'list':
      return {
        type: 'list',
        children: [cloneField(type.children[0])]
      };

    case 'struct':
      return {
        type: 'struct',
        children: type.children.map(child => cloneField(child))
      };

    default:
      throw new Error('JSONLoader: unsupported Arrow-like type');
  }
}

/** Formats an inferred Arrow-like type for error messages. */
function formatDataType(type: ArrowLikeDataType): string {
  return typeof type === 'string' ? type : type.type;
}

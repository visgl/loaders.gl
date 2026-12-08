// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {mergeArrowSchemas, updateArrowTableSchema} from '@loaders.gl/core/schema-utils';
import * as arrow from 'apache-arrow';
import type {AvroSchema} from './parse-avro';

/** Builds Arrow vectors with schema-defined binary types instead of inferring byte indices. */
export function createAvroTable(
  rows: Record<string, unknown>[],
  schema: AvroSchema,
  longType: 'number' | 'bigint' = 'number'
): arrow.Table {
  const namedTypes = new Map<string, AvroSchema>();
  registerTypes(schema, namedTypes);
  const type = createArrowType(schema, rows, namedTypes, new Set(), longType);
  if (!arrow.DataType.isStruct(type)) throw new Error('Avro root schema must be a record');
  // Arrow's timestamp builders take epoch milliseconds, so build exact Int64 storage instead.
  const storageType = createStorageType(type);
  const vector = arrow.vectorFromArray(
    rows.map(row => normalizeArrowValue(row, storageType)),
    storageType
  );
  return new arrow.Table(
    vector.data.map(
      data => new arrow.RecordBatch(new arrow.Schema(type.children), viewArrowData(data, type))
    )
  );
}

/** Combines Arrow batches without spreading an unbounded number of function arguments. */
export function concatenateAvroTables(tables: arrow.Table[]): arrow.Table {
  let schema: arrow.Schema | undefined;
  const batches: arrow.RecordBatch[] = [];
  for (const table of tables) {
    schema = mergeArrowSchemas(schema, table.schema);
    batches.push(...updateArrowTableSchema(table, table.schema).batches);
  }
  return schema ? new arrow.Table(schema, batches) : new arrow.Table([]);
}

/** Registers definitions used by named record, enum, and fixed references. */
function registerTypes(schema: AvroSchema, namedTypes: Map<string, AvroSchema>): void {
  if (typeof schema === 'string') return;
  if (Array.isArray(schema)) {
    for (const branch of schema) registerTypes(branch, namedTypes);
    return;
  }
  if (schema.name) namedTypes.set(schema.name, schema);
  if (typeof schema.type !== 'string') registerTypes(schema.type, namedTypes);
  for (const field of schema.fields || []) registerTypes(field.type, namedTypes);
  if (schema.items) registerTypes(schema.items, namedTypes);
  if (schema.values) registerTypes(schema.values, namedTypes);
}

/** Recognizes null branches in both primitive-name and schema-object form. */
function isNullSchema(schema: AvroSchema): boolean {
  if (typeof schema === 'string') return schema === 'null';
  return !Array.isArray(schema) && isNullSchema(schema.type);
}

/** Maps Avro schemas recursively while retaining existing numeric and logical representations. */
function createArrowType(
  schema: AvroSchema,
  values: unknown[],
  namedTypes: Map<string, AvroSchema>,
  ancestors: Set<AvroSchema>,
  longType: 'number' | 'bigint'
): arrow.DataType {
  if (Array.isArray(schema)) {
    const branches = schema.filter(branch => !isNullSchema(branch));
    if (branches.length === 1)
      return createArrowType(branches[0], values, namedTypes, ancestors, longType);
    return arrow.vectorFromArray(values).type;
  }
  if (typeof schema === 'string') {
    const named = namedTypes.get(schema);
    if (named) return createArrowType(named, values, namedTypes, ancestors, longType);
    switch (schema) {
      case 'bytes':
        return new arrow.Binary();
      case 'string':
        return new arrow.Utf8();
      case 'boolean':
        return new arrow.Bool();
      case 'null':
        return new arrow.Null();
      case 'int':
      case 'float':
      case 'double':
        return new arrow.Float64();
      case 'long':
        return longType === 'bigint' ? new arrow.Int64() : new arrow.Float64();
      default:
        return arrow.vectorFromArray(values).type;
    }
  }
  // Match decoded logical values without making their types depend on a batch's first row.
  switch (schema.logicalType) {
    case 'decimal':
      return new arrow.Float64();
    case 'big-decimal':
      return new arrow.Struct([
        new arrow.Field('value', new arrow.Float64(), true),
        new arrow.Field('scale', new arrow.Float64(), true)
      ]);
    case 'duration':
      return new arrow.Struct([
        new arrow.Field('months', new arrow.Float64(), true),
        new arrow.Field('days', new arrow.Float64(), true),
        new arrow.Field('milliseconds', new arrow.Float64(), true)
      ]);
    case 'date':
    case 'timestamp-millis':
      return new arrow.TimestampMillisecond();
    case 'timestamp-micros':
      return new arrow.TimestampMicrosecond();
  }
  if (ancestors.has(schema)) return arrow.vectorFromArray(values).type;
  const descendants = new Set(ancestors).add(schema);
  if (schema.type === 'record') {
    return new arrow.Struct(
      (schema.fields || []).map(
        field =>
          new arrow.Field(
            field.name,
            createArrowType(
              field.type,
              values.map(value => (value as Record<string, unknown> | null)?.[field.name]),
              namedTypes,
              descendants,
              longType
            ),
            true
          )
      )
    );
  }
  if (schema.type === 'fixed') return new arrow.FixedSizeBinary(schema.size || 0);
  if (schema.type === 'enum') return new arrow.Utf8();
  if (schema.type === 'array') {
    return new arrow.List(
      new arrow.Field(
        'item',
        createArrowType(
          schema.items as AvroSchema,
          values.flatMap(value => (Array.isArray(value) ? value : [])),
          namedTypes,
          descendants,
          longType
        ),
        true
      )
    );
  }
  if (schema.type === 'map') {
    return new arrow.Map_(
      new arrow.Field(
        'entries',
        new arrow.Struct<{key: arrow.Utf8; value: arrow.DataType}>([
          new arrow.Field('key', new arrow.Utf8(), false),
          new arrow.Field(
            'value',
            createArrowType(
              schema.values as AvroSchema,
              values.flatMap(value => (value instanceof Map ? [...value.values()] : [])),
              namedTypes,
              descendants,
              longType
            ),
            true
          )
        ]),
        false
      ),
      false
    );
  }
  return createArrowType(schema.type, values, namedTypes, descendants, longType);
}

/**
 * Replaces microsecond timestamps with Int64, whose builder stores bigint values unchanged.
 * Returns the same type when it contains no microsecond timestamps.
 */
function createStorageType(type: arrow.DataType): arrow.DataType {
  if (arrow.DataType.isTimestamp(type) && type.unit === arrow.TimeUnit.MICROSECOND) {
    return new arrow.Int64();
  }
  const children: arrow.Field[] = type.children || [];
  const storageChildren = children.map(createStorageField);
  if (storageChildren.every((field, index) => field === children[index])) return type;
  if (arrow.DataType.isStruct(type)) return new arrow.Struct(storageChildren);
  if (arrow.DataType.isList(type)) return new arrow.List(storageChildren[0]);
  // Maps are the only other Avro container type built with child fields.
  return new arrow.Map_(storageChildren[0], (type as arrow.Map_).keysSorted);
}

/** Returns the field with its storage type, or the same field when the type is unchanged. */
function createStorageField(field: arrow.Field): arrow.Field {
  const storageType = createStorageType(field.type);
  return storageType === field.type
    ? field
    : new arrow.Field(field.name, storageType, field.nullable, field.metadata);
}

/** Views built storage with the schema's Arrow types, sharing the same buffers. */
function viewArrowData<T extends arrow.DataType>(data: arrow.Data, type: T): arrow.Data<T> {
  if (data.type === type) return data as arrow.Data<T>;
  const children = data.children.map((child, index) =>
    viewArrowData(child, type.children[index].type)
  );
  // Omitted buffers default to the existing ones.
  return data.clone(type, data.offset, data.length, data.nullCount, undefined, children);
}

/** Converts Avro JSON defaults and nested containers to the values expected by Arrow builders. */
function normalizeArrowValue(value: unknown, type: arrow.DataType): unknown {
  if (value === null || value === undefined) return value;
  if (
    (arrow.DataType.isBinary(type) || arrow.DataType.isFixedSizeBinary(type)) &&
    typeof value === 'string'
  ) {
    return Uint8Array.from(value, character => character.charCodeAt(0));
  }
  if (arrow.DataType.isInt(type) && type.bitWidth === 64 && typeof value === 'number') {
    return BigInt(value);
  }
  if (arrow.DataType.isFloat(type) && typeof value === 'bigint') return Number(value);
  if (arrow.DataType.isStruct(type)) {
    return Object.fromEntries(
      type.children.map(field => [
        field.name,
        normalizeArrowValue((value as Record<string, unknown>)[field.name], field.type)
      ])
    );
  }
  if (arrow.DataType.isList(type) && Array.isArray(value)) {
    return value.map(item => normalizeArrowValue(item, type.valueType));
  }
  if (arrow.DataType.isMap(type)) {
    const entries =
      value instanceof Map ? value.entries() : Object.entries(value as Record<string, unknown>);
    return new Map(
      Array.from(entries, ([key, item]) => [key, normalizeArrowValue(item, type.valueType)])
    );
  }
  return value;
}

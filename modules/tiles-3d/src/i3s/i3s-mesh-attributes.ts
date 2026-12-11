// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {convertArrowToSchema} from '@loaders.gl/core/schema-utils';
import type {Field} from '@loaders.gl/core/schema';
import type {RecordBatch} from 'apache-arrow';

/** One feature table with an explicit triangle-to-row association. */
export interface I3SMeshFeatures {
  /** Explicit-schema Arrow batches for a single metadata class, in row order. */
  readonly batches: readonly RecordBatch[];
  /** One zero-based table row per triangle, in the original index/vertex order. */
  readonly triangleFeatureIndices: Uint32Array;
  /** Non-null stable identifier column; geometry uses separate local OIDs. */
  readonly featureIdField: string;
  /** Original legacy batch-table row for each retained feature. */
  readonly sourceBatchRows?: readonly number[];
  /** Original structural-metadata table and row for each retained feature. */
  readonly sourcePropertyTableRows?: {
    /** Index in the source glTF propertyTables array. */
    readonly tableIndex: number;
    /** Original property-table row indices in feature batch order. */
    readonly rows: readonly number[];
  };
  /** Explicit authorization to represent int64/uint64 values as exact decimal strings. */
  readonly integer64Encoding?: 'decimal-string';
  /** Explicit SLPK field names keyed by source Arrow column name. */
  readonly i3sFieldNames?: Readonly<Record<string, string>>;
  /** Explicit replacements for null values in nullable I3S int32 and float64 source columns. */
  readonly i3sNumericNullValues?: Readonly<Record<string, number>>;
}

/** Binary attribute resources and their target schema. */
export interface EncodedI3SMeshAttributes {
  /** Total number of features, including rows with no geometry (rejected by the mesh writer). */
  readonly count: number;
  /** GZIP is applied by the layer writer after these buffers are encoded. */
  readonly buffers: readonly ArrayBuffer[];
  /** Scene-layer fields in the same order as storage descriptors. */
  readonly fields: readonly object[];
  /** Layout of each binary attribute resource. */
  readonly storage: readonly object[];
  /** Fields explicitly mapped from 64-bit integer to decimal text. */
  readonly decimalStringFields: readonly string[];
}

/** Encodes scalar Arrow features with explicit null and 64-bit policies, without coercion. */
export function encodeI3SMeshAttributes(
  features: I3SMeshFeatures | undefined,
  maxResourceBytes: number,
  omitFeatureIdAttribute = false
): EncodedI3SMeshAttributes {
  const batches = features?.batches || [];
  const schema = batches[0]?.schema && convertArrowToSchema(batches[0].schema);
  const count = batches.reduce((total, batch) => total + batch.numRows, 0);
  if (features && (!schema || count === 0 || !schema.fields.length)) {
    throw new Error('I3S features require nonempty explicit-schema Arrow batches');
  }
  if (!Number.isSafeInteger(count) || count > Math.floor((maxResourceBytes - 4) / 4))
    throw new Error('I3S object IDs exceed maxResourceBytes');
  const fields: object[] = [{name: 'OBJECTID', alias: 'OBJECTID', type: 'esriFieldTypeOID'}];
  const storage: object[] = [makeStorage('f_0', 'OBJECTID', 'Oid32')];
  const buffers: ArrayBuffer[] = [
    encodeNumericValues(
      Array.from({length: count}, (_, index) => index),
      'uint32',
      maxResourceBytes
    )
  ];
  const decimalStringFields: string[] = [];
  if (!schema || !features) return {count, fields, storage, buffers, decimalStringFields};
  if (
    !schema.fields.some(field => field.name === features.featureIdField && field.nullable !== true)
  ) {
    throw new Error('I3S features require a declared non-null stable identifier column');
  }
  const identifiers = new Set<string | number | bigint>();
  for (const batch of batches) {
    if (JSON.stringify(convertArrowToSchema(batch.schema)) !== JSON.stringify(schema)) {
      throw new Error('I3S feature batches must share an explicit schema');
    }
    const column = batch.getChild(features.featureIdField);
    if (!column) throw new Error('Missing Arrow feature identifier column');
    for (let index = 0; index < column.length; index++) {
      const identifier = column.get(index);
      if (
        !(
          typeof identifier === 'string' ||
          typeof identifier === 'bigint' ||
          Number.isSafeInteger(identifier)
        ) ||
        identifiers.has(identifier)
      ) {
        throw new Error('I3S stable identifiers must be unique strings or exact integers');
      }
      identifiers.add(identifier);
    }
  }
  /** Tracks case-insensitive output names, including the reserved object ID. */
  const outputNames = new Set(['OBJECTID']);
  for (const [name, replacement] of Object.entries(features.i3sNumericNullValues ?? {})) {
    /** Validate every configured replacement, including columns without nulls in this node. */
    const field = schema.fields.find(column => column.name === name);
    const numericType = field && getI3SNumericType(field.type);
    if (
      field?.nullable !== true ||
      !numericType ||
      typeof replacement !== 'number' ||
      !Number.isFinite(replacement) ||
      (numericType === 'int32' &&
        (!Number.isInteger(replacement) || replacement < -2147483648 || replacement > 2147483647))
    ) {
      throw new Error(
        `Invalid I3S null replacement for "${name}": expected a nullable numeric column and a value in the I3S storage range`
      );
    }
  }
  for (const field of schema.fields) {
    if (omitFeatureIdAttribute && field.name === features.featureIdField) continue;
    /** Explicit rename applies only to the output field and storage descriptor. */
    const outputName = Object.hasOwn(features.i3sFieldNames ?? {}, field.name)
      ? features.i3sFieldNames![field.name]
      : field.name;
    if (typeof outputName !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(outputName)) {
      throw new Error(
        `I3S source field "${field.name}" needs an output name matching [A-Za-z_][A-Za-z0-9_]*`
      );
    }
    if (outputNames.has(outputName.toUpperCase())) {
      throw new Error(
        `I3S output field "${outputName}" for "${field.name}" is reserved or duplicates another field`
      );
    }
    outputNames.add(outputName.toUpperCase());
    /** Apply only explicit replacements, preserving existing non-null values. */
    const replacement = Object.hasOwn(features.i3sNumericNullValues ?? {}, field.name)
      ? features.i3sNumericNullValues![field.name]
      : null;
    const values = batches.flatMap(batch => {
      const column = batch.getChild(field.name);
      if (!column) throw new Error(`Missing Arrow column ${field.name}`);
      return Array.from({length: column.length}, (_, index) => column.get(index) ?? replacement);
    });
    if (field.nullable !== true && values.some(value => value === null))
      throw new Error('I3S non-nullable fields must not contain null values');
    const isInteger64 = field.type === 'int64' || field.type === 'uint64';
    const isString = field.type === 'utf8' || isInteger64;
    const numericType = getI3SNumericType(field.type);
    if (!isString && !numericType)
      throw new Error(
        `Unsupported I3S scalar property type for "${field.name}": ${String(field.type)}`
      );
    if (isInteger64 && features.integer64Encoding !== 'decimal-string') {
      throw new Error('I3S int64/uint64 fields require explicit decimal-string encoding');
    }
    if (isInteger64 && values.some(value => value !== null && typeof value !== 'bigint'))
      throw new Error('I3S 64-bit attributes require exact bigint values');
    const buffer = numericType
      ? encodeNumericValues(values, numericType, maxResourceBytes)
      : encodeStringValues(
          values.map(value => (isInteger64 && value !== null ? String(value) : value)),
          maxResourceBytes
        );
    const valueType = isString ? 'String' : numericType === 'int32' ? 'Int32' : 'Float64';
    if (isInteger64) decimalStringFields.push(field.name);
    fields.push({
      name: outputName,
      alias: field.name,
      type: isString
        ? 'esriFieldTypeString'
        : numericType === 'int32'
          ? 'esriFieldTypeInteger'
          : 'esriFieldTypeDouble'
    });
    storage.push(makeStorage(`f_${buffers.length}`, outputName, valueType));
    buffers.push(buffer);
  }
  return {count, fields, storage, buffers, decimalStringFields};
}

/** Selects a lossless I3S numeric storage width for a declared Arrow field. */
function getI3SNumericType(type: Field['type']): 'int32' | 'float64' | undefined {
  switch (type) {
    case 'int8':
    case 'uint8':
    case 'int16':
    case 'uint16':
    case 'int32':
      return 'int32';
    case 'uint32':
    case 'float32':
    case 'float64':
      return 'float64';
    default:
      return undefined;
  }
}

/** Encodes UTF-8 with zero byte counts for null and one terminator byte for an empty string. */
function encodeStringValues(values: readonly unknown[], maxBytes: number): ArrayBuffer {
  const encoder = new TextEncoder();
  let byteLength = 8 + 4 * values.length;
  for (const value of values) {
    if (
      value !== null &&
      (typeof value !== 'string' ||
        value.includes('\0') ||
        /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value))
    ) {
      throw new Error('I3S strings must contain valid Unicode without embedded nulls');
    }
    byteLength += value === null ? 0 : encoder.encode(value as string).byteLength + 1;
  }
  if (byteLength > maxBytes) throw new Error('I3S attribute exceeds maxResourceBytes');
  const bytes = new Uint8Array(byteLength);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, values.length, true);
  view.setUint32(4, byteLength - 8 - 4 * values.length, true);
  let offset = 8 + 4 * values.length;
  for (const [index, value] of values.entries()) {
    const encoded = value === null ? new Uint8Array(0) : encoder.encode(`${value}\0`);
    view.setUint32(8 + 4 * index, encoded.length, true);
    bytes.set(encoded, offset);
    offset += encoded.length;
  }
  return bytes.buffer;
}

/** Encodes supported non-null numeric scalars with the I3S alignment and little-endian layout. */
function encodeNumericValues(
  values: readonly unknown[],
  type: Field['type'],
  maxBytes: number
): ArrayBuffer {
  if (type !== 'int32' && type !== 'uint32' && type !== 'float64') {
    throw new Error(
      'I3S feature properties support utf8, int32, float64, and explicitly mapped int64/uint64'
    );
  }
  const width = type === 'float64' ? 8 : 4;
  const byteLength = width + width * values.length;
  if (byteLength > maxBytes) throw new Error('I3S attribute exceeds maxResourceBytes');
  const output = new ArrayBuffer(byteLength);
  const view = new DataView(output);
  view.setUint32(0, values.length, true);
  for (const [index, value] of values.entries()) {
    if (
      typeof value !== 'number' ||
      !Number.isFinite(value) ||
      (type !== 'float64' &&
        (!Number.isInteger(value) ||
          value < (type === 'int32' ? -2147483648 : 0) ||
          value > (type === 'int32' ? 2147483647 : 4294967295)))
    ) {
      throw new Error('I3S numeric attributes require finite, non-null, in-range values');
    }
    const offset = width + width * index;
    if (type === 'float64') view.setFloat64(offset, value, true);
    else if (type === 'int32') view.setInt32(offset, value, true);
    else view.setUint32(offset, value, true);
  }
  return output;
}

/** Creates the standard scalar/string storage descriptor for an attribute resource. */
function makeStorage(key: string, name: string, valueType: string): object {
  return {
    key,
    name,
    header: [
      {property: 'count', valueType: 'UInt32'},
      ...(valueType === 'String'
        ? [{property: 'attributeValuesByteCount', valueType: 'UInt32'}]
        : [])
    ],
    ordering:
      valueType === 'String' ? ['attributeByteCounts', 'attributeValues'] : ['attributeValues'],
    ...(valueType === 'String'
      ? {attributeByteCounts: {valueType: 'UInt32', valuesPerElement: 1}}
      : {}),
    attributeValues: {
      valueType,
      valuesPerElement: 1,
      ...(valueType === 'String' ? {encoding: 'UTF-8'} : {})
    }
  };
}

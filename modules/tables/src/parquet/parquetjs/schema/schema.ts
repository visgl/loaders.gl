// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
// Copyright (c) 2017 ironSource Ltd.
// Forked from https://github.com/kbajalc/parquets under MIT license

import {PARQUET_CODECS} from '../codecs';
import {isByteStreamSplitType} from '../codecs/byte-stream-split';
import {isDeltaEncodingType} from '../codecs/delta';
import {PARQUET_COMPRESSION_METHODS} from '../compression';
import {
  FieldDefinition,
  ParquetRowGroup,
  ParquetCompression,
  ParquetField,
  ParquetRow,
  RepetitionType,
  SchemaDefinition
} from './declare';
import type {ArrayType} from '@loaders.gl/core/schema';
import {materializeColumns, materializeRows, shredBuffer, shredRecord} from './shred';
import type {ParquetMaterializeOptions} from './shred';
import {PARQUET_LOGICAL_TYPES} from './types';

/**
 * A parquet file schema
 */
export class ParquetSchema {
  public schema: Record<string, FieldDefinition>;
  public fields: Record<string, ParquetField>;
  public fieldList: ParquetField[];

  /**
   * Create a new schema from a JSON schema definition
   */
  constructor(schema: SchemaDefinition) {
    this.schema = schema;
    this.fields = buildFields(schema, 0, 0, []);
    this.fieldList = listFields(this.fields);
  }

  /**
   * Retrieve a field definition
   */
  findField(path: string | string[]): ParquetField {
    if (typeof path === 'string') {
      // Flat schemas dominate analytical Parquet. Avoid split/array allocation for every Arrow
      // field lookup while retaining the existing traversal for genuinely nested paths.
      if (!path.includes(',')) {
        return this.fields[path];
      }
      // tslint:disable-next-line:no-parameter-reassignment
      path = path.split(',');
    } else {
      // Column metadata already stores paths as arrays; the one-segment case needs no defensive
      // clone or shift and is exercised once per selected flat column.
      if (path.length === 1) {
        return this.fields[path[0]];
      }
      // tslint:disable-next-line:no-parameter-reassignment
      path = path.slice(0); // clone array
    }

    let n = this.fields;
    for (; path.length > 1; path.shift()) {
      n = n[path[0]].fields as Record<string, ParquetField>;
    }

    return n[path[0]];
  }

  /**
   * Retrieve a field definition and all the field's ancestors
   */
  findFieldBranch(path: string | string[]): ParquetField[] {
    if (typeof path === 'string') {
      // tslint:disable-next-line:no-parameter-reassignment
      path = path.split(',');
    }
    const branch: ParquetField[] = [];
    let n = this.fields;
    for (; path.length > 0; path.shift()) {
      branch.push(n[path[0]]);
      if (path.length > 1) {
        n = n[path[0]].fields as Record<string, ParquetField>;
      }
    }
    return branch;
  }

  shredRecord(row: ParquetRow, rowGroup: ParquetRowGroup): void {
    shredRecord(this, row, rowGroup);
  }

  materializeRows(rowGroup: ParquetRowGroup, options?: ParquetMaterializeOptions): ParquetRow[] {
    return materializeRows(this, rowGroup, options);
  }

  /** Materializes one decoded row group as top-level column arrays. */
  materializeColumns(
    rowGroup: ParquetRowGroup,
    options?: ParquetMaterializeOptions
  ): Record<string, ArrayType> {
    return materializeColumns(this, rowGroup, options);
  }

  compress(type: ParquetCompression): this {
    setCompress(this.schema, type);
    setCompress(this.fields, type);
    return this;
  }

  rowGroup(): ParquetRowGroup {
    return shredBuffer(this);
  }
}

function setCompress(schema: any, type: ParquetCompression) {
  for (const name in schema) {
    const node = schema[name];
    if (node.fields) {
      setCompress(node.fields, type);
    } else {
      node.compression = type;
    }
  }
}

// eslint-disable-next-line max-statements, complexity
function buildFields(
  schema: SchemaDefinition,
  rLevelParentMax: number,
  dLevelParentMax: number,
  path: string[]
): Record<string, ParquetField> {
  const fieldList: Record<string, ParquetField> = {};

  for (const name in schema) {
    const opts = schema[name];

    /* field repetition type */
    const required = !opts.optional;
    const repeated = Boolean(opts.repeated);
    let rLevelMax = rLevelParentMax;
    let dLevelMax = dLevelParentMax;

    let repetitionType: RepetitionType = 'REQUIRED';
    if (!required) {
      repetitionType = 'OPTIONAL';
      dLevelMax++;
    }
    if (repeated) {
      repetitionType = 'REPEATED';
      rLevelMax++;
      if (required) dLevelMax++;
    }

    /* nested field */
    if (opts.fields) {
      const cpath = path.concat([name]);
      fieldList[name] = {
        name,
        path: cpath,
        key: cpath.join(),
        logicalType: opts.logicalType,
        fieldId: opts.fieldId,
        repetitionType,
        rLevelMax,
        dLevelMax,
        isNested: true,
        fieldCount: Object.keys(opts.fields).length,
        fields: buildFields(opts.fields, rLevelMax, dLevelMax, cpath)
      };
      continue; // eslint-disable-line no-continue
    }

    const typeDef: any = PARQUET_LOGICAL_TYPES[opts.type!];
    if (!typeDef) {
      throw new Error(`invalid parquet type: ${opts.type}`);
    }

    opts.encoding = opts.encoding || 'PLAIN';
    if (!(opts.encoding in PARQUET_CODECS)) {
      throw new Error(`unsupported parquet encoding: ${opts.encoding}`);
    }
    const primitiveType = opts.physicalType || typeDef.primitiveType;
    if (opts.encoding === 'BYTE_STREAM_SPLIT' && !isByteStreamSplitType(primitiveType)) {
      throw new Error(`BYTE_STREAM_SPLIT does not support ${primitiveType}`);
    }
    if (opts.encoding.startsWith('DELTA_') && !isDeltaEncodingType(opts.encoding, primitiveType)) {
      throw new Error(`${opts.encoding} does not support ${primitiveType}`);
    }

    opts.compression = opts.compression || 'UNCOMPRESSED';
    if (!(opts.compression in PARQUET_COMPRESSION_METHODS)) {
      throw new Error(`unsupported compression method: ${opts.compression}`);
    }

    /* add to schema */
    const cpath = path.concat([name]);
    fieldList[name] = {
      name,
      primitiveType,
      originalType: typeDef.originalType,
      logicalType: opts.logicalType,
      fieldId: opts.fieldId,
      path: cpath,
      key: cpath.join(),
      repetitionType,
      encoding: opts.encoding,
      compression: opts.compression,
      typeLength: opts.typeLength || typeDef.typeLength,
      presision: opts.precision ?? opts.presision,
      precision: opts.precision ?? opts.presision,
      scale: opts.scale,
      rLevelMax,
      dLevelMax
    };
  }
  return fieldList;
}

function listFields(fields: Record<string, ParquetField>): ParquetField[] {
  let list: ParquetField[] = [];
  for (const k in fields) {
    list.push(fields[k]);
    if (fields[k].isNested) {
      list = list.concat(listFields(fields[k].fields!));
    }
  }
  return list;
}

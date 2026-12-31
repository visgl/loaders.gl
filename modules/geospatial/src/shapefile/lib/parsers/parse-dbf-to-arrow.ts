// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table, RecordBatch} from 'apache-arrow';
import type {Schema, Field} from '@loaders.gl/core/schema';
import {toArrayBufferIterator} from '@loaders.gl/core/loader-utils';
import {ArrowTableBuilder} from '@loaders.gl/core/schema-utils';
import {BinaryChunkReader} from '../streaming/binary-chunk-reader';
import {DBFLoaderOptions, DBFHeader, DBFField} from './types';

export type DBFResult = {
  tableBuilder?: ArrowTableBuilder;
  error?: string;
  dbfHeader?: DBFHeader;
  dbfFields?: DBFField[];
  progress?: {
    bytesUsed: number;
    rowsTotal: number;
    rows: number;
  };
};

const LITTLE_ENDIAN = true;
const DBF_HEADER_SIZE = 32;

enum STATE {
  START = 0, // Expecting header
  FIELD_DESCRIPTORS = 1,
  FIELD_PROPERTIES = 2,
  END = 3,
  ERROR = 4
}

class DBFParser {
  binaryReader = new BinaryChunkReader();
  textDecoder: TextDecoder;
  options: DBFLoaderOptions;
  state = STATE.START;
  result: DBFResult = {};

  constructor(options: DBFLoaderOptions) {
    const {encoding = 'latin1'} = options.dbf || {};
    this.options = options;
    this.textDecoder = new TextDecoder(encoding);
  }

  /**
   * @param arrayBuffer
   */
  write(arrayBuffer: ArrayBuffer): void {
    this.binaryReader.write(arrayBuffer);
    this.state = parseState(
      this.state,
      this.result,
      this.binaryReader,
      this.textDecoder,
      this.options
    );
    // this.result.progress.bytesUsed = this.binaryReader.bytesUsed();

    // important events:
    // - schema available
    // - first rows available
    // - all rows available
  }

  end(): void {
    this.binaryReader.end();
    this.state = parseState(
      this.state,
      this.result,
      this.binaryReader,
      this.textDecoder,
      this.options
    );
    // this.result.progress.bytesUsed = this.binaryReader.bytesUsed();
    if (this.state !== STATE.END) {
      this.state = STATE.ERROR;
      this.result.error = 'DBF incomplete file';
    }
  }
}

/**
 * @param arrayBuffer
 * @param options
 * @returns DBFTable or rows
 */
export function parseDBF(arrayBuffer: ArrayBuffer, options: DBFLoaderOptions = {}): Table {
  const dbfParser = new DBFParser({
    ...options,
    dbf: {
      ...options.dbf,
      batchSize: undefined
    }
  });
  dbfParser.write(arrayBuffer);
  dbfParser.end();

  const tableBuilder = dbfParser.result.tableBuilder!;
  const arrowTable = tableBuilder.finishTable();
  return arrowTable;
}

/**
 * @param asyncIterator
 * @param options
 */
export function parseDBFInBatches(
  iterator:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  options?: DBFLoaderOptions
): AsyncIterable<RecordBatch> {
  return parseDBFArrowBatches(iterator, options) as AsyncIterable<RecordBatch>;
}

/** Streams the DBF header and Arrow batches for caller-side legacy row conversion. */
export async function* parseDBFArrowBatches(
  asyncIterator:
    | AsyncIterable<ArrayBufferLike | ArrayBufferView>
    | Iterable<ArrayBufferLike | ArrayBufferView>,
  options: DBFLoaderOptions = {},
  includeHeader = false
): AsyncIterable<RecordBatch | DBFHeader> {
  const batchSize = options.dbf?.batchSize || Number.POSITIVE_INFINITY;

  const parser = new DBFParser(options);
  let headerReturned = false;
  for await (const arrayBuffer of toArrayBufferIterator(asyncIterator)) {
    parser.write(arrayBuffer);
    if (!headerReturned && parser.result.dbfHeader && parser.result.tableBuilder) {
      headerReturned = true;
      if (includeHeader) yield parser.result.dbfHeader;
      const tableBuilder = parser.result.tableBuilder!;
      if (tableBuilder.length === 0) {
        const tableBatch = tableBuilder.firstBatch();
        if (tableBatch) {
          yield tableBatch;
        }
      }
    }
    const tableBuilder = parser.result.tableBuilder;
    if (!tableBuilder) continue;
    while (
      batchSize === Number.POSITIVE_INFINITY
        ? tableBuilder.length > 0
        : tableBuilder.length >= batchSize
    ) {
      const tableBatch = tableBuilder.flushBatch();
      if (tableBatch) {
        yield tableBatch;
      }
      parser.state = parseState(
        parser.state,
        parser.result,
        parser.binaryReader,
        parser.textDecoder,
        parser.options
      );
    }
  }
  parser.binaryReader.end();
  parser.state = parseState(parser.state, parser.result, parser.binaryReader, parser.textDecoder, {
    ...parser.options,
    dbf: {
      ...parser.options.dbf,
      batchSize: undefined
    }
  });
  const tableBuilder = parser.result.tableBuilder!;
  const tableBatch = tableBuilder.finishBatch();
  if (tableBatch) {
    yield tableBatch;
  }
}

/**
 * https://www.dbase.com/Knowledgebase/INT/db7_file_fmt.htm
 * @param state
 * @param result
 * @param binaryReader
 * @param textDecoder
 * @returns
 */
/* eslint-disable complexity, max-depth */
function parseState(
  state: STATE,
  result: DBFResult,
  binaryReader: BinaryChunkReader,
  textDecoder: TextDecoder,
  options: DBFLoaderOptions
): STATE {
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      switch (state) {
        case STATE.ERROR:
        case STATE.END:
          return state;

        case STATE.START:
          // Parse initial file header
          // DBF Header
          const dataView = binaryReader.getDataView(DBF_HEADER_SIZE);
          if (!dataView) {
            return state;
          }
          result.dbfHeader = parseDBFHeader(dataView);
          result.progress = {
            bytesUsed: 0,
            rowsTotal: result.dbfHeader.nRecords,
            rows: 0
          };
          state = STATE.FIELD_DESCRIPTORS;
          break;

        case STATE.FIELD_DESCRIPTORS:
          // Parse DBF field descriptors (schema)
          const fieldDescriptorView = binaryReader.getDataView(
            // @ts-ignore
            result.dbfHeader.headerLength - DBF_HEADER_SIZE
          );
          if (!fieldDescriptorView) {
            return state;
          }

          result.dbfFields = parseFieldDescriptors(fieldDescriptorView, textDecoder);
          const schema = {
            fields: result.dbfFields.map(dbfField => makeField(dbfField)),
            metadata: {}
          } as const satisfies Schema;
          result.tableBuilder = new ArrowTableBuilder(schema);

          state = STATE.FIELD_PROPERTIES;

          // TODO(kyle) Not exactly sure why start offset needs to be headerLength + 1?
          // parsedbf uses ((fields.length + 1) << 5) + 2;
          binaryReader.skip(1);
          break;

        case STATE.FIELD_PROPERTIES:
          const {recordLength = 0, nRecords = 0} = result?.dbfHeader || {};
          while ((result.progress?.rows || 0) < nRecords) {
            const batchSize = options.dbf?.batchSize || Number.POSITIVE_INFINITY;
            if ((result.tableBuilder?.length || 0) >= batchSize) {
              return state;
            }

            const recordView = binaryReader.getDataView(recordLength - 1);
            if (!recordView) {
              return state;
            }
            // Note: Avoid actually reading the last byte, which may not be present
            binaryReader.skip(1);

            // @ts-ignore
            const row = parseRow(recordView, result.dbfFields, textDecoder);
            result.tableBuilder!.addObjectRow(row);
            result.progress!.rows++;
          }
          state = STATE.END;
          break;

        default:
          state = STATE.ERROR;
          result.error = `illegal parser state ${state}`;
          return state;
      }
    } catch (error) {
      state = STATE.ERROR;
      result.error = `DBF parsing failed: ${(error as Error).message}`;
      return state;
    }
  }
}

/**
 * @param headerView
 */
function parseDBFHeader(headerView: DataView): DBFHeader {
  return {
    // Last updated date
    year: headerView.getUint8(1) + 1900,
    month: headerView.getUint8(2),
    day: headerView.getUint8(3),
    // Number of records in data file
    nRecords: headerView.getUint32(4, LITTLE_ENDIAN),
    // Length of header in bytes
    headerLength: headerView.getUint16(8, LITTLE_ENDIAN),
    // Length of each record
    recordLength: headerView.getUint16(10, LITTLE_ENDIAN),
    // Not sure if this is usually set
    languageDriver: headerView.getUint8(29)
  };
}

/**
 * @param view
 */
function parseFieldDescriptors(view: DataView, textDecoder: TextDecoder): DBFField[] {
  // NOTE: this might overestimate the number of fields if the "Database
  // Container" container exists and is included in the headerLength
  const nFields = (view.byteLength - 1) / 32;
  const fields: DBFField[] = [];
  let offset = 0;
  for (let i = 0; i < nFields; i++) {
    const name = textDecoder
      .decode(new Uint8Array(view.buffer, view.byteOffset + offset, 11))
      // eslint-disable-next-line no-control-regex
      .replace(/\u0000/g, '');

    fields.push({
      name,
      dataType: String.fromCharCode(view.getUint8(offset + 11)),
      fieldLength: view.getUint8(offset + 16),
      decimal: view.getUint8(offset + 17)
    });
    offset += 32;
  }
  return fields;
}

/**
 *
 * @param view
 * @param fields
 * @param textDecoder
 * @returns
 */
function parseRow(
  view: DataView,
  fields: DBFField[],
  textDecoder: TextDecoder
): {[key: string]: any} {
  const out: {[key: string]: string | number | boolean | null} = {};
  let offset = 0;
  for (const field of fields) {
    const text = textDecoder.decode(
      new Uint8Array(view.buffer, view.byteOffset + offset, field.fieldLength)
    );
    out[field.name] = parseField(text, field.dataType);
    offset += field.fieldLength;
  }

  return out;
}

/**
 * Should NaN be coerced to null?
 * @param text
 * @param dataType
 * @returns Field depends on a type of the data
 */
function parseField(text: string, dataType: string): string | number | boolean | null {
  switch (dataType) {
    case 'B':
      return parseNumber(text);
    case 'C':
      return parseCharacter(text);
    case 'F':
      return parseNumber(text);
    case 'N':
      return parseNumber(text);
    case 'O':
      return parseNumber(text);
    case 'D':
      return parseDate(text);
    case 'L':
      return parseBoolean(text);
    default:
      throw new Error('Unsupported data type');
  }
}

/**
 * Parse YYYYMMDD to date in milliseconds
 * @param str YYYYMMDD. Null dates are blank or, in files written by GDAL, filled with zeros
 * @returns new Date as a number | null
 */
function parseDate(str: any): number | null {
  if (Number(str) === 0) {
    return null;
  }
  const date = Date.UTC(str.slice(0, 4), parseInt(str.slice(4, 6), 10) - 1, str.slice(6, 8));
  return Number.isNaN(date) ? null : date;
}

/**
 * Read boolean value
 * any of Y, y, T, t coerce to true
 * any of N, n, F, f coerce to false
 * otherwise null
 * @param value
 * @returns boolean | null
 */
function parseBoolean(value: string): boolean | null {
  return /^[nf]$/i.test(value) ? false : /^[yt]$/i.test(value) ? true : null;
}

/**
 * Return null instead of NaN
 * @param text
 * @returns number | null
 */
function parseNumber(text: string): number | null {
  const number = parseFloat(text);
  return Number.isNaN(number) ? null : number;
}

/**
 *
 * @param text
 * @returns string | null
 */
function parseCharacter(text: string): string | null {
  return text.trim() || null;
}

/**
 * Create a standard Arrow-style `Field` from field descriptor.
 * TODO - use `fieldLength` and `decimal` to generate smaller types?
 * @param param0
 * @returns Field
 */
// eslint-disable
function makeField({name, dataType, fieldLength, decimal}: DBFField): Field {
  switch (dataType) {
    case 'B':
      return {name, type: 'float64', nullable: true, metadata: {}};
    case 'C':
      return {name, type: 'utf8', nullable: true, metadata: {}};
    case 'F':
      return {name, type: 'float64', nullable: true, metadata: {}};
    case 'N':
      return {name, type: 'float64', nullable: true, metadata: {}};
    case 'O':
      return {name, type: 'float64', nullable: true, metadata: {}};
    case 'D':
      return {name, type: 'timestamp-millisecond', nullable: true, metadata: {}};
    case 'L':
      return {name, type: 'bool', nullable: true, metadata: {}};
    default:
      throw new Error('Unsupported data type');
  }
}

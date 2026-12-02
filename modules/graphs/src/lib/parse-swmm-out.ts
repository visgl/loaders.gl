// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  Field,
  FixedSizeList,
  Float32,
  Int32,
  Table,
  TimeUnit,
  Timestamp,
  Utf8,
  makeData,
  makeVector,
  vectorFromArray
} from 'apache-arrow';
import type {Vector} from 'apache-arrow';
import type {SWMMOutputOptions, SWMMOutputTableName, SWMMOutputTables} from '../swmm-types';

/** Number that starts and ends every SWMM binary output file. */
export const SWMM_OUTPUT_MAGIC_NUMBER = 516114522;

/** Byte size of one int32 or float32 record. */
const RECORD_SIZE = 4;

/** Byte size of one float64 date. */
const DATE_SIZE = 8;

/** Number of int32 records in the opening record. */
const OPENING_RECORD_COUNT = 7;

/** Number of int32 records in the closing record. */
const CLOSING_RECORD_COUNT = 6;

/** Byte size of the opening record. */
const OPENING_RECORD_SIZE = OPENING_RECORD_COUNT * RECORD_SIZE;

/** Byte size of the closing record. */
const CLOSING_RECORD_SIZE = CLOSING_RECORD_COUNT * RECORD_SIZE;

/** Seconds in one day. */
const SECONDS_PER_DAY = 86400;

/** Milliseconds in one second. */
const MILLISECONDS_PER_SECOND = 1000;

/** Days from the SWMM date origin (1899-12-30) to the Unix epoch (1970-01-01). */
const SWMM_EPOCH_OFFSET_DAYS = 25569;

/** Flow unit names by the SWMM flow-unit code. */
const FLOW_UNIT_NAMES = ['CFS', 'GPM', 'MGD', 'CMS', 'LPS', 'MLD'] as const;

/** Subcatchment variable names by SWMM result code, before the pollutant variables. */
const SUBCATCHMENT_VARIABLE_NAMES = [
  'rainfall',
  'snowDepth',
  'evaporation',
  'infiltration',
  'runoff',
  'groundwaterFlow',
  'groundwaterElevation',
  'soilMoisture'
];

/** Node variable names by SWMM result code, before the pollutant variables. */
const NODE_VARIABLE_NAMES = ['depth', 'head', 'volume', 'lateralInflow', 'totalInflow', 'flooding'];

/** Link variable names by SWMM result code, before the pollutant variables. */
const LINK_VARIABLE_NAMES = ['flow', 'depth', 'velocity', 'volume', 'capacity'];

/** System variable names by SWMM result code. */
const SYSTEM_VARIABLE_NAMES = [
  'airTemperature',
  'rainfall',
  'snowDepth',
  'infiltration',
  'runoff',
  'dryWeatherInflow',
  'groundwaterInflow',
  'rdiiInflow',
  'directInflow',
  'totalLateralInflow',
  'flooding',
  'outflow',
  'storage',
  'evaporation',
  'potentialEvaporation'
];

/** Prefix of the column names of pollutant variables. */
const POLLUTANT_PREFIX = 'pollutant:';

/** Values of the closing record at the end of the file. */
type ClosingRecord = {
  /** Byte offset of the object ID section. */
  idStart: number;
  /** Byte offset of the input-property section. */
  inputStart: number;
  /** Byte offset of the first reporting period. */
  outputStart: number;
  /** Number of reporting periods in the file. */
  periodCount: number;
  /** SWMM error code of the run; 0 if the run completed. */
  errorCode: number;
};

/** Variables and object ids of one object category. */
type CategoryLayout = {
  /** Object IDs in file order. */
  ids: string[];
  /** Variable names in file order. */
  variableNames: string[];
};

/** A category of objects with one result table. */
type ResultCategory = {
  /** Name of the result table for this category. */
  tableName: SWMMOutputTableName;
  /** Object IDs and variable names of this category. */
  layout: CategoryLayout;
  /** Variables to read; all variables if undefined. */
  selectedNames?: string[];
  /** Category name in the `variables` option and in error messages. */
  optionName?: string;
  /** True to add an `id` column to the table. */
  includeIds: boolean;
};

/** Reads little-endian records from an output file and checks the bounds of each read. */
class SWMMOutputReader {
  /** View of the complete file. */
  readonly view: DataView;
  /** Byte position of the next sequential read. */
  position = 0;

  /** Makes a reader for the given file bytes. */
  constructor(data: ArrayBuffer) {
    this.view = new DataView(data);
  }

  /** Throws a truncation error if `size` bytes at `offset` are not in the file. */
  checkRange(offset: number, size: number): void {
    if (offset < 0 || offset + size > this.view.byteLength) {
      throw new Error(
        `SWMM output file is truncated: needs ${offset + size} bytes, has ${this.view.byteLength}`
      );
    }
  }

  /** Reads an int32 at an absolute byte offset. */
  getInt32At(offset: number): number {
    this.checkRange(offset, RECORD_SIZE);
    return this.view.getInt32(offset, true);
  }

  /** Reads the next int32. */
  readInt32(): number {
    const value = this.getInt32At(this.position);
    this.position += RECORD_SIZE;
    return value;
  }

  /** Reads the next float64. */
  readFloat64(): number {
    this.checkRange(this.position, DATE_SIZE);
    const value = this.view.getFloat64(this.position, true);
    this.position += DATE_SIZE;
    return value;
  }

  /** Reads the next string that starts with an int32 byte length. */
  readString(): string {
    const length = this.readInt32();
    this.checkRange(this.position, length);
    const bytes = new Uint8Array(this.view.buffer, this.view.byteOffset + this.position, length);
    this.position += length;
    return new TextDecoder().decode(bytes);
  }

  /** Moves the sequential read position forward by `count` records. */
  skipRecords(count: number): void {
    this.checkRange(this.position, count * RECORD_SIZE);
    this.position += count * RECORD_SIZE;
  }
}

/**
 * Converts a SWMM date (days since 1899-12-30) to Unix milliseconds.
 * SWMM decodes dates to the nearest whole second, so this function rounds the same way.
 */
function convertSWMMDate(days: number): number {
  const seconds = Math.round((days - SWMM_EPOCH_OFFSET_DAYS) * SECONDS_PER_DAY);
  return seconds * MILLISECONDS_PER_SECOND;
}

/** Reads and checks the closing record at the end of the file. */
function readClosingRecord(reader: SWMMOutputReader): ClosingRecord {
  const byteLength = reader.view.byteLength;
  if (byteLength < OPENING_RECORD_SIZE + CLOSING_RECORD_SIZE) {
    throw new Error(`SWMM output file is truncated: has only ${byteLength} bytes`);
  }
  if (reader.getInt32At(0) !== SWMM_OUTPUT_MAGIC_NUMBER) {
    throw new Error('Not a SWMM output file: bad magic number at the start of the file');
  }
  const closingStart = byteLength - CLOSING_RECORD_SIZE;
  if (reader.getInt32At(closingStart + 5 * RECORD_SIZE) !== SWMM_OUTPUT_MAGIC_NUMBER) {
    throw new Error(
      'SWMM output file is truncated: no closing record with the magic number at the end of the file'
    );
  }
  const closingRecord: ClosingRecord = {
    idStart: reader.getInt32At(closingStart),
    inputStart: reader.getInt32At(closingStart + RECORD_SIZE),
    outputStart: reader.getInt32At(closingStart + 2 * RECORD_SIZE),
    periodCount: reader.getInt32At(closingStart + 3 * RECORD_SIZE),
    errorCode: reader.getInt32At(closingStart + 4 * RECORD_SIZE)
  };
  if (closingRecord.errorCode !== 0) {
    throw new Error(`SWMM run ended with error code ${closingRecord.errorCode}`);
  }
  if (closingRecord.idStart !== OPENING_RECORD_SIZE || closingRecord.periodCount < 0) {
    throw new Error('SWMM output file is corrupt: bad closing record');
  }
  return closingRecord;
}

/** Reads `count` strings that start with an int32 byte length. */
function readStrings(reader: SWMMOutputReader, count: number): string[] {
  const strings: string[] = [];
  for (let index = 0; index < count; index++) {
    strings.push(reader.readString());
  }
  return strings;
}

/** Skips one input-property block: a code count, the codes, then `count` records per object. */
function skipInputProperties(reader: SWMMOutputReader, objectCount: number): void {
  const propertyCount = reader.readInt32();
  reader.skipRecords(propertyCount + objectCount * propertyCount);
}

/** Reads the variable count and codes of one category and returns the variable names. */
function readVariableNames(
  reader: SWMMOutputReader,
  baseNames: string[],
  pollutantIds: string[],
  category: string
): string[] {
  const variableCount = reader.readInt32();
  const names: string[] = [];
  for (let index = 0; index < variableCount; index++) {
    const code = reader.readInt32();
    const pollutantId = pollutantIds[code - baseNames.length];
    const name =
      code < baseNames.length ? baseNames[code] : pollutantId && POLLUTANT_PREFIX + pollutantId;
    if (code < 0 || !name) {
      throw new Error(`SWMM output file is corrupt: unknown ${category} variable code ${code}`);
    }
    names.push(name);
  }
  return names;
}

/** Returns the indices of the selected variables. Throws for unknown names. */
function selectVariableIndices(
  variableNames: string[],
  selectedNames: string[] | undefined,
  optionName: string | undefined
): number[] {
  if (!selectedNames) {
    return variableNames.map((_name, index) => index);
  }
  const unknownNames = selectedNames.filter(name => !variableNames.includes(name));
  if (unknownNames.length > 0) {
    throw new Error(`Unknown SWMM ${optionName} variables: ${unknownNames.join(', ')}`);
  }
  return variableNames
    .map((name, index) => (selectedNames.includes(name) ? index : -1))
    .filter(index => index >= 0);
}

/** Makes a `FixedSizeList<Float32>` vector from values laid out object by object. */
function makeSeriesVector(values: Float32Array, rowCount: number, periodCount: number): Vector {
  const childType = new Float32();
  const type = new FixedSizeList(periodCount, new Field('value', childType, false));
  const child = makeData({type: childType, length: values.length, data: values});
  return makeVector(makeData({type, length: rowCount, nullCount: 0, child}));
}

/** Makes a millisecond UTC timestamp vector. */
function makeTimestampVector(milliseconds: number[]): Vector {
  const type = new Timestamp(TimeUnit.MILLISECOND, 'UTC');
  const data = BigInt64Array.from(milliseconds, value => BigInt(value));
  return makeVector(makeData({type, length: milliseconds.length, data}));
}

/**
 * Parses an EPA SWMM binary output file (`.out`) into Arrow tables.
 * The file layout is the one that SWMM 5 writes, in little-endian byte order.
 */
export function parseSWMMOut(data: ArrayBuffer, options?: SWMMOutputOptions): SWMMOutputTables {
  const reader = new SWMMOutputReader(data);
  const closingRecord = readClosingRecord(reader);

  // Opening record.
  reader.position = RECORD_SIZE;
  const version = reader.readInt32();
  const flowUnitCode = reader.readInt32();
  const subcatchmentCount = reader.readInt32();
  const nodeCount = reader.readInt32();
  const linkCount = reader.readInt32();
  const pollutantCount = reader.readInt32();
  const flowUnits = FLOW_UNIT_NAMES[flowUnitCode];
  if (!flowUnits) {
    throw new Error(`SWMM output file is corrupt: unknown flow unit code ${flowUnitCode}`);
  }
  if (Math.min(subcatchmentCount, nodeCount, linkCount, pollutantCount) < 0) {
    throw new Error('SWMM output file is corrupt: negative object count');
  }

  // Object ids, then pollutant concentration units.
  const subcatchmentIds = readStrings(reader, subcatchmentCount);
  const nodeIds = readStrings(reader, nodeCount);
  const linkIds = readStrings(reader, linkCount);
  const pollutantIds = readStrings(reader, pollutantCount);
  reader.skipRecords(pollutantCount);
  if (reader.position !== closingRecord.inputStart) {
    throw new Error('SWMM output file is corrupt: object ids do not end at the input section');
  }

  // Input properties of subcatchments, nodes and links.
  skipInputProperties(reader, subcatchmentCount);
  skipInputProperties(reader, nodeCount);
  skipInputProperties(reader, linkCount);

  // Reporting variables of each category.
  const subcatchmentLayout: CategoryLayout = {
    ids: subcatchmentIds,
    variableNames: readVariableNames(
      reader,
      SUBCATCHMENT_VARIABLE_NAMES,
      pollutantIds,
      'subcatchment'
    )
  };
  const nodeLayout: CategoryLayout = {
    ids: nodeIds,
    variableNames: readVariableNames(reader, NODE_VARIABLE_NAMES, pollutantIds, 'node')
  };
  const linkLayout: CategoryLayout = {
    ids: linkIds,
    variableNames: readVariableNames(reader, LINK_VARIABLE_NAMES, pollutantIds, 'link')
  };
  const systemLayout: CategoryLayout = {
    ids: ['system'],
    variableNames: readVariableNames(reader, SYSTEM_VARIABLE_NAMES, [], 'system')
  };

  // Start date and report step.
  const startDate = convertSWMMDate(reader.readFloat64());
  const reportStepSeconds = reader.readInt32();
  if (reader.position !== closingRecord.outputStart) {
    throw new Error('SWMM output file is corrupt: header does not end at the results section');
  }

  const categories: ResultCategory[] = [
    {
      tableName: 'subcatchmentResults',
      layout: subcatchmentLayout,
      selectedNames: options?.variables?.subcatchment,
      optionName: 'subcatchment',
      includeIds: true
    },
    {
      tableName: 'nodeResults',
      layout: nodeLayout,
      selectedNames: options?.variables?.node,
      optionName: 'node',
      includeIds: true
    },
    {
      tableName: 'linkResults',
      layout: linkLayout,
      selectedNames: options?.variables?.link,
      optionName: 'link',
      includeIds: true
    },
    {tableName: 'systemResults', layout: systemLayout, includeIds: false}
  ];

  // Size of each period: a date, then the values of all categories in order.
  let periodValueCount = 0;
  const categoryOffsets = categories.map(category => {
    const offset = periodValueCount;
    periodValueCount += category.layout.ids.length * category.layout.variableNames.length;
    return offset;
  });
  const bytesPerPeriod = DATE_SIZE + periodValueCount * RECORD_SIZE;
  const {periodCount, outputStart} = closingRecord;
  const expectedByteLength = outputStart + periodCount * bytesPerPeriod + CLOSING_RECORD_SIZE;
  if (data.byteLength < expectedByteLength) {
    throw new Error(
      `SWMM output file is truncated: needs ${expectedByteLength} bytes, has ${data.byteLength}`
    );
  }
  if (data.byteLength !== expectedByteLength) {
    throw new Error(
      `SWMM output file is corrupt: expected ${expectedByteLength} bytes, has ${data.byteLength}`
    );
  }

  // Period dates.
  const times: number[] = [];
  for (let period = 0; period < periodCount; period++) {
    times.push(
      convertSWMMDate(reader.view.getFloat64(outputStart + period * bytesPerPeriod, true))
    );
  }

  const resultTables = categories.map((category, categoryIndex) => {
    const {ids, variableNames} = category.layout;
    const variableIndices = selectVariableIndices(
      variableNames,
      category.selectedNames,
      category.optionName
    );
    const columns: Record<string, Vector> = {};
    if (category.includeIds) {
      columns.id = vectorFromArray(ids, new Utf8());
    }
    const variableCount = variableNames.length;
    for (const variableIndex of variableIndices) {
      const values = new Float32Array(ids.length * periodCount);
      for (let period = 0; period < periodCount; period++) {
        const valuesStart =
          outputStart +
          period * bytesPerPeriod +
          DATE_SIZE +
          categoryOffsets[categoryIndex] * RECORD_SIZE;
        for (let object = 0; object < ids.length; object++) {
          const offset = valuesStart + (object * variableCount + variableIndex) * RECORD_SIZE;
          values[object * periodCount + period] = reader.view.getFloat32(offset, true);
        }
      }
      columns[variableNames[variableIndex]] = makeSeriesVector(values, ids.length, periodCount);
    }
    return {name: category.tableName, table: new Table(columns)};
  });

  const metadata = new Table({
    version: vectorFromArray([version], new Int32()),
    flowUnits: vectorFromArray([flowUnits], new Utf8()),
    startDate: makeTimestampVector([startDate]),
    reportStepSeconds: vectorFromArray([reportStepSeconds], new Int32()),
    periodCount: vectorFromArray([periodCount], new Int32()),
    errorCode: vectorFromArray([closingRecord.errorCode], new Int32())
  });

  return {
    shape: 'tables',
    tables: [
      {name: 'metadata', table: metadata},
      {name: 'times', table: new Table({time: makeTimestampVector(times)})},
      ...resultTables
    ]
  };
}

export {getSWMMOutputTable} from './swmm-table-utils';

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {DataType, Field, KeyType, Schema, SchemaMetadata} from '@loaders.gl/core/schema';
import * as arrow from 'apache-arrow';

type ArrowDictionaryKeyType =
  | arrow.Int8
  | arrow.Int16
  | arrow.Int32
  | arrow.Uint8
  | arrow.Uint16
  | arrow.Uint32;

/** Controls whether Arrow schema conversion uses variable-width view types. */
export type ArrowViewTypeMode = 'never' | 'prefer' | 'require';

/** Options for converting loaders.gl schemas to Apache Arrow schemas. */
export type ArrowSchemaConversionOptions = {
  /** Selects standard types, supported view types with fallback, or required view types. */
  viewTypes?: ArrowViewTypeMode;
};

/** Runtime support for optional Apache Arrow variable-width view types. */
export type ArrowViewTypeSupport = {
  /** Whether the installed Apache Arrow exports `BinaryView`. */
  binaryView: boolean;
  /** Whether the installed Apache Arrow exports `Utf8View`. */
  utf8View: boolean;
};

type ArrowDataTypeConstructor = new () => arrow.DataType;
type ArrowLargeListConstructor = new (field: arrow.Field) => arrow.DataType;
type OptionalArrowConstructors = {
  BinaryView?: ArrowDataTypeConstructor;
  LargeList?: ArrowLargeListConstructor;
  Utf8View?: ArrowDataTypeConstructor;
};
type OptionalArrowViewGuards = {
  isBinaryView?: (value: unknown) => boolean;
  isUtf8View?: (value: unknown) => boolean;
};

/** Returns the variable-width view types exported by the installed Apache Arrow runtime. */
export function getArrowViewTypeSupport(): ArrowViewTypeSupport {
  return {
    binaryView: typeof getOptionalArrowConstructor('BinaryView') === 'function',
    utf8View: typeof getOptionalArrowConstructor('Utf8View') === 'function'
  };
}

/** Convert Apache Arrow Schema (class instance) to a serialized Schema (plain data) */
export function convertArrowToSchema(arrowSchema: arrow.Schema): Schema {
  return serializeArrowSchema(arrowSchema);
}

/** Convert Apache Arrow Schema (class instance) to a serialized Schema (plain data) */
export function convertSchemaToArrow(
  schema: Schema,
  options?: ArrowSchemaConversionOptions
): arrow.Schema {
  return deserializeArrowSchema(schema, options);
}

/** Convert Apache Arrow Schema (class instance) to a serialized Schema (plain data) */
export function serializeArrowSchema(arrowSchema: arrow.Schema): Schema {
  return {
    fields: arrowSchema.fields.map(arrowField => serializeArrowField(arrowField)),
    metadata: serializeArrowMetadata(arrowSchema.metadata)
  };
}

/** Convert a serialized Schema (plain data) to an Apache Arrow Schema (class instance) */
export function deserializeArrowSchema(
  schema: Schema,
  options?: ArrowSchemaConversionOptions
): arrow.Schema {
  return new arrow.Schema(
    schema.fields.map(field => deserializeArrowField(field, options)),
    deserializeArrowMetadata(schema.metadata)
  );
}

/** Convert Apache Arrow Schema metadata (Map<string, string>) to serialized metadata (Record<string, string> */
export function serializeArrowMetadata(arrowMetadata: Map<string, string>): SchemaMetadata {
  return Object.fromEntries(arrowMetadata);
}

/** Convert serialized metadata (Record<string, string> to Apache Arrow Schema metadata (Map<string, string>) to */
export function deserializeArrowMetadata(metadata?: SchemaMetadata): Map<string, string> {
  return metadata ? new Map(Object.entries(metadata)) : new Map<string, string>();
}

/** Convert Apache Arrow Field (class instance) to serialized Field (plain data) */
export function serializeArrowField(field: arrow.Field): Field {
  return {
    name: field.name,
    type: serializeArrowType(field.type),
    nullable: field.nullable,
    metadata: serializeArrowMetadata(field.metadata)
  };
}

/** Convert a serialized Field (plain data) to an Apache Arrow Field (class instance)*/
export function deserializeArrowField(
  field: Field,
  options?: ArrowSchemaConversionOptions
): arrow.Field {
  return new arrow.Field(
    field.name,
    deserializeArrowType(field.type, options),
    field.nullable,
    deserializeArrowMetadata(field.metadata)
  );
}

/** Converts a serializable loaders.gl data type to hydrated arrow data type */
// eslint-disable-next-line complexity
export function serializeArrowType(arrowType: arrow.DataType): DataType {
  if (isArrowViewType(arrowType, 'BinaryView')) {
    return 'binary-view';
  }
  if (isArrowViewType(arrowType, 'Utf8View')) {
    return 'utf8-view';
  }
  if (isOptionalArrowType(arrowType, 'LargeList')) {
    const largeListType = arrowType as arrow.DataType & {valueField: arrow.Field};
    return {
      type: 'large-list',
      children: [serializeArrowField(largeListType.valueField)]
    };
  }

  if (arrowType instanceof arrow.Timestamp && arrowType.timezone) {
    return {
      type: 'timestamp',
      // Like the timezone-free names below, an unknown unit serializes as seconds.
      unit: TIME_UNIT_NAMES[arrowType.unit] ?? 'second',
      timezone: arrowType.timezone
    };
  }

  switch (arrowType.constructor) {
    case arrow.Null:
      return 'null';
    case arrow.Binary:
      return 'binary';
    case arrow.FixedSizeBinary:
      return {
        type: 'fixed-size-binary',
        byteWidth: (arrowType as arrow.FixedSizeBinary).byteWidth
      };
    case arrow.Bool:
      return 'bool';
    case arrow.Int:
      const intType = arrowType as arrow.Int;
      return `${intType.isSigned ? '' : 'u'}int${intType.bitWidth}`;
    case arrow.Int8:
      return 'int8';
    case arrow.Int16:
      return 'int16';
    case arrow.Int32:
      return 'int32';
    case arrow.Int64:
      return 'int64';
    case arrow.Uint8:
      return 'uint8';
    case arrow.Uint16:
      return 'uint16';
    case arrow.Uint32:
      return 'uint32';
    case arrow.Uint64:
      return 'uint64';
    case arrow.Float:
      const precision = (arrowType as arrow.Float).precision;
      // return `float(precision + 1) * 16`;
      switch (precision) {
        case arrow.Precision.HALF:
          return 'float16';
        case arrow.Precision.SINGLE:
          return 'float32';
        case arrow.Precision.DOUBLE:
          return 'float64';
        default:
          return 'float16';
      }
    case arrow.Float16:
      return 'float16';
    case arrow.Float32:
      return 'float32';
    case arrow.Float64:
      return 'float64';
    case arrow.Utf8:
      return 'utf8';
    case arrow.Decimal:
      const decimal = arrowType as arrow.Decimal;
      return {
        type: 'decimal',
        bitWidth: decimal.bitWidth,
        precision: decimal.precision,
        scale: decimal.scale
      };
    case arrow.Date_:
      const dateUnit = (arrowType as arrow.Date_).unit;
      return dateUnit === arrow.DateUnit.DAY ? 'date-day' : 'date-millisecond';
    case arrow.DateDay:
      return 'date-day';
    case arrow.DateMillisecond:
      return 'date-millisecond';
    case arrow.Time:
      const timeUnit = (arrowType as arrow.Time).unit;
      switch (timeUnit) {
        case arrow.TimeUnit.SECOND:
          return 'time-second';
        case arrow.TimeUnit.MILLISECOND:
          return 'time-millisecond';
        case arrow.TimeUnit.MICROSECOND:
          return 'time-microsecond';
        case arrow.TimeUnit.NANOSECOND:
          return 'time-nanosecond';
        default:
          return 'time-second';
      }
    case arrow.TimeMillisecond:
      return 'time-millisecond';
    case arrow.TimeSecond:
      return 'time-second';
    case arrow.TimeMicrosecond:
      return 'time-microsecond';
    case arrow.TimeNanosecond:
      return 'time-nanosecond';
    case arrow.Timestamp:
      const timeStampUnit = (arrowType as arrow.Timestamp).unit;
      switch (timeStampUnit) {
        case arrow.TimeUnit.SECOND:
          return 'timestamp-second';
        case arrow.TimeUnit.MILLISECOND:
          return 'timestamp-millisecond';
        case arrow.TimeUnit.MICROSECOND:
          return 'timestamp-microsecond';
        case arrow.TimeUnit.NANOSECOND:
          return 'timestamp-nanosecond';
        default:
          return 'timestamp-second';
      }
    case arrow.TimestampSecond:
      return 'timestamp-second';
    case arrow.TimestampMillisecond:
      return 'timestamp-millisecond';
    case arrow.TimestampMicrosecond:
      return 'timestamp-microsecond';
    case arrow.TimestampNanosecond:
      return 'timestamp-nanosecond';
    case arrow.Interval:
      const intervalUnit = (arrowType as arrow.Interval).unit;
      switch (intervalUnit) {
        case arrow.IntervalUnit.DAY_TIME:
          return 'interval-daytime';
        case arrow.IntervalUnit.YEAR_MONTH:
          return 'interval-yearmonth';
        default:
          return 'interval-daytime';
      }
    case arrow.IntervalDayTime:
      return 'interval-daytime';
    case arrow.IntervalYearMonth:
      return 'interval-yearmonth';
    case arrow.Map_:
      const mapType = arrowType as arrow.Map_;
      return {
        type: 'map',
        keysSorted: mapType.keysSorted,
        children: mapType.children.map(arrowField => serializeArrowField(arrowField))
      };
    case arrow.List:
      const listType = arrowType as arrow.List;
      const listField = listType.valueField;
      return {
        type: 'list',
        children: [serializeArrowField(listField)]
      };
    case arrow.FixedSizeList:
      const fixedSizeList = arrowType as arrow.FixedSizeList;
      return {
        type: 'fixed-size-list',
        listSize: fixedSizeList.listSize,
        children: [serializeArrowField(fixedSizeList.children[0])]
      };
    case arrow.Struct:
      const structType = arrowType as arrow.Struct;
      return {
        type: 'struct',
        children: structType.children.map(arrowField => serializeArrowField(arrowField))
      };
    case arrow.SparseUnion:
    case arrow.DenseUnion:
      const unionType = arrowType as arrow.SparseUnion | arrow.DenseUnion;
      return {
        type: unionType instanceof arrow.DenseUnion ? 'dense-union' : 'sparse-union',
        typeIds: unionType.typeIds,
        children: unionType.children.map(arrowField => serializeArrowField(arrowField)),
        typeIdToChildIndex: {...unionType.typeIdToChildIndex}
      };
    case arrow.Dictionary:
      const dictionaryType = arrowType as arrow.Dictionary;
      return {
        type: 'dictionary',
        id: dictionaryType.id,
        indices: serializeArrowDictionaryKeyType(dictionaryType.indices),
        dictionary: serializeArrowType(dictionaryType.dictionary),
        isOrdered: dictionaryType.isOrdered
      };
    default:
      throw new Error(`arrow type not supported: ${arrowType.constructor.name}`);
  }
}

/** Converts a serializable loaders.gl data type to hydrated arrow data type */
// eslint-disable-next-line complexity
export function deserializeArrowType(
  dataType: DataType,
  options?: ArrowSchemaConversionOptions
): arrow.DataType {
  if (typeof dataType === 'object') {
    switch (dataType.type) {
      case 'decimal':
        return new arrow.Decimal(dataType.scale, dataType.precision, dataType.bitWidth);
      case 'timestamp':
        return deserializeArrowTimestampType(dataType.unit, dataType.timezone);
      case 'map': {
        const children = dataType.children.map(arrowField =>
          deserializeArrowField(arrowField, options)
        );
        // Apache Arrow's Map_ constructor takes one entries struct field, not
        // an array of fields (the serialized schema stores that field in the
        // one-element children array).
        return new arrow.Map_(children[0] as any, dataType.keysSorted);
      }
      case 'list': {
        const field = deserializeArrowField(dataType.children[0], options);
        return new arrow.List(field);
      }
      case 'large-list': {
        const field = deserializeArrowField(dataType.children[0], options);
        const LargeList = getOptionalArrowConstructor('LargeList');
        if (!LargeList) {
          throw new Error(
            'LargeList requires an Apache Arrow runtime that exports the LargeList constructor'
          );
        }
        return new LargeList(field);
      }
      case 'fixed-size-list': {
        const child = deserializeArrowField(dataType.children[0], options);
        return new arrow.FixedSizeList(dataType.listSize, child);
      }
      case 'fixed-size-binary':
        return new arrow.FixedSizeBinary(dataType.byteWidth);
      case 'struct': {
        const children = dataType.children.map(arrowField =>
          deserializeArrowField(arrowField, options)
        );
        return new arrow.Struct(children);
      }
      case 'sparse-union':
      case 'dense-union': {
        const children = dataType.children.map(arrowField =>
          deserializeArrowField(arrowField, options)
        );
        return dataType.type === 'dense-union'
          ? new arrow.DenseUnion(dataType.typeIds, children)
          : new arrow.SparseUnion(dataType.typeIds, children);
      }
      case 'dictionary': {
        return new arrow.Dictionary(
          deserializeArrowType(dataType.dictionary, options),
          deserializeArrowDictionaryKeyType(dataType.indices),
          dataType.id,
          dataType.isOrdered
        );
      }
      default:
        throw new Error('array type not supported');
    }
  }

  switch (dataType) {
    case 'null':
      return new arrow.Null();
    case 'binary':
      return makeVariableWidthArrowType('BinaryView', new arrow.Binary(), options);
    case 'binary-view':
      return makeRequiredArrowViewType('BinaryView');
    case 'bool':
      return new arrow.Bool();
    case 'int8':
      return new arrow.Int8();
    case 'int16':
      return new arrow.Int16();
    case 'int32':
      return new arrow.Int32();
    case 'int64':
      return new arrow.Int64();
    case 'uint8':
      return new arrow.Uint8();
    case 'uint16':
      return new arrow.Uint16();
    case 'uint32':
      return new arrow.Uint32();
    case 'uint64':
      return new arrow.Uint64();
    case 'float16':
      return new arrow.Float16();
    case 'float32':
      return new arrow.Float32();
    case 'float64':
      return new arrow.Float64();
    case 'utf8':
      return makeVariableWidthArrowType('Utf8View', new arrow.Utf8(), options);
    case 'utf8-view':
      return makeRequiredArrowViewType('Utf8View');
    case 'date-day':
      return new arrow.DateDay();
    case 'date-millisecond':
      return new arrow.DateMillisecond();
    case 'time-second':
      return new arrow.TimeSecond();
    case 'time-millisecond':
      return new arrow.TimeMillisecond();
    case 'time-microsecond':
      return new arrow.TimeMicrosecond();
    case 'time-nanosecond':
      return new arrow.TimeNanosecond();
    case 'timestamp-second':
      return new arrow.TimestampSecond();
    case 'timestamp-millisecond':
      return new arrow.TimestampMillisecond();
    case 'timestamp-microsecond':
      return new arrow.TimestampMicrosecond();
    case 'timestamp-nanosecond':
      return new arrow.TimestampNanosecond();
    case 'interval-daytime':
      return new arrow.IntervalDayTime();
    case 'interval-yearmonth':
      return new arrow.IntervalYearMonth();
    default:
      throw new Error('array type not supported');
  }
}

/** Serialized unit names indexed by Arrow `TimeUnit`. */
const TIME_UNIT_NAMES = ['second', 'millisecond', 'microsecond', 'nanosecond'] as const;

/** Creates the unit-specific Arrow timestamp type, which `instanceof` checks rely on. */
function deserializeArrowTimestampType(
  unit: (typeof TIME_UNIT_NAMES)[number],
  timezone: string
): arrow.Timestamp {
  switch (unit) {
    case 'second':
      return new arrow.TimestampSecond(timezone);
    case 'millisecond':
      return new arrow.TimestampMillisecond(timezone);
    case 'microsecond':
      return new arrow.TimestampMicrosecond(timezone);
    case 'nanosecond':
      return new arrow.TimestampNanosecond(timezone);
    default:
      throw new Error(`timestamp unit not supported: ${unit}`);
  }
}

function getOptionalArrowConstructor<TypeName extends keyof OptionalArrowConstructors>(
  typeName: TypeName
): OptionalArrowConstructors[TypeName] {
  return (arrow as unknown as OptionalArrowConstructors)[typeName];
}

function isArrowViewType(
  arrowType: arrow.DataType,
  viewTypeName: 'BinaryView' | 'Utf8View'
): boolean {
  const constructor = getOptionalArrowConstructor(viewTypeName);
  if (constructor && arrowType instanceof constructor) {
    return true;
  }

  const guards = arrow.DataType as unknown as OptionalArrowViewGuards;
  const guard = viewTypeName === 'BinaryView' ? guards.isBinaryView : guards.isUtf8View;
  return Boolean(guard?.(arrowType));
}

function isOptionalArrowType(
  arrowType: arrow.DataType,
  typeName: keyof OptionalArrowConstructors
): boolean {
  const constructor = getOptionalArrowConstructor(typeName);
  return Boolean(constructor && arrowType instanceof constructor);
}

function makeVariableWidthArrowType(
  viewTypeName: 'BinaryView' | 'Utf8View',
  fallbackType: arrow.DataType,
  options?: ArrowSchemaConversionOptions
): arrow.DataType {
  const viewTypeMode = options?.viewTypes || 'never';
  if (viewTypeMode === 'never') {
    return fallbackType;
  }

  const constructor = getOptionalArrowConstructor(viewTypeName);
  if (constructor) {
    return new constructor();
  }
  if (viewTypeMode === 'require') {
    throw new Error(
      `${viewTypeName} requires apache-arrow 21.2.0 or later; the installed runtime does not support it`
    );
  }
  return fallbackType;
}

function makeRequiredArrowViewType(viewTypeName: 'BinaryView' | 'Utf8View'): arrow.DataType {
  const constructor = getOptionalArrowConstructor(viewTypeName);
  if (!constructor) {
    throw new Error(
      `${viewTypeName} requires apache-arrow 21.2.0 or later; the installed runtime does not support it`
    );
  }
  return new constructor();
}

/** Converts Arrow dictionary index types to serializable schema key types. */
function serializeArrowDictionaryKeyType(arrowType: arrow.DataType): KeyType {
  if (arrowType instanceof arrow.Int) {
    const prefix = arrowType.isSigned ? 'int' : 'uint';
    const keyType = `${prefix}${arrowType.bitWidth}`;
    if (isSchemaDictionaryKeyType(keyType)) {
      return keyType;
    }
  }

  switch (arrowType.constructor) {
    case arrow.Int8:
      return 'int8';
    case arrow.Int16:
      return 'int16';
    case arrow.Int32:
      return 'int32';
    case arrow.Uint8:
      return 'uint8';
    case arrow.Uint16:
      return 'uint16';
    case arrow.Uint32:
      return 'uint32';
    default:
      throw new Error(`arrow dictionary index type not supported: ${arrowType.constructor.name}`);
  }
}

/** Checks whether a string is a supported serialized dictionary key type. */
function isSchemaDictionaryKeyType(keyType: string): keyType is KeyType {
  return ['int8', 'int16', 'int32', 'uint8', 'uint16', 'uint32'].includes(keyType);
}

/** Converts serializable schema dictionary key types to Arrow index types. */
function deserializeArrowDictionaryKeyType(keyType: KeyType): ArrowDictionaryKeyType {
  switch (keyType) {
    case 'int8':
      return new arrow.Int8();
    case 'int16':
      return new arrow.Int16();
    case 'int32':
      return new arrow.Int32();
    case 'uint8':
      return new arrow.Uint8();
    case 'uint16':
      return new arrow.Uint16();
    case 'uint32':
      return new arrow.Uint32();
    default:
      throw new Error(`schema dictionary index type not supported: ${keyType}`);
  }
}

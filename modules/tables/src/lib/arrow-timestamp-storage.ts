// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import * as arrow from 'apache-arrow';

/**
 * Replaces every timestamp in a type with Int64, whose builder stores bigint counts unchanged.
 * Arrow's timestamp builders take epoch milliseconds, so exact counts are built as Int64 storage
 * and viewed with the timestamp type afterwards. Returns the same type when it has no timestamps
 * in struct, list, fixed-size list or map containers.
 */
export function getTimestampStorageType(type: arrow.DataType): arrow.DataType {
  if (arrow.DataType.isTimestamp(type)) return new arrow.Int64();
  const children: arrow.Field[] = type.children || [];
  const storageChildren = children.map(getTimestampStorageField);
  if (storageChildren.every((field, index) => field === children[index])) return type;
  if (arrow.DataType.isStruct(type)) return new arrow.Struct(storageChildren);
  if (arrow.DataType.isList(type)) return new arrow.List(storageChildren[0]);
  if (arrow.DataType.isFixedSizeList(type)) {
    return new arrow.FixedSizeList(type.listSize, storageChildren[0]);
  }
  if (arrow.DataType.isMap(type)) return new arrow.Map_(storageChildren[0], type.keysSorted);
  // Other containers, such as unions, keep their builders and millisecond timestamp inputs.
  return type;
}

/** Returns a field with its timestamp storage type, or the same field when it is unchanged. */
function getTimestampStorageField(field: arrow.Field): arrow.Field {
  const storageType = getTimestampStorageType(field.type);
  return storageType === field.type
    ? field
    : new arrow.Field(field.name, storageType, field.nullable, field.metadata);
}

/** Views data built with `getTimestampStorageType(type)` as `type`, sharing the same buffers. */
export function viewTimestampStorageData<T extends arrow.DataType>(
  data: arrow.Data,
  type: T
): arrow.Data<T> {
  if (data.type === type) return data as arrow.Data<T>;
  const children = data.children.map((child, index) =>
    viewTimestampStorageData(child, type.children[index].type)
  );
  // Omitted buffers default to the existing ones.
  return data.clone(type, data.offset, data.length, data.nullCount, undefined, children);
}

/**
 * Builds a vector from JavaScript values in which timestamps are exact bigint epoch counts in
 * the unit of their Arrow type.
 */
export function makeTimestampCountVector<T extends arrow.DataType>(
  values: readonly unknown[],
  type: T
): arrow.Vector<T> {
  const storageType = getTimestampStorageType(type);
  if (storageType === type)
    return arrow.vectorFromArray(values as unknown[], type) as arrow.Vector<T>;
  const storage = arrow.vectorFromArray(values as unknown[], storageType);
  return new arrow.Vector(storage.data.map(data => viewTimestampStorageData(data, type)));
}

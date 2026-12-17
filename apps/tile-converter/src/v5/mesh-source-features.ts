// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {MeshGeometry} from '@loaders.gl/core/schema';
import type {
  GLTFWithBuffers,
  GLTFMeshPrimitive,
  GLTF_EXT_mesh_features,
  GLTF_EXT_structural_metadata_ClassProperty,
  GLTF_EXT_structural_metadata_GLTF
} from '@loaders.gl/scene/gltf';
import {getGLTFAccessor, getGLTFAccessorValue} from '@loaders.gl/scene/api';
import type {I3SMeshFeatures} from '@loaders.gl/tiles-3d/i3s';
import {convertFeatureAttributesToArrowBatches} from './feature-arrow.js';
import type {FeatureArrowBatchOptions} from './feature-arrow.js';
import {createMeshSourceFeatureOptions} from './mesh-source-schema.js';
import type {MeshSourceSchemaOptions} from './mesh-source-schema.js';
import {TileConversionError} from '@loaders.gl/tile-converter/v5/core';

/** Data-only rule for absent columns and decoded noData values. */
interface MeshSourcePropertyMapping {
  /** Value used for an absent column or a decoded noData cell. */
  readonly defaultValue: unknown;
  /** Decoded sentinel; omitted for absent-column defaults. */
  readonly noData?: unknown;
}

/** Reads one lazily encoded structural metadata value. */
interface StructuralTextReader {
  /** Encodes a row after applying the declared default and noData rules. */
  read(row: number): string | null;
}

/** Explicit source feature mapping; target type changes must be authorized separately. */
export interface MeshSourceFeatureOptions extends FeatureArrowBatchOptions {
  /** Batch-table class label, or the exact structural-metadata class to select. */
  readonly metadataClass: string;
  /** Optional source property providing stable identifiers; otherwise row indices are stable within the content. */
  readonly sourceFeatureIdProperty?: string;
  /** Source properties explicitly excluded from the mapping. */
  readonly omitSourceProperties?: readonly string[];
  /** Accept decimal strings in legacy batch-table numeric properties. */
  readonly coerceNumericStrings?: boolean;
  /** Explicit I3S representation for 64-bit integers; omission rejects those target fields. */
  readonly integer64Encoding?: 'decimal-string';
  /** Explicit SLPK field names keyed by source Arrow column name. */
  readonly i3sFieldNames?: Readonly<Record<string, string>>;
  /** Explicit replacements for null values in nullable I3S int32 and float64 source columns. */
  readonly i3sNumericNullValues?: Readonly<Record<string, number>>;
}

/** Extracts legacy batch tables or one decoded modern property table and validates geometry ownership. */
export function extractMeshFeatures(
  gltf: GLTFWithBuffers,
  primitive: GLTFMeshPrimitive,
  payload: {
    batchTableJson?: Record<string, unknown>;
    header?: {batchLength?: number};
    featureTableJson?: Record<string, unknown>;
  },
  mesh: MeshGeometry,
  options?: MeshSourceFeatureOptions | MeshSourceSchemaOptions
): I3SMeshFeatures | undefined {
  const declarations = (
    primitive.extensions?.EXT_mesh_features as GLTF_EXT_mesh_features | undefined
  )?.featureIds;
  const metadata = gltf.json.extensions?.EXT_structural_metadata as
    | GLTF_EXT_structural_metadata_GLTF
    | undefined;
  const legacy = primitive.attributes._BATCHID;
  if (
    !declarations &&
    legacy === undefined &&
    !metadata &&
    !Object.keys(payload.batchTableJson || {}).length &&
    !payload.header?.batchLength
  ) {
    if (Object.keys(primitive.attributes).some(name => /^_FEATURE_ID_\d+$/.test(name)))
      throw new TileConversionError(
        'MESH_FEATURE_MAPPING_REQUIRED',
        'Feature attributes require an EXT_mesh_features declaration'
      );
    return undefined;
  }
  if (!options)
    throw new TileConversionError(
      'MESH_FEATURE_SCHEMA_REQUIRED',
      'Feature extraction requires a class selection and a declared Arrow or inline source schema'
    );
  if (!options.metadataClass)
    throw new TileConversionError(
      'MESH_FEATURE_CLASS_REQUIRED',
      'Feature metadata class must be explicit'
    );
  const propertyMappings = new Map<string, MeshSourcePropertyMapping>();
  const textProperties = new Map<string, StructuralTextReader>();
  let count: number;
  let attributeReference = legacy;
  let properties: Record<string, ArrayLike<unknown>>;
  const declaration = declarations?.[0];
  const propertyTableIndex = declaration?.propertyTable;
  const table =
    propertyTableIndex !== undefined &&
    Number.isSafeInteger(propertyTableIndex) &&
    propertyTableIndex >= 0
      ? metadata?.propertyTables?.[propertyTableIndex]
      : undefined;
  if (declarations) {
    if (
      legacy !== undefined ||
      declarations.length !== 1 ||
      metadata?.propertyTextures?.length ||
      metadata?.propertyAttributes?.length
    )
      throw new TileConversionError(
        'MESH_FEATURE_MAPPING_UNSUPPORTED',
        'Only one attribute-backed feature set is supported'
      );
    if (
      !declaration ||
      typeof declaration.attribute !== 'number' ||
      !Number.isInteger(declaration.attribute) ||
      declaration.attribute < 0 ||
      !table ||
      declaration.texture ||
      declaration.implicit ||
      declaration.nullFeatureId !== undefined
    )
      throw new TileConversionError(
        'MESH_FEATURE_MAPPING_UNSUPPORTED',
        'Features require an attribute and valid property table index without null/texture/implicit IDs'
      );
    attributeReference = primitive.attributes[`_FEATURE_ID_${declaration.attribute}`];
    if (
      table.class !== options.metadataClass ||
      !Number.isSafeInteger(declaration.featureCount) ||
      declaration.featureCount <= 0 ||
      declaration.featureCount > table.count
    )
      throw new TileConversionError(
        'MESH_FEATURE_CLASS_MISMATCH',
        'Feature class must agree and declared feature count must fit the property table'
      );
  }
  const mapping =
    'schema' in options
      ? options
      : createMeshSourceFeatureOptions(gltf.json, options, propertyTableIndex);
  const omitted = new Set(options.omitSourceProperties);
  if (
    omitted.size &&
    (mapping.schema.fields.some(
      field => field.name !== (options.featureIdField ?? 'feature_id') && omitted.has(field.name)
    ) ||
      (options.sourceFeatureIdProperty !== undefined &&
        omitted.has(options.sourceFeatureIdProperty)))
  )
    throw new TileConversionError(
      'MESH_FEATURE_MAPPING_UNSUPPORTED',
      'Only unmapped non-identifier properties may be explicitly omitted'
    );
  if (declaration && table) {
    count = table.count;
    // Source tables may be shared by primitives; dense output indices are uint32.
    if (!Number.isSafeInteger(count) || count <= 0 || count > 0xffffffff) {
      throw new TileConversionError(
        'MESH_FEATURE_IDS_INVALID',
        'Feature row count must fit uint32 indices'
      );
    }
    properties = Object.create(null);
    const classProperties = metadata?.schema?.classes?.[table.class]?.properties;
    if (!classProperties)
      throw new TileConversionError(
        'MESH_FEATURE_SCHEMA_REQUIRED',
        'A decoded inline structural metadata class is required'
      );
    if (Object.keys(table.properties || {}).some(name => !Object.hasOwn(classProperties, name)))
      throw new TileConversionError(
        'MESH_FEATURE_PROPERTY_UNMAPPED',
        'Property table columns must be declared in the metadata class'
      );
    for (const name of omitted) {
      if (!Object.hasOwn(classProperties, name))
        throw new TileConversionError(
          'MESH_FEATURE_PROPERTY_UNMAPPED',
          `Cannot omit unknown property ${name}`
        );
    }
    for (const [name, property] of Object.entries(classProperties)) {
      if (omitted.has(name)) continue;
      const column = table.properties?.[name];
      if (property.array || !['SCALAR', 'STRING'].includes(property.type)) {
        if (
          mapping.schema.fields.find(field => field.name === name)?.type !== 'utf8' ||
          name === options.sourceFeatureIdProperty
        ) {
          throw new TileConversionError(
            'MESH_FEATURE_PROPERTY_UNSUPPORTED',
            `Property ${name} requires an explicit utf8 mapping or omission`
          );
        }
        if (
          (property.noData !== undefined ||
            ['INT64', 'UINT64'].includes(property.componentType || '')) &&
          (property.normalized ||
            property.offset !== undefined ||
            property.scale !== undefined ||
            column?.offset !== undefined ||
            column?.scale !== undefined)
        ) {
          throw new TileConversionError(
            'MESH_FEATURE_PROPERTY_UNSUPPORTED',
            `Property ${name} has unsupported sentinel or 64-bit transforms`
          );
        }
        if (column && column.data === undefined)
          throw new TileConversionError(
            'MESH_FEATURE_PROPERTY_UNAVAILABLE',
            `Property ${name} has not been decoded`
          );
        const enumValues = property.enumType && metadata.schema?.enums?.[property.enumType]?.values;
        if (property.type === 'ENUM' && !enumValues)
          throw new TileConversionError(
            'MESH_FEATURE_PROPERTY_UNSUPPORTED',
            `Property ${name} requires a declared enum`
          );
        textProperties.set(
          name,
          createStructuralTextReader(
            name,
            property,
            column?.data,
            count,
            enumValues ? new Set(enumValues.map(value => value.name)) : undefined
          )
        );
        continue;
      }
      if (
        (property.noData !== undefined &&
          (property.normalized ||
            property.offset !== undefined ||
            property.scale !== undefined ||
            column?.offset !== undefined ||
            column?.scale !== undefined)) ||
        (['INT64', 'UINT64'].includes(property.componentType || '') &&
          (property.normalized ||
            property.offset !== undefined ||
            property.scale !== undefined ||
            column?.offset !== undefined ||
            column?.scale !== undefined))
      )
        throw new TileConversionError(
          'MESH_FEATURE_PROPERTY_UNSUPPORTED',
          `Property ${name} requires a separately qualified semantic mapping`
        );
      const data = column?.data;
      if (
        (column !== undefined && (data === undefined || data === null)) ||
        (data === undefined && property.required === true)
      )
        throw new TileConversionError(
          'MESH_FEATURE_PROPERTY_UNAVAILABLE',
          `Property ${name} has not been decoded`
        );
      const integer64 = ['INT64', 'UINT64'].includes(property.componentType || '');
      if (
        integer64 &&
        property.default !== undefined &&
        (typeof property.default !== 'number' || !Number.isSafeInteger(property.default))
      ) {
        throw new TileConversionError(
          'MESH_FEATURE_PROPERTY_UNSUPPORTED',
          `Property ${name} requires an exact 64-bit default`
        );
      }
      const defaultValue =
        integer64 && property.default !== undefined
          ? BigInt(property.default as number)
          : (property.default ?? null);
      const decoded = data;
      if (property.noData === undefined || data === undefined) {
        if (decoded !== undefined) properties[name] = decoded as ArrayLike<unknown>;
        else propertyMappings.set(name, {defaultValue});
        continue;
      }
      const sentinel = property.noData;
      if (
        (property.type === 'STRING'
          ? typeof sentinel !== 'string'
          : typeof sentinel !== 'number' ||
            !Number.isFinite(sentinel) ||
            (integer64 && !Number.isSafeInteger(sentinel))) ||
        !decoded ||
        (!Array.isArray(decoded) && !ArrayBuffer.isView(decoded)) ||
        (decoded as ArrayLike<unknown>).length !== count
      )
        throw new TileConversionError(
          'MESH_FEATURE_PROPERTY_UNSUPPORTED',
          `Property ${name} requires a valid decoded noData mapping`
        );
      const comparable = integer64 ? BigInt(sentinel as number) : sentinel;
      const values = decoded as ArrayLike<unknown>;
      properties[name] = values;
      propertyMappings.set(name, {noData: comparable, defaultValue});
    }
  } else {
    if (metadata)
      throw new TileConversionError(
        'MESH_FEATURE_MAPPING_UNSUPPORTED',
        'Structural metadata requires an attribute-backed feature declaration'
      );
    count = payload.header?.batchLength ?? Number(payload.featureTableJson?.BATCH_LENGTH);
    properties = (payload.batchTableJson as Record<string, ArrayLike<unknown>>) || {};
  }
  const accessor =
    attributeReference === undefined ? undefined : getGLTFAccessor(gltf, attributeReference);
  const attribute = accessor
    ? {
        ...accessor,
        components: accessor.type === 'SCALAR' ? 1 : Number(accessor.type.slice(3)),
        value: getGLTFAccessorValue(gltf, accessor)
      }
    : undefined;
  const vertexCount = mesh.attributes.POSITION.value.length / 3;
  if (
    !Number.isSafeInteger(count) ||
    count <= 0 ||
    !attribute ||
    attribute.components !== 1 ||
    attribute.normalized ||
    attribute.value.length !== vertexCount
  )
    throw new TileConversionError(
      'MESH_FEATURE_IDS_INVALID',
      'Feature IDs must be one valid property-table row index per vertex'
    );
  const vertexRows = declarations ? new Set<number>() : undefined;
  for (const value of attribute.value) {
    if (!Number.isSafeInteger(value) || value < 0 || value >= count)
      throw new TileConversionError(
        'MESH_FEATURE_IDS_INVALID',
        'Feature IDs must reference valid property-table rows'
      );
    vertexRows?.add(Number(value));
  }
  if (declarations && vertexRows!.size !== declarations[0].featureCount)
    throw new TileConversionError(
      'MESH_FEATURE_IDS_INVALID',
      'Declared feature count must match distinct vertex feature IDs'
    );
  const selectedAttribute = declarations ? `_FEATURE_ID_${declarations[0].attribute}` : '_BATCHID';
  if (
    Object.keys(primitive.attributes).some(
      name => (name === '_BATCHID' || /^_FEATURE_ID_\d+$/.test(name)) && name !== selectedAttribute
    )
  )
    throw new TileConversionError(
      'MESH_FEATURE_MAPPING_UNSUPPORTED',
      'Additional feature ID sets require separate mappings'
    );
  for (const [name, values] of Object.entries(properties)) {
    if (omitted.has(name)) continue;
    if (
      !values ||
      (!Array.isArray(values) && !ArrayBuffer.isView(values)) ||
      values.length !== count
    )
      throw new TileConversionError(
        'MESH_FEATURE_PROPERTY_UNAVAILABLE',
        `Property ${name} must be a decoded column matching the feature row count`
      );
  }
  const sourceIdentifier = options.sourceFeatureIdProperty;
  if (sourceIdentifier && !properties[sourceIdentifier] && !propertyMappings.has(sourceIdentifier))
    throw new TileConversionError(
      'MESH_FEATURE_ID_PROPERTY_REQUIRED',
      'Stable source identifier property is missing'
    );
  const indices = mesh.indices?.value;
  const cornerCount = indices?.length ?? vertexCount;
  if (cornerCount % 3)
    throw new TileConversionError(
      'MESH_FEATURE_IDS_INVALID',
      'Triangle geometry requires complete triples'
    );
  const triangleFeatureIndices = new Uint32Array(cornerCount / 3);
  const referencedRows = new Set<number>();
  /** Reads a validated triangle corner without allocating per-triangle arrays. */
  const readFeatureRow = (corner: number): number => {
    if (!Number.isSafeInteger(corner) || corner < 0 || corner >= vertexCount)
      throw new TileConversionError(
        'MESH_FEATURE_IDS_INVALID',
        'Triangle indices must reference valid mesh vertices'
      );
    return Number(attribute.value[corner]);
  };
  for (let triangle = 0; triangle < triangleFeatureIndices.length; triangle++) {
    const firstCorner = indices?.[triangle * 3] ?? triangle * 3;
    const secondCorner = indices?.[triangle * 3 + 1] ?? triangle * 3 + 1;
    const thirdCorner = indices?.[triangle * 3 + 2] ?? triangle * 3 + 2;
    const firstRow = readFeatureRow(firstCorner);
    const secondRow = readFeatureRow(secondCorner);
    const thirdRow = readFeatureRow(thirdCorner);
    // Repeated-index strip connectors have no surface; retain the first corner's feature row.
    if (
      (firstRow !== secondRow || firstRow !== thirdRow) &&
      firstCorner !== secondCorner &&
      firstCorner !== thirdCorner &&
      secondCorner !== thirdCorner
    )
      throw new TileConversionError(
        'MESH_FEATURE_TRIANGLE_MIXED',
        'All vertices of a nondegenerate triangle must reference the same feature row'
      );
    triangleFeatureIndices[triangle] = firstRow;
    referencedRows.add(firstRow);
  }
  // Sort once to retain source table order, then materialize only geometry-owned rows.
  const selectedRows = [...referencedRows].sort((left, right) => left - right);
  const denseRows = new Map(selectedRows.map((row, index) => [row, index]));
  for (let triangle = 0; triangle < triangleFeatureIndices.length; triangle++) {
    triangleFeatureIndices[triangle] = denseRows.get(triangleFeatureIndices[triangle])!;
  }
  /** Reads one referenced source value without expanding defaults or noData columns. */
  const readProperty = (name: string, row: number): unknown => {
    const textProperty = textProperties.get(name);
    if (textProperty) return textProperty.read(row);
    const values = properties[name];
    const propertyMapping = propertyMappings.get(name);
    if (!values) return propertyMapping?.defaultValue;
    const value = values[row];
    return propertyMapping && value === propertyMapping.noData
      ? propertyMapping.defaultValue
      : value;
  };
  const propertyNames = [
    ...new Set([...Object.keys(properties), ...propertyMappings.keys(), ...textProperties.keys()])
  ].filter(name => name !== sourceIdentifier && !omitted.has(name));
  /** Look up declared types only for the legacy batch-table coercion path. */
  const numericTypes =
    !declarations && options.coerceNumericStrings
      ? new Map(mapping.schema.fields.map(field => [field.name, field.type]))
      : undefined;
  const batches = convertFeatureAttributesToArrowBatches(
    selectedRows.map(row => ({
      featureId: (sourceIdentifier ? readProperty(sourceIdentifier, row) : row) as
        | string
        | number
        | bigint,
      metadataClass: options.metadataClass,
      properties: Object.fromEntries(
        propertyNames.map(name => [
          name,
          coerceBatchNumericString(readProperty(name, row), numericTypes?.get(name))
        ])
      )
    })),
    mapping
  );
  return {
    batches,
    triangleFeatureIndices,
    ...(declarations
      ? {
          sourcePropertyTableRows: {
            tableIndex: declarations[0].propertyTable!,
            rows: selectedRows
          }
        }
      : {sourceBatchRows: selectedRows}),
    featureIdField: options.featureIdField || 'feature_id',
    i3sFieldNames: options.i3sFieldNames,
    i3sNumericNullValues: options.i3sNumericNullValues,
    integer64Encoding: options.integer64Encoding
  };
}

/** Reads row-sized composites from flat vectors/matrices or decoded array columns. */
function createStructuralTextReader(
  name: string,
  property: GLTF_EXT_structural_metadata_ClassProperty,
  data: unknown,
  count: number,
  enumNames?: ReadonlySet<string>
): StructuralTextReader {
  const components = /^(?:VEC|MAT)[234]$/.test(property.type)
    ? Number(property.type.at(-1)) ** (property.type.startsWith('MAT') ? 2 : 1)
    : 1;
  const rowSize = property.array ? 1 : components;
  if (
    data === undefined
      ? property.required
      : !isStructuralSequence(data) || data.length !== count * rowSize
  ) {
    throw new TileConversionError(
      'MESH_FEATURE_PROPERTY_UNAVAILABLE',
      `Property ${name} must match the feature row count`
    );
  }
  /** Converts a decoded scalar or full row using the declared glTF component type. */
  const encode = (value: unknown, roundFloat32 = false): string => {
    if (!property.array && components === 1) {
      if (property.type === 'BOOLEAN' && typeof value === 'boolean') return String(value);
      if (property.type === 'ENUM' && typeof value === 'string' && enumNames?.has(value))
        return value;
    } else if (isStructuralSequence(value)) {
      const entries = Array.from(value).flatMap(entry => {
        if (
          property.array &&
          components > 1 &&
          isStructuralSequence(entry) &&
          entry.length === components
        )
          return Array.from(entry, component =>
            encodeStructuralComponent(component, property, name, enumNames, roundFloat32)
          );
        return [encodeStructuralComponent(entry, property, name, enumNames, roundFloat32)];
      });
      if (property.array) {
        if (
          entries.length % components ||
          (property.count !== undefined && entries.length !== property.count * components)
        )
          throw new TileConversionError(
            'MESH_FEATURE_PROPERTY_UNAVAILABLE',
            `Property ${name} has an invalid array length`
          );
        if (components > 1) {
          return JSON.stringify(
            Array.from({length: entries.length / components}, (_, index) =>
              entries.slice(index * components, (index + 1) * components)
            )
          );
        }
        return JSON.stringify(entries);
      }
      if (entries.length === components) return JSON.stringify(entries);
    }
    throw new TileConversionError(
      'MESH_FEATURE_PROPERTY_UNAVAILABLE',
      `Property ${name} has an invalid decoded value`
    );
  };
  const defaultValue = property.default === undefined ? null : encode(property.default);
  // noData is matched against the stored component values. A schema default is a logical value.
  const noData =
    property.noData === undefined
      ? undefined
      : encode(property.noData, property.componentType === 'FLOAT32');
  return {
    read(row) {
      if (!isStructuralSequence(data)) return defaultValue;
      const start = row * rowSize;
      const value = encode(
        rowSize === 1
          ? data[start]
          : Array.from({length: rowSize}, (_, index) => data[start + index])
      );
      return value === noData ? defaultValue : value;
    }
  };
}

/** Identifies a JavaScript array or typed array with indexed elements. */
function isStructuralSequence(value: unknown): value is ArrayLike<unknown> {
  return Array.isArray(value) || (ArrayBuffer.isView(value) && 'length' in value);
}

/** Validates JSON array components and represents exact 64-bit integers as decimal strings. */
function encodeStructuralComponent(
  value: unknown,
  property: GLTF_EXT_structural_metadata_ClassProperty,
  name: string,
  enumNames: ReadonlySet<string> | undefined,
  roundFloat32: boolean
): string | number | boolean {
  if (property.type === 'BOOLEAN' && typeof value === 'boolean') return value;
  if (property.type === 'STRING' && typeof value === 'string') return value;
  if (property.type === 'ENUM' && typeof value === 'string' && enumNames?.has(value)) return value;
  if (['INT64', 'UINT64'].includes(property.componentType || '')) {
    if (typeof value === 'bigint' || (typeof value === 'number' && Number.isSafeInteger(value)))
      return String(value);
  } else if (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    (property.type === 'SCALAR' || /^(?:VEC|MAT)[234]$/.test(property.type))
  ) {
    const component = roundFloat32 ? Math.fround(value) : value;
    if (Number.isFinite(component)) return component;
  }
  throw new TileConversionError(
    'MESH_FEATURE_PROPERTY_UNAVAILABLE',
    `Property ${name} has an invalid composite component`
  );
}

/** Converts decimal strings while letting the Arrow validator report invalid values by field. */
function coerceBatchNumericString(value: unknown, type: unknown): unknown {
  if (typeof value !== 'string' || typeof type !== 'string') return value;
  if (/^(?:u?int)(?:8|16|32|64)$/.test(type) && /^[+-]?\d+$/.test(value)) {
    if (type.endsWith('64')) return BigInt(value);
    return Number(value);
  }
  if (
    /^float(?:32|64)$/.test(type) &&
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)
  ) {
    /** Preserve the string on overflow so validation reports the affected field. */
    const number = Number(value);
    return Number.isFinite(number) && (type !== 'float32' || Number.isFinite(Math.fround(number)))
      ? number
      : value;
  }
  return value;
}

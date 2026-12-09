// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {Table as ArrowTable} from 'apache-arrow';
import type {LoaderWithParser} from '@loaders.gl/core/loader-utils';
import type {
  DataType,
  Feature,
  FeatureCollection,
  Field,
  GeoJSONTable,
  ObjectRowTable,
  Schema
} from '@loaders.gl/core/schema';
import {convertFeaturesToGeoArrowTable} from '@loaders.gl/core/arrow-geometry/feature-table';
import {
  TopoJSONLoader as TopoJSONLoaderMetadata,
  type TopoJSONLoaderOptions
} from './topojson-loader-types';
import {convertTopoJSONToFeatureCollection, parseTopoJSONText} from './topojson-decoder';
import {checkTopoJSONInputSize} from './topojson-limits';

export type {TopoJSONLoaderOptions} from './topojson-loader-types';

/**
 * `TopoJSONLoaderMetadataWithoutPreload` holds the metadata loader fields without `preload`.
 * The parser-bearing loader does not need `preload`.
 */
const {preload: _TopoJSONLoaderPreload, ...TopoJSONLoaderMetadataWithoutPreload} =
  TopoJSONLoaderMetadata;

/** Parser-bearing loader for TopoJSON topologies. */
export const TopoJSONLoaderWithParser = {
  ...TopoJSONLoaderMetadataWithoutPreload,
  parse: async (arrayBuffer: ArrayBuffer, options?: TopoJSONLoaderOptions) => {
    checkTopoJSONInputSize(arrayBuffer.byteLength, options?.topojson?.maxInputBytes);
    return parseTextSync(new TextDecoder().decode(arrayBuffer), options);
  },
  parseTextSync
} as const satisfies LoaderWithParser<
  ObjectRowTable | GeoJSONTable | ArrowTable,
  never,
  TopoJSONLoaderOptions
>;

/**
 * Parses TopoJSON text into a GeoJSON feature collection.
 *
 * @param text - TopoJSON document text.
 * @param options - TopoJSON loader options. Only `objects`, `objectNameProperty` and the
 * limit options (`maxInputBytes`, `maxCoordinates`, `maxNestingDepth`, `maxPropertyNames`)
 * apply.
 * @returns GeoJSON feature collection with absolute coordinates.
 * @throws When the input is invalid or is larger than a limit.
 */
export function parseTopoJSONTextToFeatureCollection(
  text: string,
  options?: TopoJSONLoaderOptions['topojson']
): FeatureCollection {
  checkTopoJSONInputSize(text.length, options?.maxInputBytes);
  return convertTopoJSONToFeatureCollection(parseTopoJSONText(text), {
    objects: options?.objects,
    objectNameProperty: options?.objectNameProperty,
    maxCoordinates: options?.maxCoordinates,
    maxNestingDepth: options?.maxNestingDepth,
    maxPropertyNames: options?.maxPropertyNames
  });
}

/**
 * Parses TopoJSON text into the requested table shape.
 *
 * @param text - TopoJSON document text.
 * @param options - Loader options that select the objects and the output shape.
 * @returns A native Arrow table, GeoJSON table, or object-row table.
 */
function parseTextSync(
  text: string,
  options?: TopoJSONLoaderOptions
): ObjectRowTable | GeoJSONTable | ArrowTable {
  const topojsonOptions = {...TopoJSONLoaderWithParser.options.topojson, ...options?.topojson};
  const {features} = parseTopoJSONTextToFeatureCollection(text, topojsonOptions);

  switch (topojsonOptions.shape) {
    case 'geojson-table': {
      const table: GeoJSONTable = {
        shape: 'geojson-table',
        schema: buildPropertySchema(features),
        type: 'FeatureCollection',
        features
      };
      return table;
    }
    case 'object-row-table': {
      const table: ObjectRowTable = {
        shape: 'object-row-table',
        schema: buildPropertySchema(features),
        data: features
      };
      return table;
    }
    case 'arrow':
      return convertFeaturesToGeoArrowTable(
        convertMixedTypeValuesToStrings(moveFeatureIdsToProperties(features)),
        {
          geometryColumnName: getGeometryColumnName(features),
          encodingPreference: (options?.geoarrow || topojsonOptions.geoarrow)?.encodingPreference
        }
      );
    default:
      throw new Error(`TopoJSONLoader: unsupported shape "${String(topojsonOptions.shape)}"`);
  }
}

/** Name of the Arrow column that holds the feature ids, when no property has this name. */
const FEATURE_ID_COLUMN_NAME = 'id';

/** Alternative name of the Arrow feature id column, when a property is named `id`. */
const ALTERNATIVE_FEATURE_ID_COLUMN_NAME = 'feature_id';

/** Name of the Arrow geometry column, when no property has this name. */
const GEOMETRY_COLUMN_NAME = 'geometry';

/** Alternative name of the Arrow geometry column, when a property is named `geometry`. */
const ALTERNATIVE_GEOMETRY_COLUMN_NAME = 'feature_geometry';

/**
 * Returns the name of the Arrow geometry column. A property named `geometry` keeps its name and
 * its values, and the geometry column gets the name `feature_geometry`.
 *
 * @param features - Decoded features.
 * @returns `geometry`, or `feature_geometry` when a property is named `geometry`.
 * @throws when the properties use both names, so that no free column name is left.
 */
function getGeometryColumnName(features: Feature[]): string {
  const hasPropertyNamed = (name: string) =>
    features.some(feature => Object.prototype.hasOwnProperty.call(feature.properties || {}, name));
  if (!hasPropertyNamed(GEOMETRY_COLUMN_NAME)) {
    return GEOMETRY_COLUMN_NAME;
  }
  if (hasPropertyNamed(ALTERNATIVE_GEOMETRY_COLUMN_NAME)) {
    throw new Error(
      `TopoJSONLoader: the properties use the names "${GEOMETRY_COLUMN_NAME}" and "${ALTERNATIVE_GEOMETRY_COLUMN_NAME}", so the Arrow output has no column for the geometry`
    );
  }
  return ALTERNATIVE_GEOMETRY_COLUMN_NAME;
}

/**
 * Builds a property schema for GeoJSON and row tables.
 * Each field takes its type from the first feature that has a value for the property, so that a
 * property that only some topology objects have keeps its type. A property whose values have more
 * than one type gets the type `utf8`, the same as in the Arrow output.
 *
 * @param features - Decoded features.
 * @returns Schema with one nullable field for each property name, in first-seen order.
 */
function buildPropertySchema(features: Feature[]): Schema {
  const fieldTypes = new Map<string, DataType>();
  for (const feature of features) {
    for (const [propertyName, propertyValue] of Object.entries(feature.properties || {})) {
      const fieldType = getPropertyDataType(propertyValue);
      const currentType = fieldTypes.get(propertyName);
      if (currentType === undefined || currentType === 'null') {
        fieldTypes.set(propertyName, fieldType);
      } else if (fieldType !== 'null' && fieldType !== currentType) {
        fieldTypes.set(propertyName, 'utf8');
      }
    }
  }
  const fields: Field[] = [...fieldTypes].map(([name, type]) => ({name, type, nullable: true}));
  return {fields, metadata: {}};
}

/**
 * Returns the schema type of one property value. Arrays and objects are typed as strings,
 * because the Arrow output stores them as JSON text.
 *
 * @param value - Property value.
 * @returns Schema data type.
 */
function getPropertyDataType(value: unknown): DataType {
  switch (typeof value) {
    case 'number':
      return 'float64';
    case 'boolean':
      return 'bool';
    case 'string':
      return 'utf8';
    case 'object':
      return value === null ? 'null' : 'utf8';
    default:
      return 'null';
  }
}

/**
 * Moves the feature ids of the Arrow output into a property column, so that all Arrow geometry
 * encodings keep the ids. The column is named `id`. When a feature has a property named `id`,
 * the column is named `feature_id`, so that no value is lost. Features without an id get a null
 * value.
 *
 * @param features - Decoded features. They are not changed.
 * @returns The same features when no feature has an id, or copies without the `id` member.
 * @throws When the properties use both `id` and `feature_id`.
 */
function moveFeatureIdsToProperties(features: Feature[]): Feature[] {
  if (!features.some(feature => feature.id !== undefined && feature.id !== null)) {
    return features;
  }
  const hasIdProperty = features.some(feature =>
    Object.prototype.hasOwnProperty.call(feature.properties || {}, FEATURE_ID_COLUMN_NAME)
  );
  const idColumnName = hasIdProperty ? ALTERNATIVE_FEATURE_ID_COLUMN_NAME : FEATURE_ID_COLUMN_NAME;
  if (
    hasIdProperty &&
    features.some(feature =>
      Object.prototype.hasOwnProperty.call(feature.properties || {}, idColumnName)
    )
  ) {
    throw new Error(
      `TopoJSONLoader: the properties use the names "${FEATURE_ID_COLUMN_NAME}" and "${idColumnName}", so the Arrow output has no column for the feature ids`
    );
  }
  return features.map(({id, ...feature}) => ({
    ...feature,
    properties: {...feature.properties, [idColumnName]: id ?? null}
  }));
}

/**
 * Prepares features for the Arrow output. Arrow columns have one type, and the Arrow converter
 * takes the type from the first value. When the values of one property have more than one type,
 * this function converts these values to strings, so that no value is lost.
 *
 * @param features - Decoded features. They are not changed.
 * @returns The same features, or shallow copies with string values where the types are mixed.
 */
function convertMixedTypeValuesToStrings(features: Feature[]): Feature[] {
  const propertyTypes = new Map<string, Set<DataType>>();
  for (const feature of features) {
    for (const [propertyName, propertyValue] of Object.entries(feature.properties || {})) {
      if (propertyValue !== undefined && propertyValue !== null) {
        const valueTypes = propertyTypes.get(propertyName) || new Set<DataType>();
        valueTypes.add(getPropertyDataType(propertyValue));
        propertyTypes.set(propertyName, valueTypes);
      }
    }
  }

  const mixedPropertyNames = [...propertyTypes]
    .filter(([, valueTypes]) => valueTypes.size > 1)
    .map(([propertyName]) => propertyName);
  if (mixedPropertyNames.length === 0) {
    return features;
  }

  return features.map(feature => {
    if (!feature.properties) {
      return feature;
    }
    const properties = {...feature.properties};
    for (const propertyName of mixedPropertyNames) {
      if (!Object.hasOwn(properties, propertyName)) continue;
      const propertyValue = properties[propertyName];
      if (propertyValue !== undefined && propertyValue !== null) {
        properties[propertyName] =
          typeof propertyValue === 'object' ? JSON.stringify(propertyValue) : String(propertyValue);
      }
    }
    return {...feature, properties};
  });
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {isDeepStrictEqual} from 'node:util';
import {parse} from '@loaders.gl/core';
import {GLTFLoader} from '@loaders.gl/scene/gltf';
import type {
  GLTF_EXT_mesh_features,
  GLTF_EXT_structural_metadata_GLTF
} from '@loaders.gl/scene/gltf';
import {createMeshSourceFeatureOptions} from './mesh-source-schema.js';
import {Tiles3DLoader} from '@loaders.gl/tiles-3d/3d-tiles';
import type {Tiles3DTileContent} from '@loaders.gl/tiles-3d/3d-tiles';
import {TileConversionError} from '@loaders.gl/tile-converter/v5/core';
import type {BrowserTilesetConversionInspection} from './browser-tileset-source.js';
import type {NodeTilesetConversionSource} from './node-source.js';

/** Evidence accumulated for one batch-table column across the inspected contents. */
type Column = {
  /** Number of tables containing the column. */
  tableCount: number;
  /** Whether any value is null. */
  nullable: boolean;
  /** Observed homogeneous scalar type or unsupported representation. */
  type?: 'utf8' | 'int32' | 'float64' | 'unsupported';
};

/** Drafts a feature mapping from bounded inline GLB metadata or legacy B3DM batch tables. */
export async function draftFeatureSchema(
  source: NodeTilesetConversionSource,
  inspection: BrowserTilesetConversionInspection,
  signal?: AbortSignal
) {
  const columns = new Map<string, Column>();
  let tableCount = 0;
  let skippedContents = 0;
  let inlineTables = 0;
  let inlineDraft: Awaited<ReturnType<typeof draftInlineFeatureSchema>>;
  for await (const resource of source.read(inspection, signal)) {
    signal?.throwIfAborted();
    const magic = new TextDecoder().decode(resource.data.subarray(0, 4));
    if (magic === 'glTF') {
      const draft = await draftInlineFeatureSchema(resource.data, signal);
      if (!draft) {
        skippedContents++;
        continue;
      }
      if (inlineDraft && !isDeepStrictEqual(inlineDraft, draft)) {
        throw new TileConversionError(
          'SCHEMA_DRAFT_MIXED',
          'Inline GLB property tables must share one class and field schema'
        );
      }
      inlineDraft = draft;
      inlineTables++;
      continue;
    }
    if (magic !== 'b3dm') {
      skippedContents++;
      continue;
    }
    const tile = (await parse(resource.data, Tiles3DLoader, {
      core: {worker: false},
      '3d-tiles': {loadGLTF: false}
    })) as Tiles3DTileContent;
    const rows = tile.header?.batchLength ?? Number(tile.featureTableJson?.BATCH_LENGTH);
    if (!Number.isSafeInteger(rows) || rows < 1) {
      skippedContents++;
      continue;
    }
    tableCount++;
    for (const [name, values] of Object.entries(tile.batchTableJson ?? {})) {
      if (columns.size >= 255 && !columns.has(name))
        throw new TileConversionError(
          'SCHEMA_DRAFT_LIMIT',
          'Schema drafts support up to 255 source properties'
        );
      const column = columns.get(name) ?? {tableCount: 0, nullable: false};
      columns.set(name, column);
      column.tableCount++;
      if (!Array.isArray(values) || values.length !== rows) {
        column.type = 'unsupported';
        continue;
      }
      for (const value of values) {
        if (value === null) column.nullable = true;
        else column.type = mergeColumnType(column.type, value);
      }
    }
  }
  if (inlineDraft) {
    if (tableCount)
      throw new TileConversionError(
        'SCHEMA_DRAFT_MIXED',
        'Draft inline GLB and legacy B3DM feature tables separately'
      );
    const {featureSchema, textPropertiesForReview} = inlineDraft;
    return {
      featureSchema,
      schemaDraft: {
        sampledTables: inlineTables,
        skippedContents,
        omittedProperties: [],
        textPropertiesForReview,
        numericNullProperties: featureSchema.schema.fields
          .filter(
            field => field.nullable && !['utf8', 'int64', 'uint64'].includes(String(field.type))
          )
          .map(field => field.name)
      }
    };
  }
  if (!tableCount)
    throw new TileConversionError(
      'SCHEMA_DRAFT_EMPTY',
      'No inline GLB or legacy B3DM feature tables found'
    );

  const fields: {name: string; type: 'utf8' | 'int32' | 'float64'; nullable: boolean}[] = [
    {name: 'feature_id', type: 'int32', nullable: false}
  ];
  const omittedProperties: string[] = [];
  const numericNullProperties: string[] = [];
  for (const [name, column] of columns) {
    if (name === 'feature_id' || !name.trim() || !column.type || column.type === 'unsupported') {
      omittedProperties.push(name);
      continue;
    }
    const nullable = column.nullable || column.tableCount < tableCount;
    fields.push({name, type: column.type, nullable});
    if (nullable && column.type !== 'utf8') numericNullProperties.push(name);
  }
  const usedNames = new Set(['feature_id', 'objectid']);
  const fieldNames = fields.slice(1).flatMap(({name}) => {
    const stem = name.replace(/[^A-Za-z0-9_]/g, '_').replace(/^[0-9]/, digit => `_${digit}`);
    let outputName = stem || '_field';
    let suffix = 2;
    while (usedNames.has(outputName.toLowerCase())) outputName = `${stem}_${suffix++}`;
    usedNames.add(outputName.toLowerCase());
    return outputName === name ? [] : [[name, outputName] as const];
  });
  return {
    featureSchema: {
      metadataClass: 'features',
      schema: {fields},
      ...(omittedProperties.length ? {omitSourceProperties: omittedProperties} : {}),
      ...(fieldNames.length ? {i3sFieldNames: Object.fromEntries(fieldNames)} : {})
    },
    schemaDraft: {
      sampledTables: tableCount,
      skippedContents,
      omittedProperties,
      numericNullProperties
    }
  };
}

/** Reads only embedded GLB declarations and derives an editable Arrow field list. */
async function draftInlineFeatureSchema(data: Uint8Array, signal?: AbortSignal) {
  const gltf = await parse(data, GLTFLoader, {
    signal,
    core: {
      worker: false,
      fetch: async () => {
        throw new TileConversionError(
          'SCHEMA_DRAFT_EXTERNAL',
          'Schema drafting uses only inline GLB metadata'
        );
      }
    },
    gltf: {
      loadBuffers: false,
      loadImages: false,
      loadAudio: false,
      loadFiles: false,
      loadExternalAssets: false,
      decompressMeshes: false
    }
  });
  const metadata = gltf.json.extensions?.EXT_structural_metadata as
    | GLTF_EXT_structural_metadata_GLTF
    | undefined;
  if (!metadata) return undefined;
  if (metadata.schemaUri !== undefined)
    throw new TileConversionError(
      'SCHEMA_DRAFT_EXTERNAL',
      'Schema drafting uses only inline GLB metadata'
    );
  /** Property table indices used by the GLB mesh feature declarations. */
  const tableIndices = new Set<number>();
  for (const mesh of gltf.json.meshes ?? []) {
    for (const primitive of mesh.primitives) {
      /** Feature sets declared by the current primitive. */
      const features = primitive.extensions?.EXT_mesh_features as
        | GLTF_EXT_mesh_features
        | undefined;
      for (const feature of features?.featureIds ?? []) {
        if (feature.propertyTable !== undefined) tableIndices.add(feature.propertyTable);
      }
    }
  }
  if (tableIndices.size > 1 || (!tableIndices.size && metadata.propertyTables?.length !== 1))
    throw new TileConversionError(
      'SCHEMA_DRAFT_MIXED',
      'Drafting requires one referenced inline property table per GLB'
    );
  /** Referenced table, or the sole table when no mesh declares a reference. */
  const tableIndex = tableIndices.values().next().value ?? 0;
  const metadataClass = metadata.propertyTables?.[tableIndex]?.class;
  if (!metadataClass)
    throw new TileConversionError(
      'SCHEMA_DRAFT_EMPTY',
      'Inline GLB metadata requires a named property table'
    );
  const properties = metadata.schema?.classes?.[metadataClass]?.properties ?? {};
  let featureIdField = 'feature_id';
  for (let suffix = 2; Object.hasOwn(properties, featureIdField); suffix++) {
    featureIdField = `feature_id_${suffix}`;
  }
  /** Source properties that need review before conversion to text. */
  const textPropertiesForReview = new Set<string>();
  const {schema} = createMeshSourceFeatureOptions(
    gltf.json,
    {metadataClass, featureIdField},
    tableIndex,
    textPropertiesForReview
  );
  if (schema.fields.length > 256)
    throw new TileConversionError(
      'SCHEMA_DRAFT_LIMIT',
      'Schema drafts support up to 255 source properties'
    );
  const fields = schema.fields.map(({name, type, nullable}) => ({name, type, nullable}));
  return {
    featureSchema: {
      metadataClass,
      ...(featureIdField !== 'feature_id' ? {featureIdField} : {}),
      schema: {fields: fields.sort((first, second) => first.name.localeCompare(second.name))}
    },
    textPropertiesForReview: Array.from(textPropertiesForReview).sort()
  };
}

/** Combines compatible numeric observations and rejects mixed or non-scalar values. */
function mergeColumnType(type: Column['type'], value: unknown): NonNullable<Column['type']> {
  const observed =
    typeof value === 'string'
      ? 'utf8'
      : typeof value !== 'number' || !Number.isFinite(value)
        ? 'unsupported'
        : Number.isInteger(value) && value >= -2147483648 && value <= 2147483647
          ? 'int32'
          : 'float64';
  if (!type || type === observed) return observed;
  if ([type, observed].every(kind => kind === 'int32' || kind === 'float64')) return 'float64';
  return 'unsupported';
}

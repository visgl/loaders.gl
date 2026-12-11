// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {parseArgs} from 'node:util';
import {readFileSync} from 'node:fs';

/** Installed package identity included in structured CLI results and failures. */
const CONVERTER_IDENTITY = {
  package: '@loaders.gl/tile-converter',
  version: JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
    .version as string,
  implementation: 'v5'
};
import {readFeatureSchema} from './node-feature-schema.js';
import {draftFeatureSchema} from './node-schema-draft.js';
import {TileConversionError} from '@loaders.gl/tile-converter/v5/core';
import {createNodeTilesetConversionSource, NODE_TILESET_LIMITS} from './node-source.js';
import type {NodeTileConversionOutputFormat} from './node-conversion.js';

/** Text destinations supplied by the process wrapper or a hermetic caller. */
export interface TileConverterCLIOutput {
  /** Writes a complete JSON result or help text. */
  readonly stdout: (text: string) => void;
  /** Writes a JSON error without contaminating stdout. */
  readonly stderr: (text: string) => void;
}

/** Usage for bounded metadata inspection and selected static mesh conversion. */
const HELP = `Usage: tile-converter inspect|convert|validate <input path or URL> [options]

  --draft-feature-schema       Draft a feature mapping from inline glTF or legacy B3DM metadata
  --input-format 3d-tiles|3tz|i3s|slpk  Explicit input format (default: 3d-tiles)
  --source-crs EPSG:4978     Declare ECEF for 3D Tiles/3TZ with no source CRS
  --geometric-error N        Required source error in meters for I3S to 3D Tiles
  --integrated-mesh-policy as-3d-object  Authorize I3S layer-type change
  --preserve-hierarchy        Retain a complete explicit 3D Tiles tree
  --feature-schema PATH       Local JSON class selection or explicit feature mapping (at most 64 KiB)
  --all-contents               Select every inspected 3D Tiles content placement
  --resource ID               Selected content placement; repeat for multiple selections
  --output-format 3d-tiles|3tz|slpk  Target profile (default: 3tz)
  --output PATH               New destination (required for convert, forbidden for validate)
  --max-input-bytes N          Set input/read budget (default 16 MiB, max 256 MiB for 3D Tiles/3TZ)
  --max-resources N            Lower the 1,000 content-declaration limit
  --max-documents N            Set the 3D Tiles document budget (default 32, max 256)
  --max-meshes N               Set content and primitive limits for 3D Tiles/3TZ to SLPK (default 64, max 1000)
  --max-output-bytes N         Set the output/archive budget (default: 32 MiB)
  --slpk-lod-threshold N      Explicit I3S maxScreenThresholdSQ for replacement hierarchy
  --egm2008-grid PATH         Correct ellipsoidal heights with a local EGM2008 PGM grid
  --declare-egm2008-heights   Declare already orthometric heights for 3D Tiles/3TZ to SLPK
  --omit-feature-id           Omit the feature identifier attribute in SLPK
  --no-draco                  Write raw SLPK geometry
  --generate-normals          Generate flat normals for SLPK meshes without normals
  --name NAME                 Set the SLPK layer name
  --profile                   Include elapsed conversion stage timings in JSON
  --help                      Show this help

Inspect reads metadata only, following declared .json external tilesets.
Convert/validate require explicit selections; I3S uses declared CRS and shared spatial preparation.
Validate decodes, converts and packages the selected target profile without publishing a destination.
Output defaults to a partial flat mesh collection. --preserve-hierarchy requires every declared content.
Remote archives require HTTP 206 ranges and a stable ETag or Last-Modified validator.
I3S inspect lists leaf nodes; feature-bearing conversion requires --feature-schema.
3D Tiles/3TZ hierarchy output supports 32 documents, 256 tiles and 64 meshes. SLPK hierarchy output uses the Node mesh/document budgets.
`;

/** Runs a bounded v5 operation, returning an exit code after source/output cleanup. */
export async function runTileConverterCLI(
  argumentsList: string[],
  output: TileConverterCLIOutput,
  signal?: AbortSignal
): Promise<number> {
  try {
    const {values, positionals} = parseArgs({
      args: argumentsList,
      allowPositionals: true,
      options: {
        help: {type: 'boolean'},
        profile: {type: 'boolean'},
        'egm2008-grid': {type: 'string'},
        'declare-egm2008-heights': {type: 'boolean'},
        'omit-feature-id': {type: 'boolean'},
        'no-draco': {type: 'boolean'},
        'generate-normals': {type: 'boolean'},
        name: {type: 'string'},
        'slpk-lod-threshold': {type: 'string'},
        'preserve-hierarchy': {type: 'boolean'},
        'input-format': {type: 'string', default: '3d-tiles'},
        'max-input-bytes': {type: 'string', default: String(NODE_TILESET_LIMITS.maxInputBytes)},
        'max-resources': {type: 'string', default: String(NODE_TILESET_LIMITS.maxInputResources)},
        'max-documents': {type: 'string', default: '32'},
        'source-crs': {type: 'string'},
        'max-meshes': {type: 'string'},
        'max-output-bytes': {type: 'string', default: String(32 * 1024 * 1024)},
        'output-format': {type: 'string', default: '3tz'},
        output: {type: 'string'},
        resource: {type: 'string', multiple: true},
        'all-contents': {type: 'boolean'},
        'draft-feature-schema': {type: 'boolean'},
        'feature-schema': {type: 'string'},
        'geometric-error': {type: 'string'},
        'integrated-mesh-policy': {type: 'string'}
      }
    });
    if (values.help || !argumentsList.length) {
      output.stdout(
        `@loaders.gl/tile-converter ${CONVERTER_IDENTITY.version} (implementation: v5)\n${HELP}`
      );
      return 0;
    }
    if (
      positionals.length !== 2 ||
      !['inspect', 'convert', 'validate'].includes(positionals[0]) ||
      !['3d-tiles', '3tz', 'i3s', 'slpk'].includes(values['input-format'])
    )
      throw new TileConversionError(
        'CLI_USAGE_ERROR',
        'Use inspect, convert or validate with one input and --input-format 3d-tiles, 3tz, i3s or slpk'
      );
    const format = values['input-format'] as '3d-tiles' | '3tz' | 'i3s' | 'slpk';
    const operation = positionals[0];
    const sourceOptions = {
      input: positionals[1],
      format,
      signal,
      maxInputBytes: parseLimit(values['max-input-bytes']),
      maxInputResources: parseLimit(values['max-resources']),
      maxTilesetDocuments: parseLimit(values['max-documents']),
      inspectNestedTilesets: true
    };
    if (
      (values.name !== undefined ||
        values['no-draco'] ||
        values['omit-feature-id'] ||
        values['generate-normals']) &&
      (operation === 'inspect' || values['output-format'] !== 'slpk')
    ) {
      throw new TileConversionError(
        'CLI_USAGE_ERROR',
        '--name, --no-draco, --omit-feature-id and --generate-normals require SLPK output'
      );
    }
    if (
      values['draft-feature-schema'] &&
      (operation !== 'inspect' || format === 'i3s' || format === 'slpk')
    )
      throw new TileConversionError(
        'CLI_USAGE_ERROR',
        '--draft-feature-schema requires 3D Tiles or 3TZ inspect'
      );
    if (operation !== 'inspect') {
      if (
        Boolean(values.resource?.length) === Boolean(values['all-contents']) ||
        (values['all-contents'] && (format === 'i3s' || format === 'slpk')) ||
        !['3d-tiles', '3tz', 'slpk'].includes(values['output-format']) ||
        (operation === 'convert' ? !values.output : values.output !== undefined)
      )
        throw new TileConversionError(
          'CLI_USAGE_ERROR',
          'Convert/validate require --resource or --all-contents (3D Tiles inputs only) and a supported --output-format; only convert requires --output'
        );
      if (
        values['integrated-mesh-policy'] !== undefined &&
        values['integrated-mesh-policy'] !== 'as-3d-object'
      )
        throw new TileConversionError(
          'CLI_USAGE_ERROR',
          'Use --integrated-mesh-policy as-3d-object'
        );
      const features =
        values['feature-schema'] === undefined
          ? undefined
          : await readFeatureSchema(
              values['feature-schema'],
              format === 'i3s' || format === 'slpk',
              signal
            );
      const {convertNodeTileset} = await import('./node-conversion.js');
      const report = await convertNodeTileset({
        ...sourceOptions,
        ...features,
        resourceIds: values.resource ?? [],
        allContents: values['all-contents'],
        profile: values.profile,
        sourceCrs: values['source-crs'],
        egm2008Grid: values['egm2008-grid'],
        declareEgm2008Heights: values['declare-egm2008-heights'],
        omitFeatureIdAttribute: values['omit-feature-id'],
        name: values.name,
        draco: values['no-draco'] ? false : undefined,
        generateNormals: values['generate-normals'],
        slpkLodThreshold:
          values['slpk-lod-threshold'] === undefined
            ? undefined
            : parseGeometricError(values['slpk-lod-threshold']),
        preserveHierarchy: values['preserve-hierarchy'],
        outputFormat: values['output-format'] as NodeTileConversionOutputFormat,
        output: values.output,
        maxMeshes:
          values['max-meshes'] === undefined ? undefined : parseLimit(values['max-meshes']),
        maxOutputBytes: parseLimit(values['max-output-bytes']),
        geometricError:
          values['geometric-error'] === undefined
            ? undefined
            : parseGeometricError(values['geometric-error']),
        integratedMeshPolicy: values['integrated-mesh-policy'] as 'as-3d-object' | undefined
      });
      output.stdout(
        `${JSON.stringify({converter: CONVERTER_IDENTITY, operation, input: positionals[1], inputFormat: format, outputFormat: values['output-format'], ...(values.output ? {output: values.output} : {}), report}, null, 2)}\n`
      );
      return 0;
    }
    if (
      values['egm2008-grid'] !== undefined ||
      values['declare-egm2008-heights'] !== undefined ||
      values['source-crs'] !== undefined ||
      values.profile !== undefined ||
      values['feature-schema'] !== undefined ||
      values['slpk-lod-threshold'] !== undefined ||
      values['preserve-hierarchy'] !== undefined ||
      values['geometric-error'] !== undefined ||
      values['integrated-mesh-policy'] !== undefined ||
      values.resource ||
      values['all-contents'] ||
      values.output ||
      values['output-format'] !== '3tz' ||
      values['max-meshes'] !== undefined ||
      values['max-output-bytes'] !== String(32 * 1024 * 1024)
    )
      throw new TileConversionError(
        'CLI_USAGE_ERROR',
        'Inspect does not accept conversion/output options'
      );
    if (values['draft-feature-schema'] && (format === '3d-tiles' || format === '3tz')) {
      const source = await createNodeTilesetConversionSource({...sourceOptions, format});
      try {
        const inspection = await source.inspect(signal);
        const draft = await draftFeatureSchema(source, inspection, signal);
        output.stdout(
          `${JSON.stringify({converter: CONVERTER_IDENTITY, operation, input: positionals[1], inputFormat: format, ...inspection, ...draft}, null, 2)}\n`
        );
        return 0;
      } finally {
        await source.close();
      }
    }
    const source =
      format === 'i3s' || format === 'slpk'
        ? await (await import('./node-i3s-source.js')).createNodeI3SConversionSource({
            ...sourceOptions,
            format
          })
        : await createNodeTilesetConversionSource({...sourceOptions, format});
    const inspection = await source.inspect(signal).finally(() => source.close());
    output.stdout(
      `${JSON.stringify({converter: CONVERTER_IDENTITY, operation: 'inspect', input: positionals[1], inputFormat: format, ...inspection}, null, 2)}\n`
    );
    return 0;
  } catch (error) {
    output.stderr(
      `${JSON.stringify({
        converter: CONVERTER_IDENTITY,
        code: error instanceof Error && 'code' in error ? error.code : 'CONVERSION_FAILED',
        message: error instanceof Error ? error.message : String(error),
        diagnostics: error instanceof TileConversionError ? error.diagnostics : []
      })}\n`
    );
    return 1;
  }
}

/** Parses a positive decimal byte/count limit without accepting fractional or infinite values. */
function parseLimit(value: string): number {
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw new TileConversionError(
      'CLI_USAGE_ERROR',
      'Limits must be positive safe decimal integers'
    );
  return Number(value);
}

/** Parses an explicit metric source error without inferring I3S screen-size semantics. */
function parseGeometricError(value: string): number {
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) || !Number.isFinite(Number(value)))
    throw new TileConversionError(
      'CLI_USAGE_ERROR',
      'Geometric error must be a finite nonnegative number in meters'
    );
  return Number(value);
}

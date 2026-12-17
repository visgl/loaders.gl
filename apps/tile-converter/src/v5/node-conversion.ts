// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  createTilesetSpatialReference,
  type TilesetSpatialReference
} from '@loaders.gl/tiles-3d/spatial';
import {openAsBlob} from 'node:fs';
import {tmpdir} from 'node:os';
import {mkdir, open, rm, link, mkdtemp} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {convertTileset, TileConversionError} from '@loaders.gl/tile-converter/v5/core';
import type {BoundedMemoryTileConversionSink} from './browser-sink.js';
import type {
  BrowserTileConversionFile,
  BrowserTilesetConversionInspection,
  TileConversionReport
} from '@loaders.gl/tile-converter/v5/core';
import {
  createSelectedMeshConversionSource,
  measureMeshBytes,
  SELECTED_MESH_LIMITS,
  createMeshConversionCodec,
  createI3SMeshConversionCodec,
  createMeshTilesetSink,
  createMeshHierarchyTilesetSink,
  createI3SMeshSink,
  encodeTileConversionArchiveInBatches
} from '@loaders.gl/tile-converter/v5/adapters';
import type {
  I3SMeshSourceFeatureOptions,
  MeshSourceFeatureOptions,
  MeshSourceSchemaOptions
} from '@loaders.gl/tile-converter/v5/adapters';
import {createNodeTilesetConversionSource} from './node-source.js';
import {prepareMeshHierarchy, type MeshHierarchyLimits} from './mesh-hierarchy.js';
import {createNodeI3SConversionSource} from './node-i3s-source.js';
import type {NodeTilesetConversionSourceOptions} from './node-source.js';

/** Explicit targets for the initial bounded Node mesh profile. */
export type NodeTileConversionOutputFormat = '3d-tiles' | '3tz' | 'slpk';

/** Selected static mesh conversion with application-owned Node output. */
export interface NodeTileConversionOptions
  extends Omit<NodeTilesetConversionSourceOptions, 'format'> {
  /** Include portable stages and Node setup/output elapsed milliseconds in the report. */
  readonly profile?: boolean;
  /** Declares a native ECEF frame when 3D Tiles/3TZ has no source CRS. */
  readonly sourceCrs?: string;
  /** Omit the feature identifier attribute from SLPK output. */
  readonly omitFeatureIdAttribute?: boolean;
  /** Declare already orthometric input heights as EGM2008 in 3D Tiles/3TZ to SLPK output. */
  readonly declareEgm2008Heights?: boolean;
  /** Local GeographicLib EGM2008 PGM grid used to correct ellipsoidal input heights. */
  readonly egm2008Grid?: string;
  /** Name of the authored SLPK scene layer. */
  readonly name?: string;
  /** Set to false to write raw SLPK geometry. */
  readonly draco?: boolean;
  /** Generate flat normals for SLPK meshes without a source normal stream. */
  readonly generateNormals?: boolean;
  /** Explicit 3D Tiles, I3S layer or indexed archive source. */
  readonly format?: '3d-tiles' | '3tz' | 'i3s' | 'slpk';
  /** Explicit I3S attribute mapping, also supplied by the CLI feature-schema file. */
  readonly i3sFeatures?: I3SMeshSourceFeatureOptions;
  /** Required metric source error for I3S to 3D Tiles; no screen-size inference. */
  readonly geometricError?: number;
  /** Retain a complete explicit 3D Tiles tree, including inspected external documents in 3D Tiles/3TZ output. */
  readonly preserveHierarchy?: boolean;
  /** Explicit I3S maxScreenThresholdSQ for replacement hierarchy output. */
  readonly slpkLodThreshold?: number;
  /** Authorizes IntegratedMesh to 3DObject output with a reported semantic warning. */
  readonly integratedMeshPolicy?: 'as-3d-object';
  /** Maximum content and primitive placements for 3D Tiles/3TZ to SLPK (default 64, max 1000). */
  readonly maxMeshes?: number;
  /** Inspected content placement identifiers. */
  readonly resourceIds: readonly string[];
  /** Select every inspected 3D Tiles placement. Supply an empty resourceIds array. */
  readonly allContents?: boolean;
  /** Feature mapping or a class selection for deriving the inline glTF schema. */
  readonly features?: MeshSourceFeatureOptions | MeshSourceSchemaOptions;
  /** Target mesh profile, independent of output filename. */
  readonly outputFormat: NodeTileConversionOutputFormat;
  /** New destination path; omitted for profile validation without publishing a destination. */
  readonly output?: string;
  /** Maximum combined resource bytes and, separately, archive bytes. Directory output is capped at 32 MiB. */
  readonly maxOutputBytes?: number;
}

/** Runs the qualified browser mesh codecs with confined Node input and optional output. */
export async function convertNodeTileset(
  options: NodeTileConversionOptions
): Promise<TileConversionReport> {
  options.signal?.throwIfAborted();
  const directory =
    options.outputFormat === '3tz' || options.outputFormat === 'slpk'
      ? await mkdtemp(join(tmpdir(), 'tile-converter-resources-'))
      : undefined;
  try {
    return await convertNodeTilesetWithStorage(options, directory);
  } finally {
    if (directory) await rm(directory, {recursive: true, force: true});
  }
}

/** Converts and packages resources while the optional staging directory is alive. */
async function convertNodeTilesetWithStorage(
  options: NodeTileConversionOptions,
  directory?: string
): Promise<TileConversionReport> {
  const started = options.profile ? performance.now() : 0;
  let setupMilliseconds = 0;
  const signal = options.signal ?? new AbortController().signal;
  const maxOutputBytes = options.maxOutputBytes ?? SELECTED_MESH_LIMITS.maxOutputBytes;
  if (
    !['3d-tiles', '3tz', 'slpk'].includes(options.outputFormat) ||
    !Number.isSafeInteger(maxOutputBytes) ||
    maxOutputBytes < 1 ||
    (!directory && maxOutputBytes > SELECTED_MESH_LIMITS.maxOutputBytes)
  )
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'Select a supported output profile and a positive safe integer output budget (at most 32 MiB for directory output)'
    );
  const i3s = options.format === 'i3s' || options.format === 'slpk';
  if (options.sourceCrs !== undefined && (i3s || options.sourceCrs !== 'EPSG:4978')) {
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'sourceCrs supports EPSG:4978 for 3D Tiles/3TZ input'
    );
  }
  if (options.generateNormals && options.outputFormat !== 'slpk')
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'generateNormals requires SLPK output'
    );
  const maxMeshes = options.maxMeshes ?? SELECTED_MESH_LIMITS.maxMeshResources;
  if (
    options.maxMeshes !== undefined &&
    (i3s ||
      options.outputFormat !== 'slpk' ||
      !Number.isSafeInteger(maxMeshes) ||
      maxMeshes < 1 ||
      maxMeshes > 1000)
  )
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'maxMeshes requires 3D Tiles/3TZ to SLPK conversion and an integer from 1 to 1000'
    );

  if (
    (options.declareEgm2008Heights || options.egm2008Grid !== undefined) &&
    (i3s || options.outputFormat !== 'slpk')
  )
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'EGM2008 height options require 3D Tiles/3TZ to SLPK conversion'
    );
  if (options.declareEgm2008Heights && options.egm2008Grid !== undefined)
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'Choose either existing EGM2008 heights or an EGM2008 grid'
    );
  const egm2008Geoid =
    options.egm2008Grid === undefined
      ? undefined
      : await loadEgm2008Grid(options.egm2008Grid, signal);
  if (options.allContents && (i3s || options.resourceIds.length)) {
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'allContents requires 3D Tiles input and no explicit resource IDs'
    );
  }
  if (
    (options.preserveHierarchy !== undefined && typeof options.preserveHierarchy !== 'boolean') ||
    (options.preserveHierarchy && i3s) ||
    (options.preserveHierarchy &&
      options.outputFormat === 'slpk' &&
      options.slpkLodThreshold === undefined) ||
    (options.slpkLodThreshold !== undefined &&
      (!options.preserveHierarchy ||
        options.outputFormat !== 'slpk' ||
        !Number.isFinite(options.slpkLodThreshold) ||
        options.slpkLodThreshold <= 0))
  )
    throw new TileConversionError(
      'MESH_HIERARCHY_UNSUPPORTED',
      'Hierarchy preservation requires 3D Tiles/3TZ input; SLPK requires a positive explicit LOD threshold'
    );
  if (
    i3s &&
    ((options.outputFormat !== 'slpk' && options.geometricError === undefined) ||
      (options.geometricError !== undefined &&
        (typeof options.geometricError !== 'number' ||
          !Number.isFinite(options.geometricError) ||
          options.geometricError < 0)))
  )
    throw new TileConversionError(
      'MESH_GEOMETRIC_ERROR_INVALID',
      'I3S to 3D Tiles requires an explicit nonnegative geometric error in meters'
    );
  if (
    i3s
      ? options.features !== undefined
      : options.i3sFeatures !== undefined ||
        options.integratedMeshPolicy !== undefined ||
        options.geometricError !== undefined
  )
    throw new TileConversionError(
      'INVALID_NODE_CONVERSION_OPTIONS',
      'Feature and layer policies must match the selected input format'
    );
  const sourceOptions = {
    ...options,
    signal,
    inspectNestedTilesets: true,
    maxTilesetDocuments: options.maxTilesetDocuments ?? SELECTED_MESH_LIMITS.maxTilesetDocuments
  };
  const rawSource = i3s
    ? await createNodeI3SConversionSource({
        ...sourceOptions,
        format: options.format as 'i3s' | 'slpk'
      })
    : await createNodeTilesetConversionSource({
        ...sourceOptions,
        format: options.format as '3d-tiles' | '3tz' | undefined
      });
  let files: readonly BrowserTileConversionFile[];
  let report: TileConversionReport;
  try {
    const inspection = await rawSource.inspect(signal);
    /** Resolve selections in inspection order while retaining placement identity. */
    const resourceIds = options.allContents
      ? (inspection as BrowserTilesetConversionInspection).resources.map(
          resource => resource.resourceId
        )
      : options.resourceIds;
    /** Caller-authorized ECEF fallback shared by hierarchy validation, decoding and sinks. */
    const sourceSpatialReference =
      options.sourceCrs === 'EPSG:4978'
        ? createTilesetSpatialReference({
            sourceCrs: 'EPSG:4978',
            provenance: 'caller-override',
            coordinateFrame: 'geocentric',
            axisOrder: 'xyz',
            heightReference: 'ellipsoidal'
          })
        : undefined;
    const slpkHierarchyLimits =
      options.slpkLodThreshold === undefined
        ? undefined
        : {
            maxMeshes,
            maxTiles: Math.max(256, maxMeshes * 4),
            maxDocuments: sourceOptions.maxTilesetDocuments
          };
    const slpkHierarchy =
      options.slpkLodThreshold === undefined || !slpkHierarchyLimits
        ? undefined
        : {
            parents: prepareSlpkHierarchy(
              inspection as BrowserTilesetConversionInspection,
              resourceIds,
              slpkHierarchyLimits,
              sourceSpatialReference
            ),
            lodThreshold: options.slpkLodThreshold
          };
    await import('@loaders.gl/core/polyfills');
    const {getDracoLibraryOptions} = await import('@loaders.gl/scene/api');
    const dracoLibraryOptions = getDracoLibraryOptions({
      decoderProfile: 'full',
      useLocalLibraries: true
    });
    const selection =
      'select' in rawSource
        ? {
            ...(await rawSource.select(
              inspection as Awaited<ReturnType<typeof rawSource.inspect>>,
              resourceIds,
              dracoLibraryOptions,
              options.i3sFeatures
            )),
            geometricError: (options.geometricError ?? 0) + SELECTED_MESH_LIMITS.maxPositionError
          }
        : await createSelectedMeshConversionSource(
            inspection as Awaited<ReturnType<typeof rawSource.inspect>>,
            {
              resourceIds,
              preserveHierarchy: options.preserveHierarchy,
              maxMeshes: options.maxMeshes,
              slpkHierarchyLimits,
              sourceSpatialReference,
              allowAdditiveNonLeaves: options.outputFormat === 'slpk',
              features: options.features,
              signal,
              source: rawSource,
              fetcher: rawSource.fetcher,
              dracoLibraryOptions,
              maxInputBytes: options.maxInputBytes
            }
          );
    const {source, spatialContext, geometricError} = selection;
    setupMilliseconds = options.profile ? performance.now() - started : 0;
    const common = {
      profile: options.profile,
      source,
      signal,
      measureInputBytes: measureMeshBytes,
      maxInputBytes: options.maxInputBytes ?? SELECTED_MESH_LIMITS.maxInputBytes,
      maxOutputBytes,
      maxInputResources: maxMeshes,
      maxOutputResources: maxMeshes
    };
    const codecOptions = {
      spatialContext,
      autoOrigin: i3s,
      integratedMeshPolicy: options.integratedMeshPolicy,
      dracoLibraryOptions,
      maxPositionError: SELECTED_MESH_LIMITS.maxPositionError
    };
    const resourceSink = directory
      ? createNodeArchiveResourceSink(directory, maxOutputBytes)
      : undefined;
    const maxResourceBytes = Math.min(maxOutputBytes, SELECTED_MESH_LIMITS.maxOutputBytes);
    if (options.outputFormat === 'slpk') {
      const sink = createI3SMeshSink({
        hierarchy: slpkHierarchy,
        shareSourceObjectIds: true,
        maxTotalBytes: maxOutputBytes,
        resourceSink,
        maxMeshes,
        maxResourceBytes
      });
      report = await convertTileset({
        ...common,
        sink,
        codec: createI3SMeshConversionCodec({
          ...codecOptions,
          shareSourceObjectIds: true,
          omitFeatureIdAttribute: options.omitFeatureIdAttribute,
          declareEgm2008Heights: options.declareEgm2008Heights,
          egm2008Geoid,
          name: options.name,
          draco: options.draco,
          generateNormals: options.generateNormals,
          maxResourceBytes
        }),
        measureOutputBytes: resource =>
          Object.values(resource.files).reduce((total, bytes) => total + bytes.byteLength, 0)
      });
      files = sink.getFiles();
    } else {
      const sink = options.preserveHierarchy
        ? createMeshHierarchyTilesetSink({
            inspection: inspection as BrowserTilesetConversionInspection,
            sourceSpatialReference,
            resourceIds,
            maxTotalBytes: maxOutputBytes,
            resourceSink,
            maxPositionError: SELECTED_MESH_LIMITS.maxPositionError
          })
        : createMeshTilesetSink({
            maxTotalBytes: maxOutputBytes,
            resourceSink,
            maxMeshes: SELECTED_MESH_LIMITS.maxMeshResources,
            geometricError
          });
      report = await convertTileset({
        ...common,
        sink,
        codec: createMeshConversionCodec(codecOptions),
        measureOutputBytes: resource => resource.glb.byteLength
      });
      files = sink.getFiles();
    }
  } finally {
    await rawSource.close();
  }
  const outputStarted = options.profile ? performance.now() : 0;
  signal.throwIfAborted();
  // Validate packaging as well as content, including when no destination is requested.
  if (options.outputFormat !== '3d-tiles' && !options.output) {
    for await (const chunk of encodeTileConversionArchiveInBatches(files, {
      format: options.outputFormat,
      maxArchiveBytes: maxOutputBytes,
      signal
    }))
      void chunk;
  }
  if (options.output)
    await writeNodeTileConversionOutput(
      files,
      options.output,
      options.outputFormat,
      maxOutputBytes,
      signal
    );
  return report.timings
    ? {
        ...report,
        timings: {
          ...report.timings,
          setupMilliseconds,
          outputMilliseconds: performance.now() - outputStarted,
          totalMilliseconds: performance.now() - started
        }
      }
    : report;
}

/** Saves fixed relative resource names or an archive; existing destinations are never overwritten. */
export async function writeNodeTileConversionOutput(
  files: readonly BrowserTileConversionFile[],
  output: string,
  format: NodeTileConversionOutputFormat,
  maxOutputBytes: number,
  signal: AbortSignal
): Promise<void> {
  signal.throwIfAborted();
  if (
    !['3d-tiles', '3tz', 'slpk'].includes(format) ||
    !Number.isSafeInteger(maxOutputBytes) ||
    maxOutputBytes < 1
  )
    throw new TileConversionError(
      'INVALID_NODE_OUTPUT',
      'Output requires a supported format and positive safe byte limit'
    );
  let bytes = 0;
  const names = new Set<string>();
  for (const file of files) {
    const name = file.resourceId;
    if (
      !name ||
      name.includes('\\') ||
      name.includes('\0') ||
      name.includes(':') ||
      name.split('/').some(segment => !segment || segment === '.' || segment === '..') ||
      names.has(name)
    )
      throw new TileConversionError(
        'INVALID_NODE_OUTPUT',
        'Output names must be unique confined relative resource paths'
      );
    names.add(name);
    if (file.blob.size > maxOutputBytes - bytes)
      throw new TileConversionError(
        'OUTPUT_BYTES_LIMIT_EXCEEDED',
        'Output files exceed the byte budget'
      );
    bytes += file.blob.size;
  }
  const destination = resolve(output);
  if (format === '3d-tiles') {
    // Exclusive directory creation makes every subsequently created child application-owned.
    await mkdir(destination);
    try {
      for (const file of files) {
        signal.throwIfAborted();
        const path = join(destination, file.resourceId);
        await mkdir(dirname(path), {recursive: true});
        const handle = await open(path, 'wx');
        try {
          const reader = file.blob.stream().getReader();
          try {
            while (true) {
              signal.throwIfAborted();
              const {value, done} = await reader.read();
              if (done) break;
              await writeFileBytes(handle, value, signal);
            }
          } finally {
            await reader.cancel();
            reader.releaseLock();
          }
        } finally {
          await handle.close();
        }
      }
      signal.throwIfAborted();
    } catch (error) {
      await rm(destination, {recursive: true, force: true});
      throw error;
    }
  } else {
    const temporaryDirectory = await mkdtemp(join(dirname(destination), '.tile-converter-'));
    try {
      const path = join(temporaryDirectory, 'archive');
      const handle = await open(path, 'wx');
      try {
        for await (const chunk of encodeTileConversionArchiveInBatches(files, {
          format,
          maxArchiveBytes: maxOutputBytes,
          signal
        }))
          await writeFileBytes(handle, chunk, signal);
      } finally {
        await handle.close();
      }
      signal.throwIfAborted();
      // Same-filesystem hard link publishes a complete archive and fails if the destination exists.
      await link(path, destination);
    } finally {
      await rm(temporaryDirectory, {recursive: true, force: true});
    }
  }
}

/** Completes native typed-array writes, including partial writes and cooperative cancellation. */
async function writeFileBytes(
  handle: Awaited<ReturnType<typeof open>>,
  bytes: Uint8Array,
  signal: AbortSignal
): Promise<void> {
  let offset = 0;
  while (offset < bytes.byteLength) {
    signal.throwIfAborted();
    const result = await handle.write(
      bytes,
      offset,
      Math.min(1024 * 1024, bytes.byteLength - offset)
    );
    if (!result.bytesWritten)
      throw new TileConversionError('NODE_OUTPUT_WRITE_FAILED', 'Output write made no progress');
    offset += result.bytesWritten;
  }
}

/** Stages one encoded resource at a time in a private, caller-owned directory. */
function createNodeArchiveResourceSink(
  directory: string,
  maxTotalBytes: number
): BoundedMemoryTileConversionSink {
  const files = new Map<string, BrowserTileConversionFile>();
  let totalBytes = 0;
  let closed = false;
  return {
    getFiles() {
      return [...files.values()].sort((left, right) =>
        left.resourceId < right.resourceId ? -1 : left.resourceId > right.resourceId ? 1 : 0
      );
    },
    async write(resource, signal = new AbortController().signal) {
      signal.throwIfAborted();
      if (closed)
        throw new TileConversionError('RESOURCE_SINK_CLOSED', 'Cannot write after finalization');
      if (!resource.resourceId || files.has(resource.resourceId))
        throw new TileConversionError('INVALID_NODE_OUTPUT', 'Output resource IDs must be unique');
      const part = resource.parts.length === 1 ? resource.parts[0] : undefined;
      const binary =
        part instanceof ArrayBuffer
          ? new Uint8Array(part)
          : ArrayBuffer.isView(part)
            ? new Uint8Array(part.buffer, part.byteOffset, part.byteLength)
            : undefined;
      const data = binary ?? new Blob([...resource.parts], {type: resource.contentType});
      const size = data instanceof Uint8Array ? data.byteLength : data.size;
      if (size > maxTotalBytes - totalBytes)
        throw new TileConversionError(
          'OUTPUT_BYTES_LIMIT_EXCEEDED',
          'Output files exceed the byte budget'
        );

      // Generated filenames keep resource IDs out of filesystem path resolution.
      const path = join(directory, String(files.size));
      const handle = await open(path, 'wx');
      try {
        if (data instanceof Uint8Array) await writeFileBytes(handle, data, signal);
        else for await (const bytes of data.stream()) await writeFileBytes(handle, bytes, signal);
      } finally {
        await handle.close();
      }
      signal.throwIfAborted();
      files.set(resource.resourceId, {
        resourceId: resource.resourceId,
        blob: await openAsBlob(path, {type: resource.contentType})
      });
      totalBytes += size;
    },
    async finalize() {
      closed = true;
    },
    async abort() {
      closed = true;
      files.clear();
    }
  };
}

/** Qualifies replacement-only tiles and links each mesh to its nearest mesh ancestor. */
function prepareSlpkHierarchy(
  inspection: BrowserTilesetConversionInspection,
  resourceIds: readonly string[],
  limits: MeshHierarchyLimits,
  sourceSpatialReference?: TilesetSpatialReference
): ReadonlyMap<string, string | null> {
  const hierarchy = prepareMeshHierarchy(inspection, resourceIds, sourceSpatialReference, limits);
  if (
    hierarchy.coordinateEpoch !== undefined ||
    hierarchy.nodes.some(node => node.refine !== 'REPLACE' || node.resourceIds.length > 1)
  )
    throw new TileConversionError(
      'I3S_HIERARCHY_UNSUPPORTED',
      'SLPK hierarchy requires REPLACE tiles with at most one content and no coordinate epoch'
    );
  const parents = new Map<string, string | null>();
  const ancestors: (string | null)[] = [null];
  for (const [index, node] of hierarchy.nodes.entries()) {
    const content = node.resourceIds[0];
    const ancestor = ancestors[index];
    if (content) parents.set(content, ancestor);
    for (const child of node.children) ancestors[child] = content ?? ancestor;
  }
  return parents;
}

/** Reads a finite, local GeographicLib grid before conversion starts. */
async function loadEgm2008Grid(path: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const handle = await open(path, 'r');
  try {
    const status = await handle.stat();
    const {size} = status;
    if (!status.isFile() || !Number.isSafeInteger(size) || size < 1 || size > 128 * 1024 * 1024)
      throw new TileConversionError(
        'INVALID_EGM2008_GRID',
        'EGM2008 PGM must be a regular file between 1 byte and 128 MiB'
      );
    const data = new Uint8Array(size);
    let offset = 0;
    while (offset < size) {
      signal.throwIfAborted();
      const {bytesRead} = await handle.read(data, offset, size - offset, offset);
      if (!bytesRead)
        throw new TileConversionError(
          'INVALID_EGM2008_GRID',
          'EGM2008 PGM ended before its stated size'
        );
      offset += bytesRead;
    }
    const {parsePGM} = await import('@math.gl/earth/geoid');
    signal.throwIfAborted();
    let geoid: ReturnType<typeof parsePGM>;
    try {
      geoid = parsePGM(data, {cubic: false});
    } catch (error) {
      throw new TileConversionError(
        'INVALID_EGM2008_GRID',
        `Invalid EGM2008 PGM: ${error instanceof Error ? error.message : String(error)}`
      );
    }
    // Validate the grid's scale and raster before conversion.
    const {_width, _height, _datastart, _offset, _scale} = geoid.options;
    const rasterBytes = _width * _height * 2;
    if (
      !Number.isSafeInteger(rasterBytes) ||
      data.byteLength - _datastart !== rasterBytes ||
      !Number.isFinite(_offset) ||
      !Number.isFinite(_scale) ||
      _scale <= 0
    )
      throw new TileConversionError(
        'INVALID_EGM2008_GRID',
        'EGM2008 PGM raster or scale metadata is invalid'
      );
    return geoid;
  } finally {
    await handle.close();
  }
}

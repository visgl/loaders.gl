// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/* eslint-disable camelcase, max-statements, no-restricted-globals */
import {getLoaderLog} from '@loaders.gl/core/loader-utils';
import {
  scheduleGLTFRequest,
  type GLTFRequestContext as LoaderContext
} from '../gltf-utils/schedule-gltf-request';
import type {GLTFLoaderOptions} from '../../gltf-loader-types';
import type {GLTF} from '../types/gltf-json-schema';
import type {GLTFExternalFile, GLTFWithBuffers} from '../types/gltf-types';
import {GLB_JSON_METADATA_KEY, type GLB} from '../types/glb-types';
import type {ParseGLBOptions} from './parse-glb';

import type {ImageType, TextureLevel} from '@loaders.gl/core/schema';
import {parseJSON, sliceArrayBuffer, parseFromContext} from '@loaders.gl/core/loader-utils';
import {getBinaryImageMetadata} from '@loaders.gl/images/api';
import {ImageLoader} from '@loaders.gl/images/image';
import {BasisLoader} from '@loaders.gl/images/basis';

import {assert} from '../utils/assert';
import {isGLB, parseGLBSync} from './parse-glb';
import {parseGLBBufferViewsInBatches} from './parse-glb-buffer-views';
import {canonicalizeUrl, resolveUrl} from '../gltf-utils/resolve-url';
import {findGLTFFileIndex, resolveGLTFFile} from '../gltf-utils/resolve-gltf-file';
import {getTypedArrayForBufferView} from '../gltf-utils/get-typed-array';
import {preprocessExtensions, decodeExtensions} from '../api/gltf-extensions';
import {getDDSLoader} from '../extensions/MSFT_texture_dds';
import {normalizeGLTFV1WithDeferredBuffers} from '../api/normalize-gltf-v1';
import {repackWebGPUVertexAttributes} from '../api/repack-webgpu-vertex-attributes';

/**  */
export type ParseGLTFOptions = ParseGLBOptions & {
  /** Best-effort glTF 1 conversion; strict rejects reported unsupported features. @default true */
  normalize?: boolean | 'best-effort' | 'strict';
  loadImages?: boolean;
  /** Maximum requested edge length in pixels for PNG and JPEG bitmap decoding. */
  maxTextureDimension?: number;
  /** Decode GLB v2 or v3 images when their complete bufferViews arrive in a response. @default false */
  streamGLB?: boolean;
  /** Load encoded KHR_audio_emitter clips independently of loadBuffers, without playback. @default true */
  loadAudio?: boolean;
  /** Load linked and embedded buffers; required for meshopt decompression. @default true */
  loadBuffers?: boolean;
  /** @internal Restrict linked-buffer loading after the glTF JSON is available. */
  loadBufferIndices?: number[] | ((json: GLTF) => number[]);
  /** @internal Restrict meshopt decompression to selected buffer views. */
  decompressBufferViewIndices?: number[] | ((json: GLTF) => number[]);
  /** Resolve draft glTF 2.1 `files` entries. */
  loadFiles?: boolean;
  /** Recursively parse draft glTF 2.1 external assets referenced by nodes. */
  loadExternalAssets?: boolean;
  /** Decompress Draco, `EXT_meshopt_compression`, and `KHR_meshopt_compression` data. @default true */
  decompressMeshes?: boolean;
  /** Widen three-component 8- and 16-bit mesh attributes to WebGPU-bindable floats. @default true */
  repackWebGPUVertexAttributes?: boolean;
  /** Interpret missing metadata in legacy SPZ2 Gaussian primitives using this assumed color space. */
  legacyGaussianSplatColorSpace?: 'srgb_rec709_display' | 'lin_rec709_display';
  /** Optional decoder for embedded SPZ2 Gaussian payloads; bytes are explicitly in LUF coordinates. */
  splatDecoder?: (
    data: ArrayBuffer,
    options: {sourceCoordinateSystem: 'LUF'; targetCoordinateSystem?: string; signal?: AbortSignal}
  ) => unknown | Promise<unknown>;
  excludeExtensions?: string[];
};

/**
 * Creates options for parsing an image referenced by a glTF asset.
 * Preserves automatic Basis format selection until the worker can inspect the source codec.
 * @param options - glTF loader options.
 * @param mimeType - MIME type declared by the glTF image.
 * @returns Loader options for the referenced image.
 */
export function getGLTFImageOptions(
  options: GLTFLoaderOptions,
  mimeType?: string
): GLTFLoaderOptions {
  const basisOptions = options.basis;
  return {
    ...options,
    core: {...options.core, mimeType},
    // glTF stores straight alpha and defines color encoding by texture usage.
    imagebitmap: {
      ...options.imagebitmap,
      premultiplyAlpha: options.imagebitmap?.premultiplyAlpha ?? 'none',
      colorSpaceConversion: options.imagebitmap?.colorSpaceConversion ?? 'none'
    },
    basis: {...basisOptions, format: basisOptions?.format || 'auto'}
  };
}

/** Check if an array buffer appears to contain GLTF data */
export function isGLTF(arrayBuffer: ArrayBuffer, options?: ParseGLTFOptions): boolean {
  const byteOffset = 0;
  return isGLB(arrayBuffer, byteOffset, options);
}

export async function parseGLTF(
  gltf: GLTFWithBuffers,
  arrayBufferOrString,
  byteOffset = 0,
  options: GLTFLoaderOptions,
  context: LoaderContext
): Promise<GLTFWithBuffers> {
  return await parseGLTFWithExternalAssets(gltf, arrayBufferOrString, byteOffset, options, context);
}

/** Reads a GLB v2 or v3 response and schedules images from completed Arrow view rows. */
export async function parseGLTFResponse(
  body: ReadableStream<Uint8Array>,
  options: GLTFLoaderOptions,
  context: LoaderContext
): Promise<GLTFWithBuffers> {
  const input = readResponseBytes(body, options.signal ?? context?.signal);
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  const prefix = new Uint8Array(8);
  let prefixLength = 0;

  /** Records received bytes for the ordinary final GLTFWithBuffers result. */
  function recordChunk(chunk: Uint8Array): void {
    chunks.push(chunk);
    byteLength += chunk.byteLength;
  }

  /** Supplies the sniffed prefix and then captures bytes as the GLB parser reads them. */
  async function* replayAndRecord(): AsyncIterable<Uint8Array> {
    yield* chunks;
    for await (const chunk of input) {
      recordChunk(chunk);
      yield chunk;
    }
  }

  try {
    while (prefixLength < prefix.length) {
      const next = await input.next();
      if (next.done) {
        break;
      }
      recordChunk(next.value);
      const bytes = next.value.subarray(0, prefix.length - prefixLength);
      prefix.set(bytes, prefixLength);
      prefixLength += bytes.byteLength;
    }

    const header = new DataView(prefix.buffer);
    const version = header.getUint32(4, true);
    const streamGLB =
      prefixLength === 8 &&
      header.getUint32(0, true) === 0x46546c67 &&
      (version === 2 || version === 3);
    const gltf = {} as GLTFWithBuffers;
    const earlyImages = streamGLB
      ? await loadStreamingImages(gltf, replayAndRecord(), options, context)
      : undefined;

    if (!streamGLB) {
      for await (const chunk of input) {
        recordChunk(chunk);
      }
    }

    const original = new Uint8Array(byteLength);
    let offset = 0;
    for (const chunk of chunks) {
      original.set(chunk, offset);
      offset += chunk.byteLength;
    }
    chunks.length = 0;
    return await parseGLTFWithExternalAssets(
      gltf,
      original.buffer,
      0,
      options,
      context,
      undefined,
      earlyImages
    );
  } finally {
    await input.return(undefined);
  }
}

/** Reads a response with backpressure and releases the stream on completion or cancellation. */
async function* readResponseBytes(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal
): AsyncGenerator<Uint8Array> {
  signal?.throwIfAborted();
  const reader = body.getReader();
  /** Cancels a pending response read when the caller aborts. */
  const cancel = () => {
    void reader.cancel(signal?.reason).catch(() => {});
  };
  signal?.addEventListener('abort', cancel, {once: true});
  let finished = false;
  try {
    while (true) {
      const {done, value} = await reader.read();
      signal?.throwIfAborted();
      if (done) {
        finished = true;
        return;
      }
      yield value;
    }
  } finally {
    signal?.removeEventListener('abort', cancel);
    if (!finished) {
      await reader.cancel().catch(() => {});
    }
    reader.releaseLock();
  }
}

/** Starts URI images after JSON and embedded images as soon as their byte ranges are available. */
async function loadStreamingImages(
  gltf: GLTFWithBuffers,
  input: AsyncIterable<Uint8Array>,
  options: GLTFLoaderOptions,
  context: LoaderContext
): Promise<Map<number, Promise<void>>> {
  const earlyImages = new Map<number, Promise<void>>();
  const imagesByView = new Map<number, number[]>();

  for await (const batch of parseGLBBufferViewsInBatches(
    input,
    0,
    options.signal ?? context?.signal
  )) {
    if (batch.numRows === 0) {
      const json = batch.schema.metadata.get(GLB_JSON_METADATA_KEY);
      if (json === undefined) {
        throw new Error('GLB stream is missing its JSON manifest.');
      }
      gltf.json = parseJSON(json);
      gltf.buffers = new Array(gltf.json.buffers?.length ?? 0).fill(null);
      await preprocessExtensions(gltf, options, context);

      for (const index of getReferencesImageIndices(gltf)) {
        const image = gltf.json.images?.[index];
        if (image?.bufferView !== undefined) {
          const indices = imagesByView.get(image.bufferView) || [];
          indices.push(index);
          imagesByView.set(image.bufferView, indices);
        } else if (image?.uri) {
          startImage(earlyImages, gltf, index, options, context);
        }
      }
      continue;
    }

    const viewIndices = batch.getChild('bufferViewIndex')!;
    const data = batch.getChild('data')!;
    for (let row = 0; row < batch.numRows; row++) {
      const viewIndex = viewIndices.get(row)!;
      for (const imageIndex of imagesByView.get(viewIndex) || []) {
        startImage(earlyImages, gltf, imageIndex, options, context, data.get(row)!);
      }
      imagesByView.delete(viewIndex);
    }
  }

  return earlyImages;
}

/** Start one decode. Observe early failures until loadImages joins the original promises. */
function startImage(
  tasks: Map<number, Promise<void>>,
  gltf: GLTFWithBuffers,
  index: number,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  bytes?: Uint8Array
): void {
  const task = loadImage(gltf, gltf.json.images![index], index, options, context, bytes);
  tasks.set(index, task);
  void task.catch(() => {});
}

/** Parse glTF data while carrying recursion state through nested external assets. */
async function parseGLTFWithExternalAssets(
  gltf: GLTFWithBuffers,
  arrayBufferOrString,
  byteOffset: number,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  externalAssetLoadState?: ExternalAssetLoadState,
  earlyImages?: Map<number, Promise<void>>
): Promise<GLTFWithBuffers> {
  const signal = options.signal ?? context?.signal;
  signal?.throwIfAborted();
  parseGLTFContainerSync(gltf, arrayBufferOrString, byteOffset, options, earlyImages !== undefined);

  const finishNormalization = normalizeGLTFV1WithDeferredBuffers(gltf, {
    normalize: options?.gltf?.normalize,
    log: getLoaderLog(options)
  });

  if (!earlyImages) {
    await preprocessExtensions(gltf, options, context);
    if (options.gltf?.loadImages) {
      earlyImages = new Map();
      for (const index of getReferencesImageIndices(gltf)) {
        const image = gltf.json.images?.[index];
        if (image?.uri && image.bufferView === undefined) {
          startImage(earlyImages, gltf, index, options, context);
        }
      }
    }
  }

  // Load linked buffers asynchronously and decodes base64 buffers in parallel
  if (options?.gltf?.loadBuffers && gltf.json.buffers) {
    await loadBuffers(gltf, options, context, options.gltf.loadBufferIndices);
  }
  signal?.throwIfAborted();
  finishNormalization();

  if (options?.gltf?.loadFiles && gltf.json.files) {
    await loadFiles(gltf, options, context);
  }

  if (options?.gltf?.loadExternalAssets && gltf.json.externalAssets) {
    await loadExternalAssets(gltf, options, context, externalAssetLoadState);
  }

  // loadImages and decodeExtensions should not be running in parallel, because
  // decodeExtensions uses data from images taken during the loadImages call.
  if (options?.gltf?.loadImages) {
    await loadImages(gltf, options, context, earlyImages);
  }

  signal?.throwIfAborted();
  await decodeExtensions(gltf, options, context);
  signal?.throwIfAborted();

  if (options.gltf?.loadBuffers && options.gltf.repackWebGPUVertexAttributes !== false) {
    repackWebGPUVertexAttributes(gltf);
  }
  return gltf;
}

/**
 *
 * @param gltf
 * @param data - can be ArrayBuffer (GLB), ArrayBuffer (Binary JSON), String (JSON), or Object (parsed JSON)
 * @param byteOffset
 * @param options
 */
function parseGLTFContainerSync(
  gltf,
  data,
  byteOffset,
  options: GLTFLoaderOptions,
  usePreparedJSON = false
) {
  // Initialize gltf container
  if (options.core?.baseUrl) {
    gltf.baseUri = options.core?.baseUrl;
  }

  // If data is binary and starting with magic bytes, assume binary JSON text, convert to string
  if (data instanceof ArrayBuffer && !isGLB(data, byteOffset, options.glb)) {
    const textDecoder = new TextDecoder();
    data = textDecoder.decode(data);
  }

  if (typeof data === 'string') {
    // If string, try to parse as JSON
    gltf.json = parseJSON(data);
  } else if (data instanceof ArrayBuffer) {
    // If still ArrayBuffer, parse as GLB container
    const glb: GLB = {} as GLB;
    byteOffset = parseGLBSync(
      glb,
      data,
      byteOffset,
      options.glb,
      usePreparedJSON ? () => {} : undefined
    );

    assert(glb.type === 'glTF', `Invalid GLB magic string ${glb.type}`);

    gltf._glb = glb;
    if (usePreparedJSON) {
      glb.json = gltf.json;
    } else {
      gltf.json = glb.json;
    }
  } else if (data && typeof data === 'object') {
    // Callers that already decoded JSON can retain the parsed object. This avoids a second
    // serialization/parsing pass while preserving the normal extension and external-asset flow.
    gltf.json = data;
  } else {
    assert(false, 'GLTF: must be ArrayBuffer, string, or parsed JSON object');
  }

  // Populate buffers
  // Create an external buffers array to hold binary data
  const buffers = gltf.json.buffers || [];
  const bufferDefinitions = Array.isArray(buffers) ? buffers : [];
  const bufferIds = Array.isArray(buffers) ? [] : Object.keys(buffers);
  gltf.buffers = new Array(Array.isArray(buffers) ? buffers.length : bufferIds.length).fill(null);

  // Resolve GLB chunks into the parallel buffers array.
  if (gltf._glb) {
    const {binChunks} = gltf._glb;

    for (let bufferIndex = 0; bufferIndex < bufferDefinitions.length; bufferIndex++) {
      const buffer = bufferDefinitions[bufferIndex];
      if (buffer.chunk === undefined) {
        continue;
      }

      assert(gltf._glb.version === 3, 'glTF buffer.chunk requires a GLB v3 container.');
      assert(
        buffer.uri === undefined,
        `glTF buffer ${bufferIndex} cannot define both uri and chunk.`
      );
      const binChunk = binChunks.find(chunk => chunk.chunkIndex === buffer.chunk);
      assert(
        binChunk,
        `glTF buffer ${bufferIndex} references missing GLB BIN chunk ${buffer.chunk}.`
      );
      assert(
        buffer.byteLength <= binChunk.byteLength,
        `glTF buffer ${bufferIndex} is larger than GLB BIN chunk ${buffer.chunk}.`
      );
      gltf.buffers[bufferIndex] = {
        arrayBuffer: binChunk.arrayBuffer,
        byteOffset: binChunk.byteOffset,
        byteLength: buffer.byteLength
      };
    }

    const uriLessBufferIndices = bufferDefinitions
      .map((buffer, bufferIndex) => (buffer.uri === undefined ? bufferIndex : -1))
      .filter(bufferIndex => bufferIndex !== -1);
    const implicitBinChunk = binChunks.find(chunk => chunk.chunkIndex === 1);
    const usesLegacyImplicitBuffer =
      gltf._glb.version < 3 ||
      (gltf._glb.jsonChunkIndex === 0 &&
        bufferDefinitions[0]?.chunk === undefined &&
        uriLessBufferIndices.length === 1 &&
        uriLessBufferIndices[0] === 0 &&
        Boolean(implicitBinChunk));
    const legacyImplicitBinChunk = gltf._glb.version < 3 ? binChunks[0] : implicitBinChunk;
    // glTF 1 dictionaries have no required key order. Normalization subsequently moves
    // the named body and its payload to index zero for glTF 2.
    const binaryBufferIndex =
      gltf._glb.version === 1 && !Array.isArray(buffers) ? bufferIds.indexOf('binary_glTF') : 0;

    if (usesLegacyImplicitBuffer && legacyImplicitBinChunk && binaryBufferIndex >= 0) {
      gltf.buffers[binaryBufferIndex] = {
        arrayBuffer: legacyImplicitBinChunk.arrayBuffer,
        byteOffset: legacyImplicitBinChunk.byteOffset,
        byteLength: legacyImplicitBinChunk.byteLength
      };
    }

    if (gltf._glb.version === 3) {
      for (const bufferIndex of uriLessBufferIndices) {
        assert(
          gltf.buffers[bufferIndex],
          `glTF buffer ${bufferIndex} without a uri must define a valid GLB v3 chunk.`
        );
      }
    }

    // TODO - this modifies JSON and is a post processing thing
    // gltf.json.buffers[0].data = gltf.buffers[0].arrayBuffer;
    // gltf.json.buffers[0].byteOffset = gltf.buffers[0].byteOffset;
  }

  if (!gltf._glb) {
    const chunkBufferIndex = bufferDefinitions.findIndex(buffer => buffer.chunk !== undefined);
    assert(chunkBufferIndex === -1, `glTF buffer ${chunkBufferIndex} uses chunk outside a GLB.`);
  }

  // Populate images
  const images = gltf.json.images || [];
  const decodedImages = usePreparedJSON ? gltf.images : undefined;
  gltf.images = new Array(images.length).fill({});
  decodedImages?.forEach((image: unknown, index: number) => {
    gltf.images[index] = image;
  });

  const files = gltf.json.files || [];
  gltf.files = new Array(files.length).fill(null);

  const externalAssets = gltf.json.externalAssets || [];
  gltf.externalAssets = new Array(externalAssets.length).fill(null);
}

type ExternalAssetLoadState = {
  /** Parsed assets keyed by their resolved URI. */
  cache: Map<string, Promise<GLTFWithBuffers>>;
  /** Resolved URIs in the current recursion chain. */
  ancestors: Set<string>;
  /** Shared counter used to isolate virtual package URL namespaces. */
  packageIds: {next: number};
};

const PACKAGE_URL_PREFIX = 'gltf-package://';

/** Recursively resolve external assets instantiated by nodes. */
async function loadExternalAssets(
  gltf: GLTFWithBuffers,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  inheritedState?: ExternalAssetLoadState
): Promise<void> {
  const externalAssets = gltf.json.externalAssets || [];
  const referencedIndices = new Set<number>();
  for (const node of gltf.json.nodes || []) {
    if (node.externalAsset !== undefined) {
      assert(
        node.externalAsset >= 0 && node.externalAsset < externalAssets.length,
        `glTF node references missing external asset ${node.externalAsset}.`
      );
      referencedIndices.add(node.externalAsset);
    }
  }

  const state =
    inheritedState ||
    createExternalAssetLoadState(context.url ? new Set([canonicalizeUrl(context.url)]) : new Set());
  for (const externalAssetIndex of referencedIndices) {
    await loadExternalAsset(gltf, externalAssetIndex, options, context, state);
  }
}

/** Parse one external asset and cache repeated file references. */
async function loadExternalAsset(
  gltf: GLTFWithBuffers,
  externalAssetIndex: number,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  state: ExternalAssetLoadState
): Promise<void> {
  const externalAsset = gltf.json.externalAssets?.[externalAssetIndex];
  if (!externalAsset) {
    throw new Error(`Missing glTF external asset ${externalAssetIndex}.`);
  }
  assert(
    Number.isInteger(externalAsset.file) &&
      externalAsset.file >= 0 &&
      externalAsset.file < (gltf.json.files?.length || 0),
    `glTF external asset ${externalAssetIndex} references missing file ${externalAsset.file}.`
  );

  const file = await resolveGLTFFile(gltf, externalAsset.file, options, context);
  const assetKey = file.url;
  assert(
    !assetKey || !state.ancestors.has(assetKey),
    `glTF external asset cycle detected at ${assetKey}.`
  );

  let parsedAsset = assetKey ? state.cache.get(assetKey) : undefined;
  if (!parsedAsset) {
    const childContext = createExternalAssetContext(gltf, file, options, context, state);
    const childState: ExternalAssetLoadState = {
      ...state,
      ancestors: new Set(state.ancestors)
    };
    if (assetKey) {
      childState.ancestors.add(assetKey);
    }
    const data = sliceArrayBuffer(file.arrayBuffer, file.byteOffset, file.byteLength);
    parsedAsset = parseGLTFWithExternalAssets(
      {} as GLTFWithBuffers,
      data,
      0,
      options,
      childContext,
      childState
    );
    if (assetKey) {
      state.cache.set(assetKey, parsedAsset);
    }
  }

  const result = await parsedAsset;
  (options.signal ?? context?.signal)?.throwIfAborted();
  gltf.externalAssets = gltf.externalAssets || [];
  gltf.externalAssets[externalAssetIndex] = result;
}

/** Create recursive loading state for an external-asset tree. */
function createExternalAssetLoadState(ancestors: Set<string>): ExternalAssetLoadState {
  return {cache: new Map(), ancestors, packageIds: {next: 0}};
}

/** Create URL and fetch semantics for a nested external asset. */
function createExternalAssetContext(
  parent: GLTFWithBuffers,
  file: GLTFExternalFile,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  state: ExternalAssetLoadState
): LoaderContext {
  if (file.url && !file.url.startsWith('data:')) {
    return {
      ...context,
      url: file.url,
      filename: getUrlFilename(file.url),
      baseUrl: getUrlBase(file.url)
    };
  }

  const packageBaseUrl = `${PACKAGE_URL_PREFIX}${state.packageIds.next++}`;
  const packageUrlPrefix = `${packageBaseUrl}/`;
  return {
    ...context,
    url: file.name,
    filename: file.name,
    baseUrl: packageBaseUrl,
    // Package lookups schedule the underlying external file through the parent context.
    requestScheduler: undefined,
    fetch: async (resource: string, init?: RequestInit) => {
      const url = resource;
      if (url.startsWith('data:')) {
        return await context.fetch(resource, init);
      }
      const reference = url.startsWith(packageUrlPrefix) ? url.slice(packageUrlPrefix.length) : url;
      const fileIndex = findGLTFFileIndex(parent, reference);
      assert(fileIndex >= 0, `glTF package does not contain file ${reference}.`);
      const resolvedFile = await resolveGLTFFile(parent, fileIndex, options, context);
      const data = sliceArrayBuffer(
        resolvedFile.arrayBuffer,
        resolvedFile.byteOffset,
        resolvedFile.byteLength
      );
      return new Response(data, {headers: {'content-type': resolvedFile.mimeType}});
    }
  };
}

/** Return the containing directory for a URL. */
function getUrlBase(url: string): string {
  const slashIndex = url.lastIndexOf('/');
  return slashIndex >= 0 ? url.slice(0, slashIndex) : '';
}

/** Return the file name component for a URL. */
function getUrlFilename(url: string): string {
  const slashIndex = url.lastIndexOf('/');
  return slashIndex >= 0 ? url.slice(slashIndex + 1) : url;
}

/** Resolve all draft glTF 2.1 unified file references. */
async function loadFiles(
  gltf: GLTFWithBuffers,
  options: GLTFLoaderOptions,
  context: LoaderContext
): Promise<void> {
  (options.signal ?? context?.signal)?.throwIfAborted();
  const files = gltf.json.files || [];
  await Promise.all(
    files.map((_, fileIndex) => resolveGLTFFile(gltf, fileIndex, options, context))
  );
}

/** Asynchronously fetch and parse buffers, store in buffers array outside of json
 * TODO - traverse gltf and determine which buffers are actually needed
 */
async function loadBuffers(
  gltf: GLTFWithBuffers,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  configuredBufferIndices?: number[] | ((json: GLTF) => number[])
) {
  const signal = options.signal ?? context?.signal;
  const buffers = gltf.json.buffers || [];
  const selectedBufferIndices = configuredBufferIndices
    ? new Set(
        typeof configuredBufferIndices === 'function'
          ? configuredBufferIndices(gltf.json)
          : configuredBufferIndices
      )
    : undefined;
  for (let i = 0; i < buffers.length; ++i) {
    signal?.throwIfAborted();
    if (selectedBufferIndices && !selectedBufferIndices.has(i)) {
      continue;
    }
    const buffer = buffers[i];
    if (buffer.uri) {
      const {fetch} = context;
      assert(fetch);

      const uri = resolveUrl(buffer.uri, options, context);
      const arrayBuffer = await scheduleGLTFRequest(
        context.requestScheduler,
        uri,
        signal,
        async () => (await fetch(uri)).arrayBuffer()
      );
      signal?.throwIfAborted();

      gltf.buffers[i] = {
        arrayBuffer,
        byteOffset: 0,
        byteLength: arrayBuffer.byteLength
      };

      delete buffer.uri;
    } else if (gltf.buffers[i] === null) {
      gltf.buffers[i] = {
        arrayBuffer: new ArrayBuffer(buffer.byteLength),
        byteOffset: 0,
        byteLength: buffer.byteLength
      };
    }
  }
}

/**
 * Loads all images
 * TODO - traverse gltf and determine which images are actually needed
 * @param gltf
 * @param options
 * @param context
 * @returns
 */
async function loadImages(
  gltf: GLTFWithBuffers,
  options: GLTFLoaderOptions,
  context: LoaderContext,
  earlyImages?: Map<number, Promise<void>>
) {
  (options.signal ?? context?.signal)?.throwIfAborted();
  const imageIndices = getReferencesImageIndices(gltf);

  const images = gltf.json.images || [];

  const promises: Promise<any>[] = [];
  for (const imageIndex of imageIndices) {
    promises.push(
      earlyImages?.get(imageIndex) ??
        loadImage(gltf, images[imageIndex], imageIndex, options, context)
    );
  }

  return await Promise.all(promises);
}

/** Return image indices referenced by textures or draft glTF 2.1 asset metadata. */
function getReferencesImageIndices(gltf: GLTFWithBuffers): number[] {
  const imageIndices = new Set<number>();

  if (gltf.json.asset.thumbnail !== undefined) {
    imageIndices.add(gltf.json.asset.thumbnail);
  }

  const textures = gltf.json.textures || [];
  for (const texture of textures) {
    if (texture.source !== undefined) {
      imageIndices.add(texture.source);
    }
  }

  return Array.from(imageIndices).sort();
}

/** Asynchronously fetches and parses one image, store in images array outside of json */
async function loadImage(
  gltf: GLTFWithBuffers,
  image,
  index: number,
  options,
  context: LoaderContext,
  embeddedImage?: Uint8Array
) {
  const signal = options.signal ?? context?.signal;
  signal?.throwIfAborted();
  let arrayBuffer = embeddedImage?.slice().buffer;

  if (!embeddedImage && image.uri && !image.hasOwnProperty('bufferView')) {
    const uri = resolveUrl(image.uri, options, context);

    const {fetch} = context;
    arrayBuffer = await scheduleGLTFRequest(context.requestScheduler, uri, signal, async () =>
      (await fetch(uri)).arrayBuffer()
    );
    signal?.throwIfAborted();
    image.bufferView = {
      data: arrayBuffer
    };
  }

  if (!embeddedImage && Number.isFinite(image.bufferView)) {
    const array = getTypedArrayForBufferView(gltf.json, gltf.buffers, image.bufferView);
    arrayBuffer = sliceArrayBuffer(array.buffer, array.byteOffset, array.byteLength);
  }

  if (!arrayBuffer) {
    throw new Error('glTF image has no data');
  }

  const ddsLoader = getDDSLoader(context);
  const ddsSelected = Boolean(
    ddsLoader &&
      !options.gltf?.excludeExtensions?.includes('MSFT_texture_dds') &&
      gltf.json.textures?.some(
        texture =>
          texture.source === index && texture.extensions?.MSFT_texture_dds?.source === index
      )
  );
  if (ddsSelected) {
    const levels = (await parseFromContext(
      arrayBuffer,
      ddsLoader!,
      options,
      context
    )) as TextureLevel[];
    signal?.throwIfAborted();
    assert(levels.length > 0, 'MSFT_texture_dds parser returned no texture levels');
    gltf.images = gltf.images || [];
    gltf.images[index] = {
      compressed: true,
      mipmaps: true,
      width: levels[0].width,
      height: levels[0].height,
      data: levels
    };
    return;
  }

  const gltfOptions = getGLTFImageOptions(options, image.mimeType);
  const limit = gltfOptions.gltf?.maxTextureDimension;
  const bitmap = gltfOptions.imagebitmap;
  if (
    limit &&
    Number.isSafeInteger(limit) &&
    limit > 0 &&
    bitmap?.resizeWidth === undefined &&
    bitmap?.resizeHeight === undefined
  ) {
    const metadata = getBinaryImageMetadata(arrayBuffer);
    if (metadata && (metadata.mimeType === 'image/png' || metadata.mimeType === 'image/jpeg')) {
      const swapAxes = (metadata.orientation ?? 1) >= 5 && bitmap?.imageOrientation !== 'none';
      const width = swapAxes ? metadata.height : metadata.width;
      const height = swapAxes ? metadata.width : metadata.height;
      const longestEdge = Math.max(width, height);
      if (longestEdge > limit && width > 0 && height > 0) {
        gltfOptions.imagebitmap = {
          ...bitmap,
          resizeWidth: Math.max(1, Math.round((width * limit) / longestEdge)),
          resizeHeight: Math.max(1, Math.round((height * limit) / longestEdge))
        };
      }
    }
  }

  // Call `parse`
  let parsedImage = (await parseFromContext(
    arrayBuffer,
    [ImageLoader, BasisLoader],
    gltfOptions,
    context
  )) as ImageType | TextureLevel[][];

  signal?.throwIfAborted();
  if (parsedImage && parsedImage[0]) {
    parsedImage = {
      compressed: true,
      // @ts-expect-error
      mipmaps: false,
      width: parsedImage[0].width,
      height: parsedImage[0].height,
      data: parsedImage[0]
    };
  }
  // TODO making sure ImageLoader is overridable by using array of loaders
  // const parsedImage = await parse(arrayBuffer, [ImageLoader]);

  // Store the loaded image
  gltf.images = gltf.images || [];
  // @ts-expect-error TODO - sort out image typing asap
  gltf.images[index] = parsedImage;
}

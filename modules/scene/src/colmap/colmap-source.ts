// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import type {CoreAPI, LoaderOptions} from '@loaders.gl/core/loader-utils';
import {COLMAPLoader} from './colmap-loader-types';
import type {COLMAPSparseModel} from './types';

/** Options for opening a COLMAP reconstruction and accessing its photographs. */
export type COLMAPSourceOptions = {
  /** Directory containing the registered photographs, independent of the sparse model URL. */
  imageBaseUrl: string;
  /** Options for loading the three sparse reconstruction files. */
  modelOptions?: LoaderOptions;
  /** Fetch override for photographs, for example to supply image-specific authentication. */
  imageFetch?: typeof fetch;
};

/** Options for requesting a registered photograph. */
export type COLMAPImageRequestOptions = {
  /** Cancels the photograph request. */
  signal?: AbortSignal;
};

/** Provides on-demand access to the photographs registered in a sparse reconstruction. */
export class COLMAPSource {
  /** Sparse camera calibrations, poses, observations and points, loaded once by open(). */
  readonly model: COLMAPSparseModel;

  /** Directory URL for the photographs. */
  private readonly imageBaseUrl: string;

  /** Fetch implementation used only for photographs. */
  private readonly imageFetch: typeof fetch;

  /** Creates a source around an already loaded sparse reconstruction. */
  constructor(
    model: COLMAPSparseModel,
    options: Pick<COLMAPSourceOptions, 'imageBaseUrl' | 'imageFetch'>
  ) {
    this.model = model;
    this.imageBaseUrl = options.imageBaseUrl;
    this.imageFetch = options.imageFetch ?? globalThis.fetch.bind(globalThis);
  }

  /** Loads cameras.bin and its sibling files without fetching any photographs. */
  static async open(
    camerasUrl: string,
    options: COLMAPSourceOptions,
    coreApi: Pick<CoreAPI, 'load'>
  ): Promise<COLMAPSource> {
    const model = (await coreApi.load(
      camerasUrl,
      COLMAPLoader,
      options.modelOptions
    )) as COLMAPSparseModel;
    return new COLMAPSource(model, options);
  }

  /** Resolves a registered photo path under the configured image directory. */
  getImageURL(imageId: number): string {
    const image = this.model.images.get(imageId);
    if (!image) throw new Error(`Unknown COLMAP image ID ${imageId}`);
    const segments = image.name.split('/');
    if (segments.some(segment => !segment || segment === '.' || segment === '..')) {
      throw new Error(`Invalid relative photo path for COLMAP image ${imageId}`);
    }
    const [directory, query] = this.imageBaseUrl.split('#', 1)[0].split(/\?(.*)/s);
    const prefix = directory.endsWith('/') ? directory : `${directory}/`;
    const path = segments.map(segment => encodeURIComponent(segment)).join('/');
    return `${prefix}${path}${query === undefined ? '' : `?${query}`}`;
  }

  /** Fetches the original photograph bytes without decoding the image. */
  async fetchImage(imageId: number, options?: COLMAPImageRequestOptions): Promise<Blob> {
    const response = await this.imageFetch(this.getImageURL(imageId), {signal: options?.signal});
    if (!response.ok) {
      throw new Error(`Failed to load COLMAP image ${imageId} (HTTP ${response.status})`);
    }
    return response.blob();
  }

  /** Decodes a photograph, keeping PNG pixels in the stored camera frame. The caller closes it. */
  async loadImage(imageId: number, options?: COLMAPImageRequestOptions): Promise<ImageBitmap> {
    const photograph = await this.fetchImage(imageId, options);
    options?.signal?.throwIfAborted();
    const encoded = await withoutPNGOrientation(photograph, options?.signal);
    options?.signal?.throwIfAborted();
    const bitmap = await createImageBitmap(encoded, {imageOrientation: 'none'});
    if (options?.signal?.aborted) {
      bitmap.close();
      options.signal.throwIfAborted();
    }
    return bitmap;
  }
}

/**
 * Hide PNG eXIf from the decoder so it cannot rotate or mirror the registered camera pixels,
 * even in browsers that apply orientation despite `imageOrientation: 'none'`.
 * Inspect only chunk headers and reuse the original Blob slices without decoding or re-encoding.
 */
async function withoutPNGOrientation(photograph: Blob, signal?: AbortSignal): Promise<Blob> {
  if (photograph.size < 8) return photograph;
  const signature = new DataView(await photograph.slice(0, 8).arrayBuffer());
  if (signature.getUint32(0) !== 0x89504e47 || signature.getUint32(4) !== 0x0d0a1a0a) {
    return photograph;
  }

  // Every chunk is length (4), type (4), payload, then CRC (4).
  let offset = 8;
  while (offset + 12 <= photograph.size) {
    signal?.throwIfAborted();
    const header = new DataView(await photograph.slice(offset, offset + 8).arrayBuffer());
    const end = offset + 12 + header.getUint32(0);
    if (end > photograph.size) break;
    const type = header.getUint32(4);
    if (type === 0x65584966) {
      // PNG permits only one eXIf chunk. Keep the decoder's other metadata and original IDAT bytes.
      return new Blob([photograph.slice(0, offset), photograph.slice(end)], {type: 'image/png'});
    }
    if (type === 0x49454e44) break;
    offset = end;
  }
  return photograph;
}

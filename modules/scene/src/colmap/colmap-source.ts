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

  /** Decodes one photograph in a browser or worker. The caller owns and closes the bitmap. */
  async loadImage(imageId: number, options?: COLMAPImageRequestOptions): Promise<ImageBitmap> {
    const photograph = await this.fetchImage(imageId, options);
    options?.signal?.throwIfAborted();
    const bitmap = await createImageBitmap(photograph, {imageOrientation: 'none'});
    if (options?.signal?.aborted) {
      bitmap.close();
      options.signal.throwIfAborted();
    }
    return bitmap;
  }
}

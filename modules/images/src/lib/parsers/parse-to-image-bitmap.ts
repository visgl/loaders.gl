// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {getLoaderLog, type StrictLoaderOptions} from '@loaders.gl/core/loader-utils';
import {isSVG, getBlob} from './svg-utils';
import {parseToImage} from './parse-to-image';

type ImageBitmapParseOptions = Pick<StrictLoaderOptions, 'core'> & {
  imagebitmap?: ImageBitmapOptions & Record<string, unknown>;
};

/**
 * Asynchronously parses an array buffer into an ImageBitmap - this contains the decoded data
 * ImageBitmaps are supported on worker threads, but not supported on Edge, IE11 and Safari
 * https://developer.mozilla.org/en-US/docs/Web/API/ImageBitmap#Browser_compatibility
 *
 * TODO - createImageBitmap supports source rect (5 param overload), pass through?
 */
export async function parseToImageBitmap(
  arrayBuffer: ArrayBuffer,
  options: ImageBitmapParseOptions,
  url?: string
): Promise<ImageBitmap> {
  let imageBitmapSource: Blob | HTMLImageElement;

  // Cannot parse SVG directly to ImageBitmap, parse to Image first
  if (isSVG(url)) {
    // Note: this only works on main thread
    imageBitmapSource = await parseToImage(arrayBuffer, url);
  } else {
    // Create blob from the array buffer
    imageBitmapSource = getBlob(arrayBuffer, url);
  }

  return await safeCreateImageBitmap(imageBitmapSource, options);
}

/**
 * Asynchronously parses a Blob into an ImageBitmap without copying through an ArrayBuffer.
 * @param blob Encoded image Blob
 * @param options ImageBitmap parsing options
 * @returns Decoded ImageBitmap
 */
export async function parseBlobToImageBitmap(
  blob: Blob,
  options: ImageBitmapParseOptions
): Promise<ImageBitmap> {
  return await safeCreateImageBitmap(blob, options);
}

/**
 * Request straight alpha even for direct parser calls that skip loader option merging.
 * Keep the compatibility retry local so one rejected image cannot affect later decodes.
 */
async function safeCreateImageBitmap(
  source: Blob | HTMLImageElement,
  options: ImageBitmapParseOptions
): Promise<ImageBitmap> {
  const {premultiplyAlpha = 'none', ...bitmapOptions} = options.imagebitmap ?? {};
  try {
    return await createImageBitmap(source, {...bitmapOptions, premultiplyAlpha});
  } catch (error) {
    getLoaderLog(options).warn(String(error))();
    return await createImageBitmap(source);
  }
}

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

/**
 * Highest pixel count of a terrain image that the TerrainLoader meshes.
 * Its Delatin tesselator stops at 1.1 million height samples, and the height field has one
 * more row and column than the image.
 */
export const MAXIMUM_TERRAIN_PIXELS = 1_000_000;

/** Object URLs of the reduced terrain images, by source URL. */
const TERRAIN_IMAGE_CACHE = new Map<string, Promise<string>>();

/**
 * Returns a URL of the terrain image that the TerrainLoader can mesh.
 * A larger image is reduced with nearest-neighbour sampling. Interpolation would mix the bytes
 * of the Terrarium encoding and give wrong elevations.
 * @param url URL of a Terrarium PNG image.
 */
export function getTerrainImageUrl(url: string): Promise<string> {
  let imageUrl = TERRAIN_IMAGE_CACHE.get(url);
  if (!imageUrl) {
    imageUrl = reduceTerrainImage(url);
    // Forget a failed request, so that a later call can try again.
    imageUrl.catch(() => TERRAIN_IMAGE_CACHE.delete(url));
    TERRAIN_IMAGE_CACHE.set(url, imageUrl);
  }
  return imageUrl;
}

/** Loads a terrain image and reduces it to {@link MAXIMUM_TERRAIN_PIXELS} when it is larger. */
async function reduceTerrainImage(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }
  const blob = await response.blob();
  // Keep the encoded bytes: no colour conversion and no premultiplied alpha.
  const image = await createImageBitmap(blob, {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none'
  });
  const pixelCount = image.width * image.height;
  if (pixelCount <= MAXIMUM_TERRAIN_PIXELS) {
    image.close();
    return url;
  }

  const scale = Math.sqrt(MAXIMUM_TERRAIN_PIXELS / pixelCount);
  const width = Math.floor(image.width * scale);
  const height = Math.floor(image.height * scale);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('2D canvas is not available');
  }
  context.imageSmoothingEnabled = false;
  context.drawImage(image, 0, 0, width, height);
  image.close();
  const reducedBlob = await canvas.convertToBlob({type: 'image/png'});
  return URL.createObjectURL(reducedBlob);
}

// SPDX-License-Identifier: MIT

/** Equatorial center, horizontal angle in degrees and height divided by width. */
export type SkyField = [longitude: number, latitude: number, width: number, aspect: number];

/** Leave room for small pans without requesting a new clipped sample. */
export function padSkyField([longitude, latitude, width, aspect]: SkyField): SkyField {
  return [longitude, latitude, width * 1.5, aspect];
}

/** Project all four corners into the cached tangent plane, including across RA zero. */
export function coversSkyField(cached: SkyField, field: SkyField) {
  const [longitude, latitude, width, aspect] = field;
  // A much wider sample would be too sparse after zooming in.
  if (cached[2] > width * 2 || cached[2] * cached[3] > width * aspect * 2) return false;
  const radians = Math.PI / 180;
  const halfWidth = Math.tan((width * radians) / 2);
  const limit = Math.tan((cached[2] * radians) / 2);
  const delta = (longitude - cached[0]) * radians;
  const sine = Math.sin(latitude * radians);
  const cosine = Math.cos(latitude * radians);
  const cachedSine = Math.sin(cached[1] * radians);
  const cachedCosine = Math.cos(cached[1] * radians);
  for (const east of [-halfWidth, halfWidth]) {
    for (const north of [-halfWidth * aspect, halfWidth * aspect]) {
      const horizontal = cosine - north * sine;
      const vertical = sine + north * cosine;
      const along = horizontal * Math.cos(delta) - east * Math.sin(delta);
      const across = horizontal * Math.sin(delta) + east * Math.cos(delta);
      const depth = cachedCosine * along + cachedSine * vertical;
      if (
        depth <= 0 ||
        Math.abs(across) > limit * depth ||
        Math.abs(cachedCosine * vertical - cachedSine * along) > limit * cached[3] * depth
      )
        return false;
    }
  }
  return true;
}

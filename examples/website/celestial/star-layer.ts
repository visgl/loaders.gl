// SPDX-License-Identifier: MIT
import {ScatterplotLayer} from '@deck.gl/layers';
import type {SkyObject} from './catalog';

/** Instanced stellar light profiles with a narrow core and broad chromatic halo. */
export class StarLayer extends ScatterplotLayer<SkyObject> {
  static layerName = 'StarLayer';

  /** Retain deck's billboard projection and picking while shading each star analytically. */
  getShaders() {
    return {
      ...super.getShaders(),
      fs: `#version 300 es
precision highp float;
in vec4 vFillColor;
in vec2 unitPosition;
in float outerRadiusPixels;
out vec4 fragColor;

void main() {
  geometry.uv = unitPosition;
  float radius = length(unitPosition);
  if (radius > 1.0) discard;
  float distancePixels = radius * outerRadiusPixels;
  float intensity = smoothstep(2.0, 16.0, outerRadiusPixels);
  float width = 0.52 + 0.052 * outerRadiusPixels;
  float core = exp(-1.6 * pow(distancePixels / width, 2.0));
  float halo = (0.046 + intensity * 0.38) * exp(-5.5 * radius);
  vec2 axes = abs(unitPosition);
  float spikes = smoothstep(11.0, 20.0, outerRadiusPixels)
    * exp(-95.0 * min(axes.x, axes.y) - 3.7 * radius);
  float light = (core * (0.76 + 2.2 * intensity) + halo + spikes)
    * (1.0 - smoothstep(0.75, 1.0, radius)) * vFillColor.a;
  if (light < 0.002 || (bool(picking.isActive) && distancePixels > 2.0)) discard;
  vec3 color = mix(vFillColor.rgb, vec3(1.0), core * intensity * 0.8);
  fragColor = vec4(color, min(light, 1.0));
  DECKGL_FILTER_COLOR(fragColor, geometry);
}`
    };
  }
}

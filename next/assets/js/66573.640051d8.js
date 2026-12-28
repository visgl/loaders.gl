"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["66573"],{523197(t,e,i){i.r(e),i.d(e,{IconLayer:()=>w.A,_MultiIconLayer:()=>J.A,ColumnLayer:()=>T.A,TextLayer:()=>K.A,GridCellLayer:()=>W,ArcLayer:()=>S,PointCloudLayer:()=>L.A,PolygonLayer:()=>X.A,LineLayer:()=>R.A,ScatterplotLayer:()=>I.A,PathLayer:()=>Z.A,_TextBackgroundLayer:()=>Y.A,BitmapLayer:()=>b.A,GeoJsonLayer:()=>B.A,SolidPolygonLayer:()=>q.A});var o=i(591222),s=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(159448),g=i(67645),u=i(60608);let d=[0,0,0,255],h={sourcePositions:{attribute:"instanceSourcePositions",accessor:"getSourcePosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},targetPositions:{attribute:"instanceTargetPositions",accessor:"getTargetPosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},sourceColors:{attribute:"instanceSourceColors",accessor:"getSourceColor",arrowAccessor:!0,semantic:"color",defaultColor:d,size:4},targetColors:{attribute:"instanceTargetColors",accessor:"getTargetColor",arrowAccessor:!0,semantic:"color",defaultColor:d,size:4},widths:{attribute:"instanceWidths",accessor:"getWidth",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},heights:{attribute:"instanceHeights",accessor:"getHeight",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},tilts:{attribute:"instanceTilts",accessor:"getTilt",arrowAccessor:!0,semantic:"scalar",size:1}};class f extends u.h{constructor(t,e={}){super(t,{...h,...e},"Arc")}}let p=`\
layout(std140) uniform arcUniforms {
  highp uint rowIndexOffset;
  bool absoluteHeight;
  bool greatCircle;
  bool useShortestPath;
  float numSegments;
  float widthScale;
  float widthMinPixels;
  float widthMaxPixels;
  highp int widthUnits;
} arc;
`,x={name:"arc",source:`\
struct ArcUniforms {
  rowIndexOffset: u32,
  absoluteHeight: i32,
  greatCircle: i32,
  useShortestPath: i32,
  numSegments: f32,
  widthScale: f32,
  widthMinPixels: f32,
  widthMaxPixels: f32,
  widthUnits: i32,
};

@group(0) @binding(auto) var<uniform> arc: ArcUniforms;
`,vs:p,fs:p,uniformTypes:{rowIndexOffset:"u32",absoluteHeight:"i32",greatCircle:"i32",useShortestPath:"i32",numSegments:"f32",widthScale:"f32",widthMinPixels:"f32",widthMaxPixels:"f32",widthUnits:"i32"}},m=`\
const ZERO_OFFSET: vec3<f32> = vec3<f32>(0.0, 0.0, 0.0);

struct Attributes {
  @location(0) instanceSourcePositions: vec3<f32>,
  @location(1) instanceSourcePositions64Low: vec3<f32>,
  @location(2) instanceTargetPositions: vec3<f32>,
  @location(3) instanceTargetPositions64Low: vec3<f32>,
  @location(4) instanceSourceColors: vec4<f32>,
  @location(5) instanceTargetColors: vec4<f32>,
  @location(6) instanceWidths: f32,
  @location(7) instanceHeights: f32,
  @location(8) instanceTilts: f32,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) pickingColor: vec3<f32>,
  @location(3) isValid: f32,
};

fn paraboloid(
  distance: f32,
  sourceZ: f32,
  targetZ: f32,
  ratio: f32,
  height: f32
) -> f32 {
  let deltaZ = targetZ - sourceZ;
  let dh = distance * height;
  if (dh == 0.0) {
    return sourceZ + deltaZ * ratio;
  }
  let unitZ = deltaZ / dh;
  let p2 = unitZ * unitZ + 1.0;
  let dir = select(0.0, 1.0, deltaZ <= 0.0);
  let z0 = mix(sourceZ, targetZ, dir);
  let r = mix(ratio, 1.0 - ratio, dir);
  return sqrt(max(r * (p2 - r), 0.0)) * dh + z0;
}

fn getExtrusionOffset(lineClipspace: vec2<f32>, side: f32, width: f32) -> vec2<f32> {
  var direction = normalize(lineClipspace * project.viewportSize);
  // Rotate by 90\xb0 clockwise so the strip (-1 side first) winds counter-clockwise
  direction = vec2<f32>(direction.y, -direction.x);
  return direction * side * width / 2.0;
}

fn getSegmentRatio(index: f32) -> f32 {
  return smoothstep(0.0, 1.0, index / max(arc.numSegments - 1.0, 1.0));
}

fn interpolateFlat(
  source: vec3<f32>,
  targetPosition: vec3<f32>,
  ratio: f32,
  height: f32,
  tiltDegrees: f32
) -> vec3<f32> {
  let distance = length(source.xy - targetPosition.xy);
  var baseline = 0.0;
  var z: f32;
  if (arc.absoluteHeight != 0) {
    baseline = mix(source.z, targetPosition.z, ratio);
    z = 4.0 * ratio * (1.0 - ratio) * project_size_float(height);
  } else {
    z = paraboloid(distance, source.z, targetPosition.z, ratio, height);
  }
  let tiltAngle = radians(tiltDegrees);
  let tiltDirection = (targetPosition.xy - source.xy) / max(distance, 1e-10);
  let tilt = vec2<f32>(-tiltDirection.y, tiltDirection.x) * z * sin(tiltAngle);
  return vec3<f32>(mix(source.xy, targetPosition.xy, ratio) + tilt, baseline + z * cos(tiltAngle));
}

// Great circle interpolation
// http://www.movable-type.co.uk/scripts/latlong.html
fn getAngularDistance(source: vec2<f32>, targetPosition: vec2<f32>) -> f32 {
  let sourceRadians = radians(source);
  let targetRadians = radians(targetPosition);
  let sinHalfDelta = sin((sourceRadians - targetRadians) / 2.0);
  let sinHalfDeltaSquared = sinHalfDelta * sinHalfDelta;
  let a = sinHalfDeltaSquared.y +
    cos(sourceRadians.y) * cos(targetRadians.y) * sinHalfDeltaSquared.x;
  return 2.0 * asin(sqrt(a));
}

// When both the angular distance and the longitude difference are below this angle (about 640 m),
// the great circle stays within 4 mm of the straight line in longitude and latitude, and 32-bit
// spherical interpolation can't resolve the segments.
const SHORT_ARC_ANGLE: f32 = 1e-4;

// Longitude and latitude offset from source to target, including the 64-bit low parts.
fn getShortArcOffset(
  sourcePosition: vec3<f32>,
  sourcePosition64Low: vec3<f32>,
  targetPosition: vec3<f32>,
  targetPosition64Low: vec3<f32>
) -> vec2<f32> {
  var offset = targetPosition.xy - sourcePosition.xy;
  // Cross the antimeridian the short way, before adding the low parts that a sum near 360 would lose
  offset.x -= 360.0 * round(offset.x / 360.0);
  return offset + (targetPosition64Low.xy - sourcePosition64Low.xy);
}

// Wraps a longitude into [-180, 180]. Only longitudes beyond +-180 move, so that +-180 itself
// doesn't depend on how round() breaks ties.
fn wrapLongitude(longitude: f32) -> f32 {
  return longitude - 360.0 * ceil((abs(longitude) - 180.0) / 360.0) * sign(longitude);
}

fn interpolateGreatCircle(
  source: vec3<f32>,
  targetPosition: vec3<f32>,
  source3D: vec3<f32>,
  target3D: vec3<f32>,
  angularDistance: f32,
  ratio: f32,
  height: f32
) -> vec3<f32> {
  var longitudeLatitude: vec2<f32>;

  // If the angular distance is PI, use linear interpolation. Otherwise use spherical interpolation.
  if (abs(angularDistance - PI) < 0.001) {
    longitudeLatitude = (1.0 - ratio) * source.xy + ratio * targetPosition.xy;
  } else {
    let a = sin((1.0 - ratio) * angularDistance);
    let b = sin(ratio * angularDistance);
    let p = source3D.yxz * a + target3D.yxz * b;
    longitudeLatitude = degrees(vec2<f32>(
      atan2(p.y, -p.x),
      atan2(p.z, length(p.xy))
    ));
  }

  if (arc.absoluteHeight != 0) {
    let z = mix(source.z, targetPosition.z, ratio) + 4.0 * ratio * (1.0 - ratio) * height;
    return vec3<f32>(longitudeLatitude, z);
  }
  let z = paraboloid(
    angularDistance * EARTH_RADIUS,
    source.z,
    targetPosition.z,
    ratio,
    height
  );
  return vec3<f32>(longitudeLatitude, z);
}

@vertex
fn vertexMain(
  attributes: Attributes,
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32
) -> Varyings {
  geometry.worldPosition = attributes.instanceSourcePositions;
  geometry.worldPositionAlt = attributes.instanceTargetPositions;

  let segmentIndex = f32(vertexIndex / 2u);
  let segmentSide = select(-1.0, 1.0, vertexIndex % 2u == 1u);
  var segmentRatio = getSegmentRatio(segmentIndex);
  let previousRatio = getSegmentRatio(max(0.0, segmentIndex - 1.0));
  var nextRatio = getSegmentRatio(min(arc.numSegments - 1.0, segmentIndex + 1.0));
  // If this is the first point, use next - current as direction.
  var indexDirection = select(-1.0, 1.0, segmentIndex <= 0.0);
  var isValid = 1.0;

  var currentClip: vec4<f32>;
  var nextClip: vec4<f32>;

  if (
    (arc.greatCircle != 0 || project.projectionMode == PROJECTION_MODE_GLOBE) &&
    project.coordinateFrame == COORDINATE_SYSTEM_GEODETIC && project.projectionMode != PROJECTION_MODE_GEODETIC_OFFSETS
  ) {
    let source = project_globe_(vec3<f32>(attributes.instanceSourcePositions.xy, 0.0));
    let targetPosition = project_globe_(vec3<f32>(attributes.instanceTargetPositions.xy, 0.0));
    var angularDistance = getAngularDistance(
      attributes.instanceSourcePositions.xy,
      attributes.instanceTargetPositions.xy
    );
    let shortArcOffset = getShortArcOffset(
      attributes.instanceSourcePositions,
      attributes.instanceSourcePositions64Low,
      attributes.instanceTargetPositions,
      attributes.instanceTargetPositions64Low
    );
    let isShortArc =
      angularDistance < SHORT_ARC_ANGLE && abs(radians(shortArcOffset.x)) < SHORT_ARC_ANGLE;
    let shortArcSource = vec2<f32>(
      wrapLongitude(attributes.instanceSourcePositions.x),
      attributes.instanceSourcePositions.y
    );
    let sourcePosition64Low = attributes.instanceSourcePositions64Low.xy;
    var shortArcCrossing = 0.0;
    var shortArcCrossingRatio = -1.0;
    if (isShortArc) {
      // The 32-bit endpoints can round to the same point, so measure the arc from the offset
      angularDistance = length(
        radians(shortArcOffset) * vec2<f32>(cos(radians(shortArcSource.y)), 1.0)
      );

      // Split at the antimeridian where the exact longitude crosses it, as flat arcs do. The 32-bit
      // longitudes are too coarse near 180 to locate the crossing.
      let positiveRatio =
        ((180.0 - shortArcSource.x) - sourcePosition64Low.x) / shortArcOffset.x;
      let negativeRatio =
        ((-180.0 - shortArcSource.x) - sourcePosition64Low.x) / shortArcOffset.x;
      let crossesPositive = positiveRatio >= 0.0 && positiveRatio <= 1.0;
      shortArcCrossing = select(-180.0, 180.0, crossesPositive);
      shortArcCrossingRatio = select(negativeRatio, positiveRatio, crossesPositive);
      if (previousRatio <= shortArcCrossingRatio && nextRatio > shortArcCrossingRatio) {
        isValid = 0.0;
        indexDirection = select(-1.0, 1.0, segmentRatio > shortArcCrossingRatio);
        segmentRatio = shortArcCrossingRatio;
      }
    }

    let previousPosition = interpolateGreatCircle(
      attributes.instanceSourcePositions,
      attributes.instanceTargetPositions,
      source,
      targetPosition,
      angularDistance,
      previousRatio,
      attributes.instanceHeights
    );
    var currentPosition = interpolateGreatCircle(
      attributes.instanceSourcePositions,
      attributes.instanceTargetPositions,
      source,
      targetPosition,
      angularDistance,
      segmentRatio,
      attributes.instanceHeights
    );
    var nextPosition = interpolateGreatCircle(
      attributes.instanceSourcePositions,
      attributes.instanceTargetPositions,
      source,
      targetPosition,
      angularDistance,
      nextRatio,
      attributes.instanceHeights
    );

    if (isShortArc) {
      // Already split above
    } else if (abs(currentPosition.x - previousPosition.x) > 180.0) {
      indexDirection = -1.0;
      isValid = 0.0;
    } else if (abs(currentPosition.x - nextPosition.x) > 180.0) {
      indexDirection = 1.0;
      isValid = 0.0;
    }
    nextPosition = select(nextPosition, previousPosition, indexDirection < 0.0);
    nextRatio = select(nextRatio, previousRatio, indexDirection < 0.0);

    if (isValid == 0.0 && !isShortArc) {
      // Split at the antimeridian.
      nextPosition.x += select(360.0, -360.0, nextPosition.x > 0.0);
      let ratio = (
        select(-180.0, 180.0, currentPosition.x > 0.0) - currentPosition.x
      ) / (nextPosition.x - currentPosition.x);
      currentPosition = mix(currentPosition, nextPosition, ratio);
      segmentRatio = mix(segmentRatio, nextRatio, ratio);
    }

    var currentPosition64Low = mix(
      attributes.instanceSourcePositions64Low,
      attributes.instanceTargetPositions64Low,
      segmentRatio
    );
    var nextPosition64Low = mix(
      attributes.instanceSourcePositions64Low,
      attributes.instanceTargetPositions64Low,
      nextRatio
    );

    if (isShortArc) {
      // Interpolate linearly and keep the rounding error of each 32-bit position in its low part
      let currentOffset = shortArcOffset * segmentRatio;
      let nextOffset = shortArcOffset * nextRatio;
      currentPosition = vec3<f32>(shortArcSource + currentOffset, currentPosition.z);
      nextPosition = vec3<f32>(shortArcSource + nextOffset, nextPosition.z);
      currentPosition64Low = vec3<f32>(
        (shortArcSource - currentPosition.xy) + currentOffset + sourcePosition64Low,
        currentPosition64Low.z
      );
      nextPosition64Low = vec3<f32>(
        (shortArcSource - nextPosition.xy) + nextOffset + sourcePosition64Low,
        nextPosition64Low.z
      );

      // Move the part of the arc outside [-180, 180] across the antimeridian
      let isCrossing = shortArcCrossingRatio >= 0.0 && shortArcCrossingRatio <= 1.0;
      let isLeaving = shortArcOffset.x * shortArcCrossing > 0.0;
      let isCurrentAfter = select(
        segmentRatio > shortArcCrossingRatio,
        indexDirection > 0.0,
        isValid == 0.0
      );
      let isNextAfter = nextRatio > shortArcCrossingRatio;
      if (isCrossing && isCurrentAfter == isLeaving) {
        currentPosition.x -= 2.0 * shortArcCrossing;
      }
      if (isCrossing && isNextAfter == isLeaving) {
        nextPosition.x -= 2.0 * shortArcCrossing;
      }
    }
    let currentProjection = project_position_to_clipspace_and_commonspace(
      currentPosition,
      currentPosition64Low,
      ZERO_OFFSET
    );
    currentClip = currentProjection.clipPosition;
    nextClip = project_position_to_clipspace(nextPosition, nextPosition64Low, ZERO_OFFSET);
    geometry.position = currentProjection.commonPosition;
  } else {
    var sourceWorld = attributes.instanceSourcePositions;
    var targetWorld = attributes.instanceTargetPositions;
    if (arc.useShortestPath != 0) {
      sourceWorld.x = ((sourceWorld.x + 180.0) % 360.0) - 180.0;
      targetWorld.x = ((targetWorld.x + 180.0) % 360.0) - 180.0;
      let deltaLongitude = targetWorld.x - sourceWorld.x;
      if (deltaLongitude > 180.0) {
        targetWorld.x -= 360.0;
      }
      if (deltaLongitude < -180.0) {
        sourceWorld.x -= 360.0;
      }
    }

    let source = project_position_vec3_f64(
      sourceWorld,
      attributes.instanceSourcePositions64Low
    );
    let targetPosition = project_position_vec3_f64(
      targetWorld,
      attributes.instanceTargetPositions64Low
    );

    // Common x at longitude=-180.
    var antimeridianX = 0.0;
    if (arc.useShortestPath != 0) {
      if ((project.projectionMode == PROJECTION_MODE_WEB_MERCATOR_AUTO_OFFSET || project.projectionMode == PROJECTION_MODE_GEODETIC_OFFSETS)) {
        antimeridianX = -(project.coordinateOrigin.x + 180.0) / 360.0 * TILE_SIZE;
      }
      let thresholdRatio = (antimeridianX - source.x) / (targetPosition.x - source.x);
      if (previousRatio <= thresholdRatio && nextRatio > thresholdRatio) {
        isValid = 0.0;
        indexDirection = sign(segmentRatio - thresholdRatio);
        segmentRatio = thresholdRatio;
      }
    }

    nextRatio = select(nextRatio, previousRatio, indexDirection < 0.0);
    var currentPosition = interpolateFlat(
      source,
      targetPosition,
      segmentRatio,
      attributes.instanceHeights,
      attributes.instanceTilts
    );
    var nextPosition = interpolateFlat(
      source,
      targetPosition,
      nextRatio,
      attributes.instanceHeights,
      attributes.instanceTilts
    );

    if (arc.useShortestPath != 0 && nextPosition.x < antimeridianX) {
      currentPosition.x += TILE_SIZE;
      nextPosition.x += TILE_SIZE;
    }

    currentClip = project_common_position_to_clipspace(vec4<f32>(currentPosition, 1.0));
    nextClip = project_common_position_to_clipspace(vec4<f32>(nextPosition, 1.0));
    geometry.position = vec4<f32>(currentPosition, 1.0);
  }

  geometry.uv = vec2<f32>(segmentRatio, segmentSide);
  geometry.pickingColor = picking_getPickingColorFromIndex(instanceIndex + arc.rowIndexOffset);

  let widthPixels = clamp(
    project_unit_size_to_pixel(attributes.instanceWidths * arc.widthScale, arc.widthUnits),
    arc.widthMinPixels,
    arc.widthMaxPixels
  );
  var offset = getExtrusionOffset(
    (nextClip.xy - currentClip.xy) * indexDirection,
    segmentSide,
    widthPixels
  );
  var size = vec3<f32>(offset, 0.0);
  DECKGL_FILTER_SIZE(&size, geometry);
  offset = size.xy;
#ifdef ANTIALIASING
  let halfWidthPixels = length(offset);
  if (halfWidthPixels > 0.0) {
    // Keep the declared edge at abs(uv.y) == 1 while rasterizing the outer half of the centered
    // one-device-pixel coverage ramp.
    let coverageScale = 1.0 + 0.5 / project.devicePixelRatio / halfWidthPixels;
    offset *= coverageScale;
    geometry.uv.y *= coverageScale;
  }
#endif

  var output: Varyings;
  output.position = currentClip + vec4<f32>(project_pixel_size_to_clipspace(offset), 0.0, 0.0);
  let color = mix(attributes.instanceSourceColors, attributes.instanceTargetColors, segmentRatio);
  output.color = vec4<f32>(color.rgb, color.a * layer.opacity);
  output.uv = geometry.uv;
  output.pickingColor = geometry.pickingColor;
  output.isValid = isValid;
  DECKGL_FILTER_GL_POSITION(&output.position, geometry);
  return output;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
#ifdef ANTIALIASING
  let edgeCoord = abs(varyings.uv.y);
  let edgePixels = (1.0 - edgeCoord) / max(fwidth(edgeCoord), 1e-6);
#endif

  if (varyings.isValid == 0.0) {
    discard;
  }

#ifdef ANTIALIASING
  // Fragments outside the coverage ramp must not write depth or picking colors.
  if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
    discard;
  }
#endif
  fragmentGeometry.uv = varyings.uv;
  var color = varyings.color;
#ifdef ANTIALIASING
  // Feather one device pixel across the width. Arc segments meet lengthwise, so only soften the
  // two outer edges of the strip.
  color.a *= smoothedge(0.0, edgePixels);
#endif

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(varyings.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(varyings.pickingColor, varyings.position);
  }
  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedObjectColor))) {
      let highlightAlpha = picking.highlightColor.a;
      let blendedAlpha = highlightAlpha + color.a * (1.0 - highlightAlpha);
      if (blendedAlpha > 0.0) {
        let highlightRatio = highlightAlpha / blendedAlpha;
        color = vec4<f32>(
          mix(color.rgb, picking.highlightColor.rgb, highlightRatio),
          blendedAlpha
        );
      }
    }
  }
  DECKGL_FILTER_COLOR(&color, fragmentGeometry);
  return deckgl_premultiplied_alpha(color);
}
`,v=`\
#version 300 es
#define SHADER_NAME arc-layer-vertex-shader
in vec4 instanceSourceColors;
in vec4 instanceTargetColors;
in vec3 instanceSourcePositions;
in vec3 instanceSourcePositions64Low;
in vec3 instanceTargetPositions;
in vec3 instanceTargetPositions64Low;
in float instanceWidths;
in float instanceHeights;
in float instanceTilts;
out vec4 vColor;
out vec2 uv;
out float isValid;
float paraboloid(float distance, float sourceZ, float targetZ, float ratio) {
float deltaZ = targetZ - sourceZ;
float dh = distance * instanceHeights;
if (dh == 0.0) {
return sourceZ + deltaZ * ratio;
}
float unitZ = deltaZ / dh;
float p2 = unitZ * unitZ + 1.0;
float dir = step(deltaZ, 0.0);
float z0 = mix(sourceZ, targetZ, dir);
float r = mix(ratio, 1.0 - ratio, dir);
return sqrt(r * (p2 - r)) * dh + z0;
}
vec2 getExtrusionOffset(vec2 line_clipspace, float offset_direction, float width) {
vec2 dir_screenspace = normalize(line_clipspace * project.viewportSize);
dir_screenspace = vec2(dir_screenspace.y, -dir_screenspace.x);
return dir_screenspace * offset_direction * width / 2.0;
}
float getSegmentRatio(float index) {
return smoothstep(0.0, 1.0, index / (arc.numSegments - 1.0));
}
vec3 interpolateFlat(vec3 source, vec3 target, float segmentRatio) {
float distance = length(source.xy - target.xy);
float baseline = 0.0;
float z;
if (arc.absoluteHeight) {
baseline = mix(source.z, target.z, segmentRatio);
z = 4.0 * segmentRatio * (1.0 - segmentRatio) * project_size(instanceHeights);
} else {
z = paraboloid(distance, source.z, target.z, segmentRatio);
}
float tiltAngle = radians(instanceTilts);
vec2 tiltDirection = (target.xy - source.xy) / max(distance, 1e-10);
vec2 tilt = vec2(-tiltDirection.y, tiltDirection.x) * z * sin(tiltAngle);
return vec3(
mix(source.xy, target.xy, segmentRatio) + tilt,
baseline + z * cos(tiltAngle)
);
}
const float SHORT_ARC_ANGLE = 1e-4;
vec2 getShortArcOffset() {
vec2 offset = instanceTargetPositions.xy - instanceSourcePositions.xy;
offset.x -= 360.0 * round(offset.x / 360.0);
return offset + (instanceTargetPositions64Low.xy - instanceSourcePositions64Low.xy);
}
float wrapLongitude(float longitude) {
return longitude - 360.0 * ceil((abs(longitude) - 180.0) / 360.0) * sign(longitude);
}
float getAngularDist (vec2 source, vec2 target) {
vec2 sourceRadians = radians(source);
vec2 targetRadians = radians(target);
vec2 sin_half_delta = sin((sourceRadians - targetRadians) / 2.0);
vec2 shd_sq = sin_half_delta * sin_half_delta;
float a = shd_sq.y + cos(sourceRadians.y) * cos(targetRadians.y) * shd_sq.x;
return 2.0 * asin(sqrt(a));
}
vec3 interpolateGreatCircle(vec3 source, vec3 target, vec3 source3D, vec3 target3D, float angularDist, float t) {
vec2 lngLat;
if(abs(angularDist - PI) < 0.001) {
lngLat = (1.0 - t) * source.xy + t * target.xy;
} else {
float a = sin((1.0 - t) * angularDist);
float b = sin(t * angularDist);
vec3 p = source3D.yxz * a + target3D.yxz * b;
lngLat = degrees(vec2(atan(p.y, -p.x), atan(p.z, length(p.xy))));
}
float z = arc.absoluteHeight
? mix(source.z, target.z, t) + 4.0 * t * (1.0 - t) * instanceHeights
: paraboloid(angularDist * EARTH_RADIUS, source.z, target.z, t);
return vec3(lngLat, z);
}
void main(void) {
geometry.worldPosition = instanceSourcePositions;
geometry.worldPositionAlt = instanceTargetPositions;
float segmentIndex = float(gl_VertexID / 2);
float segmentSide = mod(float(gl_VertexID), 2.) == 0. ? -1. : 1.;
float segmentRatio = getSegmentRatio(segmentIndex);
float prevSegmentRatio = getSegmentRatio(max(0.0, segmentIndex - 1.0));
float nextSegmentRatio = getSegmentRatio(min(arc.numSegments - 1.0, segmentIndex + 1.0));
float indexDir = mix(-1.0, 1.0, step(segmentIndex, 0.0));
isValid = 1.0;
uv = vec2(segmentRatio, segmentSide);
geometry.uv = uv;
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + arc.rowIndexOffset);
vec4 curr;
vec4 next;
vec3 source;
vec3 target;
if ((arc.greatCircle || project.projectionMode == PROJECTION_MODE_GLOBE) && project.coordinateFrame == COORDINATE_SYSTEM_GEODETIC && project.projectionMode != PROJECTION_MODE_GEODETIC_OFFSETS) {
source = project_globe_(vec3(instanceSourcePositions.xy, 0.0));
target = project_globe_(vec3(instanceTargetPositions.xy, 0.0));
float angularDist = getAngularDist(instanceSourcePositions.xy, instanceTargetPositions.xy);
vec2 shortArcOffset = getShortArcOffset();
bool isShortArc =
angularDist < SHORT_ARC_ANGLE && abs(radians(shortArcOffset.x)) < SHORT_ARC_ANGLE;
vec2 shortArcSource = vec2(wrapLongitude(instanceSourcePositions.x), instanceSourcePositions.y);
float shortArcCrossing = 0.0;
float shortArcCrossingRatio = -1.0;
if (isShortArc) {
angularDist = length(radians(shortArcOffset) * vec2(cos(radians(shortArcSource.y)), 1.0));
float positiveRatio = ((180.0 - shortArcSource.x) - instanceSourcePositions64Low.x) / shortArcOffset.x;
float negativeRatio = ((-180.0 - shortArcSource.x) - instanceSourcePositions64Low.x) / shortArcOffset.x;
bool crossesPositive = positiveRatio >= 0.0 && positiveRatio <= 1.0;
shortArcCrossing = crossesPositive ? 180.0 : -180.0;
shortArcCrossingRatio = crossesPositive ? positiveRatio : negativeRatio;
if (prevSegmentRatio <= shortArcCrossingRatio && nextSegmentRatio > shortArcCrossingRatio) {
isValid = 0.0;
indexDir = segmentRatio > shortArcCrossingRatio ? 1.0 : -1.0;
segmentRatio = shortArcCrossingRatio;
}
}
vec3 prevPos = interpolateGreatCircle(instanceSourcePositions, instanceTargetPositions, source, target, angularDist, prevSegmentRatio);
vec3 currPos = interpolateGreatCircle(instanceSourcePositions, instanceTargetPositions, source, target, angularDist, segmentRatio);
vec3 nextPos = interpolateGreatCircle(instanceSourcePositions, instanceTargetPositions, source, target, angularDist, nextSegmentRatio);
if (isShortArc) {
} else if (abs(currPos.x - prevPos.x) > 180.0) {
indexDir = -1.0;
isValid = 0.0;
} else if (abs(currPos.x - nextPos.x) > 180.0) {
indexDir = 1.0;
isValid = 0.0;
}
nextPos = indexDir < 0.0 ? prevPos : nextPos;
nextSegmentRatio = indexDir < 0.0 ? prevSegmentRatio : nextSegmentRatio;
if (isValid == 0.0 && !isShortArc) {
nextPos.x += nextPos.x > 0.0 ? -360.0 : 360.0;
float t = ((currPos.x > 0.0 ? 180.0 : -180.0) - currPos.x) / (nextPos.x - currPos.x);
currPos = mix(currPos, nextPos, t);
segmentRatio = mix(segmentRatio, nextSegmentRatio, t);
}
vec3 currPos64Low = mix(instanceSourcePositions64Low, instanceTargetPositions64Low, segmentRatio);
vec3 nextPos64Low = mix(instanceSourcePositions64Low, instanceTargetPositions64Low, nextSegmentRatio);
if (isShortArc) {
vec2 currOffset = shortArcOffset * segmentRatio;
vec2 nextOffset = shortArcOffset * nextSegmentRatio;
currPos.xy = shortArcSource + currOffset;
nextPos.xy = shortArcSource + nextOffset;
currPos64Low.xy = (shortArcSource - currPos.xy) + currOffset + instanceSourcePositions64Low.xy;
nextPos64Low.xy = (shortArcSource - nextPos.xy) + nextOffset + instanceSourcePositions64Low.xy;
bool isCrossing = shortArcCrossingRatio >= 0.0 && shortArcCrossingRatio <= 1.0;
bool isLeaving = shortArcOffset.x * shortArcCrossing > 0.0;
bool isCurrAfter = isValid == 0.0 ? indexDir > 0.0 : segmentRatio > shortArcCrossingRatio;
bool isNextAfter = nextSegmentRatio > shortArcCrossingRatio;
if (isCrossing && isCurrAfter == isLeaving) currPos.x -= 2.0 * shortArcCrossing;
if (isCrossing && isNextAfter == isLeaving) nextPos.x -= 2.0 * shortArcCrossing;
}
curr = project_position_to_clipspace(currPos, currPos64Low, vec3(0.0), geometry.position);
next = project_position_to_clipspace(nextPos, nextPos64Low, vec3(0.0));
} else {
vec3 source_world = instanceSourcePositions;
vec3 target_world = instanceTargetPositions;
if (arc.useShortestPath) {
source_world.x = mod(source_world.x + 180., 360.0) - 180.;
target_world.x = mod(target_world.x + 180., 360.0) - 180.;
float deltaLng = target_world.x - source_world.x;
if (deltaLng > 180.) target_world.x -= 360.;
if (deltaLng < -180.) source_world.x -= 360.;
}
source = project_position(source_world, instanceSourcePositions64Low);
target = project_position(target_world, instanceTargetPositions64Low);
float antiMeridianX = 0.0;
if (arc.useShortestPath) {
if ((project.projectionMode == PROJECTION_MODE_WEB_MERCATOR_AUTO_OFFSET || project.projectionMode == PROJECTION_MODE_GEODETIC_OFFSETS)) {
antiMeridianX = -(project.coordinateOrigin.x + 180.) / 360. * TILE_SIZE;
}
float thresholdRatio = (antiMeridianX - source.x) / (target.x - source.x);
if (prevSegmentRatio <= thresholdRatio && nextSegmentRatio > thresholdRatio) {
isValid = 0.0;
indexDir = sign(segmentRatio - thresholdRatio);
segmentRatio = thresholdRatio;
}
}
nextSegmentRatio = indexDir < 0.0 ? prevSegmentRatio : nextSegmentRatio;
vec3 currPos = interpolateFlat(source, target, segmentRatio);
vec3 nextPos = interpolateFlat(source, target, nextSegmentRatio);
if (arc.useShortestPath) {
if (nextPos.x < antiMeridianX) {
currPos.x += TILE_SIZE;
nextPos.x += TILE_SIZE;
}
}
curr = project_common_position_to_clipspace(vec4(currPos, 1.0));
next = project_common_position_to_clipspace(vec4(nextPos, 1.0));
geometry.position = vec4(currPos, 1.0);
}
float widthPixels = clamp(
project_size_to_pixel(instanceWidths * arc.widthScale, arc.widthUnits),
arc.widthMinPixels, arc.widthMaxPixels
);
vec3 offset = vec3(
getExtrusionOffset((next.xy - curr.xy) * indexDir, segmentSide, widthPixels),
0.0);
DECKGL_FILTER_SIZE(offset, geometry);
#ifdef ANTIALIASING
float halfWidthPixels = length(offset.xy);
if (halfWidthPixels > 0.0) {
float coverageScale = 1.0 + 0.5 / project.devicePixelRatio / halfWidthPixels;
offset.xy *= coverageScale;
uv.y *= coverageScale;
}
geometry.uv = uv;
#endif
DECKGL_FILTER_GL_POSITION(curr, geometry);
gl_Position = curr + vec4(project_pixel_size_to_clipspace(offset.xy), 0.0, 0.0);
vec4 color = mix(instanceSourceColors, instanceTargetColors, segmentRatio);
vColor = vec4(color.rgb, color.a * layer.opacity);
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,P=`\
#version 300 es
#define SHADER_NAME arc-layer-fragment-shader
precision highp float;
in vec4 vColor;
in vec2 uv;
in float isValid;
out vec4 fragColor;
void main(void) {
#ifdef ANTIALIASING
float edgeCoord = abs(uv.y);
float edgePixels = (1.0 - edgeCoord) / max(fwidth(edgeCoord), 1e-6);
#endif
if (isValid == 0.0) {
discard;
}
#ifdef ANTIALIASING
if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
discard;
}
#endif
fragColor = vColor;
geometry.uv = uv;
#ifdef ANTIALIASING
fragColor.a *= smoothedge(0.0, edgePixels);
#endif
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,y=t=>t.sourcePosition,C=t=>t.targetPosition,A={sourcePositions:{type:"object",value:null,optional:!0},targetPositions:{type:"object",value:null,optional:!0},sourceColors:{type:"object",value:null,optional:!0},targetColors:{type:"object",value:null,optional:!0},widths:{type:"object",value:null,optional:!0},heights:{type:"object",value:null,optional:!0},tilts:{type:"object",value:null,optional:!0},getSourcePosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:y},getTargetPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:C},getSourceColor:{type:"accessor",arrow:!0,value:d},getTargetColor:{type:"accessor",arrow:!0,value:d},getWidth:{type:"accessor",arrow:!0,value:1},getHeight:{type:"accessor",arrow:!0,value:1},getTilt:{type:"accessor",arrow:!0,value:0},heightMode:"relative",greatCircle:!1,numSegments:{type:"number",value:50,min:1},widthUnits:"pixels",widthScale:{type:"number",value:1,min:0},widthMinPixels:{type:"number",value:0,min:0},widthMaxPixels:{type:"number",value:Number.MAX_SAFE_INTEGER,min:0},antialiasing:!1};class _ extends o.A{_getAttributeManager(){return this.hasColumns()?null:super._getAttributeManager()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(t){this.state.columns?.destroy(),super.finalizeState(t)}getBounds(){return this.state?.columns?this.state.columns.getBounds():this.getAttributeManager()?.getBounds(["instanceSourcePositions","instanceTargetPositions"])}getShaders(){let{antialiasing:t}=this.props;return super.getShaders({vs:v,fs:P,source:m,defines:t?{ANTIALIASING:1}:{},modules:[s.A,r.A,n.Ay,x]})}get wrapLongitude(){return!1}initializeState(){if(this.hasColumns()){if(this.props.extensions.length)throw Error("Arc Arrow columns do not support extensions");return}this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instanceSourcePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getSourcePosition"},instanceTargetPositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getTargetPosition"},instanceSourceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getSourceColor",semanticType:"color",defaultValue:d},instanceTargetColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getTargetColor",semanticType:"color",defaultValue:d},instanceWidths:{size:1,transition:!0,accessor:"getWidth",defaultValue:1},instanceHeights:{size:1,transition:!0,accessor:"getHeight",defaultValue:1},instanceTilts:{size:1,transition:!0,accessor:"getTilt",defaultValue:0}})}updateState(t){if(this.hasColumns())return void this.updateColumnState(t);this.restoreAccessorState(),super.updateState(t);let{props:e,oldProps:i,changeFlags:o}=t;(o.extensionsChanged||e.antialiasing!==i.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}restoreAccessorState(){this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel())}getExtraColumnDefinitions(){}hasColumns(){var t,e;let i;return t=this.props,i=(e=this.getExtraColumnDefinitions())?{...h,...e}:h,Object.keys((0,g.S)(t,i)).length>0}updateColumnState(t){if(this.props.extensions.length)throw Error("Arc Arrow columns do not support extensions");let e=!this.state.columns;e&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new f(this.context.device,this.getExtraColumnDefinitions())),(e||t.changeFlags.extensionsChanged||t.props.antialiasing!==t.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel()),this.state.columns.updateIfNeeded(t,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:t=>this.raiseError(t,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.sourcePositions&&this.props.getSourcePosition===y||!this.props.targetPositions&&this.props.getTargetPosition===C}})}draw(t){let{widthUnits:e,widthScale:i,widthMinPixels:o,widthMaxPixels:s,greatCircle:r,wrapLongitude:n,numSegments:l}=this.props,c={absoluteHeight:"absolute"===this.props.heightMode,numSegments:l,rowIndexOffset:0,widthUnits:a.p5[e],widthScale:i,widthMinPixels:o,widthMaxPixels:s,greatCircle:r,useShortestPath:n&&!this.state.preproject&&this.state.sourceCrs?.signature==="WGS84"},g=this.state.model;g.shaderInputs.setProps({arc:c}),g.setVertexCount(2*l),this.state.columns?this.state.columns.draw(g,this.context.renderPass,t=>g.shaderInputs.setProps({arc:{rowIndexOffset:t}}),this.getModelDrawOptions(g,t),this.getNumInstances()):g.draw(this.context.renderPass,this.getModelDrawOptions(g,t))}_getModel(){return new(this.state.columns?c.X:l.A)(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),topology:"triangle-strip",enforceMatchingVectorLengths:!!this.state.columns,inferDrawCount:this.state.columns?"instance":"no",isInstanced:!0})}}_.layerName="ArcLayer",_.defaultProps=A;let S=_;var b=i(779091),w=i(586982),R=i(987115),L=i(544771),I=i(682759),T=i(500291),O=i(843874),E=i(666043);function z(t,e){if(!Number.isFinite(t)||t<=0)throw Error(`${e} must be greater than zero`)}function D(t,e,i=1){if(!Number.isInteger(t)||t<i)throw Error(`${e} must be an integer >= ${i}`)}function N(t,e){return t>65535?new Uint32Array(e):new Uint16Array(e)}class M extends E.V{constructor(t={}){let e=t.size||[1,1,1];z(e[0],"size[0]"),z(e[1],"size[1]"),z(e[2],"size[2]");let i=[e[0]/2,e[1]/2,e[2]/2],o=[],s=[],r=[],n=[];for(let t of[{n:[1,0,0],u:[0,0,-1],v:[0,1,0],h1:i[2],h2:i[1]},{n:[-1,0,0],u:[0,0,1],v:[0,1,0],h1:i[2],h2:i[1]},{n:[0,1,0],u:[1,0,0],v:[0,0,-1],h1:i[0],h2:i[2]},{n:[0,-1,0],u:[1,0,0],v:[0,0,1],h1:i[0],h2:i[2]},{n:[0,0,1],u:[1,0,0],v:[0,1,0],h1:i[0],h2:i[1]},{n:[0,0,-1],u:[-1,0,0],v:[0,1,0],h1:i[0],h2:i[1]}]){let e=o.length/3;for(let[e,n,a,l]of[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]])o.push(t.n[0]*i[0]+t.u[0]*t.h1*e+t.v[0]*t.h2*n,t.n[1]*i[1]+t.u[1]*t.h1*e+t.v[1]*t.h2*n,t.n[2]*i[2]+t.u[2]*t.h1*e+t.v[2]*t.h2*n),s.push(...t.n),r.push(a,l);n.push(e,e+1,e+2,e,e+2,e+3)}super({id:t.id,topology:"triangle-list",indices:N(24,n),attributes:{POSITION:{size:3,value:new Float32Array(o)},NORMAL:{size:3,value:new Float32Array(s)},TEXCOORD_0:{size:2,value:new Float32Array(r)},...t.attributes}})}}class j extends M{constructor(t={}){let e=t.size??1;super({...t,size:[e,e,e]})}}E.V,E.V,E.V,E.V;class G extends E.V{constructor(t){let{sample:e,normal:i,uSegments:o=32,vSegments:s=32,periodicU:r=!1,periodicV:n=!1}=t;D(o,"uSegments"),D(s,"vSegments");let a=(o+1)*(s+1),l=o*s*6;if(!Number.isSafeInteger(l)||l>0xffffffff)throw RangeError("Surface exceeds 32-bit index-buffer length");if(!Number.isSafeInteger(a)||a>0xffffffff)throw RangeError("Surface exceeds 32-bit indexing");let c=new Float32Array(3*a),g=new Float32Array(3*a),u=new Float32Array(2*a),d=(t,e)=>e?(t%1+1)%1:Math.max(0,Math.min(1,t)),h=(t,i)=>F(e(d(t,r),d(i,n))),f=0;for(let t=0;t<=s;t++)for(let e=0;e<=o;e++,f++){let a,l=e/o,p=t/s,x=d(l,r),m=d(p,n);if(c.set(h(x,m),3*f),i)a=F(i(x,m));else{let t=h(x-1e-5,m),e=h(x+1e-5,m),i=h(x,m-1e-5),o=h(x,m+1e-5),s=k(e.map((e,i)=>e-t[i])),r=k(o.map((t,e)=>t-i[e]));a=[s[1]*r[2]-s[2]*r[1],s[2]*r[0]-s[0]*r[2],s[0]*r[1]-s[1]*r[0]]}g.set(k(a),3*f),u.set([l,p],2*f)}for(let t of c)if(!Number.isFinite(t))throw RangeError("Positions must be representable as Float32");let p=a>65535?new Uint32Array(l):new Uint16Array(l),x=o+1,m=0;for(let t=0;t<s;t++)for(let e=0;e<o;e++){let i=t*x+e,o=i+1,s=i+x,r=s+1;p[m++]=i,p[m++]=o,p[m++]=r,p[m++]=i,p[m++]=r,p[m++]=s}super({id:t.id,topology:"triangle-list",indices:p,attributes:{POSITION:{size:3,value:c},NORMAL:{size:3,value:g},TEXCOORD_0:{size:2,value:u},...t.attributes}})}}function F(t){if(!t||3!==t.length||!Array.from(t).every(Number.isFinite))throw RangeError("Surface samples and normals must be finite triples");return Array.from(t)}function k(t){let e=Math.max(...t.map(Math.abs));if(!e)return[0,0,0];let i=t.map(t=>t/e),o=Math.hypot(...i);return i.map(t=>0===t?0:t/o)}O.V2;class V extends O.V2{constructor(t={}){let e=new j({size:2}),i=new Uint32Array(24),o=[4,5,2,3,0,1];for(let t=0;t<i.length;t++)i[t]=o[Math.floor(t/4)];e.attributes.faceIndex={size:1,value:i},!1===t.indices&&(e.attributes.COLOR_0={size:3,value:new Float32Array(Array.from(e.attributes.POSITION.value,t=>(t+1)/2))});let s=!1===t.indices?function(t){if(!t.indices)return t;let e=t.indices.value,i={};for(let[o,s]of Object.entries(t.attributes)){if(!s)continue;if(s.constant||!s.size){i[o]=s;continue}let t=new s.value.constructor(e.length*s.size);for(let i=0;i<e.length;i++)for(let o=0;o<s.size;o++)t[i*s.size+o]=s.value[Number(e[i])*s.size+o];i[o]={...s,value:t}}return{attributes:i}}(e):e;super({id:t.id,topology:e.topology,indices:!1===t.indices?void 0:e.indices,attributes:function(t,e={}){let i={};for(let[e,o]of Object.entries(t))o&&(i[e]=o);return{...i,...e}}(s.attributes,t.attributes)})}}O.V2,O.V2,O.V2,O.V2;class H extends O.V2{constructor(t={}){let e=new V,i=e.attributes.NORMAL.value,o=e.indices.value,s=[];for(let t=0;t<o.length;t+=3){let e=o.subarray(t,t+3);Array.from(e).every(t=>i[3*t+2]<0)||s.push(...e)}super({id:t.id,topology:e.topology,indices:new Uint16Array(s),attributes:e.attributes})}}class U extends T.A{_updateGeometry(){let t=new H;this._setFillGeometry(t)}draw(t){let{elevationScale:e,extruded:i,offset:o,coverage:s,cellSize:r,angle:n,radiusUnits:l}=this.props,c=this.state.fillModel,g={radius:r/2,radiusUnits:a.p5[l],angle:n,offset:o,extruded:i,stroked:!1,coverage:s,elevationScale:e,edgeDistance:1,isStroke:!1,widthUnits:0,widthScale:0,widthMinPixels:0,widthMaxPixels:0,rowIndexOffset:0};c.shaderInputs.setProps({column:g}),this.drawModel(c,t)}}U.layerName="GridCellLayer",U.defaultProps={cellSize:{type:"number",min:0,value:1e3},offset:{type:"array",value:[1,1]}};let W=U;var Z=i(948314),X=i(819751),B=i(551236),K=i(946731),q=i(563744),J=i(475027),Y=i(601592)},544771(t,e,i){i.d(e,{A:()=>L});var o=i(591222),s=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(487238),g=i(843874),u=i(588867),d=i(159448),h=i(67645),f=i(60608);let p=[0,0,0,255],x={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:p,size:4}};function m(t){return Object.keys((0,h.S)(t,x)).length>0}class v extends f.h{constructor(t){super(t,x,"PointCloud")}}let P=`\
layout(std140) uniform pointCloudUniforms {
  float radiusPixels;
  highp int sizeUnits;
  highp uint rowIndexOffset;
} pointCloud;
`,y={name:"pointCloud",source:"",vs:P,fs:P,uniformTypes:{radiusPixels:"f32",sizeUnits:"i32",rowIndexOffset:"u32"}},C=`\
#version 300 es
#define SHADER_NAME point-cloud-layer-vertex-shader
in vec3 positions;
in vec3 instanceNormals;
in vec4 instanceColors;
in vec3 instancePositions;
in vec3 instancePositions64Low;
out vec4 vColor;
out vec2 unitPosition;
void main(void) {
geometry.worldPosition = instancePositions;
geometry.normal = project_normal(instanceNormals);
unitPosition = positions.xy;
geometry.uv = unitPosition;
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + pointCloud.rowIndexOffset);
vec3 offset = vec3(positions.xy * project_size_to_pixel(pointCloud.radiusPixels, pointCloud.sizeUnits), 0.0);
DECKGL_FILTER_SIZE(offset, geometry);
#ifdef ANTIALIASING
float triangleRadiusPixels = length(offset.xy);
if (triangleRadiusPixels > 0.0) {
float coverageScale = 1.0 + 1.0 / project.devicePixelRatio / triangleRadiusPixels;
offset.xy *= coverageScale;
unitPosition *= coverageScale;
geometry.uv = unitPosition;
}
#endif
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, vec3(0.), geometry.position);
gl_Position = project_globe_billboard_clipspace(gl_Position, geometry.position.xyz);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);
if (project_globe_is_occluded(geometry.position.xyz)) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
vec3 lightColor = lighting_getLightColor(instanceColors.rgb, project.cameraPosition, geometry.position.xyz, geometry.normal);
vColor = vec4(lightColor, instanceColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,A=`\
#version 300 es
#define SHADER_NAME point-cloud-layer-fragment-shader
precision highp float;
in vec4 vColor;
in vec2 unitPosition;
out vec4 fragColor;
void main(void) {
geometry.uv = unitPosition.xy;
float distToCenter = length(unitPosition);
#ifdef ANTIALIASING
float edgePixels = (1.0 - distToCenter) / max(fwidth(distToCenter), 1e-6);
if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
#else
if (distToCenter > 1.0) {
#endif
discard;
}
fragColor = vColor;
#ifdef ANTIALIASING
fragColor.a *= smoothedge(0.0, edgePixels);
#endif
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,_=`\
struct PointCloudUniforms {
  radiusPixels: f32,
  sizeUnits: i32,
  rowIndexOffset: u32,
};

@group(0) @binding(0)
var<uniform> pointCloudUniforms: PointCloudUniforms;

struct Attributes {
  @builtin(instance_index) instanceIndex : u32,
  @builtin(vertex_index) vertexIndex : u32,
  @location(0) positions: vec3<f32>,
  @location(1) instancePositions: vec3<f32>,
  @location(2) instancePositions64Low: vec3<f32>,
  @location(3) instanceNormals: vec3<f32>,
  @location(4) instanceColors: vec4<f32>,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vColor: vec4<f32>,
  @location(1) unitPosition: vec2<f32>,
  @location(2) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;

  geometry.worldPosition = attributes.instancePositions;

  let centerResult = project_position_to_clipspace_and_commonspace(
    attributes.instancePositions,
    attributes.instancePositions64Low,
    vec3<f32>(0.0)
  );
  geometry.position = centerResult.commonPosition;
  geometry.normal = project_normal(attributes.instanceNormals);

  // Position on the enclosing triangle. Its edges are tangent to the unit circle.
  varyings.unitPosition = attributes.positions.xy;
  geometry.uv = varyings.unitPosition;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.instanceIndex + pointCloudUniforms.rowIndexOffset);

  // Find the center of the point and add the current vertex
#ifdef ANTIALIASING
  var offset = vec3<f32>(
#else
  var offset = vec3<f32>(
#endif
    attributes.positions.xy *
      project_unit_size_to_pixel(pointCloudUniforms.radiusPixels, pointCloudUniforms.sizeUnits),
    0.0
  );
  DECKGL_FILTER_SIZE(&offset, geometry);
#ifdef ANTIALIASING
  let triangleRadiusPixels = length(offset.xy);
  if (triangleRadiusPixels > 0.0) {
    // The triangle's inradius is half its vertex radius. Scaling its vertex radius by one device
    // pixel therefore adds half a device pixel around all three tangent points.
    let coverageScale = 1.0 + 1.0 / project.devicePixelRatio / triangleRadiusPixels;
    offset *= coverageScale;
    varyings.unitPosition *= coverageScale;
    geometry.uv = varyings.unitPosition;
  }
#endif

  varyings.position = project_globe_billboard_clipspace(centerResult.clipPosition, geometry.position.xyz);
  // DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
  let clipPixels = project_pixel_size_to_clipspace(offset.xy);
  varyings.position.x += clipPixels.x;
  varyings.position.y += clipPixels.y;
  // Points always face the camera, so culling cannot hide the ones behind the globe
  if (project_globe_is_occluded(geometry.position.xyz)) {
    varyings.position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
  }

  // Apply lighting
  let lightColor = lighting_getLightColor2(attributes.instanceColors.rgb, project.cameraPosition, geometry.position.xyz, geometry.normal);

  // Apply opacity to instance color, or return instance picking color
  varyings.vColor = vec4(lightColor, attributes.instanceColors.a * layer.opacity);
  // DECKGL_FILTER_COLOR(vColor, geometry);
  varyings.pickingColor = geometry.pickingColor;

  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);

  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  fragmentGeometry.uv = varyings.unitPosition;

  let distToCenter = length(varyings.unitPosition);
#ifdef ANTIALIASING
  let edgePixels = (1.0 - distToCenter) / max(fwidth(distToCenter), 1e-6);
  if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
#else
  if (distToCenter > 1.0) {
#endif
    discard;
  }

  var fragColor: vec4<f32>;

  fragColor = varyings.vColor;

#ifdef ANTIALIASING
  fragColor.a *= smoothedge(0.0, edgePixels);
#endif

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(varyings.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(varyings.pickingColor, varyings.position);
  }

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedObjectColor))) {
      let highLightAlpha = picking.highlightColor.a;
      let blendedAlpha = highLightAlpha + fragColor.a * (1.0 - highLightAlpha);
      if (blendedAlpha > 0.0) {
        let highLightRatio = highLightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highLightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  // Apply premultiplied alpha as required by transparent canvas
  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);
  fragColor = deckgl_premultiplied_alpha(fragColor);
  return fragColor;
}
`,S=t=>t.position,b=[0,0,1];function w(t){let{header:e,attributes:i}=t;if(e&&i&&(t.length=e.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:t,value:e}=i.COLOR_0;i.instanceColors={size:t,type:"unorm8",value:e}}}class R extends o.A{_getAttributeManager(){return m(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(t){this.state.columns?.destroy(),super.finalizeState(t),this.state.geometry?.destroy()}getShaders(){let{antialiasing:t}=this.props;return super.getShaders({vs:C,fs:A,source:_,defines:t?{ANTIALIASING:1}:{},modules:[s.A,r.A,c.J,n.Ay,y]})}initializeState(){m(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:b},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:p}})}updateState(t){if(m(this.props))return void this.updateColumnState(t);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:e,props:i,oldProps:o}=t;super.updateState(t),(e.extensionsChanged||i.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),e.dataChanged&&w(i.data)}updateColumnState(t){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");t.changeFlags.dataChanged&&w(this.props.data);let e=!this.state.columns;e&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new v(this.context.device)),(e||t.changeFlags.extensionsChanged||t.props.antialiasing!==t.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(t,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:t=>this.raiseError(t,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===S&&!i?.getPosition&&!i?.instancePositions}})}draw(t){let{pointSize:e,sizeUnits:i}=this.props,o=this.state.model,s={sizeUnits:a.p5[i],radiusPixels:e,rowIndexOffset:0};o.shaderInputs.setProps({pointCloud:s}),this.state.columns?this.state.columns.draw(o,this.context.renderPass,t=>o.shaderInputs.setProps({pointCloud:{rowIndexOffset:t}}),this.getModelDrawOptions(o,t),this.getNumInstances()):o.draw(this.context.renderPass,this.getModelDrawOptions(o,t))}_getModel(){let t=[];for(let e=0;e<3;e++){let i=e/3*Math.PI*2;t.push(2*Math.cos(i),2*Math.sin(i),0)}let e=new g.V2({topology:"triangle-list",attributes:{positions:new Float32Array(t)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,u.M)(this.context.device,e),new d.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:e})}}R.layerName="PointCloudLayer",R.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:S},getNormal:{type:"accessor",arrow:!0,value:b},getColor:{type:"accessor",arrow:!0,value:p},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0};let L=R},819751(t,e,i){i.d(e,{A:()=>f});var o=i(259452),s=i(953439),r=i(563744),n=i(948314),a=i(941661),l=i(206053);function c(t,e){return e?Array.isArray(t)?[!0,...t]:t&&"object"==typeof t?{...t,_normalizedColors:!0}:[!0,t]:t}let g=[0,0,0,255],u=[0,0,0,255],d={stroked:!0,filled:!0,extruded:!1,elevationScale:1,wireframe:!1,_normalize:!0,_projectionTolerance:{type:"number",value:0,min:0},_windingOrder:"CW",lineWidthUnits:"meters",lineWidthScale:1,lineWidthMinPixels:0,lineWidthMaxPixels:Number.MAX_SAFE_INTEGER,lineJointRounded:!1,lineMiterLimit:4,lineAntialiasing:!1,getPolygon:{type:"accessor",arrow:"row",value:t=>t.polygon},getFillColor:{type:"accessor",arrow:"row-color",value:u},getLineColor:{type:"accessor",arrow:"row-color",value:g},getLineWidth:{type:"accessor",arrow:"row",value:1},getElevation:{type:"accessor",arrow:"row",value:1e3},material:!0};class h extends o.A{initializeState(){this.state={paths:[],pathsDiff:null}}updateState({changeFlags:t}){let e=t.dataChanged||t.updateTriggersChanged&&(t.updateTriggersChanged.all||t.updateTriggersChanged.getPolygon);if(e&&Array.isArray(t.dataChanged)){let e=this.state.paths.slice(),i=t.dataChanged.map(t=>(0,l.J)({data:e,getIndex:t=>t.__source.index,dataRange:t,replace:this._getPaths(t)}));this.setState({paths:e,pathsDiff:i})}else e&&this.setState({paths:this._getPaths(),pathsDiff:null})}_getPaths(t={}){let{data:e,getPolygon:i,positionFormat:o,_normalize:r}=this.props,n=[],l="XY"===o?2:3,{startRow:c,endRow:g}=t,{iterable:u,objectInfo:d}=(0,s.X)(e,c,g);for(let t of u){d.index++;let e=i(t,d);r&&(e=a.S8(e,l));let{holeIndices:o}=e,s=e.positions||e;if(o)for(let e=0;e<=o.length;e++){let i=s.slice(o[e-1]||0,o[e]||s.length);n.push(this.getSubLayerRow({path:i},t,d.index))}else n.push(this.getSubLayerRow({path:s},t,d.index))}return n}renderLayers(){let{data:t,_dataDiff:e,stroked:i,filled:o,extruded:s,wireframe:a,_normalize:l,_windingOrder:d,elevationScale:h,transitions:f,positionFormat:p}=this.props,{lineWidthUnits:x,lineWidthScale:m,lineWidthMinPixels:v,lineWidthMaxPixels:P,lineJointRounded:y,lineMiterLimit:C,lineAntialiasing:A,lineDashJustified:_}=this.props,{getFillColor:S,getLineColor:b,getLineWidth:w,getElevation:R,getPolygon:L,updateTriggers:I,material:T}=this.props,{paths:O,pathsDiff:E}=this.state,z=this.props._subLayerProps?.fill?.colorFormat==="RGB"?3:4,D=this.props._subLayerProps?.stroke?.colorFormat==="RGB"?3:4,N=this.getSubLayerColorAccessor(S,u,z),M=this.getSubLayerColorAccessor(b,g,z),j=this.getSubLayerColorAccessor(b,g,D),G=c(I?.getFillColor,N!==S),F=c(I?.getLineColor,M!==b),k=c(I?.getLineColor,j!==b),V=this.getSubLayerClass("fill",r.A),H=this.getSubLayerClass("stroke",n.A),U=this.shouldRenderSubLayer("fill",O)&&new V({_dataDiff:e,dataComparator:this.props.dataComparator,extruded:s,elevationScale:h,filled:o,wireframe:a,_normalize:l,_projectionTolerance:this.props._projectionTolerance,_windingOrder:d,getElevation:R,getFillColor:N,getLineColor:s&&a?M:g,material:T,transitions:f},this.getSubLayerProps({id:"fill",updateTriggers:I&&{getPolygon:I.getPolygon,getElevation:I.getElevation,getFillColor:G,lineColors:s&&a,getLineColor:F}}),{data:t,positionFormat:p,getPolygon:L}),W=!s&&i&&this.shouldRenderSubLayer("stroke",O)&&new H({_dataDiff:E&&(()=>E),widthUnits:x,widthScale:m,widthMinPixels:v,widthMaxPixels:P,jointRounded:y,miterLimit:C,antialiasing:A,dashJustified:_,_pathType:this.props._projectionTolerance?null:"loop",_projectionTolerance:this.props._projectionTolerance,_projectionNoCut:!!this.props._projectionTolerance,transitions:f&&{getWidth:f.getLineWidth,getColor:f.getLineColor,getPath:f.getPolygon},getColor:this.getSubLayerAccessor(j),getWidth:this.getSubLayerAccessor(w)},this.getSubLayerProps({id:"stroke",updateTriggers:I&&{getWidth:I.getLineWidth,getColor:k}}),{data:O,positionFormat:p,getPath:t=>t.path});return[!s&&U,W,s&&U]}}h.layerName="PolygonLayer",h.defaultProps=d;let f=h},378168(t,e,i){i.d(e,{w:()=>a});var o=i(289907),s=i(825261),r=i(996489),n=i(263484);let a={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[s.x,o.$n],source:r.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:t=>({...a.defaultUniforms,...t})}}}]);
"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["61013"],{563429(e,t,i){i.r(t),i.d(t,{IconLayer:()=>w.A,_MultiIconLayer:()=>q.A,ColumnLayer:()=>T.A,TextLayer:()=>B.A,GridCellLayer:()=>Z,ArcLayer:()=>b,PointCloudLayer:()=>L.A,PolygonLayer:()=>W.A,LineLayer:()=>I.A,ScatterplotLayer:()=>R.A,PathLayer:()=>H.A,_TextBackgroundLayer:()=>J.A,BitmapLayer:()=>A.A,GeoJsonLayer:()=>X.A,SolidPolygonLayer:()=>K.A});var o=i(666260),s=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(460167),u=i(67645),g=i(60608);let d=[0,0,0,255],h={sourcePositions:{attribute:"instanceSourcePositions",accessor:"getSourcePosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},targetPositions:{attribute:"instanceTargetPositions",accessor:"getTargetPosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},sourceColors:{attribute:"instanceSourceColors",accessor:"getSourceColor",arrowAccessor:!0,semantic:"color",defaultColor:d,size:4},targetColors:{attribute:"instanceTargetColors",accessor:"getTargetColor",arrowAccessor:!0,semantic:"color",defaultColor:d,size:4},widths:{attribute:"instanceWidths",accessor:"getWidth",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},heights:{attribute:"instanceHeights",accessor:"getHeight",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1},tilts:{attribute:"instanceTilts",accessor:"getTilt",arrowAccessor:!0,semantic:"scalar",size:1}};class p extends g.h{constructor(e,t={}){super(e,{...h,...t},"Arc")}}let f=`\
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
`,m={name:"arc",source:`\
struct ArcUniforms {
  rowIndexOffset: u32,
  absoluteHeight: f32,
  greatCircle: f32,
  useShortestPath: f32,
  numSegments: f32,
  widthScale: f32,
  widthMinPixels: f32,
  widthMaxPixels: f32,
  widthUnits: i32,
};

@group(0) @binding(auto) var<uniform> arc: ArcUniforms;
`,vs:f,fs:f,uniformTypes:{rowIndexOffset:"u32",absoluteHeight:"f32",greatCircle:"f32",useShortestPath:"f32",numSegments:"f32",widthScale:"f32",widthMinPixels:"f32",widthMaxPixels:"f32",widthUnits:"i32"}},x=`\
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
  if (arc.absoluteHeight != 0.0) {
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

  if (arc.absoluteHeight != 0.0) {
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
    (arc.greatCircle != 0.0 || project.projectionMode == PROJECTION_MODE_GLOBE) &&
    project.coordinateFrame == COORDINATE_SYSTEM_GEODETIC && project.projectionMode != PROJECTION_MODE_GEODETIC_OFFSETS
  ) {
    let source = project_globe_(vec3<f32>(attributes.instanceSourcePositions.xy, 0.0));
    let targetPosition = project_globe_(vec3<f32>(attributes.instanceTargetPositions.xy, 0.0));
    let angularDistance = getAngularDistance(
      attributes.instanceSourcePositions.xy,
      attributes.instanceTargetPositions.xy
    );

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

    if (abs(currentPosition.x - previousPosition.x) > 180.0) {
      indexDirection = -1.0;
      isValid = 0.0;
    } else if (abs(currentPosition.x - nextPosition.x) > 180.0) {
      indexDirection = 1.0;
      isValid = 0.0;
    }
    nextPosition = select(nextPosition, previousPosition, indexDirection < 0.0);
    nextRatio = select(nextRatio, previousRatio, indexDirection < 0.0);

    if (isValid == 0.0) {
      // Split at the antimeridian.
      nextPosition.x += select(360.0, -360.0, nextPosition.x > 0.0);
      let ratio = (
        select(-180.0, 180.0, currentPosition.x > 0.0) - currentPosition.x
      ) / (nextPosition.x - currentPosition.x);
      currentPosition = mix(currentPosition, nextPosition, ratio);
      segmentRatio = mix(segmentRatio, nextRatio, ratio);
    }

    let currentPosition64Low = mix(
      attributes.instanceSourcePositions64Low,
      attributes.instanceTargetPositions64Low,
      segmentRatio
    );
    let nextPosition64Low = mix(
      attributes.instanceSourcePositions64Low,
      attributes.instanceTargetPositions64Low,
      nextRatio
    );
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
    if (arc.useShortestPath != 0.0) {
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
    if (arc.useShortestPath != 0.0) {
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

    if (arc.useShortestPath != 0.0 && nextPosition.x < antimeridianX) {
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
    return vec4<f32>(varyings.pickingColor, 1.0);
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
vec3 prevPos = interpolateGreatCircle(instanceSourcePositions, instanceTargetPositions, source, target, angularDist, prevSegmentRatio);
vec3 currPos = interpolateGreatCircle(instanceSourcePositions, instanceTargetPositions, source, target, angularDist, segmentRatio);
vec3 nextPos = interpolateGreatCircle(instanceSourcePositions, instanceTargetPositions, source, target, angularDist, nextSegmentRatio);
if (abs(currPos.x - prevPos.x) > 180.0) {
indexDir = -1.0;
isValid = 0.0;
} else if (abs(currPos.x - nextPos.x) > 180.0) {
indexDir = 1.0;
isValid = 0.0;
}
nextPos = indexDir < 0.0 ? prevPos : nextPos;
nextSegmentRatio = indexDir < 0.0 ? prevSegmentRatio : nextSegmentRatio;
if (isValid == 0.0) {
nextPos.x += nextPos.x > 0.0 ? -360.0 : 360.0;
float t = ((currPos.x > 0.0 ? 180.0 : -180.0) - currPos.x) / (nextPos.x - currPos.x);
currPos = mix(currPos, nextPos, t);
segmentRatio = mix(segmentRatio, nextSegmentRatio, t);
}
vec3 currPos64Low = mix(instanceSourcePositions64Low, instanceTargetPositions64Low, segmentRatio);
vec3 nextPos64Low = mix(instanceSourcePositions64Low, instanceTargetPositions64Low, nextSegmentRatio);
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
`,y=e=>e.sourcePosition,C=e=>e.targetPosition,_={sourcePositions:{type:"object",value:null,optional:!0},targetPositions:{type:"object",value:null,optional:!0},sourceColors:{type:"object",value:null,optional:!0},targetColors:{type:"object",value:null,optional:!0},widths:{type:"object",value:null,optional:!0},heights:{type:"object",value:null,optional:!0},tilts:{type:"object",value:null,optional:!0},getSourcePosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:y},getTargetPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:C},getSourceColor:{type:"accessor",arrow:!0,value:d},getTargetColor:{type:"accessor",arrow:!0,value:d},getWidth:{type:"accessor",arrow:!0,value:1},getHeight:{type:"accessor",arrow:!0,value:1},getTilt:{type:"accessor",arrow:!0,value:0},heightMode:"relative",greatCircle:!1,numSegments:{type:"number",value:50,min:1},widthUnits:"pixels",widthScale:{type:"number",value:1,min:0},widthMinPixels:{type:"number",value:0,min:0},widthMaxPixels:{type:"number",value:Number.MAX_SAFE_INTEGER,min:0},antialiasing:!1};class S extends o.A{_getAttributeManager(){return this.hasColumns()?null:super._getAttributeManager()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e)}getBounds(){return this.state?.columns?this.state.columns.getBounds():this.getAttributeManager()?.getBounds(["instanceSourcePositions","instanceTargetPositions"])}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:v,fs:P,source:x,defines:e?{ANTIALIASING:1}:{},modules:[s.A,r.A,n.Ay,m]})}get wrapLongitude(){return!1}initializeState(){if(this.hasColumns()){if(this.props.extensions.length)throw Error("Arc Arrow columns do not support extensions");return}this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instanceSourcePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getSourcePosition"},instanceTargetPositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getTargetPosition"},instanceSourceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getSourceColor",semanticType:"color",defaultValue:d},instanceTargetColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getTargetColor",semanticType:"color",defaultValue:d},instanceWidths:{size:1,transition:!0,accessor:"getWidth",defaultValue:1},instanceHeights:{size:1,transition:!0,accessor:"getHeight",defaultValue:1},instanceTilts:{size:1,transition:!0,accessor:"getTilt",defaultValue:0}})}updateState(e){if(this.hasColumns())return void this.updateColumnState(e);this.restoreAccessorState(),super.updateState(e);let{props:t,oldProps:i,changeFlags:o}=e;(o.extensionsChanged||t.antialiasing!==i.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}restoreAccessorState(){this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel())}getExtraColumnDefinitions(){}hasColumns(){var e,t;let i;return e=this.props,i=(t=this.getExtraColumnDefinitions())?{...h,...t}:h,Object.keys((0,u.S)(e,i)).length>0}updateColumnState(e){if(this.props.extensions.length)throw Error("Arc Arrow columns do not support extensions");let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new p(this.context.device,this.getExtraColumnDefinitions())),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel()),this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.sourcePositions&&this.props.getSourcePosition===y||!this.props.targetPositions&&this.props.getTargetPosition===C}})}draw({uniforms:e}){let{widthUnits:t,widthScale:i,widthMinPixels:o,widthMaxPixels:s,greatCircle:r,wrapLongitude:n,numSegments:l}=this.props,c={absoluteHeight:"absolute"===this.props.heightMode,numSegments:l,rowIndexOffset:0,widthUnits:a.p5[t],widthScale:i,widthMinPixels:o,widthMaxPixels:s,greatCircle:r,useShortestPath:n&&!this.state.preproject&&this.state.sourceCrs?.signature==="WGS84"},u=this.state.model;u.shaderInputs.setProps({arc:c}),u.setVertexCount(2*l),this.state.columns?this.state.columns.draw(u,this.context.renderPass,e=>{u.setInstanceCount(Math.min(u.instanceCount,Math.max(0,this.getNumInstances()-e))),u.shaderInputs.setProps({arc:{rowIndexOffset:e}})}):u.draw(this.context.renderPass)}_getModel(){return new(this.state.columns?c.X:l.A)(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),topology:"triangle-strip",enforceMatchingVectorLengths:!!this.state.columns,inferDrawCount:this.state.columns?"instance":"no",isInstanced:!0})}}S.layerName="ArcLayer",S.defaultProps=_;let b=S;var A=i(414699),w=i(586982),I=i(987115),L=i(544771),R=i(682759),T=i(500291),E=i(522629);function O(e,t){if(!Number.isFinite(e)||e<=0)throw Error(`${t} must be greater than zero`)}function z(e,t,i=1){if(!Number.isInteger(e)||e<i)throw Error(`${t} must be an integer >= ${i}`)}function D(e,t){return e>65535?new Uint32Array(t):new Uint16Array(t)}class M extends E.V{constructor(e={}){let t=e.size||[1,1,1];O(t[0],"size[0]"),O(t[1],"size[1]"),O(t[2],"size[2]");let i=[t[0]/2,t[1]/2,t[2]/2],o=[],s=[],r=[],n=[];for(let e of[{n:[1,0,0],u:[0,0,-1],v:[0,1,0],h1:i[2],h2:i[1]},{n:[-1,0,0],u:[0,0,1],v:[0,1,0],h1:i[2],h2:i[1]},{n:[0,1,0],u:[1,0,0],v:[0,0,-1],h1:i[0],h2:i[2]},{n:[0,-1,0],u:[1,0,0],v:[0,0,1],h1:i[0],h2:i[2]},{n:[0,0,1],u:[1,0,0],v:[0,1,0],h1:i[0],h2:i[1]},{n:[0,0,-1],u:[-1,0,0],v:[0,1,0],h1:i[0],h2:i[1]}]){let t=o.length/3;for(let[t,n,a,l]of[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]])o.push(e.n[0]*i[0]+e.u[0]*e.h1*t+e.v[0]*e.h2*n,e.n[1]*i[1]+e.u[1]*e.h1*t+e.v[1]*e.h2*n,e.n[2]*i[2]+e.u[2]*e.h1*t+e.v[2]*e.h2*n),s.push(...e.n),r.push(a,l);n.push(t,t+1,t+2,t,t+2,t+3)}super({id:e.id,topology:"triangle-list",indices:D(24,n),attributes:{POSITION:{size:3,value:new Float32Array(o)},NORMAL:{size:3,value:new Float32Array(s)},TEXCOORD_0:{size:2,value:new Float32Array(r)},...e.attributes}})}}class N extends M{constructor(e={}){let t=e.size??1;super({...e,size:[t,t,t]})}}E.V,E.V,E.V,E.V;class j extends E.V{constructor(e){let{sample:t,normal:i,uSegments:o=32,vSegments:s=32,periodicU:r=!1,periodicV:n=!1}=e;z(o,"uSegments"),z(s,"vSegments");let a=(o+1)*(s+1),l=o*s*6;if(!Number.isSafeInteger(l)||l>0xffffffff)throw RangeError("Surface exceeds 32-bit index-buffer length");if(!Number.isSafeInteger(a)||a>0xffffffff)throw RangeError("Surface exceeds 32-bit indexing");let c=new Float32Array(3*a),u=new Float32Array(3*a),g=new Float32Array(2*a),d=(e,t)=>t?(e%1+1)%1:Math.max(0,Math.min(1,e)),h=(e,i)=>F(t(d(e,r),d(i,n))),p=0;for(let e=0;e<=s;e++)for(let t=0;t<=o;t++,p++){let a,l=t/o,f=e/s,m=d(l,r),x=d(f,n);if(c.set(h(m,x),3*p),i)a=F(i(m,x));else{let e=h(m-1e-5,x),t=h(m+1e-5,x),i=h(m,x-1e-5),o=h(m,x+1e-5),s=G(t.map((t,i)=>t-e[i])),r=G(o.map((e,t)=>e-i[t]));a=[s[1]*r[2]-s[2]*r[1],s[2]*r[0]-s[0]*r[2],s[0]*r[1]-s[1]*r[0]]}u.set(G(a),3*p),g.set([l,f],2*p)}for(let e of c)if(!Number.isFinite(e))throw RangeError("Positions must be representable as Float32");let f=a>65535?new Uint32Array(l):new Uint16Array(l),m=o+1,x=0;for(let e=0;e<s;e++)for(let t=0;t<o;t++){let i=e*m+t,o=i+1,s=i+m,r=s+1;f[x++]=i,f[x++]=o,f[x++]=r,f[x++]=i,f[x++]=r,f[x++]=s}super({id:e.id,topology:"triangle-list",indices:f,attributes:{POSITION:{size:3,value:c},NORMAL:{size:3,value:u},TEXCOORD_0:{size:2,value:g},...e.attributes}})}}function F(e){if(!e||3!==e.length||!Array.from(e).every(Number.isFinite))throw RangeError("Surface samples and normals must be finite triples");return Array.from(e)}function G(e){let t=Math.max(...e.map(Math.abs));if(!t)return[0,0,0];let i=e.map(e=>e/t),o=Math.hypot(...i);return i.map(e=>0===e?0:e/o)}var k=i(25337);k.V2;class V extends k.V2{constructor(e={}){let t=new N({size:2}),i=new Uint32Array(24),o=[4,5,2,3,0,1];for(let e=0;e<i.length;e++)i[e]=o[Math.floor(e/4)];t.attributes.faceIndex={size:1,value:i},!1===e.indices&&(t.attributes.COLOR_0={size:3,value:new Float32Array(Array.from(t.attributes.POSITION.value,e=>(e+1)/2))});let s=!1===e.indices?function(e){if(!e.indices)return e;let t=e.indices.value,i={};for(let[o,s]of Object.entries(e.attributes)){if(!s)continue;if(s.constant||!s.size){i[o]=s;continue}let e=new s.value.constructor(t.length*s.size);for(let i=0;i<t.length;i++)for(let o=0;o<s.size;o++)e[i*s.size+o]=s.value[Number(t[i])*s.size+o];i[o]={...s,value:e}}return{attributes:i}}(t):t;super({id:e.id,topology:t.topology,indices:!1===e.indices?void 0:t.indices,attributes:function(e,t={}){let i={};for(let[t,o]of Object.entries(e))o&&(i[t]=o);return{...i,...t}}(s.attributes,e.attributes)})}}k.V2,k.V2,k.V2,k.V2;class U extends T.A{_updateGeometry(){let e=new V;this._setFillGeometry(e)}draw({uniforms:e}){let{elevationScale:t,extruded:i,offset:o,coverage:s,cellSize:r,angle:n,radiusUnits:l}=this.props,c=this.state.fillModel,u={radius:r/2,radiusUnits:a.p5[l],angle:n,offset:o,extruded:i,stroked:!1,coverage:s,elevationScale:t,edgeDistance:1,isStroke:!1,widthUnits:0,widthScale:0,widthMinPixels:0,widthMaxPixels:0,rowIndexOffset:0};c.shaderInputs.setProps({column:u}),this.drawModel(c)}}U.layerName="GridCellLayer",U.defaultProps={cellSize:{type:"number",min:0,value:1e3},offset:{type:"array",value:[1,1]}};let Z=U;var H=i(948314),W=i(819751),X=i(119122),B=i(70998),K=i(563744),q=i(475027),J=i(601592)},544771(e,t,i){i.d(t,{A:()=>L});var o=i(666260),s=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(487238),u=i(25337),g=i(3770),d=i(460167),h=i(67645),p=i(60608);let f=[0,0,0,255],m={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:f,size:4}};function x(e){return Object.keys((0,h.S)(e,m)).length>0}class v extends p.h{constructor(e){super(e,m,"PointCloud")}}let P=`\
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
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);
vec3 lightColor = lighting_getLightColor(instanceColors.rgb, project.cameraPosition, geometry.position.xyz, geometry.normal);
vColor = vec4(lightColor, instanceColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,_=`\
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
`,S=`\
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

  varyings.position = centerResult.clipPosition;
  // DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
  let clipPixels = project_pixel_size_to_clipspace(offset.xy);
  varyings.position.x += clipPixels.x;
  varyings.position.y += clipPixels.y;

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
    return vec4<f32>(varyings.pickingColor, 1.0);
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
`,b=e=>e.position,A=[0,0,1];function w(e){let{header:t,attributes:i}=e;if(t&&i&&(e.length=t.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:e,value:t}=i.COLOR_0;i.instanceColors={size:e,type:"unorm8",value:t}}}class I extends o.A{_getAttributeManager(){return x(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:C,fs:_,source:S,defines:e?{ANTIALIASING:1}:{},modules:[s.A,r.A,c.J,n.Ay,y]})}initializeState(){x(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:A},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:f}})}updateState(e){if(x(this.props))return void this.updateColumnState(e);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:t,props:i,oldProps:o}=e;super.updateState(e),(t.extensionsChanged||i.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),t.dataChanged&&w(i.data)}updateColumnState(e){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");e.changeFlags.dataChanged&&w(this.props.data);let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new v(this.context.device)),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===b&&!i?.getPosition&&!i?.instancePositions}})}draw({uniforms:e}){let{pointSize:t,sizeUnits:i}=this.props,o=this.state.model,s={sizeUnits:a.p5[i],radiusPixels:t,rowIndexOffset:0};o.shaderInputs.setProps({pointCloud:s}),this.state.columns?this.state.columns.draw(o,this.context.renderPass,e=>{o.setInstanceCount(Math.min(o.instanceCount,Math.max(0,this.getNumInstances()-e))),o.shaderInputs.setProps({pointCloud:{rowIndexOffset:e}})}):o.draw(this.context.renderPass)}_getModel(){let e=[];for(let t=0;t<3;t++){let i=t/3*Math.PI*2;e.push(2*Math.cos(i),2*Math.sin(i),0)}let t=new u.V2({topology:"triangle-list",attributes:{positions:new Float32Array(e)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,g.M)(this.context.device,t),new d.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:t})}}I.layerName="PointCloudLayer",I.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:b},getNormal:{type:"accessor",arrow:!0,value:A},getColor:{type:"accessor",arrow:!0,value:f},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0,radiusPixels:{deprecatedFor:"pointSize"}};let L=I},819751(e,t,i){i.d(t,{A:()=>f});var o=i(259452),s=i(603459),r=i(953439),n=i(563744),a=i(948314),l=i(941661),c=i(206053);function u(e,t){return t?Array.isArray(e)?[!0,...e]:e&&"object"==typeof e?{...e,_normalizedColors:!0}:[!0,e]:e}let g=[0,0,0,255],d=[0,0,0,255],h={stroked:!0,filled:!0,extruded:!1,elevationScale:1,wireframe:!1,_normalize:!0,_projectionTolerance:{type:"number",value:0,min:0},_windingOrder:"CW",lineWidthUnits:"meters",lineWidthScale:1,lineWidthMinPixels:0,lineWidthMaxPixels:Number.MAX_SAFE_INTEGER,lineJointRounded:!1,lineMiterLimit:4,lineAntialiasing:!1,getPolygon:{type:"accessor",arrow:"row",value:e=>e.polygon},getFillColor:{type:"accessor",arrow:"row-color",value:d},getLineColor:{type:"accessor",arrow:"row-color",value:g},getLineWidth:{type:"accessor",arrow:"row",value:1},getElevation:{type:"accessor",arrow:"row",value:1e3},material:!0};class p extends o.A{initializeState(){this.state={paths:[],pathsDiff:null},this.props.getLineDashArray&&s.A.removed("getLineDashArray","PathStyleExtension")()}updateState({changeFlags:e}){let t=e.dataChanged||e.updateTriggersChanged&&(e.updateTriggersChanged.all||e.updateTriggersChanged.getPolygon);if(t&&Array.isArray(e.dataChanged)){let t=this.state.paths.slice(),i=e.dataChanged.map(e=>(0,c.J)({data:t,getIndex:e=>e.__source.index,dataRange:e,replace:this._getPaths(e)}));this.setState({paths:t,pathsDiff:i})}else t&&this.setState({paths:this._getPaths(),pathsDiff:null})}_getPaths(e={}){let{data:t,getPolygon:i,positionFormat:o,_normalize:s}=this.props,n=[],a="XY"===o?2:3,{startRow:c,endRow:u}=e,{iterable:g,objectInfo:d}=(0,r.X)(t,c,u);for(let e of g){d.index++;let t=i(e,d);s&&(t=l.S8(t,a));let{holeIndices:o}=t,r=t.positions||t;if(o)for(let t=0;t<=o.length;t++){let i=r.slice(o[t-1]||0,o[t]||r.length);n.push(this.getSubLayerRow({path:i},e,d.index))}else n.push(this.getSubLayerRow({path:r},e,d.index))}return n}renderLayers(){let{data:e,_dataDiff:t,stroked:i,filled:o,extruded:s,wireframe:r,_normalize:l,_windingOrder:c,elevationScale:h,transitions:p,positionFormat:f}=this.props,{lineWidthUnits:m,lineWidthScale:x,lineWidthMinPixels:v,lineWidthMaxPixels:P,lineJointRounded:y,lineMiterLimit:C,lineAntialiasing:_,lineDashJustified:S}=this.props,{getFillColor:b,getLineColor:A,getLineWidth:w,getLineDashArray:I,getElevation:L,getPolygon:R,updateTriggers:T,material:E}=this.props,{paths:O,pathsDiff:z}=this.state,D=this.props._subLayerProps?.fill?.colorFormat==="RGB"?3:4,M=this.props._subLayerProps?.stroke?.colorFormat==="RGB"?3:4,N=this.getSubLayerColorAccessor(b,d,D),j=this.getSubLayerColorAccessor(A,g,D),F=this.getSubLayerColorAccessor(A,g,M),G=u(T?.getFillColor,N!==b),k=u(T?.getLineColor,j!==A),V=u(T?.getLineColor,F!==A),U=this.getSubLayerClass("fill",n.A),Z=this.getSubLayerClass("stroke",a.A),H=this.shouldRenderSubLayer("fill",O)&&new U({_dataDiff:t,dataComparator:this.props.dataComparator,extruded:s,elevationScale:h,filled:o,wireframe:r,_normalize:l,_projectionTolerance:this.props._projectionTolerance,_windingOrder:c,getElevation:L,getFillColor:N,getLineColor:s&&r?j:g,material:E,transitions:p},this.getSubLayerProps({id:"fill",updateTriggers:T&&{getPolygon:T.getPolygon,getElevation:T.getElevation,getFillColor:G,lineColors:s&&r,getLineColor:k}}),{data:e,positionFormat:f,getPolygon:R}),W=!s&&i&&this.shouldRenderSubLayer("stroke",O)&&new Z({_dataDiff:z&&(()=>z),widthUnits:m,widthScale:x,widthMinPixels:v,widthMaxPixels:P,jointRounded:y,miterLimit:C,antialiasing:_,dashJustified:S,_pathType:this.props._projectionTolerance?null:"loop",_projectionTolerance:this.props._projectionTolerance,_projectionNoCut:!!this.props._projectionTolerance,transitions:p&&{getWidth:p.getLineWidth,getColor:p.getLineColor,getPath:p.getPolygon},getColor:this.getSubLayerAccessor(F),getWidth:this.getSubLayerAccessor(w),getDashArray:this.getSubLayerAccessor(I)},this.getSubLayerProps({id:"stroke",updateTriggers:T&&{getWidth:T.getLineWidth,getColor:V,getDashArray:T.getLineDashArray}}),{data:O,positionFormat:f,getPath:e=>e.path});return[!s&&H,W,s&&H]}}p.layerName="PolygonLayer",p.defaultProps=h;let f=p},378168(e,t,i){i.d(t,{w:()=>a});var o=i(289907),s=i(825261),r=i(996489),n=i(263484);let a={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[s.x,o.$n],source:r.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:e=>({...a.defaultUniforms,...e})}}}]);
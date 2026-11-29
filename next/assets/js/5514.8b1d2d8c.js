"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["5514"],{79091(e,t,o){o.d(t,{A:()=>I});var i=o(66260),r=o(46487),s=o(84175),n=o(19754),a=o(7914),l=o(88599),c=o(8994),u=o(7036),d=o(51002),p=o(61439);class h{constructor(e){this.device=e,this.resources=[],this.attributes={},this.indices=null,this.vertexCount=0,this.version=0,this.loading=!1,this.bounds=null}async update(e,t,i,r){let s=++this.version;this.loading=!0;let n=[];try{if(e.imageMapping){let{createMappedBitmapMesh:i}=await o.e("19233").then(o.bind(o,32792));e=i({...e,bounds:e.bounds??[1,0,0,1]},t.resolution)}if(!e.positions||!e.texCoords)throw Error("Bitmap positions require texCoords");for(let t of[e.positions,e.texCoords,e.indices])if(t&&t.data.length>1)throw Error("Bitmap meshes require single chunks");let r=null,a={};for(let i of["positions","texCoords"]){let s=e[i];if(s instanceof d.M){if(!("positions"===i?["float32x2","float32x3"]:["float32x2"]).includes(s.format))throw Error(`Invalid bitmap ${i} format`);if("positions"===i&&t.transform)throw Error("Bitmap GPU positions cannot be preprojected");a[i]=s}else{let{ArrowConverter:e}=await o.e("42990").then(o.bind(o,71933)),{DataType:l,makeVector:c}=await Promise.resolve().then(o.bind(o,41934)),u=new e(this.device);if(!l.isFixedSizeList(s.type)||!("positions"===i?[2,3]:[2]).includes(s.type.listSize))throw Error(`Invalid bitmap ${i} format`);let d=await u.convert(c(s.data),{name:i,semantic:"positions"===i?"position":"numeric",format:"positions"===i?"float32x3":"float32x2",fp64:"positions"===i&&t.fp64,..."positions"===i&&{transform:e=>{r??(r=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]]);for(let t=0;t<3;t++)r[0][t]=Math.min(r[0][t],e[t]??0),r[1][t]=Math.max(r[1][t],e[t]??0);return t.transform?t.transform(e):e}}});n.push(d),a[i]=d.vector,"positions"===i&&d.residualVector&&(a.positions64Low=d.residualVector)}}a.positions64Low??(a.positions64Low=new p.z({format:"float32x3",value:new Float32Array(3)}));let l=a.positions.length;if(a.texCoords.length!==l)throw Error("Bitmap position and texCoord lengths must match");let h=null;if(e.indices instanceof d.M)h=e.indices;else if(e.indices){let{DataType:t,makeVector:i}=await Promise.resolve().then(o.bind(o,41934)),r=e.indices;if(!t.isInt(r.type)||r.type.isSigned||![16,32].includes(r.type.bitWidth))throw Error("Bitmap indices must be uint16 or uint32");let s=i(r.data),a=16===r.type.bitWidth?new Uint16Array(s.length):new Uint32Array(s.length);for(let e=0;e<s.length;e++){let t=s.get(e);if(null===t||t>=l)throw Error("Invalid bitmap index");a[e]=t}let u=16===r.type.bitWidth?"uint16":"uint32",p=this.device.createBuffer({data:a,usage:c.h.INDEX|c.h.COPY_DST,indexType:u});n.push(p),h=new d.M({type:"buffer",name:"indices",buffer:p,format:u,length:s.length,ownsBuffer:!1})}if(h&&(!["uint16","uint32"].includes(h.format)||h.byteStride!==("uint16"===h.format?2:4)))throw Error("Bitmap indices must be tightly packed uint16 or uint32");if(h?.data[0]){let e=h.data[0],t=e.buffer instanceof u.kL?e.buffer.buffer:e.buffer;if(!(t.usage&c.h.INDEX)||t.indexType!==h.format||e.byteOffset%h.byteStride)throw Error("Bitmap index buffer metadata must match its vector")}if((h?.length??l)%3)throw Error("Bitmap meshes require complete triangles");if(s!==this.version)return void n.forEach(e=>e.destroy());let g=this.resources;this.resources=n,this.attributes=a,this.indices=h,this.vertexCount=l,this.bounds=l?r:null,this.loading=!1,i(),g.forEach(e=>e.destroy())}catch(e){n.forEach(e=>e.destroy()),s===this.version&&(this.loading=!1,r(e),s===this.version&&i())}}getVertexCount(){return this.vertexCount}bind(e){if(!this.attributes.positions)return;let t=[];for(let[e,o]of Object.entries(this.attributes))o instanceof d.M&&t.push({name:e,stepMode:"vertex",byteStride:o.byteStride,attributes:[{attribute:e,format:o.format,byteOffset:0}]});e.setGeometryVectors(this.attributes,t),e.setIndexVector(this.indices),e.setVertexCount(this.vertexCount)}destroy(){this.version++,this.resources.forEach(e=>e.destroy()),this.resources=[]}}var g=o(34353),f=o(42979),m=o(49712),v=o(6053);let b=`\
layout(std140) uniform bitmapUniforms {
  vec4 bounds;
  float coordinateConversion;
  float desaturate;
  vec3 tintColor;
  vec4 transparentColor;
} bitmap;
`,y={name:"bitmap",source:`
struct BitmapUniforms {
  bounds: vec4<f32>,
  coordinateConversion: f32,
  desaturate: f32,
  tintColor: vec3<f32>,
  transparentColor: vec4<f32>,
};

@group(0) @binding(auto) var<uniform> bitmap: BitmapUniforms;
@group(0) @binding(auto) var bitmapTexture: texture_2d<f32>;
@group(0) @binding(auto) var bitmapTextureSampler: sampler;
`,vs:b,fs:b,uniformTypes:{bounds:"vec4<f32>",coordinateConversion:"f32",desaturate:"f32",tintColor:"vec3<f32>",transparentColor:"vec4<f32>"}},x=`\
struct Attributes {
  @location(0) positions: vec3<f32>,
  @location(1) positions64Low: vec3<f32>,
  @location(2) texCoords: vec2<f32>,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vTexCoord: vec2<f32>,
  @location(1) vTexPos: vec2<f32>,
  @location(2) pickingColor: vec3<f32>,
  @location(3) pickingDepth: f32,
};

// from degrees to Web Mercator
fn lnglat_to_mercator(lnglat: vec2<f32>) -> vec2<f32> {
  let x = lnglat.x;
  let y = clamp(lnglat.y, -89.9, 89.9);
  return vec2<f32>(
    radians(x) + PI,
    PI + log(tan(PI * 0.25 + radians(y) * 0.5))
  ) * WORLD_SCALE;
}

// from Web Mercator to degrees
fn mercator_to_lnglat(xy: vec2<f32>) -> vec2<f32> {
  let position = xy / WORLD_SCALE;
  return degrees(vec2<f32>(
    position.x - PI,
    atan(exp(position.y - PI)) * 2.0 - PI * 0.5
  ));
}

fn color_desaturate(colorValue: vec3<f32>) -> vec3<f32> {
  let luminance = (colorValue.r + colorValue.g + colorValue.b) * 0.333333333;
  return mix(colorValue, vec3<f32>(luminance), bitmap.desaturate);
}

fn color_tint(colorValue: vec3<f32>) -> vec3<f32> {
  return colorValue * bitmap.tintColor;
}

fn apply_opacity(colorValue: vec3<f32>, alpha: f32) -> vec4<f32> {
  if (bitmap.transparentColor.a == 0.0) {
    return vec4<f32>(colorValue, alpha);
  }
  let blendedAlpha = alpha + bitmap.transparentColor.a * (1.0 - alpha);
  let highLightRatio = alpha / blendedAlpha;
  let blendedRGB = mix(bitmap.transparentColor.rgb, colorValue, highLightRatio);
  return vec4<f32>(blendedRGB, blendedAlpha);
}

fn getUV(position: vec2<f32>) -> vec2<f32> {
  return vec2<f32>(
    (position.x - bitmap.bounds[0]) / (bitmap.bounds[2] - bitmap.bounds[0]),
    (position.y - bitmap.bounds[3]) / (bitmap.bounds[1] - bitmap.bounds[3])
  );
}

// Pack the top 12 bits of two normalized floats into three 8-bit values.
fn packUVsIntoRGB(uv: vec2<f32>) -> vec3<f32> {
  let uv8bit = floor(uv * 256.0);
  let uvFraction = fract(uv * 256.0);
  let uvFraction4bit = floor(uvFraction * 16.0);
  let fractions = uvFraction4bit.x + uvFraction4bit.y * 16.0;
  return vec3<f32>(uv8bit, fractions) / 255.0;
}

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var output: Varyings;
  geometry.worldPosition = attributes.positions;
  geometry.uv = attributes.texCoords;
  geometry.pickingColor = picking_getPickingColorFromIndex(0u);

  let projectedPosition = project_position_to_clipspace_and_commonspace(
    attributes.positions,
    attributes.positions64Low,
    vec3<f32>(0.0)
  );
  geometry.position = projectedPosition.commonPosition;
  output.position = projectedPosition.clipPosition;
  output.vTexCoord = attributes.texCoords;
  output.vTexPos = vec2<f32>(0.0);
  output.pickingColor = geometry.pickingColor;

  if (bitmap.coordinateConversion < -0.5) {
    output.vTexPos = geometry.position.xy + project.commonOrigin.xy;
  } else if (bitmap.coordinateConversion > 0.5) {
    output.vTexPos = geometry.worldPosition.xy;
  }

  DECKGL_FILTER_GL_POSITION(&output.position, geometry);
  output.pickingDepth = output.position.z / output.position.w;

  return output;
}

@fragment
fn fragmentMain(input: Varyings) -> @location(0) vec4<f32> {
  var uv = input.vTexCoord;
  if (bitmap.coordinateConversion < -0.5) {
    uv = getUV(mercator_to_lnglat(input.vTexPos));
  } else if (bitmap.coordinateConversion > 0.5) {
    uv = getUV(lnglat_to_mercator(input.vTexPos));
  }

  let bitmapColor = textureSample(bitmapTexture, bitmapTextureSampler, uv);
  var fragColor = apply_opacity(
    color_tint(color_desaturate(bitmapColor.rgb)),
    bitmapColor.a * layer.opacity
  );

  geometry.uv = uv;

  fragmentGeometry.uv = geometry.uv;

  if (picking.isActive > 0.5) {
    if (picking.isAttribute > 0.5) {
      var extensionColor = vec4<f32>(input.pickingDepth, 0.0, 0.0, 1.0);
      DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
      // Color filters may discard, but must not alter the picking payload.
      return vec4<f32>(input.pickingDepth, 0.0, 0.0, 1.0);
    }
    var extensionColor = vec4<f32>(packUVsIntoRGB(uv), 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return vec4<f32>(packUVsIntoRGB(uv), 1.0);
  }

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(input.pickingColor - highlightedObjectColor))) {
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

  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);
  return deckgl_premultiplied_alpha(fragColor);
}
`,_=`\
#version 300 es
#define SHADER_NAME bitmap-layer-vertex-shader

in vec2 texCoords;
in vec3 positions;
in vec3 positions64Low;

out vec2 vTexCoord;
out vec2 vTexPos;

const vec3 pickingColor = vec3(1.0, 0.0, 0.0);

void main(void) {
  geometry.worldPosition = positions;
  geometry.uv = texCoords;
  geometry.pickingColor = pickingColor;

  gl_Position = project_position_to_clipspace(positions, positions64Low, vec3(0.0), geometry.position);
  DECKGL_FILTER_GL_POSITION(gl_Position, geometry);

  vTexCoord = texCoords;

  if (bitmap.coordinateConversion < -0.5) {
    vTexPos = geometry.position.xy + project.commonOrigin.xy;
  } else if (bitmap.coordinateConversion > 0.5) {
    vTexPos = geometry.worldPosition.xy;
  }

  vec4 color = vec4(0.0);
  DECKGL_FILTER_COLOR(color, geometry);
}
`,w=`
vec3 packUVsIntoRGB(vec2 uv) {
  // Extract the top 8 bits. We want values to be truncated down so we can add a fraction
  vec2 uv8bit = floor(uv * 256.);

  // Calculate the normalized remainders of u and v parts that do not fit into 8 bits
  // Scale and clamp to 0-1 range
  vec2 uvFraction = fract(uv * 256.);
  vec2 uvFraction4bit = floor(uvFraction * 16.);

  // Remainder can be encoded in blue channel, encode as 4 bits for pixel coordinates
  float fractions = uvFraction4bit.x + uvFraction4bit.y * 16.;

  return vec3(uv8bit, fractions) / 255.;
}
`,C=`\
#version 300 es
#define SHADER_NAME bitmap-layer-fragment-shader

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D bitmapTexture;

in vec2 vTexCoord;
in vec2 vTexPos;

out vec4 fragColor;

/* projection utils */
const float TILE_SIZE = 512.0;
const float PI = 3.1415926536;
const float WORLD_SCALE = TILE_SIZE / PI / 2.0;

// from degrees to Web Mercator
vec2 lnglat_to_mercator(vec2 lnglat) {
  float x = lnglat.x;
  float y = clamp(lnglat.y, -89.9, 89.9);
  return vec2(
    radians(x) + PI,
    PI + log(tan(PI * 0.25 + radians(y) * 0.5))
  ) * WORLD_SCALE;
}

// from Web Mercator to degrees
vec2 mercator_to_lnglat(vec2 xy) {
  xy /= WORLD_SCALE;
  return degrees(vec2(
    xy.x - PI,
    atan(exp(xy.y - PI)) * 2.0 - PI * 0.5
  ));
}
/* End projection utils */

// apply desaturation
vec3 color_desaturate(vec3 color) {
  float luminance = (color.r + color.g + color.b) * 0.333333333;
  return mix(color, vec3(luminance), bitmap.desaturate);
}

// apply tint
vec3 color_tint(vec3 color) {
  return color * bitmap.tintColor;
}

// blend with background color
vec4 apply_opacity(vec3 color, float alpha) {
  if (bitmap.transparentColor.a == 0.0) {
    return vec4(color, alpha);
  }
  float blendedAlpha = alpha + bitmap.transparentColor.a * (1.0 - alpha);
  float highLightRatio = alpha / blendedAlpha;
  vec3 blendedRGB = mix(bitmap.transparentColor.rgb, color, highLightRatio);
  return vec4(blendedRGB, blendedAlpha);
}

vec2 getUV(vec2 pos) {
  return vec2(
    (pos.x - bitmap.bounds[0]) / (bitmap.bounds[2] - bitmap.bounds[0]),
    (pos.y - bitmap.bounds[3]) / (bitmap.bounds[1] - bitmap.bounds[3])
  );
}

${w}

void main(void) {
  vec2 uv = vTexCoord;
  if (bitmap.coordinateConversion < -0.5) {
    vec2 lnglat = mercator_to_lnglat(vTexPos);
    uv = getUV(lnglat);
  } else if (bitmap.coordinateConversion > 0.5) {
    vec2 commonPos = lnglat_to_mercator(vTexPos);
    uv = getUV(commonPos);
  }
  vec4 bitmapColor = texture(bitmapTexture, uv);

  fragColor = apply_opacity(color_tint(color_desaturate(bitmapColor.rgb)), bitmapColor.a * layer.opacity);

  geometry.uv = uv;
  DECKGL_FILTER_COLOR(fragColor, geometry);

  if (bool(picking.isActive) && !bool(picking.isAttribute)) {
    // Since instance information is not used, we can use picking color for pixel index
    fragColor.rgb = packUVsIntoRGB(uv);
  }
}
`,P=[255,255,255],S=[0,0,0,0];class A extends i.A{getShaders(){return super.getShaders({vs:_,fs:C,source:x,modules:[r.A,s.A,n.Ay,y]})}getNumInstances(){return this.state?.typedMesh?.getVertexCount()??super.getNumInstances()}get isLoaded(){return!this.state?.typedMesh?.loading&&super.isLoaded}getBounds(){if(!this.state?.typedMesh)return super.getBounds();if(this.state.typedMesh.bounds)return this.state.typedMesh.bounds;let{bounds:e}=this.props;return L(e)?[[Math.min(e[0],e[2]),Math.min(e[1],e[3]),0],[Math.max(e[0],e[2]),Math.max(e[1],e[3]),0]]:[0,1].map(t=>[0,1,2].map(o=>Math[t?"max":"min"](...e.map(e=>e[o]||0))))}finalizeState(e){super.finalizeState(e),this.state.typedMesh?.destroy()}initializeState(){this.initializeMeshAttributes()}initializeMeshAttributes(){this.getAttributeManager().add({indices:{size:1,isIndexed:!0,update:e=>e.value=this.state.mesh.indices,noAlloc:!0},positions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),update:function(e){let{positions:t,projectedPositions:o}=this.state.mesh;if(o){e.value=o;return}let{transform:i}=e.settings;if(!i){e.value=t;return}let r=new Float64Array(t.length);for(let e=0;e<t.length;e+=3)r.set(i.call(this,t.subarray(e,e+3)),e);e.value=r},noAlloc:!0},texCoords:{size:2,update:e=>e.value=this.state.mesh.texCoords,noAlloc:!0}})}updateState(e){var t;if((t=this.props).positions||t.texCoords||t.indices||t.imageMapping){if(this.props._projectionTolerance)throw Error("_projectionTolerance is not supported with bitmap mesh inputs");this.updateMeshState(e);return}let{props:o,oldProps:i,changeFlags:r}=e,s=!!this.state.typedMesh;s&&(this.state.model?.destroy(),this.state.typedMesh.destroy(),this.state.typedMesh=void 0,this.initializeMeshAttributes());let n=this.getAttributeManager();(s||r.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=this._getModel(),n.invalidateAll());let l=this.getSubdivisionStep();if(s||o.bounds!==i.bounds||r.projectionChanged||this.state.subdivisionStep!==l||o._projectionTolerance!==i._projectionTolerance||this.state.preproject&&(!(0,a.b)(o.modelMatrix,i.modelMatrix,1)||!(0,a.b)(o.coordinateOrigin,i.coordinateOrigin,1))){let e=this.state.mesh,t=this._createMesh();for(let o in this.state.model.setVertexCount(t.vertexCount),t)e&&e[o]!==t[o]&&n.invalidate(o);this.setState({mesh:t,subdivisionStep:l,...this._getCoordinateUniforms()})}else o._imageCoordinateSystem!==i._imageCoordinateSystem&&this.setState(this._getCoordinateUniforms())}updateMeshState({props:e,oldProps:t,changeFlags:o}){let i=!this.state.typedMesh,r=this.getSubdivisionStep();if(i&&(this.getAttributeManager().remove(["indices","positions","texCoords"]),this.state.typedMesh=new h(this.context.device)),(i||o.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=new l.A(this.context.device,{...this.getShaders(),id:this.props.id,topology:"triangle-list",isInstanced:!1,inferDrawCount:"no",vertexCount:0}),this.state.typedMesh.bind(this.state.model),this.getAttributeManager().invalidateAll()),i||this.state.subdivisionStep!==r||o.projectionChanged||(this.state.preproject||e.imageMapping&&!e.imageMapping.positionCRS)&&(!(0,a.b)(e.modelMatrix,t.modelMatrix,1)||!(0,a.b)(e.coordinateOrigin,t.coordinateOrigin,1))||e.positions!==t.positions||e.texCoords!==t.texCoords||!(0,a.b)(e.imageMapping,t.imageMapping,-1)||e.imageMapping&&!e.positions&&!(0,a.b)(e.bounds,t.bounds,-1)||e.indices!==t.indices){this.setState({subdivisionStep:r});let{imageMapping:t}=e;this.state.typedMesh.update(t&&!t.positionCRS?{...e,imageMapping:{...t,positionCRS:this.getMappingPositionCRS()}}:e,{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),resolution:r},()=>{this.state.typedMesh.bind(this.state.model),this.getAttributeManager().invalidateAll(),this.setState({coordinateConversion:0,bounds:[0,0,0,0]}),this.setNeedsUpdate()},e=>this.raiseError(e,"preparing bitmap mesh"))}}getMappingPositionCRS(){let{coordinateSystem:e,coordinateOrigin:t,modelMatrix:o}=this.props,i=this.internalState?.sourceCrs;if(!(!i||o||t?.some(e=>0!==e)||"string"==typeof e&&e.toLowerCase().endsWith("-offsets")))return"WGS84"===i.signature?"EPSG:4326":"globe"===e?i.signature:e}getPickingInfo(e){let{image:t}=this.props,o=e.info;if(!o.color||!t)return o.bitmap=null,o;let{width:i,height:r}=t;o.index=0;let s=function(e){let[t,o,i]=e;return[(t+(15&i)/16)/256,(o+(240&i)/256)/256]}(o.color);return o.bitmap={size:{width:i,height:r},uv:s,pixel:[Math.floor(s[0]*i),Math.floor(s[1]*r)]},o}disablePickingIndex(){this.setState({disablePicking:!0})}restorePickingColors(){this.setState({disablePicking:!1})}_updateAutoHighlight(e){super._updateAutoHighlight({...e,color:this.encodePickingColor(0)})}_createMesh(){let{bounds:e}=this.props,t=e;L(e)&&(t=[[e[0],e[1]],[e[0],e[3]],[e[2],e[3]],[e[2],e[1]]]);let o=this.props._projectionTolerance,i=this.usePositionTransforms().transform?.bind(this);if(o&&!i)throw Error("_projectionTolerance requires a preprojecting viewport");let r=o?(0,v.A)(this.state.packedCrs):null;if(o&&!r)throw Error("_projectionTolerance requires projected coordinates with linear units");return(0,m.A)(t,this.getSubdivisionStep(),o?{transform:i,tolerance:o,scale:r}:void 0)}_getModel(){let e="webgpu"===this.context.device.type?this.getAttributeManager().getBufferLayouts({isInstanced:!1}).filter(e=>"indices"!==e.name):this.getAttributeManager().getBufferLayouts();return new l.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:e,topology:"triangle-list",isInstanced:!1})}getUniformTransitionValue(e,t){return"tintColor"===e?this.decodeTintColor(t):"transparentColor"===e?this.decodeTransparentColor(t):super.getUniformTransitionValue(e,t)}decodeTintColor(e){return(0,g.sC)(e,!this.usesNormalizedColors()||e===P)}decodeTransparentColor(e){return(0,g.jI)(e,!this.usesNormalizedColors()||e===S)}draw(e){let{shaderModuleProps:t}=e,{model:o,coordinateConversion:i,bounds:r,disablePicking:s}=this.state,{image:n,desaturate:a,transparentColor:l,tintColor:c}=this.props;if((!t.picking.isActive||!s)&&n&&o){let e={bitmapTexture:n,bounds:r,coordinateConversion:i,desaturate:a,tintColor:this.isUniformTransitionValue("tintColor")?c:this.decodeTintColor(c),transparentColor:this.isUniformTransitionValue("transparentColor")?l:this.decodeTransparentColor(l)};o.shaderInputs.setProps({bitmap:e}),o.draw(this.context.renderPass)}}_getCoordinateUniforms(){let{_imageCoordinateSystem:e}=this.props;if(!this.state.preproject&&"default"!==e){let{bounds:t}=this.props;if(!L(t))throw Error("_imageCoordinateSystem only supports rectangular bounds");let o=this.context.viewport.isGeospatial&&this.context.viewport.crs?.signature!=="OSMTile512"?"lnglat":"cartesian";if("lnglat"==(e="lnglat"===e?"lnglat":"cartesian")&&"cartesian"===o)return{coordinateConversion:-1,bounds:t};if("cartesian"===e&&"lnglat"===o){let e=(0,f.Gw)([t[0],t[1]]),o=(0,f.Gw)([t[2],t[3]]);return{coordinateConversion:1,bounds:[e[0],e[1],o[0],o[1]]}}}return{coordinateConversion:0,bounds:[0,0,0,0]}}}A.layerName="BitmapLayer",A.defaultProps={imageMapping:{type:"object",value:null,compare:-1},positions:{type:"object",value:null,compare:!1},texCoords:{type:"object",value:null,compare:!1},indices:{type:"object",value:null,compare:!1},image:{type:"image",value:null,async:!0},bounds:{type:"array",value:[1,0,0,1],compare:!0},_imageCoordinateSystem:"default",_projectionTolerance:{type:"number",value:0,min:0},desaturate:{type:"number",min:0,max:1,value:0},transparentColor:{type:"color",value:S},tintColor:{type:"color",value:P},textureParameters:{type:"object",ignore:!0,value:null}};let I=A;function L(e){return Number.isFinite(e[0])}},49712(e,t,o){o.d(t,{A:()=>function e(t,o,i){if(i)return function(t,o,{transform:i,tolerance:s,scale:n}){let l=e(t,o),c=Float64Array.from(l.texCoords);for(let e=1;e<c.length;e+=2)c[e]=1-c[e];let u=(0,r.T)({positions:c,indices:l.indices},{size:2,targetSize:3,tolerance:s,transform:e=>{let o=a(t,e[0],e[1]);return i([o[0],o[1],o[2]??0]).map((e,t)=>e*n[t])}}),d=u.sourcePositions.length/2,p=new Float64Array(3*d),h=new Float32Array(2*d);for(let e=0;e<d;e++){let o=u.sourcePositions[2*e],i=u.sourcePositions[2*e+1],r=a(t,o,i);p.set([r[0],r[1],r[2]??0],3*e),h.set([o,1-i],2*e)}return{vertexCount:u.indices.length,positions:p,projectedPositions:u.positions.map((e,t)=>e/n[t%3]),indices:u.indices,texCoords:h}}(t,o,i);if(!o){var l=t;let e=new Float64Array(12);for(let t=0;t<l.length;t++)e[3*t+0]=l[t][0],e[3*t+1]=l[t][1],e[3*t+2]=l[t][2]||0;return{vertexCount:6,positions:e,indices:s,texCoords:n}}let c=Math.max(Math.abs(t[0][0]-t[3][0]),Math.abs(t[1][0]-t[2][0])),u=Math.max(Math.abs(t[1][1]-t[0][1]),Math.abs(t[2][1]-t[3][1])),d=Math.ceil(c/o)+1,p=Math.ceil(u/o)+1,h=(d-1)*(p-1)*6,g=new Uint32Array(h),f=new Float32Array(d*p*2),m=new Float64Array(d*p*3),v=0,b=0;for(let e=0;e<d;e++){let o=e/(d-1);for(let i=0;i<p;i++){let r=i/(p-1),s=a(t,o,r);m[3*v+0]=s[0],m[3*v+1]=s[1],m[3*v+2]=s[2]||0,f[2*v+0]=o,f[2*v+1]=1-r,e>0&&i>0&&(g[b++]=v-p,g[b++]=v-p-1,g[b++]=v-1,g[b++]=v-p,g[b++]=v-1,g[b++]=v),v++}}return{vertexCount:h,positions:m,indices:g,texCoords:f}}});var i=o(54901),r=o(82745);let s=new Uint32Array([0,2,1,0,3,2]),n=new Float32Array([0,1,0,0,1,0,1,1]);function a(e,t,o){return(0,i.Cc)((0,i.Cc)(e[0],e[1],o),(0,i.Cc)(e[3],e[2],o),t)}},87115(e,t,o){o.d(t,{A:()=>I});var i=o(66260),r=o(84175),s=o(46487),n=o(19754),a=o(9350),l=o(88599),c=o(25337),u=o(3770),d=o(60167),p=o(67645),h=o(60608);let g=[0,0,0,255],f={sourcePositions:{attribute:"instanceSourcePositions",accessor:"getSourcePosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},targetPositions:{attribute:"instanceTargetPositions",accessor:"getTargetPosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:g,size:4},widths:{attribute:"instanceWidths",accessor:"getWidth",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1}};function m(e){return Object.keys((0,p.S)(e,f)).length>0}class v extends h.h{constructor(e){super(e,f,"Line")}}let b=`\
layout(std140) uniform lineUniforms {
  float widthScale;
  float widthMinPixels;
  float widthMaxPixels;
  float useShortestPath;
  highp int widthUnits;
  highp uint rowIndexOffset;
} line;
`,y={name:"line",source:"",vs:b,fs:b,uniformTypes:{widthScale:"f32",widthMinPixels:"f32",widthMaxPixels:"f32",useShortestPath:"f32",widthUnits:"i32",rowIndexOffset:"u32"}},x=`\
// ---------- Helper Structures & Functions ----------

// Placeholder filter functions.
fn deckgl_filter_size(offset: vec3<f32>, geometry: Geometry) -> vec3<f32> {
  return offset;
}
fn deckgl_filter_gl_position(p: vec4<f32>, geometry: Geometry) -> vec4<f32> {
  if (picking.isAttribute > 0.5) {
    // For depth picking, write normalized depth into the picking payload.
    // This mirrors the legacy DECKGL_FILTER_GL_POSITION injection target on WebGL.
  }
  return p;
}

// Compute an extrusion offset given a line direction (in clipspace),
// an offset direction (-1 or 1), and a width in pixels.
// Assumes a uniform "project" with a viewportSize field is available.
fn getExtrusionOffset(line_clipspace: vec2<f32>, offset_direction: f32, width: f32) -> vec2<f32> {
  // project.viewportSize should be provided as a uniform (not shown here)
  let dir_screenspace = normalize(line_clipspace * project.viewportSize);
  // Rotate by 90\xb0 clockwise so the strip (-1 side first) winds counter-clockwise
  let rotated = vec2<f32>(dir_screenspace.y, -dir_screenspace.x);
  return rotated * offset_direction * width / 2.0;
}

// Splits the line between two points at a given x coordinate.
// Interpolates the y and z components.
fn splitLine(a: vec3<f32>, b: vec3<f32>, x: f32) -> vec3<f32> {
  let t: f32 = (x - a.x) / (b.x - a.x);
  return vec3<f32>(x, a.yz + t * (b.yz - a.yz));
}

// ---------- Uniforms & Global Structures ----------

struct LineUniforms {
  widthScale: f32,
  widthMinPixels: f32,
  widthMaxPixels: f32,
  useShortestPath: f32,
  widthUnits: i32,
  rowIndexOffset: u32,
};

@group(0) @binding(0)
var<uniform> line: LineUniforms;


// ---------- Vertex Output Structure ----------

struct Varyings {
  @builtin(position) gl_Position: vec4<f32>,
  @location(0) vColor: vec4<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) pickingColor: vec3<f32>,
};

// ---------- Vertex Shader Entry Point ----------

@vertex
fn vertexMain(
  @builtin(instance_index) instanceIndex: u32,
  @location(0) positions: vec3<f32>,
  @location(1) instanceSourcePositions: vec3<f32>,
  @location(2) instanceTargetPositions: vec3<f32>,
  @location(3) instanceSourcePositions64Low: vec3<f32>,
  @location(4) instanceTargetPositions64Low: vec3<f32>,
  @location(5) instanceColors: vec4<f32>,
  @location(6) instanceWidths: f32
) -> Varyings {
  geometry.worldPosition = instanceSourcePositions;
  geometry.worldPositionAlt = instanceTargetPositions;

  var source_world: vec3<f32> = instanceSourcePositions;
  var target_world: vec3<f32> = instanceTargetPositions;
  var source_world_64low: vec3<f32> = instanceSourcePositions64Low;
  var target_world_64low: vec3<f32> = instanceTargetPositions64Low;

  // Apply shortest-path adjustments if needed.
  if (line.useShortestPath > 0.5 || line.useShortestPath < -0.5) {
    source_world.x = (source_world.x + 180.0 % 360.0) - 180.0;
    target_world.x = (target_world.x + 180.0 % 360.0) - 180.0;
    let deltaLng: f32 = target_world.x - source_world.x;

    if (deltaLng * line.useShortestPath > 180.0) {
      source_world.x = source_world.x + 360.0 * line.useShortestPath;
      source_world = splitLine(source_world, target_world, 180.0 * line.useShortestPath);
      source_world_64low = vec3<f32>(0.0, 0.0, 0.0);
    } else if (deltaLng * line.useShortestPath < -180.0) {
      target_world.x = target_world.x + 360.0 * line.useShortestPath;
      target_world = splitLine(source_world, target_world, 180.0 * line.useShortestPath);
      target_world_64low = vec3<f32>(0.0, 0.0, 0.0);
    } else if (line.useShortestPath < 0.0) {
      var abortOut: Varyings;
      abortOut.gl_Position = vec4<f32>(0.0);
      abortOut.vColor = vec4<f32>(0.0);
      abortOut.uv = vec2<f32>(0.0);
      DECKGL_FILTER_GL_POSITION(&abortOut.gl_Position, geometry);
      return abortOut;
    }
  }

  // Project Pos and target positions to clip space.
  let sourceResult = project_position_to_clipspace_and_commonspace(source_world, source_world_64low, vec3<f32>(0.0));
  let targetResult = project_position_to_clipspace_and_commonspace(target_world, target_world_64low, vec3<f32>(0.0));
  let sourcePos: vec4<f32> = sourceResult.clipPosition;
  let targetPos: vec4<f32> = targetResult.clipPosition;
  let source_commonspace: vec4<f32> = sourceResult.commonPosition;
  let target_commonspace: vec4<f32> = targetResult.commonPosition;

  // Interpolate along the line segment.
  let segmentIndex: f32 = positions.x;
  let p: vec4<f32> = sourcePos + segmentIndex * (targetPos - sourcePos);
  geometry.position = source_commonspace + segmentIndex * (target_commonspace - source_commonspace);
#ifdef ANTIALIASING
  var uv: vec2<f32> = positions.xy;
#else
  let uv: vec2<f32> = positions.xy;
#endif
  geometry.uv = uv;
  geometry.pickingColor = picking_getPickingColorFromIndex(instanceIndex + line.rowIndexOffset);

  // Determine width in pixels.
  let widthPixels: f32 = clamp(
    project_unit_size_to_pixel(instanceWidths * line.widthScale, line.widthUnits),
    line.widthMinPixels, line.widthMaxPixels
  );

  // Compute extrusion offset.
  let extrusion: vec2<f32> = getExtrusionOffset(targetPos.xy - sourcePos.xy, positions.y, widthPixels);
  let offset: vec3<f32> = vec3<f32>(extrusion, 0.0);

  // Apply deck.gl filter functions.
  var filteredOffset = deckgl_filter_size(offset, geometry);
  DECKGL_FILTER_SIZE(&filteredOffset, geometry);
#ifdef ANTIALIASING
  let halfWidthPixels = length(filteredOffset.xy);
  if (halfWidthPixels > 0.0) {
    // Keep the declared edge at abs(uv.y) == 1 while rasterizing the outer half of the centered
    // one-device-pixel coverage ramp.
    let coverageScale = 1.0 + 0.5 / project.devicePixelRatio / halfWidthPixels;
    filteredOffset *= coverageScale;
    uv.y *= coverageScale;
  }
  geometry.uv = uv;
#endif
  let filteredP = deckgl_filter_gl_position(p, geometry);

  let clipOffset: vec2<f32> = project_pixel_size_to_clipspace(filteredOffset.xy);
  let finalPosition: vec4<f32> = filteredP + vec4<f32>(clipOffset, 0.0, 0.0);

  // Compute color.
  var vColor: vec4<f32> = vec4<f32>(instanceColors.rgb, instanceColors.a * layer.opacity);
  // vColor = deckgl_filter_color(vColor, geometry);

  var output: Varyings;
  output.gl_Position = finalPosition;
  output.vColor = vColor;
  output.uv = uv;
  output.pickingColor = geometry.pickingColor;
  DECKGL_FILTER_GL_POSITION(&output.gl_Position, geometry);
  return output;
}

@fragment
fn fragmentMain(
  inputs: Varyings
) -> @location(0) vec4<f32> {
  let vColor = inputs.vColor;
  let uv = inputs.uv;
  let pickingColor = inputs.pickingColor;
  // Create and initialize geometry with the provided uv.
  var geometry: Geometry;
  geometry.uv = uv;
  fragmentGeometry.uv = geometry.uv;

  // Start with the input color.
  var fragColor: vec4<f32> = vColor;

#ifdef ANTIALIASING
  // Distance to the edge in device pixels, from the derivative of uv.y. Taken in uniform control
  // flow, ahead of the picking discard below
  let edgeCoord = abs(uv.y);
  let edgePixels = (1.0 - edgeCoord) / max(fwidth(edgeCoord), 1e-6);

  // Fragments outside the coverage ramp must not write depth or picking colors.
  if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
    discard;
  }

  // Feather one device pixel across the width, before premultiplication below. The ends are left
  // hard - they abut neighbors
  fragColor.a *= smoothedge(0.0, edgePixels);
#endif

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return vec4<f32>(pickingColor, 1.0);
  }

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(pickingColor - highlightedObjectColor))) {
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
`,_=`\
#version 300 es
#define SHADER_NAME line-layer-vertex-shader
in vec3 positions;
in vec3 instanceSourcePositions;
in vec3 instanceTargetPositions;
in vec3 instanceSourcePositions64Low;
in vec3 instanceTargetPositions64Low;
in vec4 instanceColors;
in float instanceWidths;
out vec4 vColor;
out vec2 uv;
vec2 getExtrusionOffset(vec2 line_clipspace, float offset_direction, float width) {
vec2 dir_screenspace = normalize(line_clipspace * project.viewportSize);
dir_screenspace = vec2(dir_screenspace.y, -dir_screenspace.x);
return dir_screenspace * offset_direction * width / 2.0;
}
vec3 splitLine(vec3 a, vec3 b, float x) {
float t = (x - a.x) / (b.x - a.x);
return vec3(x, mix(a.yz, b.yz, t));
}
void main(void) {
geometry.worldPosition = instanceSourcePositions;
geometry.worldPositionAlt = instanceTargetPositions;
vec3 source_world = instanceSourcePositions;
vec3 target_world = instanceTargetPositions;
vec3 source_world_64low = instanceSourcePositions64Low;
vec3 target_world_64low = instanceTargetPositions64Low;
if (line.useShortestPath > 0.5 || line.useShortestPath < -0.5) {
source_world.x = mod(source_world.x + 180., 360.0) - 180.;
target_world.x = mod(target_world.x + 180., 360.0) - 180.;
float deltaLng = target_world.x - source_world.x;
if (deltaLng * line.useShortestPath > 180.) {
source_world.x += 360. * line.useShortestPath;
source_world = splitLine(source_world, target_world, 180. * line.useShortestPath);
source_world_64low = vec3(0.0);
} else if (deltaLng * line.useShortestPath < -180.) {
target_world.x += 360. * line.useShortestPath;
target_world = splitLine(source_world, target_world, 180. * line.useShortestPath);
target_world_64low = vec3(0.0);
} else if (line.useShortestPath < 0.) {
gl_Position = vec4(0.);
return;
}
}
vec4 source_commonspace;
vec4 target_commonspace;
vec4 source = project_position_to_clipspace(source_world, source_world_64low, vec3(0.), source_commonspace);
vec4 target = project_position_to_clipspace(target_world, target_world_64low, vec3(0.), target_commonspace);
float segmentIndex = positions.x;
vec4 p = mix(source, target, segmentIndex);
geometry.position = mix(source_commonspace, target_commonspace, segmentIndex);
uv = positions.xy;
geometry.uv = uv;
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + line.rowIndexOffset);
float widthPixels = clamp(
project_size_to_pixel(instanceWidths * line.widthScale, line.widthUnits),
line.widthMinPixels, line.widthMaxPixels
);
vec3 offset = vec3(
getExtrusionOffset(target.xy - source.xy, positions.y, widthPixels),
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
DECKGL_FILTER_GL_POSITION(p, geometry);
gl_Position = p + vec4(project_pixel_size_to_clipspace(offset.xy), 0.0, 0.0);
vColor = vec4(instanceColors.rgb, instanceColors.a * layer.opacity);
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,w=`\
#version 300 es
#define SHADER_NAME line-layer-fragment-shader
precision highp float;
in vec4 vColor;
in vec2 uv;
out vec4 fragColor;
void main(void) {
geometry.uv = uv;
fragColor = vColor;
#ifdef ANTIALIASING
float edgeCoord = abs(uv.y);
float edgePixels = (1.0 - edgeCoord) / max(fwidth(edgeCoord), 1e-6);
if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
discard;
}
fragColor.a *= smoothedge(0.0, edgePixels);
#endif
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,C=e=>e.sourcePosition,P=e=>e.targetPosition,S={getSourcePosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:C},getTargetPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:P},getColor:{type:"accessor",arrow:!0,value:g},getWidth:{type:"accessor",arrow:!0,value:1},sourcePositions:{type:"object",value:null,optional:!0},targetPositions:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},widths:{type:"object",value:null,optional:!0},widthUnits:"pixels",widthScale:{type:"number",value:1,min:0},widthMinPixels:{type:"number",value:0,min:0},widthMaxPixels:{type:"number",value:Number.MAX_SAFE_INTEGER,min:0},antialiasing:!1};class A extends i.A{getBounds(){return this.state?.columns?this.state.columns.getBounds():this.getAttributeManager()?.getBounds(["instanceSourcePositions","instanceTargetPositions"])}getModels(){return this.state?.wrappedModel&&this.state.model?[this.state.model,this.state.wrappedModel]:super.getModels()}_getAttributeManager(){return m(this.props)?null:super._getAttributeManager()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:_,fs:w,source:x,defines:e?{ANTIALIASING:1}:{},modules:[r.A,s.A,n.Ay,y]})}get wrapLongitude(){return!1}initializeState(){m(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instanceSourcePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getSourcePosition"},instanceTargetPositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getTargetPosition"},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:g},instanceWidths:{size:1,transition:!0,accessor:"getWidth",defaultValue:1}})}updateState(e){if(m(this.props))return void this.updateColumnState(e);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.wrappedModel?.destroy(),this.state.wrappedModel=void 0,this.state.model=this._getModel()),super.updateState(e);let{props:t,oldProps:o,changeFlags:i}=e;(i.extensionsChanged||t.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}updateColumnState(e){if(this.props.extensions.length)throw Error("Line Arrow columns do not support extensions");let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new v(this.context.device)),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.wrappedModel?.destroy(),this.state.wrappedModel=void 0,this.state.model=this._getModel(),this.state.wrappedModel=this._getModel(!0));let o=this.props.data?.attributes;this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.sourcePositions&&this.props.getSourcePosition===C&&!o?.getSourcePosition&&!o?.instanceSourcePositions||!this.props.targetPositions&&this.props.getTargetPosition===P&&!o?.getTargetPosition&&!o?.instanceTargetPositions}})}draw({uniforms:e}){let{widthUnits:t,widthScale:o,widthMinPixels:i,widthMaxPixels:r}=this.props,s=this.props.wrapLongitude&&!this.state.preproject&&this.state.sourceCrs?.signature==="WGS84",n=this.state.model,l={widthUnits:a.p5[t],widthScale:o,widthMinPixels:i,widthMaxPixels:r,rowIndexOffset:0,useShortestPath:+!!s};if(n.shaderInputs.setProps({line:l}),this.state.columns?this.drawColumns(n):n.draw(this.context.renderPass),s){let e=this.state.columns?this.state.wrappedModel:n;e.shaderInputs.setProps({line:{...l,useShortestPath:-1}}),this.state.columns?this.drawColumns(e):e.draw(this.context.renderPass)}}drawColumns(e){this.state.columns.draw(e,this.context.renderPass,t=>{e.setInstanceCount(Math.min(e.instanceCount,Math.max(0,this.getNumInstances()-t))),e.shaderInputs.setProps({line:{rowIndexOffset:t}})})}_getModel(e=!1){let t=new c.V2({topology:"triangle-strip",attributes:{positions:{size:3,value:new Float32Array([0,-1,0,0,1,0,1,-1,0,1,1,0])}}}),o={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return this.state.columns?(e||(this.state.geometry?.destroy(),this.state.geometry=(0,u.M)(this.context.device,t)),new d.X(this.context.device,{...o,geometry:this.state.geometry,inferDrawCount:"instance"})):(this.state.geometry?.destroy(),this.state.geometry=void 0,new l.A(this.context.device,{...o,geometry:t}))}}A.layerName="LineLayer",A.defaultProps=S;let I=A},82745(e,t,o){o.d(t,{T:()=>n});let i=[.25,.5,.75],r=[1,0,2],s=[[1/3,1/3,1/3],[.5,.25,.25],[.25,.5,.25],[.25,.25,.5]];function n(e,t){let{transform:o,tolerance:n,errorMetric:d,refinement:p="transform-error",size:h=2,targetSize:g=h,maxEdgeLength:f=1/0,maxDepth:m=10,maxVertices:v=65536,maxTriangles:b=131072}=t;if("function"!=typeof o||void 0!==d&&"function"!=typeof d||"transform-error"!==p&&"source-edge"!==p||"transform-error"===p&&(void 0===n||!Number.isFinite(n)||n<=0)||"source-edge"===p&&(void 0!==n||void 0!==d||!Number.isFinite(f))||2!==h&&3!==h||2!==g&&3!==g||!(f>0)||!Number.isFinite(f)&&f!==1/0||!Number.isInteger(m)||m<0||m>30||!c(v)||!c(b)||!Number.isSafeInteger(e.positions.length)||e.positions.length<0||e.positions.length%h!=0||!Number.isSafeInteger(e.indices.length)||e.indices.length<0||e.indices.length%3!=0)throw RangeError("Invalid triangle mesh subdivision options or input lengths");if(e.positions.length/h>v||e.indices.length/3>b)throw RangeError("Input mesh exceeds subdivision limits");let y=[],x=[],_=new Map,w=new Map;for(let t=0;t<e.positions.length;t+=h){let o=Array.from({length:h},(o,i)=>e.positions[t+i]);if(!o.every(Number.isFinite))throw RangeError("Source positions must be finite");y.push({source:o,target:C(o),weights:new Map([[t/h,1]])})}for(let t=0;t<e.indices.length;t+=3){let o=Array.from({length:3},(o,i)=>e.indices[t+i]);if(!o.every(e=>Number.isInteger(e)&&e>=0&&e<y.length))throw RangeError("Triangle indices must reference input vertices");x.push({vertices:o,sourceTriangle:t/3})}for(let e=0;;e++){let t=new Set;for(let e of x)if("source-edge"===p)for(let o=0;o<3;o++){let i=e.vertices[o],r=e.vertices[(o+1)%3];a(y[i],y[r])>f&&t.add(l(i,r))}else if(e.accepted);else if(function(e){let t=e.vertices.map(e=>y[e]),o=n??1/0;for(let e=0;e<3;e++)if(a(t[e],t[(e+1)%3])>f)return!0;for(let t of r)for(let r=0;r<3;r++)if(function(e,t,o){let r=l(e,t),s=_.get(r);s||(s=[],_.set(r,s));let n=e<=t?o:i.length-1-o,a=s[n];if(void 0===a){let l=i[o],c=.5===l?[]:void 0;a=P([y[e],y[t]],[1-l,l],c),s[n]=a,c&&w.set(r,c[0])}return a}(e.vertices[r],e.vertices[(r+1)%3],t)>o)return!0;for(let e of s)if(P(t,e)>o)return!0;return!1}(e)){let[o,i,r]=e.vertices;t.add(l(o,i)),t.add(l(i,r)),t.add(l(r,o))}else e.accepted=!0;if(!t.size)return function(){let e=new Uint32Array(3*y.length),t=new Float64Array(3*y.length);for(let o=0;o<y.length;o++){let i=0;for(let[r,s]of y[o].weights)e[3*o+i]=r,t[3*o+i++]=s}return{sourcePositions:new Float64Array(y.flatMap(e=>e.source)),positions:new Float64Array(y.flatMap(e=>e.target)),indices:new Uint32Array(x.flatMap(e=>e.vertices)),sourceVertexIndices:e,sourceVertexWeights:t,sourceTriangleIndices:new Uint32Array(x.map(e=>e.sourceTriangle))}}();if(e>=m)throw RangeError("Triangle mesh subdivision exceeded maxDepth");let o=new Map,c=[];for(let e of x)!function(e,t,o,i){let[r,s,n]=e.vertices,a=o.has(l(r,s))?S(r,s,i):-1,c=o.has(l(s,n))?S(s,n,i):-1,u=o.has(l(n,r))?S(n,r,i):-1,d=Number(a>=0)+Number(c>=0)+Number(u>=0);if(0===d){if(t.length>=b)throw RangeError("Triangle mesh subdivision exceeded maxTriangles");t.push(e)}else if(3===d)p(r,a,u),p(a,s,c),p(u,c,n),p(a,c,u);else{let e=[r,s,n],t=[a,c,u],o=1===d?t.findIndex(e=>e>=0):t.findIndex(e=>e<0),i=1===d?o:(o+1)%3,l=e[i],h=e[(i+1)%3],g=e[(i+2)%3],f=t[i];if(1===d)p(l,f,g),p(f,h,g);else{let e=t[(i+1)%3];p(h,e,f),p(l,f,g),p(f,e,g)}}function p(o,i,r){if(t.length>=b)throw RangeError("Triangle mesh subdivision exceeded maxTriangles");t.push({vertices:[o,i,r],sourceTriangle:e.sourceTriangle})}}(e,c,t,o);x=c}function C(e){let t=o(e.slice());if(!t||t.length!==g)throw RangeError("Transform must return targetSize components");let i=Array.from(t);if(!i.every(Number.isFinite))throw RangeError("Transform returned nonfinite coordinates");return i}function P(e,t,o){let i=u(e.map(e=>e.source),t),r=u(e.map(e=>e.target),t),s=C(i);if(o?.push(s),!d)return Math.hypot(...s.map((e,t)=>e-r[t]));let n=d({source:i,exact:s.slice(),interpolated:r});if(!Number.isFinite(n)||n<0)throw RangeError("errorMetric must return a finite nonnegative value");return n}function S(e,t,o){let i=l(e,t),r=o.get(i);if(void 0!==r)return r;if(y.length>=v)throw RangeError("Triangle mesh subdivision exceeded maxVertices");let s=u([y[e].source,y[t].source],[.5,.5]),n=new Map;for(let o of[y[e],y[t]])for(let[e,t]of o.weights)n.set(e,(n.get(e)||0)+.5*t);if(n.size>3)throw Error("Inconsistent mesh provenance");let a=y.length;return y.push({source:s,target:w.get(i)??C(s),weights:n}),o.set(i,a),a}}function a(e,t){return Math.hypot(...e.source.map((e,o)=>e-t.source[o]))}function l(e,t){return e<=t?`${e}:${t}`:`${t}:${e}`}function c(e){return Number.isSafeInteger(e)&&e>0&&e<=0xffffffff}function u(e,t){return e[0].map((o,i)=>e.reduce((e,o,r)=>e+o[i]*t[r],0))}}}]);
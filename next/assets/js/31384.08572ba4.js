"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["31384"],{414699(t,e,i){i.d(e,{A:()=>L});var o=i(666260),r=i(846487),n=i(284175),s=i(119754),a=i(907914),l=i(188599),c=i(508994),u=i(807036),p=i(851002),d=i(161439);class h{constructor(t){this.device=t,this.resources=[],this.attributes={},this.indices=null,this.vertexCount=0,this.version=0,this.loading=!1,this.bounds=null}async update(t,e,o,r){let n=++this.version;this.loading=!0;let s=[];try{if(t.imageMapping){let{createMappedBitmapMesh:o}=await Promise.all([i.e("40445"),i.e("94070"),i.e("82619")]).then(i.bind(i,756022));t=o({...t,bounds:t.bounds??[1,0,0,1]},e.resolution)}if(!t.positions||!t.texCoords)throw Error("Bitmap positions require texCoords");for(let e of[t.positions,t.texCoords,t.indices])if(e&&e.data.length>1)throw Error("Bitmap meshes require single chunks");let r=null,a={};for(let o of["positions","texCoords"]){let n=t[o];if(n instanceof p.M){if(!("positions"===o?["float32x2","float32x3"]:["float32x2"]).includes(n.format))throw Error(`Invalid bitmap ${o} format`);if("positions"===o&&e.transform)throw Error("Bitmap GPU positions cannot be preprojected");a[o]=n}else{let{ArrowConverter:t}=await Promise.all([i.e("40445"),i.e("94070"),i.e("42990")]).then(i.bind(i,671933)),{DataType:l,makeVector:c}=await Promise.all([i.e("40445"),i.e("94070"),i.e("53907"),i.e("36357"),i.e("81832"),i.e("57506"),i.e("80880")]).then(i.bind(i,141934)),u=new t(this.device);if(!l.isFixedSizeList(n.type)||!("positions"===o?[2,3]:[2]).includes(n.type.listSize))throw Error(`Invalid bitmap ${o} format`);let p=await u.convert(c(n.data),{name:o,semantic:"positions"===o?"position":"numeric",format:"positions"===o?"float32x3":"float32x2",fp64:"positions"===o&&e.fp64,..."positions"===o&&{transform:t=>{r??(r=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]]);for(let e=0;e<3;e++)r[0][e]=Math.min(r[0][e],t[e]??0),r[1][e]=Math.max(r[1][e],t[e]??0);return e.transform?e.transform(t):t}}});s.push(p),a[o]=p.vector,"positions"===o&&p.residualVector&&(a.positions64Low=p.residualVector)}}a.positions64Low??(a.positions64Low=new d.z({format:"float32x3",value:new Float32Array(3)}));let l=a.positions.length;if(a.texCoords.length!==l)throw Error("Bitmap position and texCoord lengths must match");let h=null;if(t.indices instanceof p.M)h=t.indices;else if(t.indices){let{DataType:e,makeVector:o}=await Promise.all([i.e("40445"),i.e("94070"),i.e("53907"),i.e("36357"),i.e("81832"),i.e("57506"),i.e("13737")]).then(i.bind(i,141934)),r=t.indices;if(!e.isInt(r.type)||r.type.isSigned||![16,32].includes(r.type.bitWidth))throw Error("Bitmap indices must be uint16 or uint32");let n=o(r.data),a=16===r.type.bitWidth?new Uint16Array(n.length):new Uint32Array(n.length);for(let t=0;t<n.length;t++){let e=n.get(t);if(null===e||e>=l)throw Error("Invalid bitmap index");a[t]=e}let u=16===r.type.bitWidth?"uint16":"uint32",d=this.device.createBuffer({data:a,usage:c.h.INDEX|c.h.COPY_DST,indexType:u});s.push(d),h=new p.M({type:"buffer",name:"indices",buffer:d,format:u,length:n.length,ownsBuffer:!1})}if(h&&(!["uint16","uint32"].includes(h.format)||h.byteStride!==("uint16"===h.format?2:4)))throw Error("Bitmap indices must be tightly packed uint16 or uint32");if(h?.data[0]){let t=h.data[0],e=t.buffer instanceof u.kL?t.buffer.buffer:t.buffer;if(!(e.usage&c.h.INDEX)||e.indexType!==h.format||t.byteOffset%h.byteStride)throw Error("Bitmap index buffer metadata must match its vector")}if((h?.length??l)%3)throw Error("Bitmap meshes require complete triangles");if(n!==this.version)return void s.forEach(t=>t.destroy());let f=this.resources;this.resources=s,this.attributes=a,this.indices=h,this.vertexCount=l,this.bounds=l?r:null,this.loading=!1,o(),f.forEach(t=>t.destroy())}catch(t){s.forEach(t=>t.destroy()),n===this.version&&(this.loading=!1,r(t),n===this.version&&o())}}getVertexCount(){return this.vertexCount}bind(t){if(!this.attributes.positions)return;let e=[];for(let[t,i]of Object.entries(this.attributes))i instanceof p.M&&e.push({name:t,stepMode:"vertex",byteStride:i.byteStride,attributes:[{attribute:t,format:i.format,byteOffset:0}]});t.setGeometryVectors(this.attributes,e),t.setIndexVector(this.indices),t.setVertexCount(this.vertexCount)}destroy(){this.version++,this.resources.forEach(t=>t.destroy()),this.resources=[]}}var f=i(434353);function g(t,e){if(!t)throw Error(e||"@math.gl/geospatial/web-mercator: assertion failed.")}let m=Math.PI,v=m/4,b=m/180;function y(t){let[e,i]=t;g(Number.isFinite(e)),g(Number.isFinite(i)&&i>=-90&&i<=90,"invalid latitude");let o=512*(m+Math.log(Math.tan(v+i*b*.5)))/(2*m);return[512*(e*b+m)/(2*m),o]}var C=i(88913),x=i(206053);let w=`\
layout(std140) uniform bitmapUniforms {
  vec4 bounds;
  float coordinateConversion;
  float desaturate;
  vec3 tintColor;
  vec4 transparentColor;
} bitmap;
`,_={name:"bitmap",source:`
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
`,vs:w,fs:w,uniformTypes:{bounds:"vec4<f32>",coordinateConversion:"f32",desaturate:"f32",tintColor:"vec3<f32>",transparentColor:"vec4<f32>"}},M=`\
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
`,A=`\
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
`,T=`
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
`,P=`\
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

${T}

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
`,S=[255,255,255],E=[0,0,0,0];class I extends o.A{getShaders(){return super.getShaders({vs:A,fs:P,source:M,modules:[r.A,n.A,s.Ay,_]})}getNumInstances(){return this.state?.typedMesh?.getVertexCount()??super.getNumInstances()}get isLoaded(){return!this.state?.typedMesh?.loading&&super.isLoaded}getBounds(){if(!this.state?.typedMesh)return super.getBounds();if(this.state.typedMesh.bounds)return this.state.typedMesh.bounds;let{bounds:t}=this.props;return R(t)?[[Math.min(t[0],t[2]),Math.min(t[1],t[3]),0],[Math.max(t[0],t[2]),Math.max(t[1],t[3]),0]]:[0,1].map(e=>[0,1,2].map(i=>Math[e?"max":"min"](...t.map(t=>t[i]||0))))}finalizeState(t){super.finalizeState(t),this.state.typedMesh?.destroy()}initializeState(){this.initializeMeshAttributes()}initializeMeshAttributes(){this.getAttributeManager().add({indices:{size:1,isIndexed:!0,update:t=>t.value=this.state.mesh.indices,noAlloc:!0},positions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),update:function(t){let{positions:e,projectedPositions:i}=this.state.mesh;if(i){t.value=i;return}let{transform:o}=t.settings;if(!o){t.value=e;return}let r=new Float64Array(e.length);for(let t=0;t<e.length;t+=3)r.set(o.call(this,e.subarray(t,t+3)),t);t.value=r},noAlloc:!0},texCoords:{size:2,update:t=>t.value=this.state.mesh.texCoords,noAlloc:!0}})}updateState(t){var e;if((e=this.props).positions||e.texCoords||e.indices||e.imageMapping){if(this.props._projectionTolerance)throw Error("_projectionTolerance is not supported with bitmap mesh inputs");this.updateMeshState(t);return}let{props:i,oldProps:o,changeFlags:r}=t,n=!!this.state.typedMesh;n&&(this.state.model?.destroy(),this.state.typedMesh.destroy(),this.state.typedMesh=void 0,this.initializeMeshAttributes());let s=this.getAttributeManager();(n||r.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=this._getModel(),s.invalidateAll());let l=this.getSubdivisionStep();if(n||i.bounds!==o.bounds||r.projectionChanged||this.state.subdivisionStep!==l||i._projectionTolerance!==o._projectionTolerance||this.state.preproject&&(!(0,a.b)(i.modelMatrix,o.modelMatrix,1)||!(0,a.b)(i.coordinateOrigin,o.coordinateOrigin,1))){let t=this.state.mesh,e=this._createMesh();for(let i in this.state.model.setVertexCount(e.vertexCount),e)t&&t[i]!==e[i]&&s.invalidate(i);this.setState({mesh:e,subdivisionStep:l,...this._getCoordinateUniforms()})}else i._imageCoordinateSystem!==o._imageCoordinateSystem&&this.setState(this._getCoordinateUniforms())}updateMeshState({props:t,oldProps:e,changeFlags:i}){let o=!this.state.typedMesh,r=this.getSubdivisionStep();if(o&&(this.getAttributeManager().remove(["indices","positions","texCoords"]),this.state.typedMesh=new h(this.context.device)),(o||i.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=new l.A(this.context.device,{...this.getShaders(),id:this.props.id,topology:"triangle-list",isInstanced:!1,inferDrawCount:"no",vertexCount:0}),this.state.typedMesh.bind(this.state.model),this.getAttributeManager().invalidateAll()),o||this.state.subdivisionStep!==r||i.projectionChanged||(this.state.preproject||t.imageMapping&&!t.imageMapping.positionCRS)&&(!(0,a.b)(t.modelMatrix,e.modelMatrix,1)||!(0,a.b)(t.coordinateOrigin,e.coordinateOrigin,1))||t.positions!==e.positions||t.texCoords!==e.texCoords||!(0,a.b)(t.imageMapping,e.imageMapping,-1)||t.imageMapping&&!t.positions&&!(0,a.b)(t.bounds,e.bounds,-1)||t.indices!==e.indices){this.setState({subdivisionStep:r});let{imageMapping:e}=t;this.state.typedMesh.update(e&&!e.positionCRS?{...t,imageMapping:{...e,positionCRS:this.getMappingPositionCRS()}}:t,{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),resolution:r},()=>{this.state.typedMesh.bind(this.state.model),this.getAttributeManager().invalidateAll(),this.setState({coordinateConversion:0,bounds:[0,0,0,0]}),this.setNeedsUpdate()},t=>this.raiseError(t,"preparing bitmap mesh"))}}getMappingPositionCRS(){let{coordinateSystem:t,coordinateOrigin:e,modelMatrix:i}=this.props,o=this.internalState?.sourceCrs;if(!(!o||i||e?.some(t=>0!==t)||"string"==typeof t&&t.toLowerCase().endsWith("-offsets")))return"WGS84"===o.signature?"EPSG:4326":"globe"===t?o.signature:t}getPickingInfo(t){let{image:e}=this.props,i=t.info;if(!i.color||!e)return i.bitmap=null,i;let{width:o,height:r}=e;i.index=0;let n=function(t){let[e,i,o]=t;return[(e+(15&o)/16)/256,(i+(240&o)/256)/256]}(i.color);return i.bitmap={size:{width:o,height:r},uv:n,pixel:[Math.floor(n[0]*o),Math.floor(n[1]*r)]},i}disablePickingIndex(){this.setState({disablePicking:!0})}restorePickingColors(){this.setState({disablePicking:!1})}_updateAutoHighlight(t){super._updateAutoHighlight({...t,color:this.encodePickingColor(0)})}_createMesh(){let{bounds:t}=this.props,e=t;R(t)&&(e=[[t[0],t[1]],[t[0],t[3]],[t[2],t[3]],[t[2],t[1]]]);let i=this.props._projectionTolerance,o=this.usePositionTransforms().transform?.bind(this);if(i&&!o)throw Error("_projectionTolerance requires a preprojecting viewport");let r=i?(0,x.A)(this.state.packedCrs):null;if(i&&!r)throw Error("_projectionTolerance requires projected coordinates with linear units");return(0,C.A)(e,this.getSubdivisionStep(),i?{transform:o,tolerance:i,scale:r}:void 0)}_getModel(){let t="webgpu"===this.context.device.type?this.getAttributeManager().getBufferLayouts({isInstanced:!1}).filter(t=>"indices"!==t.name):this.getAttributeManager().getBufferLayouts();return new l.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:t,topology:"triangle-list",isInstanced:!1})}getUniformTransitionValue(t,e){return"tintColor"===t?this.decodeTintColor(e):"transparentColor"===t?this.decodeTransparentColor(e):super.getUniformTransitionValue(t,e)}decodeTintColor(t){return(0,f.sC)(t,!this.usesNormalizedColors()||t===S)}decodeTransparentColor(t){return(0,f.jI)(t,!this.usesNormalizedColors()||t===E)}draw(t){let{shaderModuleProps:e}=t,{model:i,coordinateConversion:o,bounds:r,disablePicking:n}=this.state,{image:s,desaturate:a,transparentColor:l,tintColor:c}=this.props;if((!e.picking.isActive||!n)&&s&&i){let t={bitmapTexture:s,bounds:r,coordinateConversion:o,desaturate:a,tintColor:this.isUniformTransitionValue("tintColor")?c:this.decodeTintColor(c),transparentColor:this.isUniformTransitionValue("transparentColor")?l:this.decodeTransparentColor(l)};i.shaderInputs.setProps({bitmap:t}),i.draw(this.context.renderPass)}}_getCoordinateUniforms(){let{_imageCoordinateSystem:t}=this.props;if(!this.state.preproject&&"default"!==t){let{bounds:e}=this.props;if(!R(e))throw Error("_imageCoordinateSystem only supports rectangular bounds");let i=this.context.viewport.isGeospatial&&this.context.viewport.crs?.signature!=="OSMTile512"?"lnglat":"cartesian";if("lnglat"==(t="lnglat"===t?"lnglat":"cartesian")&&"cartesian"===i)return{coordinateConversion:-1,bounds:e};if("cartesian"===t&&"lnglat"===i){let t=y([e[0],e[1]]),i=y([e[2],e[3]]);return{coordinateConversion:1,bounds:[t[0],t[1],i[0],i[1]]}}}return{coordinateConversion:0,bounds:[0,0,0,0]}}}I.layerName="BitmapLayer",I.defaultProps={imageMapping:{type:"object",value:null,compare:-1},positions:{type:"object",value:null,compare:!1},texCoords:{type:"object",value:null,compare:!1},indices:{type:"object",value:null,compare:!1},image:{type:"image",value:null,async:!0},bounds:{type:"array",value:[1,0,0,1],compare:!0},_imageCoordinateSystem:"default",_projectionTolerance:{type:"number",value:0,min:0},desaturate:{type:"number",min:0,max:1,value:0},transparentColor:{type:"color",value:E},tintColor:{type:"color",value:S},textureParameters:{type:"object",ignore:!0,value:null}};let L=I;function R(t){return Number.isFinite(t[0])}},88913(t,e,i){function o(t,e,i){return Array.isArray(t)||ArrayBuffer.isView(t)&&!(t instanceof DataView)?t.map((t,r)=>o(t,e[r],i)):i*e+(1-i)*t}i.d(e,{A:()=>function t(e,i,o){if(o)return function(e,i,{transform:o,tolerance:n,scale:s}){let l=t(e,i),c=Float64Array.from(l.texCoords);for(let t=1;t<c.length;t+=2)c[t]=1-c[t];let u=(0,r.T)({positions:c,indices:l.indices},{size:2,targetSize:3,tolerance:n,transform:t=>{let i=a(e,t[0],t[1]);return o([i[0],i[1],i[2]??0]).map((t,e)=>t*s[e])}}),p=u.sourcePositions.length/2,d=new Float64Array(3*p),h=new Float32Array(2*p);for(let t=0;t<p;t++){let i=u.sourcePositions[2*t],o=u.sourcePositions[2*t+1],r=a(e,i,o);d.set([r[0],r[1],r[2]??0],3*t),h.set([i,1-o],2*t)}return{vertexCount:u.indices.length,positions:d,projectedPositions:u.positions.map((t,e)=>t/s[e%3]),indices:u.indices,texCoords:h}}(e,i,o);if(!i){var l=e;let t=new Float64Array(12);for(let e=0;e<l.length;e++)t[3*e+0]=l[e][0],t[3*e+1]=l[e][1],t[3*e+2]=l[e][2]||0;return{vertexCount:6,positions:t,indices:n,texCoords:s}}let c=Math.max(Math.abs(e[0][0]-e[3][0]),Math.abs(e[1][0]-e[2][0])),u=Math.max(Math.abs(e[1][1]-e[0][1]),Math.abs(e[2][1]-e[3][1])),p=Math.ceil(c/i)+1,d=Math.ceil(u/i)+1,h=(p-1)*(d-1)*6,f=new Uint32Array(h),g=new Float32Array(p*d*2),m=new Float64Array(p*d*3),v=0,b=0;for(let t=0;t<p;t++){let i=t/(p-1);for(let o=0;o<d;o++){let r=o/(d-1),n=a(e,i,r);m[3*v+0]=n[0],m[3*v+1]=n[1],m[3*v+2]=n[2]||0,g[2*v+0]=i,g[2*v+1]=1-r,t>0&&o>0&&(f[b++]=v-d,f[b++]=v-d-1,f[b++]=v-1,f[b++]=v-d,f[b++]=v-1,f[b++]=v),v++}}return{vertexCount:h,positions:m,indices:f,texCoords:g}}}),globalThis.mathgl=globalThis.mathgl||{config:{EPSILON:1e-12,debug:!1,precision:4,printTypes:!1,printDegrees:!1,printRowMajor:!0,_cartographicRadians:!1}},globalThis.mathgl.config;var r=i(869139);let n=new Uint32Array([0,2,1,0,3,2]),s=new Float32Array([0,1,0,0,1,0,1,1]);function a(t,e,i){return o(o(t[0],t[1],i),o(t[3],t[2],i),e)}},869139(t,e,i){i.d(e,{T:()=>s});let o=[.25,.5,.75],r=[1,0,2],n=[[1/3,1/3,1/3],[.5,.25,.25],[.25,.5,.25],[.25,.25,.5]];function s(t,e){let{transform:i,tolerance:s,errorMetric:p,refinement:d="transform-error",size:h=2,targetSize:f=h,maxEdgeLength:g=1/0,maxDepth:m=10,maxVertices:v=65536,maxTriangles:b=131072}=e;if("function"!=typeof i||void 0!==p&&"function"!=typeof p||"transform-error"!==d&&"source-edge"!==d||"transform-error"===d&&(void 0===s||!Number.isFinite(s)||s<=0)||"source-edge"===d&&(void 0!==s||void 0!==p||!Number.isFinite(g))||2!==h&&3!==h||2!==f&&3!==f||!(g>0)||!Number.isFinite(g)&&g!==1/0||!Number.isInteger(m)||m<0||m>30||!c(v)||!c(b)||!Number.isSafeInteger(t.positions.length)||t.positions.length<0||t.positions.length%h!=0||!Number.isSafeInteger(t.indices.length)||t.indices.length<0||t.indices.length%3!=0)throw RangeError("Invalid triangle mesh subdivision options or input lengths");if(t.positions.length/h>v||t.indices.length/3>b)throw RangeError("Input mesh exceeds subdivision limits");let y=[],C=[],x=new Map,w=new Map;for(let e=0;e<t.positions.length;e+=h){let i=Array.from({length:h},(i,o)=>t.positions[e+o]);if(!i.every(Number.isFinite))throw RangeError("Source positions must be finite");y.push({source:i,target:_(i),weights:new Map([[e/h,1]])})}for(let e=0;e<t.indices.length;e+=3){let i=Array.from({length:3},(i,o)=>t.indices[e+o]);if(!i.every(t=>Number.isInteger(t)&&t>=0&&t<y.length))throw RangeError("Triangle indices must reference input vertices");C.push({vertices:i,sourceTriangle:e/3})}for(let t=0;;t++){let e=new Set;for(let t of C)if("source-edge"===d)for(let i=0;i<3;i++){let o=t.vertices[i],r=t.vertices[(i+1)%3];a(y[o],y[r])>g&&e.add(l(o,r))}else if(t.accepted);else if(function(t){let e=t.vertices.map(t=>y[t]),i=s??1/0;for(let t=0;t<3;t++)if(a(e[t],e[(t+1)%3])>g)return!0;for(let e of r)for(let r=0;r<3;r++)if(function(t,e,i){let r=l(t,e),n=x.get(r);n||(n=[],x.set(r,n));let s=t<=e?i:o.length-1-i,a=n[s];if(void 0===a){let l=o[i],c=.5===l?[]:void 0;a=M([y[t],y[e]],[1-l,l],c),n[s]=a,c&&w.set(r,c[0])}return a}(t.vertices[r],t.vertices[(r+1)%3],e)>i)return!0;for(let t of n)if(M(e,t)>i)return!0;return!1}(t)){let[i,o,r]=t.vertices;e.add(l(i,o)),e.add(l(o,r)),e.add(l(r,i))}else t.accepted=!0;if(!e.size)return function(){let t=new Uint32Array(3*y.length),e=new Float64Array(3*y.length);for(let i=0;i<y.length;i++){let o=0;for(let[r,n]of y[i].weights)t[3*i+o]=r,e[3*i+o++]=n}return{sourcePositions:new Float64Array(y.flatMap(t=>t.source)),positions:new Float64Array(y.flatMap(t=>t.target)),indices:new Uint32Array(C.flatMap(t=>t.vertices)),sourceVertexIndices:t,sourceVertexWeights:e,sourceTriangleIndices:new Uint32Array(C.map(t=>t.sourceTriangle))}}();if(t>=m)throw RangeError("Triangle mesh subdivision exceeded maxDepth");let i=new Map,c=[];for(let t of C)!function(t,e,i,o){let[r,n,s]=t.vertices,a=i.has(l(r,n))?A(r,n,o):-1,c=i.has(l(n,s))?A(n,s,o):-1,u=i.has(l(s,r))?A(s,r,o):-1,p=Number(a>=0)+Number(c>=0)+Number(u>=0);if(0===p){if(e.length>=b)throw RangeError("Triangle mesh subdivision exceeded maxTriangles");e.push(t)}else if(3===p)d(r,a,u),d(a,n,c),d(u,c,s),d(a,c,u);else{let t=[r,n,s],e=[a,c,u],i=1===p?e.findIndex(t=>t>=0):e.findIndex(t=>t<0),o=1===p?i:(i+1)%3,l=t[o],h=t[(o+1)%3],f=t[(o+2)%3],g=e[o];if(1===p)d(l,g,f),d(g,h,f);else{let t=e[(o+1)%3];d(h,t,g),d(l,g,f),d(g,t,f)}}function d(i,o,r){if(e.length>=b)throw RangeError("Triangle mesh subdivision exceeded maxTriangles");e.push({vertices:[i,o,r],sourceTriangle:t.sourceTriangle})}}(t,c,e,i);C=c}function _(t){let e=i(t.slice());if(!e||e.length!==f)throw RangeError("Transform must return targetSize components");let o=Array.from(e);if(!o.every(Number.isFinite))throw RangeError("Transform returned nonfinite coordinates");return o}function M(t,e,i){let o=u(t.map(t=>t.source),e),r=u(t.map(t=>t.target),e),n=_(o);if(i?.push(n),!p)return Math.hypot(...n.map((t,e)=>t-r[e]));let s=p({source:o,exact:n.slice(),interpolated:r});if(!Number.isFinite(s)||s<0)throw RangeError("errorMetric must return a finite nonnegative value");return s}function A(t,e,i){let o=l(t,e),r=i.get(o);if(void 0!==r)return r;if(y.length>=v)throw RangeError("Triangle mesh subdivision exceeded maxVertices");let n=u([y[t].source,y[e].source],[.5,.5]),s=new Map;for(let i of[y[t],y[e]])for(let[t,e]of i.weights)s.set(t,(s.get(t)||0)+.5*e);if(s.size>3)throw Error("Inconsistent mesh provenance");let a=y.length;return y.push({source:n,target:w.get(o)??_(n),weights:s}),i.set(o,a),a}}function a(t,e){return Math.hypot(...t.source.map((t,i)=>t-e.source[i]))}function l(t,e){return t<=e?`${t}:${e}`:`${e}:${t}`}function c(t){return Number.isSafeInteger(t)&&t>0&&t<=0xffffffff}function u(t,e){return t[0].map((i,o)=>t.reduce((t,i,r)=>t+i[o]*e[r],0))}}}]);
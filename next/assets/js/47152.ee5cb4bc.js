"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["47152"],{779091(e,t,i){i.d(t,{A:()=>P});var o=i(591222),r=i(846487),n=i(284175),s=i(119754),a=i(907914),l=i(188599),c=i(508994),u=i(946147),p=i(631785),d=i(919679);class h{constructor(e){this.device=e,this.resources=[],this.attributes={},this.indices=null,this.vertexCount=0,this.version=0,this.loading=!1,this.bounds=null}async update(e,t,o,r){let n=++this.version;this.loading=!0;let s=[];try{if(e.imageMapping){let{createMappedBitmapMesh:o}=await Promise.all([i.e("40445"),i.e("94070"),i.e("19233")]).then(i.bind(i,832792));e=o({...e,bounds:e.bounds??[1,0,0,1]},t.resolution)}if(!e.positions||!e.texCoords)throw Error("Bitmap positions require texCoords");for(let t of[e.positions,e.texCoords,e.indices])if(t&&t.data.length>1)throw Error("Bitmap meshes require single chunks");let r=null,a={};for(let o of["positions","texCoords"]){let n=e[o];if(n instanceof p.M){if(!("positions"===o?["float32x2","float32x3"]:["float32x2"]).includes(n.format))throw Error(`Invalid bitmap ${o} format`);if("positions"===o&&t.transform)throw Error("Bitmap GPU positions cannot be preprojected");a[o]=n}else{let{ArrowConverter:e}=await Promise.all([i.e("40445"),i.e("94070"),i.e("42990")]).then(i.bind(i,671933)),{DataType:l,makeVector:c}=await Promise.all([i.e("40445"),i.e("94070"),i.e("53907"),i.e("36357"),i.e("57506"),i.e("81832"),i.e("58499")]).then(i.bind(i,141934)),u=new e(this.device);if(!l.isFixedSizeList(n.type)||!("positions"===o?[2,3]:[2]).includes(n.type.listSize))throw Error(`Invalid bitmap ${o} format`);let p=await u.convert(c(n.data),{name:o,semantic:"positions"===o?"position":"numeric",format:"positions"===o?"float32x3":"float32x2",fp64:"positions"===o&&t.fp64,..."positions"===o&&{transform:e=>{r??(r=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]]);for(let t=0;t<3;t++)r[0][t]=Math.min(r[0][t],e[t]??0),r[1][t]=Math.max(r[1][t],e[t]??0);return t.transform?t.transform(e):e}}});s.push(p),a[o]=p.vector,"positions"===o&&p.residualVector&&(a.positions64Low=p.residualVector)}}a.positions64Low??(a.positions64Low=new d.z({format:"float32x3",value:new Float32Array(3)}));let l=a.positions.length;if(a.texCoords.length!==l)throw Error("Bitmap position and texCoord lengths must match");let h=null;if(e.indices instanceof p.M)h=e.indices;else if(e.indices){let{DataType:t,makeVector:o}=await Promise.all([i.e("40445"),i.e("94070"),i.e("53907"),i.e("36357"),i.e("57506"),i.e("81832"),i.e("80880")]).then(i.bind(i,141934)),r=e.indices;if(!t.isInt(r.type)||r.type.isSigned||![16,32].includes(r.type.bitWidth))throw Error("Bitmap indices must be uint16 or uint32");let n=o(r.data),a=16===r.type.bitWidth?new Uint16Array(n.length):new Uint32Array(n.length);for(let e=0;e<n.length;e++){let t=n.get(e);if(null===t||t>=l)throw Error("Invalid bitmap index");a[e]=t}let u=16===r.type.bitWidth?"uint16":"uint32",d=this.device.createBuffer({data:a,usage:c.h.INDEX|c.h.COPY_DST,indexType:u});s.push(d),h=new p.M({type:"buffer",name:"indices",buffer:d,format:u,length:n.length,ownsBuffer:!1})}if(h&&(!["uint16","uint32"].includes(h.format)||h.byteStride!==("uint16"===h.format?2:4)))throw Error("Bitmap indices must be tightly packed uint16 or uint32");if(h?.data[0]){let e=h.data[0],t=e.buffer instanceof u.kL?e.buffer.buffer:e.buffer;if(!(t.usage&c.h.INDEX)||t.indexType!==h.format||e.byteOffset%h.byteStride)throw Error("Bitmap index buffer metadata must match its vector")}if((h?.length??l)%3)throw Error("Bitmap meshes require complete triangles");if(n!==this.version)return void s.forEach(e=>e.destroy());let f=this.resources;this.resources=s,this.attributes=a,this.indices=h,this.vertexCount=l,this.bounds=l?r:null,this.loading=!1,o(),f.forEach(e=>e.destroy())}catch(e){s.forEach(e=>e.destroy()),n===this.version&&(this.loading=!1,r(e),n===this.version&&o())}}getVertexCount(){return this.vertexCount}bind(e){if(!this.attributes.positions)return;let t=[];for(let[e,i]of Object.entries(this.attributes))i instanceof p.M&&t.push({name:e,stepMode:"vertex",byteStride:i.byteStride,attributes:[{attribute:e,format:i.format,byteOffset:0}]});e.setGeometryVectors(this.attributes,t),e.setIndexVector(this.indices),e.setVertexCount(this.vertexCount)}destroy(){this.version++,this.resources.forEach(e=>e.destroy()),this.resources=[]}}var f=i(73598),g=i(542979),m=i(749712),v=i(206053);let b=`\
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
`,vs:b,fs:b,uniformTypes:{bounds:"vec4<f32>",coordinateConversion:"f32",desaturate:"f32",tintColor:"vec3<f32>",transparentColor:"vec4<f32>"}},C=`\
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
    var extensionColor = vec4<f32>(packUVsIntoRGB(uv), 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(packUVsIntoRGB(uv), input.position);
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
`,x=`\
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
`,_=`\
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
`,M=[255,255,255],A=[0,0,0,0];class T extends o.A{getShaders(){return super.getShaders({vs:x,fs:_,source:C,modules:[r.A,n.A,s.Ay,y]})}getNumInstances(){return this.state?.typedMesh?.getVertexCount()??super.getNumInstances()}get isLoaded(){return!this.state?.typedMesh?.loading&&super.isLoaded}getBounds(){if(!this.state?.typedMesh)return super.getBounds();if(this.state.typedMesh.bounds)return this.state.typedMesh.bounds;let{bounds:e}=this.props;return S(e)?[[Math.min(e[0],e[2]),Math.min(e[1],e[3]),0],[Math.max(e[0],e[2]),Math.max(e[1],e[3]),0]]:[0,1].map(t=>[0,1,2].map(i=>Math[t?"max":"min"](...e.map(e=>e[i]||0))))}finalizeState(e){super.finalizeState(e),this.state.typedMesh?.destroy()}initializeState(){this.initializeMeshAttributes()}initializeMeshAttributes(){this.getAttributeManager().add({indices:{size:1,isIndexed:!0,update:e=>e.value=this.state.mesh.indices,noAlloc:!0},positions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),update:function(e){let{positions:t,projectedPositions:i}=this.state.mesh;if(i){e.value=i;return}let{transform:o}=e.settings;if(!o){e.value=t;return}let r=new Float64Array(t.length);for(let e=0;e<t.length;e+=3)r.set(o.call(this,t.subarray(e,e+3)),e);e.value=r},noAlloc:!0},texCoords:{size:2,update:e=>e.value=this.state.mesh.texCoords,noAlloc:!0}})}updateState(e){var t;if((t=this.props).positions||t.texCoords||t.indices||t.imageMapping){if(this.props._projectionTolerance)throw Error("_projectionTolerance is not supported with bitmap mesh inputs");this.updateMeshState(e);return}let{props:i,oldProps:o,changeFlags:r}=e,n=!!this.state.typedMesh;n&&(this.state.model?.destroy(),this.state.typedMesh.destroy(),this.state.typedMesh=void 0,this.initializeMeshAttributes());let s=this.getAttributeManager();(n||r.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=this._getModel(),s.invalidateAll());let l=this.getSubdivisionStep();if(n||i.bounds!==o.bounds||r.projectionChanged||this.state.subdivisionStep!==l||i._projectionTolerance!==o._projectionTolerance||this.state.preproject&&(!(0,a.b)(i.modelMatrix,o.modelMatrix,1)||!(0,a.b)(i.coordinateOrigin,o.coordinateOrigin,1))){let e=this.state.mesh,t=this._createMesh();for(let i in this.state.model.setVertexCount(t.vertexCount),t)e&&e[i]!==t[i]&&s.invalidate(i);this.setState({mesh:t,subdivisionStep:l,...this._getCoordinateUniforms()})}else i._imageCoordinateSystem!==o._imageCoordinateSystem&&this.setState(this._getCoordinateUniforms())}updateMeshState({props:e,oldProps:t,changeFlags:i}){let o=!this.state.typedMesh,r=this.getSubdivisionStep();if(o&&(this.getAttributeManager().remove(["indices","positions","texCoords"]),this.state.typedMesh=new h(this.context.device)),(o||i.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=new l.A(this.context.device,{...this.getShaders(),id:this.props.id,topology:"triangle-list",isInstanced:!1,inferDrawCount:"no",vertexCount:0}),this.state.typedMesh.bind(this.state.model),this.getAttributeManager().invalidateAll()),o||this.state.subdivisionStep!==r||i.projectionChanged||(this.state.preproject||e.imageMapping&&!e.imageMapping.positionCRS)&&(!(0,a.b)(e.modelMatrix,t.modelMatrix,1)||!(0,a.b)(e.coordinateOrigin,t.coordinateOrigin,1))||e.positions!==t.positions||e.texCoords!==t.texCoords||!(0,a.b)(e.imageMapping,t.imageMapping,-1)||e.imageMapping&&!e.positions&&!(0,a.b)(e.bounds,t.bounds,-1)||e.indices!==t.indices){this.setState({subdivisionStep:r});let{imageMapping:t}=e;this.state.typedMesh.update(t&&!t.positionCRS?{...e,imageMapping:{...t,positionCRS:this.getMappingPositionCRS()}}:e,{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),resolution:r},()=>{this.state.typedMesh.bind(this.state.model),this.getAttributeManager().invalidateAll(),this.setState({coordinateConversion:0,bounds:[0,0,0,0]}),this.setNeedsUpdate()},e=>this.raiseError(e,"preparing bitmap mesh"))}}getMappingPositionCRS(){let{coordinateSystem:e,coordinateOrigin:t,modelMatrix:i}=this.props,o=this.internalState?.sourceCrs;if(!(!o||i||t?.some(e=>0!==e)||"string"==typeof e&&e.toLowerCase().endsWith("-offsets")))return"WGS84"===o.signature?"EPSG:4326":"globe"===e?o.signature:e}getPickingInfo(e){let{image:t}=this.props,i=e.info;if(!i.color||!t)return i.bitmap=null,i;let{width:o,height:r}=t;i.index=0;let n=function(e){let[t,i,o]=e;return[(t+(15&o)/16)/256,(i+(240&o)/256)/256]}(i.color);return i.bitmap={size:{width:o,height:r},uv:n,pixel:[Math.floor(n[0]*o),Math.floor(n[1]*r)]},i}disablePickingIndex(){this.setState({disablePicking:!0})}restorePickingColors(){this.setState({disablePicking:!1})}_updateAutoHighlight(e){super._updateAutoHighlight({...e,color:this.encodePickingColor(0)})}_createMesh(){let{bounds:e}=this.props,t=e;S(e)&&(t=[[e[0],e[1]],[e[0],e[3]],[e[2],e[3]],[e[2],e[1]]]);let i=this.props._projectionTolerance,o=this.usePositionTransforms().transform?.bind(this);if(i&&!o)throw Error("_projectionTolerance requires a preprojecting viewport");let r=i?(0,v.A)(this.state.packedCrs):null;if(i&&!r)throw Error("_projectionTolerance requires projected coordinates with linear units");return(0,m.A)(t,this.getSubdivisionStep(),i?{transform:o,tolerance:i,scale:r}:void 0)}_getModel(){let e="webgpu"===this.context.device.type?this.getAttributeManager().getBufferLayouts({isInstanced:!1}).filter(e=>"indices"!==e.name):this.getAttributeManager().getBufferLayouts();return new l.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:e,topology:"triangle-list",isInstanced:!1})}getUniformTransitionValue(e,t){return"tintColor"===e?this.decodeTintColor(t):"transparentColor"===e?this.decodeTransparentColor(t):super.getUniformTransitionValue(e,t)}decodeTintColor(e){return(0,f.sC)(e,!this.usesNormalizedColors()||e===M)}decodeTransparentColor(e){return(0,f.jI)(e,!this.usesNormalizedColors()||e===A)}draw(e){let{shaderModuleProps:t}=e,{model:i,coordinateConversion:o,bounds:r,disablePicking:n}=this.state,{image:s,desaturate:a,transparentColor:l,tintColor:c}=this.props;if((!t.picking.isActive||!n)&&s&&i){let t={bitmapTexture:s,bounds:r,coordinateConversion:o,desaturate:a,tintColor:this.isUniformTransitionValue("tintColor")?c:this.decodeTintColor(c),transparentColor:this.isUniformTransitionValue("transparentColor")?l:this.decodeTransparentColor(l)};i.shaderInputs.setProps({bitmap:t}),i.draw(this.context.renderPass,this.getModelDrawOptions(i,e))}}_getCoordinateUniforms(){let{_imageCoordinateSystem:e}=this.props;if(!this.state.preproject&&"default"!==e){let{bounds:t}=this.props;if(!S(t))throw Error("_imageCoordinateSystem only supports rectangular bounds");let i=this.context.viewport.isGeospatial&&this.context.viewport.crs?.signature!=="OSMTile512"?"lnglat":"cartesian";if("lnglat"==(e="lnglat"===e?"lnglat":"cartesian")&&"cartesian"===i)return{coordinateConversion:-1,bounds:t};if("cartesian"===e&&"lnglat"===i){let e=(0,g.Gw)([t[0],t[1]]),i=(0,g.Gw)([t[2],t[3]]);return{coordinateConversion:1,bounds:[e[0],e[1],i[0],i[1]]}}}return{coordinateConversion:0,bounds:[0,0,0,0]}}}T.layerName="BitmapLayer",T.defaultProps={imageMapping:{type:"object",value:null,compare:-1},positions:{type:"object",value:null,compare:!1},texCoords:{type:"object",value:null,compare:!1},indices:{type:"object",value:null,compare:!1},image:{type:"image",value:null,async:!0},bounds:{type:"array",value:[1,0,0,1],compare:!0},_imageCoordinateSystem:"default",_projectionTolerance:{type:"number",value:0,min:0},desaturate:{type:"number",min:0,max:1,value:0},transparentColor:{type:"color",value:A},tintColor:{type:"color",value:M},textureParameters:{type:"object",ignore:!0,value:null}};let P=T;function S(e){return Number.isFinite(e[0])}},749712(e,t,i){i.d(t,{A:()=>function e(t,i,o){if(o)return function(t,i,{transform:o,tolerance:n,scale:s}){let l=e(t,i),c=Float64Array.from(l.texCoords);for(let e=1;e<c.length;e+=2)c[e]=1-c[e];let u=(0,r.T)({positions:c,indices:l.indices},{size:2,targetSize:3,tolerance:n,transform:e=>{let i=a(t,e[0],e[1]);return o([i[0],i[1],i[2]??0]).map((e,t)=>e*s[t])}}),p=u.sourcePositions.length/2,d=new Float64Array(3*p),h=new Float32Array(2*p);for(let e=0;e<p;e++){let i=u.sourcePositions[2*e],o=u.sourcePositions[2*e+1],r=a(t,i,o);d.set([r[0],r[1],r[2]??0],3*e),h.set([i,1-o],2*e)}return{vertexCount:u.indices.length,positions:d,projectedPositions:u.positions.map((e,t)=>e/s[t%3]),indices:u.indices,texCoords:h}}(t,i,o);if(!i){var l=t;let e=new Float64Array(12);for(let t=0;t<l.length;t++)e[3*t+0]=l[t][0],e[3*t+1]=l[t][1],e[3*t+2]=l[t][2]||0;return{vertexCount:6,positions:e,indices:n,texCoords:s}}let c=Math.max(Math.abs(t[0][0]-t[3][0]),Math.abs(t[1][0]-t[2][0])),u=Math.max(Math.abs(t[1][1]-t[0][1]),Math.abs(t[2][1]-t[3][1])),p=Math.ceil(c/i)+1,d=Math.ceil(u/i)+1,h=(p-1)*(d-1)*6,f=new Uint32Array(h),g=new Float32Array(p*d*2),m=new Float64Array(p*d*3),v=0,b=0;for(let e=0;e<p;e++){let i=e/(p-1);for(let o=0;o<d;o++){let r=o/(d-1),n=a(t,i,r);m[3*v+0]=n[0],m[3*v+1]=n[1],m[3*v+2]=n[2]||0,g[2*v+0]=i,g[2*v+1]=1-r,e>0&&o>0&&(f[b++]=v-d,f[b++]=v-d-1,f[b++]=v-1,f[b++]=v-d,f[b++]=v-1,f[b++]=v),v++}}return{vertexCount:h,positions:m,indices:f,texCoords:g}}});var o=i(954901),r=i(805126);let n=new Uint32Array([0,2,1,0,3,2]),s=new Float32Array([0,1,0,0,1,0,1,1]);function a(e,t,i){return(0,o.Cc)((0,o.Cc)(e[0],e[1],i),(0,o.Cc)(e[3],e[2],i),t)}},805126(e,t,i){i.d(t,{T:()=>s});let o=[.25,.5,.75],r=[1,0,2],n=[[1/3,1/3,1/3],[.5,.25,.25],[.25,.5,.25],[.25,.25,.5]];function s(e,t){let{transform:i,tolerance:s,errorMetric:p,refinement:d="transform-error",size:h=2,targetSize:f=h,maxEdgeLength:g=1/0,maxDepth:m=10,maxVertices:v=65536,maxTriangles:b=131072}=t;if("function"!=typeof i||void 0!==p&&"function"!=typeof p||"transform-error"!==d&&"source-edge"!==d||"transform-error"===d&&(void 0===s||!Number.isFinite(s)||s<=0)||"source-edge"===d&&(void 0!==s||void 0!==p||!Number.isFinite(g))||2!==h&&3!==h||2!==f&&3!==f||!(g>0)||!Number.isFinite(g)&&g!==1/0||!Number.isInteger(m)||m<0||m>30||!c(v)||!c(b)||!Number.isSafeInteger(e.positions.length)||e.positions.length<0||e.positions.length%h!=0||!Number.isSafeInteger(e.indices.length)||e.indices.length<0||e.indices.length%3!=0)throw RangeError("Invalid triangle mesh subdivision options or input lengths");if(e.positions.length/h>v||e.indices.length/3>b)throw RangeError("Input mesh exceeds subdivision limits");let y=[],C=[],x=new Map,w=new Map;for(let t=0;t<e.positions.length;t+=h){let i=Array.from({length:h},(i,o)=>e.positions[t+o]);if(!i.every(Number.isFinite))throw RangeError("Source positions must be finite");y.push({source:i,target:_(i),weights:new Map([[t/h,1]])})}for(let t=0;t<e.indices.length;t+=3){let i=Array.from({length:3},(i,o)=>e.indices[t+o]);if(!i.every(e=>Number.isInteger(e)&&e>=0&&e<y.length))throw RangeError("Triangle indices must reference input vertices");C.push({vertices:i,sourceTriangle:t/3})}for(let e=0;;e++){let t=new Set;for(let e of C)if("source-edge"===d)for(let i=0;i<3;i++){let o=e.vertices[i],r=e.vertices[(i+1)%3];a(y[o],y[r])>g&&t.add(l(o,r))}else if(e.accepted);else if(function(e){let t=e.vertices.map(e=>y[e]),i=s??1/0;for(let e=0;e<3;e++)if(a(t[e],t[(e+1)%3])>g)return!0;for(let t of r)for(let r=0;r<3;r++)if(function(e,t,i){let r=l(e,t),n=x.get(r);n||(n=[],x.set(r,n));let s=e<=t?i:o.length-1-i,a=n[s];if(void 0===a){let l=o[i],c=.5===l?[]:void 0;a=M([y[e],y[t]],[1-l,l],c),n[s]=a,c&&w.set(r,c[0])}return a}(e.vertices[r],e.vertices[(r+1)%3],t)>i)return!0;for(let e of n)if(M(t,e)>i)return!0;return!1}(e)){let[i,o,r]=e.vertices;t.add(l(i,o)),t.add(l(o,r)),t.add(l(r,i))}else e.accepted=!0;if(!t.size)return function(){let e=new Uint32Array(3*y.length),t=new Float64Array(3*y.length);for(let i=0;i<y.length;i++){let o=0;for(let[r,n]of y[i].weights)e[3*i+o]=r,t[3*i+o++]=n}return{sourcePositions:new Float64Array(y.flatMap(e=>e.source)),positions:new Float64Array(y.flatMap(e=>e.target)),indices:new Uint32Array(C.flatMap(e=>e.vertices)),sourceVertexIndices:e,sourceVertexWeights:t,sourceTriangleIndices:new Uint32Array(C.map(e=>e.sourceTriangle))}}();if(e>=m)throw RangeError("Triangle mesh subdivision exceeded maxDepth");let i=new Map,c=[];for(let e of C)!function(e,t,i,o){let[r,n,s]=e.vertices,a=i.has(l(r,n))?A(r,n,o):-1,c=i.has(l(n,s))?A(n,s,o):-1,u=i.has(l(s,r))?A(s,r,o):-1,p=Number(a>=0)+Number(c>=0)+Number(u>=0);if(0===p){if(t.length>=b)throw RangeError("Triangle mesh subdivision exceeded maxTriangles");t.push(e)}else if(3===p)d(r,a,u),d(a,n,c),d(u,c,s),d(a,c,u);else{let e=[r,n,s],t=[a,c,u],i=1===p?t.findIndex(e=>e>=0):t.findIndex(e=>e<0),o=1===p?i:(i+1)%3,l=e[o],h=e[(o+1)%3],f=e[(o+2)%3],g=t[o];if(1===p)d(l,g,f),d(g,h,f);else{let e=t[(o+1)%3];d(h,e,g),d(l,g,f),d(g,e,f)}}function d(i,o,r){if(t.length>=b)throw RangeError("Triangle mesh subdivision exceeded maxTriangles");t.push({vertices:[i,o,r],sourceTriangle:e.sourceTriangle})}}(e,c,t,i);C=c}function _(e){let t=i(e.slice());if(!t||t.length!==f)throw RangeError("Transform must return targetSize components");let o=Array.from(t);if(!o.every(Number.isFinite))throw RangeError("Transform returned nonfinite coordinates");return o}function M(e,t,i){let o=u(e.map(e=>e.source),t),r=u(e.map(e=>e.target),t),n=_(o);if(i?.push(n),!p)return Math.hypot(...n.map((e,t)=>e-r[t]));let s=p({source:o,exact:n.slice(),interpolated:r});if(!Number.isFinite(s)||s<0)throw RangeError("errorMetric must return a finite nonnegative value");return s}function A(e,t,i){let o=l(e,t),r=i.get(o);if(void 0!==r)return r;if(y.length>=v)throw RangeError("Triangle mesh subdivision exceeded maxVertices");let n=u([y[e].source,y[t].source],[.5,.5]),s=new Map;for(let i of[y[e],y[t]])for(let[e,t]of i.weights)s.set(e,(s.get(e)||0)+.5*t);if(s.size>3)throw Error("Inconsistent mesh provenance");let a=y.length;return y.push({source:n,target:w.get(o)??_(n),weights:s}),i.set(o,a),a}}function a(e,t){return Math.hypot(...e.source.map((e,i)=>e-t.source[i]))}function l(e,t){return e<=t?`${e}:${t}`:`${t}:${e}`}function c(e){return Number.isSafeInteger(e)&&e>0&&e<=0xffffffff}function u(e,t){return e[0].map((i,o)=>e.reduce((e,i,r)=>e+i[o]*t[r],0))}}}]);
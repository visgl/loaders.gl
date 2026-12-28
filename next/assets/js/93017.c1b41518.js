"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["93017"],{775712(e,t,o){o.d(t,{A:()=>z});var s=o(603459),i=o(591222),r=o(284175),n=o(846487),a=o(378168),l=o(119754),c=o(60608),m=o(907914),u=o(188599),p=o(755861),d=o(984506),h=o(843874),g=o(83205),f=o(588867),v=o(159448),y=o(121671);let M=`\
layout(std140) uniform simpleMeshUniforms {
  float sizeScale;
  bool composeModelMatrix;
  bool hasTexture;
  bool flatShading;
  highp uint rowIndexOffset;
} simpleMesh;
`,x={name:"simpleMesh",source:`\
struct SimpleMeshUniforms {
  sizeScale: f32,
  composeModelMatrix: i32,
  hasTexture: i32,
  flatShading: i32,
  rowIndexOffset: u32,
};

@group(0) @binding(auto) var<uniform> simpleMesh: SimpleMeshUniforms;
@group(0) @binding(auto) var simpleMeshTexture: texture_2d<f32>;
@group(0) @binding(auto) var simpleMeshTextureSampler: sampler;
`,vs:M,fs:M,uniformTypes:{sizeScale:"f32",composeModelMatrix:"i32",hasTexture:"i32",flatShading:"i32",rowIndexOffset:"u32"}},C=`#version 300 es
#define SHADER_NAME simple-mesh-layer-vs
in vec3 positions;
in vec3 normals;
in vec3 colors;
in vec2 texCoords;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in vec4 instanceColors;
in vec3 instanceModelMatrixCol0;
in vec3 instanceModelMatrixCol1;
in vec3 instanceModelMatrixCol2;
in vec3 instanceTranslation;
out vec2 vTexCoord;
out vec3 cameraPosition;
out vec3 normals_commonspace;
out vec4 position_commonspace;
out vec4 vColor;
void main(void) {
geometry.worldPosition = instancePositions;
geometry.uv = texCoords;
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + simpleMesh.rowIndexOffset);
vTexCoord = texCoords;
cameraPosition = project.cameraPosition;
vColor = vec4(colors * instanceColors.rgb, instanceColors.a);
mat3 instanceModelMatrix = mat3(instanceModelMatrixCol0, instanceModelMatrixCol1, instanceModelMatrixCol2);
vec3 pos = (instanceModelMatrix * positions) * simpleMesh.sizeScale + instanceTranslation;
if (simpleMesh.composeModelMatrix) {
DECKGL_FILTER_SIZE(pos, geometry);
normals_commonspace = project_normal(normalTransform_direction(instanceModelMatrix, normals));
geometry.worldPosition += pos;
vec3 high = instancePositions + pos;
vec3 low = instancePositions64Low;
if (project.projectionMode == PROJECTION_MODE_IDENTITY) {
bvec3 local = greaterThan(abs(instancePositions), abs(pos));
high = mix(high, instancePositions, local);
low = mix(low, instancePositions64Low + pos, local);
}
gl_Position = project_position_to_clipspace(high, low, vec3(0.0), position_commonspace);
geometry.position = position_commonspace;
}
else {
pos = project_size(pos);
DECKGL_FILTER_SIZE(pos, geometry);
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, pos, position_commonspace);
geometry.position = position_commonspace;
normals_commonspace = project_normal(normalTransform_direction(instanceModelMatrix, normals));
}
geometry.normal = normals_commonspace;
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,b=`#version 300 es
#define SHADER_NAME simple-mesh-layer-fs
precision highp float;
uniform sampler2D sampler;
in vec2 vTexCoord;
in vec3 cameraPosition;
in vec3 normals_commonspace;
in vec4 position_commonspace;
in vec4 vColor;
out vec4 fragColor;
void main(void) {
geometry.uv = vTexCoord;
vec3 normal;
if (simpleMesh.flatShading) {
normal = normalize(cross(dFdx(position_commonspace.xyz), dFdy(position_commonspace.xyz)));
} else {
normal = normals_commonspace;
}
vec4 color = simpleMesh.hasTexture ? texture(sampler, vTexCoord) : vColor;
DECKGL_FILTER_COLOR(color, geometry);
vec3 lightColor = lighting_getLightColor(color.rgb, cameraPosition, position_commonspace.xyz, normal);
fragColor = vec4(lightColor, color.a * layer.opacity);
}
`,_=`\
struct Attributes {
  @builtin(instance_index) instanceIndex: u32,
  @location(0) positions: vec3<f32>,
  @location(1) normals: vec3<f32>,
  @location(2) colors: vec3<f32>,
  @location(3) texCoords: vec2<f32>,
  @location(4) instancePositions: vec3<f32>,
  @location(5) instancePositions64Low: vec3<f32>,
  @location(6) instanceColors: vec4<f32>,
  @location(7) instanceModelMatrixCol0: vec3<f32>,
  @location(8) instanceModelMatrixCol1: vec3<f32>,
  @location(9) instanceModelMatrixCol2: vec3<f32>,
  @location(10) instanceTranslation: vec3<f32>,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) texCoords: vec2<f32>,
  @location(2) normal: vec3<f32>,
  @location(3) positionCommon: vec3<f32>,
  @location(4) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;

  geometry.worldPosition = attributes.instancePositions;
  geometry.uv = attributes.texCoords;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.instanceIndex + simpleMesh.rowIndexOffset);

  let instanceModelMatrix = mat3x3<f32>(
    attributes.instanceModelMatrixCol0,
    attributes.instanceModelMatrixCol1,
    attributes.instanceModelMatrixCol2
  );
  var meshPosition =
    (instanceModelMatrix * attributes.positions) * simpleMesh.sizeScale +
    attributes.instanceTranslation;

  if (simpleMesh.composeModelMatrix != 0) {
    DECKGL_FILTER_SIZE(&meshPosition, geometry);
    geometry.normal = project_normal(normalTransform_direction(instanceModelMatrix, attributes.normals));
    geometry.worldPosition += meshPosition;
    // Preserve local detail until identity projection subtracts the viewport origin.
    var high = attributes.instancePositions + meshPosition;
    var low = attributes.instancePositions64Low;
    if (project.projectionMode == PROJECTION_MODE_IDENTITY) {
      let local = abs(attributes.instancePositions) > abs(meshPosition);
      high = select(high, attributes.instancePositions, local);
      low = select(low, attributes.instancePositions64Low + meshPosition, local);
    }
    let projected = project_position_to_clipspace_and_commonspace(
      high,
      low,
      vec3<f32>(0.0)
    );
    geometry.position = projected.commonPosition;
    varyings.position = projected.clipPosition;
  } else {
    meshPosition = project_size_vec3(meshPosition);
    DECKGL_FILTER_SIZE(&meshPosition, geometry);
    let projected = project_position_to_clipspace_and_commonspace(
      attributes.instancePositions,
      attributes.instancePositions64Low,
      meshPosition
    );
    geometry.position = projected.commonPosition;
    geometry.normal = project_normal(normalTransform_direction(instanceModelMatrix, attributes.normals));
    varyings.position = projected.clipPosition;
  }

  varyings.color = vec4<f32>(
    attributes.colors * attributes.instanceColors.rgb,
    attributes.instanceColors.a
  );
  varyings.texCoords = attributes.texCoords;
  varyings.normal = geometry.normal;
  varyings.positionCommon = geometry.position.xyz;
  varyings.pickingColor = geometry.pickingColor;
  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);
  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = varyings.texCoords;
  fragmentGeometry.uv = geometry.uv;

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(varyings.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return picking_getFragmentOutput(varyings.pickingColor, varyings.position);
  }

  var color = varyings.color;
  if (simpleMesh.hasTexture != 0) {
    color = textureSample(simpleMeshTexture, simpleMeshTextureSampler, varyings.texCoords);
  }

  var normal = varyings.normal;
  if (simpleMesh.flatShading != 0) {
    // WebGPU's screen-space Y axis reverses the derivative orientation used by GLSL flat shading.
    normal = normalize(cross(dpdy(varyings.positionCommon), dpdx(varyings.positionCommon)));
  }

  DECKGL_FILTER_COLOR_BEFORE_LIGHTING(&color, fragmentGeometry);
  color = vec4<f32>(
    lighting_getLightColor2(color.rgb, project.cameraPosition, varyings.positionCommon, normal),
    color.a * layer.opacity
  );

  if (picking.isHighlightActive > 0.5) {
    let highlightedColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedColor))) {
      let blendedAlpha = picking.highlightColor.a + color.a * (1.0 - picking.highlightColor.a);
      if (blendedAlpha > 0.0) {
        color = vec4<f32>(
          mix(color.rgb, picking.highlightColor.rgb, picking.highlightColor.a / blendedAlpha),
          blendedAlpha
        );
      }
    }
  }

  DECKGL_FILTER_COLOR(&color, fragmentGeometry);
  return deckgl_premultiplied_alpha(color);
}
`;var w=o(629581),T=o(434980);function P(e){let t;if(e.positions instanceof Float32Array){let{positions:o,normals:s,texCoords:i}=e;t={positions:{value:o,size:3}},s&&(t.normals={value:s,size:3}),i&&(t.texCoords={value:i,size:2})}else t=e;let o=t.positions||t.POSITION;s.A.assert(o,'no "positions" or "POSITION" attribute in mesh');let i=o.value.length/o.size,r=t.COLOR_0||t.colors;r||(r={size:3,value:new Float32Array(3*i).fill(1)});let n=t.NORMAL||t.normals;n||(n={size:3,value:new Float32Array(3*i).fill(0)});let a=t.TEXCOORD_0||t.texCoords;return a||(a={size:2,value:new Float32Array(2*i).fill(0)}),{positions:o,colors:r,normals:n,texCoords:a}}function A(e){if(e instanceof h.V2)return e.attributes=P(e.attributes),e;if(!e.attributes)return new h.V2({topology:"triangle-list",attributes:P(e)});{let{indices:t}=e,o=t?.value,s=o instanceof Int32Array?{...t,value:new Uint32Array(o.buffer,o.byteOffset,o.length)}:t;return new h.V2({...e,indices:s,topology:"triangle-list",attributes:P(e.attributes)})}}let I=e=>e.position,O=[0,0,0,255];function L(e){return void 0===e.owner&&e.transferOwnershipTo(null),e}function S(e){if(e instanceof g.u)return!!(e.attributes.normals||e.bufferLayout?.some(e=>e.attributes?.some(e=>"normals"===e.attribute)));let t=e.attributes||e;return!!(t.NORMAL||t.normals)}class E extends i.A{getShaders(){return super.getShaders({vs:C,fs:b,source:_,defines:{TERRAIN_COVER_BEFORE_LIGHTING:!0},modules:[r.A,n.A,a.w,l.Ay,d.K,x]})}getBounds(){if(this.props._instanced)return this.state.columns?this.state.columns.getBounds():super.getBounds();let e=this.state.positionBounds;if(e)return e;let{mesh:t}=this.props;if(!t||t instanceof g.u)return null;if(!(e=t.header?.boundingBox)){let{attributes:o}=A(t);o.POSITION=o.POSITION||o.positions,e=(0,T.l)(o)}let o=this.getAttributeManager()?.getAttributes().instanceModelMatrix,s=o?.value;if(e&&s&&s.length>=12&&this.getNumInstances()>0){let t=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]],i=o.constant?1:Math.min(this.getNumInstances(),Math.floor(s.length/12));for(let o=0;o<i;o++){let i=12*o;for(let o=0;o<8;o++){let r=e[1&o][0],n=e[o>>1&1][1],a=e[o>>2&1][2];for(let e=0;e<3;e++){let o=(s[i+e]*r+s[i+e+3]*n+s[i+e+6]*a)*this.props.sizeScale+s[i+e+9];t[0][e]=Math.min(t[0][e],o),t[1][e]=Math.max(t[1][e],o)}}}e=t}let i=super.getBounds();return e&&i&&(e=e.map((e,t)=>e.map((e,o)=>e+(i[t][o]||0)))),this.state.positionBounds=e,e}initializeState(){this.initializeAccessorAttributes(),this.setState({emptyTexture:this.context.device.createTexture({data:new Uint8Array(4),width:1,height:1})})}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{transition:!0,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),size:3,accessor:"getPosition"},instanceColors:{type:"unorm8",transition:!0,size:this.props.colorFormat.length,accessor:"getColor",semanticType:"color",defaultValue:O},instanceModelMatrix:y.UB})}updateState(e){let{mesh:t}=e.props;if(t instanceof g.u&&t!==e.oldProps.mesh&&function(e){if(e.indices&&e.indices.data.length>1||Object.values(e.attributes).some(e=>e&&"data"in e&&e.data.length>1))throw Error("SimpleMeshLayer GPU mesh attributes and indices must be single-chunk")}(t),Object.keys(this.resolveColumns(w.cc)).length)return void this.updateColumnState(e);let o=this.restoreAccessorState();super.updateState(e);let{props:s,oldProps:i,changeFlags:r}=e;r.propsOrDataChanged&&(this.state.positionBounds=null),(o||s.mesh!==i.mesh||r.extensionsChanged)&&(this.state.positionBounds=null,this.state.model?.destroy(),this.state.model=void 0,s.mesh&&(this.state.model=this.getModel(s.mesh),this.setState({hasNormals:S(s.mesh)})),this.getAttributeManager().invalidateAll()),s.texture!==i.texture&&s.texture instanceof p.g&&this.setTexture(s.texture),this.state.model&&this.state.model.setTopology(this.getMeshTopology())}updateColumnState(e){let{props:t,oldProps:o,changeFlags:s}=e;if(t.extensions.length||Object.keys(t.transitions||{}).length)throw Error("SimpleMesh Arrow columns do not support extensions or transitions");let i=!this.state.columns;i&&(this.state.model?.destroy(),this.state.model=void 0,this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new c.h(this.context.device,{...w.cc,colors:{...w.cc.colors,defaultColor:O}},"SimpleMesh")),(i||t.mesh!==o.mesh)&&this.updateColumnModel(t.mesh);let r=this.state.arrowModel;r&&(r.setTopology(this.getMeshTopology()),r.shaderInputs.setProps({simpleMesh:this.getTextureProps(t.texture)})),this.updateInstanceColumns(e)}getMeshTopology(){let{mesh:e,wireframe:t}=this.props;return t?"line-strip":e instanceof g.u?e.topology:"triangle-list"}updateColumnModel(e){if(this.state.arrowModel?.destroy(),this.state.ownedArrowGeometry?.destroy(),this.state.arrowModel=void 0,this.state.ownedArrowGeometry=void 0,this.state.positionBounds=null,!e)return;let t=e instanceof g.u?L(e):(0,f.M)(this.context.device,A(e));t!==e&&(this.state.ownedArrowGeometry=t),this.state.hasNormals=S(e),this.state.arrowModel=new v.X(this.context.device,{...this.getShaders(),id:this.props.id,geometry:t,bufferLayout:this.state.columns.getBufferLayouts(),isInstanced:!0,inferDrawCount:"instance"})}updateInstanceColumns({props:e,oldProps:t,changeFlags:o}){let s=w.EN.some(o=>{let s=e[o],i=t[o];return("function"!=typeof s||"function"!=typeof i)&&!(0,m.b)(s,i,1)});this.state.columns.updateIfNeeded({props:e,oldProps:t,changeFlags:{...o,dataChanged:o.dataChanged||!!s&&"mesh transforms changed"}},{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),prepareFallbacks:(t,o,s)=>(0,w._3)(this.context.device,e,t,o,s),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!e.positions&&e.getPosition===I&&!e.data?.attributes?.getPosition}})}restoreAccessorState(){return!!this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.updateColumnModel(null),this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),!0)}getModels(){return this.state?.arrowModel?[this.state.arrowModel]:super.getModels()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}finalizeState(e){super.finalizeState(e),this.state.columns?.destroy(),this.state.ownedArrowGeometry?.destroy(),this.state.emptyTexture.destroy()}draw(e){let{columns:t}=this.state,o=this.state.arrowModel??this.state.model;if(!o)return;let{viewport:s,renderPass:i}=this.context,{sizeScale:r,coordinateSystem:n,_instanced:a}=this.props,l={sizeScale:r,rowIndexOffset:0,composeModelMatrix:!a||(0,y.wi)(s,this.state.sourceCrs?.signature||n,!!this.state.preproject),flatShading:!this.state.hasNormals};o.shaderInputs.setProps({simpleMesh:l}),t?t.draw(o,i,e=>o.shaderInputs.setProps({simpleMesh:{rowIndexOffset:e}}),this.getModelDrawOptions(o,e),this.getNumInstances()):o.draw(i,this.getModelDrawOptions(o,e))}get isLoaded(){return!!((this.state?.model||this.state?.arrowModel)&&!this.state.columns?.loading&&super.isLoaded)}getModel(e){let t=new u.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:e instanceof g.u?L(e):A(e),isInstanced:!0});return t.shaderInputs.setProps({simpleMesh:this.getTextureProps(this.props.texture)}),t}setTexture(e){let{model:t}=this.state;t&&t.shaderInputs.setProps({simpleMesh:this.getTextureProps(e)})}getTextureProps(e){let t=e||this.state.emptyTexture;return{..."webgpu"===this.context.device.type?{simpleMeshTexture:t}:{sampler:t},hasTexture:!!e}}}E.defaultProps={mesh:{type:"object",value:null,async:!0},texture:{type:"image",value:null,async:!0},positions:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},sizeScale:{type:"number",value:1,min:0},_instanced:!0,wireframe:!1,material:!0,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:I},getColor:{type:"accessor",arrow:!0,value:O},getOrientation:{type:"accessor",arrow:"row",value:[0,0,0]},getScale:{type:"accessor",arrow:"row",value:[1,1,1]},getTranslation:{type:"accessor",arrow:"row",value:[0,0,0]},getTransformMatrix:{type:"accessor",arrow:"row",value:[]},textureParameters:{type:"object",ignore:!0,value:null}},E.layerName="SimpleMeshLayer";let z=E},121671(e,t,o){o.d(t,{L6:()=>c,UB:()=>m,wi:()=>u});var s=o(953439);let i=Math.PI/180,r=new Float32Array(16),n=new Float32Array(12);function a(e,t,o){let s=t[0]*i,r=t[1]*i,n=t[2]*i,a=Math.sin(n),l=Math.sin(s),c=Math.sin(r),m=Math.cos(n),u=Math.cos(s),p=Math.cos(r),d=o[0],h=o[1],g=o[2];e[0]=d*p*u,e[1]=d*c*u,e[2]=-(d*l),e[3]=h*(-c*m+p*l*a),e[4]=h*(p*m+c*l*a),e[5]=h*u*a,e[6]=g*(c*a+p*l*m),e[7]=g*(-p*a+c*l*m),e[8]=g*u*m}function l(e){return e[0]=e[0],e[1]=e[1],e[2]=e[2],e[3]=e[4],e[4]=e[5],e[5]=e[6],e[6]=e[8],e[7]=e[9],e[8]=e[10],e[9]=e[12],e[10]=e[13],e[11]=e[14],e.subarray(0,12)}function c(e,t,o,s){if(e?.length===16)return l(new Float32Array(e));let i=new Float32Array(12);return a(i,t,o),i.set(s,9),i}let m={size:12,accessor:["getOrientation","getScale","getTranslation","getTransformMatrix"],shaderAttributes:{instanceModelMatrixCol0:{size:3,elementOffset:0},instanceModelMatrixCol1:{size:3,elementOffset:3},instanceModelMatrixCol2:{size:3,elementOffset:6},instanceTranslation:{size:3,elementOffset:9}},update(e,{startRow:t,endRow:o}){let{data:i,getOrientation:c,getScale:m,getTranslation:u,getTransformMatrix:p}=this.props,d=Array.isArray(p)&&16===p.length,h=Array.isArray(m),g=Array.isArray(c),f=Array.isArray(u),v="function"==typeof p;e.constant=d||!v&&g&&h&&f;let y=e.value;if(e.constant){let t;d?(r.set(p),t=l(r)):(a(t=n,c,m),t.set(u,9)),e.value=new Float32Array(t)}else{let d=t*e.size,{iterable:M,objectInfo:x}=(0,s.X)(i,t,o);for(let e of M){let t;x.index++;let o=v?p(e,x):null;o?.length===16?(r.set(o),t=l(r)):(a(t=n,g?c:c(e,x),h?m:m(e,x)),t.set(f?u:u(e,x),9)),y[d++]=t[0],y[d++]=t[1],y[d++]=t[2],y[d++]=t[3],y[d++]=t[4],y[d++]=t[5],y[d++]=t[6],y[d++]=t[7],y[d++]=t[8],y[d++]=t[9],y[d++]=t[10],y[d++]=t[11]}}}};function u(e,t,o=!1){return o?"cartesian"===t:t===e.crs?.signature||"cartesian"===t||"meter-offsets"===t||"default"===t&&!e.isGeospatial}},629581(e,t,o){o.d(t,{EN:()=>n,_3:()=>c,cc:()=>l});var s=o(953439),i=o(508994),r=o(121671);let n=["getTransformMatrix","getOrientation","getScale","getTranslation"],a=Object.keys(r.UB.shaderAttributes),l={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",size:4}};for(let e of a)l[e]={attribute:e,accessor:e,semantic:"vector",size:3,prop:!1};function c(e,t,o,l,c){let m=t.data?.attributes?.instanceModelMatrix,u=m instanceof i.h?{buffer:m}:ArrayBuffer.isView(m)?{value:m}:m;if(!u){let e=n.map(e=>t[e]),i="function"!=typeof e[0]&&e[0]?.length===16||e.every(e=>Array.isArray(e)),a=i?1:l,c=new Float32Array(12*a),{objectInfo:m}=(0,s.X)(t.data);for(let t=0;t<a;t++){m.index=t;let s=o.at(t),i="function"==typeof e[0]?e[0](s,m):e[0],[n,a,l]=i?.length===16?[[],[],[]]:e.slice(1).map(e=>"function"==typeof e?e(s,m):e);c.set((0,r.L6)(i,n,a,l),12*t)}u={value:c,constant:i}}if(!u.constant&&!u.buffer&&l){let t=e.createBuffer({data:u.value,usage:i.h.VERTEX|i.h.COPY_DST});c(t),u={...u,buffer:t}}return Object.fromEntries(a.map((e,t)=>[e,{...u,size:3,stride:u.stride??48,offset:(u.offset??0)+12*t}]))}},378168(e,t,o){o.d(t,{w:()=>a});var s=o(289907),i=o(825261),r=o(996489),n=o(263484);let a={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[i.x,s.$n],source:r.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:e=>({...a.defaultUniforms,...e})}},984506(e,t,o){o.d(t,{K:()=>s});let s={name:"normalTransform",vs:`
vec3 normalTransform_direction(mat3 transform, vec3 normal) {
  mat3 cofactors = mat3(
    cross(transform[1], transform[2]),
    cross(transform[2], transform[0]),
    cross(transform[0], transform[1])
  );
  vec3 direction = cofactors * normal;
  return dot(transform[0], cofactors[0]) < 0.0 ? -direction : direction;
}
`,source:`
fn normalTransform_direction(transform: mat3x3f, normal: vec3f) -> vec3f {
  let cofactors = mat3x3f(
    cross(transform[1], transform[2]),
    cross(transform[2], transform[0]),
    cross(transform[0], transform[1])
  );
  let direction = cofactors * normal;
  return select(direction, -direction, dot(transform[0], cofactors[0]) < 0.0);
}
`}}}]);
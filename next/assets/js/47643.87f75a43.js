"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["47643"],{32854(e,t,i){i.d(t,{iA:()=>z,gV:()=>k});var o=i(42216),s=i(2433),r=i(34396),n=i(42542),a=i(47589),l=i(37244),c=i(25900),p=i(38689),d=i(76525),u=i(2143),g=i(33439),h=i(45749),m=i(24731),f=i(79650),v=i(67644),y=i(7595);function C(e,t=_,i={}){let o;return{loader:t,resolver:M({sourceUrl:w(e,"tileset.3tz"),async loadFile(t){o||=I(e).then(e=>A(e,i));let s=await o;return await s.getFile(t)}},"tileset.json","raw")}}function x(e,t=b,i={}){let o;return{loader:t,resolver:M({sourceUrl:w(e,"tileset.slpk"),async loadFile(t,s="http"){o||=I(e).then(e=>S(e,i));let r=await o;return await r.getFile(t,s)}},"","http")}}let _={id:"3d-tiles",name:"3D Tiles",module:"3d-tiles",version:"latest",extensions:["json"],mimeTypes:["application/json"],options:{},parse:async()=>{throw Error("Tiles3D archive URLs require a 3D Tiles loader")}},b={id:"i3s",name:"I3S",module:"i3s",version:"latest",extensions:["json"],mimeTypes:["application/json"],options:{},parse:async()=>{throw Error("SLPK archive URLs require an I3S loader")}};function M(e,t,i){let o=t?`${e.sourceUrl}/${t}`:e.sourceUrl;return{loadRoot:(s,r,n)=>P(e,o,t,i,r,n),loadResource(t,i,o){let s=L(t,t,e.sourceUrl);return P(e,t,s,"http",i,o)}}}async function P(e,t,i,o,s,r){var n,a;let l=await e.loadFile(i,o),c=(n=e,a=t,async e=>{let t=L("string"==typeof e?e:e instanceof URL?e.toString():e.url,a,n.sourceUrl);return new Response(await n.loadFile(t,"http"),{status:200})});return(0,u.q)(l,s,{...r,core:{...r.core,fetch:c}},{url:t,fetch:c,_parse:u.q,loaders:[s]})}async function I(e){if("string"!=typeof e)return new m.K(e);if(/^https?:\/\//i.test(e))return new f.$(e);let t=await (0,g.t2)(e);return new m.K(await t.arrayBuffer())}function w(e,t){if("string"==typeof e)return e;let i="name"in e&&"string"==typeof e.name&&e.name?e.name:t;return`memory://${i}`}function T(e){let t=e.indexOf("?");return t>=0?e.slice(0,t):e}function L(e,t,i){let o=T(e),s=T(i),r=v.dirname(T(t)),n=o.match(/\.(3tz|slpk)\/(.*)$/i);if(n?.[2])return n[2];let a=o.startsWith(s)?o:v.resolve(r,o);return a===s?"":a.startsWith(`${s}/`)?a.slice(s.length+1):a.replace(/^\/+/,"")}async function A(e,t){let i=new O(e,void 0,void 0,t);try{return await i.initializeIndex("@3dtilesIndex1@"),i}catch(e){throw await i.close(),e}}async function S(e,t){let i=new E(e,void 0,void 0,t);try{return await i.initializeIndex("@specialIndexFileHASH128@",!0),i}catch(e){throw await i.close(),e}}class O extends y.u{async getFile(e){let t=await this.getFileBytes(e.toLowerCase());if(t||(t=await this.getFileBytes(e)),!t)throw Error(`No such file in the archive: ${e}`);return t}async getFileBytes(e){return await this.readZipEntry(e)??null}}let R=[{test:/^$/,extensions:["3dSceneLayer.json.gz"]},{test:/nodepages\/\d+$/,extensions:[".json.gz"]},{test:/sublayers\/\d+$/,extensions:["/3dSceneLayer.json.gz"]},{test:/nodes\/(\d+|root)$/,extensions:["/3dNodeIndexDocument.json.gz"]},{test:/nodes\/\d+\/textures\/.+$/,extensions:[".jpg",".png",".bin.dds.gz",".ktx",".ktx2"]},{test:/nodes\/\d+\/geometries\/\d+$/,extensions:[".bin.gz",".draco.gz"]},{test:/nodes\/\d+\/attributes\/f_\d+\/\d+$/,extensions:[".bin.gz"]},{test:/statistics\/(f_\d+\/\d+|summary)$/,extensions:[".json.gz"]},{test:/nodes\/\d+\/shared$/,extensions:["/sharedResource.json.gz"]}];class E extends y.u{async getFile(e,t="raw"){if("http"===t){let t=R.find(t=>t.test.test(e))?.extensions;if(t)for(let i of t){let t=await this.getDataByPath(`${e}${i}`);if(t)return t}}if("raw"===t){let t=await this.getDataByPath(`${e}.gz`);if(t)return t;let i=await this.getFileBytes(e);if(i)return i}throw Error(`No such file in the archive: ${e}`)}async getDataByPath(e){let t=await this.getFileBytes(e.toLowerCase());if(t||(t=await this.getFileBytes(e)),t)return/\.gz$/.test(e)?await new h.hj().decompress(t):t}async getFileBytes(e){return await this.readZipEntry(e)}}class z extends o.A{static layerName="Tile3DSourceLayer";static defaultProps=o.A.defaultProps;constructor(e){super(e),this._loadTileset=e=>this.loadSourceTileset(e).catch(e=>this.raiseError(e,"loading source tileset"))}initializeState(){super.initializeState()}updateState(e){super.updateState(e),this.state.tileset3d&&void 0===this.state.frameNumber&&this.updateLoadedTileset()}async loadSourceTileset(e){if((0,r.$)(e)){e.coreApi||=l.k;let t=new n.Q(e,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate()});this.setState({tileset3d:t,layerMap:{}}),await t.tilesetInitializationPromise,this.updateLoadedTileset(),this.props.onTilesetLoad?.(t);return}let{loadOptions:t={}}=this.props,i=this.props.loaders?.length?this.props.loaders:this.props.loader,o=(Array.isArray(i)?i:[i]).filter(Boolean),s=function(e,t){if("string"==typeof e&&e.toLowerCase().includes("/sceneserver"))return t.find(e=>"i3s"===e.id||"slpk"===e.id)}(e,o)||await (0,c.M)(e,o,{...t,core:{...t.core,ignoreRegisteredLoaders:!0,nothrow:!0}})||o[0];if(!s)throw Error("Tile3DSourceLayer requires a loader for URL or Blob inputs.");let a=await (0,p.u)(s,t,"string"==typeof e?e:void 0),{tileset:u,...g}=t=await (0,d.M8)("getAuthentications"in s&&s.getAuthentications?s:a,"string"==typeof e?e:"",t),h={loadOptions:{...g},...u},m=e;if("string"==typeof e&&a.preload){let i=await a.preload(e,t);i.url&&(m=i.url);let o=i.credentials;if(o?.length){let e=[...h.loadOptions.core?.credentials||[],...o];h.loadOptions.core={...h.loadOptions.core,credentials:e}}else if(i.headers){let e=h.loadOptions.core?.fetch;h.loadOptions.core={...h.loadOptions.core,fetch:{..."object"==typeof e?e:{},headers:i.headers}}}Object.assign(h,i)}let f=k(m,a,h.loadOptions,l.k),v=new n.Q(f,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate(),...h});this.setState({tileset3d:v,layerMap:{}}),await v.tilesetInitializationPromise,this.updateLoadedTileset(),this.props.onTilesetLoad?.(v)}updateLoadedTileset(){let{activeViewports:e,lastUpdatedViewports:t}=this.state,i=Object.keys(e).length?e:t;this._updateTileset(i)}}function k(e,t,i,o=l.k){let r=function(e){if("cesium-ion"!==e.id)return e;let{parseUrl:t,preload:i,...o}=e;return o}(t),n="string"==typeof e?e.toLowerCase():"";if(e instanceof Blob&&"slpk"!==r.id&&"3tz"!==r.id)throw Error("Tile3DSourceLayer Blob inputs require a 3TZ or SLPK archive loader so relative resources can be resolved.");if("slpk"===r.id||n.endsWith(".slpk")){let t="slpk"===r.id?x(e):x(e,r);return new s.T({url:e,loader:t.loader,basePath:e,resolver:t.resolver,coreApi:o},i)}if("3tz"===r.id||n.endsWith(".3tz")){let t="3tz"===r.id?C(e):C(e,r);return new a.Q({url:e,loader:t.loader,basePath:e,resolver:t.resolver,coreApi:o},i)}return"i3s"===r.id?new s.T({url:e,loader:r,coreApi:o},i):new a.Q({url:e,loader:r,coreApi:o},i)}},42216(e,t,i){i.d(t,{A:()=>er});var o=i(25337),s=i(59452),r=i(3459),n=i(44771),a=i(90383),l=i(32389),c=i(88599),p=i(66260),d=i(84175),u=i(46487),g=i(78168),h=i(19754),m=i(60608),f=i(7914),v=i(55861),y=i(82192),C=i(3770),x=i(60167),_=i(21671);let b=`\
layout(std140) uniform simpleMeshUniforms {
  float sizeScale;
  bool composeModelMatrix;
  bool hasTexture;
  bool flatShading;
  highp uint rowIndexOffset;
} simpleMesh;
`,M={name:"simpleMesh",source:`\
struct SimpleMeshUniforms {
  sizeScale: f32,
  composeModelMatrix: f32,
  hasTexture: f32,
  flatShading: f32,
  rowIndexOffset: u32,
};

@group(0) @binding(auto) var<uniform> simpleMesh: SimpleMeshUniforms;
@group(0) @binding(auto) var simpleMeshTexture: texture_2d<f32>;
@group(0) @binding(auto) var simpleMeshTextureSampler: sampler;
`,vs:b,fs:b,uniformTypes:{sizeScale:"f32",composeModelMatrix:"f32",hasTexture:"f32",flatShading:"f32",rowIndexOffset:"u32"}},P=`#version 300 es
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
normals_commonspace = project_normal(instanceModelMatrix * normals);
geometry.worldPosition += pos;
gl_Position = project_position_to_clipspace(pos + instancePositions, instancePositions64Low, vec3(0.0), position_commonspace);
geometry.position = position_commonspace;
}
else {
pos = project_size(pos);
DECKGL_FILTER_SIZE(pos, geometry);
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, pos, position_commonspace);
geometry.position = position_commonspace;
normals_commonspace = project_normal(instanceModelMatrix * normals);
}
geometry.normal = normals_commonspace;
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,I=`#version 300 es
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
`,w=`\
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

  if (simpleMesh.composeModelMatrix > 0.5) {
    DECKGL_FILTER_SIZE(&meshPosition, geometry);
    geometry.normal = project_normal(instanceModelMatrix * attributes.normals);
    geometry.worldPosition += meshPosition;
    let projected = project_position_to_clipspace_and_commonspace(
      attributes.instancePositions + meshPosition,
      attributes.instancePositions64Low,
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
    geometry.normal = project_normal(instanceModelMatrix * attributes.normals);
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
    return vec4<f32>(varyings.pickingColor, 1.0);
  }

  var color = varyings.color;
  if (simpleMesh.hasTexture > 0.5) {
    color = textureSample(simpleMeshTexture, simpleMeshTextureSampler, varyings.texCoords);
  }

  var normal = varyings.normal;
  if (simpleMesh.flatShading > 0.5) {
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
`;var T=i(29581),L=i(34980);function A(e){let t=e.positions||e.POSITION;r.A.assert(t,'no "postions" or "POSITION" attribute in mesh');let i=t.value.length/t.size,o=e.COLOR_0||e.colors;o||(o={size:3,value:new Float32Array(3*i).fill(1)});let s=e.NORMAL||e.normals;s||(s={size:3,value:new Float32Array(3*i).fill(0)});let n=e.TEXCOORD_0||e.texCoords;return n||(n={size:2,value:new Float32Array(2*i).fill(0)}),{positions:t,colors:o,normals:s,texCoords:n}}function S(e){if(e instanceof o.V2)return e.attributes=A(e.attributes),e;if(!e.attributes)return new o.V2({topology:"triangle-list",attributes:A(e)});{let{indices:t}=e,i=t?.value,s=i instanceof Int32Array?{...t,value:new Uint32Array(i.buffer,i.byteOffset,i.length)}:t;return new o.V2({...e,indices:s,topology:"triangle-list",attributes:A(e.attributes)})}}let O=e=>e.position,R=[0,0,0,255];function E(e){if(e instanceof y.u)return!!(e.attributes.normals||e.bufferLayout?.some(e=>e.attributes?.some(e=>"normals"===e.attribute)));let t=e.attributes||e;return!!(t.NORMAL||t.normals)}class z extends p.A{getShaders(){return super.getShaders({vs:P,fs:I,source:w,defines:{TERRAIN_COVER_BEFORE_LIGHTING:!0},modules:[d.A,u.A,g.w,h.Ay,M]})}getBounds(){if(this.props._instanced)return this.state.columns?this.state.columns.getBounds():super.getBounds();let e=this.state.positionBounds;if(e)return e;let{mesh:t}=this.props;if(!t||t instanceof y.u)return null;if(!(e=t.header?.boundingBox)){let{attributes:i}=S(t);i.POSITION=i.POSITION||i.positions,e=(0,L.l)(i)}let i=this.getAttributeManager()?.getAttributes().instanceModelMatrix,o=i?.value;if(e&&o&&o.length>=12&&this.getNumInstances()>0){let t=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]],s=i.constant?1:Math.min(this.getNumInstances(),Math.floor(o.length/12));for(let i=0;i<s;i++){let s=12*i;for(let i=0;i<8;i++){let r=e[1&i][0],n=e[i>>1&1][1],a=e[i>>2&1][2];for(let e=0;e<3;e++){let i=(o[s+e]*r+o[s+e+3]*n+o[s+e+6]*a)*this.props.sizeScale+o[s+e+9];t[0][e]=Math.min(t[0][e],i),t[1][e]=Math.max(t[1][e],i)}}}e=t}let s=super.getBounds();return e&&s&&(e=e.map((e,t)=>e.map((e,i)=>e+(s[t][i]||0)))),this.state.positionBounds=e,e}initializeState(){this.initializeAccessorAttributes(),this.setState({emptyTexture:this.context.device.createTexture({data:new Uint8Array(4),width:1,height:1})})}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{transition:!0,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),size:3,accessor:"getPosition"},instanceColors:{type:"unorm8",transition:!0,size:this.props.colorFormat.length,accessor:"getColor",semanticType:"color",defaultValue:R},instanceModelMatrix:_.UB})}updateState(e){let{mesh:t}=e.props;if(t instanceof y.u&&t!==e.oldProps.mesh&&function(e){if(e.indices&&e.indices.data.length>1||Object.values(e.attributes).some(e=>e&&"data"in e&&e.data.length>1))throw Error("SimpleMeshLayer GPU mesh attributes and indices must be single-chunk")}(t),Object.keys(this.resolveColumns(T.cc)).length)return void this.updateColumnState(e);let i=this.restoreAccessorState();super.updateState(e);let{props:o,oldProps:s,changeFlags:r}=e;r.propsOrDataChanged&&(this.state.positionBounds=null),(i||o.mesh!==s.mesh||r.extensionsChanged)&&(this.state.positionBounds=null,this.state.model?.destroy(),this.state.model=void 0,o.mesh&&(this.state.model=this.getModel(o.mesh),this.setState({hasNormals:E(o.mesh)})),this.getAttributeManager().invalidateAll()),o.texture!==s.texture&&o.texture instanceof v.g&&this.setTexture(o.texture),this.state.model&&this.state.model.setTopology(this.getMeshTopology())}updateColumnState(e){let{props:t,oldProps:i,changeFlags:o}=e;if(t.extensions.length||Object.keys(t.transitions||{}).length)throw Error("SimpleMesh Arrow columns do not support extensions or transitions");let s=!this.state.columns;s&&(this.state.model?.destroy(),this.state.model=void 0,this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new m.h(this.context.device,{...T.cc,colors:{...T.cc.colors,defaultColor:R}},"SimpleMesh")),(s||t.mesh!==i.mesh)&&this.updateColumnModel(t.mesh);let r=this.state.arrowModel;r&&(r.setTopology(this.getMeshTopology()),r.shaderInputs.setProps({simpleMesh:this.getTextureProps(t.texture)})),this.updateInstanceColumns(e)}getMeshTopology(){let{mesh:e,wireframe:t}=this.props;return t?"line-strip":e instanceof y.u?e.topology:"triangle-list"}updateColumnModel(e){if(this.state.arrowModel?.destroy(),this.state.ownedArrowGeometry?.destroy(),this.state.arrowModel=void 0,this.state.ownedArrowGeometry=void 0,this.state.positionBounds=null,!e)return;let t=e instanceof y.u?e:(0,C.M)(this.context.device,S(e));t!==e&&(this.state.ownedArrowGeometry=t),this.state.hasNormals=E(e),this.state.arrowModel=new x.X(this.context.device,{...this.getShaders(),id:this.props.id,geometry:t,bufferLayout:this.state.columns.getBufferLayouts(),isInstanced:!0,inferDrawCount:"instance"})}updateInstanceColumns({props:e,oldProps:t,changeFlags:i}){let o=T.EN.some(i=>{let o=e[i],s=t[i];return("function"!=typeof o||"function"!=typeof s)&&!(0,f.b)(o,s,1)});this.state.columns.updateIfNeeded({props:e,oldProps:t,changeFlags:{...i,dataChanged:i.dataChanged||!!o&&"mesh transforms changed"}},{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),prepareFallbacks:(t,i,o)=>(0,T._3)(this.context.device,e,t,i,o),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!e.positions&&e.getPosition===O&&!e.data?.attributes?.getPosition}})}restoreAccessorState(){return!!this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.updateColumnModel(null),this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),!0)}getModels(){return this.state?.arrowModel?[this.state.arrowModel]:super.getModels()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}finalizeState(e){super.finalizeState(e),this.state.columns?.destroy(),this.state.ownedArrowGeometry?.destroy(),this.state.emptyTexture.delete()}draw({uniforms:e}){let{columns:t}=this.state,i=this.state.arrowModel??this.state.model;if(!i)return;let{viewport:o,renderPass:s}=this.context,{sizeScale:r,coordinateSystem:n,_instanced:a}=this.props,l={sizeScale:r,rowIndexOffset:0,composeModelMatrix:!a||(0,_.wi)(o,this.state.sourceCrs?.signature||n,!!this.state.preproject),flatShading:!this.state.hasNormals};i.shaderInputs.setProps({simpleMesh:l}),t?t.draw(i,s,e=>{i.setInstanceCount(Math.min(i.instanceCount,Math.max(0,this.getNumInstances()-e))),i.shaderInputs.setProps({simpleMesh:{rowIndexOffset:e}})}):i.draw(s)}get isLoaded(){return!!((this.state?.model||this.state?.arrowModel)&&!this.state.columns?.loading&&super.isLoaded)}getModel(e){let t=new c.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:e instanceof y.u?e:S(e),isInstanced:!0});return t.shaderInputs.setProps({simpleMesh:this.getTextureProps(this.props.texture)}),t}setTexture(e){let{model:t}=this.state;t&&t.shaderInputs.setProps({simpleMesh:this.getTextureProps(e)})}getTextureProps(e){let t=e||this.state.emptyTexture;return{..."webgpu"===this.context.device.type?{simpleMeshTexture:t}:{sampler:t},hasTexture:!!e}}}z.defaultProps={mesh:{type:"object",value:null,async:!0},texture:{type:"image",value:null,async:!0},positions:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},sizeScale:{type:"number",value:1,min:0},_instanced:!0,wireframe:!1,material:!0,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:O},getColor:{type:"accessor",arrow:!0,value:R},getOrientation:{type:"accessor",arrow:"row",value:[0,0,0]},getScale:{type:"accessor",arrow:"row",value:[1,1,1]},getTranslation:{type:"accessor",arrow:"row",value:[0,0,0]},getTransformMatrix:{type:"accessor",arrow:"row",value:[]},textureParameters:{type:"object",ignore:!0,value:null}},z.layerName="SimpleMeshLayer";let k=z,N=`\
layout(std140) uniform meshUniforms {
  bool pickFeatureIds;
} mesh;
`,U={name:"mesh",vs:N,fs:N,source:`\
struct MeshUniforms {
  pickFeatureIds: f32,
};

@group(0) @binding(auto) var<uniform> mesh: MeshUniforms;
`,uniformTypes:{pickFeatureIds:"f32"}};var F=i(9515);let j=F.s.source.replace(/fn pbr_setPositionNormalTangentUV\([\s\S]*?\n}\n/,`fn pbr_setPositionNormalTangentUV(position: vec4f, normal: vec4f, tangent: vec4f, uv: vec2f)
{
  fragmentInputs.pbr_vPosition = position.xyz;
  fragmentInputs.pbr_vNormal = normal.xyz;
  fragmentInputs.pbr_vTBN = mat3x3f(
    vec3f(1.0, 0.0, 0.0),
    vec3f(0.0, 1.0, 0.0),
    vec3f(0.0, 0.0, 1.0)
  );
  fragmentInputs.pbr_vUV0 = uv;
  fragmentInputs.pbr_vUV1 = uv;
}
`).replace(/pbrProjection\.camera/g,"project.cameraPosition"),D={...F.s,source:j},G=`#version 300 es
#define SHADER_NAME simple-mesh-layer-vs
in vec3 positions;
in vec3 normals;
in vec3 colors;
in vec2 texCoords;
in vec4 uvRegions;
in float rowIndexes;
in vec4 instanceColors;
in vec3 instanceModelMatrixCol0;
in vec3 instanceModelMatrixCol1;
in vec3 instanceModelMatrixCol2;
out vec2 vTexCoord;
out vec3 cameraPosition;
out vec3 normals_commonspace;
out vec4 position_commonspace;
out vec4 vColor;
vec2 applyUVRegion(vec2 uv) {
#if HAS_UV_REGIONS
return fract(uv) * (uvRegions.zw - uvRegions.xy) + uvRegions.xy;
#else
return uv;
#endif
}
void main(void) {
vec2 uv = applyUVRegion(texCoords);
geometry.uv = uv;
if (mesh.pickFeatureIds) {
geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
} else {
geometry.pickingColor = picking_getPickingColorFromInstanceID();
}
mat3 instanceModelMatrix = mat3(instanceModelMatrixCol0, instanceModelMatrixCol1, instanceModelMatrixCol2);
vTexCoord = uv;
cameraPosition = project.cameraPosition;
vColor = vec4(colors * instanceColors.rgb, instanceColors.a);
vec3 pos = (instanceModelMatrix * positions) * simpleMesh.sizeScale;
vec3 projectedPosition = project_position(positions);
position_commonspace = vec4(projectedPosition, 1.0);
gl_Position = project_common_position_to_clipspace(position_commonspace);
geometry.position = position_commonspace;
normals_commonspace = project_normal(instanceModelMatrix * normals);
geometry.normal = normals_commonspace;
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
#ifdef MODULE_PBRMATERIAL
pbr_vPosition = geometry.position.xyz;
#ifdef HAS_NORMALS
pbr_vNormal = geometry.normal;
#endif
#ifdef HAS_UV
pbr_vUV0 = uv;
#else
pbr_vUV0 = vec2(0., 0.);
#endif
pbr_vUV1 = vec2(0., 0.);
geometry.uv = pbr_vUV0;
#endif
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,V=`#version 300 es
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
#ifdef MODULE_PBRMATERIAL
fragColor = pbr_filterColor(vColor);
geometry.uv = pbr_vUV0;
fragColor.a *= layer.opacity;
#else
geometry.uv = vTexCoord;
vec3 normal;
if (simpleMesh.flatShading) {
normal = normalize(cross(dFdx(position_commonspace.xyz), dFdy(position_commonspace.xyz)));
} else {
normal = normals_commonspace;
}
vec4 color = simpleMesh.hasTexture ? texture(sampler, vTexCoord) : vColor;
vec3 lightColor = lighting_getLightColor(color.rgb, cameraPosition, position_commonspace.xyz, normal);
fragColor = vec4(lightColor, color.a * layer.opacity);
#endif
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,B=`\
struct VertexInputs {
  @location(0) positions: vec3<f32>,
#ifdef HAS_NORMALS
  @location(1) normals: vec3<f32>,
#endif
  @location(2) colors: vec4<f32>,
#ifdef HAS_UV
  @location(3) texCoords: vec2<f32>,
#endif
#ifdef HAS_UV_REGIONS
  @location(4) uvRegions: vec4<f32>,
#endif
#ifdef HAS_FEATURE_IDS
  @location(5) rowIndexes: u32,
#endif
  @location(6) instanceColors: vec4<f32>,
  @location(7) instanceModelMatrixCol0: vec3<f32>,
  @location(8) instanceModelMatrixCol1: vec3<f32>,
  @location(9) instanceModelMatrixCol2: vec3<f32>,
};

struct FragmentInputs {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) texCoord: vec2<f32>,
  @location(2) pbrPosition: vec3<f32>,
  @location(3) pbrNormal: vec3<f32>,
  @location(4) pickingColor: vec3<f32>,
};

fn applyUVRegion(uv: vec2<f32>, uvRegion: vec4<f32>) -> vec2<f32> {
#ifdef HAS_UV_REGIONS
  // https://github.com/Esri/i3s-spec/blob/master/docs/1.7/geometryUVRegion.cmn.md
  return fract(uv) * (uvRegion.zw - uvRegion.xy) + uvRegion.xy;
#else
  return uv;
#endif
}

@vertex
fn vertexMain(
  inputs: VertexInputs,
  @builtin(instance_index) instanceIndex: u32
) -> FragmentInputs {
  var outputs: FragmentInputs;
  var texCoord = vec2<f32>(0.0);
  var normal = vec3<f32>(0.0, 0.0, 1.0);
  var uvRegion = vec4<f32>(0.0);

#ifdef HAS_UV
  texCoord = inputs.texCoords;
#endif
#ifdef HAS_NORMALS
  normal = inputs.normals;
#endif
#ifdef HAS_UV_REGIONS
  uvRegion = inputs.uvRegions;
#endif

  texCoord = applyUVRegion(texCoord, uvRegion);
  geometry.uv = texCoord;
#ifdef HAS_FEATURE_IDS
  geometry.pickingColor = picking_getPickingColorFromIndex(inputs.rowIndexes);
#else
  geometry.pickingColor = picking_getPickingColorFromIndex(instanceIndex);
#endif

  let instanceModelMatrix = mat3x3<f32>(
    inputs.instanceModelMatrixCol0,
    inputs.instanceModelMatrixCol1,
    inputs.instanceModelMatrixCol2
  );
  let commonPosition = vec4<f32>(project_position_vec3_f32(inputs.positions), 1.0);

  geometry.position = commonPosition;
  geometry.normal = project_normal(instanceModelMatrix * normal);

  outputs.position = project_common_position_to_clipspace(commonPosition);
  outputs.color = vec4<f32>(
    inputs.colors.rgb * inputs.instanceColors.rgb,
    inputs.instanceColors.a
  );
  outputs.texCoord = texCoord;
  outputs.pbrPosition = commonPosition.xyz;
  outputs.pbrNormal = geometry.normal;
  outputs.pickingColor = geometry.pickingColor;
  return outputs;
}

@fragment
fn fragmentMain(inputs: FragmentInputs) -> @location(0) vec4<f32> {
  fragmentGeometry.uv = inputs.texCoord;

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(inputs.pickingColor)) {
      discard;
    }
    return vec4<f32>(inputs.pickingColor, 1.0);
  }

  fragmentInputs.pbr_vPosition = inputs.pbrPosition;
  fragmentInputs.pbr_vUV0 = inputs.texCoord;
  fragmentInputs.pbr_vUV1 = vec2<f32>(0.0);
  fragmentInputs.pbr_vNormal = inputs.pbrNormal;

  var color = pbr_filterColor(inputs.color);
  color.a *= layer.opacity;

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(inputs.pickingColor - highlightedObjectColor))) {
      let highlightAlpha = picking.highlightColor.a;
      let blendedAlpha = highlightAlpha + color.a * (1.0 - highlightAlpha);
      if (blendedAlpha > 0.0) {
        color = vec4<f32>(
          mix(color.rgb, picking.highlightColor.rgb, highlightAlpha / blendedAlpha),
          blendedAlpha
        );
      }
    }
  }

  return deckgl_premultiplied_alpha(color);
}
`;class H extends k{getShaders(){let e=super.getShaders();return{...e,vs:G,fs:V,source:B,modules:[...e.modules,D,U]}}initializeState(){let{featureIds:e}=this.props;super.initializeState();let t=this.getAttributeManager();e&&t.add({rowIndexes:{type:"uint32",size:1,noAlloc:!0,update:this.calculateFeatureIdsPickingIndexes}})}updateState(e){super.updateState(e);let{props:t,oldProps:i}=e;t.pbrMaterial!==i.pbrMaterial&&this.updatePbrMaterialUniforms(t.pbrMaterial)}draw(e){let{featureIds:t}=this.props,{model:i}=this.state;if(!i)return;let o={camera:this.context.viewport.cameraPosition};i.shaderInputs.setProps({pbrProjection:o,mesh:{pickFeatureIds:!!t}}),super.draw(e)}getModel(e){var t;let i,o,{id:s}=this.props,r=this.parseMaterial(this.props.pbrMaterial,e);this.setState({parsedPBRMaterial:r});let n=this.getShaders();return o=(i=(t=e.attributes).positions||t.POSITION).value.length/i.size,t.COLOR_0||t.colors||(t.colors={size:4,value:new Uint8Array(4*o).fill(255),normalized:!0}),new c.A(this.context.device,{...this.getShaders(),id:s,geometry:e,bufferLayout:this.getAttributeManager().getBufferLayouts(),defines:{...n.defines,...r?.defines,HAS_UV_REGIONS:+!!e.attributes.uvRegions,HAS_FEATURE_IDS:+!!this.props.featureIds},parameters:r?.parameters,isInstanced:!0})}updatePbrMaterialUniforms(e){let{model:t}=this.state;if(t){let{mesh:i}=this.props,o=this.parseMaterial(e,i);this.setState({parsedPBRMaterial:o});let{pbr_baseColorSampler:s}=o.bindings,{emptyTexture:r}=this.state,n=s||r,a={..."webgpu"===this.context.device.type?{simpleMeshTexture:n}:{sampler:n},hasTexture:!!s},{camera:l,...c}={...o.bindings,...o.uniforms};t.shaderInputs.setProps({simpleMesh:a,pbrMaterial:c})}}parseMaterial(e,t){let i=!!(e.pbrMetallicRoughness&&e.pbrMetallicRoughness.baseColorTexture);return(0,l.lO)(this.context.device,{unlit:i,...e},{NORMAL:t.attributes.normals,TEXCOORD_0:t.attributes.texCoords},{pbrDebug:!1,lights:!0,useTangents:!1})}calculateFeatureIdsPickingIndexes(e){e.value=new Uint32Array(this.props.featureIds)}finalizeState(e){super.finalizeState(e),this.state.parsedPBRMaterial?.generatedTextures.forEach(e=>e.destroy()),this.setState({parsedPBRMaterial:null})}}H.layerName="MeshLayer",H.defaultProps={pbrMaterial:{type:"object",value:null},featureIds:{type:"array",value:null,optional:!0}};var $=i(37244),K=i(42542),Z=i(23974),q=i(47589),W=i(2433),Q=i(30371),X=i(97506);function J(e){if(!Array.isArray(e))return e;let t=[0,0,0,255];return(0,X.I)(e,t,0,4),t}let Y=[0],ee={[-1]:"default",0:"cartesian",1:"lnglat",2:"meter-offsets",3:"lnglat-offsets"},et=[0,0,0,255],ei=()=>[255,255,255],eo={getPointColor:{type:"accessor",value:et},pointSize:1,data:"",loader:Q.i,onTilesetLoad:{type:"function",value:e=>{}},onTileLoad:{type:"function",value:e=>{}},onTileUnload:{type:"function",value:e=>{}},onTileError:{type:"function",value:(e,t,i)=>{}},_getMeshColor:{type:"function",value:ei}};class es extends s.A{initializeState(){"onTileLoadFail"in this.props&&r.A.removed("onTileLoadFail","onTileError")(),this.state={layerMap:{},tileset3d:null,activeViewports:{},lastUpdatedViewports:null}}get isLoaded(){return!!(this.state?.tileset3d?.isLoaded()&&super.isLoaded)}shouldUpdateState({changeFlags:e}){return e.somethingChanged}updateState({props:e,oldProps:t,changeFlags:i}){if(e.data&&e.data!==t.data&&this._loadTileset(e.data),i.viewportChanged){let{activeViewports:e}=this.state;Object.keys(e).length&&(this._updateTileset(e),this.state.lastUpdatedViewports=e,this.state.activeViewports={})}let o=this.usesNormalizedColors();if(i.propsChanged||i.updateTriggersChanged||o!==this.state.normalizedColors){this.state.normalizedColors=o;let{layerMap:e}=this.state;for(let t in e)e[t].needsUpdate=!0}}finalizeState(e){this.state.tileset3d?.destroy(),this.state.tileset3d=null,this.state.layerMap={},this.state.activeViewports={},this.state.lastUpdatedViewports=null,super.finalizeState(e)}activateViewport(e){let{activeViewports:t,lastUpdatedViewports:i}=this.state;this.internalState.viewport=e,t[e.id]=e;let o=i?.[e.id];o&&e.equals(o)||(this.setChangeFlags({viewportChanged:!0}),this.setNeedsUpdate())}getPickingInfo({info:e,sourceLayer:t}){let i=t&&t.props.tile;return e.picked&&(e.object=i),e.sourceTile=i,e}filterSubLayer({layer:e,viewport:t,cullRect:i,isPicking:o}){let{tile:s}=e.props,{id:r}=t;if(!s.selected||!s.viewportIds.includes(r))return!1;if(o&&i&&s.content?.cartographicOrigin){let[e,o]=t.project(s.content.cartographicOrigin),r=i.x+i.width/2,n=i.y+i.height/2,a=Math.max(t.width,t.height)/4,l=e-r,c=o-n;if(l*l+c*c>a*a)return!1}return!0}_updateAutoHighlight(e){let t=e.sourceTile,i=this.state.layerMap[t?.id];i&&i.layer&&i.layer.updateAutoHighlight(e)}async _loadTileset(e){let t=this.props.loadOptions||{},i=this.props.loaders?.length?this.props.loaders:this.props.loader,o=Array.isArray(i)?i[0]:i,{tileset:s,...r}=t,n={loadOptions:{...r},...s},a={url:e,loader:o,coreApi:$.k},l="i3s"===o.id?new W.T(a,n.loadOptions):new q.Q(a,n.loadOptions),c=new K.Q(l,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate(),...n});await c.tilesetInitializationPromise,this.setState({tileset3d:c,layerMap:{}}),this._updateTileset(this.state.activeViewports),this.props.onTilesetLoad(c)}_onTileLoad(e){let{lastUpdatedViewports:t}=this.state;e.tileDrawn=!1,this.props.onTileLoad(e),this._updateTileset(t),this.setNeedsUpdate()}_onTileUnload(e){delete this.state.layerMap[e.id],this.props.onTileUnload(e)}_updateTileset(e){if(!e)return;let{tileset3d:t}=this.state,{timeline:i}=this.context,o=Object.keys(e).length;i&&o&&t&&t.selectTiles(Object.values(e)).then(e=>{this.state.frameNumber!==e&&this.setState({frameNumber:e})})}_getSubLayer(e,t){if(!e.content)return null;switch(e.type){case Z.WH.POINTCLOUD:return this._makePointCloudLayer(e,t);case Z.WH.SCENEGRAPH:return this._make3DModelLayer(e);case Z.WH.MESH:return this._makeSimpleMeshLayer(e,t);default:throw Error(`Tile3DLayer: Failed to render layer of type ${e.content.type}`)}}_makePointCloudLayer(e,t){let{attributes:i,pointCount:o,constantRGBA:s,cartographicOrigin:r,modelMatrix:a}=e.content,{positions:l,normals:c,colors:p}=i;if(!l)return null;let d=t&&t.props.data||{header:{vertexCount:o},attributes:{POSITION:l,NORMAL:c,COLOR_0:p}},{pointSize:u,getPointColor:g}=this.props,h=g;return!s&&g!==et&&this.usesNormalizedColors()&&(h="function"==typeof g?(e,t)=>J(g(e,t)):J(g)),new(this.getSubLayerClass("pointcloud",n.A))({pointSize:u},this.getSubLayerProps({id:"pointcloud",updateTriggers:{getColor:[this.props.updateTriggers.getPointColor,this.state.normalizedColors]}}),{id:`${this.id}-pointcloud-${e.id}`,tile:e,data:d,coordinateSystem:"meter-offsets",coordinateOrigin:r,modelMatrix:a,getColor:s||h,_offset:0})}_make3DModelLayer(e){let{gltf:t,instances:i,cartographicOrigin:o,modelMatrix:s}=e.content;return new(this.getSubLayerClass("scenegraph",a.A))({_lighting:"pbr"},this.getSubLayerProps({id:"scenegraph"}),{id:`${this.id}-scenegraph-${e.id}`,tile:e,data:i||Y,scenegraph:t,coordinateSystem:"meter-offsets",coordinateOrigin:o,modelMatrix:s,getTransformMatrix:e=>e.modelMatrix,getPosition:[0,0,0],_offset:0,onFirstDraw:()=>{e.tileDrawn=!0}})}_makeSimpleMeshLayer(e,t){var i;let s,{attributes:r,indices:n,modelMatrix:a,cartographicOrigin:l,coordinateSystem:c="meter-offsets",material:p,featureIds:d}=e.content,{_getMeshColor:u}=this.props,g=u(e),h=u!==ei&&this.usesNormalizedColors(),m=t&&t.props.mesh||new o.V2({topology:"triangle-list",attributes:((s={}).positions={...(i=r).positions,value:new Float32Array(i.positions.value)},i.normals&&(s.normals=i.normals),i.texCoords&&(s.texCoords=i.texCoords),i.colors&&(s.colors=i.colors),i.uvRegions&&(s.uvRegions=i.uvRegions),s),indices:n});return new(this.getSubLayerClass("mesh",H))(this.getSubLayerProps({id:"mesh"}),{id:`${this.id}-mesh-${e.id}`,tile:e,mesh:m,data:Y,getColor:h?J(g):g,pbrMaterial:p,modelMatrix:a,coordinateOrigin:l,coordinateSystem:"number"==typeof c?ee[c]??c:c,featureIds:d,_offset:0})}renderLayers(){let{tileset3d:e,layerMap:t}=this.state;return e?e.tiles.map(e=>{let i=t[e.id]=t[e.id]||{tile:e},{layer:o}=i;return e.selected&&(o?i.needsUpdate&&(o=this._getSubLayer(e,o),i.needsUpdate=!1):o=this._getSubLayer(e)),i.layer=o,o}).filter(Boolean):null}}es.defaultProps=eo,es.layerName="Tile3DLayer";let er=es},44771(e,t,i){i.d(t,{A:()=>L});var o=i(66260),s=i(84175),r=i(46487),n=i(19754),a=i(9350),l=i(88599),c=i(87238),p=i(25337),d=i(3770),u=i(60167),g=i(67645),h=i(60608);let m=[0,0,0,255],f={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:m,size:4}};function v(e){return Object.keys((0,g.S)(e,f)).length>0}class y extends h.h{constructor(e){super(e,f,"PointCloud")}}let C=`\
layout(std140) uniform pointCloudUniforms {
  float radiusPixels;
  highp int sizeUnits;
  highp uint rowIndexOffset;
} pointCloud;
`,x={name:"pointCloud",source:"",vs:C,fs:C,uniformTypes:{radiusPixels:"f32",sizeUnits:"i32",rowIndexOffset:"u32"}},_=`\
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
`,b=`\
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
`,M=`\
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
`,P=e=>e.position,I=[0,0,1];function w(e){let{header:t,attributes:i}=e;if(t&&i&&(e.length=t.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:e,value:t}=i.COLOR_0;i.instanceColors={size:e,type:"unorm8",value:t}}}class T extends o.A{_getAttributeManager(){return v(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:_,fs:b,source:M,defines:e?{ANTIALIASING:1}:{},modules:[s.A,r.A,c.J,n.Ay,x]})}initializeState(){v(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:I},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:m}})}updateState(e){if(v(this.props))return void this.updateColumnState(e);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:t,props:i,oldProps:o}=e;super.updateState(e),(t.extensionsChanged||i.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),t.dataChanged&&w(i.data)}updateColumnState(e){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");e.changeFlags.dataChanged&&w(this.props.data);let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new y(this.context.device)),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===P&&!i?.getPosition&&!i?.instancePositions}})}draw({uniforms:e}){let{pointSize:t,sizeUnits:i}=this.props,o=this.state.model,s={sizeUnits:a.p5[i],radiusPixels:t,rowIndexOffset:0};o.shaderInputs.setProps({pointCloud:s}),this.state.columns?this.state.columns.draw(o,this.context.renderPass,e=>{o.setInstanceCount(Math.min(o.instanceCount,Math.max(0,this.getNumInstances()-e))),o.shaderInputs.setProps({pointCloud:{rowIndexOffset:e}})}):o.draw(this.context.renderPass)}_getModel(){let e=[];for(let t=0;t<3;t++){let i=t/3*Math.PI*2;e.push(2*Math.cos(i),2*Math.sin(i),0)}let t=new p.V2({topology:"triangle-list",attributes:{positions:new Float32Array(e)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,d.M)(this.context.device,t),new u.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:t})}}T.layerName="PointCloudLayer",T.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:P},getNormal:{type:"accessor",arrow:!0,value:I},getColor:{type:"accessor",arrow:!0,value:m},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0,radiusPixels:{deprecatedFor:"pointSize"}};let L=T},78168(e,t,i){i.d(t,{w:()=>a});var o=i(89907),s=i(25261),r=i(96489),n=i(63484);let a={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[s.x,o.$n],source:r.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:e=>({...a.defaultUniforms,...e})}}}]);
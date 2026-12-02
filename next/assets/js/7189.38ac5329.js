"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["7189"],{32854(e,t,i){i.d(t,{iA:()=>k,gV:()=>z});var o=i(379983),s=i(202433),r=i(534396),n=i(942542),a=i(247589),l=i(937244),c=i(525900),p=i(838689),d=i(376525),u=i(902143),g=i(133439),h=i(545749),f=i(724731),m=i(679650),v=i(767644),y=i(207595);function C(e,t=x,i={}){let o;return{loader:t,resolver:P({sourceUrl:L(e,"tileset.3tz"),async loadFile(t){o||=w(e).then(e=>T(e,i));let s=await o;return await s.getFile(t)}},"tileset.json","raw")}}function _(e,t=b,i={}){let o;return{loader:t,resolver:P({sourceUrl:L(e,"tileset.slpk"),async loadFile(t,s="http"){o||=w(e).then(e=>M(e,i));let r=await o;return await r.getFile(t,s)}},"","http")}}let x={id:"3d-tiles",name:"3D Tiles",module:"3d-tiles",version:"latest",extensions:["json"],mimeTypes:["application/json"],options:{},parse:async()=>{throw Error("Tiles3D archive URLs require a 3D Tiles loader")}},b={id:"i3s",name:"I3S",module:"i3s",version:"latest",extensions:["json"],mimeTypes:["application/json"],options:{},parse:async()=>{throw Error("SLPK archive URLs require an I3S loader")}};function P(e,t,i){let o=t?`${e.sourceUrl}/${t}`:e.sourceUrl;return{loadRoot:(s,r,n)=>I(e,o,t,i,r,n),loadResource(t,i,o){let s=S(t,t,e.sourceUrl);return I(e,t,s,"http",i,o)}}}async function I(e,t,i,o,s,r){var n,a;let l=await e.loadFile(i,o),c=(n=e,a=t,async e=>{let t=S("string"==typeof e?e:e instanceof URL?e.toString():e.url,a,n.sourceUrl);return new Response(await n.loadFile(t,"http"),{status:200})});return(0,u.q)(l,s,{...r,core:{...r.core,fetch:c}},{url:t,fetch:c,_parse:u.q,loaders:[s]})}async function w(e){if("string"!=typeof e)return new f.K(e);if(/^https?:\/\//i.test(e))return new m.$(e);let t=await (0,g.t2)(e);return new f.K(await t.arrayBuffer())}function L(e,t){if("string"==typeof e)return e;let i="name"in e&&"string"==typeof e.name&&e.name?e.name:t;return`memory://${i}`}function A(e){let t=e.indexOf("?");return t>=0?e.slice(0,t):e}function S(e,t,i){let o=A(e),s=A(i),r=v.dirname(A(t)),n=o.match(/\.(3tz|slpk)\/(.*)$/i);if(n?.[2])return n[2];let a=o.startsWith(s)?o:v.resolve(r,o);return a===s?"":a.startsWith(`${s}/`)?a.slice(s.length+1):a.replace(/^\/+/,"")}async function T(e,t){let i=new O(e,void 0,void 0,t);try{return await i.initializeIndex("@3dtilesIndex1@"),i}catch(e){throw await i.close(),e}}async function M(e,t){let i=new U(e,void 0,void 0,t);try{return await i.initializeIndex("@specialIndexFileHASH128@",!0),i}catch(e){throw await i.close(),e}}class O extends y.u{async getFile(e){let t=await this.getFileBytes(e.toLowerCase());if(t||(t=await this.getFileBytes(e)),!t)throw Error(`No such file in the archive: ${e}`);return t}async getFileBytes(e){return await this.readZipEntry(e)??null}}let R=[{test:/^$/,extensions:["3dSceneLayer.json.gz"]},{test:/nodepages\/\d+$/,extensions:[".json.gz"]},{test:/sublayers\/\d+$/,extensions:["/3dSceneLayer.json.gz"]},{test:/nodes\/(\d+|root)$/,extensions:["/3dNodeIndexDocument.json.gz"]},{test:/nodes\/\d+\/textures\/.+$/,extensions:[".jpg",".png",".bin.dds.gz",".ktx",".ktx2"]},{test:/nodes\/\d+\/geometries\/\d+$/,extensions:[".bin.gz",".draco.gz"]},{test:/nodes\/\d+\/attributes\/f_\d+\/\d+$/,extensions:[".bin.gz"]},{test:/statistics\/(f_\d+\/\d+|summary)$/,extensions:[".json.gz"]},{test:/nodes\/\d+\/shared$/,extensions:["/sharedResource.json.gz"]}];class U extends y.u{async getFile(e,t="raw"){if("http"===t){let t=R.find(t=>t.test.test(e))?.extensions;if(t)for(let i of t){let t=await this.getDataByPath(`${e}${i}`);if(t)return t}}if("raw"===t){let t=await this.getDataByPath(`${e}.gz`);if(t)return t;let i=await this.getFileBytes(e);if(i)return i}throw Error(`No such file in the archive: ${e}`)}async getDataByPath(e){let t=await this.getFileBytes(e.toLowerCase());if(t||(t=await this.getFileBytes(e)),t)return/\.gz$/.test(e)?await new h.hj().decompress(t):t}async getFileBytes(e){return await this.readZipEntry(e)}}class k extends o.A{static layerName="Tile3DSourceLayer";static defaultProps=o.A.defaultProps;constructor(e){super(e),this._loadTileset=e=>this.loadSourceTileset(e).catch(e=>this.raiseError(e,"loading source tileset"))}initializeState(){super.initializeState()}updateState(e){super.updateState(e),this.state.tileset3d&&void 0===this.state.frameNumber&&this.updateLoadedTileset()}async loadSourceTileset(e){if((0,r.$)(e)){e.coreApi||=l.k;let t=new n.Q(e,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate()});this.setState({tileset3d:t,layerMap:{}}),await t.tilesetInitializationPromise,this.updateLoadedTileset(),this.props.onTilesetLoad?.(t);return}let{loadOptions:t={}}=this.props,i=this.props.loaders?.length?this.props.loaders:this.props.loader,o=(Array.isArray(i)?i:[i]).filter(Boolean),s=function(e,t){if("string"==typeof e&&e.toLowerCase().includes("/sceneserver"))return t.find(e=>"i3s"===e.id||"slpk"===e.id)}(e,o)||await (0,c.M)(e,o,{...t,core:{...t.core,ignoreRegisteredLoaders:!0,nothrow:!0}})||o[0];if(!s)throw Error("Tile3DSourceLayer requires a loader for URL or Blob inputs.");let a=await (0,p.u)(s,t,"string"==typeof e?e:void 0),{tileset:u,...g}=t=await (0,d.M8)("getAuthentications"in s&&s.getAuthentications?s:a,"string"==typeof e?e:"",t),h={loadOptions:{...g},...u},f=e;if("string"==typeof e&&a.preload){let i=await a.preload(e,t);i.url&&(f=i.url);let o=i.credentials;if(o?.length){let e=[...h.loadOptions.core?.credentials||[],...o];h.loadOptions.core={...h.loadOptions.core,credentials:e}}else if(i.headers){let e=h.loadOptions.core?.fetch;h.loadOptions.core={...h.loadOptions.core,fetch:{..."object"==typeof e?e:{},headers:i.headers}}}Object.assign(h,i)}let m=z(f,a,h.loadOptions,l.k),v=new n.Q(m,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate(),...h});this.setState({tileset3d:v,layerMap:{}}),await v.tilesetInitializationPromise,this.updateLoadedTileset(),this.props.onTilesetLoad?.(v)}updateLoadedTileset(){let{activeViewports:e,lastUpdatedViewports:t}=this.state,i=Object.keys(e).length?e:t;this._updateTileset(i)}}function z(e,t,i,o=l.k){let r=function(e){if("cesium-ion"!==e.id)return e;let{parseUrl:t,preload:i,...o}=e;return o}(t),n="string"==typeof e?e.toLowerCase():"";if(e instanceof Blob&&"slpk"!==r.id&&"3tz"!==r.id)throw Error("Tile3DSourceLayer Blob inputs require a 3TZ or SLPK archive loader so relative resources can be resolved.");if("slpk"===r.id||n.endsWith(".slpk")){let t="slpk"===r.id?_(e):_(e,r);return new s.T({url:e,loader:t.loader,basePath:e,resolver:t.resolver,coreApi:o},i)}if("3tz"===r.id||n.endsWith(".3tz")){let t="3tz"===r.id?C(e):C(e,r);return new a.Q({url:e,loader:t.loader,basePath:e,resolver:t.resolver,coreApi:o},i)}return"i3s"===r.id?new s.T({url:e,loader:r,coreApi:o},i):new a.Q({url:e,loader:r,coreApi:o},i)}},379983(e,t,i){i.d(t,{A:()=>U});var o=i(25337),s=i(259452),r=i(603459),n=i(544771),a=i(219205),l=i(232389),c=i(188599),p=i(775712);let d=`\
layout(std140) uniform meshUniforms {
  bool pickFeatureIds;
} mesh;
`,u={name:"mesh",vs:d,fs:d,source:`\
struct MeshUniforms {
  pickFeatureIds: f32,
};

@group(0) @binding(auto) var<uniform> mesh: MeshUniforms;
`,uniformTypes:{pickFeatureIds:"f32"}};var g=i(409515);let h=g.s.source.replace(/fn pbr_setPositionNormalTangentUV\([\s\S]*?\n}\n/,`fn pbr_setPositionNormalTangentUV(position: vec4f, normal: vec4f, tangent: vec4f, uv: vec2f)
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
`).replace(/pbrProjection\.camera/g,"project.cameraPosition"),f={...g.s,source:h},m=`#version 300 es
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
`,v=`#version 300 es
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
`,y=`\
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
`;class C extends p.A{getShaders(){let e=super.getShaders();return{...e,vs:m,fs:v,source:y,modules:[...e.modules,f,u]}}initializeState(){let{featureIds:e}=this.props;super.initializeState();let t=this.getAttributeManager();e&&t.add({rowIndexes:{type:"uint32",size:1,noAlloc:!0,update:this.calculateFeatureIdsPickingIndexes}})}updateState(e){super.updateState(e);let{props:t,oldProps:i}=e;t.pbrMaterial!==i.pbrMaterial&&this.updatePbrMaterialUniforms(t.pbrMaterial)}draw(e){let{featureIds:t}=this.props,{model:i}=this.state;if(!i)return;let o={camera:this.context.viewport.cameraPosition};i.shaderInputs.setProps({pbrProjection:o,mesh:{pickFeatureIds:!!t}}),super.draw(e)}getModel(e){var t;let i,o,{id:s}=this.props,r=this.parseMaterial(this.props.pbrMaterial,e);this.setState({parsedPBRMaterial:r});let n=this.getShaders();return o=(i=(t=e.attributes).positions||t.POSITION).value.length/i.size,t.COLOR_0||t.colors||(t.colors={size:4,value:new Uint8Array(4*o).fill(255),normalized:!0}),new c.A(this.context.device,{...this.getShaders(),id:s,geometry:e,bufferLayout:this.getAttributeManager().getBufferLayouts(),defines:{...n.defines,...r?.defines,HAS_UV_REGIONS:+!!e.attributes.uvRegions,HAS_FEATURE_IDS:+!!this.props.featureIds},parameters:r?.parameters,isInstanced:!0})}updatePbrMaterialUniforms(e){let{model:t}=this.state;if(t){let{mesh:i}=this.props,o=this.parseMaterial(e,i);this.setState({parsedPBRMaterial:o});let{pbr_baseColorSampler:s}=o.bindings,{emptyTexture:r}=this.state,n=s||r,a={..."webgpu"===this.context.device.type?{simpleMeshTexture:n}:{sampler:n},hasTexture:!!s},{camera:l,...c}={...o.bindings,...o.uniforms};t.shaderInputs.setProps({simpleMesh:a,pbrMaterial:c})}}parseMaterial(e,t){let i=!!(e.pbrMetallicRoughness&&e.pbrMetallicRoughness.baseColorTexture);return(0,l.lO)(this.context.device,{unlit:i,...e},{NORMAL:t.attributes.normals,TEXCOORD_0:t.attributes.texCoords},{pbrDebug:!1,lights:!0,useTangents:!1})}calculateFeatureIdsPickingIndexes(e){e.value=new Uint32Array(this.props.featureIds)}finalizeState(e){super.finalizeState(e),this.state.parsedPBRMaterial?.generatedTextures.forEach(e=>e.destroy()),this.setState({parsedPBRMaterial:null})}}C.layerName="MeshLayer",C.defaultProps={pbrMaterial:{type:"object",value:null},featureIds:{type:"array",value:null,optional:!0}};var _=i(937244),x=i(942542),b=i(823974),P=i(247589),I=i(202433),w=i(130371),L=i(863847);let A=[0],S={[-1]:"default",0:"cartesian",1:"lnglat",2:"meter-offsets",3:"lnglat-offsets"},T=[0,0,0,255],M=()=>[255,255,255],O={getPointColor:{type:"accessor",value:T},pointSize:1,data:"",loader:w.i,onTilesetLoad:{type:"function",value:e=>{}},onTileLoad:{type:"function",value:e=>{}},onTileUnload:{type:"function",value:e=>{}},onTileError:{type:"function",value:(e,t,i)=>{}},_getMeshColor:{type:"function",value:M}};class R extends s.A{initializeState(){"onTileLoadFail"in this.props&&r.A.removed("onTileLoadFail","onTileError")(),this.state={layerMap:{},tileset3d:null,activeViewports:{},lastUpdatedViewports:null}}get isLoaded(){return!!(this.state?.tileset3d?.isLoaded()&&super.isLoaded)}shouldUpdateState({changeFlags:e}){return e.somethingChanged}updateState({props:e,oldProps:t,changeFlags:i}){if(e.data&&e.data!==t.data&&this._loadTileset(e.data),i.viewportChanged){let{activeViewports:e}=this.state;Object.keys(e).length&&(this._updateTileset(e),this.state.lastUpdatedViewports=e,this.state.activeViewports={})}let o=this.usesNormalizedColors();if(i.propsChanged||i.updateTriggersChanged||o!==this.state.normalizedColors){this.state.normalizedColors=o;let{layerMap:e}=this.state;for(let t in e)e[t].needsUpdate=!0}}finalizeState(e){this.state.tileset3d?.destroy(),this.state.tileset3d=null,this.state.layerMap={},this.state.activeViewports={},this.state.lastUpdatedViewports=null,super.finalizeState(e)}activateViewport(e){let{activeViewports:t,lastUpdatedViewports:i}=this.state;this.internalState.viewport=e,t[e.id]=e;let o=i?.[e.id];o&&e.equals(o)||(this.setChangeFlags({viewportChanged:!0}),this.setNeedsUpdate())}getPickingInfo({info:e,sourceLayer:t}){let i=t&&t.props.tile;return e.picked&&(e.object=i),e.sourceTile=i,e}filterSubLayer({layer:e,viewport:t,cullRect:i,isPicking:o}){let{tile:s}=e.props,{id:r}=t;if(!s.selected||!s.viewportIds.includes(r))return!1;if(o&&i&&s.content?.cartographicOrigin){let[e,o]=t.project(s.content.cartographicOrigin),r=i.x+i.width/2,n=i.y+i.height/2,a=Math.max(t.width,t.height)/4,l=e-r,c=o-n;if(l*l+c*c>a*a)return!1}return!0}_updateAutoHighlight(e){let t=e.sourceTile,i=this.state.layerMap[t?.id];i&&i.layer&&i.layer.updateAutoHighlight(e)}async _loadTileset(e){let t=this.props.loadOptions||{},i=this.props.loaders?.length?this.props.loaders:this.props.loader,o=Array.isArray(i)?i[0]:i,{tileset:s,...r}=t,n={loadOptions:{...r},...s},a={url:e,loader:o,coreApi:_.k},l="i3s"===o.id?new I.T(a,n.loadOptions):new P.Q(a,n.loadOptions),c=new x.Q(l,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate(),...n});await c.tilesetInitializationPromise,this.setState({tileset3d:c,layerMap:{}}),this._updateTileset(this.state.activeViewports),this.props.onTilesetLoad(c)}_onTileLoad(e){let{lastUpdatedViewports:t}=this.state;e.tileDrawn=!1,this.props.onTileLoad(e),this._updateTileset(t),this.setNeedsUpdate()}_onTileUnload(e){delete this.state.layerMap[e.id],this.props.onTileUnload(e)}_updateTileset(e){if(!e)return;let{tileset3d:t}=this.state,{timeline:i}=this.context,o=Object.keys(e).length;i&&o&&t&&t.selectTiles(Object.values(e)).then(e=>{this.state.frameNumber!==e&&this.setState({frameNumber:e})})}_getSubLayer(e,t){if(!e.content)return null;switch(e.type){case b.WH.POINTCLOUD:return this._makePointCloudLayer(e,t);case b.WH.SCENEGRAPH:return this._make3DModelLayer(e);case b.WH.MESH:return this._makeSimpleMeshLayer(e,t);default:throw Error(`Tile3DLayer: Failed to render layer of type ${e.content.type}`)}}_makePointCloudLayer(e,t){let{attributes:i,pointCount:o,constantRGBA:s,cartographicOrigin:r,modelMatrix:a}=e.content,{positions:l,normals:c,colors:p}=i;if(!l)return null;let d=t&&t.props.data||{header:{vertexCount:o},attributes:{POSITION:l,NORMAL:c,COLOR_0:p}},{pointSize:u,getPointColor:g}=this.props,h=g;return!s&&g!==T&&this.usesNormalizedColors()&&(h="function"==typeof g?(e,t)=>(0,L.n)(g(e,t)):(0,L.n)(g)),new(this.getSubLayerClass("pointcloud",n.A))({pointSize:u},this.getSubLayerProps({id:"pointcloud",updateTriggers:{getColor:[this.props.updateTriggers.getPointColor,this.state.normalizedColors]}}),{id:`${this.id}-pointcloud-${e.id}`,tile:e,data:d,coordinateSystem:"meter-offsets",coordinateOrigin:r,modelMatrix:a,getColor:s||h,_offset:0})}_make3DModelLayer(e){let{gltf:t,instances:i,cartographicOrigin:o,modelMatrix:s}=e.content;return new(this.getSubLayerClass("scenegraph",a.A))({_lighting:"pbr"},this.getSubLayerProps({id:"scenegraph"}),{id:`${this.id}-scenegraph-${e.id}`,tile:e,data:i||A,scenegraph:t,coordinateSystem:"meter-offsets",coordinateOrigin:o,modelMatrix:s,getTransformMatrix:e=>e.modelMatrix,getPosition:[0,0,0],_offset:0,onFirstDraw:()=>{e.tileDrawn=!0}})}_makeSimpleMeshLayer(e,t){var i;let s,{attributes:r,indices:n,modelMatrix:a,cartographicOrigin:l,coordinateSystem:c="meter-offsets",material:p,featureIds:d}=e.content,{_getMeshColor:u}=this.props,g=u(e),h=u!==M&&this.usesNormalizedColors(),f=t&&t.props.mesh||new o.V2({topology:"triangle-list",attributes:((s={}).positions={...(i=r).positions,value:new Float32Array(i.positions.value)},i.normals&&(s.normals=i.normals),i.texCoords&&(s.texCoords=i.texCoords),i.colors&&(s.colors=i.colors),i.uvRegions&&(s.uvRegions=i.uvRegions),s),indices:n});return new(this.getSubLayerClass("mesh",C))(this.getSubLayerProps({id:"mesh"}),{id:`${this.id}-mesh-${e.id}`,tile:e,mesh:f,data:A,getColor:h?(0,L.n)(g):g,pbrMaterial:p,modelMatrix:a,coordinateOrigin:l,coordinateSystem:"number"==typeof c?S[c]??c:c,featureIds:d,_offset:0})}renderLayers(){let{tileset3d:e,layerMap:t}=this.state;return e?e.tiles.map(e=>{let i=t[e.id]=t[e.id]||{tile:e},{layer:o}=i;return e.selected&&(o?i.needsUpdate&&(o=this._getSubLayer(e,o),i.needsUpdate=!1):o=this._getSubLayer(e)),i.layer=o,o}).filter(Boolean):null}}R.defaultProps=O,R.layerName="Tile3DLayer";let U=R},544771(e,t,i){i.d(t,{A:()=>S});var o=i(666260),s=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(487238),p=i(25337),d=i(3770),u=i(460167),g=i(67645),h=i(60608);let f=[0,0,0,255],m={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:f,size:4}};function v(e){return Object.keys((0,g.S)(e,m)).length>0}class y extends h.h{constructor(e){super(e,m,"PointCloud")}}let C=`\
layout(std140) uniform pointCloudUniforms {
  float radiusPixels;
  highp int sizeUnits;
  highp uint rowIndexOffset;
} pointCloud;
`,_={name:"pointCloud",source:"",vs:C,fs:C,uniformTypes:{radiusPixels:"f32",sizeUnits:"i32",rowIndexOffset:"u32"}},x=`\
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
`,P=`\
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
`,I=e=>e.position,w=[0,0,1];function L(e){let{header:t,attributes:i}=e;if(t&&i&&(e.length=t.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:e,value:t}=i.COLOR_0;i.instanceColors={size:e,type:"unorm8",value:t}}}class A extends o.A{_getAttributeManager(){return v(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:x,fs:b,source:P,defines:e?{ANTIALIASING:1}:{},modules:[s.A,r.A,c.J,n.Ay,_]})}initializeState(){v(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:w},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:f}})}updateState(e){if(v(this.props))return void this.updateColumnState(e);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:t,props:i,oldProps:o}=e;super.updateState(e),(t.extensionsChanged||i.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),t.dataChanged&&L(i.data)}updateColumnState(e){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");e.changeFlags.dataChanged&&L(this.props.data);let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new y(this.context.device)),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===I&&!i?.getPosition&&!i?.instancePositions}})}draw({uniforms:e}){let{pointSize:t,sizeUnits:i}=this.props,o=this.state.model,s={sizeUnits:a.p5[i],radiusPixels:t,rowIndexOffset:0};o.shaderInputs.setProps({pointCloud:s}),this.state.columns?this.state.columns.draw(o,this.context.renderPass,e=>{o.setInstanceCount(Math.min(o.instanceCount,Math.max(0,this.getNumInstances()-e))),o.shaderInputs.setProps({pointCloud:{rowIndexOffset:e}})}):o.draw(this.context.renderPass)}_getModel(){let e=[];for(let t=0;t<3;t++){let i=t/3*Math.PI*2;e.push(2*Math.cos(i),2*Math.sin(i),0)}let t=new p.V2({topology:"triangle-list",attributes:{positions:new Float32Array(e)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,d.M)(this.context.device,t),new u.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:t})}}A.layerName="PointCloudLayer",A.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:I},getNormal:{type:"accessor",arrow:!0,value:w},getColor:{type:"accessor",arrow:!0,value:f},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0,radiusPixels:{deprecatedFor:"pointSize"}};let S=A},344077(e,t,i){let o;i.d(t,{L:()=>q,_:()=>Q});var s=i(481616),r=i(492220),n=i(299062),a=i(940237),l=i(2742),c=i(14531),p=i(587727),d=i(916160),u=i(411616),g=i(837121),h=i(482381),f=i(237191),m=i(770783),v=i(486758),y=i(191440),C=i(118083),_=i(7968),x=i(172789),b=i(150943),P=i(995768),I=i(988593),w=i(940119),L=i(832847),A=i(633727),S=i(539793),T=i(124969),M=i(419084),O=i(515058),R=i(408805),U=i(953977),k=i(986332),z=i(801435),N=i(908555),E=i(627413),j=i(399276),F=i(664979),D=i(720735),V=i(396258),G=i(73712),H=i(729754),$=i(331705),B=i(292026);let K=[l.S,c.n].map(function(e){return{...e,parse(t,i){let o=e.parse(t,i),s=o.parameters.datum,r=e=>e.toLowerCase().replace(/[\s_-]/g,"");if(s&&!Object.keys((0,a.c)(i)).some(e=>r(e)===r(s))){let e={...o.parameters};return delete e.datum,{...o,parameters:e}}return o}}});class q extends s.Xg{constructor(e={}){super({...e,projections:e.projections??function(){if(o)return o;let e=[p.o,d.S,u.r,g.L,h.g,f.q,m.R,v.S,y.d,C.pB,C.ab,_.w,x.S,b.n,P.A,I._,w.o,L.x,A.D,S.e,T.z,M.$,O.d,R.m,U.h,k.g,z.N,N.j,E.L,j._,F.d,D.Y,V.s,G.f,H.U],t=e=>e.toLowerCase().replace(/[\s_-]/g,""),i=(0,$.H)("longlat"),s={name:i.name,aliases:i.aliases,parameters:[...new Set([...i.parameters,...e.flatMap(e=>e.parameters)])],flags:[...new Set(e.flatMap(e=>e.flags||[]))],create(i){let o=i.parameters.o_proj;if(!o)throw Error("Oblique transformation requires +o_proj");let s=["longlat","latlong","latlon","lonlat","identity"].includes(t(o))?"longlat":e.find(e=>[e.name,...e.aliases||[]].some(e=>t(e)===t(o)));if(!s)throw Error("Unknown oblique transformation projection: "+o);let r=(0,$.H)(s),n=new Set([...B.fQ,...r.parameters]);for(let e of Object.keys(i.parameters))if(!n.has(e))throw Error("Unsupported PROJ parameter: +"+e);return r.create(i)}};return o=[...e,s]}(),parsers:e.parsers??K,datumCatalogs:e.datumCatalogs??[n.h]}),this.useDefinitionSignature=!(0,r.I)(e)}}let Q=new q}}]);
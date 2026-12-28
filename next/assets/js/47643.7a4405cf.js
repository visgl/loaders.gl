"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["47643"],{32854(e,t,i){i.d(t,{iA:()=>z,gV:()=>U});var o=i(379983),s=i(202433),r=i(534396),n=i(942542),a=i(247589),l=i(937244),c=i(525900),p=i(838689),d=i(376525),u=i(902143),g=i(133439),h=i(545749),f=i(724731),m=i(679650),v=i(767644),y=i(207595);function C(e,t=x,i={}){let o;return{loader:t,resolver:P({sourceUrl:w(e,"tileset.3tz"),async loadFile(t){o||=A(e).then(e=>T(e,i));let s=await o;return await s.getFile(t)}},"tileset.json","raw")}}function _(e,t=b,i={}){let o;return{loader:t,resolver:P({sourceUrl:w(e,"tileset.slpk"),async loadFile(t,s="http"){o||=A(e).then(e=>M(e,i));let r=await o;return await r.getFile(t,s)}},"","http")}}let x={id:"3d-tiles",name:"3D Tiles",module:"3d-tiles",version:"latest",extensions:["json"],mimeTypes:["application/json"],options:{},parse:async()=>{throw Error("Tiles3D archive URLs require a 3D Tiles loader")}},b={id:"i3s",name:"I3S",module:"i3s",version:"latest",extensions:["json"],mimeTypes:["application/json"],options:{},parse:async()=>{throw Error("SLPK archive URLs require an I3S loader")}};function P(e,t,i){let o=t?`${e.sourceUrl}/${t}`:e.sourceUrl;return{loadRoot:(s,r,n)=>I(e,o,t,i,r,n),loadResource(t,i,o){let s=S(t,t,e.sourceUrl);return I(e,t,s,"http",i,o)}}}async function I(e,t,i,o,s,r){var n,a;let l=await e.loadFile(i,o),c=(n=e,a=t,async e=>{let t=S("string"==typeof e?e:e instanceof URL?e.toString():e.url,a,n.sourceUrl);return new Response(await n.loadFile(t,"http"),{status:200})});return(0,u.q)(l,s,{...r,core:{...r.core,fetch:c}},{url:t,fetch:c,_parse:u.q,loaders:[s]})}async function A(e){if("string"!=typeof e)return new f.K(e);if(/^https?:\/\//i.test(e))return new m.$(e);let t=await (0,g.t2)(e);return new f.K(await t.arrayBuffer())}function w(e,t){if("string"==typeof e)return e;let i="name"in e&&"string"==typeof e.name&&e.name?e.name:t;return`memory://${i}`}function L(e){let t=e.indexOf("?");return t>=0?e.slice(0,t):e}function S(e,t,i){let o=L(e),s=L(i),r=v.dirname(L(t)),n=o.match(/\.(3tz|slpk)\/(.*)$/i);if(n?.[2])return n[2];let a=o.startsWith(s)?o:v.resolve(r,o);return a===s?"":a.startsWith(`${s}/`)?a.slice(s.length+1):a.replace(/^\/+/,"")}async function T(e,t){let i=new O(e,void 0,void 0,t);try{return await i.initializeIndex("@3dtilesIndex1@"),i}catch(e){throw await i.close(),e}}async function M(e,t){let i=new k(e,void 0,void 0,t);try{return await i.initializeIndex("@specialIndexFileHASH128@",!0),i}catch(e){throw await i.close(),e}}class O extends y.u{async getFile(e){let t=await this.getFileBytes(e.toLowerCase());if(t||(t=await this.getFileBytes(e)),!t)throw Error(`No such file in the archive: ${e}`);return t}async getFileBytes(e){return await this.readZipEntry(e)??null}}let R=[{test:/^$/,extensions:["3dSceneLayer.json.gz"]},{test:/nodepages\/\d+$/,extensions:[".json.gz"]},{test:/sublayers\/\d+$/,extensions:["/3dSceneLayer.json.gz"]},{test:/nodes\/(\d+|root)$/,extensions:["/3dNodeIndexDocument.json.gz"]},{test:/nodes\/\d+\/textures\/.+$/,extensions:[".jpg",".png",".bin.dds.gz",".ktx",".ktx2"]},{test:/nodes\/\d+\/geometries\/\d+$/,extensions:[".bin.gz",".draco.gz"]},{test:/nodes\/\d+\/attributes\/f_\d+\/\d+$/,extensions:[".bin.gz"]},{test:/statistics\/(f_\d+\/\d+|summary)$/,extensions:[".json.gz"]},{test:/nodes\/\d+\/shared$/,extensions:["/sharedResource.json.gz"]}];class k extends y.u{async getFile(e,t="raw"){if("http"===t){let t=R.find(t=>t.test.test(e))?.extensions;if(t)for(let i of t){let t=await this.getDataByPath(`${e}${i}`);if(t)return t}}if("raw"===t){let t=await this.getDataByPath(`${e}.gz`);if(t)return t;let i=await this.getFileBytes(e);if(i)return i}throw Error(`No such file in the archive: ${e}`)}async getDataByPath(e){let t=await this.getFileBytes(e.toLowerCase());if(t||(t=await this.getFileBytes(e)),t)return/\.gz$/.test(e)?await new h.hj().decompress(t):t}async getFileBytes(e){return await this.readZipEntry(e)}}class z extends o.A{static layerName="Tile3DSourceLayer";static defaultProps=o.A.defaultProps;constructor(e){super(e),this._loadTileset=e=>this.loadSourceTileset(e).catch(e=>this.raiseError(e,"loading source tileset"))}initializeState(){super.initializeState()}updateState(e){super.updateState(e),this.state.tileset3d&&void 0===this.state.frameNumber&&this.updateLoadedTileset()}async loadSourceTileset(e){if((0,r.$)(e)){e.coreApi||=l.k;let t=new n.Q(e,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate()});this.setState({tileset3d:t,layerMap:{}}),await t.tilesetInitializationPromise,this.updateLoadedTileset(),this.props.onTilesetLoad?.(t);return}let{loadOptions:t={}}=this.props,i=this.props.loaders?.length?this.props.loaders:this.props.loader,o=(Array.isArray(i)?i:[i]).filter(Boolean),s=function(e,t){if("string"==typeof e&&e.toLowerCase().includes("/sceneserver"))return t.find(e=>"i3s"===e.id||"slpk"===e.id)}(e,o)||await (0,c.M)(e,o,{...t,core:{...t.core,ignoreRegisteredLoaders:!0,nothrow:!0}})||o[0];if(!s)throw Error("Tile3DSourceLayer requires a loader for URL or Blob inputs.");let a=await (0,p.u)(s,t,"string"==typeof e?e:void 0),{tileset:u,...g}=t=await (0,d.M8)("getAuthentications"in s&&s.getAuthentications?s:a,"string"==typeof e?e:"",t),h={loadOptions:{...g},...u},f=e;if("string"==typeof e&&a.preload){let i=await a.preload(e,t);i.url&&(f=i.url);let o=i.credentials;if(o?.length){let e=[...h.loadOptions.core?.credentials||[],...o];h.loadOptions.core={...h.loadOptions.core,credentials:e}}else if(i.headers){let e=h.loadOptions.core?.fetch;h.loadOptions.core={...h.loadOptions.core,fetch:{..."object"==typeof e?e:{},headers:i.headers}}}Object.assign(h,i)}let m=U(f,a,h.loadOptions,l.k),v=new n.Q(m,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate(),...h});this.setState({tileset3d:v,layerMap:{}}),await v.tilesetInitializationPromise,this.updateLoadedTileset(),this.props.onTilesetLoad?.(v)}updateLoadedTileset(){let{activeViewports:e,lastUpdatedViewports:t}=this.state,i=Object.keys(e).length?e:t;this._updateTileset(i)}}function U(e,t,i,o=l.k){let r=function(e){if("cesium-ion"!==e.id)return e;let{parseUrl:t,preload:i,...o}=e;return o}(t),n="string"==typeof e?e.toLowerCase():"";if(e instanceof Blob&&"slpk"!==r.id&&"3tz"!==r.id)throw Error("Tile3DSourceLayer Blob inputs require a 3TZ or SLPK archive loader so relative resources can be resolved.");if("slpk"===r.id||n.endsWith(".slpk")){let t="slpk"===r.id?_(e):_(e,r);return new s.T({url:e,loader:t.loader,basePath:e,resolver:t.resolver,coreApi:o},i)}if("3tz"===r.id||n.endsWith(".3tz")){let t="3tz"===r.id?C(e):C(e,r);return new a.Q({url:e,loader:t.loader,basePath:e,resolver:t.resolver,coreApi:o},i)}return"i3s"===r.id?new s.T({url:e,loader:r,coreApi:o},i):new a.Q({url:e,loader:r,coreApi:o},i)}},379983(e,t,i){i.d(t,{A:()=>j});var o=i(843874),s=i(990218),r=i(782859),n=i(21981),a=i(797983),l=i(928193),c=i(103779),p=i(259452),d=i(544771),u=i(426024),g=i(933577),h=i(188599),f=i(775712);let m=`\
layout(std140) uniform meshUniforms {
  bool pickFeatureIds;
} mesh;
`,v={name:"mesh",vs:m,fs:m,source:`\
struct MeshUniforms {
  pickFeatureIds: i32,
};

@group(0) @binding(auto) var<uniform> mesh: MeshUniforms;
`,uniformTypes:{pickFeatureIds:"i32"}};var y=i(409515);let C=y.s.source.replace(/fn pbr_setPositionNormalTangentUV\([\s\S]*?\n}\n/,`fn pbr_setPositionNormalTangentUV(position: vec4f, normal: vec4f, tangent: vec4f, uv: vec2f)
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
`).replace(/pbrProjection\.camera/g,"project.cameraPosition"),_={...y.s,source:C},x=`#version 300 es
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
`,P=`\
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
    return picking_getFragmentOutput(inputs.pickingColor, inputs.position);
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
`;class I extends f.A{getShaders(){let e=super.getShaders();return{...e,vs:x,fs:b,source:P,modules:[...e.modules,_,v]}}initializeState(){let{featureIds:e}=this.props;super.initializeState();let t=this.getAttributeManager();e&&t.add({rowIndexes:{type:"uint32",size:1,noAlloc:!0,update:this.calculateFeatureIdsPickingIndexes}})}updateState(e){super.updateState(e);let{props:t,oldProps:i}=e;t.pbrMaterial!==i.pbrMaterial&&this.updatePbrMaterialUniforms(t.pbrMaterial)}draw(e){let{featureIds:t}=this.props,{model:i}=this.state;if(!i)return;let o={camera:this.context.viewport.cameraPosition};i.shaderInputs.setProps({pbrProjection:o,mesh:{pickFeatureIds:!!t}}),super.draw(e)}getModel(e){var t;let i,o,{id:s}=this.props,r=this.parseMaterial(this.props.pbrMaterial,e);this.setState({parsedPBRMaterial:r});let n=this.getShaders();return o=(i=(t=e.attributes).positions||t.POSITION).value.length/i.size,t.COLOR_0||t.colors||(t.colors={size:4,value:new Uint8Array(4*o).fill(255),normalized:!0}),new h.A(this.context.device,{...this.getShaders(),id:s,geometry:e,bufferLayout:this.getAttributeManager().getBufferLayouts(),defines:{...n.defines,...r?.defines,HAS_UV_REGIONS:+!!e.attributes.uvRegions,HAS_FEATURE_IDS:+!!this.props.featureIds},parameters:r?.parameters,isInstanced:!0})}updatePbrMaterialUniforms(e){let{model:t}=this.state;if(t){let{mesh:i}=this.props,o=this.parseMaterial(e,i);this.setState({parsedPBRMaterial:o});let{pbr_baseColorSampler:s}=o.bindings,{emptyTexture:r}=this.state,n=s||r,a={..."webgpu"===this.context.device.type?{simpleMeshTexture:n}:{sampler:n},hasTexture:!!s},{camera:l,...c}={...o.bindings,...o.uniforms};t.shaderInputs.setProps({simpleMesh:a,pbrMaterial:c})}}parseMaterial(e,t){let i=!!(e.pbrMetallicRoughness&&e.pbrMetallicRoughness.baseColorTexture);return(0,g.lO)(this.context.device,{unlit:i,...e},{NORMAL:t.attributes.normals,TEXCOORD_0:t.attributes.texCoords},{pbrDebug:!1,lights:!0,useTangents:!1})}calculateFeatureIdsPickingIndexes(e){e.value=new Uint32Array(this.props.featureIds)}finalizeState(e){super.finalizeState(e),this.state.parsedPBRMaterial?.generatedTextures.forEach(e=>e.destroy()),this.setState({parsedPBRMaterial:null})}}I.layerName="MeshLayer",I.defaultProps={pbrMaterial:{type:"object",value:null},featureIds:{type:"array",value:null,optional:!0}};var A=i(937244),w=i(942542),L=i(823974),S=i(247589),T=i(202433),M=i(130371),O=i(863847);let R=[0],k={[-1]:"default",0:"cartesian",1:"lnglat",2:"meter-offsets",3:"lnglat-offsets"},z=[0,0,0,255],U=()=>[255,255,255],N=[0,1,2,3,4,5,6,7];class E extends p.A{initializeState(){this.state={layerMap:{},tileset3d:null,activeViewports:{},lastUpdatedViewports:null}}get isLoaded(){return!!(this.state?.tileset3d?.isLoaded()&&super.isLoaded)}shouldUpdateState({changeFlags:e}){return e.somethingChanged}updateState({props:e,oldProps:t,changeFlags:i}){if(e.data&&e.data!==t.data){let t=e.data;this._loadTileset(t).catch(e=>{let i=this.getCurrentLayer();i&&i.props.data===t&&i.raiseError(e,"loading tileset")})}if(i.viewportChanged){let{activeViewports:e}=this.state;Object.keys(e).length&&(this._updateTileset(e),this.state.lastUpdatedViewports=e,this.state.activeViewports={})}let o=this.usesNormalizedColors();if(i.propsChanged||i.updateTriggersChanged||o!==this.state.normalizedColors){this.state.normalizedColors=o;let{layerMap:e}=this.state;for(let t in e)e[t].needsUpdate=!0}}finalizeState(e){this.state.tileset3d?.destroy(),this.state.tileset3d=null,this.state.layerMap={},this.state.activeViewports={},this.state.lastUpdatedViewports=null,super.finalizeState(e)}activateViewport(e){let{activeViewports:t,lastUpdatedViewports:i}=this.state;this.internalState.viewport=e,t[e.id]=e;let o=i?.[e.id];o&&e.equals(o)||(this.setChangeFlags({viewportChanged:!0}),this.setNeedsUpdate())}getPickingInfo({info:e,sourceLayer:t}){let i=t&&t.props.tile;return e.picked&&(e.object=i),e.sourceTile=i,e}filterSubLayer({layer:e,viewport:t,cullRect:i,isPicking:o}){let{tile:p}=e.props,{id:d}=t;return!!p.selected&&!!p.viewportIds.includes(d)&&(!o||!i||!!function(e,t,i,o){let{coordinateOrigin:p,coordinateSystem:d}=t.props;if(!i.isGeospatial||i instanceof c.A||"meter-offsets"!==d)return!0;let u=function(e){let{center:t,halfAxes:i,radius:o}=e.boundingVolume||{},s=e.content?.cartesianOrigin;if(!t||!s)return null;let r=(0,n.A)(a.C.WGS84,s),l=[],c=[];for(let e=0;e<12;e+=4){let n=r[e],a=r[e+1],p=r[e+2],d=(t[0]-s[0])*n+(t[1]-s[1])*a+(t[2]-s[2])*p,u=i?Math.abs(i[0]*n+i[1]*a+i[2]*p)+Math.abs(i[3]*n+i[4]*a+i[5]*p)+Math.abs(i[6]*n+i[7]*a+i[8]*p):o;l.push(d-u),c.push(d+u)}return[l,c]}(e);if(!u)return!0;let{projectionMatrix:g,focalDistance:h,width:f,height:m}=i,{unitsPerMeter:v,unitsPerMeter2:y}=i.getDistanceScales(p),C=function(e,t){let i=e.projectPosition(t),{unitsPerMeter:o}=e.getDistanceScales(t),n=s.Tl([],e.viewProjectionMatrix,i);if(e instanceof l.Ay){let[e,t,o]=r.S8([],i),a=Math.hypot(e,t),[l,c]=a>0?[-t/a,e/a]:[1,0];s.lw(n,n,[l,c,0,0,-o*c,o*l,e*c-t*l,0,e,t,o,0,0,0,0,1])}return s.hs(n,n,o)}(i,p),_=function(e,t){let{pointSize:i=0,sizeUnits:o}=e.props;switch(o){case"meters":return i*t.distanceScales.unitsPerMeter[2]*t.scale;case"common":return i*t.scale;default:return i}}(t,i),x=g[15]-g[11]*h,b=y[0]/v[0],P=1/0,I=1/0,A=-1/0,w=-1/0;for(let e of N){let t=u[e>>1&1][1],i=1+b*t,o=u[1&e][0]*i,s=u[e>>2][2]*i,r=C[3]*o+C[7]*t+C[11]*s+C[15];if(!(r>0))return!0;let n=C[0]*o+C[4]*t+C[8]*s+C[12],a=C[1]*o+C[5]*t+C[9]*s+C[13],l=(n/r+1)/2*f,c=(1-a/r)/2*m,p=2+_*x/r;P=Math.min(P,l-p),A=Math.max(A,l+p),I=Math.min(I,c-p),w=Math.max(w,c+p)}let L=o.x-i.x,S=o.y-i.y;return A>=L&&P<=L+o.width&&w>=S&&I<=S+o.height}(p,e,t,i))}_updateAutoHighlight(e){let t=e.sourceTile,i=this.state.layerMap[t?.id];i&&i.layer&&i.layer.updateAutoHighlight(e)}async _loadTileset(e){let t=this.props.loadOptions||{},i=this.props.loaders?.[0]??M.i,{tileset:o,...s}=t,r={loadOptions:{...s},...o},n={url:e,loader:i,coreApi:A.k},a="i3s"===i.id?new T.T(n,r.loadOptions):new S.Q(n,r.loadOptions),l=new w.Q(a,{onTileLoad:this._onTileLoad.bind(this),onTileUnload:this._onTileUnload.bind(this),onTileError:this.props.onTileError,onUpdate:()=>this.setNeedsUpdate(),...r});await l.tilesetInitializationPromise,this.setState({tileset3d:l,layerMap:{}}),this._updateTileset(this.state.activeViewports),this.props.onTilesetLoad(l)}_onTileLoad(e){let{lastUpdatedViewports:t}=this.state;e.tileDrawn=!1,this.props.onTileLoad(e),this._updateTileset(t),this.setNeedsUpdate()}_onTileUnload(e){delete this.state.layerMap[e.id],this.props.onTileUnload(e)}_updateTileset(e){if(!e)return;let{tileset3d:t}=this.state,{timeline:i}=this.context,o=Object.keys(e).length;i&&o&&t&&t.selectTiles(Object.values(e)).then(e=>{this.state.frameNumber!==e&&this.setState({frameNumber:e})})}_getSubLayer(e,t){if(!e.content)return null;switch(e.type){case L.WH.POINTCLOUD:return this._makePointCloudLayer(e,t);case L.WH.SCENEGRAPH:return this._make3DModelLayer(e);case L.WH.MESH:return this._makeSimpleMeshLayer(e,t);default:throw Error(`Tile3DLayer: Failed to render layer of type ${e.content.type}`)}}_makePointCloudLayer(e,t){let{attributes:i,pointCount:o,constantRGBA:s,cartographicOrigin:r,modelMatrix:n}=e.content,{positions:a,normals:l,colors:c}=i;if(!a)return null;let p=t&&t.props.data||{header:{vertexCount:o},attributes:{POSITION:a,NORMAL:l,COLOR_0:c}},{pointSize:u,getPointColor:g}=this.props,h=g;return!s&&g!==z&&this.usesNormalizedColors()&&(h="function"==typeof g?(e,t)=>(0,O.n)(g(e,t)):(0,O.n)(g)),new(this.getSubLayerClass("pointcloud",d.A))({pointSize:u},this.getSubLayerProps({id:"pointcloud",updateTriggers:{getColor:[this.props.updateTriggers.getPointColor,this.state.normalizedColors]}}),{id:`${this.id}-pointcloud-${e.id}`,tile:e,data:p,coordinateSystem:"meter-offsets",coordinateOrigin:r,modelMatrix:n,getColor:s||h,_offset:0})}_make3DModelLayer(e){let{gltf:t,instances:i,cartographicOrigin:o,modelMatrix:s}=e.content;return new(this.getSubLayerClass("scenegraph",u.A))({_lighting:"pbr"},this.getSubLayerProps({id:"scenegraph"}),{id:`${this.id}-scenegraph-${e.id}`,tile:e,data:i||R,scenegraph:t,coordinateSystem:"meter-offsets",coordinateOrigin:o,modelMatrix:s,getTransformMatrix:e=>e.modelMatrix,getPosition:[0,0,0],_offset:0,onFirstDraw:()=>{e.tileDrawn=!0}})}_makeSimpleMeshLayer(e,t){var i;let s,{attributes:r,indices:n,modelMatrix:a,cartographicOrigin:l,coordinateSystem:c="meter-offsets",material:p,featureIds:d}=e.content,{_getMeshColor:u}=this.props,g=u(e),h=u!==U&&this.usesNormalizedColors(),f=t&&t.props.mesh||new o.V2({topology:"triangle-list",attributes:((s={}).positions={...(i=r).positions,value:new Float32Array(i.positions.value)},i.normals&&(s.normals=i.normals),i.texCoords&&(s.texCoords=i.texCoords),i.colors&&(s.colors=i.colors),i.uvRegions&&(s.uvRegions=i.uvRegions),s),indices:n});return new(this.getSubLayerClass("mesh",I))(this.getSubLayerProps({id:"mesh"}),{id:`${this.id}-mesh-${e.id}`,tile:e,mesh:f,data:R,getColor:h?(0,O.n)(g):g,pbrMaterial:p,modelMatrix:a,coordinateOrigin:l,coordinateSystem:"number"==typeof c?k[c]??c:c,featureIds:d,_offset:0})}renderLayers(){let{tileset3d:e,layerMap:t}=this.state;return e?e.tiles.map(e=>{let i=t[e.id]=t[e.id]||{tile:e},{layer:o}=i;return e.selected&&(o?i.needsUpdate&&(o=this._getSubLayer(e,o),i.needsUpdate=!1):o=this._getSubLayer(e)),i.layer=o,o}).filter(Boolean):null}}E.defaultProps={getPointColor:{type:"accessor",value:z},pointSize:1,data:"",onTilesetLoad:{type:"function",value:e=>{}},onTileLoad:{type:"function",value:e=>{}},onTileUnload:{type:"function",value:e=>{}},onTileError:{type:"function",value:(e,t,i)=>{}},_getMeshColor:{type:"function",value:U}},E.layerName="Tile3DLayer";let j=E},863847(e,t,i){i.d(t,{n:()=>s});var o=i(597506);function s(e){if(!Array.isArray(e))return e;let t=[0,0,0,255];return(0,o.I)(e,t,0,4),t}},544771(e,t,i){i.d(t,{A:()=>S});var o=i(591222),s=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(487238),p=i(843874),d=i(588867),u=i(159448),g=i(67645),h=i(60608);let f=[0,0,0,255],m={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:f,size:4}};function v(e){return Object.keys((0,g.S)(e,m)).length>0}class y extends h.h{constructor(e){super(e,m,"PointCloud")}}let C=`\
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
`,I=e=>e.position,A=[0,0,1];function w(e){let{header:t,attributes:i}=e;if(t&&i&&(e.length=t.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:e,value:t}=i.COLOR_0;i.instanceColors={size:e,type:"unorm8",value:t}}}class L extends o.A{_getAttributeManager(){return v(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:x,fs:b,source:P,defines:e?{ANTIALIASING:1}:{},modules:[s.A,r.A,c.J,n.Ay,_]})}initializeState(){v(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:A},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:f}})}updateState(e){if(v(this.props))return void this.updateColumnState(e);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:t,props:i,oldProps:o}=e;super.updateState(e),(t.extensionsChanged||i.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),t.dataChanged&&w(i.data)}updateColumnState(e){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");e.changeFlags.dataChanged&&w(this.props.data);let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new y(this.context.device)),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===I&&!i?.getPosition&&!i?.instancePositions}})}draw(e){let{pointSize:t,sizeUnits:i}=this.props,o=this.state.model,s={sizeUnits:a.p5[i],radiusPixels:t,rowIndexOffset:0};o.shaderInputs.setProps({pointCloud:s}),this.state.columns?this.state.columns.draw(o,this.context.renderPass,e=>o.shaderInputs.setProps({pointCloud:{rowIndexOffset:e}}),this.getModelDrawOptions(o,e),this.getNumInstances()):o.draw(this.context.renderPass,this.getModelDrawOptions(o,e))}_getModel(){let e=[];for(let t=0;t<3;t++){let i=t/3*Math.PI*2;e.push(2*Math.cos(i),2*Math.sin(i),0)}let t=new p.V2({topology:"triangle-list",attributes:{positions:new Float32Array(e)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,d.M)(this.context.device,t),new u.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:t})}}L.layerName="PointCloudLayer",L.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:I},getNormal:{type:"accessor",arrow:!0,value:A},getColor:{type:"accessor",arrow:!0,value:f},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0};let S=L}}]);
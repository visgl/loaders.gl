"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["38315"],{782678(t,r,i){i.d(r,{A:()=>f});var n=i(347345),a=i(960275),o=i(115672),s=i(542979),l=i(205160),u=i(587597),p=i(131886);class c extends n.A{constructor(t){let{longitude:r,latitude:i,modelMatrix:n,bearing:a=0,pitch:c=0,up:f=[0,0,1]}=t,d=new l.v({bearing:a,pitch:-90===c?1e-4:90+c}),h=new u.P(d.toVector3()).normalize(),g=n?new p.k(n).transformAsVector(h):h,m=Number.isFinite(i)?(0,s.fO)({latitude:i}):0,y=Math.pow(2,m),v=new p.k().lookAt({eye:[0,0,0],center:g,up:f}).scale(y),b=Number.isFinite(r)&&Number.isFinite(i),x=b?(0,o.l)(r,i):void 0,w=x?new p.k().translate([0,512,0]).scale([1,-1,x.unitsPerMeter[2]]):void 0;super({...t,crs:b?o.C:void 0,zoom:m,viewMatrix:v,fovy:t.fovy??75,near:t.near??.1,far:t.far??1e3,targetToCommonMatrix:w,distanceScales:x?t=>t?(0,o.l)(t[0],t[1],!0):x:void 0}),this.latitude=i,this.longitude=r,this.pitch=c,this.bearing=a,this.up=f}get projectionMode(){return this.crs?this.zoom<12?a.K.WEB_MERCATOR:a.K.WEB_MERCATOR_AUTO_OFFSET:a.K.IDENTITY}_getCenter(t,r){return this.crs?new u.P(this.projectPosition([t.longitude,t.latitude,0])).add([r[0]*this.distanceScales.unitsPerMeter[0],r[1]*this.distanceScales.unitsPerMeter[1],r[2]*this.distanceScales.unitsPerMeter[2]]):Array.from(r)}}c.displayName="FirstPersonViewport";let f=c},562376(t,r,i){i.d(r,{A:()=>A});var n=i(518742),a=i(603459),o=i(452948);let s={NONE:0,WRITE_HEIGHT_MAP:1,USE_HEIGHT_MAP:2,USE_COVER:3,USE_COVER_ONLY:4,SKIP:5},l=`
${Object.entries(s).map(([t,r])=>`const TERRAIN_MODE_${t}: f32 = ${r}.0;`).join("\n")}

struct TerrainUniforms {
  mode: f32,
  isPickingCover: f32,
  bounds: vec4<f32>,
  heightRange: vec2<f32>,
};
@group(0) @binding(auto) var<uniform> terrain: TerrainUniforms;
@group(0) @binding(auto) var terrain_map: texture_2d<f32>;
@group(0) @binding(auto) var terrain_mapSampler: sampler;

fn terrain_globe_to_mercator(position: vec3<f32>) -> vec2<f32> {
  let sinLat = clamp(position.z / length(position), -0.999998, 0.999998);
  return (vec2<f32>(atan2(position.x, -position.y), atanh(sinLat)) + PI) * WORLD_SCALE;
}

fn terrain_globe_latitude_scale(position: vec3<f32>) -> f32 {
  return length(position.xy) / length(position);
}

fn terrain_encode_height(height: f32) -> vec4<f32> {
  let bits = bitcast<u32>(height);
  return vec4<f32>(vec4<u32>(bits, bits >> 8u, bits >> 16u, bits >> 24u) & vec4<u32>(255u)) / 255.0;
}

fn terrain_decode_height(pixel: vec4<f32>) -> f32 {
  let bytes = vec4<u32>(round(pixel * 255.0));
  return bitcast<f32>(bytes.x | (bytes.y << 8u) | (bytes.z << 16u) | (bytes.w << 24u));
}

fn terrain_load_height(pixel: vec2<i32>) -> f32 {
  let dimensions = vec2<i32>(textureDimensions(terrain_map));
  return terrain_decode_height(textureLoad(terrain_map, clamp(pixel, vec2<i32>(0), dimensions - 1), 0));
}

fn terrain_sample_height(uv: vec2<f32>) -> f32 {
  // WebGPU render textures have their origin at the top left.
  let pixel = vec2<f32>(uv.x, 1.0 - uv.y) * vec2<f32>(textureDimensions(terrain_map)) - 0.5;
  let base = vec2<i32>(floor(pixel));
  let weight = fract(pixel);
  let a = terrain_load_height(base);
  let b = terrain_load_height(base + vec2<i32>(1, 0));
  let c = terrain_load_height(base + vec2<i32>(0, 1));
  let d = terrain_load_height(base + vec2<i32>(1, 1));
  return mix(mix(a, b, weight.x), mix(c, d, weight.x), weight.y);
}

fn terrain_get_height(commonPosition: vec3<f32>) -> f32 {
  let uv = (commonPosition.xy - terrain.bounds.xy) / terrain.bounds.zw;
  if (all(uv >= vec2<f32>(0.0)) && all(uv <= vec2<f32>(1.0))) {
    return terrain_sample_height(uv);
  }
  return 0.0;
}
`,u=`
  let commonPos = geometry.position.xyz;
  // Globe meter offsets are projected into the same globe common space as absolute positions.
  let isGlobe = project.projectionMode == PROJECTION_MODE_GLOBE ||
    project.projectionMode == PROJECTION_MODE_GLOBE_METER_OFFSETS;
  var terrainMercPos = commonPos.xy;
  terrainHeightWGSL = commonPos.z + project.commonOrigin.z;
  if (isGlobe) {
    terrainMercPos = terrain_globe_to_mercator(commonPos);
    terrainHeightWGSL = length(commonPos) - GLOBE_RADIUS;
  }
  terrainMercPosWGSL = terrainMercPos;
  terrainPickingColorWGSL = geometry.pickingColor;
  if (terrain.mode == TERRAIN_MODE_SKIP) {
    *position = vec4<f32>(0.0);
  } else if (terrain.mode == TERRAIN_MODE_WRITE_HEIGHT_MAP) {
    let uv = (terrainMercPos - terrain.bounds.xy) / terrain.bounds.zw;
    // Higher surfaces win independently of draw order, including below sea level.
    let depth = (terrain.heightRange.y - terrainHeightWGSL) / (terrain.heightRange.y - terrain.heightRange.x);
    *position = vec4<f32>(uv * 2.0 - 1.0, depth, 1.0);
  } else if (terrain.mode == TERRAIN_MODE_USE_HEIGHT_MAP) {
    let anchor = project_position_vec3_f32(vec3<f32>(geometry.worldPosition.xy, 0.0));
    var anchorMerc = anchor;
    var offset = vec3<f32>(0.0, 0.0, 1.0);
    if (isGlobe) {
      anchorMerc = vec3<f32>(terrain_globe_to_mercator(anchor), 0.0);
      offset = normalize(commonPos) * terrain_globe_latitude_scale(anchor) * PI;
    }
    let height = terrain_get_height(anchorMerc);
    // Preserve clip-space billboard offsets so perspective scales them at the fitted height.
    let anchorClip = project_common_position_to_clipspace(geometry.position);
    let clipOffset = *position - anchorClip;
    // Keep the source elevation available for layers that sample their full footprint.
    let fittedClip = project_common_position_to_clipspace(geometry.position + vec4<f32>(offset * height, 0.0));
    // Billboard paths keep a fixed screen-space stroke; other billboard offsets scale with depth.
    // Preserve any earlier camera clipping carried in clipOffset.w.
    let screenOffsetCorrection = geometry.screenSpaceOffset * (fittedClip.w - anchorClip.w);
    *position = fittedClip + clipOffset + vec4<f32>(screenOffsetCorrection, 0.0);
  }
`,p=`
  if (terrain.mode == TERRAIN_MODE_SKIP) { discard; }
  if (terrain.mode == TERRAIN_MODE_USE_COVER_ONLY) {
    let uv = (terrainMercPosWGSL - terrain.bounds.xy) / terrain.bounds.zw;
    return textureSampleLevel(terrain_map, terrain_mapSampler, vec2<f32>(uv.x, 1.0 - uv.y), 0.0);
  }
  if (terrain.mode == TERRAIN_MODE_WRITE_HEIGHT_MAP) {
    return terrain_encode_height(terrainHeightWGSL);
  }
`,c=`
  if (terrain.mode == TERRAIN_MODE_USE_COVER) {
    let uv = (terrainMercPosWGSL - terrain.bounds.xy) / terrain.bounds.zw;
    let pixel = textureSampleLevel(terrain_map, terrain_mapSampler, vec2<f32>(uv.x, 1.0 - uv.y), 0.0);
    let alpha = pixel.a + (*color).a * (1.0 - pixel.a);
    let premultiplied = pixel.rgb + (*color).rgb * (*color).a * (1.0 - pixel.a);
    *color = vec4<f32>(premultiplied / max(alpha, 0.000001), alpha);
  }
`,f=`
  if (terrain.isPickingCover > 0.5) {
    if (!picking_isColorValid(terrainPickingColorWGSL)) { discard; }
    *color = vec4<f32>(terrainPickingColorWGSL, 1.0);
  }
#ifndef TERRAIN_COVER_BEFORE_LIGHTING
  ${c}
#endif
`;var d=i(28533);let h=Object.keys(s).map(t=>`const float TERRAIN_MODE_${t} = ${s[t]}.0;`).join("\n")+`
layout(std140) uniform terrainUniforms {
  float mode;
  float isPickingCover;
  vec4 bounds;
  vec2 heightRange;
} terrain;

uniform sampler2D terrain_map;
`,g={name:"terrain",module:{name:"terrain",dependencies:[o.A],source:l,vs:`${h}
out vec3 commonPos;
// In globe mode, absolute Mercator position for terrain FBO UV lookups
out vec2 terrainMercPos;
out float terrainHeight;

vec2 terrain_globe_to_mercator(vec3 globePosition) {
  float D = length(globePosition);
  float sinLat = clamp(globePosition.z / D, -0.999998, 0.999998);
  float x = atan(globePosition.x, -globePosition.y);
  float y = atanh(sinLat);
  return (vec2(x, y) + PI) * WORLD_SCALE;
}

float terrain_globe_latitude_scale(vec3 globePosition) {
  return length(globePosition.xy) / length(globePosition);
}
`,fs:`${h}in vec2 terrainMercPos;
in float terrainHeight;`,getUniforms:(t={})=>{if(!t.dummyHeightMap)return{};if("terrainSkipRender"in t||"drawToTerrainHeightMap"in t){let{drawToTerrainHeightMap:r,heightMap:i,heightMapBounds:n,dummyHeightMap:a,terrainCover:l,useTerrainHeightMap:u,terrainSkipRender:p}=t,c=o.A.getUniforms(t.project),f=(0,d.or)(t.project.viewport)?c.commonOrigin:[0,0,0],h=p?s.SKIP:s.NONE,g=a,m=null;if(r)h=s.WRITE_HEIGHT_MAP,m=n;else if(u&&i)h=s.USE_HEIGHT_MAP,g=i,m=n;else if(l){let r=t.isPicking?l.getPickingFramebuffer():l.getRenderFramebuffer(),i=r?.colorAttachments[0].texture;t.isPicking&&(h=s.SKIP),i?(g=i,h=h===s.SKIP?s.USE_COVER_ONLY:s.USE_COVER,m=l.bounds):t.isPicking&&!p&&(h=s.NONE)}return{mode:h,isPickingCover:Number(!!t.isPickingCover),heightRange:t.heightMapRange||[0,1],terrain_map:g,bounds:m?[m[0]-f[0],m[1]-f[1],m[2]-m[0],m[3]-m[1]]:[0,0,0,0]}}return{mode:s.NONE,isPickingCover:Number(!!t.isPickingCover),heightRange:t.heightMapRange||[0,1],terrain_map:t.dummyHeightMap,bounds:[0,0,0,0]}},uniformTypes:{mode:"f32",isPickingCover:"f32",bounds:"vec4<f32>",heightRange:"vec2<f32>"}},interStageVariables:{terrainHeightWGSL:{type:"f32"},terrainMercPosWGSL:{type:"vec2<f32>"},terrainPickingColorWGSL:{type:"vec3<f32>"}},injections:{"wgsl:vs:DECKGL_FILTER_GL_POSITION":u,"wgsl:fs:#main-start":p,"wgsl:fs:DECKGL_FILTER_COLOR":f,"wgsl:fs:DECKGL_FILTER_COLOR_BEFORE_LIGHTING":c,"glsl:vs:#main-start":`
if (terrain.mode == TERRAIN_MODE_SKIP) {
  gl_Position = vec4(0.0);
  return;
}
`,"glsl:vs:DECKGL_FILTER_GL_POSITION":`
commonPos = geometry.position.xyz;
terrainHeight = commonPos.z + project.commonOrigin.z;
if ((project.projectionMode == PROJECTION_MODE_GLOBE || project.projectionMode == PROJECTION_MODE_GLOBE_METER_OFFSETS)) {
  terrainMercPos = terrain_globe_to_mercator(commonPos);
  terrainHeight = length(commonPos) - GLOBE_RADIUS;
} else {
  terrainMercPos = commonPos.xy;
}
if (terrain.mode == TERRAIN_MODE_WRITE_HEIGHT_MAP) {
  vec2 texCoords = (terrainMercPos - terrain.bounds.xy) / terrain.bounds.zw;
  position = vec4(texCoords * 2.0 - 1.0, 0.0, 1.0);
}
if (terrain.mode == TERRAIN_MODE_USE_HEIGHT_MAP) {
  vec3 anchor = geometry.worldPosition;
  anchor.z = 0.0;
  vec3 anchorCommon = project_position(anchor);
  vec2 anchorMercPos = (project.projectionMode == PROJECTION_MODE_GLOBE || project.projectionMode == PROJECTION_MODE_GLOBE_METER_OFFSETS)
    ? terrain_globe_to_mercator(anchorCommon)
    : anchorCommon.xy;
  vec2 texCoords = (anchorMercPos - terrain.bounds.xy) / terrain.bounds.zw;
  if (texCoords.x >= 0.0 && texCoords.y >= 0.0 && texCoords.x <= 1.0 && texCoords.y <= 1.0) {
    float terrainZ = texture(terrain_map, texCoords).r;
    if ((project.projectionMode == PROJECTION_MODE_GLOBE || project.projectionMode == PROJECTION_MODE_GLOBE_METER_OFFSETS)) {
      // Height map is written in Mercator common space (units = TILE_SIZE / EARTH_CIRCUMFERENCE / cos(lat))
      // Convert to globe radial units (units = GLOBE_RADIUS / EARTH_RADIUS)
      terrainZ *= terrain_globe_latitude_scale(anchorCommon) * PI;
      geometry.position.xyz += normalize(geometry.position.xyz) * terrainZ;
    } else {
      geometry.position.z += terrainZ;
    }
    position = project_common_position_to_clipspace(geometry.position);
  }
}
    `,"glsl:fs:#main-start":`
if (terrain.mode == TERRAIN_MODE_WRITE_HEIGHT_MAP) {
  fragColor = vec4(terrainHeight, 0.0, 0.0, 1.0);
  return;
}
    `,"glsl:fs:DECKGL_FILTER_COLOR":`
if ((terrain.mode == TERRAIN_MODE_USE_COVER) || (terrain.mode == TERRAIN_MODE_USE_COVER_ONLY)) {
  vec2 texCoords = (terrainMercPos - terrain.bounds.xy) / terrain.bounds.zw;
  vec4 pixel = texture(terrain_map, texCoords);
  if (terrain.mode == TERRAIN_MODE_USE_COVER_ONLY) {
    color = pixel;
  } else {
    // pixel is premultiplied
    float alpha = pixel.a + color.a * (1.0 - pixel.a);
    vec3 rgb = pixel.rgb + color.rgb * color.a * (1.0 - pixel.a);
    color = vec4(alpha > 0.0 ? rgb / alpha : vec3(0.0), alpha);
  }
  return;
}
    `}};var m=i(928193);function y(t,r){let i=t.createFramebuffer({id:r.id,depthStencilAttachment:r.depth?"depth32float":"webgpu"===t.type?"depth24plus":void 0,colorAttachments:[t.createTexture({id:r.id,...r.float&&{format:"rgba32float"},dimension:"2d",width:1,height:1,sampler:!1===r.interpolate?{minFilter:"nearest",magFilter:"nearest"}:{minFilter:"linear",magFilter:"linear"}})]});return i.colorAttachments[0].texture.transferOwnershipTo(i),i}class v{constructor(t){this.isDirty=!0,this.renderViewport=null,this.bounds=null,this.layers=[],this.targetBounds=null,this.targetBoundsCommon=null,this.targetLayer=t,this.tile=b(t)}get id(){return this.targetLayer.id}get isActive(){return!!this.targetLayer.getCurrentLayer()}shouldUpdate({targetLayer:t,viewport:r,layers:i,layerNeedsRedraw:n}){t&&(this.targetLayer=t);let a=!!r&&this._updateViewport(r),o=!!i&&this._updateLayers(i);if(n){for(let t of this.layers)if(n[t]){o=!0;break}}return o||a}_updateLayers(t){var r;let i=!1;if((t=this.tile?(r=this.tile,t.filter(t=>{var i,n;let a=b(t);return!a||(i=r.boundingBox,n=a.boundingBox,!!i&&!!n&&i[0][0]<n[1][0]&&n[0][0]<i[1][0]&&i[0][1]<n[1][1]&&n[0][1]<i[1][1])})):t).length!==this.layers.length)i=!0;else for(let r=0;r<t.length;r++)if(t[r].id!==this.layers[r]){i=!0;break}return i&&(this.layers=t.map(t=>t.id)),i}_updateViewport(t){let r=this.targetLayer,i=!1;if(this.tile&&"boundingBox"in this.tile){if(!this.targetBounds){i=!0,this.targetBounds=this.tile.boundingBox;let t=(0,d.aY)(this.targetBounds[0]),r=(0,d.aY)(this.targetBounds[1]);this.targetBoundsCommon=[t[0],t[1],r[0],r[1]]}}else this.targetBounds!==r.getBounds()&&(i=!0,this.targetBounds=r.getBounds(),this.targetBoundsCommon=(0,d.vw)([r],(0,d.he)(t)));if(!this.targetBoundsCommon)return!1;let n=Math.ceil(t.zoom+.5);if(this.tile)this.bounds=this.targetBoundsCommon;else{let r=this.renderViewport?.zoom;i=i||n!==r;let a=t instanceof m.Ay?this.targetBoundsCommon:(0,d.G7)(this.targetBoundsCommon,t),o=this.bounds;i=i||!o||a.some((t,r)=>t!==o[r]),this.bounds=a}return i&&(this.renderViewport=(0,d.B2)({bounds:this.bounds,zoom:n,viewport:t})),i}getRenderFramebuffer(){return this.renderViewport&&0!==this.layers.length?(this.fbo||(this.fbo=y(this.targetLayer.context.device,{id:this.id})),this.fbo):null}getPickingFramebuffer(){return this.renderViewport&&(0!==this.layers.length||this.targetLayer.props.pickable&&"webgpu"!==this.targetLayer.context.device.type)?(this.pickingFbo||(this.pickingFbo=y(this.targetLayer.context.device,{id:`${this.id}-picking`,interpolate:!1})),this.pickingFbo):null}filterLayers(t){return t.filter(({id:t})=>this.layers.includes(t))}delete(){this.fbo?.destroy(),this.pickingFbo?.destroy()}}function b(t){for(;t;){let{tile:r}=t.props;if(r)return r;t=t.parent}return null}var x=i(438747);let w={blendColorOperation:"max",blendColorSrcFactor:"one",blendColorDstFactor:"one",blendAlphaOperation:"max",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"one"};class _ extends x.A{getRenderableLayers(t,r){let{layers:i}=r,n=[],a=this._getDrawLayerParams(t,r,!0);for(let t=0;t<i.length;t++){let r=i[t];!r.isComposite&&a[t].shouldDrawLayer&&n.push(r)}return n}renderHeightMap(t,r){let i=t.getRenderFramebuffer(),n=t.renderViewport;i&&n&&(i.resize(n),this.render({...r,framebuffer:i,pass:"terrain-height-map",layers:r.layers,viewports:[n],effects:[],clearColor:[0,0,0,0]}))}renderTerrainCover(t,r){let i=t.getRenderFramebuffer(),n=t.renderViewport;if(!i||!n)return;let a=t.filterLayers(r.layers);i.resize(n),this.render({...r,framebuffer:i,pass:`terrain-cover-${t.id}`,layers:a,viewports:[n],clearColor:[0,0,0,0]})}getLayerParameters(t,r,i){return"webgpu"===this.device.type&&t.props.operation.includes("terrain")?{...t.props.parameters,depthWriteEnabled:!0,depthCompare:"less-equal",depthBias:0,depthBiasSlopeScale:0,blendColorOperation:"add",blendColorSrcFactor:"one",blendColorDstFactor:"zero",blendAlphaOperation:"add",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"zero"}:{...t.props.parameters,blend:!0,depthCompare:"always",...t.props.operation.includes("terrain")&&w}}getShaderModuleProps(t,r,i){return{terrain:{project:i.project}}}}var S=i(892189);class P extends S.A{constructor(){super(...arguments),this.drawParameters={}}getRenderableLayers(t,r){let{layers:i}=r,n=[];this.drawParameters={},this._resetColorEncoder(r.pickZ);let a=this._getDrawLayerParams(t,r);for(let t=0;t<i.length;t++){let r=i[t];!r.isComposite&&a[t].shouldDrawLayer&&(n.push(r),this.drawParameters[r.id]=a[t])}return n}renderTerrainCover(t,r){let i=t.getPickingFramebuffer(),n=t.renderViewport;if(!i||!n)return;let a=t.filterLayers(r.layers),o=t.targetLayer;o.props.pickable&&a.unshift(o),i.resize(n);let s=this.drawParameters[o.id],l=s?.renderPassParameters?.blendConstant?.[3]??0;this.render({...r,pickingFBO:i,pass:`terrain-cover-picking-${t.id}`,layers:a,viewports:[n],cullRect:void 0,deviceRect:n,pickZ:!1,clearColor:[0,0,0,l]})}getLayerParameters(t,r,i){let n;return this.drawParameters[t.id]?n=this.drawParameters[t.id].layerParameters:(n=super.getLayerParameters(t,r,i)).blend=!0,{...n,depthCompare:"always",blendAlphaSrcFactor:"constant"}}getLayerRenderPassParameters(t,r){let i=this.drawParameters[t.id];return i?i.renderPassParameters:super.getLayerRenderPassParameters(t,r)}getShaderModuleProps(t,r,i){return{...super.getShaderModuleProps(t,r,i),terrain:{project:i.project,isPickingCover:"drape"===t.state.terrainDrawMode}}}}class L{static isSupported(t){return"webgpu"===t.type||t.isTextureFormatRenderable("rgba32float")}constructor(t){this.renderViewport=null,this.bounds=null,this.heightRange=[0,1],this.layers=[],this.layersBounds=[],this.layersBoundsCommon=null,this.lastViewport=null,this.device=t}getRenderFramebuffer(){return this.renderViewport?(this.fbo||(this.fbo=y(this.device,{id:"height-map",float:"webgpu"!==this.device.type,interpolate:"webgl"===this.device.type&&this.device.features.has("float32-filterable"),depth:"webgpu"===this.device.type})),this.fbo):null}shouldUpdate({layers:t,viewport:r}){let i=t.length!==this.layers.length||t.some((t,r)=>t!==this.layers[r]||t.props.transitions||t.getBounds()!==this.layersBounds[r]);if(i){this.layers=t,this.layersBounds=t.map(t=>t.getBounds());let i=(0,d.he)(r);if(this.layersBoundsCommon=(0,d.vw)(t,i),"webgpu"===this.device.type){let r=0,n=0;for(let a of t){let t=a.getBounds();if(!t)continue;let o=a.state.preproject?{viewport:i,autoOffset:!1,sourceCrs:a.state.packedCrs,coordinateOrigin:[0,0,0],modelMatrix:null}:{viewport:i,autoOffset:!1};for(let i=0;i<8;i++){let s=[0,1,2].map(r=>t[i>>r&1][r]||0),l=a.projectPosition(s,o)[2];r=Math.min(r,l),n=Math.max(n,l)}}let a=Math.max((n-r)*.01,.001);this.heightRange=[r-a,n+a]}}let n=!this.lastViewport||!r.equals(this.lastViewport);if(this.layersBoundsCommon){if(i||n){let t=r instanceof m.Ay?this.layersBoundsCommon:(0,d.G7)(this.layersBoundsCommon,r);if(t[2]<=t[0]||t[3]<=t[1])return this.renderViewport=null,!1;this.bounds=t,this.lastViewport=r;let i=r.scale,n=(t[2]-t[0])*i,a=(t[3]-t[1])*i,o=r.isGeospatial?(0,d.aY)([r.longitude??0,r.latitude??0]):[r.center[0],r.center[1]];return this.renderViewport=n>0||a>0?(0,d.B2)({bounds:[o[0]-1,o[1]-1,o[0]+1,o[1]+1],zoom:r.zoom,width:Math.min(n,2048),height:Math.min(a,2048),viewport:r}):null,!0}}else this.renderViewport=null;return!1}delete(){this.fbo?.destroy()}}class T{constructor(){this.id="terrain-effect",this.props=null,this.useInPicking=!0,this.isPicking=!1,this.isDrapingEnabled=!1,this.terrainCovers=new Map}setup({device:t,deck:r}){this.dummyHeightMap=t.createTexture({width:1,height:1,data:new Uint8Array([0,0,0,0])}),this.terrainPass=new _(t,{id:"terrain"}),this.terrainPickingPass=new P(t,{id:"terrain-picking"}),L.isSupported(t)?this.heightMap=new L(t):a.A.warn("Terrain offset mode is not supported by this browser")(),r._addDefaultShaderPlugin(g)}preRender(t){if(t.pickZ){this.isDrapingEnabled=!1;return}let{viewports:r}=t,i=t.pass.startsWith("picking");this.isPicking=i,this.isDrapingEnabled=!0;let n=r[0],a=(i?this.terrainPickingPass:this.terrainPass).getRenderableLayers(n,t),o=a.filter(t=>t.props.operation.includes("terrain"));if(0===o.length)return;!i&&a.filter(t=>"offset"===t.state.terrainDrawMode).length>0&&this._updateHeightMap(o,n,t);let s=a.filter(t=>"drape"===t.state.terrainDrawMode),l=t.effects?.filter(t=>t!==this);this._updateTerrainCovers(o,s,n,{...t,effects:l})}getShaderModuleProps(t,r){if(t.props.operation.includes("mask"))return{terrain:{dummyHeightMap:this.dummyHeightMap}};let{terrainDrawMode:i}=t.state,n=this.isDrapingEnabled?this.terrainCovers.get(t.id)??null:null;return this.isPicking&&t.props.operation.includes("terrain")&&(t.state._hasPickingCover=!!n?.getPickingFramebuffer()),{terrain:{project:r.project,isPicking:this.isPicking,heightMap:this.heightMap?.getRenderFramebuffer()?.colorAttachments[0].texture||null,heightMapBounds:this.heightMap?.bounds,dummyHeightMap:this.dummyHeightMap,terrainCover:n,useTerrainHeightMap:"offset"===i,terrainSkipRender:"drape"===i||!t.props.operation.includes("draw")}}}cleanup({deck:t}){for(let t of(this.terrainPass.cleanup(),this.terrainPickingPass.cleanup(),this.dummyHeightMap&&(this.dummyHeightMap.destroy(),this.dummyHeightMap=void 0),this.heightMap&&(this.heightMap.delete(),this.heightMap=void 0),this.terrainCovers.values()))t.delete();this.terrainCovers.clear(),t._removeDefaultShaderPlugin(g)}_updateHeightMap(t,r,i){!this.heightMap||this.heightMap.shouldUpdate({layers:t,viewport:r})&&this.terrainPass.renderHeightMap(this.heightMap,{...i,layers:t,shaderModuleProps:{terrain:{heightMapBounds:this.heightMap.bounds,heightMapRange:this.heightMap.heightRange,dummyHeightMap:this.dummyHeightMap,drawToTerrainHeightMap:!0},project:{devicePixelRatio:1}}})}_updateTerrainCovers(t,r,i,n){let a={};for(let t of r)t.state.terrainCoverNeedsRedraw&&(a[t.id]=!0,t.state.terrainCoverNeedsRedraw=!1);for(let t of this.terrainCovers.values())t.isDirty=t.isDirty||t.shouldUpdate({layerNeedsRedraw:a});for(let a of t)this._updateTerrainCover(a,r,i,n);this.isPicking||this._pruneTerrainCovers()}_updateTerrainCover(t,r,i,n){let a=this.isPicking?this.terrainPickingPass:this.terrainPass,o=this.terrainCovers.get(t.id);o||(o=new v(t),this.terrainCovers.set(t.id,o));try{let s=o.shouldUpdate({targetLayer:t,viewport:i,layers:r});(this.isPicking||o.isDirty||s)&&(a.renderTerrainCover(o,{...n,layers:r,shaderModuleProps:{terrain:{dummyHeightMap:this.dummyHeightMap,terrainSkipRender:!1},project:{devicePixelRatio:1}}}),this.isPicking||(o.isDirty=!1))}catch(r){t.raiseError(r,`Error rendering terrain cover ${o.id}`)}}_pruneTerrainCovers(){let t=[];for(let[r,i]of this.terrainCovers)i.isActive||(i.delete(),t.push(r));for(let r of t)this.terrainCovers.delete(r)}}class M extends n.A{getShaders(){return{plugins:[g]}}updateState(t){let{props:r,oldProps:i,changeFlags:n}=t;if(n.extensionsChanged&&this.context.deck?._addDefaultEffect(new T),!n.extensionsChanged&&this.state.terrainDrawMode&&r.terrainDrawMode===i.terrainDrawMode&&r.extruded===i.extruded)return;let{terrainDrawMode:a}=r;if(!a){let t=this.props.extruded,r=this.getAttributeManager()?.attributes;a=t||r&&"instancePositions"in r?"offset":"drape"}this.setState({terrainDrawMode:a})}onNeedsRedraw(){let t=this.state;"drape"===t.terrainDrawMode&&(t.terrainCoverNeedsRedraw=!0)}}M.defaultProps={terrainDrawMode:void 0},M.extensionName="TerrainExtension";let A=M},819751(t,r,i){i.d(r,{A:()=>g});var n=i(259452),a=i(953439),o=i(563744),s=i(948314),l=i(941661),u=i(206053);function p(t,r){return r?Array.isArray(t)?[!0,...t]:t&&"object"==typeof t?{...t,_normalizedColors:!0}:[!0,t]:t}let c=[0,0,0,255],f=[0,0,0,255],d={stroked:!0,filled:!0,extruded:!1,elevationScale:1,wireframe:!1,_normalize:!0,_projectionTolerance:{type:"number",value:0,min:0},_windingOrder:"CW",lineWidthUnits:"meters",lineWidthScale:1,lineWidthMinPixels:0,lineWidthMaxPixels:Number.MAX_SAFE_INTEGER,lineJointRounded:!1,lineMiterLimit:4,lineAntialiasing:!1,getPolygon:{type:"accessor",arrow:"row",value:t=>t.polygon},getFillColor:{type:"accessor",arrow:"row-color",value:f},getLineColor:{type:"accessor",arrow:"row-color",value:c},getLineWidth:{type:"accessor",arrow:"row",value:1},getElevation:{type:"accessor",arrow:"row",value:1e3},material:!0};class h extends n.A{initializeState(){this.state={paths:[],pathsDiff:null}}updateState({changeFlags:t}){let r=t.dataChanged||t.updateTriggersChanged&&(t.updateTriggersChanged.all||t.updateTriggersChanged.getPolygon);if(r&&Array.isArray(t.dataChanged)){let r=this.state.paths.slice(),i=t.dataChanged.map(t=>(0,u.J)({data:r,getIndex:t=>t.__source.index,dataRange:t,replace:this._getPaths(t)}));this.setState({paths:r,pathsDiff:i})}else r&&this.setState({paths:this._getPaths(),pathsDiff:null})}_getPaths(t={}){let{data:r,getPolygon:i,positionFormat:n,_normalize:o}=this.props,s=[],u="XY"===n?2:3,{startRow:p,endRow:c}=t,{iterable:f,objectInfo:d}=(0,a.X)(r,p,c);for(let t of f){d.index++;let r=i(t,d);o&&(r=l.S8(r,u));let{holeIndices:n}=r,a=r.positions||r;if(n)for(let r=0;r<=n.length;r++){let i=a.slice(n[r-1]||0,n[r]||a.length);s.push(this.getSubLayerRow({path:i},t,d.index))}else s.push(this.getSubLayerRow({path:a},t,d.index))}return s}renderLayers(){let{data:t,_dataDiff:r,stroked:i,filled:n,extruded:a,wireframe:l,_normalize:u,_windingOrder:d,elevationScale:h,transitions:g,positionFormat:m}=this.props,{lineWidthUnits:y,lineWidthScale:v,lineWidthMinPixels:b,lineWidthMaxPixels:x,lineJointRounded:w,lineMiterLimit:_,lineAntialiasing:S,lineDashJustified:P}=this.props,{getFillColor:L,getLineColor:T,getLineWidth:M,getElevation:A,getPolygon:z,updateTriggers:C,material:k}=this.props,{paths:O,pathsDiff:E}=this.state,I=this.props._subLayerProps?.fill?.colorFormat==="RGB"?3:4,F=this.props._subLayerProps?.stroke?.colorFormat==="RGB"?3:4,R=this.getSubLayerColorAccessor(L,f,I),D=this.getSubLayerColorAccessor(T,c,I),j=this.getSubLayerColorAccessor(T,c,F),$=p(C?.getFillColor,R!==L),N=p(C?.getLineColor,D!==T),B=p(C?.getLineColor,j!==T),G=this.getSubLayerClass("fill",o.A),W=this.getSubLayerClass("stroke",s.A),U=this.shouldRenderSubLayer("fill",O)&&new G({_dataDiff:r,dataComparator:this.props.dataComparator,extruded:a,elevationScale:h,filled:n,wireframe:l,_normalize:u,_projectionTolerance:this.props._projectionTolerance,_windingOrder:d,getElevation:A,getFillColor:R,getLineColor:a&&l?D:c,material:k,transitions:g},this.getSubLayerProps({id:"fill",updateTriggers:C&&{getPolygon:C.getPolygon,getElevation:C.getElevation,getFillColor:$,lineColors:a&&l,getLineColor:N}}),{data:t,positionFormat:m,getPolygon:z}),H=!a&&i&&this.shouldRenderSubLayer("stroke",O)&&new W({_dataDiff:E&&(()=>E),widthUnits:y,widthScale:v,widthMinPixels:b,widthMaxPixels:x,jointRounded:w,miterLimit:_,antialiasing:S,dashJustified:P,_pathType:this.props._projectionTolerance?null:"loop",_projectionTolerance:this.props._projectionTolerance,_projectionNoCut:!!this.props._projectionTolerance,transitions:g&&{getWidth:g.getLineWidth,getColor:g.getLineColor,getPath:g.getPolygon},getColor:this.getSubLayerAccessor(j),getWidth:this.getSubLayerAccessor(M)},this.getSubLayerProps({id:"stroke",updateTriggers:C&&{getWidth:C.getLineWidth,getColor:B}}),{data:O,positionFormat:m,getPath:t=>t.path});return[!a&&U,H,a&&U]}}h.layerName="PolygonLayer",h.defaultProps=d;let g=h},205160(t,r,i){i.d(r,{v:()=>a});var n=i(954901);class a{constructor({phi:t=0,theta:r=0,radius:i=1,bearing:n,pitch:a,altitude:o,radiusScale:s=6371e3}={}){this.phi=t,this.theta=r,this.radius=i||o||1,this.radiusScale=s||1,void 0!==n&&(this.bearing=n),void 0!==a&&(this.pitch=a),this.check()}toString(){return this.formatString(n.$W)}formatString({printTypes:t=!1}){let r=n.Fl;return`${t?"Spherical":""}\
[rho:${r(this.radius)},theta:${r(this.theta)},phi:${r(this.phi)}]`}equals(t){return(0,n.aI)(this.radius,t.radius)&&(0,n.aI)(this.theta,t.theta)&&(0,n.aI)(this.phi,t.phi)}exactEquals(t){return this.radius===t.radius&&this.theta===t.theta&&this.phi===t.phi}get bearing(){return 180-(0,n.uj)(this.phi)}set bearing(t){this.phi=Math.PI-(0,n.F2)(t)}get pitch(){return(0,n.uj)(this.theta)}set pitch(t){this.theta=(0,n.F2)(t)}get longitude(){return(0,n.uj)(this.phi)}get latitude(){return(0,n.uj)(this.theta)}get lng(){return(0,n.uj)(this.phi)}get lat(){return(0,n.uj)(this.theta)}get z(){return(this.radius-1)*this.radiusScale}set(t,r,i){return this.radius=t,this.phi=r,this.theta=i,this.check()}clone(){return new a().copy(this)}copy(t){return this.radius=t.radius,this.phi=t.phi,this.theta=t.theta,this.check()}fromLngLatZ([t,r,i]){return this.radius=1+i/this.radiusScale,this.phi=(0,n.F2)(r),this.theta=(0,n.F2)(t),this.check()}fromVector3(t){return this.radius=Math.hypot(t[0],t[1],t[2]),this.radius>0&&(this.theta=Math.atan2(t[0],t[1]),this.phi=Math.acos((0,n.qE)(t[2]/this.radius,-1,1))),this.check()}toVector3(t=[-0,-0,-0]){let r=Math.sin(this.theta),i=Math.cos(this.theta),n=Math.sin(this.phi),a=Math.cos(this.phi);return t[0]=this.radius*r*n,t[1]=-this.radius*r*a,t[2]=this.radius*i,t}makeSafe(){return this.phi=Math.max(1e-6,Math.min(Math.PI-1e-6,this.phi)),this}check(){if(!Number.isFinite(this.phi)||!Number.isFinite(this.theta)||!(this.radius>0))throw Error("SphericalCoordinates: some fields set to invalid numbers");return this}}},923823(t,r,i){let n,a,o,s,l,u,p,c,f,d,h;i.d(r,{bm:()=>S7});var g,m,y,v,b,x,w=i(404249),_=i(302368),S=i(259452),P=i(338055),L=i(551236),T=i(131886),M=i(147146),A=i(65591),z=i(954901),C=i(727636),k=i(834484);let O={getTileIndices:({viewState:t,modelMatrix:r,modelMatrixInverse:i,...n})=>(0,M.Om)({...n,viewport:t,zRange:n.zRange||null,extent:n.extent||void 0,modelMatrix:E(r),modelMatrixInverse:E(i)}),getTileBoundingBox:({viewState:t,tileSize:r},{x:i,y:n,z:a})=>(0,M.bR)(t,i,n,a,r)};function E(t){if(t)return t instanceof T.k?t:new T.k([...t])}var I=i(645031);class F{constructor(t){this.id=Symbol("tile-2d-view"),this._selectedTiles=null,this._visibleTiles=[],this._prefetchTiles=new Map,this._lodStrategy="none",this._frameNumber=0,this._viewport=null,this._zRange=null,this._modelMatrix=new T.k,this._modelMatrixInverse=new T.k,this._state=new Map,this._traversalRevision=-1,this._getCullBounds=(0,C.B)(M.ws),this._tileset=t,this._tileset.adapter||this._tileset.setOptions({adapter:O}),this._tileset.attachConsumer(this.id)}finalize(){this._tileset.detachConsumer(this.id),this._selectedTiles=null,this._visibleTiles=[],this._prefetchTiles=new Map,this._state.clear()}get selectedTiles(){return this._selectedTiles}get visibleTiles(){return this._visibleTiles}get isLoaded(){return null!==this._selectedTiles&&this._selectedTiles.every(t=>t.isSettled)}get needsReload(){if(this._selectedTiles?.some(t=>t.needsReload)||this._visibleTiles.some(t=>"expired"===t.contentState))return!0;for(let t of this._prefetchTiles.keys())if("expired"===t.contentState)return!0;return!1}update(t,{zRange:r,modelMatrix:i,preloadViewport:n,lodStrategy:a="none"}={zRange:null,modelMatrix:null}){let o=i?new T.k(i):new T.k,s=!o.equals(this._modelMatrix);if(this._viewport&&a===this._lodStrategy&&this._traversalRevision===this._tileset.traversalRevision&&t.equals(this._viewport)&&(0,z.aI)(this._zRange,r)&&!s){if(this.needsReload){for(let t of this._visibleTiles)"expired"===t.contentState&&this._tileset.getTile(t.index,!0);this._selectedTiles=(this._selectedTiles||[]).map(t=>this._tileset.getTile(t.index,!0)),this._prefetchTiles=this._getCoverageTiles(t,this._selectedTiles),this._tileset.prepareTiles()}}else{s&&(this._modelMatrixInverse=o.clone().invert(),this._modelMatrix=o),this._viewport=t,this._lodStrategy=a,this._traversalRevision=this._tileset.traversalRevision,this._zRange=r;let i=this._tileset.getTileIndices({viewState:t,maxZoom:this._tileset.maxZoom,minZoom:this._tileset.minZoom,zRange:r,modelMatrix:this._modelMatrix,modelMatrixInverse:this._modelMatrixInverse});this._selectedTiles=i.map(t=>this._tileset.getTile(t,!0)),this._prefetchTiles=this._getCoverageTiles(t,this._selectedTiles),this._tileset.prepareTiles()}let l=this._updateTileStates(),u=n?this._tileset.getPreloadIndices({viewState:n,maxZoom:this._tileset.maxZoom,minZoom:this._tileset.minZoom,zRange:r,modelMatrix:this._modelMatrix,modelMatrixInverse:this._modelMatrixInverse}):[];return this._tileset.updateConsumer(this.id,this._selectedTiles||[],this._visibleTiles,{coverageTiles:this._prefetchTiles,preloadIndices:u}),l&&this._frameNumber++,this._frameNumber}_getCoverageTiles(t,r){return"coverage"===this._lodStrategy?this._tileset.getCoverageTiles(r,(0,k.Y)(t,this._tileset.minZoom)):new Map}isTileVisible(t,r,i){let n=this._state.get(t);if(!n?.isVisible)return!1;if(!r||!this._viewport)return!0;let a=this._viewport instanceof A.A?t.cullBoundingBox:null;if(!a&&(t.cullBoundingBox||!(0,M.yZ)(this._viewport,t.bbox)))return!0;let o=this._getCullBounds({viewport:this._viewport,z:this._zRange,cullRect:r});if(a){let{west:t,east:r,south:i,north:n}=a;if(![t,r,i,n].every(Number.isFinite))return!0;let s=r<t?r+360:r;return o.some(([r,a,o,l])=>!(i>=l)&&!(n<=a)&&t+360*Math.ceil((r-s)/360)<=o)}return o.some(r=>this._tileOverlapsBounds(t,r,i))}_updateTileStates(){let t=this._tileset.refinementStrategy||w.UK,r=this._tileset.tiles,i=new Map;for(let t of this._selectedTiles||[])i.set(t,{isSelected:!0,isVisible:!0,state:0});"function"==typeof t?t(r.slice(),(t,r)=>{R(i,t).isVisible=r}):(0,I.O)(r,t,t=>R(i,t),this._lodStrategy);let n=r.filter(t=>i.get(t)?.isVisible),a=n.length!==this._visibleTiles.length||n.some(t=>!this._state.get(t)?.isVisible);return this._state=i,this._visibleTiles=n,a}_tileOverlapsBounds(t,[r,i,n,a],o){let s=this._getTileBoundingBox(t,o);if("west"in s)return s.west<n&&s.east>r&&s.south<a&&s.north>i;let l=Math.min(s.top,s.bottom),u=Math.max(s.top,s.bottom);return s.left<n&&s.right>r&&l<a&&u>i}_getTileBoundingBox(t,r){let{bbox:i}=t;if("west"in i||!r||T.k.IDENTITY.equals(r))return i;let[n,a,o,s]=(0,M.Ww)([i.left,i.top,i.right,i.bottom],r);return{left:n,top:a,right:o,bottom:s}}}function R(t,r){let i=t.get(r);return i||(i={isSelected:!1,isVisible:!1,state:0},t.set(r,i)),i}var D=i(818467);function j(t){return t instanceof w.TL||!!(t&&"object"==typeof t&&"getCoverageTiles"in t&&"function"==typeof t.getCoverageTiles&&"getTileRequestPriority"in t&&"function"==typeof t.getTileRequestPriority&&"subscribe"in t&&"function"==typeof t.subscribe)}function $(t){return!!(t&&"object"==typeof t&&"getTileData"in t&&"function"==typeof t.getTileData&&"getMetadata"in t&&"function"==typeof t.getMetadata)}function N(t){return null===t||"string"==typeof t||Array.isArray(t)&&t.every(t=>"string"==typeof t)}let B={type:"object",value:null,validate:(t,r)=>r.optional&&null===t||j(t)||$(t)||N(t),equal:(t,r)=>N(t)&&N(r)?M.cS.equal(t,r):t===r};class G extends L.A{usesNormalizedColors(){return!!this.props._normalizedTileColors}}G.layerName="TileGeoJsonLayer";let W=t=>new G(t),U={TilesetClass:w.TL,data:B,adapter:{type:"object",value:null,optional:!0},dataComparator:B.equal,viewIds:{type:"array",optional:!0,value:null,compare:!0},renderSubLayers:{type:"function",value:W},getTileData:{type:"function",optional:!0,value:null},onViewportLoad:{type:"function",optional:!0,value:null},onTileLoad:{type:"function",value:()=>{}},onTileUnload:{type:"function",value:()=>{}},onTileError:{type:"function",value:t=>console.error(t)},extent:{type:"array",optional:!0,value:null,compare:!0},tileSize:512,maxZoom:null,minZoom:0,maxCacheSize:null,maxCacheByteSize:null,refinementStrategy:w.UK,lodStrategy:"none",zRange:null,maxRequests:6,_preloadTransitionTarget:!1,debounceTime:0,zoomOffset:0,visibleMinZoom:null,visibleMaxZoom:null,_maxNewTilesPerFrame:{type:"number",value:Number.MAX_SAFE_INTEGER,min:1}},H={maxCacheSize:null,maxCacheByteSize:null,maxZoom:null,minZoom:0,tileSize:512,refinementStrategy:w.UK,extent:null,maxRequests:6,debounceTime:0,zoomOffset:0,visibleMinZoom:null,visibleMaxZoom:null};class V extends S.A{constructor(){super(...arguments),this._knownViewports=new Map,this.state=null}initializeState(){this._knownViewports.clear(),this.context.viewport&&this._knownViewports.set(this.context.viewport.id||"default",this.context.viewport),this.state={tileset:null,tilesetViews:new Map,ownsTileset:!1,isLoaded:!1,frameNumbers:new Map,loadedViewIds:new Set,tileLayers:new Map,unsubscribeTilesetEvents:null}}finalizeState(){this.state.tileFrameBudget?.finalize(),this._releaseTileset(this.state.tileset,this.state.ownsTileset)}get isLoaded(){let{tilesetViews:t,tileLayers:r}=this.state;if(!t.size)return!1;for(let i of t.values()){if(!i.isLoaded||this.internalState?.needsUpdate&&i.selectedTiles?.some(t=>null!=t.content&&!r.has(t.id)))return!1;for(let t of i.visibleTiles)if(null!=t.content&&!r.get(t.id)?.every(t=>t.isLoaded))return!1}return!0}getTileLoadingState(t){let r=this.state?.tilesetViews;if(!r?.size||void 0!==t&&!r.has(t))return null;let i=new Set;for(let[n,a]of r)if(void 0===t||n===t){if(!a.selectedTiles)return null;for(let t of a.selectedTiles)i.add(t)}let n={loaded:0,failed:0,pending:0};for(let t of i)t.contentReady?n.loaded++:"failed"===t.contentState?n.failed++:n.pending++;return n}shouldUpdateState({changeFlags:t}){return t.somethingChanged}updateState({changeFlags:t}){this.context.viewport&&this._knownViewports.set(this._getViewportKey(),this.context.viewport);let r=(!this.props.renderSubLayers||this.props.renderSubLayers===W)&&this.usesNormalizedColors();r!==this.state.normalizedTileColors&&(this.state.normalizedTileColors=r,this.state.tileLayers.clear());let i=!!(t.propsOrDataChanged||t.updateTriggersChanged),n=t.dataChanged||t.updateTriggersChanged&&(t.updateTriggersChanged.all||t.updateTriggersChanged.getTileData),{tileset:a,ownsTileset:o}=this.state,s=j(this.props.data)?this.props.data:null;s&&!s.adapter&&s.setOptions({adapter:O});let l=!s,u=this._resolveTileset(a,o,s);if(u!==a||l!==o){this._releaseTileset(a,o),a=u,o=l;let t=u.sourceMetadata?.boundingBox;this.setState({tileset:a,tilesetViews:new Map,ownsTileset:o,tileLayers:new Map,frameNumbers:new Map,loadedViewIds:new Set,unsubscribeTilesetEvents:u.subscribe({onTileLoad:t=>this._getCurrentTilesetLayer()._onTileLoad(t),onTileError:(t,r)=>this._getCurrentTilesetLayer()._onTileError(t,r),onTileUnload:t=>this._getCurrentTilesetLayer()._onTileUnload(t),onUpdate:()=>{let r=this._getCurrentTilesetLayer(),i=u.sourceMetadata?.boundingBox;t!==i&&(t=i,r.state.tileLayers.clear()),r.setNeedsUpdate()},onStatsChange:()=>{if(l)return;let t=this._getCurrentTilesetLayer();for(let r of t.state.tilesetViews.values())if(r.needsReload){t.setNeedsUpdate();break}},onError:t=>this._getCurrentTilesetLayer().raiseError(t,"loading TileSource metadata")})})}else this._updateExistingTileset(i,o,!!n,u);this._updateTileset()}_getCurrentTilesetLayer(){return this.getCurrentLayer()||this}_resolveTileset(t,r,i){return i||(t&&r&&t.adapter===(this.props.adapter??O)?t:new this.props.TilesetClass(this._getTilesetOptions()))}_releaseTileset(t,r){for(let t of(r||this.state.unsubscribeTilesetEvents?.(),this.state.tilesetViews.values()))t.finalize();if(r)try{t?.finalize()}finally{this.state.unsubscribeTilesetEvents?.()}}_updateExistingTileset(t,r,i,n){if(t){if(r&&(n.setOptions(this._getTilesetOptions(),{replace:!0}),i))return void n.reloadAll();this.state.tileLayers.clear()}}_getTilesetOptions(){let{tileSize:t,maxCacheSize:r,maxCacheByteSize:i,refinementStrategy:n,extent:a,maxZoom:o,minZoom:s,maxRequests:l,debounceTime:u,zoomOffset:p,visibleMinZoom:c,visibleMaxZoom:f}=this.props,d=$(this.props.data)?this.props.data:void 0,h={source:d,adapter:this.props.adapter??O,getTileData:d?void 0:this.getTileData.bind(this)};return this._assignTilesetOptionIfExplicit(h,"maxCacheSize",r,H.maxCacheSize),this._assignTilesetOptionIfExplicit(h,"maxCacheByteSize",i,H.maxCacheByteSize),this._assignTilesetOptionIfExplicit(h,"maxZoom",o,H.maxZoom),this._assignTilesetOptionIfExplicit(h,"minZoom",s,H.minZoom),this._assignTilesetOptionIfExplicit(h,"tileSize",t,H.tileSize),this._assignTilesetOptionIfExplicit(h,"refinementStrategy",n,H.refinementStrategy),this._assignTilesetOptionIfExplicit(h,"extent",a,H.extent),this._assignTilesetOptionIfExplicit(h,"maxRequests",l,H.maxRequests),this._assignTilesetOptionIfExplicit(h,"debounceTime",u,H.debounceTime),this._assignTilesetOptionIfExplicit(h,"zoomOffset",p,H.zoomOffset),this._assignTilesetOptionIfExplicit(h,"visibleMinZoom",c,null),this._assignTilesetOptionIfExplicit(h,"visibleMaxZoom",f,null),h}_updateTileset(){let{zRange:t,modelMatrix:r,_preloadTransitionTarget:i}=this.props,{deck:n}=this.context,a=!1,o=(this.context.layerManager?.getViewports()||Array.from(this._knownViewports.values())).filter(t=>this._isViewEnabled(t.id)),s=new Set(o.map(t=>t.id));for(let[t,r]of this.state.tilesetViews)s.has(t)||(r.finalize(),this.state.tilesetViews.delete(t),this.state.frameNumbers.delete(t),this.state.loadedViewIds.delete(t));for(let[s,l]of(this._knownViewports=new Map(o.map(t=>[t.id,t])),this._knownViewports)){this._prunePlaceholderViewportView(s);let o=this._getOrCreateTilesetView(s),u=i?n?._getTransitionTarget(l.id)?.viewport:null,p=o.update(l,{zRange:t,modelMatrix:r,preloadViewport:u,lodStrategy:this.props.lodStrategy}),c=this.state.frameNumbers.get(s)!==p;a||(a=c),o.isLoaded?((c||!this.state.loadedViewIds.has(s))&&this._onViewportLoad(o,l),this.state.loadedViewIds.add(s)):this.state.loadedViewIds.delete(s),c&&this.state.frameNumbers.set(s,p)}a&&this.setState({frameNumbers:new Map(this.state.frameNumbers)}),this.state.isLoaded=this.isLoaded}_onViewportLoad(t,r=this.context.viewport){t.selectedTiles&&this.props.onViewportLoad?.(t.selectedTiles,r)}_onTileLoad(t){this.state.tileLayers.delete(t.id),this.setNeedsUpdate(),this.props.onTileLoad(t)}_onTileError(t,r){this.state.tileLayers.delete(r.id),this.props.onTileError(t,r),this.setNeedsUpdate()}_onTileUnload(t){this.state.tileLayers.delete(t.id),this.props.onTileUnload(t)}getTileData(t){let{data:r,getTileData:i,fetch:n}=this.props,{signal:a}=t;return N(r)?(t.url=(0,M.WE)(r,t),i)?i(t):n&&t.url?n(t.url,{propName:"data",layer:this,signal:a}):null:null}renderSubLayers(t){let{renderSubLayers:r}=this.props;return r===W?W({...t,_normalizedTileColors:this.usesNormalizedColors()}):r(t)}getSubLayerPropsByTile(t,r){return null}getPickingInfo(t){let{sourceLayer:r}=t;if(!r)throw Error("Tile2DLayer picking info requires a source layer.");let i=r.props.tile,n=t.info;return n.picked&&(n.tile=i),n.sourceTile=i,n.sourceTileSubLayer=r,n}_updateAutoHighlight(t){t.sourceTileSubLayer.updateAutoHighlight(t)}_getDeferredTiles(t){var r;let{_maxNewTilesPerFrame:i}=this.props;if(i===Number.MAX_SAFE_INTEGER)return null;let{tileLayers:n,tilesetViews:a}=this.state,o=t.tiles.filter(t=>(t.isSettled||t.content)&&!n.has(t.id)),s=Array.from(a.values()),l=o.filter(t=>!s.some(r=>r.isTileVisible(t)));return((r=this.state).tileFrameBudget??(r.tileFrameBudget=new D.h)).getDeferredTiles(i,o.length-l.length,l,r=>{let i=t.getTileRequestPriority(r);return 1===i?1/0:i},()=>this.getCurrentLayer()?.setNeedsUpdate())}renderLayers(){let{tileset:t,tileLayers:r}=this.state;if(!t)return null;let i=t.sourceMetadata?.boundingBox,n=i?[i[0][0],i[0][1],i[1][0],i[1][1]]:null,a=this._getDeferredTiles(t);return t.tiles.map(t=>{let i=r.get(t.id);if(!t.isSettled&&!t.content||a?.has(t))return i;if(i)i=i.map(r=>{let i=this.getSubLayerPropsByTile(t,r);return i&&Object.keys(i).some(t=>r.props[t]!==i[t])?r.clone(i):r}),r.set(t.id,i);else{let a=this.renderSubLayers({...this.props,...this.getSubLayerProps({id:t.id,updateTriggers:this.props.updateTriggers}),data:t.content,_offset:0,sourceBounds:n,tile:t});i=this._flattenTileLayers(a).map(r=>r.clone({tile:t,...this.getSubLayerPropsByTile(t,r)})),r.set(t.id,i)}return i})}filterSubLayer({layer:t,cullRect:r,viewport:i}){let n=i?.id||this._getViewportKey();if(!this._isViewEnabled(n))return!1;let{tile:a}=t.props,o=this.state.tilesetViews.get(n);return!!o&&o.isTileVisible(a,r,this.props.modelMatrix?new T.k(this.props.modelMatrix):null)}_getViewportKey(){return this.context.viewport?.id||"default"}_isViewEnabled(t){return!this.props.viewIds||this.props.viewIds.includes(t)}_assignTilesetOptionIfExplicit(t,r,i,n){this._isDefaultOptionValue(i,n)||(t[r]=i)}_isDefaultOptionValue(t,r){return Array.isArray(t)||Array.isArray(r)?Array.isArray(t)&&Array.isArray(r)&&t.length===r.length&&t.every((t,i)=>t===r[i]):t===r}_prunePlaceholderViewportView(t){let r="DEFAULT-INITIAL-VIEWPORT";if(t!==r){let t=this.state.tilesetViews.get(r);t&&(t.finalize(),this.state.tilesetViews.delete(r),this.state.frameNumbers.delete(r),this.state.loadedViewIds.delete(r))}}_getOrCreateTilesetView(t){let r=this.state.tilesetViews.get(t);if(!r){let i=this.state.tileset;if(!i)throw Error("Tile2DLayer tileset was not initialized.");r=new F(i),this.state.tilesetViews.set(t,r)}return r}activateViewport(t){let r=t.id||"default";if(this._isViewEnabled(r)){let i=this._knownViewports.get(r);this._knownViewports.set(r,t),i&&t.equals(i)||this.setNeedsUpdate()}super.activateViewport(t)}_flattenTileLayers(t){return(0,P.B)(t,Boolean)}}V.defaultProps=U,V.layerName="Tile2DLayer";var Z=i(852337),q=i(300995),K=i(928193),J=i(782678),Y=i(563744),X=i(367179),Q=i(603459),ee={$version:8,$root:{version:{required:!0,type:"enum",values:[8]},name:{type:"string"},metadata:{type:"*"},center:{type:"array",value:"number",length:2},centerAltitude:{type:"number"},zoom:{type:"number"},bearing:{type:"number",default:0,period:360,units:"degrees"},pitch:{type:"number",default:0,units:"degrees"},roll:{type:"number",default:0,units:"degrees"},state:{type:"state",default:{}},light:{type:"light"},sky:{type:"sky"},projection:{type:"projection"},terrain:{type:"terrain"},sources:{required:!0,type:"sources"},sprite:{type:"sprite"},glyphs:{type:"string"},"font-faces":{type:"fontFaces"},transition:{type:"transition"},layers:{required:!0,type:"array",value:"layer"}},sources:{"*":{type:"source"}},source:["source_vector","source_raster","source_raster_dem","source_geojson","source_video","source_image"],source_vector:{type:{required:!0,type:"enum",values:{vector:{}}},url:{type:"string"},tiles:{type:"array",value:"string"},bounds:{type:"array",value:"number",length:4,default:[-180,-85.051129,180,85.051129]},scheme:{type:"enum",values:{xyz:{},tms:{}},default:"xyz"},minzoom:{type:"number",default:0},maxzoom:{type:"number",default:22},attribution:{type:"string"},promoteId:{type:"promoteId"},volatile:{type:"boolean",default:!1},encoding:{type:"enum",values:{mvt:{},mlt:{}},default:"mvt"},"*":{type:"*"}},source_raster:{type:{required:!0,type:"enum",values:{raster:{}}},url:{type:"string"},tiles:{type:"array",value:"string"},bounds:{type:"array",value:"number",length:4,default:[-180,-85.051129,180,85.051129]},minzoom:{type:"number",default:0},maxzoom:{type:"number",default:22},tileSize:{type:"number",default:512,units:"pixels"},scheme:{type:"enum",values:{xyz:{},tms:{}},default:"xyz"},attribution:{type:"string"},volatile:{type:"boolean",default:!1},"*":{type:"*"}},source_raster_dem:{type:{required:!0,type:"enum",values:{"raster-dem":{}}},url:{type:"string"},tiles:{type:"array",value:"string"},bounds:{type:"array",value:"number",length:4,default:[-180,-85.051129,180,85.051129]},minzoom:{type:"number",default:0},maxzoom:{type:"number",default:22},tileSize:{type:"number",default:512,units:"pixels"},attribution:{type:"string"},encoding:{type:"enum",values:{terrarium:{},mapbox:{},custom:{}},default:"mapbox"},redFactor:{type:"number",default:1},blueFactor:{type:"number",default:1},greenFactor:{type:"number",default:1},baseShift:{type:"number",default:0},volatile:{type:"boolean",default:!1},"*":{type:"*"}},source_geojson:{type:{required:!0,type:"enum",values:{geojson:{}}},data:{required:!0,type:"*"},maxzoom:{type:"number",default:18},attribution:{type:"string"},buffer:{type:"number",default:128,maximum:512,minimum:0},filter:{type:"filter"},tolerance:{type:"number",default:.375},cluster:{type:"boolean",default:!1},clusterRadius:{type:"number",default:50,minimum:0},clusterMaxZoom:{type:"number"},clusterMinPoints:{type:"number"},clusterProperties:{type:"*"},lineMetrics:{type:"boolean",default:!1},generateId:{type:"boolean",default:!1},promoteId:{type:"promoteId"}},source_video:{type:{required:!0,type:"enum",values:{video:{}}},urls:{required:!0,type:"array",value:"string"},coordinates:{required:!0,type:"array",length:4,value:{type:"array",length:2,value:"number"}}},source_image:{type:{required:!0,type:"enum",values:{image:{}}},url:{required:!0,type:"string"},coordinates:{required:!0,type:"array",length:4,value:{type:"array",length:2,value:"number"}}},layer:{id:{type:"string",required:!0},type:{type:"enum",values:{fill:{},line:{},symbol:{},circle:{},heatmap:{},"fill-extrusion":{},raster:{},hillshade:{},"color-relief":{},background:{}},required:!0},metadata:{type:"*"},source:{type:"string"},"source-layer":{type:"string"},minzoom:{type:"number",minimum:0,maximum:24},maxzoom:{type:"number",minimum:0,maximum:24},filter:{type:"filter"},layout:{type:"layout"},paint:{type:"paint"}},layout:["layout_fill","layout_line","layout_circle","layout_heatmap","layout_fill-extrusion","layout_symbol","layout_raster","layout_hillshade","layout_color-relief","layout_background"],layout_background:{visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_fill:{"fill-sort-key":{type:"number",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_circle:{"circle-sort-key":{type:"number",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_heatmap:{visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},"layout_fill-extrusion":{visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_line:{"line-cap":{type:"enum",values:{butt:{},round:{},square:{}},default:"butt",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"line-join":{type:"enum",values:{bevel:{},round:{},miter:{}},default:"miter",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"line-miter-limit":{type:"number",default:2,requires:[{"line-join":"miter"}],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"line-round-limit":{type:"number",default:1.05,requires:[{"line-join":"round"}],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"line-sort-key":{type:"number",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_symbol:{"symbol-placement":{type:"enum",values:{point:{},line:{},"line-center":{}},default:"point",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"symbol-spacing":{type:"number",default:250,minimum:1,units:"pixels",requires:[{"symbol-placement":"line"}],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"symbol-avoid-edges":{type:"boolean",default:!1,expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"symbol-sort-key":{type:"number",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"symbol-z-order":{type:"enum",values:{auto:{},"viewport-y":{},source:{}},default:"auto",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-allow-overlap":{type:"boolean",default:!1,requires:["icon-image",{"!":"icon-overlap"}],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-overlap":{type:"enum",values:{never:{},always:{},cooperative:{}},requires:["icon-image"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-ignore-placement":{type:"boolean",default:!1,requires:["icon-image"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-optional":{type:"boolean",default:!1,requires:["icon-image","text-field"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-rotation-alignment":{type:"enum",values:{map:{},viewport:{},auto:{}},default:"auto",requires:["icon-image"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-size":{type:"number",default:1,minimum:0,units:"factor of the original icon size",requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"icon-text-fit":{type:"enum",values:{none:{},width:{},height:{},both:{}},default:"none",requires:["icon-image","text-field"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-text-fit-padding":{type:"array",value:"number",length:4,default:[0,0,0,0],units:"pixels",requires:["icon-image","text-field",{"icon-text-fit":["both","width","height"]}],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"icon-image":{type:"resolvedImage",tokens:!0,expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"icon-rotate":{type:"number",default:0,period:360,units:"degrees",requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"icon-padding":{type:"padding",default:[2],units:"pixels",requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"icon-keep-upright":{type:"boolean",default:!1,requires:["icon-image",{"icon-rotation-alignment":"map"},{"symbol-placement":["line","line-center"]}],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"icon-offset":{type:"array",value:"number",length:2,default:[0,0],requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"icon-anchor":{type:"enum",values:{center:{},left:{},right:{},top:{},bottom:{},"top-left":{},"top-right":{},"bottom-left":{},"bottom-right":{}},default:"center",requires:["icon-image"],expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"icon-pitch-alignment":{type:"enum",values:{map:{},viewport:{},auto:{}},default:"auto",requires:["icon-image"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-pitch-alignment":{type:"enum",values:{map:{},viewport:{},auto:{}},default:"auto",requires:["text-field"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-rotation-alignment":{type:"enum",values:{map:{},viewport:{},"viewport-glyph":{},auto:{}},default:"auto",requires:["text-field"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-field":{type:"formatted",default:"",tokens:!0,expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-font":{type:"array",value:"string",default:["Open Sans Regular","Arial Unicode MS Regular"],requires:["text-field"],expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-size":{type:"number",default:16,minimum:0,units:"pixels",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-max-width":{type:"number",default:10,minimum:0,units:"ems",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-line-height":{type:"number",default:1.2,units:"ems",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"text-letter-spacing":{type:"number",default:0,units:"ems",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-justify":{type:"enum",values:{auto:{},left:{},center:{},right:{}},default:"center",requires:["text-field"],expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-radial-offset":{type:"number",units:"ems",default:0,requires:["text-field"],"property-type":"data-driven",expression:{interpolated:!0,parameters:["zoom","feature"]}},"text-variable-anchor":{type:"array",value:"enum",values:{center:{},left:{},right:{},top:{},bottom:{},"top-left":{},"top-right":{},"bottom-left":{},"bottom-right":{}},requires:["text-field",{"symbol-placement":["point"]}],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-variable-anchor-offset":{type:"variableAnchorOffsetCollection",requires:["text-field",{"symbol-placement":["point"]}],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-anchor":{type:"enum",values:{center:{},left:{},right:{},top:{},bottom:{},"top-left":{},"top-right":{},"bottom-left":{},"bottom-right":{}},default:"center",requires:["text-field",{"!":"text-variable-anchor"}],expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-max-angle":{type:"number",default:45,units:"degrees",requires:["text-field",{"symbol-placement":["line","line-center"]}],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"text-writing-mode":{type:"array",value:"enum",values:{horizontal:{},vertical:{}},requires:["text-field",{"symbol-placement":["point"]}],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-rotate":{type:"number",default:0,period:360,units:"degrees",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-padding":{type:"number",default:2,minimum:0,units:"pixels",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"text-keep-upright":{type:"boolean",default:!0,requires:["text-field",{"text-rotation-alignment":"map"},{"symbol-placement":["line","line-center"]}],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-transform":{type:"enum",values:{none:{},uppercase:{},lowercase:{}},default:"none",requires:["text-field"],expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-offset":{type:"array",value:"number",units:"ems",length:2,default:[0,0],requires:["text-field",{"!":"text-radial-offset"}],expression:{interpolated:!0,parameters:["zoom","feature"]},"property-type":"data-driven"},"text-allow-overlap":{type:"boolean",default:!1,requires:["text-field",{"!":"text-overlap"}],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-overlap":{type:"enum",values:{never:{},always:{},cooperative:{}},requires:["text-field"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-ignore-placement":{type:"boolean",default:!1,requires:["text-field"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-optional":{type:"boolean",default:!1,requires:["text-field","icon-image"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_raster:{visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},layout_hillshade:{visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},"layout_color-relief":{visibility:{type:"enum",values:{visible:{},none:{}},default:"visible",expression:{interpolated:!1,parameters:["global-state"]},"property-type":"data-constant"}},filter:{type:"boolean",expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"data-driven"},filter_operator:{type:"enum",values:{"==":{},"!=":{},">":{},">=":{},"<":{},"<=":{},in:{},"!in":{},all:{},any:{},none:{},has:{},"!has":{}}},geometry_type:{type:"enum",values:{Point:{},LineString:{},Polygon:{}}},function:{expression:{type:"expression"},stops:{type:"array",value:"function_stop"},base:{type:"number",default:1,minimum:0},property:{type:"string",default:"$zoom"},type:{type:"enum",values:{identity:{},exponential:{},interval:{},categorical:{}},default:"exponential"},colorSpace:{type:"enum",values:{rgb:{},lab:{},hcl:{}},default:"rgb"},default:{type:"*",required:!1}},function_stop:{type:"array",minimum:0,maximum:24,value:["number","color"],length:2},expression:{type:"array",value:"expression_name",minimum:1},light:{anchor:{type:"enum",default:"viewport",values:{map:{},viewport:{}},"property-type":"data-constant",transition:!1,expression:{interpolated:!1,parameters:["zoom"]}},position:{type:"array",default:[1.15,210,30],length:3,value:"number","property-type":"data-constant",transition:!0,expression:{interpolated:!0,parameters:["zoom"]}},color:{type:"color","property-type":"data-constant",default:"#ffffff",expression:{interpolated:!0,parameters:["zoom"]},transition:!0},intensity:{type:"number","property-type":"data-constant",default:.5,minimum:0,maximum:1,expression:{interpolated:!0,parameters:["zoom"]},transition:!0}},sky:{"sky-color":{type:"color","property-type":"data-constant",default:"#88C6FC",expression:{interpolated:!0,parameters:["zoom"]},transition:!0},"horizon-color":{type:"color","property-type":"data-constant",default:"#ffffff",expression:{interpolated:!0,parameters:["zoom"]},transition:!0},"fog-color":{type:"color","property-type":"data-constant",default:"#ffffff",expression:{interpolated:!0,parameters:["zoom"]},transition:!0},"fog-ground-blend":{type:"number","property-type":"data-constant",default:.5,minimum:0,maximum:1,expression:{interpolated:!0,parameters:["zoom"]},transition:!0},"horizon-fog-blend":{type:"number","property-type":"data-constant",default:.8,minimum:0,maximum:1,expression:{interpolated:!0,parameters:["zoom"]},transition:!0},"sky-horizon-blend":{type:"number","property-type":"data-constant",default:.8,minimum:0,maximum:1,expression:{interpolated:!0,parameters:["zoom"]},transition:!0},"atmosphere-blend":{type:"number","property-type":"data-constant",default:.8,minimum:0,maximum:1,expression:{interpolated:!0,parameters:["zoom"]},transition:!0}},terrain:{source:{type:"string",required:!0},exaggeration:{type:"number",minimum:0,default:1}},projection:{type:{type:"projectionDefinition",default:"mercator","property-type":"data-constant",transition:!1,expression:{interpolated:!0,parameters:["zoom"]}}},paint:["paint_fill","paint_line","paint_circle","paint_heatmap","paint_fill-extrusion","paint_symbol","paint_raster","paint_hillshade","paint_color-relief","paint_background"],paint_fill:{"fill-antialias":{type:"boolean",default:!0,expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"fill-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"fill-layer-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"fill-color":{type:"color",default:"#000000",transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"fill-outline-color":{type:"color",transition:!0,requires:[{"!":"fill-pattern"},{"fill-antialias":!0}],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"fill-translate":{type:"array",value:"number",length:2,default:[0,0],transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"fill-translate-anchor":{type:"enum",values:{map:{},viewport:{}},default:"map",requires:["fill-translate"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"fill-pattern":{type:"resolvedImage",transition:!0,expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"cross-faded-data-driven"}},"paint_fill-extrusion":{"fill-extrusion-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"fill-extrusion-color":{type:"color",default:"#000000",transition:!0,requires:[{"!":"fill-extrusion-pattern"}],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"fill-extrusion-translate":{type:"array",value:"number",length:2,default:[0,0],transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"fill-extrusion-translate-anchor":{type:"enum",values:{map:{},viewport:{}},default:"map",requires:["fill-extrusion-translate"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"fill-extrusion-pattern":{type:"resolvedImage",transition:!0,expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"cross-faded-data-driven"},"fill-extrusion-height":{type:"number",default:0,minimum:0,units:"meters",transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"fill-extrusion-base":{type:"number",default:0,minimum:0,units:"meters",transition:!0,requires:["fill-extrusion-height"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"fill-extrusion-vertical-gradient":{type:"boolean",default:!0,transition:!1,expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"}},paint_line:{"line-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"line-layer-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"line-color":{type:"color",default:"#000000",transition:!0,requires:[{"!":"line-pattern"}],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"line-translate":{type:"array",value:"number",length:2,default:[0,0],transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"line-translate-anchor":{type:"enum",values:{map:{},viewport:{}},default:"map",requires:["line-translate"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"line-width":{type:"number",default:1,minimum:0,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"line-gap-width":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"line-offset":{type:"number",default:0,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"line-blur":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"line-dasharray":{type:"array",value:"number",minimum:0,transition:!0,units:"line widths",requires:[{"!":"line-pattern"}],expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"cross-faded-data-driven"},"line-pattern":{type:"resolvedImage",transition:!0,expression:{interpolated:!1,parameters:["zoom","feature"]},"property-type":"cross-faded-data-driven"},"line-gradient":{type:"color",transition:!1,requires:[{"!":"line-dasharray"},{"!":"line-pattern"},{source:"geojson",has:{lineMetrics:!0}}],expression:{interpolated:!0,parameters:["line-progress"]},"property-type":"color-ramp"}},paint_circle:{"circle-radius":{type:"number",default:5,minimum:0,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"circle-color":{type:"color",default:"#000000",transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"circle-blur":{type:"number",default:0,transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"circle-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"circle-translate":{type:"array",value:"number",length:2,default:[0,0],transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"circle-translate-anchor":{type:"enum",values:{map:{},viewport:{}},default:"map",requires:["circle-translate"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"circle-pitch-scale":{type:"enum",values:{map:{},viewport:{}},default:"map",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"circle-pitch-alignment":{type:"enum",values:{map:{},viewport:{}},default:"viewport",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"circle-stroke-width":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"circle-stroke-color":{type:"color",default:"#000000",transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"circle-stroke-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"}},paint_heatmap:{"heatmap-radius":{type:"number",default:30,minimum:1,transition:!0,units:"pixels",expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"heatmap-weight":{type:"number",default:1,minimum:0,transition:!1,expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"heatmap-intensity":{type:"number",default:1,minimum:0,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"heatmap-color":{type:"color",default:["interpolate",["linear"],["heatmap-density"],0,"rgba(0, 0, 255, 0)",.1,"royalblue",.3,"cyan",.5,"lime",.7,"yellow",1,"red"],transition:!1,expression:{interpolated:!0,parameters:["heatmap-density"]},"property-type":"color-ramp"},"heatmap-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"}},paint_symbol:{"icon-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"icon-color":{type:"color",default:"#000000",transition:!0,requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"icon-halo-color":{type:"color",default:"rgba(0, 0, 0, 0)",transition:!0,requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"icon-halo-width":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"icon-halo-blur":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"icon-translate":{type:"array",value:"number",length:2,default:[0,0],transition:!0,units:"pixels",requires:["icon-image"],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"icon-translate-anchor":{type:"enum",values:{map:{},viewport:{}},default:"map",requires:["icon-image","icon-translate"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"text-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"text-color":{type:"color",default:"#000000",transition:!0,overridable:!0,requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"text-halo-color":{type:"color",default:"rgba(0, 0, 0, 0)",transition:!0,requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"text-halo-width":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"text-halo-blur":{type:"number",default:0,minimum:0,transition:!0,units:"pixels",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom","feature","feature-state"]},"property-type":"data-driven"},"text-translate":{type:"array",value:"number",length:2,default:[0,0],transition:!0,units:"pixels",requires:["text-field"],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"text-translate-anchor":{type:"enum",values:{map:{},viewport:{}},default:"map",requires:["text-field","text-translate"],expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"}},paint_raster:{"raster-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"raster-hue-rotate":{type:"number",default:0,period:360,transition:!0,units:"degrees",expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"raster-brightness-min":{type:"number",default:0,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"raster-brightness-max":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"raster-saturation":{type:"number",default:0,minimum:-1,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"raster-contrast":{type:"number",default:0,minimum:-1,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},resampling:{type:"enum",values:{linear:{},nearest:{}},default:"linear",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"raster-resampling":{type:"enum",values:{linear:{},nearest:{}},default:"linear",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"raster-fade-duration":{type:"number",default:300,minimum:0,transition:!1,units:"milliseconds",expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"}},paint_hillshade:{"hillshade-illumination-direction":{type:"numberArray",default:335,minimum:0,maximum:359,transition:!1,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-illumination-altitude":{type:"numberArray",default:45,minimum:0,maximum:90,transition:!1,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-illumination-anchor":{type:"enum",values:{map:{},viewport:{}},default:"viewport",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-exaggeration":{type:"number",default:.5,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-shadow-color":{type:"colorArray",default:"#000000",transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-highlight-color":{type:"colorArray",default:"#FFFFFF",transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-accent-color":{type:"color",default:"#000000",transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"hillshade-method":{type:"enum",values:{standard:{},basic:{},combined:{},igor:{},multidirectional:{}},default:"standard",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"},resampling:{type:"enum",values:{linear:{},nearest:{}},default:"linear",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"}},"paint_color-relief":{"color-relief-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"color-relief-color":{type:"color",transition:!1,expression:{interpolated:!0,parameters:["elevation"]},"property-type":"color-ramp"},resampling:{type:"enum",values:{linear:{},nearest:{}},default:"linear",expression:{interpolated:!1,parameters:["zoom"]},"property-type":"data-constant"}},paint_background:{"background-color":{type:"color",default:"#000000",transition:!0,requires:[{"!":"background-pattern"}],expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"},"background-pattern":{type:"resolvedImage",transition:!0,expression:{interpolated:!1,parameters:["zoom"]},"property-type":"cross-faded"},"background-opacity":{type:"number",default:1,minimum:0,maximum:1,transition:!0,expression:{interpolated:!0,parameters:["zoom"]},"property-type":"data-constant"}},transition:{duration:{type:"number",default:300,minimum:0,units:"milliseconds"},delay:{type:"number",default:0,minimum:0,units:"milliseconds"}},"property-type":{"data-driven":{type:"property-type"},"cross-faded":{type:"property-type"},"cross-faded-data-driven":{type:"property-type"},"color-ramp":{type:"property-type"},"data-constant":{type:"property-type"},constant:{type:"property-type"}},promoteId:{"*":{type:"string"}},interpolation:{type:"array",value:"interpolation_name",minimum:1},interpolation_name:{type:"enum",values:{linear:{syntax:{overloads:[{parameters:[],"output-type":"interpolation"}],parameters:[]}},exponential:{syntax:{overloads:[{parameters:["base"],"output-type":"interpolation"}],parameters:[{name:"base",type:"number literal"}]}},"cubic-bezier":{syntax:{overloads:[{parameters:["x1","y1","x2","y2"],"output-type":"interpolation"}],parameters:[{name:"x1",type:"number literal"},{name:"y1",type:"number literal"},{name:"x2",type:"number literal"},{name:"y2",type:"number literal"}]}}}}};let et=["type","source","source-layer","minzoom","maxzoom","filter","layout"];function er(t){t=t.slice();let r=Object.create(null);for(let i=0;i<t.length;i++)r[t[i].id]=t[i];for(let i=0;i<t.length;i++)"ref"in t[i]&&(t[i]=function(t,r){let i={};for(let r in t)"ref"!==r&&(i[r]=t[r]);return et.forEach(t=>{t in r&&(i[t]=r[t])}),i}(t[i],r[t[i].ref]));return t}function ei(t,r){if(Array.isArray(t)){if(!Array.isArray(r)||t.length!==r.length)return!1;for(let i=0;i<t.length;i++)if(!ei(t[i],r[i]))return!1;return!0}if("object"==typeof t&&null!==t&&null!==r){if("object"!=typeof r||Object.keys(t).length!==Object.keys(r).length)return!1;for(let i in t)if(!ei(t[i],r[i]))return!1;return!0}return t===r}function en(t,r){t.push(r)}function ea(t,r,i){en(i,{command:"addSource",args:[t,r[t]]})}function eo(t,r,i){en(r,{command:"removeSource",args:[t]}),i[t]=!0}function es(t,r,i,n,a,o){for(let s in r=r||{},t=t||{})Object.prototype.hasOwnProperty.call(t,s)&&(ei(t[s],r[s])||i.push({command:o,args:[n,s,r[s],a]}));for(let s in r)!(!Object.prototype.hasOwnProperty.call(r,s)||Object.prototype.hasOwnProperty.call(t,s))&&(ei(t[s],r[s])||i.push({command:o,args:[n,s,r[s],a]}))}function el(t){return t.id}function eu(t,r){return t[r.id]=r,t}var ep=class{constructor(t,r,i,n){this.message=(t?`${t}: `:"")+i,n&&(this.identifier=n),null!=r&&r.__line__&&(this.line=r.__line__)}};function ec(t,...r){for(let i of r)for(let r in i)t[r]=i[r];return t}var ef=class extends Error{constructor(t,r){super(r),this.message=r,this.key=t}},ed=class t{constructor(t,r=[]){for(let[i,n]of(this.parent=t,this.bindings={},r))this.bindings[i]=n}concat(r){return new t(this,r)}get(t){if(this.bindings[t])return this.bindings[t];if(this.parent)return this.parent.get(t);throw Error(`${t} not found in scope.`)}has(t){return!!this.bindings[t]||!!this.parent&&this.parent.has(t)}};let eh={kind:"null"},eg={kind:"number"},em={kind:"string"},ey={kind:"boolean"},ev={kind:"color"},eb={kind:"projectionDefinition"},ex={kind:"object"},ew={kind:"value"},e_={kind:"collator"},eS={kind:"formatted"},eP={kind:"padding"},eL={kind:"colorArray"},eT={kind:"numberArray"},eM={kind:"resolvedImage"},eA={kind:"variableAnchorOffsetCollection"};function ez(t,r){return{kind:"array",itemType:t,N:r}}function eC(t){if("array"!==t.kind)return t.kind;{let r=eC(t.itemType);return"number"==typeof t.N?`array<${r}, ${t.N}>`:"value"===t.itemType.kind?"array":`array<${r}>`}}let ek=[eh,eg,em,ey,ev,eb,eS,ex,ez(ew),eP,eT,eL,eM,eA];function eO(t,r){if("error"===r.kind)return null;if("array"===t.kind){if("array"===r.kind&&(0===r.N&&"value"===r.itemType.kind||!eO(t.itemType,r.itemType))&&("number"!=typeof t.N||t.N===r.N))return null}else if(t.kind===r.kind)return null;else if("value"===t.kind){for(let t of ek)if(!eO(t,r))return null}return`Expected ${eC(t)} but found ${eC(r)} instead.`}function eE(t,r){return r.some(r=>r.kind===t.kind)}function eI(t,r){return r.some(r=>"null"===r?null===t:"array"===r?Array.isArray(t):"object"===r?t&&!Array.isArray(t)&&"object"==typeof t:r===typeof t)}function eF(t,r){return"array"===t.kind&&"array"===r.kind?t.itemType.kind===r.itemType.kind&&"number"==typeof t.N:t.kind===r.kind}let eR=4/29,eD=6/29,ej=6/29*3*(6/29),e$=6/29*(6/29)*(6/29),eN=Math.PI/180,eB=180/Math.PI;function eG(t){return(t%=360)<0&&(t+=360),t}function eW([t,r,i,n]){let a,o;t=eU(t);let s=eH((.2225045*t+.7168786*(r=eU(r))+.0606169*(i=eU(i)))/1);t===r&&r===i?a=o=s:(a=eH((.4360747*t+.3850649*r+.1430804*i)/.96422),o=eH((.0139322*t+.0971045*r+.7141733*i)/.82521));let l=116*s-16;return[l<0?0:l,500*(a-s),200*(s-o),n]}function eU(t){return t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4)}function eH(t){return t>e$?Math.pow(t,1/3):t/ej+eR}function eV([t,r,i,n]){let a=(t+16)/116,o=isNaN(r)?a:a+r/500,s=isNaN(i)?a:a-i/200;return a=+eq(a),[eZ(3.1338561*(o=.96422*eq(o))-1.6168667*a-.4906146*(s=.82521*eq(s))),eZ(-.9787684*o+1.9161415*a+.033454*s),eZ(.0719453*o-.2289914*a+1.4052427*s),n]}function eZ(t){return(t=t<=.00304?12.92*t:1.055*Math.pow(t,1/2.4)-.055)<0?0:t>1?1:t}function eq(t){return t>eD?t*t*t:ej*(t-eR)}let eK=Object.hasOwn||function(t,r){return Object.prototype.hasOwnProperty.call(t,r)};function eJ(t,r){return eK(t,r)?t[r]:void 0}function eY(t){return parseInt(t.padEnd(2,t),16)/255}function eX(t,r){return eQ(r?t/100:t,0,1)}function eQ(t,r,i){return Math.min(Math.max(r,t),i)}function e0(t){return!t.some(Number.isNaN)}let e1={aliceblue:[240,248,255],antiquewhite:[250,235,215],aqua:[0,255,255],aquamarine:[127,255,212],azure:[240,255,255],beige:[245,245,220],bisque:[255,228,196],black:[0,0,0],blanchedalmond:[255,235,205],blue:[0,0,255],blueviolet:[138,43,226],brown:[165,42,42],burlywood:[222,184,135],cadetblue:[95,158,160],chartreuse:[127,255,0],chocolate:[210,105,30],coral:[255,127,80],cornflowerblue:[100,149,237],cornsilk:[255,248,220],crimson:[220,20,60],cyan:[0,255,255],darkblue:[0,0,139],darkcyan:[0,139,139],darkgoldenrod:[184,134,11],darkgray:[169,169,169],darkgreen:[0,100,0],darkgrey:[169,169,169],darkkhaki:[189,183,107],darkmagenta:[139,0,139],darkolivegreen:[85,107,47],darkorange:[255,140,0],darkorchid:[153,50,204],darkred:[139,0,0],darksalmon:[233,150,122],darkseagreen:[143,188,143],darkslateblue:[72,61,139],darkslategray:[47,79,79],darkslategrey:[47,79,79],darkturquoise:[0,206,209],darkviolet:[148,0,211],deeppink:[255,20,147],deepskyblue:[0,191,255],dimgray:[105,105,105],dimgrey:[105,105,105],dodgerblue:[30,144,255],firebrick:[178,34,34],floralwhite:[255,250,240],forestgreen:[34,139,34],fuchsia:[255,0,255],gainsboro:[220,220,220],ghostwhite:[248,248,255],gold:[255,215,0],goldenrod:[218,165,32],gray:[128,128,128],green:[0,128,0],greenyellow:[173,255,47],grey:[128,128,128],honeydew:[240,255,240],hotpink:[255,105,180],indianred:[205,92,92],indigo:[75,0,130],ivory:[255,255,240],khaki:[240,230,140],lavender:[230,230,250],lavenderblush:[255,240,245],lawngreen:[124,252,0],lemonchiffon:[255,250,205],lightblue:[173,216,230],lightcoral:[240,128,128],lightcyan:[224,255,255],lightgoldenrodyellow:[250,250,210],lightgray:[211,211,211],lightgreen:[144,238,144],lightgrey:[211,211,211],lightpink:[255,182,193],lightsalmon:[255,160,122],lightseagreen:[32,178,170],lightskyblue:[135,206,250],lightslategray:[119,136,153],lightslategrey:[119,136,153],lightsteelblue:[176,196,222],lightyellow:[255,255,224],lime:[0,255,0],limegreen:[50,205,50],linen:[250,240,230],magenta:[255,0,255],maroon:[128,0,0],mediumaquamarine:[102,205,170],mediumblue:[0,0,205],mediumorchid:[186,85,211],mediumpurple:[147,112,219],mediumseagreen:[60,179,113],mediumslateblue:[123,104,238],mediumspringgreen:[0,250,154],mediumturquoise:[72,209,204],mediumvioletred:[199,21,133],midnightblue:[25,25,112],mintcream:[245,255,250],mistyrose:[255,228,225],moccasin:[255,228,181],navajowhite:[255,222,173],navy:[0,0,128],oldlace:[253,245,230],olive:[128,128,0],olivedrab:[107,142,35],orange:[255,165,0],orangered:[255,69,0],orchid:[218,112,214],palegoldenrod:[238,232,170],palegreen:[152,251,152],paleturquoise:[175,238,238],palevioletred:[219,112,147],papayawhip:[255,239,213],peachpuff:[255,218,185],peru:[205,133,63],pink:[255,192,203],plum:[221,160,221],powderblue:[176,224,230],purple:[128,0,128],rebeccapurple:[102,51,153],red:[255,0,0],rosybrown:[188,143,143],royalblue:[65,105,225],saddlebrown:[139,69,19],salmon:[250,128,114],sandybrown:[244,164,96],seagreen:[46,139,87],seashell:[255,245,238],sienna:[160,82,45],silver:[192,192,192],skyblue:[135,206,235],slateblue:[106,90,205],slategray:[112,128,144],slategrey:[112,128,144],snow:[255,250,250],springgreen:[0,255,127],steelblue:[70,130,180],tan:[210,180,140],teal:[0,128,128],thistle:[216,191,216],tomato:[255,99,71],turquoise:[64,224,208],violet:[238,130,238],wheat:[245,222,179],white:[255,255,255],whitesmoke:[245,245,245],yellow:[255,255,0],yellowgreen:[154,205,50]};function e2(t,r,i){return t.map((t,n)=>t+i*(r[n]-t))}var e3=class t{constructor(t,r,i,n=1,a=!0){this.r=t,this.g=r,this.b=i,this.a=n,!a&&(this.r*=n,this.g*=n,this.b*=n,n||this.overwriteGetter("rgb",[t,r,i,n]))}static{this.black=new t(0,0,0,1)}static{this.white=new t(1,1,1,1)}static{this.transparent=new t(0,0,0,0)}static{this.red=new t(1,0,0,1)}static parse(r){if(r instanceof t)return r;if("string"!=typeof r)return;let i=function(t){if("transparent"===(t=t.toLowerCase().trim()))return[0,0,0,0];let r=eJ(e1,t);if(r){let[t,i,n]=r;return[t/255,i/255,n/255,1]}if(t.startsWith("#")&&/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(t)){let r=t.length<6?1:2,i=1;return[eY(t.slice(i,i+=r)),eY(t.slice(i,i+=r)),eY(t.slice(i,i+=r)),eY(t.slice(i,i+r)||"ff")]}if(t.startsWith("rgb")){let r=t.match(/^rgba?\(\s*([\de.+-]+)(%)?(?:\s+|\s*(,)\s*)([\de.+-]+)(%)?(?:\s+|\s*(,)\s*)([\de.+-]+)(%)?(?:\s*([,\/])\s*([\de.+-]+)(%)?)?\s*\)$/);if(r){let[t,i,n,a,o,s,l,u,p,c,f,d]=r,h=[a||" ",l||" ",c].join("");if("  "===h||"  /"===h||",,"===h||",,,"===h){let t=[n,s,p].join(""),r="%%%"===t?100:255*(""===t);if(r){let t=[eQ(i/r,0,1),eQ(o/r,0,1),eQ(u/r,0,1),f?eX(+f,d):1];if(e0(t))return t}}return}}let i=t.match(/^hsla?\(\s*([\de.+-]+)(?:deg)?(?:\s+|\s*(,)\s*)([\de.+-]+)%(?:\s+|\s*(,)\s*)([\de.+-]+)%(?:\s*([,\/])\s*([\de.+-]+)(%)?)?\s*\)$/);if(i){let[t,r,n,a,o,s,l,u,p]=i,c=[n||" ",o||" ",l].join("");if("  "===c||"  /"===c||",,"===c||",,,"===c){let t=[+r,eQ(+a,0,100),eQ(+s,0,100),u?eX(+u,p):1];if(e0(t))return function([t,r,i,n]){function a(n){let a=(n+t/30)%12,o=r*Math.min(i,1-i);return i-o*Math.max(-1,Math.min(a-3,9-a,1))}return t=eG(t),r/=100,i/=100,[a(0),a(8),a(4),n]}(t)}}}(r);if(i)return new t(...i,!1)}get rgb(){let{r:t,g:r,b:i,a:n}=this,a=n||1/0;return this.overwriteGetter("rgb",[t/a,r/a,i/a,n])}get hcl(){return this.overwriteGetter("hcl",function(t){let[r,i,n,a]=eW(t),o=Math.sqrt(i*i+n*n);return[Math.round(1e4*o)?eG(Math.atan2(n,i)*eB):NaN,o,r,a]}(this.rgb))}get lab(){return this.overwriteGetter("lab",eW(this.rgb))}overwriteGetter(t,r){return Object.defineProperty(this,t,{value:r}),r}toString(){let[t,r,i,n]=this.rgb;return`rgba(${[t,r,i].map(t=>Math.round(255*t)).join(",")},${n})`}static interpolate(r,i,n,a="rgb"){switch(a){case"rgb":{let[a,o,s,l]=e2(r.rgb,i.rgb,n);return new t(a,o,s,l,!1)}case"hcl":{let a,o,[s,l,u,p]=r.hcl,[c,f,d,h]=i.hcl;if(isNaN(s)||isNaN(c))isNaN(s)?isNaN(c)?a=NaN:(a=c,(1===u||0===u)&&(o=f)):(a=s,(1===d||0===d)&&(o=l));else{let t=c-s;c>s&&t>180?t-=360:c<s&&s-c>180&&(t+=360),a=s+n*t}let[g,m,y,v]=function([t,r,i,n]){return eV([i,Math.cos(t=isNaN(t)?0:t*eN)*r,Math.sin(t)*r,n])}([a,o??l+n*(f-l),u+n*(d-u),p+n*(h-p)]);return new t(g,m,y,v,!1)}case"lab":{let[a,o,s,l]=eV(e2(r.lab,i.lab,n));return new t(a,o,s,l,!1)}}}},e4=class{constructor(t,r,i){t?this.sensitivity=r?"variant":"case":this.sensitivity=r?"accent":"base",this.locale=i,this.collator=new Intl.Collator(this.locale?this.locale:[],{sensitivity:this.sensitivity,usage:"search"})}compare(t,r){return this.collator.compare(t,r)}resolvedLocale(){return new Intl.Collator(this.locale?this.locale:[]).resolvedOptions().locale}};let e5=["bottom","center","top"];var e6=class{constructor(t,r,i,n,a,o){this.text=t,this.image=r,this.scale=i,this.fontStack=n,this.textColor=a,this.verticalAlign=o}},e8=class t{constructor(t){this.sections=t}static fromString(r){return new t([new e6(r,null,null,null,null,null)])}isEmpty(){return 0===this.sections.length||!this.sections.some(t=>0!==t.text.length||t.image&&0!==t.image.name.length)}static factory(r){return r instanceof t?r:t.fromString(r)}toString(){return 0===this.sections.length?"":this.sections.map(t=>t.text).join("")}},e9=class t{constructor(t){this.values=t.slice()}static parse(r){if(r instanceof t)return r;if("number"==typeof r)return new t([r,r,r,r]);if(Array.isArray(r)&&!(r.length<1)&&!(r.length>4)){for(let t of r)if("number"!=typeof t)return;switch(r.length){case 1:r=[r[0],r[0],r[0],r[0]];break;case 2:r=[r[0],r[1],r[0],r[1]];break;case 3:r=[r[0],r[1],r[2],r[1]]}return new t(r)}}toString(){return JSON.stringify(this.values)}static interpolate(r,i,n){return new t(e2(r.values,i.values,n))}},e7=class t{constructor(t){this.values=t.slice()}static parse(r){if(r instanceof t)return r;if("number"==typeof r)return new t([r]);if(Array.isArray(r)){for(let t of r)if("number"!=typeof t)return;return new t(r)}}toString(){return JSON.stringify(this.values)}static interpolate(r,i,n){return new t(e2(r.values,i.values,n))}},te=class t{constructor(t){this.values=t.slice()}static parse(r){if(r instanceof t)return r;if("string"==typeof r){let i=e3.parse(r);if(!i)return;return new t([i])}if(!Array.isArray(r))return;let i=[];for(let t of r){if("string"!=typeof t)return;let r=e3.parse(t);if(!r)return;i.push(r)}return new t(i)}toString(){return JSON.stringify(this.values)}static interpolate(r,i,n,a="rgb"){let o=[];if(r.values.length!=i.values.length)throw Error(`colorArray: Arrays have mismatched length (${r.values.length} vs. ${i.values.length}), cannot interpolate.`);for(let t=0;t<r.values.length;t++)o.push(e3.interpolate(r.values[t],i.values[t],n,a));return new t(o)}},tt=class extends Error{constructor(t){super(t),this.name="RuntimeError"}toJSON(){return this.message}};let tr=new Set(["center","left","right","top","bottom","top-left","top-right","bottom-left","bottom-right"]);var ti=class t{constructor(t){this.values=t.slice()}static parse(r){if(r instanceof t)return r;if(Array.isArray(r)&&!(r.length<1)&&r.length%2==0){for(let t=0;t<r.length;t+=2){let i=r[t],n=r[t+1];if("string"!=typeof i||!tr.has(i)||!Array.isArray(n)||2!==n.length||"number"!=typeof n[0]||"number"!=typeof n[1])return}return new t(r)}}toString(){return JSON.stringify(this.values)}static interpolate(r,i,n){let a=r.values,o=i.values;if(a.length!==o.length)throw new tt(`Cannot interpolate values of different length. from: ${r.toString()}, to: ${i.toString()}`);let s=[];for(let t=0;t<a.length;t+=2){if(a[t]!==o[t])throw new tt(`Cannot interpolate values containing mismatched anchors. from[${t}]: ${a[t]}, to[${t}]: ${o[t]}`);s.push(a[t]);let[r,i]=a[t+1],[l,u]=o[t+1];s.push([r+n*(l-r),i+n*(u-i)])}return new t(s)}},tn=class t{constructor(t){this.name=t.name,this.available=t.available}toString(){return this.name}static fromString(r){return r?new t({name:r,available:!1}):null}},ta=class t{constructor(t,r,i){this.from=t,this.to=r,this.transition=i}static interpolate(r,i,n){return new t(r,i,n)}static parse(r){return r instanceof t?r:Array.isArray(r)&&3===r.length&&"string"==typeof r[0]&&"string"==typeof r[1]&&"number"==typeof r[2]?new t(r[0],r[1],r[2]):"object"==typeof r&&"string"==typeof r.from&&"string"==typeof r.to&&"number"==typeof r.transition?new t(r.from,r.to,r.transition):"string"==typeof r?new t(r,r,1):void 0}};function to(t,r,i,n){return"number"==typeof t&&t>=0&&t<=255&&"number"==typeof r&&r>=0&&r<=255&&"number"==typeof i&&i>=0&&i<=255?void 0===n||"number"==typeof n&&n>=0&&n<=1?null:`Invalid rgba value [${[t,r,i,n].join(", ")}]: 'a' must be between 0 and 1.`:`Invalid rgba value [${("number"==typeof n?[t,r,i,n]:[t,r,i]).join(", ")}]: 'r', 'g', and 'b' must be between 0 and 255.`}function ts(t){if(null===t||"string"==typeof t||"boolean"==typeof t||"number"==typeof t||t instanceof ta||t instanceof e3||t instanceof e4||t instanceof e8||t instanceof e9||t instanceof e7||t instanceof te||t instanceof ti||t instanceof tn)return!0;if(Array.isArray(t)){for(let r of t)if(!ts(r))return!1;return!0}if("object"!=typeof t)return!1;for(let r in t)if(!ts(t[r]))return!1;return!0}function tl(t){if(null===t)return eh;if("string"==typeof t)return em;if("boolean"==typeof t)return ey;{if("number"==typeof t)return eg;if(t instanceof e3)return ev;if(t instanceof ta)return eb;if(t instanceof e4)return e_;if(t instanceof e8)return eS;if(t instanceof e9)return eP;if(t instanceof e7)return eT;if(t instanceof te)return eL;if(t instanceof ti)return eA;if(t instanceof tn)return eM;if(!Array.isArray(t))return ex;let r,i=t.length;for(let i of t){let t=tl(i);if(r){if(r===t)continue;r=ew;break}r=t}return ez(r||ew,i)}}function tu(t){let r=typeof t;return null===t?"":"string"===r||"number"===r||"boolean"===r?String(t):t instanceof e3||t instanceof ta||t instanceof e8||t instanceof e9||t instanceof e7||t instanceof te||t instanceof ti||t instanceof tn?t.toString():JSON.stringify(t)}var tp=class t{constructor(t,r){this.type=t,this.value=r}static parse(r,i){if(2!==r.length)return i.error(`'literal' expression requires exactly one argument, but found ${r.length-1} instead.`);if(!ts(r[1]))return i.error("invalid value");let n=r[1],a=tl(n),o=i.expectedType;return"array"===a.kind&&0===a.N&&o&&"array"===o.kind&&("number"!=typeof o.N||0===o.N)&&(a=o),new t(a,n)}evaluate(){return this.value}eachChild(){}outputDefined(){return!0}};let tc={string:em,number:eg,boolean:ey,object:ex};var tf=class t{constructor(t,r){this.type=t,this.args=r}static parse(r,i){let n;if(r.length<2)return i.error("Expected at least one argument.");let a=1,o=r[0];if("array"===o){let t,o;if(r.length>2){let n=r[1];if("string"!=typeof n||!(n in tc)||"object"===n)return i.error('The item type argument of "array" must be one of string, number, boolean',1);t=tc[n],a++}else t=ew;if(r.length>3){if(null!==r[2]&&("number"!=typeof r[2]||r[2]<0||r[2]!==Math.floor(r[2])))return i.error('The length argument to "array" must be a positive integer literal',2);o=r[2],a++}n=ez(t,o)}else{if(!tc[o])throw Error(`Types doesn't contain name = ${o}`);n=tc[o]}let s=[];for(;a<r.length;a++){let t=i.parse(r[a],a,ew);if(!t)return null;s.push(t)}return new t(n,s)}evaluate(t){for(let r=0;r<this.args.length;r++){let i=this.args[r].evaluate(t);if(!eO(this.type,tl(i)))return i;if(r===this.args.length-1)throw new tt(`Expected value to be of type ${eC(this.type)}, but found ${eC(tl(i))} instead.`)}throw Error()}eachChild(t){this.args.forEach(t)}outputDefined(){return this.args.every(t=>t.outputDefined())}};let td={"to-boolean":ey,"to-color":ev,"to-number":eg,"to-string":em};var th=class t{constructor(t,r){this.type=t,this.args=r}static parse(r,i){if(r.length<2)return i.error("Expected at least one argument.");let n=r[0];if(!td[n])throw Error(`Can't parse ${n} as it is not part of the known types`);if(("to-boolean"===n||"to-string"===n)&&2!==r.length)return i.error("Expected one argument.");let a=td[n],o=[];for(let t=1;t<r.length;t++){let n=i.parse(r[t],t,ew);if(!n)return null;o.push(n)}return new t(a,o)}evaluate(t){switch(this.type.kind){case"boolean":return!!this.args[0].evaluate(t);case"color":{let r,i;for(let n of this.args){if(r=n.evaluate(t),i=null,r instanceof e3)return r;if("string"==typeof r){let i=t.parseColor(r);if(i)return i}else if(Array.isArray(r)&&!(i=r.length<3||r.length>4?`Invalid rgba value ${JSON.stringify(r)}: expected an array containing either three or four numeric values.`:to(r[0],r[1],r[2],r[3])))return new e3(r[0]/255,r[1]/255,r[2]/255,r[3])}throw new tt(i||`Could not parse color from value '${"string"==typeof r?r:JSON.stringify(r)}'`)}case"padding":{let r;for(let i of this.args){r=i.evaluate(t);let n=e9.parse(r);if(n)return n}throw new tt(`Could not parse padding from value '${"string"==typeof r?r:JSON.stringify(r)}'`)}case"numberArray":{let r;for(let i of this.args){r=i.evaluate(t);let n=e7.parse(r);if(n)return n}throw new tt(`Could not parse numberArray from value '${"string"==typeof r?r:JSON.stringify(r)}'`)}case"colorArray":{let r;for(let i of this.args){r=i.evaluate(t);let n=te.parse(r);if(n)return n}throw new tt(`Could not parse colorArray from value '${"string"==typeof r?r:JSON.stringify(r)}'`)}case"variableAnchorOffsetCollection":{let r;for(let i of this.args){r=i.evaluate(t);let n=ti.parse(r);if(n)return n}throw new tt(`Could not parse variableAnchorOffsetCollection from value '${"string"==typeof r?r:JSON.stringify(r)}'`)}case"number":{let r=null;for(let i of this.args){if(null===(r=i.evaluate(t)))return 0;let n=Number(r);if(!isNaN(n))return n}throw new tt(`Could not convert ${JSON.stringify(r)} to number.`)}case"formatted":return e8.fromString(tu(this.args[0].evaluate(t)));case"resolvedImage":return tn.fromString(tu(this.args[0].evaluate(t)));case"projectionDefinition":return this.args[0].evaluate(t);default:return tu(this.args[0].evaluate(t))}}eachChild(t){this.args.forEach(t)}outputDefined(){return this.args.every(t=>t.outputDefined())}};let tg=["Unknown","Point","LineString","Polygon"];var tm=class{constructor(){this.globals=null,this.feature=null,this.featureState=null,this.formattedSection=null,this._parseColorCache=new Map,this.availableImages=null,this.canonical=null}id(){return this.feature&&"id"in this.feature?this.feature.id:null}geometryType(){return this.feature?"number"==typeof this.feature.type?tg[this.feature.type]:this.feature.type:null}geometry(){return this.feature&&"geometry"in this.feature?this.feature.geometry:null}canonicalID(){return this.canonical}properties(){return this.feature&&this.feature.properties||{}}parseColor(t){let r=this._parseColorCache.get(t);return r||(r=e3.parse(t),this._parseColorCache.set(t,r)),r}},ty=class t{constructor(t,r,i=[],n,a=new ed,o=[]){this.registry=t,this.path=i,this.key=i.map(t=>`[${t}]`).join(""),this.scope=a,this.errors=o,this.expectedType=n,this._isConstant=r}parse(t,r,i,n,a={}){return r?this.concat(r,i,n)._parse(t,a):this._parse(t,a)}_parse(t,r){function i(t,r,i){return"assert"===i?new tf(r,[t]):"coerce"===i?new th(r,[t]):t}if((null===t||"string"==typeof t||"boolean"==typeof t||"number"==typeof t)&&(t=["literal",t]),Array.isArray(t)){if(0===t.length)return this.error('Expected an array with at least one element. If you wanted a literal array, use ["literal", []].');let n=t[0];if("string"!=typeof n)return this.error(`Expression name must be a string, but found ${typeof n} instead. If you wanted a literal array, use ["literal", [...]].`,0),null;let a=this.registry[n];if(a){let n=a.parse(t,this);if(!n)return null;if(this.expectedType){let t=this.expectedType,a=n.type;if(("string"===t.kind||"number"===t.kind||"boolean"===t.kind||"object"===t.kind||"array"===t.kind)&&"value"===a.kind)n=i(n,t,r.typeAnnotation||"assert");else if("projectionDefinition"===t.kind&&["string","array"].includes(a.kind)||["color","formatted","resolvedImage"].includes(t.kind)&&["value","string"].includes(a.kind)||["padding","numberArray"].includes(t.kind)&&["value","number","array"].includes(a.kind)||"colorArray"===t.kind&&["value","string","array"].includes(a.kind)||"variableAnchorOffsetCollection"===t.kind&&["value","array"].includes(a.kind))n=i(n,t,r.typeAnnotation||"coerce");else if(this.checkSubtype(t,a))return null}if(!(n instanceof tp)&&"resolvedImage"!==n.type.kind&&this._isConstant(n)){let t=new tm;try{n=new tp(n.type,n.evaluate(t))}catch(t){return this.error(t.message),null}}return n}return this.error(`Unknown expression "${n}". If you wanted a literal array, use ["literal", [...]].`,0)}return void 0===t?this.error("'undefined' value invalid. Use null instead."):"object"==typeof t?this.error('Bare objects invalid. Use ["literal", {...}] instead.'):this.error(`Expected an array, but found ${typeof t} instead.`)}concat(r,i,n){let a="number"==typeof r?this.path.concat(r):this.path,o=n?this.scope.concat(n):this.scope;return new t(this.registry,this._isConstant,a,i||null,o,this.errors)}error(t,...r){let i=`${this.key}${r.map(t=>`[${t}]`).join("")}`;this.errors.push(new ef(i,t))}checkSubtype(t,r){let i=eO(t,r);return i&&this.error(i),i}},tv=class t{constructor(t,r){this.type=r.type,this.bindings=[].concat(t),this.result=r}evaluate(t){return this.result.evaluate(t)}eachChild(t){for(let r of this.bindings)t(r[1]);t(this.result)}static parse(r,i){if(r.length<4)return i.error(`Expected at least 3 arguments, but found ${r.length-1} instead.`);let n=[];for(let t=1;t<r.length-1;t+=2){let a=r[t];if("string"!=typeof a)return i.error(`Expected string, but found ${typeof a} instead.`,t);if(/[^a-zA-Z0-9_]/.test(a))return i.error("Variable names must contain only alphanumeric characters or '_'.",t);let o=i.parse(r[t+1],t+1);if(!o)return null;n.push([a,o])}let a=i.parse(r[r.length-1],r.length-1,i.expectedType,n);return a?new t(n,a):null}outputDefined(){return this.result.outputDefined()}},tb=class t{constructor(t,r){this.type=r.type,this.name=t,this.boundExpression=r}static parse(r,i){if(2!==r.length||"string"!=typeof r[1])return i.error("'var' expression requires exactly one string literal argument.");let n=r[1];return i.scope.has(n)?new t(n,i.scope.get(n)):i.error(`Unknown variable "${n}". Make sure "${n}" has been bound in an enclosing "let" expression before using it.`,1)}evaluate(t){return this.boundExpression.evaluate(t)}eachChild(){}outputDefined(){return!1}},tx=class t{constructor(t,r,i){this.type=t,this.index=r,this.input=i}static parse(r,i){if(3!==r.length)return i.error(`Expected 2 arguments, but found ${r.length-1} instead.`);let n=i.parse(r[1],1,eg),a=i.parse(r[2],2,ez(i.expectedType||ew));return n&&a?new t(a.type.itemType,n,a):null}evaluate(t){let r=this.index.evaluate(t),i=this.input.evaluate(t);if(r<0)throw new tt(`Array index out of bounds: ${r} < 0.`);if(r>=i.length)throw new tt(`Array index out of bounds: ${r} > ${i.length-1}.`);if(r!==Math.floor(r))throw new tt(`Array index must be an integer, but found ${r} instead.`);return i[r]}eachChild(t){t(this.index),t(this.input)}outputDefined(){return!1}},tw=class t{constructor(t,r){this.type=ey,this.needle=t,this.haystack=r}static parse(r,i){if(3!==r.length)return i.error(`Expected 2 arguments, but found ${r.length-1} instead.`);let n=i.parse(r[1],1,ew),a=i.parse(r[2],2,ew);return n&&a?eE(n.type,[ey,em,eg,eh,ew])?new t(n,a):i.error(`Expected first argument to be of type boolean, string, number or null, but found ${eC(n.type)} instead`):null}evaluate(t){let r=this.needle.evaluate(t),i=this.haystack.evaluate(t);if(!i)return!1;if(!eI(r,["boolean","string","number","null"]))throw new tt(`Expected first argument to be of type boolean, string, number or null, but found ${eC(tl(r))} instead.`);if(!eI(i,["string","array"]))throw new tt(`Expected second argument to be of type array or string, but found ${eC(tl(i))} instead.`);return i.indexOf(r)>=0}eachChild(t){t(this.needle),t(this.haystack)}outputDefined(){return!0}},t_=class t{constructor(t,r,i){this.type=eg,this.needle=t,this.haystack=r,this.fromIndex=i}static parse(r,i){if(r.length<=2||r.length>=5)return i.error(`Expected 2 or 3 arguments, but found ${r.length-1} instead.`);let n=i.parse(r[1],1,ew),a=i.parse(r[2],2,ew);if(!n||!a)return null;if(!eE(n.type,[ey,em,eg,eh,ew]))return i.error(`Expected first argument to be of type boolean, string, number or null, but found ${eC(n.type)} instead`);if(4!==r.length)return new t(n,a);{let o=i.parse(r[3],3,eg);return o?new t(n,a,o):null}}evaluate(t){let r,i=this.needle.evaluate(t),n=this.haystack.evaluate(t);if(!eI(i,["boolean","string","number","null"]))throw new tt(`Expected first argument to be of type boolean, string, number or null, but found ${eC(tl(i))} instead.`);if(this.fromIndex&&(r=this.fromIndex.evaluate(t)),eI(n,["string"])){let t=n.indexOf(i,r);return -1===t?-1:[...n.slice(0,t)].length}if(eI(n,["array"]))return n.indexOf(i,r);throw new tt(`Expected second argument to be of type array or string, but found ${eC(tl(n))} instead.`)}eachChild(t){t(this.needle),t(this.haystack),this.fromIndex&&t(this.fromIndex)}outputDefined(){return!1}},tS=class t{constructor(t,r,i,n,a,o){this.inputType=t,this.type=r,this.input=i,this.cases=n,this.outputs=a,this.otherwise=o}static parse(r,i){let n,a;if(r.length<5)return i.error(`Expected at least 4 arguments, but found only ${r.length-1}.`);if(r.length%2!=1)return i.error("Expected an even number of arguments.");i.expectedType&&"value"!==i.expectedType.kind&&(a=i.expectedType);let o={},s=[];for(let t=2;t<r.length-1;t+=2){let l=r[t],u=r[t+1];Array.isArray(l)||(l=[l]);let p=i.concat(t);if(0===l.length)return p.error("Expected at least one branch label.");for(let t of l){if("number"!=typeof t&&"string"!=typeof t)return p.error("Branch labels must be numbers or strings.");if("number"==typeof t&&Math.abs(t)>Number.MAX_SAFE_INTEGER)return p.error(`Branch labels must be integers no larger than ${Number.MAX_SAFE_INTEGER}.`);if("number"==typeof t&&Math.floor(t)!==t)return p.error("Numeric branch labels must be integer values.");else if(n){if(p.checkSubtype(n,tl(t)))return null}else n=tl(t);if(void 0!==o[String(t)])return p.error("Branch labels must be unique.");o[String(t)]=s.length}let c=i.parse(u,t,a);if(!c)return null;a=a||c.type,s.push(c)}let l=i.parse(r[1],1,ew);if(!l)return null;let u=i.parse(r[r.length-1],r.length-1,a);return!u||"value"!==l.type.kind&&i.concat(1).checkSubtype(n,l.type)?null:new t(n,a,l,o,s,u)}evaluate(t){let r=this.input.evaluate(t);return(tl(r)===this.inputType&&this.outputs[this.cases[r]]||this.otherwise).evaluate(t)}eachChild(t){t(this.input),this.outputs.forEach(t),t(this.otherwise)}outputDefined(){return this.outputs.every(t=>t.outputDefined())&&this.otherwise.outputDefined()}},tP=class t{constructor(t,r,i){this.type=t,this.branches=r,this.otherwise=i}static parse(r,i){let n;if(r.length<4)return i.error(`Expected at least 3 arguments, but found only ${r.length-1}.`);if(r.length%2!=0)return i.error("Expected an odd number of arguments.");i.expectedType&&"value"!==i.expectedType.kind&&(n=i.expectedType);let a=[];for(let t=1;t<r.length-1;t+=2){let o=i.parse(r[t],t,ey);if(!o)return null;let s=i.parse(r[t+1],t+1,n);if(!s)return null;a.push([o,s]),n=n||s.type}let o=i.parse(r[r.length-1],r.length-1,n);if(!o)return null;if(!n)throw Error("Can't infer output type");return new t(n,a,o)}evaluate(t){for(let[r,i]of this.branches)if(r.evaluate(t))return i.evaluate(t);return this.otherwise.evaluate(t)}eachChild(t){for(let[r,i]of this.branches)t(r),t(i);t(this.otherwise)}outputDefined(){return this.branches.every(([t,r])=>r.outputDefined())&&this.otherwise.outputDefined()}},tL=class t{constructor(t,r,i,n){this.type=t,this.input=r,this.beginIndex=i,this.endIndex=n}static parse(r,i){if(r.length<=2||r.length>=5)return i.error(`Expected 2 or 3 arguments, but found ${r.length-1} instead.`);let n=i.parse(r[1],1,ew),a=i.parse(r[2],2,eg);if(!n||!a)return null;if(!eE(n.type,[ez(ew),em,ew]))return i.error(`Expected first argument to be of type array or string, but found ${eC(n.type)} instead`);if(4!==r.length)return new t(n.type,n,a);{let o=i.parse(r[3],3,eg);return o?new t(n.type,n,a,o):null}}evaluate(t){let r,i=this.input.evaluate(t),n=this.beginIndex.evaluate(t);if(this.endIndex&&(r=this.endIndex.evaluate(t)),eI(i,["string"]))return[...i].slice(n,r).join("");if(eI(i,["array"]))return i.slice(n,r);throw new tt(`Expected first argument to be of type array or string, but found ${eC(tl(i))} instead.`)}eachChild(t){t(this.input),t(this.beginIndex),this.endIndex&&t(this.endIndex)}outputDefined(){return!1}};function tT(t,r){let i,n,a=t.length-1,o=0,s=a,l=0;for(;o<=s;)if(i=t[l=Math.floor((o+s)/2)],n=t[l+1],i<=r){if(l===a||r<n)return l;o=l+1}else if(i>r)s=l-1;else throw new tt("Input is not a number.");return 0}var tM=class t{constructor(t,r,i){for(let[n,a]of(this.type=t,this.input=r,this.labels=[],this.outputs=[],i))this.labels.push(n),this.outputs.push(a)}static parse(r,i){if(r.length-1<4)return i.error(`Expected at least 4 arguments, but found only ${r.length-1}.`);if((r.length-1)%2!=0)return i.error("Expected an even number of arguments.");let n=i.parse(r[1],1,eg);if(!n)return null;let a=[],o=null;i.expectedType&&"value"!==i.expectedType.kind&&(o=i.expectedType);for(let t=1;t<r.length;t+=2){let n=1===t?-1/0:r[t],s=r[t+1],l=t,u=t+1;if("number"!=typeof n)return i.error('Input/output pairs for "step" expressions must be defined using literal numeric values (not computed expressions) for the input values.',l);if(a.length&&a[a.length-1][0]>=n)return i.error('Input/output pairs for "step" expressions must be arranged with input values in strictly ascending order.',l);let p=i.parse(s,u,o);if(!p)return null;o=o||p.type,a.push([n,p])}return new t(o,n,a)}evaluate(t){let r=this.labels,i=this.outputs;if(1===r.length)return i[0].evaluate(t);let n=this.input.evaluate(t);if(n<=r[0])return i[0].evaluate(t);let a=r.length;return n>=r[a-1]?i[a-1].evaluate(t):i[tT(r,n)].evaluate(t)}eachChild(t){for(let r of(t(this.input),this.outputs))t(r)}outputDefined(){return this.outputs.every(t=>t.outputDefined())}},tA=class t{constructor(t,r,i,n,a){for(let[o,s]of(this.type=t,this.operator=r,this.interpolation=i,this.input=n,this.labels=[],this.outputs=[],a))this.labels.push(o),this.outputs.push(s)}static interpolationFactor(t,r,i,n){let a=0;if("exponential"===t.name)a=tz(r,t.base,i,n);else if("linear"===t.name)a=tz(r,1,i,n);else if("cubic-bezier"===t.name){var o,s,l,u;let p,c,f,d,h,g,m=t.controlPoints;a=(o=m[0],s=m[1],l=m[2],u=m[3],p=3*o,c=3*(l-o)-p,f=1-p-c,d=3*s,h=3*(u-s)-d,g=1-d-h,function(t,r=1e-6){if(t<=0)return 0;if(t>=1)return 1;let i=t;for(let n=0;n<8;n++){let n=((f*i+c)*i+p)*i-t;if(Math.abs(n)<r)return((g*i+h)*i+d)*i;let a=(3*f*i+2*c)*i+p;if(1e-6>Math.abs(a))break;i-=n/a}let n=0,a=1;i=t;for(let o=0;o<20;o++){let o=((f*i+c)*i+p)*i;if(Math.abs(o-t)<r)break;t>o?n=i:a=i,i=(n+a)*.5}return((g*i+h)*i+d)*i})(tz(r,1,i,n))}return a}static parse(r,i){let[n,a,o,...s]=r;if(!Array.isArray(a)||0===a.length)return i.error("Expected an interpolation type expression.",1);if("linear"===a[0])a={name:"linear"};else if("exponential"===a[0]){let t=a[1];if("number"!=typeof t)return i.error("Exponential interpolation requires a numeric base.",1,1);a={name:"exponential",base:t}}else{if("cubic-bezier"!==a[0])return i.error(`Unknown interpolation type ${String(a[0])}`,1,0);let t=a.slice(1);if(4!==t.length||t.some(t=>"number"!=typeof t||t<0||t>1))return i.error("Cubic bezier interpolation requires four numeric arguments with values between 0 and 1.",1);a={name:"cubic-bezier",controlPoints:t}}if(r.length-1<4)return i.error(`Expected at least 4 arguments, but found only ${r.length-1}.`);if((r.length-1)%2!=0)return i.error("Expected an even number of arguments.");if(!(o=i.parse(o,2,eg)))return null;let l=[],u=null;("interpolate-hcl"===n||"interpolate-lab"===n)&&i.expectedType!=eL?u=ev:i.expectedType&&"value"!==i.expectedType.kind&&(u=i.expectedType);for(let t=0;t<s.length;t+=2){let r=s[t],n=s[t+1],a=t+3,o=t+4;if("number"!=typeof r)return i.error('Input/output pairs for "interpolate" expressions must be defined using literal numeric values (not computed expressions) for the input values.',a);if(l.length&&l[l.length-1][0]>=r)return i.error('Input/output pairs for "interpolate" expressions must be arranged with input values in strictly ascending order.',a);let p=i.parse(n,o,u);if(!p)return null;u=u||p.type,l.push([r,p])}return eF(u,eg)||eF(u,eb)||eF(u,ev)||eF(u,eP)||eF(u,eT)||eF(u,eL)||eF(u,eA)||eF(u,ez(eg))?new t(u,n,a,o,l):i.error(`Type ${eC(u)} is not interpolatable.`)}evaluate(r){let i=this.labels,n=this.outputs;if(1===i.length)return n[0].evaluate(r);let a=this.input.evaluate(r);if(a<=i[0])return n[0].evaluate(r);let o=i.length;if(a>=i[o-1])return n[o-1].evaluate(r);let s=tT(i,a),l=i[s],u=i[s+1],p=t.interpolationFactor(this.interpolation,a,l,u),c=n[s].evaluate(r),f=n[s+1].evaluate(r);switch(this.operator){case"interpolate":switch(this.type.kind){case"number":return c+p*(f-c);case"color":return e3.interpolate(c,f,p);case"padding":return e9.interpolate(c,f,p);case"colorArray":return te.interpolate(c,f,p);case"numberArray":return e7.interpolate(c,f,p);case"variableAnchorOffsetCollection":return ti.interpolate(c,f,p);case"array":return e2(c,f,p);case"projectionDefinition":return ta.interpolate(c,f,p)}case"interpolate-hcl":switch(this.type.kind){case"color":return e3.interpolate(c,f,p,"hcl");case"colorArray":return te.interpolate(c,f,p,"hcl")}case"interpolate-lab":switch(this.type.kind){case"color":return e3.interpolate(c,f,p,"lab");case"colorArray":return te.interpolate(c,f,p,"lab")}}}eachChild(t){for(let r of(t(this.input),this.outputs))t(r)}outputDefined(){return this.outputs.every(t=>t.outputDefined())}};function tz(t,r,i,n){let a=n-i,o=t-i;return 0===a?0:1===r?o/a:(Math.pow(r,o)-1)/(Math.pow(r,a)-1)}let tC={color:e3.interpolate,number:function(t,r,i){return t+i*(r-t)},padding:e9.interpolate,numberArray:e7.interpolate,colorArray:te.interpolate,variableAnchorOffsetCollection:ti.interpolate,array:e2};var tk=class t{constructor(t,r){this.type=t,this.args=r}static parse(r,i){if(r.length<2)return i.error("Expected at least one argument.");let n=null,a=i.expectedType;a&&"value"!==a.kind&&(n=a);let o=[];for(let t of r.slice(1)){let r=i.parse(t,1+o.length,n,void 0,{typeAnnotation:"omit"});if(!r)return null;n=n||r.type,o.push(r)}if(!n)throw Error("No output type");return a&&o.some(t=>eO(a,t.type))?new t(ew,o):new t(n,o)}evaluate(t){let r,i=null,n=0;for(let a of this.args)if(n++,(i=a.evaluate(t))&&i instanceof tn&&!i.available&&(r||(r=i.name),i=null,n===this.args.length&&(i=r)),null!==i)break;return i}eachChild(t){this.args.forEach(t)}outputDefined(){return this.args.every(t=>t.outputDefined())}};function tO(t,r){return"=="===t||"!="===t?"boolean"===r.kind||"string"===r.kind||"number"===r.kind||"null"===r.kind||"value"===r.kind:"string"===r.kind||"number"===r.kind||"value"===r.kind}function tE(t,r,i,n){return 0===n.compare(r,i)}function tI(t,r,i){let n="=="!==t&&"!="!==t;return class a{constructor(t,r,i){this.type=ey,this.lhs=t,this.rhs=r,this.collator=i,this.hasUntypedArgument="value"===t.type.kind||"value"===r.type.kind}static parse(t,r){if(3!==t.length&&4!==t.length)return r.error("Expected two or three arguments.");let i=t[0],o=r.parse(t[1],1,ew);if(!o)return null;if(!tO(i,o.type))return r.concat(1).error(`"${i}" comparisons are not supported for type '${eC(o.type)}'.`);let s=r.parse(t[2],2,ew);if(!s)return null;if(!tO(i,s.type))return r.concat(2).error(`"${i}" comparisons are not supported for type '${eC(s.type)}'.`);if(o.type.kind!==s.type.kind&&"value"!==o.type.kind&&"value"!==s.type.kind)return r.error(`Cannot compare types '${eC(o.type)}' and '${eC(s.type)}'.`);n&&("value"===o.type.kind&&"value"!==s.type.kind?o=new tf(s.type,[o]):"value"!==o.type.kind&&"value"===s.type.kind&&(s=new tf(o.type,[s])));let l=null;if(4===t.length){if("string"!==o.type.kind&&"string"!==s.type.kind&&"value"!==o.type.kind&&"value"!==s.type.kind)return r.error("Cannot use collator to compare non-string types.");if(!(l=r.parse(t[3],3,e_)))return null}return new a(o,s,l)}evaluate(a){let o=this.lhs.evaluate(a),s=this.rhs.evaluate(a);if(n&&this.hasUntypedArgument){let r=tl(o),i=tl(s);if(r.kind!==i.kind||"string"!==r.kind&&"number"!==r.kind)throw new tt(`Expected arguments for "${t}" to be (string, string) or (number, number), but found (${r.kind}, ${i.kind}) instead.`)}if(this.collator&&!n&&this.hasUntypedArgument){let t=tl(o),i=tl(s);if("string"!==t.kind||"string"!==i.kind)return r(a,o,s)}return this.collator?i(a,o,s,this.collator.evaluate(a)):r(a,o,s)}eachChild(t){t(this.lhs),t(this.rhs),this.collator&&t(this.collator)}outputDefined(){return!0}}}let tF=tI("==",function(t,r,i){return r===i},tE),tR=tI("!=",function(t,r,i){return r!==i},function(t,r,i,n){return!tE(t,r,i,n)}),tD=tI("<",function(t,r,i){return r<i},function(t,r,i,n){return 0>n.compare(r,i)}),tj=tI(">",function(t,r,i){return r>i},function(t,r,i,n){return n.compare(r,i)>0}),t$=tI("<=",function(t,r,i){return r<=i},function(t,r,i,n){return 0>=n.compare(r,i)}),tN=tI(">=",function(t,r,i){return r>=i},function(t,r,i,n){return n.compare(r,i)>=0});var tB=class t{constructor(t,r,i){this.type=e_,this.locale=i,this.caseSensitive=t,this.diacriticSensitive=r}static parse(r,i){if(2!==r.length)return i.error("Expected one argument.");let n=r[1];if("object"!=typeof n||Array.isArray(n))return i.error("Collator options argument must be an object.");let a=i.parse(void 0!==n["case-sensitive"]&&n["case-sensitive"],1,ey);if(!a)return null;let o=i.parse(void 0!==n["diacritic-sensitive"]&&n["diacritic-sensitive"],1,ey);if(!o)return null;let s=null;return!n.locale||(s=i.parse(n.locale,1,em))?new t(a,o,s):null}evaluate(t){return new e4(this.caseSensitive.evaluate(t),this.diacriticSensitive.evaluate(t),this.locale?this.locale.evaluate(t):null)}eachChild(t){t(this.caseSensitive),t(this.diacriticSensitive),this.locale&&t(this.locale)}outputDefined(){return!1}},tG=class t{constructor(t,r,i,n,a,o){this.type=em,this.number=t,this.locale=r,this.currency=i,this.unit=n,this.minFractionDigits=a,this.maxFractionDigits=o}static parse(r,i){if(3!==r.length)return i.error("Expected two arguments.");let n=i.parse(r[1],1,eg);if(!n)return null;let a=r[2];if("object"!=typeof a||Array.isArray(a))return i.error("NumberFormat options argument must be an object.");let o=null;if(a.locale&&!(o=i.parse(a.locale,1,em)))return null;let s=null;if(a.currency&&!(s=i.parse(a.currency,1,em)))return null;let l=null;if(a.unit&&!(l=i.parse(a.unit,1,em)))return null;if(s&&l)return i.error("NumberFormat options `currency` and `unit` are mutually exclusive");let u=null;if(a["min-fraction-digits"]&&!(u=i.parse(a["min-fraction-digits"],1,eg)))return null;let p=null;return!a["max-fraction-digits"]||(p=i.parse(a["max-fraction-digits"],1,eg))?new t(n,o,s,l,u,p):null}evaluate(t){return new Intl.NumberFormat(this.locale?this.locale.evaluate(t):[],{style:this.currency?"currency":this.unit?"unit":"decimal",currency:this.currency?this.currency.evaluate(t):void 0,unit:this.unit?this.unit.evaluate(t):void 0,minimumFractionDigits:this.minFractionDigits?this.minFractionDigits.evaluate(t):void 0,maximumFractionDigits:this.maxFractionDigits?this.maxFractionDigits.evaluate(t):void 0}).format(this.number.evaluate(t))}eachChild(t){t(this.number),this.locale&&t(this.locale),this.currency&&t(this.currency),this.unit&&t(this.unit),this.minFractionDigits&&t(this.minFractionDigits),this.maxFractionDigits&&t(this.maxFractionDigits)}outputDefined(){return!1}},tW=class t{constructor(t){this.type=eS,this.sections=t}static parse(r,i){if(r.length<2)return i.error("Expected at least one argument.");let n=r[1];if(!Array.isArray(n)&&"object"==typeof n)return i.error("First argument must be an image or text section.");let a=[],o=!1;for(let t=1;t<=r.length-1;++t){let n=r[t];if(o&&"object"==typeof n&&!Array.isArray(n)){o=!1;let t=null;if(n["font-scale"]&&!(t=i.parse(n["font-scale"],1,eg)))return null;let r=null;if(n["text-font"]&&!(r=i.parse(n["text-font"],1,ez(em))))return null;let s=null;if(n["text-color"]&&!(s=i.parse(n["text-color"],1,ev)))return null;let l=null;if(n["vertical-align"]){if("string"==typeof n["vertical-align"]&&!e5.includes(n["vertical-align"]))return i.error(`'vertical-align' must be one of: 'bottom', 'center', 'top' but found '${n["vertical-align"]}' instead.`);if(!(l=i.parse(n["vertical-align"],1,em)))return null}let u=a[a.length-1];u.scale=t,u.font=r,u.textColor=s,u.verticalAlign=l}else{let n=i.parse(r[t],1,ew);if(!n)return null;let s=n.type.kind;if("string"!==s&&"value"!==s&&"null"!==s&&"resolvedImage"!==s)return i.error("Formatted text type must be 'string', 'value', 'image' or 'null'.");o=!0,a.push({content:n,scale:null,font:null,textColor:null,verticalAlign:null})}}return new t(a)}evaluate(t){return new e8(this.sections.map(r=>{let i=r.content.evaluate(t);return tl(i)===eM?new e6("",i,null,null,null,r.verticalAlign?r.verticalAlign.evaluate(t):null):new e6(tu(i),null,r.scale?r.scale.evaluate(t):null,r.font?r.font.evaluate(t).join(","):null,r.textColor?r.textColor.evaluate(t):null,r.verticalAlign?r.verticalAlign.evaluate(t):null)}))}eachChild(t){for(let r of this.sections)t(r.content),r.scale&&t(r.scale),r.font&&t(r.font),r.textColor&&t(r.textColor),r.verticalAlign&&t(r.verticalAlign)}outputDefined(){return!1}},tU=class t{constructor(t){this.type=eM,this.input=t}static parse(r,i){if(2!==r.length)return i.error("Expected two arguments.");let n=i.parse(r[1],1,em);return n?new t(n):i.error("No image name provided.")}evaluate(t){let r=this.input.evaluate(t),i=tn.fromString(r);return i&&t.availableImages&&(i.available=t.availableImages.indexOf(r)>-1),i}eachChild(t){t(this.input)}outputDefined(){return!1}},tH=class t{constructor(t){this.type=eg,this.input=t}static parse(r,i){if(2!==r.length)return i.error(`Expected 1 argument, but found ${r.length-1} instead.`);let n=i.parse(r[1],1);return n?"array"!==n.type.kind&&"string"!==n.type.kind&&"value"!==n.type.kind?i.error(`Expected argument of type string or array, but found ${eC(n.type)} instead.`):new t(n):null}evaluate(t){let r=this.input.evaluate(t);if("string"==typeof r)return[...r].length;if(Array.isArray(r))return r.length;throw new tt(`Expected value to be of type string or array, but found ${eC(tl(r))} instead.`)}eachChild(t){t(this.input)}outputDefined(){return!1}};function tV(t,r){let i=Math.pow(2,r.z);return[360*((t[0]/8192+r.x)/i)-180,360/Math.PI*Math.atan(Math.exp((180-360*((t[1]/8192+r.y)/i))*Math.PI/180))-90]}function tZ(t,r){t[0]=Math.min(t[0],r[0]),t[1]=Math.min(t[1],r[1]),t[2]=Math.max(t[2],r[0]),t[3]=Math.max(t[3],r[1])}function tq(t,r){return!(t[0]<=r[0])&&!(t[2]>=r[2])&&!(t[1]<=r[1])&&!(t[3]>=r[3])}function tK(t,r,i,n){var a,o;let s=[r[0]-t[0],r[1]-t[1]];return 0!=(a=[n[0]-i[0],n[1]-i[1]],a[0]*(o=s)[1]-a[1]*o[0])&&!!(tX(t,r,i,n)&&tX(i,n,t,r))}function tJ(t,r,i=!1){let n=!1;for(let s of r)for(let r=0;r<s.length-1;r++){var a,o;if(function(t,r,i){let n=t[0]-r[0],a=t[1]-r[1],o=t[0]-i[0],s=t[1]-i[1];return n*s-o*a==0&&n*o<=0&&a*s<=0}(t,s[r],s[r+1]))return i;a=s[r],o=s[r+1],a[1]>t[1]!=o[1]>t[1]&&t[0]<(o[0]-a[0])*(t[1]-a[1])/(o[1]-a[1])+a[0]&&(n=!n)}return n}function tY(t,r){for(let i of t)if(!tJ(i,r))return!1;for(let i=0;i<t.length-1;++i)if(function(t,r,i){for(let n of i)for(let i=0;i<n.length-1;++i)if(tK(t,r,n[i],n[i+1]))return!0;return!1}(t[i],t[i+1],r))return!1;return!0}function tX(t,r,i,n){let a=t[0]-i[0],o=t[1]-i[1],s=r[0]-i[0],l=r[1]-i[1],u=n[0]-i[0],p=n[1]-i[1],c=a*p-u*o,f=s*p-u*l;return!!(c>0)&&!!(f<0)||!!(c<0)&&!!(f>0)}function tQ(t,r,i){let n=[];for(let a=0;a<t.length;a++){let o=[];for(let n=0;n<t[a].length;n++){let s=function(t,r){let i=(180+t[0])/360,n=(180-180/Math.PI*Math.log(Math.tan(Math.PI/4+t[1]*Math.PI/360)))/360,a=Math.pow(2,r.z);return[Math.round(i*a*8192),Math.round(n*a*8192)]}(t[a][n],i);tZ(r,s),o.push(s)}n.push(o)}return n}function t0(t,r,i){let n=[];for(let a=0;a<t.length;a++){let o=tQ(t[a],r,i);n.push(o)}return n}function t1(t,r,i,n){if(t[0]<i[0]||t[0]>i[2]){let r=.5*n,a=t[0]-i[0]>r?-n:i[0]-t[0]>r?n:0;0===a&&(a=t[0]-i[2]>r?-n:i[2]-t[0]>r?n:0),t[0]+=a}tZ(r,t)}function t2(t,r,i,n){let a=8192*Math.pow(2,n.z),o=[8192*n.x,8192*n.y],s=[];for(let n of t)for(let t of n){let n=[t.x+o[0],t.y+o[1]];t1(n,r,i,a),s.push(n)}return s}function t3(t,r,i,n){let a=8192*Math.pow(2,n.z),o=[8192*n.x,8192*n.y],s=[];for(let i of t){let t=[];for(let n of i){let i=[n.x+o[0],n.y+o[1]];tZ(r,i),t.push(i)}s.push(t)}if(r[2]-r[0]<=a/2){for(let t of(r[0]=r[1]=1/0,r[2]=r[3]=-1/0,s))for(let n of t)t1(n,r,i,a)}return s}var t4=class t{constructor(t,r){this.type=ey,this.geojson=t,this.geometries=r}static parse(r,i){if(2!==r.length)return i.error(`'within' expression requires exactly one argument, but found ${r.length-1} instead.`);if(ts(r[1])){let i=r[1];if("FeatureCollection"===i.type){let r=[];for(let t of i.features){let{type:i,coordinates:n}=t.geometry;"Polygon"===i&&r.push(n),"MultiPolygon"===i&&r.push(...n)}if(r.length)return new t(i,{type:"MultiPolygon",coordinates:r})}else if("Feature"===i.type){let r=i.geometry.type;if("Polygon"===r||"MultiPolygon"===r)return new t(i,i.geometry)}else if("Polygon"===i.type||"MultiPolygon"===i.type)return new t(i,i)}return i.error("'within' expression requires valid geojson object that contains polygon geometry type.")}evaluate(t){if(null!=t.geometry()&&null!=t.canonicalID()){if("Point"===t.geometryType())return function(t,r){let i=[1/0,1/0,-1/0,-1/0],n=[1/0,1/0,-1/0,-1/0],a=t.canonicalID();if("Polygon"===r.type){let o=tQ(r.coordinates,n,a),s=t2(t.geometry(),i,n,a);if(!tq(i,n))return!1;for(let t of s)if(!tJ(t,o))return!1}if("MultiPolygon"===r.type){let o=t0(r.coordinates,n,a),s=t2(t.geometry(),i,n,a);if(!tq(i,n))return!1;for(let t of s)if(!function(t,r){for(let i of r)if(tJ(t,i))return!0;return!1}(t,o))return!1}return!0}(t,this.geometries);else if("LineString"===t.geometryType())return function(t,r){let i=[1/0,1/0,-1/0,-1/0],n=[1/0,1/0,-1/0,-1/0],a=t.canonicalID();if("Polygon"===r.type){let o=tQ(r.coordinates,n,a),s=t3(t.geometry(),i,n,a);if(!tq(i,n))return!1;for(let t of s)if(!tY(t,o))return!1}if("MultiPolygon"===r.type){let o=t0(r.coordinates,n,a),s=t3(t.geometry(),i,n,a);if(!tq(i,n))return!1;for(let t of s)if(!function(t,r){for(let i of r)if(tY(t,i))return!0;return!1}(t,o))return!1}return!0}(t,this.geometries)}return!1}eachChild(){}outputDefined(){return!0}},t5=class{constructor(t=[],r=(t,r)=>t<r?-1:+(t>r)){if(this.data=t,this.length=this.data.length,this.compare=r,this.length>0)for(let t=(this.length>>1)-1;t>=0;t--)this._down(t)}push(t){this.data.push(t),this._up(this.length++)}pop(){if(0===this.length)return;let t=this.data[0],r=this.data.pop();return--this.length>0&&(this.data[0]=r,this._down(0)),t}peek(){return this.data[0]}_up(t){let{data:r,compare:i}=this,n=r[t];for(;t>0;){let a=t-1>>1,o=r[a];if(i(n,o)>=0)break;r[t]=o,t=a}r[t]=n}_down(t){let{data:r,compare:i}=this,n=this.length>>1,a=r[t];for(;t<n;){let n=(t<<1)+1,o=n+1;if(o<this.length&&0>i(r[o],r[n])&&(n=o),i(r[n],a)>=0)break;r[t]=r[n],t=n}r[t]=a}};let t6=1/298.257223563*(2-1/298.257223563),t8=Math.PI/180;var t9=class{constructor(t){let r=6378.137*t8*1e3,i=Math.cos(t*t8),n=1/(1-t6*(1-i*i)),a=Math.sqrt(n);this.kx=r*a*i,this.ky=r*a*n*(1-t6)}distance(t,r){let i=this.wrap(t[0]-r[0])*this.kx,n=(t[1]-r[1])*this.ky;return Math.sqrt(i*i+n*n)}pointOnLine(t,r){let i,n,a,o,s=1/0;for(let l=0;l<t.length-1;l++){let u=t[l][0],p=t[l][1],c=this.wrap(t[l+1][0]-u)*this.kx,f=(t[l+1][1]-p)*this.ky,d=0;(0!==c||0!==f)&&((d=(this.wrap(r[0]-u)*this.kx*c+(r[1]-p)*this.ky*f)/(c*c+f*f))>1?(u=t[l+1][0],p=t[l+1][1]):d>0&&(u+=c/this.kx*d,p+=f/this.ky*d));let h=(c=this.wrap(r[0]-u)*this.kx)*c+(f=(r[1]-p)*this.ky)*f;h<s&&(s=h,i=u,n=p,a=l,o=d)}return{point:[i,n],index:a,t:Math.max(0,Math.min(1,o))}}wrap(t){for(;t<-180;)t+=360;for(;t>180;)t-=360;return t}};function t7(t,r){return r[0]-t[0]}function re(t){return t[1]-t[0]+1}function rt(t,r){return t[1]>=t[0]&&t[1]<r}function rr(t,r){if(t[0]>t[1])return[null,null];let i=re(t);if(r){if(2===i)return[t,null];let r=Math.floor(i/2);return[[t[0],t[0]+r],[t[0]+r,t[1]]]}if(1===i)return[t,null];let n=Math.floor(i/2)-1;return[[t[0],t[0]+n],[t[0]+n+1,t[1]]]}function ri(t,r){if(!rt(r,t.length))return[1/0,1/0,-1/0,-1/0];let i=[1/0,1/0,-1/0,-1/0];for(let n=r[0];n<=r[1];++n)tZ(i,t[n]);return i}function rn(t){let r=[1/0,1/0,-1/0,-1/0];for(let i of t)for(let t of i)tZ(r,t);return r}function ra(t){return t[0]!==-1/0&&t[1]!==-1/0&&t[2]!==1/0&&t[3]!==1/0}function ro(t,r,i){if(!ra(t)||!ra(r))return NaN;let n=0,a=0;return t[2]<r[0]&&(n=r[0]-t[2]),t[0]>r[2]&&(n=t[0]-r[2]),t[1]>r[3]&&(a=t[1]-r[3]),t[3]<r[1]&&(a=r[1]-t[3]),i.distance([0,0],[n,a])}function rs(t,r,i){let n=i.pointOnLine(r,t);return i.distance(t,n.point)}function rl(t,r,i,n,a){return Math.min(Math.min(rs(t,[i,n],a),rs(r,[i,n],a)),Math.min(rs(i,[t,r],a),rs(n,[t,r],a)))}function ru(t,r){for(let i of t)for(let t of i)if(tJ(t,r,!0))return!0;return!1}function rp(t,r,i,n,a,o){if(!o)return;let s=ro(ri(n,o),a,i);s<r&&t.push([s,o,[0,0]])}function rc(t,r,i,n,a,o,s){if(!o||!s)return;let l=ro(ri(n,o),ri(a,s),i);l<r&&t.push([l,o,s])}function rf(t,r,i,n,a=1/0){let o=Math.min(n.distance(t[0],i[0][0]),a);if(0===o)return o;let s=new t5([[0,[0,t.length-1],[0,0]]],t7),l=rn(i);for(;s.length>0;){let a=s.pop();if(a[0]>=o)continue;let u=a[1],p=r?50:100;if(re(u)<=p){if(!rt(u,t.length))return NaN;if(r){let r=function(t,r,i,n){if(!rt(r,t.length))return NaN;for(let n=r[0];n<=r[1];++n)if(tJ(t[n],i,!0))return 0;let a=1/0;for(let o=r[0];o<r[1];++o){let r=t[o],s=t[o+1];for(let t of i)for(let i=0,o=t.length,l=o-1;i<o;l=i++){let o=t[l],u=t[i];if(tK(r,s,o,u))return 0;a=Math.min(a,rl(r,s,o,u,n))}}return a}(t,u,i,n);if(isNaN(r)||0===r)return r;o=Math.min(o,r)}else for(let r=u[0];r<=u[1];++r)if(0===(o=Math.min(o,function(t,r,i){if(tJ(t,r,!0))return 0;let n=1/0;for(let a of r){let r=a[0],o=a[a.length-1];if(r!==o&&0===(n=Math.min(n,rs(t,[o,r],i))))break;let s=i.pointOnLine(a,t);if(0===(n=Math.min(n,i.distance(t,s.point))))break}return n}(t[r],i,n))))return 0}else{let i=rr(u,r);rp(s,o,n,t,l,i[0]),rp(s,o,n,t,l,i[1])}}return o}function rd(t,r,i,n,a,o=1/0){let s=Math.min(o,a.distance(t[0],i[0]));if(0===s)return s;let l=new t5([[0,[0,t.length-1],[0,i.length-1]]],t7);for(;l.length>0;){let o=l.pop();if(o[0]>=s)continue;let u=o[1],p=o[2],c=r?50:100,f=n?50:100;if(re(u)<=c&&re(p)<=f){if(!rt(u,t.length)&&rt(p,i.length))return NaN;if(r&&n)s=Math.min(s,function(t,r,i,n,a){if(!(rt(r,t.length)&&rt(n,i.length)))return 1/0;let o=1/0;for(let s=r[0];s<r[1];++s){let r=t[s],l=t[s+1];for(let t=n[0];t<n[1];++t){let n=i[t],s=i[t+1];if(tK(r,l,n,s))return 0;o=Math.min(o,rl(r,l,n,s,a))}}return o}(t,u,i,p,a));else if(r&&!n){let r=t.slice(u[0],u[1]+1);for(let t=p[0];t<=p[1];++t)if(0===(s=Math.min(s,rs(i[t],r,a))))return s}else if(!r&&n){let r=i.slice(p[0],p[1]+1);for(let i=u[0];i<=u[1];++i)if(0===(s=Math.min(s,rs(t[i],r,a))))return s}else s=Math.min(s,function(t,r,i,n,a){if(!(rt(r,t.length)&&rt(n,i.length)))return NaN;let o=1/0;for(let s=r[0];s<=r[1];++s)for(let r=n[0];r<=n[1];++r)if(0===(o=Math.min(o,a.distance(t[s],i[r]))))return o;return o}(t,u,i,p,a))}else{let o=rr(u,r),c=rr(p,n);rc(l,s,a,t,i,o[0],c[0]),rc(l,s,a,t,i,o[0],c[1]),rc(l,s,a,t,i,o[1],c[0]),rc(l,s,a,t,i,o[1],c[1])}}return s}function rh(t){return"MultiPolygon"===t.type?t.coordinates.map(t=>({type:"Polygon",coordinates:t})):"MultiLineString"===t.type?t.coordinates.map(t=>({type:"LineString",coordinates:t})):"MultiPoint"===t.type?t.coordinates.map(t=>({type:"Point",coordinates:t})):[t]}var rg=class t{constructor(t,r){this.type=eg,this.geojson=t,this.geometries=r}static parse(r,i){if(2!==r.length)return i.error(`'distance' expression requires exactly one argument, but found ${r.length-1} instead.`);if(ts(r[1])){let i=r[1];if("FeatureCollection"===i.type)return new t(i,i.features.map(t=>rh(t.geometry)).flat());if("Feature"===i.type)return new t(i,rh(i.geometry));if("type"in i&&"coordinates"in i)return new t(i,rh(i))}return i.error("'distance' expression requires valid geojson object that contains polygon geometry type.")}evaluate(t){if(null!=t.geometry()&&null!=t.canonicalID()){if("Point"===t.geometryType())return function(t,r){let i=t.geometry(),n=i.flat().map(r=>tV([r.x,r.y],t.canonical));if(0===i.length)return NaN;let a=new t9(n[0][1]),o=1/0;for(let t of r){switch(t.type){case"Point":o=Math.min(o,rd(n,!1,[t.coordinates],!1,a,o));break;case"LineString":o=Math.min(o,rd(n,!1,t.coordinates,!0,a,o));break;case"Polygon":o=Math.min(o,rf(n,!1,t.coordinates,a,o))}if(0===o)break}return o}(t,this.geometries);else if("LineString"===t.geometryType())return function(t,r){let i=t.geometry(),n=i.flat().map(r=>tV([r.x,r.y],t.canonical));if(0===i.length)return NaN;let a=new t9(n[0][1]),o=1/0;for(let t of r){switch(t.type){case"Point":o=Math.min(o,rd(n,!0,[t.coordinates],!1,a,o));break;case"LineString":o=Math.min(o,rd(n,!0,t.coordinates,!0,a,o));break;case"Polygon":o=Math.min(o,rf(n,!0,t.coordinates,a,o))}if(0===o)break}return o}(t,this.geometries);else if("Polygon"===t.geometryType())return function(t,r){let i=t.geometry();if(0===i.length||0===i[0].length)return NaN;let n=(function(t){let r,i;if(t.length<=1)return[t];let n=[];for(let a of t){let t=function(t){let r=0;for(let i=0,n=t.length,a=n-1,o,s;i<n;a=i++)o=t[i],r+=((s=t[a]).x-o.x)*(o.y+s.y);return r}(a);0!==t&&(a.area=Math.abs(t),void 0===i&&(i=t<0),i===t<0?(r&&n.push(r),r=[a]):r.push(a))}return r&&n.push(r),n})(i).map(r=>r.map(r=>r.map(r=>tV([r.x,r.y],t.canonical)))),a=new t9(n[0][0][0][1]),o=1/0;for(let t of r)for(let r of n){switch(t.type){case"Point":o=Math.min(o,rf([t.coordinates],!1,r,a,o));break;case"LineString":o=Math.min(o,rf(t.coordinates,!0,r,a,o));break;case"Polygon":o=Math.min(o,function(t,r,i,n=1/0){let a=rn(t),o=rn(r);if(n!==1/0&&ro(a,o,i)>=n)return n;if(tq(a,o)){if(ru(t,r))return 0}else if(ru(r,t))return 0;let s=1/0;for(let n of t)for(let t=0,a=n.length,o=a-1;t<a;o=t++){let a=n[o],l=n[t];for(let t of r)for(let r=0,n=t.length,o=n-1;r<n;o=r++){let n=t[o],u=t[r];if(tK(a,l,n,u))return 0;s=Math.min(s,rl(a,l,n,u,i))}}return s}(r,t.coordinates,a,o))}if(0===o)return o}return o}(t,this.geometries)}return NaN}eachChild(){}outputDefined(){return!0}},rm=class t{constructor(t){this.type=ew,this.key=t}static parse(r,i){if(2!==r.length)return i.error(`Expected 1 argument, but found ${r.length-1} instead.`);let n=r[1];return null==n?i.error("Global state property must be defined."):"string"!=typeof n?i.error(`Global state property must be string, but found ${typeof r[1]} instead.`):new t(n)}evaluate(t){let r=t.globals?.globalState;return r&&0!==Object.keys(r).length?eJ(r,this.key)??null:null}eachChild(){}outputDefined(){return!1}};let ry={"==":tF,"!=":tR,">":tj,"<":tD,">=":tN,"<=":t$,array:tf,at:tx,boolean:tf,case:tP,coalesce:tk,collator:tB,format:tW,image:tU,in:tw,"index-of":t_,interpolate:tA,"interpolate-hcl":tA,"interpolate-lab":tA,length:tH,let:tv,literal:tp,match:tS,number:tf,"number-format":tG,object:tf,slice:tL,step:tM,string:tf,"to-boolean":th,"to-color":th,"to-number":th,"to-string":th,var:tb,within:t4,distance:rg,"global-state":rm};var rv=class t{constructor(t,r,i,n){this.name=t,this.type=r,this._evaluate=i,this.args=n}evaluate(t){return this._evaluate(t,this.args)}eachChild(t){this.args.forEach(t)}outputDefined(){return!1}static parse(r,i){let n=r[0],a=t.definitions[n];if(!a)return i.error(`Unknown expression "${n}". If you wanted a literal array, use ["literal", [...]].`,0);let o=Array.isArray(a)?a[0]:a.type,s=Array.isArray(a)?[[a[1],a[2]]]:a.overloads,l=s.filter(([t])=>!Array.isArray(t)||t.length===r.length-1),u=null;for(let[a,s]of l){u=new ty(i.registry,rw,i.path,null,i.scope);let l=[],p=!1;for(let t=1;t<r.length;t++){let i=r[t],n=Array.isArray(a)?a[t-1]:a.type,o=u.parse(i,1+l.length,n);if(!o){p=!0;break}l.push(o)}if(!p){if(Array.isArray(a)&&a.length!==l.length){u.error(`Expected ${a.length} arguments, but found ${l.length} instead.`);continue}for(let t=0;t<l.length;t++){let r=Array.isArray(a)?a[t]:a.type,i=l[t];u.concat(t+1).checkSubtype(r,i.type)}if(0===u.errors.length)return new t(n,o,s,l)}}if(1===l.length)i.errors.push(...u.errors);else{let t=(l.length?l:s).map(([t])=>{var r;return Array.isArray(r=t)?`(${r.map(eC).join(", ")})`:`(${eC(r.type)}...)`}).join(" | "),n=[];for(let t=1;t<r.length;t++){let a=i.parse(r[t],1+n.length);if(!a)return null;n.push(eC(a.type))}i.error(`Expected arguments of type ${t}, but found (${n.join(", ")}) instead.`)}return null}static register(r,i){for(let n in t.definitions=i,i)r[n]=t}};function rb(t,[r,i,n,a]){r=r.evaluate(t),i=i.evaluate(t),n=n.evaluate(t);let o=a?a.evaluate(t):1,s=to(r,i,n,o);if(s)throw new tt(s);return new e3(r/255,i/255,n/255,o,!1)}function rx(t,r){let i=r[t];return void 0===i?null:i}function rw(t){if(t instanceof tb)return rw(t.boundExpression);if(t instanceof rv&&"error"===t.name)return!1;if(t instanceof tB)return!1;if(t instanceof t4)return!1;if(t instanceof rg)return!1;else if(t instanceof rm)return!1;let r=t instanceof th||t instanceof tf,i=!0;return t.eachChild(t=>{i=r?i&&rw(t):i&&t instanceof tp}),!!i&&r_(t)&&rP(t,["zoom","heatmap-density","elevation","line-progress","accumulated","is-supported-script"])}function r_(t){if(t instanceof rv){if("get"===t.name&&1===t.args.length)return!1;else if("feature-state"===t.name)return!1;else if("has"===t.name&&1===t.args.length)return!1;else if("properties"===t.name||"geometry-type"===t.name||"id"===t.name)return!1;else if(/^filter-/.test(t.name))return!1}if(t instanceof t4||t instanceof rg)return!1;let r=!0;return t.eachChild(t=>{r&&!r_(t)&&(r=!1)}),r}function rS(t){if(t instanceof rv&&"feature-state"===t.name)return!1;let r=!0;return t.eachChild(t=>{r&&!rS(t)&&(r=!1)}),r}function rP(t,r){if(t instanceof rv&&r.indexOf(t.name)>=0)return!1;let i=!0;return t.eachChild(t=>{i&&!rP(t,r)&&(i=!1)}),i}function rL(t){return{result:"success",value:t}}function rT(t){return{result:"error",value:t}}function rM(t){return"data-driven"===t["property-type"]||"cross-faded-data-driven"===t["property-type"]}function rA(t){return!!t.expression&&t.expression.parameters.indexOf("zoom")>-1}function rz(t){return!!t.expression&&t.expression.interpolated}function rC(t){if(t instanceof Number)return"number";if(t instanceof String)return"string";if(t instanceof Boolean)return"boolean";if(Array.isArray(t))return"array";if(null===t)return"null";else return typeof t}function rk(t){return"object"==typeof t&&null!==t&&!Array.isArray(t)&&tl(t)===ex}function rO(t){return t}function rE(t,r,i){return void 0!==t?t:void 0!==r?r:void 0!==i?i:void 0}function rI(t,r,i,n,a){return rE(typeof i===a?n[i]:void 0,t.default,r.default)}function rF(t,r,i){if("number"!==rC(i))return rE(t.default,r.default);let n=t.stops.length;if(1===n||i<=t.stops[0][0])return t.stops[0][1];if(i>=t.stops[n-1][0])return t.stops[n-1][1];let a=tT(t.stops.map(t=>t[0]),i);return t.stops[a][1]}function rR(t,r,i){var n,a,o;let s,l,u=void 0!==t.base?t.base:1;if("number"!==rC(i))return rE(t.default,r.default);let p=t.stops.length;if(1===p||i<=t.stops[0][0])return t.stops[0][1];if(i>=t.stops[p-1][0])return t.stops[p-1][1];let c=tT(t.stops.map(t=>t[0]),i),f=(n=i,a=u,o=t.stops[c][0],s=t.stops[c+1][0]-o,l=n-o,0===s?0:1===a?l/s:(Math.pow(a,l)-1)/(Math.pow(a,s)-1)),d=t.stops[c][1],h=t.stops[c+1][1],g=tC[r.type]||rO;return"function"==typeof d.evaluate?{evaluate(...r){let i=d.evaluate.apply(void 0,r),n=h.evaluate.apply(void 0,r);if(void 0!==i&&void 0!==n)return g(i,n,f,t.colorSpace)}}:g(d,h,f,t.colorSpace)}function rD(t,r,i){switch(r.type){case"color":i=e3.parse(i);break;case"formatted":i=e8.fromString(i.toString());break;case"resolvedImage":i=tn.fromString(i.toString());break;case"padding":i=e9.parse(i);break;case"colorArray":i=te.parse(i);break;case"numberArray":i=e7.parse(i);break;default:rC(i)===r.type||"enum"===r.type&&r.values[i]||(i=void 0)}return rE(i,t.default,r.default)}rv.register(ry,{error:[{kind:"error"},[em],(t,[r])=>{throw new tt(r.evaluate(t))}],typeof:[em,[ew],(t,[r])=>eC(tl(r.evaluate(t)))],"to-rgba":[ez(eg,4),[ev],(t,[r])=>{let[i,n,a,o]=r.evaluate(t).rgb;return[255*i,255*n,255*a,o]}],rgb:[ev,[eg,eg,eg],rb],rgba:[ev,[eg,eg,eg,eg],rb],has:{type:ey,overloads:[[[em],(t,[r])=>r.evaluate(t)in t.properties()],[[em,ex],(t,[r,i])=>r.evaluate(t)in i.evaluate(t)]]},get:{type:ew,overloads:[[[em],(t,[r])=>rx(r.evaluate(t),t.properties())],[[em,ex],(t,[r,i])=>rx(r.evaluate(t),i.evaluate(t))]]},"feature-state":[ew,[em],(t,[r])=>rx(r.evaluate(t),t.featureState||{})],properties:[ex,[],t=>t.properties()],"geometry-type":[em,[],t=>t.geometryType()],id:[ew,[],t=>t.id()],zoom:[eg,[],t=>t.globals.zoom],"heatmap-density":[eg,[],t=>t.globals.heatmapDensity||0],elevation:[eg,[],t=>t.globals.elevation||0],"line-progress":[eg,[],t=>t.globals.lineProgress||0],accumulated:[ew,[],t=>void 0===t.globals.accumulated?null:t.globals.accumulated],"+":[eg,{type:eg},(t,r)=>{let i=0;for(let n of r)i+=n.evaluate(t);return i}],"*":[eg,{type:eg},(t,r)=>{let i=1;for(let n of r)i*=n.evaluate(t);return i}],"-":{type:eg,overloads:[[[eg,eg],(t,[r,i])=>r.evaluate(t)-i.evaluate(t)],[[eg],(t,[r])=>-r.evaluate(t)]]},"/":[eg,[eg,eg],(t,[r,i])=>r.evaluate(t)/i.evaluate(t)],"%":[eg,[eg,eg],(t,[r,i])=>r.evaluate(t)%i.evaluate(t)],ln2:[eg,[],()=>Math.LN2],pi:[eg,[],()=>Math.PI],e:[eg,[],()=>Math.E],"^":[eg,[eg,eg],(t,[r,i])=>Math.pow(r.evaluate(t),i.evaluate(t))],sqrt:[eg,[eg],(t,[r])=>Math.sqrt(r.evaluate(t))],log10:[eg,[eg],(t,[r])=>Math.log(r.evaluate(t))/Math.LN10],ln:[eg,[eg],(t,[r])=>Math.log(r.evaluate(t))],log2:[eg,[eg],(t,[r])=>Math.log(r.evaluate(t))/Math.LN2],sin:[eg,[eg],(t,[r])=>Math.sin(r.evaluate(t))],cos:[eg,[eg],(t,[r])=>Math.cos(r.evaluate(t))],tan:[eg,[eg],(t,[r])=>Math.tan(r.evaluate(t))],asin:[eg,[eg],(t,[r])=>Math.asin(r.evaluate(t))],acos:[eg,[eg],(t,[r])=>Math.acos(r.evaluate(t))],atan:[eg,[eg],(t,[r])=>Math.atan(r.evaluate(t))],min:[eg,{type:eg},(t,r)=>Math.min(...r.map(r=>r.evaluate(t)))],max:[eg,{type:eg},(t,r)=>Math.max(...r.map(r=>r.evaluate(t)))],abs:[eg,[eg],(t,[r])=>Math.abs(r.evaluate(t))],round:[eg,[eg],(t,[r])=>{let i=r.evaluate(t);return i<0?-Math.round(-i):Math.round(i)}],floor:[eg,[eg],(t,[r])=>Math.floor(r.evaluate(t))],ceil:[eg,[eg],(t,[r])=>Math.ceil(r.evaluate(t))],"filter-==":[ey,[em,ew],(t,[r,i])=>t.properties()[r.value]===i.value],"filter-id-==":[ey,[ew],(t,[r])=>t.id()===r.value],"filter-type-==":[ey,[em],(t,[r])=>t.geometryType()===r.value],"filter-<":[ey,[em,ew],(t,[r,i])=>{let n=t.properties()[r.value],a=i.value;return typeof n==typeof a&&n<a}],"filter-id-<":[ey,[ew],(t,[r])=>{let i=t.id(),n=r.value;return typeof i==typeof n&&i<n}],"filter->":[ey,[em,ew],(t,[r,i])=>{let n=t.properties()[r.value],a=i.value;return typeof n==typeof a&&n>a}],"filter-id->":[ey,[ew],(t,[r])=>{let i=t.id(),n=r.value;return typeof i==typeof n&&i>n}],"filter-<=":[ey,[em,ew],(t,[r,i])=>{let n=t.properties()[r.value],a=i.value;return typeof n==typeof a&&n<=a}],"filter-id-<=":[ey,[ew],(t,[r])=>{let i=t.id(),n=r.value;return typeof i==typeof n&&i<=n}],"filter->=":[ey,[em,ew],(t,[r,i])=>{let n=t.properties()[r.value],a=i.value;return typeof n==typeof a&&n>=a}],"filter-id->=":[ey,[ew],(t,[r])=>{let i=t.id(),n=r.value;return typeof i==typeof n&&i>=n}],"filter-has":[ey,[ew],(t,[r])=>r.value in t.properties()],"filter-has-id":[ey,[],t=>null!==t.id()&&void 0!==t.id()],"filter-type-in":[ey,[ez(em)],(t,[r])=>r.value.indexOf(t.geometryType())>=0],"filter-id-in":[ey,[ez(ew)],(t,[r])=>r.value.indexOf(t.id())>=0],"filter-in-small":[ey,[em,ez(ew)],(t,[r,i])=>i.value.indexOf(t.properties()[r.value])>=0],"filter-in-large":[ey,[em,ez(ew)],(t,[r,i])=>(function(t,r,i,n){for(;i<=n;){let a=i+n>>1;if(r[a]===t)return!0;r[a]>t?n=a-1:i=a+1}return!1})(t.properties()[r.value],i.value,0,i.value.length-1)],all:{type:ey,overloads:[[[ey,ey],(t,[r,i])=>r.evaluate(t)&&i.evaluate(t)],[{type:ey},(t,r)=>{for(let i of r)if(!i.evaluate(t))return!1;return!0}]]},any:{type:ey,overloads:[[[ey,ey],(t,[r,i])=>r.evaluate(t)||i.evaluate(t)],[{type:ey},(t,r)=>{for(let i of r)if(i.evaluate(t))return!0;return!1}]]},"!":[ey,[ey],(t,[r])=>!r.evaluate(t)],"is-supported-script":[ey,[em],(t,[r])=>{let i=t.globals&&t.globals.isSupportedScript;return!i||i(r.evaluate(t))}],upcase:[em,[em],(t,[r])=>r.evaluate(t).toUpperCase()],downcase:[em,[em],(t,[r])=>r.evaluate(t).toLowerCase()],concat:[em,{type:ew},(t,r)=>r.map(r=>tu(r.evaluate(t))).join("")],split:[ez(em),[em,em],(t,[r,i])=>r.evaluate(t).split(i.evaluate(t))],join:[em,[ez(em),em],(t,[r,i])=>r.evaluate(t).join(i.evaluate(t))],"resolved-locale":[em,[e_],(t,[r])=>r.evaluate(t).resolvedLocale()]});var rj=class{constructor(t,r,i){this.expression=t,this._warningHistory={},this._evaluator=new tm,this._defaultValue=r?function(t){if("color"===t.type&&rk(t.default))return new e3(0,0,0,0);switch(t.type){case"color":return e3.parse(t.default)||null;case"padding":return e9.parse(t.default)||null;case"numberArray":return e7.parse(t.default)||null;case"colorArray":return te.parse(t.default)||null;case"variableAnchorOffsetCollection":return ti.parse(t.default)||null;case"projectionDefinition":return ta.parse(t.default)||null;default:return void 0===t.default?null:t.default}}(r):null,this._enumValues=r&&"enum"===r.type?r.values:null,this._globalState=i}evaluateWithoutErrorHandling(t,r,i,n,a,o){return this._globalState&&(t=rV(t,this._globalState)),this._evaluator.globals=t,this._evaluator.feature=r,this._evaluator.featureState=i,this._evaluator.canonical=n,this._evaluator.availableImages=a||null,this._evaluator.formattedSection=o,this.expression.evaluate(this._evaluator)}evaluate(t,r,i,n,a,o){this._globalState&&(t=rV(t,this._globalState)),this._evaluator.globals=t,this._evaluator.feature=r||null,this._evaluator.featureState=i||null,this._evaluator.canonical=n,this._evaluator.availableImages=a||null,this._evaluator.formattedSection=o||null;try{let t=this.expression.evaluate(this._evaluator);if(null==t||"number"==typeof t&&t!=t)return this._defaultValue;if(this._enumValues&&!(t in this._enumValues))throw new tt(`Expected value to be one of ${Object.keys(this._enumValues).map(t=>JSON.stringify(t)).join(", ")}, but found ${JSON.stringify(t)} instead.`);return t}catch(t){return!this._warningHistory[t.message]&&(this._warningHistory[t.message]=!0,"u">typeof console&&console.warn(t.message)),this._defaultValue}}};function r$(t){return Array.isArray(t)&&t.length>0&&"string"==typeof t[0]&&t[0]in ry}function rN(t,r,i){var n;let a,o=new ty(ry,rw,[],r?(n=r,a={color:ev,string:em,number:eg,enum:em,boolean:ey,formatted:eS,padding:eP,numberArray:eT,colorArray:eL,projectionDefinition:eb,resolvedImage:eM,variableAnchorOffsetCollection:eA},"array"===n.type?ez(a[n.value]||ew,n.length):a[n.type]):void 0),s=o.parse(t,void 0,void 0,void 0,r&&"string"===r.type?{typeAnnotation:"coerce"}:void 0);return s?rL(new rj(s,r,i)):rT(o.errors)}var rB=class{constructor(t,r,i){this.kind=t,this._styleExpression=r,this.isStateDependent="constant"!==t&&!rS(r.expression),this.globalStateRefs=rH(r.expression),this._globalState=i}evaluateWithoutErrorHandling(t,r,i,n,a,o){return this._globalState&&(t=rV(t,this._globalState)),this._styleExpression.evaluateWithoutErrorHandling(t,r,i,n,a,o)}evaluate(t,r,i,n,a,o){return this._globalState&&(t=rV(t,this._globalState)),this._styleExpression.evaluate(t,r,i,n,a,o)}},rG=class{constructor(t,r,i,n,a){this.kind=t,this.zoomStops=i,this._styleExpression=r,this.isStateDependent="camera"!==t&&!rS(r.expression),this.globalStateRefs=rH(r.expression),this.interpolationType=n,this._globalState=a}evaluateWithoutErrorHandling(t,r,i,n,a,o){return this._globalState&&(t=rV(t,this._globalState)),this._styleExpression.evaluateWithoutErrorHandling(t,r,i,n,a,o)}evaluate(t,r,i,n,a,o){return this._globalState&&(t=rV(t,this._globalState)),this._styleExpression.evaluate(t,r,i,n,a,o)}interpolationFactor(t,r,i){return this.interpolationType?tA.interpolationFactor(this.interpolationType,t,r,i):0}};function rW(t,r,i){let n=rN(t,r,i);if("error"===n.result)return n;let a=n.value.expression,o=r_(a);if(!o&&!rM(r))return rT([new ef("","data expressions not supported")]);let s=rP(a,["zoom"]);if(!s&&!rA(r))return rT([new ef("","zoom expressions not supported")]);let l=function t(r){let i=null;if(r instanceof tv)i=t(r.result);else if(r instanceof tk){for(let n of r.args)if(i=t(n))break}else(r instanceof tM||r instanceof tA)&&r.input instanceof rv&&"zoom"===r.input.name&&(i=r);return i instanceof ef||r.eachChild(r=>{let n=t(r);n instanceof ef?i=n:!i&&n?i=new ef("",'"zoom" expression may only be used as input to a top-level "step" or "interpolate" expression.'):i&&n&&i!==n&&(i=new ef("",'Only one zoom-based "step" or "interpolate" subexpression may be used in an expression.'))}),i}(a);if(!l&&!s)return rT([new ef("",'"zoom" expression may only be used as input to a top-level "step" or "interpolate" expression.')]);if(l instanceof ef)return rT([l]);if(l instanceof tA&&!rz(r))return rT([new ef("",'"interpolate" expressions cannot be used with this property')]);if(!l)return rL(o?new rB("constant",n.value,i):new rB("source",n.value,i));let u=l instanceof tA?l.interpolation:void 0;return rL(o?new rG("camera",n.value,l.labels,u,i):new rG("composite",n.value,l.labels,u,i))}var rU=class t{constructor(t,r){this._parameters=t,this._specification=r,ec(this,function t(r,i){var n;let a,o,s=r.stops&&"object"==typeof r.stops[0][0],l=s||void 0!==r.property,u=r.type||(rz(i)?"exponential":"interval"),p=function(t){switch(t.type){case"color":return e3.parse;case"padding":return e9.parse;case"numberArray":return e7.parse;case"colorArray":return te.parse;default:return null}}(i);if(p&&((r=ec({},r)).stops&&(r.stops=r.stops.map(t=>[t[0],p(t[1])])),r.default?r.default=p(r.default):r.default=p(i.default)),r.colorSpace&&"rgb"!==(n=r.colorSpace)&&"hcl"!==n&&"lab"!==n)throw Error(`Unknown color space: "${r.colorSpace}"`);let c=function(t){switch(t){case"exponential":return rR;case"interval":return rF;case"categorical":return rI;case"identity":return rD;default:throw Error(`Unknown function type "${t}"`)}}(u);if("categorical"===u){for(let t of(a=Object.create(null),r.stops))a[t[0]]=t[1];o=typeof r.stops[0][0]}if(s){let n={},a=[];for(let t=0;t<r.stops.length;t++){let i=r.stops[t],o=i[0].zoom;void 0===n[o]&&(n[o]={zoom:o,type:r.type,property:r.property,default:r.default,stops:[]},a.push(o)),n[o].stops.push([i[0].value,i[1]])}let o=[];for(let r of a)o.push([n[r].zoom,t(n[r],i)]);let s={name:"linear"};return{kind:"composite",interpolationType:s,interpolationFactor:tA.interpolationFactor.bind(void 0,s),zoomStops:o.map(t=>t[0]),evaluate:({zoom:t},n)=>rR({stops:o,base:r.base},i,t).evaluate(t,n)}}if(!s&&l)return{kind:"source",evaluate(t,n){let s=n&&n.properties?n.properties[r.property]:void 0;return void 0===s?rE(r.default,i.default):c(r,i,s,a,o)}};{let t="exponential"===u?{name:"exponential",base:void 0!==r.base?r.base:1}:null;return{kind:"camera",interpolationType:t,interpolationFactor:tA.interpolationFactor.bind(void 0,t),zoomStops:r.stops.map(t=>t[0]),evaluate:({zoom:t})=>c(r,i,t,a,o)}}}(this._parameters,this._specification))}static deserialize(r){return new t(r._parameters,r._specification)}static serialize(t){return{_parameters:t._parameters,_specification:t._specification}}};function rH(t,r=new Set){return t instanceof rm&&r.add(t.key),t.eachChild(t=>{rH(t,r)}),r}function rV(t,r){let{zoom:i,heatmapDensity:n,elevation:a,lineProgress:o,isSupportedScript:s,accumulated:l}=t??{};return{zoom:i,heatmapDensity:n,elevation:a,lineProgress:o,isSupportedScript:s,accumulated:l,globalState:r}}function rZ(t){if(!0===t||!1===t)return!0;if(!Array.isArray(t)||0===t.length)return!1;switch(t[0]){case"has":return t.length>=2&&"$id"!==t[1]&&"$type"!==t[1];case"in":return t.length>=3&&("string"!=typeof t[1]||Array.isArray(t[2]));case"!in":case"!has":case"none":return!1;case"==":case"!=":case">":case">=":case"<":case"<=":return 3!==t.length||Array.isArray(t[1])||Array.isArray(t[2]);case"any":case"all":for(let r of t.slice(1))if(!rZ(r)&&"boolean"!=typeof r)return!1;return!0;default:return!0}}let rq={type:"boolean",default:!1,transition:!1,"property-type":"data-driven",expression:{interpolated:!1,parameters:["zoom","feature"]}};function rK(t,r){return t<r?-1:+(t>r)}function rJ(t,r,i){switch(t){case"$type":return[`filter-type-${i}`,r];case"$id":return[`filter-id-${i}`,r];default:return[`filter-${i}`,t,r]}}function rY(t,r){if(0===r.length)return!1;switch(t){case"$type":return["filter-type-in",["literal",r]];case"$id":return["filter-id-in",["literal",r]];default:if(r.length>200&&!r.some(t=>typeof t!=typeof r[0]))return["filter-in-large",t,["literal",r.sort(rK)]];return["filter-in-small",t,["literal",r]]}}function rX(t){switch(t){case"$type":return!0;case"$id":return["filter-has-id"];default:return["filter-has",t]}}function rQ(t){return["!",t]}function r0(t){let r=t.key,i=t.value;return i?[new ep(r,i,"constants have been deprecated as of v8")]:[]}function r1(t){return t instanceof Number||t instanceof String||t instanceof Boolean?t.valueOf():t}function r2(t){if(Array.isArray(t))return t.map(r2);if(t instanceof Object&&!(t instanceof Number||t instanceof String||t instanceof Boolean)){let r={};for(let i in t)r[i]=r2(t[i]);return r}return r1(t)}function r3(t){let r=t.key,i=t.value,n=t.valueSpec||{},a=t.objectElementValidators||{},o=t.style,s=t.styleSpec,l=t.validateSpec,u=[],p=rC(i);if("object"!==p)return[new ep(r,i,`object expected, ${p} found`)];for(let t in i){let p,c=t.split(".")[0],f=eJ(n,c)||n["*"];if(eJ(a,c))p=a[c];else if(eJ(n,c)){if(void 0===i[t])continue;p=l}else if(a["*"])p=a["*"];else if(n["*"])p=l;else{u.push(new ep(r,i[t],`unknown property "${t}"`));continue}u=u.concat(p({key:(r?`${r}.`:r)+t,value:i[t],valueSpec:f,style:o,styleSpec:s,object:i,objectKey:t,validateSpec:l},i))}for(let t in n)!a[t]&&n[t].required&&void 0===n[t].default&&void 0===i[t]&&u.push(new ep(r,i,`missing required property "${t}"`));return u}function r4(t){let r=t.value,i=t.valueSpec,n=t.validateSpec,a=t.style,o=t.styleSpec,s=t.key,l=t.arrayElementValidator||n;if("array"!==rC(r))return[new ep(s,r,`array expected, ${rC(r)} found`)];if(i.length&&r.length!==i.length)return[new ep(s,r,`array length ${i.length} expected, length ${r.length} found`)];let u={type:i.value,values:i.values};o.$version<7&&(u.function=i.function),"object"===rC(i.value)&&(u=i.value);let p=[];for(let i=0;i<r.length;i++)p=p.concat(l({array:r,arrayIndex:i,value:r[i],valueSpec:u,validateSpec:t.validateSpec,style:a,styleSpec:o,key:`${s}[${i}]`}));return p}function r5(t){let r=t.key,i=t.value,n=t.valueSpec,a=rC(i);return("number"===a&&i!=i&&(a="NaN"),"number"!==a)?[new ep(r,i,`number expected, ${a} found`)]:"minimum"in n&&i<n.minimum?[new ep(r,i,`${i} is less than the minimum value ${n.minimum}`)]:"maximum"in n&&i>n.maximum?[new ep(r,i,`${i} is greater than the maximum value ${n.maximum}`)]:[]}function r6(t){let r,i,n,a=t.valueSpec,o=r1(t.value.type),s={},l="categorical"!==o&&void 0===t.value.property,u="array"===rC(t.value.stops)&&"array"===rC(t.value.stops[0])&&"object"===rC(t.value.stops[0][0]),p=r3({key:t.key,value:t.value,valueSpec:t.styleSpec.function,validateSpec:t.validateSpec,style:t.style,styleSpec:t.styleSpec,objectElementValidators:{stops:function(t){if("identity"===o)return[new ep(t.key,t.value,'identity function may not have a "stops" property')];let r=[],i=t.value;return r=r.concat(r4({key:t.key,value:i,valueSpec:t.valueSpec,validateSpec:t.validateSpec,style:t.style,styleSpec:t.styleSpec,arrayElementValidator:c})),"array"===rC(i)&&0===i.length&&r.push(new ep(t.key,i,"array must have at least one stop")),r},default:function(t){return t.validateSpec({key:t.key,value:t.value,valueSpec:a,validateSpec:t.validateSpec,style:t.style,styleSpec:t.styleSpec})}}});return"identity"===o&&l&&p.push(new ep(t.key,t.value,'missing required property "property"')),"identity"===o||t.value.stops||p.push(new ep(t.key,t.value,'missing required property "stops"')),"exponential"===o&&t.valueSpec.expression&&!rz(t.valueSpec)&&p.push(new ep(t.key,t.value,"exponential functions not supported")),t.styleSpec.$version>=8&&(l||rM(t.valueSpec)?l&&!rA(t.valueSpec)&&p.push(new ep(t.key,t.value,"zoom functions not supported")):p.push(new ep(t.key,t.value,"property functions not supported"))),("categorical"===o||u)&&void 0===t.value.property&&p.push(new ep(t.key,t.value,'"property" property is required')),p;function c(t){let r=[],o=t.value,l=t.key;if("array"!==rC(o))return[new ep(l,o,`array expected, ${rC(o)} found`)];if(2!==o.length)return[new ep(l,o,`array length 2 expected, length ${o.length} found`)];if(u){if("object"!==rC(o[0]))return[new ep(l,o,`object expected, ${rC(o[0])} found`)];if(void 0===o[0].zoom)return[new ep(l,o,"object stop key must have zoom")];if(void 0===o[0].value)return[new ep(l,o,"object stop key must have value")];if(n&&n>r1(o[0].zoom))return[new ep(l,o[0].zoom,"stop zoom values must appear in ascending order")];r1(o[0].zoom)!==n&&(n=r1(o[0].zoom),i=void 0,s={}),r=r.concat(r3({key:`${l}[0]`,value:o[0],valueSpec:{zoom:{}},validateSpec:t.validateSpec,style:t.style,styleSpec:t.styleSpec,objectElementValidators:{zoom:r5,value:f}}))}else r=r.concat(f({key:`${l}[0]`,value:o[0],valueSpec:{},validateSpec:t.validateSpec,style:t.style,styleSpec:t.styleSpec},o));return r$(r2(o[1]))?r.concat([new ep(`${l}[1]`,o[1],"expressions are not allowed in function stops.")]):r.concat(t.validateSpec({key:`${l}[1]`,value:o[1],valueSpec:a,validateSpec:t.validateSpec,style:t.style,styleSpec:t.styleSpec}))}function f(t,n){let l=rC(t.value),u=r1(t.value),p=null!==t.value?t.value:n;if(r){if(l!==r)return[new ep(t.key,p,`${l} stop domain type must match previous stop domain type ${r}`)]}else r=l;if("number"!==l&&"string"!==l&&"boolean"!==l)return[new ep(t.key,p,"stop domain value must be a number, string, or boolean")];if("number"!==l&&"categorical"!==o){let r=`number expected, ${l} found`;return rM(a)&&void 0===o&&(r+='\nIf you intended to use a categorical function, specify `"type": "categorical"`.'),[new ep(t.key,p,r)]}return"categorical"!==o||"number"!==l||isFinite(u)&&Math.floor(u)===u?"categorical"!==o&&"number"===l&&void 0!==i&&u<i?[new ep(t.key,p,"stop domain values must appear in ascending order")]:(i=u,"categorical"===o&&u in s)?[new ep(t.key,p,"stop domain values must be unique")]:(s[u]=!0,[]):[new ep(t.key,p,`integer expected, found ${u}`)]}}function r8(t){let r=("property"===t.expressionContext?rW:rN)(r2(t.value),t.valueSpec);if("error"===r.result)return r.value.map(r=>new ep(`${t.key}${r.key}`,t.value,r.message));let i=r.value.expression||r.value._styleExpression.expression;if("property"===t.expressionContext&&"text-font"===t.propertyKey&&!i.outputDefined())return[new ep(t.key,t.value,`Invalid data expression for "${t.propertyKey}". Output values must be contained as literals within the expression.`)];if("property"===t.expressionContext&&"layout"===t.propertyType&&!rS(i))return[new ep(t.key,t.value,'"feature-state" data expressions are not supported with layout properties.')];if("filter"===t.expressionContext&&!rS(i))return[new ep(t.key,t.value,'"feature-state" data expressions are not supported with filters.')];if(t.expressionContext&&0===t.expressionContext.indexOf("cluster")){if(!rP(i,["zoom","feature-state"]))return[new ep(t.key,t.value,'"zoom" and "feature-state" expressions are not supported with cluster properties.')];if("cluster-initial"===t.expressionContext&&!r_(i))return[new ep(t.key,t.value,"Feature data expressions are not supported with initial expression part of cluster properties.")]}return[]}function r9(t){let r=t.key,i=t.value,n=rC(i);return"string"!==n?[new ep(r,i,`color expected, ${n} found`)]:e3.parse(String(i))?[]:[new ep(r,i,`color expected, "${i}" found`)]}function r7(t){let r=t.key,i=t.value,n=t.valueSpec,a=[];return Array.isArray(n.values)?-1===n.values.indexOf(r1(i))&&a.push(new ep(r,i,`expected one of [${n.values.join(", ")}], ${JSON.stringify(i)} found`)):-1===Object.keys(n.values).indexOf(r1(i))&&a.push(new ep(r,i,`expected one of [${Object.keys(n.values).join(", ")}], ${JSON.stringify(i)} found`)),a}function ie(t){return rZ(r2(t.value))?r8(ec({},t,{expressionContext:"filter",valueSpec:{value:"boolean"}})):function t(r){let i,n=r.value,a=r.key;if("array"!==rC(n))return[new ep(a,n,`array expected, ${rC(n)} found`)];let o=r.styleSpec,s=[];if(n.length<1)return[new ep(a,n,"filter array must have at least 1 element")];switch(s=s.concat(r7({key:`${a}[0]`,value:n[0],valueSpec:o.filter_operator,style:r.style,styleSpec:r.styleSpec})),r1(n[0])){case"<":case"<=":case">":case">=":n.length>=2&&"$type"===r1(n[1])&&s.push(new ep(a,n,`"$type" cannot be use with operator "${n[0]}"`));case"==":case"!=":3!==n.length&&s.push(new ep(a,n,`filter array for operator "${n[0]}" must have 3 elements`));case"in":case"!in":n.length>=2&&"string"!==(i=rC(n[1]))&&s.push(new ep(`${a}[1]`,n[1],`string expected, ${i} found`));for(let t=2;t<n.length;t++)i=rC(n[t]),"$type"===r1(n[1])?s=s.concat(r7({key:`${a}[${t}]`,value:n[t],valueSpec:o.geometry_type,style:r.style,styleSpec:r.styleSpec})):"string"!==i&&"number"!==i&&"boolean"!==i&&s.push(new ep(`${a}[${t}]`,n[t],`string, number, or boolean expected, ${i} found`));break;case"any":case"all":case"none":for(let i=1;i<n.length;i++)s=s.concat(t({key:`${a}[${i}]`,value:n[i],style:r.style,styleSpec:r.styleSpec}));break;case"has":case"!has":i=rC(n[1]),2!==n.length?s.push(new ep(a,n,`filter array for "${n[0]}" operator must have 2 elements`)):"string"!==i&&s.push(new ep(`${a}[1]`,n[1],`string expected, ${i} found`))}return s}(t)}function it(t,r){let i,n=t.key,a=t.validateSpec,o=t.style,s=t.styleSpec,l=t.value,u=t.objectKey,p=s[`${r}_${t.layerType}`];if(!p)return[];let c=u.match(/^(.*)-transition$/);if("paint"===r&&c&&p[c[1]]&&p[c[1]].transition)return a({key:n,value:l,valueSpec:s.transition,style:o,styleSpec:s});let f=t.valueSpec||p[u];if(!f)return[new ep(n,l,`unknown property "${u}"`)];if("string"===rC(l)&&rM(f)&&!f.tokens&&(i=/^{([^}]+)}$/.exec(l)))return[new ep(n,l,`"${u}" does not support interpolation syntax
Use an identity property function instead: \`{ "type": "identity", "property": ${JSON.stringify(i[1])} }\`.`)];let d=[];return"symbol"===t.layerType&&"text-font"===u&&rk(r2(l))&&"identity"===r1(l.type)&&d.push(new ep(n,l,'"text-font" does not support identity functions')),d.concat(a({key:t.key,value:l,valueSpec:f,style:o,styleSpec:s,expressionContext:"property",propertyType:r,propertyKey:u}))}function ir(t){return it(t,"paint")}function ii(t){return it(t,"layout")}function ia(t){let r=[],i=t.value,n=t.key,a=t.style,o=t.styleSpec;if("object"!==rC(i))return[new ep(n,i,`object expected, ${rC(i)} found`)];i.type||i.ref||r.push(new ep(n,i,'either "type" or "ref" is required'));let s=r1(i.type),l=r1(i.ref);if(i.id){let o=r1(i.id);for(let s=0;s<t.arrayIndex;s++){let t=a.layers[s];r1(t.id)===o&&r.push(new ep(n,i.id,`duplicate layer id "${i.id}", previously used at line ${t.id.__line__}`))}}if("ref"in i){let t;["type","source","source-layer","filter","layout"].forEach(t=>{t in i&&r.push(new ep(n,i[t],`"${t}" is prohibited for ref layers`))}),a.layers.forEach(r=>{r1(r.id)===l&&(t=r)}),t?t.ref?r.push(new ep(n,i.ref,"ref cannot reference another ref layer")):s=r1(t.type):r.push(new ep(n,i.ref,`ref layer "${l}" not found`))}else if("background"!==s)if(i.source){let t=a.sources&&a.sources[i.source],o=t&&r1(t.type);t?"vector"===o&&"raster"===s?r.push(new ep(n,i.source,`layer "${i.id}" requires a raster source`)):"raster-dem"!==o&&"hillshade"===s||"raster-dem"!==o&&"color-relief"===s?r.push(new ep(n,i.source,`layer "${i.id}" requires a raster-dem source`)):"raster"===o&&"raster"!==s?r.push(new ep(n,i.source,`layer "${i.id}" requires a vector source`)):"vector"!==o||i["source-layer"]?"raster-dem"===o&&"hillshade"!==s&&"color-relief"!==s?r.push(new ep(n,i.source,"raster-dem source can only be used with layer type 'hillshade' or 'color-relief'.")):"line"===s&&i.paint&&i.paint["line-gradient"]&&("geojson"!==o||!t.lineMetrics)&&r.push(new ep(n,i,`layer "${i.id}" specifies a line-gradient, which requires a GeoJSON source with \`lineMetrics\` enabled.`)):r.push(new ep(n,i,`layer "${i.id}" must specify a "source-layer"`)):r.push(new ep(n,i.source,`source "${i.source}" not found`))}else r.push(new ep(n,i,'missing required property "source"'));return"raster"===s&&i.paint?.resampling&&i.paint?.["raster-resampling"]&&r.push(new ep(n,i.paint,`layer "${i.id}" redundantly specifies "resampling" and "raster-resampling" paint properties, but only one is allowed. It is advised to use "resampling".`)),r=r.concat(r3({key:n,value:i,valueSpec:o.layer,style:t.style,styleSpec:t.styleSpec,validateSpec:t.validateSpec,objectElementValidators:{"*":()=>[],type:()=>t.validateSpec({key:`${n}.type`,value:i.type,valueSpec:o.layer.type,style:t.style,styleSpec:t.styleSpec,validateSpec:t.validateSpec,object:i,objectKey:"type"}),filter:ie,layout:t=>r3({layer:i,key:t.key,value:t.value,style:t.style,styleSpec:t.styleSpec,validateSpec:t.validateSpec,objectElementValidators:{"*":t=>ii(ec({layerType:s},t))}}),paint:t=>r3({layer:i,key:t.key,value:t.value,style:t.style,styleSpec:t.styleSpec,validateSpec:t.validateSpec,objectElementValidators:{"*":t=>ir(ec({layerType:s},t))}})}}))}function io(t){let r=t.value,i=t.key,n=rC(r);return"string"!==n?[new ep(i,r,`string expected, ${n} found`)]:[]}let is={promoteId:function({key:t,value:r}){if("string"===rC(r))return io({key:t,value:r});{let i=[];for(let n in r)i.push(...io({key:`${t}.${n}`,value:r[n]}));return i}}};function il(t){let r,i=t.value,n=t.key,a=t.styleSpec,o=t.style,s=t.validateSpec;if(!i.type)return[new ep(n,i,'"type" is required')];let l=r1(i.type);switch(l){case"vector":case"raster":return r3({key:n,value:i,valueSpec:a[`source_${l.replace("-","_")}`],style:t.style,styleSpec:a,objectElementValidators:is,validateSpec:s});case"raster-dem":return function(t){let r=t.sourceName??"",i=t.value,n=t.styleSpec,a=n.source_raster_dem,o=t.style,s=[],l=rC(i);if(void 0===i)return s;if("object"!==l)return s.push(new ep("source_raster_dem",i,`object expected, ${l} found`)),s;let u="custom"===r1(i.encoding),p=["redFactor","greenFactor","blueFactor","baseShift"],c=t.value.encoding?`"${t.value.encoding}"`:"Default";for(let l in i)!u&&p.includes(l)?s.push(new ep(l,i[l],`In "${r}": "${l}" is only valid when "encoding" is set to "custom". ${c} encoding found`)):a[l]?s=s.concat(t.validateSpec({key:l,value:i[l],valueSpec:a[l],validateSpec:t.validateSpec,style:o,styleSpec:n})):s.push(new ep(l,i[l],`unknown property "${l}"`));return s}({sourceName:n,value:i,style:t.style,styleSpec:a,validateSpec:s});case"geojson":if(r=r3({key:n,value:i,valueSpec:a.source_geojson,style:o,styleSpec:a,validateSpec:s,objectElementValidators:is}),i.cluster)for(let t in i.clusterProperties){let[a,o]=i.clusterProperties[t],l="string"==typeof a?[a,["accumulated"],["get",t]]:a;r.push(...r8({key:`${n}.${t}.map`,value:o,validateSpec:s,expressionContext:"cluster-map"})),r.push(...r8({key:`${n}.${t}.reduce`,value:l,validateSpec:s,expressionContext:"cluster-reduce"}))}return r;case"video":return r3({key:n,value:i,valueSpec:a.source_video,style:o,validateSpec:s,styleSpec:a});case"image":return r3({key:n,value:i,valueSpec:a.source_image,style:o,validateSpec:s,styleSpec:a});case"canvas":return[new ep(n,null,"Please use runtime APIs to add canvas sources, rather than including them in stylesheets.","source.canvas")];default:return r7({key:`${n}.type`,value:i.type,valueSpec:{values:["vector","raster","raster-dem","geojson","video","image"]},style:o,validateSpec:s,styleSpec:a})}}function iu(t){let r=t.value,i=t.styleSpec,n=i.light,a=t.style,o=[],s=rC(r);if(void 0===r)return o;if("object"!==s)return o.concat([new ep("light",r,`object expected, ${s} found`)]);for(let s in r){let l=s.match(/^(.*)-transition$/);o=l&&n[l[1]]&&n[l[1]].transition?o.concat(t.validateSpec({key:s,value:r[s],valueSpec:i.transition,validateSpec:t.validateSpec,style:a,styleSpec:i})):n[s]?o.concat(t.validateSpec({key:s,value:r[s],valueSpec:n[s],validateSpec:t.validateSpec,style:a,styleSpec:i})):o.concat([new ep(s,r[s],`unknown property "${s}"`)])}return o}function ip(t){let r=t.value,i=t.styleSpec,n=i.sky,a=t.style,o=rC(r);if(void 0===r)return[];if("object"!==o)return[new ep("sky",r,`object expected, ${o} found`)];let s=[];for(let o in r)s=n[o]?s.concat(t.validateSpec({key:o,value:r[o],valueSpec:n[o],style:a,styleSpec:i})):s.concat([new ep(o,r[o],`unknown property "${o}"`)]);return s}function ic(t){let r=t.value,i=t.styleSpec,n=i.terrain,a=t.style,o=[],s=rC(r);if(void 0===r)return o;if("object"!==s)return o.concat([new ep("terrain",r,`object expected, ${s} found`)]);for(let s in r)o=n[s]?o.concat(t.validateSpec({key:s,value:r[s],valueSpec:n[s],validateSpec:t.validateSpec,style:a,styleSpec:i})):o.concat([new ep(s,r[s],`unknown property "${s}"`)]);return o}function id(t){let r=[],i=t.value,n=t.key;if(!Array.isArray(i))return io({key:n,value:i});{let a=[],o=[];for(let s in i)i[s].id&&a.includes(i[s].id)&&r.push(new ep(n,i,`all the sprites' ids must be unique, but ${i[s].id} is duplicated`)),a.push(i[s].id),i[s].url&&o.includes(i[s].url)&&r.push(new ep(n,i,`all the sprites' URLs must be unique, but ${i[s].url} is duplicated`)),o.push(i[s].url),r=r.concat(r3({key:`${n}[${s}]`,value:i[s],valueSpec:{id:{type:"string",required:!0},url:{type:"string",required:!0}},validateSpec:t.validateSpec}));return r}}function ih(t){return!!t&&t.constructor===Object}function ig(t){return ih(t.value)?[]:[new ep(t.key,t.value,`object expected, ${rC(t.value)} found`)]}let im={"*":()=>[],array:r4,boolean:function(t){let r=t.value,i=t.key,n=rC(r);return"boolean"!==n?[new ep(i,r,`boolean expected, ${n} found`)]:[]},number:r5,color:r9,constants:r0,enum:r7,filter:ie,function:r6,layer:ia,object:r3,source:il,light:iu,sky:ip,terrain:ic,projection:function(t){let r=t.value,i=t.styleSpec,n=i.projection,a=t.style,o=rC(r);if(void 0===r)return[];if("object"!==o)return[new ep("projection",r,`object expected, ${o} found`)];let s=[];for(let o in r)s=n[o]?s.concat(t.validateSpec({key:o,value:r[o],valueSpec:n[o],style:a,styleSpec:i})):s.concat([new ep(o,r[o],`unknown property "${o}"`)]);return s},projectionDefinition:function(t){var r;let i=t.key,n=t.value,a=rC(n=n instanceof String?n.valueOf():n);return"array"!==a||Array.isArray(r=n)&&3===r.length&&"string"==typeof r[0]&&"string"==typeof r[1]&&"number"==typeof r[2]||["interpolate","step","literal"].includes(n[0])?["array","string"].includes(a)?[]:[new ep(i,n,`projection expected, invalid type "${a}" found`)]:[new ep(i,n,`projection expected, invalid array ${JSON.stringify(n)} found`)]},string:io,formatted:function(t){return 0===io(t).length?[]:r8(t)},resolvedImage:function(t){return 0===io(t).length?[]:r8(t)},padding:function(t){let r=t.key,i=t.value;if("array"!==rC(i))return r5({key:r,value:i,valueSpec:{}});{if(i.length<1||i.length>4)return[new ep(r,i,`padding requires 1 to 4 values; ${i.length} values found`)];let n={type:"number"},a=[];for(let o=0;o<i.length;o++)a=a.concat(t.validateSpec({key:`${r}[${o}]`,value:i[o],validateSpec:t.validateSpec,valueSpec:n}));return a}},numberArray:function(t){let r=t.key,i=t.value;if("array"!==rC(i))return r5({key:r,value:i,valueSpec:{}});{let n={type:"number"};if(i.length<1)return[new ep(r,i,"array length at least 1 expected, length 0 found")];let a=[];for(let o=0;o<i.length;o++)a=a.concat(t.validateSpec({key:`${r}[${o}]`,value:i[o],validateSpec:t.validateSpec,valueSpec:n}));return a}},colorArray:function(t){let r=t.key,i=t.value;if("array"!==rC(i))return r9({key:r,value:i,valueSpec:{}});{if(i.length<1)return[new ep(r,i,"array length at least 1 expected, length 0 found")];let t=[];for(let n=0;n<i.length;n++)t=t.concat(r9({key:`${r}[${n}]`,value:i[n],valueSpec:{}}));return t}},variableAnchorOffsetCollection:function(t){let r=t.key,i=t.value,n=rC(i),a=t.styleSpec;if("array"!==n||i.length<1||i.length%2!=0)return[new ep(r,i,"variableAnchorOffsetCollection requires a non-empty array of even length")];let o=[];for(let n=0;n<i.length;n+=2)o=(o=o.concat(r7({key:`${r}[${n}]`,value:i[n],valueSpec:a.layout_symbol["text-anchor"]}))).concat(r4({key:`${r}[${n+1}]`,value:i[n+1],valueSpec:{length:2,value:"number"},validateSpec:t.validateSpec,style:t.style,styleSpec:a}));return o},sprite:id,state:ig,fontFaces:function(t){let r=t.key,i=t.value,n=t.validateSpec,a=t.styleSpec,o=t.style;if(!ih(i))return[new ep(r,i,`object expected, ${rC(i)} found`)];let s=[];for(let t in i){let l=i[t],u=rC(l);if("string"===u)s.push(...io({key:`${r}.${t}`,value:l}));else if("array"===u){let i={url:{type:"string",required:!0},"unicode-range":{type:"array",value:"string"}};for(let[u,p]of l.entries())s.push(...r3({key:`${r}.${t}[${u}]`,value:p,valueSpec:i,styleSpec:a,style:o,validateSpec:n}))}else s.push(new ep(`${r}.${t}`,l,`string or array expected, ${u} found`))}return s}};function iy(t){let r=t.value,i=t.valueSpec,n=t.styleSpec;return(t.validateSpec=iy,i.expression&&rk(r1(r)))?r6(t):i.expression&&r$(r2(r))?r8(t):i.type&&im[i.type]?im[i.type](t):r3(ec({},t,{valueSpec:i.type?n[i.type]:i}))}function iv(t){let r=t.value,i=t.key,n=io(t);return n.length||(-1===r.indexOf("{fontstack}")&&n.push(new ep(i,r,'"glyphs" url must include a "{fontstack}" token')),-1===r.indexOf("{range}")&&n.push(new ep(i,r,'"glyphs" url must include a "{range}" token'))),n}function ib(t,r=ee){let i=[];return i=i.concat(iy({key:"",value:t,valueSpec:r.$root,styleSpec:r,style:t,validateSpec:iy,objectElementValidators:{glyphs:iv,"*":()=>[]}})),t.constants&&(i=i.concat(r0({key:"constants",value:t.constants,style:t,styleSpec:r,validateSpec:iy}))),iw(i)}function ix(t){return function(r){return t(Object.assign({},r,{validateSpec:iy}))}}function iw(t){return[].concat(t).sort((t,r)=>t.line-r.line)}function i_(t){return function(...r){return iw(t.apply(this,r))}}ib.source=i_(ix(il)),ib.sprite=i_(ix(id)),ib.glyphs=i_(ix(iv)),ib.light=i_(ix(iu)),ib.sky=i_(ix(ip)),ib.terrain=i_(ix(ic)),ib.state=i_(ix(ig)),ib.layer=i_(ix(ia)),ib.filter=i_(ix(ie)),ib.paintProperty=i_(ix(ir)),ib.layoutProperty=i_(ix(ii));let iS=function(t,r,i){if(rk(t))return new rU(t,r);if(r$(t)){let n=rW(t,r,i);if("error"===n.result)throw Error(n.value.map(t=>`${t.key}: ${t.message}`).join(", "));return n.value}{let i=t;return"color"===r.type&&"string"==typeof t?i=e3.parse(t):"padding"===r.type&&("number"==typeof t||Array.isArray(t))?i=e9.parse(t):"numberArray"===r.type&&("number"==typeof t||Array.isArray(t))?i=e7.parse(t):"colorArray"===r.type&&("string"==typeof t||Array.isArray(t))?i=te.parse(t):"variableAnchorOffsetCollection"===r.type&&Array.isArray(t)?i=ti.parse(t):"projectionDefinition"===r.type&&"string"==typeof t&&(i=ta.parse(t)),{globalStateRefs:new Set,_globalState:null,kind:"constant",evaluate:()=>i}}};var iP=i(591222),iL=i(858682),iT=i(902143);function iM(t){let r=Object.values(t).filter(t=>"number"==typeof t);return Object.entries(t).filter(([t,i])=>-1===r.indexOf(+t)).map(([t,r])=>r)}function iA(t,r="|"){return t.map(t=>iq(t)).join(r)}function iz(t,r){return"bigint"==typeof r?r.toString():r}class iC{constructor(t){this._getter=t,this._value=void 0}get value(){let t=this._getter;return void 0!==t&&(this._value=t(),this._getter=void 0),this._value}}function ik(t){let r=+!!t.startsWith("^"),i=t.endsWith("$")?t.length-1:t.length;return t.slice(r,i)}function iO(t,r,i){Object.defineProperty(t,r,{value:i,writable:!0,enumerable:!0,configurable:!0})}function iE(t){let r=Object.getOwnPropertyDescriptor(t,"shape");return r?.get?r.get.raw:r?.value}function iI(t){return iE(t._zod.def)??t._zod.def.shape}function iF(t,r,i){Object.defineProperty(t,r,{get(){let t=i();return iO(this,r,t),t},enumerable:!0,configurable:!0})}function iR(t,r,i){r in t?iO(t,r,i):t[r]=i}function iD(t,r,i,n){let a=iI(r);for(let o of i){let i=Object.getOwnPropertyDescriptor(a,o);i.enumerable&&(i.get?iF(t,o,()=>{let t=r._zod.def.shape[o];return n?n(t,o):t}):iR(t,o,n?n(i.value,o):i.value))}}function ij(...t){let r={};for(let i of t)Object.assign(r,Object.getOwnPropertyDescriptors(i));return Object.defineProperties({},r)}let i$="captureStackTrace"in Error?Error.captureStackTrace:(...t)=>{};function iN(t){return"object"==typeof t&&null!==t&&!Array.isArray(t)}let iB=new iC(()=>{if(np.jitless||"u">typeof navigator&&navigator?.userAgent?.includes("Cloudflare"))return!1;try{return Function(""),!0}catch(t){return!1}});function iG(t){if(!1===iN(t))return!1;let r=t.constructor;if(void 0===r||"function"!=typeof r)return!0;let i=r.prototype;return!1!==iN(i)&&!1!==Object.prototype.hasOwnProperty.call(i,"isPrototypeOf")}function iW(t){return iG(t)?{...t}:Array.isArray(t)?[...t]:t instanceof Map?new Map(t):t instanceof Set?new Set(t):t}let iU=new Set(["string","number","symbol"]);function iH(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function iV(t,r,i){let n=new t._zod.constr(r??t._zod.def);return(!r||i?.parent)&&(n._zod.parent=t),n}function iZ(t){if(!t)return{};if("string"==typeof t)return{error:()=>t};if(t?.message!==void 0){if(t?.error!==void 0)throw Error("Cannot specify both `message` and `error` params");t.error=t.message}return(delete t.message,"string"==typeof t.error)?{...t,error:()=>t.error}:t}function iq(t){return"bigint"==typeof t?t.toString()+"n":"string"==typeof t?`"${t}"`:`${t}`}let iK={safeint:[Number.MIN_SAFE_INTEGER,Number.MAX_SAFE_INTEGER],int32:[-0x80000000,0x7fffffff],uint32:[0,0xffffffff],float32:[-34028234663852886e22,34028234663852886e22],float64:[-Number.MAX_VALUE,Number.MAX_VALUE]},iJ={int64:[BigInt("-9223372036854775808"),BigInt("9223372036854775807")],uint64:[BigInt(0),BigInt("18446744073709551615")]};function iY(t,r){let i=iI(t),n=[];for(let t of Reflect.ownKeys(r)){if(!Object.getOwnPropertyDescriptor(i,t)?.enumerable)throw Error(`Unrecognized key: "${String(t)}"`);r[t]&&n.push(t)}return n}function iX(t,r){let i={};iD(i,t,Reflect.ownKeys(iI(t)));for(let t of Reflect.ownKeys(r)){let n=Object.getOwnPropertyDescriptor(r,t);n.enumerable&&(n.get?iF(i,t,()=>r[t]):iR(i,t,n.value))}return i}function iQ(t,r,i,n="partial"){let a=r._zod.def.checks;if(a&&a.length>0)throw Error(`.${n}() cannot be used on object schemas containing refinements`);let o=i?new Set(iY(r,i)):void 0,s={};return iD(s,r,Reflect.ownKeys(iI(r)),t&&((r,i)=>o&&!o.has(i)?r:new t({type:"optional",innerType:r}))),iV(r,ij(r._zod.def,{shape:s,checks:[]}))}function i0(t,r=0){if(!0===t.aborted)return!0;for(let i=r;i<t.issues.length;i++)if(t.issues[i]?.continue!==!0)return!0;return!1}function i1(t,r){return r.map(r=>(r.path??(r.path=[]),r.path.unshift(t),r))}function i2(t){return"string"==typeof t?t:t?.message}function i3(t){let r=[];for(let i of t??[]){let t=i._zod.def;if(!/_(length|size)$|_equals$/.test(t.check))break;let n=t.maximum??t.length??t.size;n>=0&&r.push([n,i])}return r}function i4(t,r,i){var n;for(let a=r;a<t.length;a++)(n=t[a]).schema??(n.schema=i)}function i5(t,r,i){let n=t.inst?._zod?.traits;n?.has("$ZodType")&&(n.has("$ZodCheck")?t.schema??(t.schema=t.inst):t.schema=t.inst);let a=t.schema!==t.inst?t.schema?._zod.def?.error:void 0,o=t.message?t.message:i2(t.inst?._zod.def?.error?.(t))??i2(a?.(t))??i2(r?.error?.(t))??i2(i.customError?.(t))??i2(i.localeError?.(t))??"Invalid input",s={};for(let r of Object.keys(t))"inst"!==r&&"schema"!==r&&"continue"!==r&&"input"!==r&&"__proto__"!==r&&(s[r]=t[r]);return s.path??(s.path=[]),s.message=o,r?.reportInput&&(s.input=t.input),s}let i6=/[\uD800-\uDBFF]/;function i8(t){let r=t.length;if(!i6.test(t))return r;let i=r;for(let n=0;n<r-1;n++)(64512&t.charCodeAt(n))==55296&&(64512&t.charCodeAt(n+1))==56320&&(i--,n++);return i}function i9(t){return Array.isArray(t)?"array":"string"==typeof t?"string":"unknown"}function i7(...t){let[r,i,n]=t;return"string"==typeof r?{message:r,code:"custom",input:i,inst:n}:{...r}}function ne(t,r,i,n=!0){return Object.defineProperty(t,r,{configurable:!0,writable:!0,enumerable:n,value:i}),i}function nt(t,r){for(let i in t){let n=t[i];Object.defineProperty(r,i,{configurable:!0,enumerable:!0,get(){return ne(this,i,n(this))},set(t){ne(this,i,t)}})}return r}let nr=!1,ni={configurable:!0,get(){nr=!0}};function nn(t,r,i){let a=Object.getPrototypeOf(t._zod);if(r in a&&n!==t._zod){n=void 0;return}n=t._zod,Object.defineProperty(a,r,{configurable:!0,get(){Object.defineProperty(this,r,ni);let t=nr;nr=!1;try{let n=i(this);return nr?delete this[r]:Object.defineProperty(this,r,{configurable:!0,writable:!0,value:n}),nr=nr||t,n}catch(i){throw delete this[r],nr=nr||t,i}},set(t){Object.defineProperty(this,r,{configurable:!0,writable:!0,value:t})}})}let na={value:void 0,enumerable:!1},no="captureStackTrace"in Error?Error:null;function ns(t,r,i,n){function a(t){this.def=t,this.constr=p,this.traits=new Set}a.prototype={};let o=i&&new WeakSet;function s(n,s){if(n._zod){if(n._zod.traits.has(t))return}else{na.value=new a(s);try{Object.defineProperty(n,"_zod",na)}finally{na.value=void 0}}if(n._zod.traits.add(t),r(n,s),o){let t=Object.getPrototypeOf(n),r=n._zod.constr.prototype,a=t;for(;a&&a!==r;)a=Object.getPrototypeOf(a);let s=a??t;if(!o.has(s)){o.add(s);for(let t in i){let r=Object.getOwnPropertyDescriptor(i,t);r.get?Object.defineProperty(s,t,{...r,enumerable:!1}):function(t,r,i){Object.defineProperty(t,r,{configurable:!0,get(){return this==null?i:ne(this,r,i.bind(this))},set(t){ne(this,r,t)}})}(s,t,r.value)}}}let l=p.prototype;for(let t in l)Object.prototype.hasOwnProperty.call(l,t)&&(t in n||(n[t]=l[t].bind(n)))}let l=n?.Parent??Object;class u extends l{}function p(t){let r=n?.Parent?function(t){let r=no;if(r){let i=r.stackTraceLimit;if("number"==typeof i){try{r.stackTraceLimit=0}catch{return no=null,new t}try{return new t}finally{r.stackTraceLimit=i}}}return new t}(u):this;s(r,t);let i=r._zod.deferred;if(i){for(let t of i)t();r._zod.deferred=void 0}let a=globalThis.__zod_globalConfig?.postProcessor;return a&&a(r),r}return Object.defineProperty(u,"name",{value:t}),Object.defineProperty(p,"init",{value:s}),Object.defineProperty(p,Symbol.hasInstance,{value:r=>!!n?.Parent&&r instanceof n.Parent||r?._zod?.traits?.has(t)}),Object.defineProperty(p,"name",{value:t}),p}class nl extends Error{constructor(){super("Encountered Promise during synchronous parse. Use .parseAsync() instead.")}}class nu extends Error{constructor(t){super(`Encountered unidirectional transform during encode: ${t}`),this.name="ZodEncodeError"}}(g=globalThis).__zod_globalConfig??(g.__zod_globalConfig={});let np=globalThis.__zod_globalConfig;function nc(t){return t&&Object.assign(np,t),np}class nf extends Error{constructor(){super("Cannot parse a reference cycle that closes through a transform"),this.name="ZodCyclicError"}}let nd="~memo",nh=[];function ng(t){return null!==t&&"object"==typeof t}function nm(t){return t.map(t=>t.path?{...t,path:t.path.slice()}:{...t})}let ny=new WeakMap,nv=[],nb={alloc(t,r,i){let n=a;if(!n)return i;a=void 0;let o={value:i,issues:null};return n.set(r.value,o),nv.push(o),i},guard(t){var r;(r=t._zod).deferred??(r.deferred=[]),t._zod.deferred.push(()=>{let r=t._zod.parse,i=(t,i)=>{var n,a;let o;if("backward"!==i.direction&&(n=i,a=t.value,void 0!==(o=n[nd]?.backEdges)&&ng(a)&&o.has(a)))throw new nf;return r(t,i)};t._zod.parse=i,t._zod.run===r&&(t._zod.run=i)})},attach(t){var r;let i,n,o,s=!1;(r=t._zod).deferred??(r.deferred=[]),t._zod.deferred.push(()=>{let r=t._zod.parse,l=(u,p)=>{let c;if(void 0===i){let n=function t(r,i,n){var a,o;let s=ny.get(r);if(void 0!==s)return 2*!!s;if(i.has(r))return 2;i.add(r);let l=0,u=r=>{if(2!==l&&r?._zod){let a=t(r,i,n);a>l&&(l=a)}},p=t=>{t>l&&(l=t)},c=r._zod.def;switch(c.type){case"object":{let r=iE(c);p(r?((r,a)=>{let o=0;for(let s of Reflect.ownKeys(r)){let l=Object.getOwnPropertyDescriptor(r,s);if(a&&!l.enumerable)continue;let u=l.get?1:l.value?._zod?t(l.value,i,n):0;u>o&&(o=u)}return o})(r,!0):1),u(c.catchall);break}case"array":u(c.element);break;case"tuple":for(let t of c.items)u(t);u(c.rest);break;case"record":case"map":u(c.keyType),u(c.valueType);break;case"set":u(c.valueType);break;case"union":for(let t of c.options)u(t);break;case"intersection":u(c.left),u(c.right);break;case"optional":case"nullable":case"default":case"prefault":case"catch":case"readonly":case"nonoptional":case"promise":case"success":u(c.innerType);break;case"pipe":u(c.in),u(c.out);break;case"function":u(c.input),u(c.output);break;case"lazy":{let a=c._cachedInner??(n?r._zod.innerType:void 0);p(a?t(a,i,!1):1);break}case"template_literal":case"string":case"number":case"int":case"boolean":case"bigint":case"symbol":case"undefined":case"null":case"void":case"never":case"any":case"unknown":case"date":case"nan":case"enum":case"literal":case"file":case"transform":case"custom":break;default:for(let t in c){let r=Object.getOwnPropertyDescriptor(c,t);if(!r||r.get)continue;let i=r.value;if(i&&"object"==typeof i){if(i._zod)u(i);else if(Array.isArray(i))for(let t of i)u(t)}}}return i.delete(r),a=r,1!==(o=l)&&ny.set(a,2===o),o}(t,new Set,!1);if(0===n)return t._zod.parse=r,t._zod.run===l&&(t._zod.run=r),r(u,p);2===n||s?i=!0:s=!0}let f=u.value;if(!ng(f))return r(u,p);let d=p[nd];if(d||(d={buckets:new WeakMap,backEdges:void 0},p[nd]=d),n===p)c=o;else{var h;let r;(r=(h=d).buckets.get(t))||(r=new WeakMap,h.buckets.set(t,r)),c=r,n=p,o=c}let g=c.get(f);if(g)return u.value=g.value,g.issues?g.issues.length&&u.issues.push(...nm(g.issues)):(u.memo=!0,d.backEdges??(d.backEdges=new WeakSet),d.backEdges.add(g.value)),u;a=c;let m=nv.length,y=r(u,p);a=void 0;let v=nv.length>m?nv.pop():void 0;return y instanceof Promise?y.then(t=>(v&&(v.issues=t.issues.length?nm(t.issues):nh),t)):(v&&(v.issues=y.issues.length?nm(y.issues):nh),y)};t._zod.parse=l,t._zod.run===r&&(t._zod.run=l)})}},nx=/^[cC][0-9a-z]{6,}$/,nw=/^[0-9a-z]+$/,n_=/^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/,nS=/^[0-9a-vA-V]{20}$/,nP=/^[A-Za-z0-9]{27}$/,nL=/^[a-zA-Z0-9_-]{21}$/,nT=/^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/,nM=/^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/,nA=t=>t?RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${t}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`):/^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/,nz=/^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/,nC=/^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/,nk=/^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/,nO=/^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/,nE=/^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/,nI=/^https?$/,nF=/^\+[1-9]\d{6,14}$/,nR="(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))",nD=RegExp(`^${nR}$`);function nj(t){let r="(?:[01]\\d|2[0-3]):[0-5]\\d";return"number"==typeof t.precision?-1===t.precision?`${r}`:0===t.precision?`${r}:[0-5]\\d`:`${r}:[0-5]\\d\\.\\d{${t.precision}}`:t.seconds?`${r}:[0-5]\\d(?:\\.\\d+)?`:`${r}(?::[0-5]\\d(?:\\.\\d+)?)?`}let n$=/^[\s\S]{0,}$/,nN=/^-?\d+$/,nB=/^-?\d+(?:\.\d+)?$/,nG=/^[^A-Z]*$/,nW=/^[^a-z]*$/,nU=ns("$ZodCheck",(t,r)=>{var i;t._zod??(t._zod={}),t._zod.def=r,(i=t._zod).onattach??(i.onattach=[])}),nH=t=>{let r=t.value;return null!=r&&void 0!==r.length},nV={number:"number",bigint:"bigint",object:"date"},nZ=ns("$ZodCheckLessThan",(t,r)=>{nU.init(t,r);let i=nV[typeof r.value];t._zod.check=n=>{(r.inclusive?n.value<=r.value:n.value<r.value)||n.issues.push({origin:nV[typeof n.value]??i,code:"too_big",maximum:"object"==typeof r.value?r.value.getTime():r.value,input:n.value,inclusive:r.inclusive,inst:t,continue:!r.abort})}}),nq=ns("$ZodCheckGreaterThan",(t,r)=>{nU.init(t,r);let i=nV[typeof r.value];t._zod.check=n=>{(r.inclusive?n.value>=r.value:n.value>r.value)||n.issues.push({origin:nV[typeof n.value]??i,code:"too_small",minimum:"object"==typeof r.value?r.value.getTime():r.value,input:n.value,inclusive:r.inclusive,inst:t,continue:!r.abort})}}),nK=ns("$ZodCheckMultipleOf",(t,r)=>{nU.init(t,r),t._zod.check=i=>{let n,a,o;if(typeof i.value!=typeof r.value)throw Error("Cannot mix number and bigint in multiple_of check.");("bigint"==typeof i.value?r.value!==BigInt(0)&&i.value%r.value===BigInt(0):0==(a=Math.round(n=i.value/r.value),o=4*Number.EPSILON*Math.max(Math.abs(n),1),Math.abs(n-a)<o?0:n-a))||i.issues.push({origin:typeof i.value,code:"not_multiple_of",divisor:r.value,input:i.value,inst:t,continue:!r.abort})}}),nJ=ns("$ZodCheckNumberFormat",(t,r)=>{nU.init(t,r),r.format=r.format||"float64";let i=r.format?.includes("int"),n=i?"int":"number",[a,o]=iK[r.format];t._zod.check=s=>{let l=s.value;if(i){if(!Number.isInteger(l))return void s.issues.push({expected:n,format:r.format,code:"invalid_type",continue:!1,input:l,inst:t});if(!Number.isSafeInteger(l))return void(l>0?s.issues.push({input:l,code:"too_big",maximum:Number.MAX_SAFE_INTEGER,note:"Integers must be within the safe integer range.",inst:t,origin:n,inclusive:!0,continue:!r.abort}):s.issues.push({input:l,code:"too_small",minimum:Number.MIN_SAFE_INTEGER,note:"Integers must be within the safe integer range.",inst:t,origin:n,inclusive:!0,continue:!r.abort}))}l<a&&s.issues.push({origin:"number",input:l,code:"too_small",minimum:a,inclusive:!0,inst:t,continue:!r.abort}),l>o&&s.issues.push({origin:"number",input:l,code:"too_big",maximum:o,inclusive:!0,inst:t,continue:!r.abort})}}),nY=ns("$ZodCheckMaxLength",(t,r)=>{var i;nU.init(t,r),(i=t._zod.def).when??(i.when=nH),t._zod.check=i=>{let n=i.value,a=n.length;if(("string"==typeof n&&a>r.maximum?i8(n):a)<=r.maximum)return;let o=i9(n);i.issues.push({origin:o,code:"too_big",maximum:r.maximum,inclusive:!0,input:n,inst:t,continue:!r.abort})}}),nX=ns("$ZodCheckMinLength",(t,r)=>{var i;nU.init(t,r),(i=t._zod.def).when??(i.when=nH),t._zod.check=i=>{let n=i.value,a=n.length;if(("string"==typeof n&&a>=r.minimum&&a<2*r.minimum?i8(n):a)>=r.minimum)return;let o=i9(n);i.issues.push({origin:o,code:"too_small",minimum:r.minimum,inclusive:!0,input:n,inst:t,continue:!r.abort})}}),nQ=ns("$ZodCheckLengthEquals",(t,r)=>{var i;nU.init(t,r),(i=t._zod.def).when??(i.when=nH),t._zod.check=i=>{let n=i.value,a=n.length,o="string"==typeof n&&a>=r.length&&a<=2*r.length?i8(n):a;if(o===r.length)return;let s=i9(n),l=o>r.length;i.issues.push({origin:s,...l?{code:"too_big",maximum:r.length}:{code:"too_small",minimum:r.length},inclusive:!0,exact:!0,input:i.value,inst:t,continue:!r.abort})}}),n0=ns("$ZodCheckStringFormat",(t,r)=>{var i,n;nU.init(t,r),r.pattern?(i=t._zod).check??(i.check=i=>{r.pattern.lastIndex=0,r.pattern.test(i.value)||i.issues.push({origin:"string",code:"invalid_format",format:r.format,input:i.value,...r.pattern?{pattern:r.pattern.toString()}:{},inst:t,continue:!r.abort})}):(n=t._zod).check??(n.check=()=>{})}),n1=ns("$ZodCheckRegex",(t,r)=>{n0.init(t,r),t._zod.check=i=>{r.pattern.lastIndex=0,r.pattern.test(i.value)||i.issues.push({origin:"string",code:"invalid_format",format:"regex",input:i.value,pattern:r.pattern.toString(),inst:t,continue:!r.abort})}}),n2=ns("$ZodCheckLowerCase",(t,r)=>{r.pattern??(r.pattern=nG),n0.init(t,r)}),n3=ns("$ZodCheckUpperCase",(t,r)=>{r.pattern??(r.pattern=nW),n0.init(t,r)}),n4=ns("$ZodCheckIncludes",(t,r)=>{nU.init(t,r);let i=iH(r.includes),n=new RegExp("number"==typeof r.position?`^.{${r.position},}${i}`:i);r.pattern=n,t._zod.check=i=>{i.value.includes(r.includes,r.position)||i.issues.push({origin:"string",code:"invalid_format",format:"includes",includes:r.includes,input:i.value,inst:t,continue:!r.abort})}}),n5=ns("$ZodCheckStartsWith",(t,r)=>{nU.init(t,r);let i=RegExp(`^${iH(r.prefix)}.*`);r.pattern??(r.pattern=i),t._zod.check=i=>{i.value.startsWith(r.prefix)||i.issues.push({origin:"string",code:"invalid_format",format:"starts_with",prefix:r.prefix,input:i.value,inst:t,continue:!r.abort})}}),n6=ns("$ZodCheckEndsWith",(t,r)=>{nU.init(t,r);let i=RegExp(`.*${iH(r.suffix)}$`);r.pattern??(r.pattern=i),t._zod.check=i=>{i.value.endsWith(r.suffix)||i.issues.push({origin:"string",code:"invalid_format",format:"ends_with",suffix:r.suffix,input:i.value,inst:t,continue:!r.abort})}}),n8=ns("$ZodCheckOverwrite",(t,r)=>{nU.init(t,r),t._zod.check=t=>{t.value=r.tx(t.value)}});class n9{constructor(t=[],r={}){this.content=[],this.indent=0,this.args=t,this.closed=r}indented(t){this.indent+=1;try{t(this)}finally{this.indent-=1}}write(t){if("function"==typeof t){t(this,{execution:"sync"}),t(this,{execution:"async"});return}let r=t.split("\n").filter(t=>t),i=Math.min(...r.map(t=>t.length-t.trimStart().length));for(let t of r.map(t=>t.slice(i)).map(t=>" ".repeat(2*this.indent)+t))this.content.push(t)}compile(){let t=Function,r=this?.content??[""];return new t(...Object.keys(this.closed),`return function (${this.args.join(", ")}) {
${r.join("\n")}
};`)(...Object.values(this.closed))}}let n7={major:4,minor:6,patch:7},ae=ns("$ZodType",(t,r)=>{var i;t??(t={}),t._zod.def=r,t._zod.bag=t._zod.bag||{},t._zod.version=n7;let n=t._zod.def.checks,a=t._zod.traits.has("$ZodCheck")?[t,...n??[]]:n?.length?[...n]:[];for(let r of a)for(let i of r._zod.onattach)i(t);if(0===a.length)(i=t._zod).deferred??(i.deferred=[]),t._zod.deferred?.push(()=>{t._zod.run=t._zod.parse});else{let r=(r,i,n)=>{let a;if(r.memo)return r;let o=i0(r);for(let s of i){if(s._zod.def.when){if(function(t,r=0){if(!0===t.aborted)return!0;for(let i=r;i<t.issues.length;i++)if(t.issues[i]?.continue===!1)return!0;return!1}(r)||!s._zod.def.when(r))continue}else if(o)continue;let i=r.issues.length,l=s._zod.check(r);if(l instanceof Promise&&n?.async===!1)throw new nl;if(a||l instanceof Promise)a=(a??Promise.resolve()).then(async()=>{await l,r.issues.length!==i&&(i4(r.issues,i,t),o||(o=i0(r,i)))});else{if(r.issues.length===i)continue;i4(r.issues,i,t),o||(o=i0(r,i))}}return a?a.then(()=>r):r},i=(i,n,o)=>{if(i0(i))return i.aborted=!0,i;let s=r(n,a,o);if(s instanceof Promise){if(!1===o.async)throw new nl;return s.then(r=>t._zod.parse(r,o))}return t._zod.parse(s,o)};t._zod.run=(n,o)=>{if(o.skipChecks)return t._zod.parse(n,o);if("backward"===o.direction){let r=t._zod.parse({value:n.value,issues:[]},{...o,skipChecks:!0});return r instanceof Promise?r.then(t=>i(t,n,o)):i(r,n,o)}let s=t._zod.parse(n,o);if(s instanceof Promise){if(!1===o.async)throw new nl;return s.then(t=>r(t,a,o))}return r(s,a,o)}}},{get"~standard"(){return ne(this,"~standard",ai(this),!1)},set"~standard"(value){ne(this,"~standard",value)}}),at=(t,r)=>t.issues.length?{issues:t.issues.map(t=>i5(t,r,nc()))}:{value:t.value};async function ar(t,r){let i={async:!0};return at(await t._zod.run({value:r,issues:[]},i),i)}function ai(t){return{validate:r=>{let i={async:!1};try{let n=t._zod.run({value:r,issues:[]},i);if(!(n instanceof Promise))return at(n,i)}catch(t){}return ar(t,r)},vendor:"zod",version:1}}let an=ns("$ZodString",(t,r)=>{ae.init(t,r),t._zod.pattern=r.pattern??n$,t._zod.parse=(i,n)=>{if(r.coerce)try{i.value=String(i.value)}catch(t){}return"string"==typeof i.value||i.issues.push({expected:"string",code:"invalid_type",input:i.value,inst:t}),i}}),aa=ns("$ZodStringFormat",(t,r)=>{n0.init(t,r),an.init(t,r)}),ao=ns("$ZodGUID",(t,r)=>{r.pattern??(r.pattern=nM),aa.init(t,r)}),as=ns("$ZodUUID",(t,r)=>{if(r.version){let t={v1:1,v2:2,v3:3,v4:4,v5:5,v6:6,v7:7,v8:8}[r.version];if(void 0===t)throw Error(`Invalid UUID version: "${r.version}"`);r.pattern??(r.pattern=nA(t))}else r.pattern??(r.pattern=nA());aa.init(t,r)}),al=ns("$ZodEmail",(t,r)=>{r.pattern??(r.pattern=nz),aa.init(t,r)});function au(t){try{if("u">typeof URL&&"function"==typeof URL.canParse)return URL.canParse(t);return new URL(t),!0}catch{return!1}}let ap=/[\t\n\r]/g;function ac(t){return t.replace(ap,"")}let af=ns("$ZodURL",(t,r)=>{aa.init(t,r),t._zod.check=i=>{try{var n,a;let o=i.value.trim(),s="normalize"in r||"hostname"in r||"protocol"in r?function(t,r){if(!r.normalize&&r.protocol?.source===nI.source&&!/^https?:\/\//i.test(t))return 1;try{if("u">typeof URL){let r=URL;if("function"==typeof r.parse)return r.parse(t)??2}return new URL(t)}catch{return 2}}(o,r):au(o)||2;if(1===s)return void i.issues.push({code:"invalid_format",format:"url",note:"Invalid URL format",input:i.value,inst:t,continue:!r.abort});if(2===s)return void i.issues.push({code:"invalid_format",format:"url",input:i.value,inst:t,continue:!r.abort});if(!0===s){i.value=ac(o);return}r.hostname&&((n=r.hostname).lastIndex=0,!n.test(s.hostname))&&i.issues.push({code:"invalid_format",format:"url",note:"Invalid hostname",pattern:r.hostname.source,input:i.value,inst:t,continue:!r.abort}),r.protocol&&((a=r.protocol).lastIndex=0,!a.test(s.protocol.endsWith(":")?s.protocol.slice(0,-1):s.protocol))&&i.issues.push({code:"invalid_format",format:"url",note:"Invalid protocol",pattern:r.protocol.source,input:i.value,inst:t,continue:!r.abort}),i.value=r.normalize?s.href:ac(o);return}catch(n){i.issues.push({code:"invalid_format",format:"url",input:i.value,inst:t,continue:!r.abort})}}}),ad=ns("$ZodEmoji",(t,r)=>{r.pattern??(r.pattern=RegExp("^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$","u")),aa.init(t,r)}),ah=ns("$ZodNanoID",(t,r)=>{var i;if(void 0!==r.length&&(!Number.isInteger(r.length)||r.length<1))throw Error(`Invalid nanoid length: ${r.length}`);r.pattern??(r.pattern=void 0===r.length?nL:(i=r.length,RegExp(`^[a-zA-Z0-9_-]{${i}}$`))),aa.init(t,r)}),ag=ns("$ZodCUID",(t,r)=>{r.pattern??(r.pattern=nx),aa.init(t,r)}),am=ns("$ZodCUID2",(t,r)=>{r.pattern??(r.pattern=nw),aa.init(t,r)}),ay=ns("$ZodULID",(t,r)=>{r.pattern??(r.pattern=n_),aa.init(t,r)}),av=ns("$ZodXID",(t,r)=>{r.pattern??(r.pattern=nS),aa.init(t,r)}),ab=ns("$ZodKSUID",(t,r)=>{r.pattern??(r.pattern=nP),aa.init(t,r)}),ax=ns("$ZodISODateTime",(t,r)=>{let i,n,a;r.pattern??(i=["Z"],r.offset&&i.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)"),n=`${nj({precision:r.precision,seconds:!0})}(?:${i.join("|")})`,a=r.local?`${n}|${nj({precision:r.precision})}`:n,r.pattern=RegExp(`^${nR}T(?:${a})$`)),aa.init(t,r)}),aw=ns("$ZodISODate",(t,r)=>{r.pattern??(r.pattern=nD),aa.init(t,r)}),a_=ns("$ZodISOTime",(t,r)=>{r.pattern??(r.pattern=RegExp(`^${nj(r)}$`)),aa.init(t,r)}),aS=ns("$ZodISODuration",(t,r)=>{r.pattern??(r.pattern=nT),aa.init(t,r)}),aP=ns("$ZodIPv4",(t,r)=>{r.pattern??(r.pattern=nC),aa.init(t,r)}),aL=/^[0-9a-fA-F:.]+$/;function aT(t){return!!aL.test(t)&&au(`http://[${t}]`)}let aM=ns("$ZodIPv6",(t,r)=>{r.pattern??(r.pattern=nk),aa.init(t,r),t._zod.check=i=>{aT(i.value)||i.issues.push({code:"invalid_format",format:"ipv6",input:i.value,inst:t,continue:!r.abort})}}),aA=ns("$ZodCIDRv4",(t,r)=>{r.pattern??(r.pattern=nO),aa.init(t,r)}),az=ns("$ZodCIDRv6",(t,r)=>{r.pattern??(r.pattern=nE),aa.init(t,r),t._zod.check=i=>{!function(t){let r=t.split("/");if(2!==r.length)return!1;let[i,n]=r;if(!n)return!1;let a=Number(n);return`${a}`===n&&!(a<0)&&!(a>128)&&aT(i)}(i.value)&&i.issues.push({code:"invalid_format",format:"cidrv6",input:i.value,inst:t,continue:!r.abort})}});function aC(t){if(""===t)return!0;if(/\s/.test(t)||t.length%4!=0)return!1;try{return atob(t),!0}catch{return!1}}let ak=/^[0-9a-zA-Z+/]*={0,2}$/,aO=ns("$ZodBase64",(t,r)=>{r.pattern??(r.pattern=ak),aa.init(t,r),t._zod.check=i=>{aC(i.value)||i.issues.push({code:"invalid_format",format:"base64",input:i.value,inst:t,continue:!r.abort})}}),aE=/^[A-Za-z0-9_-]*$/,aI=ns("$ZodBase64URL",(t,r)=>{r.pattern??(r.pattern=aE),aa.init(t,r),t._zod.check=i=>{!function(t){if(!aE.test(t))return!1;let r=t.replace(/[-_]/g,t=>"-"===t?"+":"/");return aC(r.padEnd(4*Math.ceil(r.length/4),"="))}(i.value)&&i.issues.push({code:"invalid_format",format:"base64url",input:i.value,inst:t,continue:!r.abort})}}),aF=ns("$ZodE164",(t,r)=>{r.pattern??(r.pattern=nF),aa.init(t,r)}),aR=ns("$ZodJWT",(t,r)=>{aa.init(t,r),t._zod.check=i=>{!function(t,r=null){try{let i=t.split(".");if(3!==i.length)return!1;let[n]=i;if(!n)return!1;let a=JSON.parse(atob(n));if("typ"in a&&a?.typ!=="JWT"||!a.alg||r&&(!("alg"in a)||a.alg!==r))return!1;return!0}catch{return!1}}(i.value,r.alg)&&i.issues.push({code:"invalid_format",format:"jwt",input:i.value,inst:t,continue:!r.abort})}}),aD=ns("$ZodNumber",(t,r)=>{ae.init(t,r),t._zod.pattern=nB,t._zod.parse=(i,n)=>{if(r.coerce)try{i.value=Number(i.value)}catch(t){}let a=i.value;if("number"==typeof a&&!Number.isNaN(a)&&Number.isFinite(a))return i;let o="number"==typeof a?Number.isNaN(a)?"NaN":Number.isFinite(a)?void 0:String(a):void 0;return i.issues.push({expected:"number",code:"invalid_type",input:a,inst:t,...o?{received:o}:{}}),i}}),aj=ns("$ZodNumberFormat",(t,r)=>{nJ.init(t,r),aD.init(t,r)}),a$=ns("$ZodUnknown",(t,r)=>{ae.init(t,r),t._zod.parse=t=>t}),aN=ns("$ZodNever",(t,r)=>{ae.init(t,r),t._zod.parse=(r,i)=>(r.issues.push({expected:"never",code:"invalid_type",input:r.value,inst:t}),r)}),aB=t=>Array.isArray(t)?t.length:-1;function aG(t,r,i){t.issues.length&&r.issues.push(...i1(i,t.issues)),r.value[i]=t.value}let aW=ns("$ZodArray",(t,r)=>{ae.init(t,r);let i=np.memoizer;i?.attach(t),t._zod.parse=(n,a)=>{let o=n.value;if(!Array.isArray(o))return n.issues.push({expected:"array",code:"invalid_type",input:o,inst:t}),n;n.value=i?i.alloc(t,n,Array(o.length),a):Array(o.length);let s=[],l=a?.abortEarly;for(let t=0;t<o.length;t++){let i=o[t],u=r.element._zod.run({value:i,issues:[]},a);if(u instanceof Promise)s.push(u.then(r=>aG(r,n,t)));else if(aG(u,n,t),l&&0!==u.issues.length&&i0(u))break}return s.length?Promise.all(s).then(()=>n):n},function(t,r){let i=i3(t._zod.def.checks);if(!i.length)return;let n=Math.min(...i.map(t=>t[0])),a=t._zod.parse;t._zod.parse=(i,o)=>{let s=r(i.value);if(s>n&&!o?.skipChecks&&o?.direction!=="backward"){for(let[r,n]of i3(t._zod.def.checks))if(s>r&&n._zod.def.when(i)){let r=i.issues.length;return n._zod.check(i),i.issues[r].continue=!1,i4(i.issues,r,t),i}}return a(i,o)}}(t,aB)});function aU(t,r,i,n,a,o){let s=i in n,l="optional"===o;if(s||!l||"optional"!==a){if(t.issues.length){if(void 0!==a&&l&&!s)return;r.issues.push(...i1(i,t.issues))}if(!s&&void 0===a){t.issues.length||r.issues.push({code:"invalid_type",expected:"nonoptional",input:void 0,path:[i]});return}void 0===t.value?(s||"defaulted"===a&&!l)&&(r.value[i]=void 0):r.value[i]=t.value}}let aH=[];function aV(t){var r;let i=Object.keys(t.shape),n=Object.getOwnPropertySymbols(t.shape),a=n.length?n:aH,o=a.length?[...i,...a]:i;for(let r of o)if(!t.shape?.[r]?._zod?.traits?.has("$ZodType"))throw Error(`Invalid element at key "${String(r)}": expected a Zod schema`);let s=Object.keys(r=t.shape).filter(t=>void 0!==r[t]._zod.optin&&"optional"===r[t]._zod.optout);return{...t,allKeys:o,symbolKeys:a,keySet:new Set(i),numKeys:i.length,optionalKeys:new Set(s)}}function aZ(t,r,i,n,a,o,s){let l=[],u=a.keySet,p=a.catchall._zod,c=p.def.type,f=p.optin,d=p.optout,h=0;for(let a in r){if(s&&i.issues.length!==h){if(i0(i,h))break;h=i.issues.length}if(u.has(a))continue;if("__proto__"===a){"never"===c&&l.push(a);continue}if("never"===c){l.push(a);continue}let o=p.run({value:r[a],issues:[]},n);o instanceof Promise?t.push(o.then(t=>aU(t,i,a,r,f,d))):aU(o,i,a,r,f,d)}return(l.length&&i.issues.push({code:"unrecognized_keys",keys:l,input:r,inst:o,continue:!0}),t.length)?Promise.all(t).then(()=>i):i}let aq=ns("$ZodObject",(t,r)=>{let i;ae.init(t,r);let n=Object.getOwnPropertyDescriptor(r,"shape"),a=n?.get?n.get.raw:r.shape??{};if(a){let t=()=>{let i={...a};return Object.defineProperty(r,"shape",{value:i}),t.raw=i,i};t.raw=a,Object.defineProperty(r,"shape",{get:t})}let o=new iC(()=>aV(r));nn(t,"propValues",t=>{let r=t.def.shape,i={};for(let t in r){let n=r[t]._zod;if(n.values){for(let r of(Object.prototype.hasOwnProperty.call(i,t)||iO(i,t,new Set),n.values))i[t].add(r);void 0!==n.optin&&i[t].add(void 0)}}return i});let s=r.catchall,l=np.memoizer;l?.attach(t),t._zod.parse=(r,n)=>{i??(i=o.value);let a=r.value;if(!iN(a))return r.issues.push({expected:"object",code:"invalid_type",input:a,inst:t}),r;r.value=l?l.alloc(t,r,{},n):{};let u=[],p=i.shape,c=n?.abortEarly,f=r.issues.length;for(let t of i.allKeys){if(c&&r.issues.length!==f){if(i0(r,f))break;f=r.issues.length}if("__proto__"===t)continue;let i=p[t],o=i._zod.optin,s=i._zod.optout,l=i._zod.run({value:a[t],issues:[]},n);l instanceof Promise?u.push(l.then(i=>aU(i,r,t,a,o,s))):aU(l,r,t,a,o,s)}return s?aZ(u,a,r,n,o.value,t,!0===c):u.length?Promise.all(u).then(()=>r):r}}),aK=ns("$ZodObjectJIT",(t,r)=>{let i,n;aq.init(t,r);let a=t._zod.parse,o=new iC(()=>aV(r)),s=np.memoizer,l=!np.jitless,u=l&&iB.value,p=r.catchall;t._zod.parse=(c,f)=>{n??(n=o.value);let d=c.value;return iN(d)?l&&u&&f?.async===!1&&!0!==f.jitless?(i||(i=(r=>{let i=o.value,n=i.symbolKeys,a=new n9(["payload","ctx"],{shape:r,inst:t,memo:s,syms:n}),l=t=>`shape[${t}]._zod.run({ value: input[${t}], issues: [] }, ctx)`,u=(t,r)=>`
          let ${t}_ab = false;
          for (let i = 0; i < ${t}.issues.length; i++) {
            const iss = ${t}.issues[i];
            iss.path = iss.path ? [${r}, ...iss.path] : [${r}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${t}_ab = true;
          }
          if (${t}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;a.write("const input = payload.value;");let p=Object.create(null),c=0;for(let t of i.allKeys)p[t]=`key_${c++}`;for(let t of(a.write(s?"const newResult = memo.alloc(inst, payload, {}, ctx);":"const newResult = {};"),i.allKeys)){if("__proto__"===t)continue;let i=p[t],o="symbol"==typeof t?`syms[${n.indexOf(t)}]`:JSON.stringify(t),s=`${o} in input`,c=r[t],f=c?._zod?.optin,d=void 0!==f,h=c?._zod?.optout==="optional";if(a.write(`const ${i} = ${l(o)};`),d&&h){let t="optional"===f?`${i}_present`:`${i}.value !== undefined || ${i}_present`;a.write(`
        const ${i}_present = ${s};
        if (!${i}.issues.length || ${i}_present) {
          if (${i}.issues.length) {${u(i,o)}
          }

          if (${t}) {
            newResult[${o}] = ${i}.value;
          }
        }

      `)}else d?(a.write(`
        if (${i}.issues.length) {${u(i,o)}
        }
      `),"defaulted"===f?a.write(`newResult[${o}] = ${i}.value;`):a.write(`
        if (${i}.value !== undefined || ${s}) {
          newResult[${o}] = ${i}.value;
        }
      `)):a.write(`
        const ${i}_present = ${s};
        if (${i}.issues.length) {${u(i,o)}
        }
        if (!${i}_present && !${i}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${o}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${i}_present) {
          newResult[${o}] = ${i}.value;
        }

      `)}return a.write("payload.value = newResult;"),a.write("return payload;"),a.compile()})(r.shape)),c=i(c,f),p)?aZ([],d,c,f,n,t,f?.abortEarly===!0):c:a(c,f):(c.issues.push({expected:"object",code:"invalid_type",input:d,inst:t}),c)}});function aJ(t,r,i,n){for(let i of t)if(0===i.issues.length)return r.value=i.value,r;let a=t.filter(t=>!i0(t));return 1===a.length?(r.value=a[0].value,a[0]):(r.issues.push({code:"invalid_union",input:r.value,inst:i,errors:t.map(t=>t.issues.map(t=>i5(t,n,nc())))}),r)}let aY=ns("$ZodUnion",(t,r)=>{ae.init(t,r),nn(t,"optin",t=>t.def.options.some(t=>"defaulted"===t._zod.optin)?"defaulted":t.def.options.some(t=>void 0!==t._zod.optin)?"optional":void 0),nn(t,"optout",t=>t.def.options.some(t=>"optional"===t._zod.optout)?"optional":void 0),nn(t,"values",t=>{if(t.def.options.every(t=>t._zod.values))return new Set(t.def.options.flatMap(t=>Array.from(t._zod.values)))}),nn(t,"pattern",t=>{if(t.def.options.every(t=>t._zod.pattern)){let r=t.def.options.map(t=>t._zod.pattern);return RegExp(`^(${r.map(t=>ik(t.source)).join("|")})$`)}});let i=1===r.options.length?r.options[0]._zod.run:null;t._zod.parse=(n,a)=>{if(i)return i(n,a);let o=!1,s=[];for(let t of r.options){let r=t._zod.run({value:n.value,issues:[]},a);if(r instanceof Promise)s.push(r),o=!0;else{if(0===r.issues.length)return r;s.push(r)}}return o?Promise.all(s).then(r=>aJ(r,n,t,a)):aJ(s,n,t,a)}}),aX=ns("$ZodIntersection",(t,r)=>{ae.init(t,r),t._zod.parse=(t,i)=>{let n=t.value,a=r.left._zod.run({value:n,issues:[]},i),o=r.right._zod.run({value:n,issues:[]},i);return a instanceof Promise||o instanceof Promise?Promise.all([a,o]).then(([r,i])=>aQ(t,r,i)):aQ(t,a,o)}});function aQ(t,r,i){let n,a=new Map,o=new Map,s=(t,r)=>{let i;if("unrecognized_keys"!==t.code||t.path?.length)if("invalid_key"!==t.code||"record"!==t.origin||t.path?.length!==1)return!1;else{let r=String(t.path[0]);o.has(r)||o.set(r,t),i=[r]}else n??(n=t),i=t.keys;for(let t of i)a.has(t)||a.set(t,{}),a.get(t)[r]=!0;return!0};for(let i of r.issues)s(i,"l")||t.issues.push(i);for(let r of i.issues)s(r,"r")||t.issues.push(r);let l=[...a].filter(([,t])=>t.l&&t.r).map(([t])=>t);if(l.length){let r=n?l.filter(t=>n.keys.includes(t)):[];for(let i of(r.length&&t.issues.push({...n,keys:r}),l))!r.includes(i)&&o.has(i)&&t.issues.push(o.get(i))}let u=function t(r,i){if(r===i||r instanceof Date&&i instanceof Date&&+r==+i)return{valid:!0,data:r};if(iG(r)&&iG(i)){let n=Object.keys(i),a=Object.keys(r).filter(t=>-1!==n.indexOf(t)),o={...r,...i};for(let n of(Object.prototype.hasOwnProperty.call(o,"__proto__")&&delete o.__proto__,a)){if("__proto__"===n)continue;let a=t(r[n],i[n]);if(!a.valid)return{valid:!1,mergeErrorPath:[n,...a.mergeErrorPath]};o[n]=a.data}return{valid:!0,data:o}}if(Array.isArray(r)&&Array.isArray(i)){if(r.length!==i.length)return{valid:!1,mergeErrorPath:[]};let n=[];for(let a=0;a<r.length;a++){let o=t(r[a],i[a]);if(!o.valid)return{valid:!1,mergeErrorPath:[a,...o.mergeErrorPath]};n.push(o.data)}return{valid:!0,data:n}}return{valid:!1,mergeErrorPath:[]}}(r.value,i.value);if(!u.valid){if(i0(t))return t;throw Error(`Unmergable intersection. Error path: ${JSON.stringify(u.mergeErrorPath)}`)}return t.value=u.data,t}let a0=ns("$ZodRecord",(t,r)=>{ae.init(t,r);let i=np.memoizer;i?.attach(t),t._zod.parse=(n,a)=>{let o=n.value;if(!iG(o))return n.issues.push({expected:"record",code:"invalid_type",input:o,inst:t}),n;let s=[],l=r.keyType._zod.values;if(l&&!r.partial){let u;n.value=i?i.alloc(t,n,{},a):{};let p=new Set;for(let i of l)if("string"==typeof i||"number"==typeof i||"symbol"==typeof i){if(p.add("number"==typeof i?i.toString():i),"__proto__"===i)continue;let l=r.keyType._zod.run({value:i,issues:[]},a);if(l instanceof Promise)throw Error("Async schemas not supported in object keys currently");if(l.issues.length){n.issues.push({code:"invalid_key",origin:"record",issues:l.issues.map(t=>i5(t,a,nc())),input:i,path:[i],inst:t});continue}let u=l.value;if("__proto__"===u)continue;let c=r.valueType._zod.run({value:o[i],issues:[]},a);c instanceof Promise?s.push(c.then(t=>{t.issues.length&&n.issues.push(...i1(i,t.issues)),n.value[u]=t.value})):(c.issues.length&&n.issues.push(...i1(i,c.issues)),n.value[u]=c.value)}for(let t in o)if(!p.has(t))if("loose"===r.mode){if("__proto__"===t)continue;n.value[t]=o[t]}else(u=u??[]).push(t);u&&u.length>0&&n.issues.push({code:"unrecognized_keys",input:o,inst:t,keys:u,continue:!0})}else{let u;for(let p of(n.value=i?i.alloc(t,n,{},a):{},Reflect.ownKeys(o))){if("__proto__"===p||!Object.prototype.propertyIsEnumerable.call(o,p))continue;let i=r.keyType._zod.run({value:p,issues:[]},a);if(i instanceof Promise)throw Error("Async schemas not supported in object keys currently");if("string"==typeof p&&nB.test(p)&&i.issues.length){let t=r.keyType._zod.run({value:Number(p),issues:[]},a);if(t instanceof Promise)throw Error("Async schemas not supported in object keys currently");0===t.issues.length&&(i=t)}if(i.issues.length){"loose"===r.mode?n.value[p]=o[p]:l?(u=u??[]).push(p):n.issues.push({code:"invalid_key",origin:"record",issues:i.issues.map(t=>i5(t,a,nc())),input:p,path:[p],inst:t});continue}let c=i.value;if("__proto__"===c)continue;let f=r.valueType._zod.run({value:o[p],issues:[]},a);f instanceof Promise?s.push(f.then(t=>{t.issues.length&&n.issues.push(...i1(p,t.issues)),n.value[c]=t.value})):(f.issues.length&&n.issues.push(...i1(p,f.issues)),n.value[c]=f.value)}u&&u.length>0&&n.issues.push({code:"unrecognized_keys",input:o,inst:t,keys:u,continue:!0})}return s.length?Promise.all(s).then(()=>n):n}}),a1=ns("$ZodEnum",(t,r)=>{ae.init(t,r);let i=iM(r.entries),n=new Set(i);t._zod.values=n,nn(t,"pattern",t=>{let r=iM(t.def.entries).filter(t=>iU.has(typeof t));return new RegExp(r.length?`^(${r.map(t=>iH(t.toString())).join("|")})$`:"^[^\\s\\S]$")}),t._zod.parse=(r,a)=>{let o=r.value;return n.has(o)||r.issues.push({code:"invalid_value",values:i,input:o,inst:t}),r}}),a2=ns("$ZodTransform",(t,r)=>{ae.init(t,r),t._zod.optin="optional",np.memoizer?.guard(t),t._zod.parse=(i,n)=>{if("backward"===n.direction)throw new nu(t.constructor.name);let a=r.transform(i.value,i);if(n.async)return(a instanceof Promise?a:Promise.resolve(a)).then(t=>(i.value=t,i));if(a instanceof Promise)throw new nl;return i.value=a,i}});function a3(t,r){return t.value=r.issues.length?void 0:r.value,t}let a4=ns("$ZodOptional",(t,r)=>{ae.init(t,r),nn(t,"optin",t=>"defaulted"===t.def.innerType._zod.optin?"defaulted":"optional"),t._zod.optout="optional",nn(t,"values",t=>{let r=t.def.innerType._zod.values;return r?new Set([...r,void 0]):void 0}),nn(t,"pattern",t=>{let r=t.def.innerType._zod.pattern;return r?RegExp(`^(${ik(r.source)})?$`):void 0}),t._zod.parse=(t,i)=>{if(void 0===t.value){if("defaulted"!==r.innerType._zod.optin)return t;let n=r.innerType._zod.run({value:t.value,issues:[]},i);return n instanceof Promise?n.then(r=>a3(t,r)):a3(t,n)}return r.innerType._zod.run(t,i)}}),a5=ns("$ZodExactOptional",(t,r)=>{a4.init(t,r),nn(t,"values",t=>t.def.innerType._zod.values),nn(t,"pattern",t=>t.def.innerType._zod.pattern),t._zod.parse=(t,i)=>r.innerType._zod.run(t,i)}),a6=ns("$ZodNullable",(t,r)=>{ae.init(t,r),nn(t,"optin",t=>t.def.innerType._zod.optin),nn(t,"optout",t=>t.def.innerType._zod.optout),nn(t,"pattern",t=>{let r=t.def.innerType._zod.pattern;return r?RegExp(`^(${ik(r.source)}|null)$`):void 0}),nn(t,"values",t=>t.def.innerType._zod.values?new Set([...t.def.innerType._zod.values,null]):void 0),t._zod.parse=(t,i)=>null===t.value?t:r.innerType._zod.run(t,i)}),a8=ns("$ZodDefault",(t,r)=>{ae.init(t,r),t._zod.optin="defaulted",nn(t,"values",t=>t.def.innerType._zod.values),t._zod.parse=(t,i)=>{if("backward"===i.direction)return r.innerType._zod.run(t,i);if(void 0===t.value)return t.value=r.defaultValue,t;let n=r.innerType._zod.run(t,i);return n instanceof Promise?n.then(t=>a9(t,r)):a9(n,r)}});function a9(t,r){return void 0===t.value&&(t.value=r.defaultValue),t}let a7=ns("$ZodPrefault",(t,r)=>{ae.init(t,r),t._zod.optin="defaulted",nn(t,"values",t=>t.def.innerType._zod.values),t._zod.parse=(t,i)=>("backward"===i.direction||void 0===t.value&&(t.value=r.defaultValue),r.innerType._zod.run(t,i))}),oe=ns("$ZodNonOptional",(t,r)=>{ae.init(t,r),nn(t,"values",t=>{let r=t.def.innerType._zod.values;return r?new Set([...r].filter(t=>void 0!==t)):void 0}),t._zod.parse=(i,n)=>{let a=r.innerType._zod.run(i,n);return a instanceof Promise?a.then(r=>ot(r,t)):ot(a,t)}});function ot(t,r){return t.issues.length||void 0!==t.value||t.issues.push({code:"invalid_type",expected:"nonoptional",input:t.value,inst:r}),t}function or(t,r,i,n){return r.issues.length?t.value=i.catchValue({...r,value:t.value,error:{issues:r.issues.map(t=>i5(t,n,nc()))},input:t.value}):(t.value=r.value,r.memo&&(t.memo=!0)),t}let oi=ns("$ZodCatch",(t,r)=>{ae.init(t,r),nn(t,"optin",t=>"defaulted"===t.def.innerType._zod.optin?"defaulted":"optional"),nn(t,"optout",t=>t.def.innerType._zod.optout),nn(t,"values",t=>t.def.innerType._zod.values),t._zod.parse=(t,i)=>{if("backward"===i.direction)return r.innerType._zod.run(t,i);let n=r.innerType._zod.run({value:t.value,issues:[]},i);return n instanceof Promise?n.then(n=>or(t,n,r,i)):or(t,n,r,i)}}),on=ns("$ZodPipe",(t,r)=>{ae.init(t,r),nn(t,"values",t=>t.def.in._zod.values),nn(t,"optin",t=>t.def.in._zod.optin),nn(t,"optout",t=>t.def.out._zod.optout),nn(t,"propValues",t=>t.def.in._zod.propValues),t._zod.parse=(t,i)=>{if("backward"===i.direction){let n=r.out._zod.run(t,i);return n instanceof Promise?n.then(t=>oa(t,r.in,i)):oa(n,r.in,i)}let n=r.in._zod.run(t,i);return n instanceof Promise?n.then(t=>oa(t,r.out,i)):oa(n,r.out,i)}});function oa(t,r,i){return t.issues.some(t=>"unrecognized_keys"!==t.code)?(t.aborted=!0,t):r._zod.run({value:t.value,issues:t.issues},i)}let oo=ns("$ZodReadonly",(t,r)=>{ae.init(t,r),nn(t,"propValues",t=>t.def.innerType._zod.propValues),nn(t,"values",t=>t.def.innerType._zod.values),nn(t,"optin",t=>t.def.innerType?._zod?.optin),nn(t,"optout",t=>t.def.innerType?._zod?.optout),t._zod.parse=(t,i)=>{if("backward"===i.direction)return r.innerType._zod.run(t,i);let n=r.innerType._zod.run(t,i);return n instanceof Promise?n.then(os):os(n)}});function os(t){return t.memo||(t.value=Object.freeze(t.value)),t}let ol=ns("$ZodCustom",(t,r)=>{nU.init(t,r),ae.init(t,r),t._zod.parse=(t,r)=>t,t._zod.check=i=>{let n=i.value,a=r.fn(n);if(a instanceof Promise)return a.then(r=>ou(r,i,n,t));ou(a,i,n,t)}});function ou(t,r,i,n){if(!t){let t={code:"custom",input:i,inst:n,path:[...n._zod.def.path??[]],continue:!n._zod.def.abort};n._zod.def.params&&(t.params=n._zod.def.params),r.issues.push(i7(t))}}(m=globalThis).__zod_globalRegistry??(m.__zod_globalRegistry=new class t{constructor(){this._map=new WeakMap,this._idmap=new Map}add(t,...r){let i=r[0];return this._map.set(t,i),i&&"object"==typeof i&&"id"in i&&this._idmap.set(i.id,t),this}clear(){return this._map=new WeakMap,this._idmap=new Map,this}remove(t){let r=this._map.get(t);return r&&"object"==typeof r&&"id"in r&&this._idmap.delete(r.id),this._map.delete(t),this}get(t){let r=t._zod.parent;if(r){let i={...this.get(r)??{}};delete i.id;let n={...i,...this._map.get(t)};return Object.keys(n).length?n:void 0}return this._map.get(t)}has(t){return this._map.has(t)}});let op=globalThis.__zod_globalRegistry;function oc(t){return t.checks&&(t.checks=[...t.checks]),t}function of(t,r){return new nZ({check:"less_than",...iZ(r),value:t,inclusive:!1})}function od(t,r){return new nZ({check:"less_than",...iZ(r),value:t,inclusive:!0})}function oh(t,r){return new nq({check:"greater_than",...iZ(r),value:t,inclusive:!1})}function og(t,r){return new nq({check:"greater_than",...iZ(r),value:t,inclusive:!0})}function om(t,r){return new nK({check:"multiple_of",...iZ(r),value:t})}function oy(t,r){return new nY({check:"max_length",...iZ(r),maximum:t})}function ov(t,r){return new nX({check:"min_length",...iZ(r),minimum:t})}function ob(t,r){return new nQ({check:"length_equals",...iZ(r),length:t})}function ox(t){return new n8({check:"overwrite",tx:t})}function ow(t,...r){for(let i of r)for(let r of Reflect.ownKeys(i))Object.prototype.propertyIsEnumerable.call(i,r)&&iO(t,r,i[r]);return t}function o_(t){let r=t?.target??"draft-2020-12";return"draft-4"===r&&(r="draft-04"),"draft-7"===r&&(r="draft-07"),{processors:t.processors??{},metadataRegistry:t?.metadata??op,target:r,unrepresentable:t?.unrepresentable??"throw",override:t?.override??(()=>{}),io:t?.io??"output",counter:0,seen:new Map,sharedDefsExtractedFor:void 0,sharedEmitDoneFor:void 0,cycles:t?.cycles??"ref",reused:t?.reused??"inline",intersections:[],deferred:[],external:t?.external??void 0}}function oS(t,r,i,n,a){let o="function"==typeof r.unrepresentable?r.unrepresentable({zodSchema:t,path:n.path,message:a}):r.unrepresentable;if("any"===o)return!1;if(void 0===o||"throw"===o)throw Error(a);return Object.assign(i,o),!0}function oP(t,r,i={path:[],schemaPath:[]}){var n;let a=t._zod.def,o=r.seen.get(t);if(o)return o.count++,i.schemaPath.includes(t)&&(o.cycle=i.path),o.schema;let s={schema:{},count:1,cycle:void 0,path:i.path};r.seen.set(t,s),r.sharedDefsExtractedFor=void 0,r.sharedEmitDoneFor=void 0;let l=t._zod.toJSONSchema?.();if(l)s.schema=l;else{let n={...i,schemaPath:[...i.schemaPath,t],path:i.path};if(t._zod.processJSONSchema)t._zod.processJSONSchema(r,s.schema,n);else{let i=s.schema,o=r.processors[a.type];if(!o)throw Error(`[toJSONSchema]: Non-representable type encountered: ${a.type}`);o(t,r,i,n)}let o=t._zod.parent;o&&(s.ref||(s.ref=o),oP(o,r,n),r.seen.get(o).isParent=!0)}let u=r.metadataRegistry.get(t);return u&&ow(s.schema,u),"input"===r.io&&function t(r,i){let n=i??{seen:new Set};if(n.seen.has(r))return!1;n.seen.add(r);let a=r._zod.def;if("transform"===a.type)return!0;if("array"===a.type)return t(a.element,n);if("set"===a.type)return t(a.valueType,n);if("lazy"===a.type)return t(a.getter(),n);if("promise"===a.type||"optional"===a.type||"nonoptional"===a.type||"nullable"===a.type||"readonly"===a.type||"default"===a.type||"prefault"===a.type||"catch"===a.type)return t(a.innerType,n);if("intersection"===a.type)return t(a.left,n)||t(a.right,n);if("record"===a.type||"map"===a.type)return t(a.keyType,n)||t(a.valueType,n);if("pipe"===a.type)return!!r._zod.traits.has("$ZodCodec")||t(a.in,n)||t(a.out,n);if("object"===a.type){for(let r in a.shape)if(t(a.shape[r],n))return!0;return!1}if("union"===a.type){for(let r of a.options)if(t(r,n))return!0;return!1}if("tuple"===a.type){for(let r of a.items)if(t(r,n))return!0;if(a.rest&&t(a.rest,n))return!0}return!1}(t)&&(delete s.schema.examples,delete s.schema.default),"input"===r.io&&"_prefault"in s.schema&&((n=s.schema).default??(n.default=s.schema._prefault)),delete s.schema._prefault,r.seen.get(t).schema}function oL(t){return t.replace(/~/g,"~0").replace(/\//g,"~1")}function oT(t,r){let i=t.seen.get(r);if(!i)throw Error("Unprocessed schema. This is a bug in Zod.");if(t.external&&t.sharedDefsExtractedFor===t.external)return;let n=new Map;for(let r of t.seen.entries()){let i=t.metadataRegistry.get(r[0])?.id;if(i){let t=n.get(i);if(t&&t!==r[0])throw Error(`Duplicate schema id "${i}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);n.set(i,r[0])}}let a=r=>{if(r[1].schema.$ref)return;let n=r[1],{ref:a,defId:o}=(r=>{let n="draft-2020-12"===t.target?"$defs":"definitions";if(t.external){let i=t.external.registry.get(r[0])?.id,a=t.external.uri??(t=>t);if(i)return{ref:a(i)};let o=r[1].defId??r[1].schema.id??`schema${t.counter++}`;return r[1].defId=o,{defId:o,ref:`${a("__shared")}#/${n}/${oL(o)}`}}let a=`#/${n}/`;if(r[1]===i&&!r[1].schema.id)return{ref:"#"};let o=r[1].schema.id??`__schema${t.counter++}`;return{defId:o,ref:a+oL(o)}})(r);n.def={...n.schema},o&&(n.defId=o);let s=n.schema;for(let t in s)delete s[t];s.$ref=a};if("throw"===t.cycles)for(let r of t.seen.entries()){let t=r[1];if(t.cycle)throw Error(`Cycle detected: #/${t.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`)}for(let i of t.seen.entries()){let n=i[1];if(r===i[0]){a(i);continue}if(t.external){let n=t.external.registry.get(i[0])?.id;if(r!==i[0]&&n){a(i);continue}}if(t.metadataRegistry.get(i[0])?.id||n.cycle){a(i);continue}n.count>1&&"ref"===t.reused&&a(i)}t.external&&(t.sharedDefsExtractedFor=t.external)}let oM=new Set(["type","properties","required","additionalProperties"]),oA=["oneOf","anyOf"];function oz(t){let r=t.additionalProperties;return void 0===r||!1===r||"object"!=typeof r||null===r?null:Object.keys(r).length?r:null}function oC(t){let r=[];for(let i of t){if("object"!=typeof i||"object"!==i.type)return null;for(let t in i)if(!oM.has(t))return null;r.push(i)}let i={},n=new Set;for(let t of r){for(let n in t.properties){if(Object.prototype.hasOwnProperty.call(i,n))continue;let t=[];for(let i of r){let r=i.properties?.[n]??oz(i);null!=r&&(t.some(t=>JSON.stringify(t)===JSON.stringify(r))||t.push(r))}iO(i,n,1===t.length?t[0]:oC(t)??{allOf:t})}for(let r of t.required??[])n.add(r)}let a={type:"object",properties:i};if(n.size&&(a.required=[...n]),r.every(t=>!1===t.additionalProperties))a.additionalProperties=!1;else{let t=[];for(let i of r){let r=oz(i);r&&!t.some(t=>JSON.stringify(t)===JSON.stringify(r))&&t.push(r)}1===t.length?a.additionalProperties=t[0]:t.length>1&&(a.additionalProperties={allOf:t})}return a}function ok(t,r){let i=t.seen.get(r);if(!i)throw Error("Unprocessed schema. This is a bug in Zod.");let n=r=>{let i=t.seen.get(r);if(null===i.ref)return;let a=i.def??i.schema,o={...a},s=i.ref;if(i.ref=null,s){n(s);let i=t.seen.get(s),l=i.schema;if(l.$ref&&("draft-07"===t.target||"draft-04"===t.target||"openapi-3.0"===t.target)?(a.allOf=a.allOf??[],a.allOf.push(l)):ow(a,l),ow(a,o),r._zod.parent===s)for(let t in a)"$ref"!==t&&"allOf"!==t&&(t in o||delete a[t]);if(l.$ref&&i.def)for(let t in a)"$ref"!==t&&"allOf"!==t&&t in i.def&&JSON.stringify(a[t])===JSON.stringify(i.def[t])&&delete a[t]}let l=r._zod.parent;if(l&&l!==s){n(l);let r=t.seen.get(l);if(r?.schema.$ref&&(a.$ref=r.schema.$ref,r.def))for(let t in a)"$ref"!==t&&"allOf"!==t&&t in r.def&&JSON.stringify(a[t])===JSON.stringify(r.def[t])&&delete a[t]}t.override({zodSchema:r,jsonSchema:a,path:i.path??[]})};if(!t.external||t.sharedEmitDoneFor!==t.external){for(let r of[...t.seen.entries()].reverse())n(r[0]);if("openapi-3.0"!==t.target)for(let r of t.seen.entries())!function t(r){let i=r.anyOf;if(!Array.isArray(i)||0===i.length||void 0!==r.type)return;let n=[];for(let r of i){if(!r||"object"!=typeof r)return;t(r);let i=Object.keys(r);if(1!==i.length||"type"!==i[0])return;let a=r.type;for(let t of Array.isArray(a)?a:[a]){if("string"!=typeof t)return;n.includes(t)||n.push(t)}}delete r.anyOf,r.type=1===n.length?n[0]:n}(r[1].def??r[1].schema);for(let r of t.deferred)r();if(t.intersections.length){let r=new Map;for(let i of t.seen.values())for(let t of[i.schema,i.def]){let i=t?.allOf;if(!Array.isArray(i))continue;let n=r.get(i);n?n.push(t):r.set(i,[t])}for(let i of t.intersections)for(let t of r.get(i)??[])!function(t){let r=t.allOf;if(!Array.isArray(r)||r.length<2)return;for(let r of oM)if(r in t)return;let i=r.filter(t=>oA.some(r=>Array.isArray(t[r]))),n=null;if(i.length){let t=i[0],a=oA.find(r=>Array.isArray(t[r]));if(1!==Object.keys(t).length)return;let o=r.filter(r=>r!==t),s=t[a].map(t=>oC([...o,t]));if(s.some(t=>!t))return;n={[a]:s}}else n=oC(r);n&&(delete t.allOf,ow(t,n))}(t)}}let a={};if("draft-2020-12"===t.target?a.$schema="https://json-schema.org/draft/2020-12/schema":"draft-07"===t.target?a.$schema="http://json-schema.org/draft-07/schema#":"draft-04"===t.target?a.$schema="http://json-schema.org/draft-04/schema#":t.target,t.external?.uri){let i=t.external.registry.get(r)?.id;if(!i)throw Error("Schema is missing an `id` property");a.$id=t.external.uri(i)}ow(a,i.defId?i.schema:i.def??i.schema);let o=t.metadataRegistry.get(r)?.id;void 0!==o&&a.id===o&&delete a.id;let s=t.external?.defs??{};if(!t.external||t.sharedEmitDoneFor!==t.external)for(let r of t.seen.entries()){let t=r[1];t.def&&t.defId&&(t.def.id===t.defId&&delete t.def.id,iO(s,t.defId,t.def))}t.external&&(t.sharedEmitDoneFor=t.external),t.external||Object.keys(s).length>0&&("draft-2020-12"===t.target?a.$defs=s:a.definitions=s);try{let i=JSON.parse(JSON.stringify(a));return Object.defineProperty(i,"~standard",{value:{...r["~standard"],jsonSchema:{input:oO(r,"input",t.processors),output:oO(r,"output",t.processors)}},enumerable:!1,writable:!1}),i}catch(t){throw Error("Error converting schema to JSON.")}}let oO=(t,r,i={})=>n=>{let{libraryOptions:a,target:o}=n??{},s=o_({...a??{},target:o,io:r,processors:i});return oP(t,s),oT(s,t),ok(s,t)},oE=(t,r,i)=>{(void 0===t[r]||i>t[r])&&(t[r]=i)},oI=(t,r,i)=>{(void 0===t[r]||i<t[r])&&(t[r]=i)},oF=(t,r)=>{oE(t,"minimum",r),oI(t,"maximum",r)},oR=(t,r)=>{t.multipleOf??(t.multipleOf=[]),t.multipleOf.includes(r)||t.multipleOf.push(r)},oD=(t,r)=>{t.patterns??(t.patterns=new Set),t.patterns.add(r)},oj=(t,r)=>{t.mime=t.mime?t.mime.filter(t=>r.includes(t)):[...r]},o$=(t,r)=>{t.format=r,r.includes("int")&&(t.isInt=!0)},oN=(t,r)=>oE(t,"minimum",r.minimum),oB=(t,r)=>oI(t,"maximum",r.maximum),oG=t=>(r,i)=>{o$(r,i.format);let[n,a]=t[i.format];oE(r,"minimum",n),oI(r,"maximum",a)},oW={greater_than:(t,r)=>oE(t,r.inclusive?"minimum":"exclusiveMinimum",r.value),less_than:(t,r)=>oI(t,r.inclusive?"maximum":"exclusiveMaximum",r.value),multiple_of:(t,r)=>oR(t,r.value),number_format:oG(iK),bigint_format:oG(iJ),min_length:oN,max_length:oB,length_equals:(t,r)=>oF(t,r.length),min_size:oN,max_size:oB,size_equals:(t,r)=>oF(t,r.size),string_format:(t,r)=>{o$(t,r.format),r.pattern&&oD(t,r.pattern),("base64"===r.format||"base64url"===r.format)&&(t.contentEncoding=r.format),(r.local||-1===r.precision)&&(t.laxFormat=!0)},mime_type:(t,r)=>oj(t,r.mime)};function oU(t){let r={},i=t._zod.def;for(let n of t._zod.traits.has("$ZodCheck")?[t,...i.checks??[]]:i.checks??[])oW[n._zod.def.check]?.(r,n._zod.def);let n=t._zod.bag;for(let t of(void 0!==n.minimum&&oE(r,"minimum",n.minimum),void 0!==n.exclusiveMinimum&&oE(r,"exclusiveMinimum",n.exclusiveMinimum),void 0!==n.maximum&&oI(r,"maximum",n.maximum),void 0!==n.exclusiveMaximum&&oI(r,"exclusiveMaximum",n.exclusiveMaximum),void 0!==n.multipleOf&&oR(r,n.multipleOf),void 0!==n.format&&(r.format??(r.format=n.format),n.format.includes("int")&&(r.isInt=!0)),n.mime&&oj(r,n.mime),n.patterns??[]))oD(r,t);return r}let oH={guid:"uuid",url:"uri",datetime:"date-time",json_string:"json-string",regex:""},oV=new Map([[ak,/^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/],[aE,/^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/]]),oZ=t=>oV.get(t)??t;function oq(t){let r=t._zod.def;return"pipe"===r.type&&r.in._zod.traits.has("$ZodTransform")?oq(r.out):"catch"===r.type?oq(r.innerType):t._zod.optin}let oK=new WeakMap,oJ=Symbol();function oY(t,r,i,n,a){let o=!1,s=JSON.stringify(t,(t,r)=>"bigint"!=typeof r?r:(o=!0,null));return o?(oS(r,i,n,a,"BigInt defaults cannot be represented in JSON Schema"),oJ):JSON.parse(s)}let oX=(t,r,i,n)=>{let a=t._zod.def;oP(a.innerType,r,n),r.seen.get(t).ref=a.innerType},oQ={get:function(){let t=this._zod;return t.message??(t.message=JSON.stringify(t.def,iz,2)),t.message},set:function(t){this._zod.message=t},enumerable:!0,configurable:!0},o0={value:void 0,enumerable:!1},o1=new WeakSet([Object.prototype,Error.prototype]),o2=(t,r)=>{t.name="$ZodError",o0.value=r,Object.defineProperty(t,"issues",o0),o0.value=void 0,Object.defineProperty(t,"message",oQ);let i=Object.getPrototypeOf(t);o1.has(i)||(o1.add(i),Object.defineProperty(i,"toString",{configurable:!0,enumerable:!1,get(){let t=()=>this.message;return Object.defineProperty(this,"toString",{value:t,configurable:!0,writable:!0}),t},set(t){Object.defineProperty(this,"toString",{value:t,configurable:!0,writable:!0})}}))},o3=ns("$ZodError",o2);function o4(t,r){return{callee:r?.callee??t,Err:r?.Err}}ns("$ZodError",o2,void 0,{Parent:Error});let o5=t=>{let r=(i,n,a,o)=>{let s=a?{...a,async:!1}:{async:!1},l=i._zod.run({value:n,issues:[]},s);if(l instanceof Promise)throw new nl;if(l.issues.length){let i=new(o?.Err??t)(l.issues.map(t=>i5(t,s,nc())));throw i$(i,o?.callee??r),i}return l.value};return r},o6=t=>{let r=async(i,n,a,o)=>{let s=a?{...a,async:!0}:{async:!0},l=i._zod.run({value:n,issues:[]},s);if(l instanceof Promise&&(l=await l),l.issues.length){let i=new(o?.Err??t)(l.issues.map(t=>i5(t,s,nc())));throw i$(i,o?.callee??r),i}return l.value};return r},o8=t=>(r,i,n)=>{let a=n?{...n,async:!1}:{async:!1},o=r._zod.run({value:i,issues:[]},a);if(o instanceof Promise)throw new nl;return o.issues.length?o9(t,o.issues,a):{success:!0,data:o.value}};function o9(t,r,i){let n;return{success:!1,get error(){return n||(n=new t(r.map(t=>i5(t,i,nc()))),r=void 0,i=void 0),n},set error(e){n=e,r=void 0,i=void 0}}}let o7=t=>async(r,i,n)=>{let a=n?{...n,async:!0}:{async:!0},o=r._zod.run({value:i,issues:[]},a);return o instanceof Promise&&(o=await o),o.issues.length?o9(t,o.issues,a):{success:!0,data:o.value}},se=Symbol.for("zod.compile.invalid"),st=Symbol.for("zod.compile.fallback"),sr=async(t,r,i)=>{let n=i?{...i,async:!0,abortEarly:!0}:{async:!0,abortEarly:!0},a=t._zod.run({value:r,issues:[]},n);return a instanceof Promise&&(a=await a),0===a.issues.length},si=new WeakSet([Object.prototype,Error.prototype]);function sn(t,r,i){Object.defineProperty(t,r,{configurable:!0,enumerable:!1,get(){let t=i(this);return Object.defineProperty(this,r,{value:t,configurable:!0,writable:!0}),t},set(t){Object.defineProperty(this,r,{value:t,configurable:!0,writable:!0})}})}let sa=ns("ZodError",(t,r)=>{o3.init(t,r),t.name="ZodError";let i=Object.getPrototypeOf(t);si.has(i)||(si.add(i),sn(i,"format",t=>r=>(function(t,r=t=>t.message){let i={_errors:[]},n=(t,a=[])=>{for(let o of t.issues)if("invalid_union"===o.code&&o.errors.length)o.errors.map(t=>n({issues:t},[...a,...o.path]));else if("invalid_key"===o.code)n({issues:o.issues},[...a,...o.path]);else if("invalid_element"===o.code)n({issues:o.issues},[...a,...o.path]);else{let t=[...a,...o.path];if(0===t.length)i._errors.push(r(o));else{let n=i,a=0;for(;a<t.length;){let i=t[a],s=a===t.length-1;if("_errors"===i){s&&n._errors.push(r(o)),a++;continue}Object.prototype.hasOwnProperty.call(n,i)||Object.defineProperty(n,i,{value:{_errors:[]},enumerable:!0,writable:!0,configurable:!0});let l=n[i];s&&l._errors.push(r(o)),n=l,a++}}}};return n(t),i})(t,r)),sn(i,"flatten",t=>r=>(function(t,r=t=>t.message){let i={},n=[];for(let s of t.issues)if(s.path.length>0){var a,o;(a=s.path[0],o=()=>[],!Object.prototype.hasOwnProperty.call(i,a)&&("__proto__"===a?Object.defineProperty(i,a,{value:o(),writable:!0,enumerable:!0,configurable:!0}):i[a]=o()),i[a]).push(r(s))}else n.push(r(s));return{formErrors:n,fieldErrors:i}})(t,r)),sn(i,"addIssue",t=>r=>{t.issues.push(r),t.message=JSON.stringify(t.issues,iz,2)}),sn(i,"addIssues",t=>r=>{t.issues.push(...r),t.message=JSON.stringify(t.issues,iz,2)}),Object.defineProperty(i,"isEmpty",{configurable:!0,enumerable:!1,get(){return 0===this.issues.length}}))},void 0,{Parent:Error}),so=o5(sa),ss=o6(sa),sl=o8(sa),su=o7(sa),sp=(o=o5(sa),s=(t,r,i,n)=>o(t,r,i?{...i,direction:"backward"}:{direction:"backward"},o4(s,n))),sc=(l=o5(sa),u=(t,r,i,n)=>l(t,r,i,o4(u,n))),sf=(p=o6(sa),c=async(t,r,i,n)=>{let a=i?{...i,direction:"backward"}:{direction:"backward"};return await p(t,r,a,o4(c,n))}),sd=(f=o6(sa),d=async(t,r,i,n)=>await f(t,r,i,o4(d,n))),sh=(t,r,i)=>{let n=i?{...i,direction:"backward"}:{direction:"backward"};return o8(sa)(t,r,n)},sg=(t,r,i)=>o8(sa)(t,r,i),sm=async(t,r,i)=>{let n=i?{...i,direction:"backward"}:{direction:"backward"};return o7(sa)(t,r,n)},sy=async(t,r,i)=>o7(sa)(t,r,i);function sv(){np.memoizer||nc({memoizer:nb})}let sb=ns("ZodType",(t,r)=>(np.localeError||nc({localeError:(()=>{let t={string:{unit:"characters",verb:"to have"},file:{unit:"bytes",verb:"to have"},array:{unit:"items",verb:"to have"},set:{unit:"items",verb:"to have"},map:{unit:"entries",verb:"to have"}},r={regex:"input",email:"email address",url:"URL",emoji:"emoji",uuid:"UUID",uuidv4:"UUIDv4",uuidv6:"UUIDv6",nanoid:"nanoid",guid:"GUID",cuid:"cuid",cuid2:"cuid2",ulid:"ULID",xid:"XID",ksuid:"KSUID",datetime:"ISO datetime",date:"ISO date",time:"ISO time",duration:"ISO duration",ipv4:"IPv4 address",ipv6:"IPv6 address",mac:"MAC address",cidrv4:"IPv4 range",cidrv6:"IPv6 range",base64:"base64-encoded string",base64url:"base64url-encoded string",json_string:"JSON string",e164:"E.164 number",currency_code:"currency code",credit_card:"credit card number",iban:"IBAN",jwt:"JWT",template_literal:"input"},i={nan:"NaN"};function n(t,r){return"number"!==t||"number"!=typeof r||Number.isFinite(r)?i[t]??t:String(r)}return i=>{switch(i.code){case"invalid_type":{let t=n(i.expected),r=n(function(t){let r=typeof t;switch(r){case"number":return Number.isNaN(t)?"nan":"number";case"object":if(null===t)return"null";if(Array.isArray(t))return"array";if(t&&Object.getPrototypeOf(t)!==Object.prototype&&"constructor"in t&&t.constructor)return t.constructor.name}return r}(i.input),i.input);return`Invalid input: expected ${t}, received ${r}`}case"invalid_value":if(1===i.values.length)return`Invalid input: expected ${iq(i.values[0])}`;return`Invalid option: expected one of ${iA(i.values,"|")}`;case"too_big":{let r=i.exact?"exactly ":i.inclusive?"<=":"<",n=t[i.origin]??null;if(n)return`Too big: expected ${i.origin??"value"} to have ${r}${i.maximum.toString()} ${n.unit??"elements"}`;return`Too big: expected ${i.origin??"value"} to be ${r}${i.maximum.toString()}`}case"too_small":{let r=i.exact?"exactly ":i.inclusive?">=":">",n=t[i.origin]??null;if(n)return`Too small: expected ${i.origin} to have ${r}${i.minimum.toString()} ${n.unit}`;return`Too small: expected ${i.origin} to be ${r}${i.minimum.toString()}`}case"invalid_format":if("starts_with"===i.format)return`Invalid string: must start with "${i.prefix}"`;if("ends_with"===i.format)return`Invalid string: must end with "${i.suffix}"`;if("includes"===i.format)return`Invalid string: must include "${i.includes}"`;if("regex"===i.format)return`Invalid string: must match pattern ${i.pattern}`;return`Invalid ${r[i.format]??i.format}`;case"not_multiple_of":return`Invalid number: must be a multiple of ${i.divisor}`;case"unrecognized_keys":return`Unrecognized key${i.keys.length>1?"s":""}: ${iA(i.keys,", ")}`;case"invalid_key":return`Invalid key in ${i.origin}`;case"invalid_union":if(i.options&&Array.isArray(i.options)&&i.options.length>0){let t=i.options.map(t=>`'${t}'`).join(" | ");return`Invalid discriminator value. Expected ${t}`}if(!1===i.inclusive)return"Invalid input: more than one option matched";return"Invalid input";case"invalid_element":return`Invalid value in ${i.origin}`;default:return"Invalid input"}}})()}),ae.init(t,r),t.def=r,t.type=r.type,t),{check(...t){let r=this.def;return this.clone(ij(r,{checks:[...r.checks??[],...t.map(t=>"function"==typeof t?{_zod:{check:t,def:{check:"custom"},onattach:[]}}:t)]}),{parent:!0})},with(...t){return this.check(...t)},clone(t,r){return iV(this,t,r)},brand(){return this},register(t,r){return t.add(this,r),this},refine(t,r){return this.check(function(t,r={}){return new lf({type:"custom",check:"custom",fn:t,...iZ(r)})}(t,r))},superRefine(t,r){return this.check(function(t,r){var i;let n,a;return i=r=>(r.addIssue=t=>{"string"==typeof t?r.issues.push(i7(t,r.value,n._zod.def)):(t.fatal&&(t.continue=!1),t.code??(t.code="custom"),"input"in t||(t.input=r.value),t.inst??(t.inst=n),t.continue??(t.continue=!n._zod.def.abort),r.issues.push(i7(t)))},t(r.value,r)),(a=new nU({check:"custom",...iZ(r)}))._zod.check=i,n=a}(t,r))},overwrite(t){return this.check(ox(t))},optional(){return lt(this)},exactOptional(){var t;return t=this,new lr({type:"optional",innerType:t})},nullable(){return ln(this)},nullish(){return lt(ln(this))},nonoptional(t){var r;return r=this,new ls({type:"nonoptional",innerType:r,...iZ(t)})},array(){return s1(this)},or(t){return new s4({type:"union",options:[this,t],...iZ(void 0)})},and(t){var r;return r=this,new s5({type:"intersection",left:r,right:t})},transform(t){return lp(this,new s7({type:"transform",transform:t}))},default(t){var r,i;return r=this,i=t,new la({type:"default",innerType:r,get defaultValue(){return"function"==typeof i?i():iW(i)}})},prefault(t){var r,i;return r=this,i=t,new lo({type:"prefault",innerType:r,get defaultValue(){return"function"==typeof i?i():iW(i)}})},catch(t){return function(t,r){let i;return new ll({type:"catch",innerType:t,catchValue:"function"==typeof r?r:((i=()=>r)["~constantCatch"]=!0,i)})}(this,t)},pipe(t){return lp(this,t)},readonly(){var t;return t=this,new lc({type:"readonly",innerType:t})},describe(t){let r=this.clone();return op.add(r,{description:t}),r},meta(...t){if(0===t.length)return op.get(this);let r=this.clone();return op.add(r,t[0]),r},isOptional(){return this.safeParse(void 0).success},isNullable(){return this.safeParse(null).success},apply(t,...r){return 0===r.length?t(this):t(this,...r)},get"~standard"(){return ne(this,"~standard",{...ai(this),jsonSchema:{input:oO(this,"input"),output:oO(this,"output")}},!1)},set"~standard"(value){ne(this,"~standard",value)},parse:function t(r,i){return so(this,r,i,{callee:t})},parseAsync:async function t(r,i){return await ss(this,r,i,{callee:t})},safeParse(t,r){return sl(this,t,r)},async safeParseAsync(t,r){return su(this,t,r)},get spa(){return this?.safeParseAsync},set spa(value){ne(this,"spa",value)},validate(t,r){let i=this._zod.bag.validator;if(void 0!==i){if(i(t)!==se)return!0;if(!0===i.definite&&void 0===r)return!1}return function(t,r,i){let n,a=i?{...i,async:!1,abortEarly:!0}:{async:!1,abortEarly:!0},o=t._zod.bag.fallbackRun;if(o?(a[st]=!0,n=o({value:r,issues:[]},a)):n=t._zod.run({value:r,issues:[]},a),n instanceof Promise)throw new nl;return 0===n.issues.length}(this,t,r)},validateAsync(t,r){return sr(this,t,r)},encode:function t(r,i){return sp(this,r,i,{callee:t})},decode:function t(r,i){return sc(this,r,i,{callee:t})},encodeAsync:async function t(r,i){return await sf(this,r,i,{callee:t})},decodeAsync:async function t(r,i){return await sd(this,r,i,{callee:t})},safeEncode(t,r){return sh(this,t,r)},safeDecode(t,r){return sg(this,t,r)},async safeEncodeAsync(t,r){return sm(this,t,r)},async safeDecodeAsync(t,r){return sy(this,t,r)},toJSONSchema(t){return((t,r={})=>i=>{let n=o_({...i,processors:r});return oP(t,n),oT(n,t),ok(n,t)})(this,{})(t)},get description(){return op.get(this)?.description},get _def(){return this._zod.def}}),sx=ns("_ZodString",(t,r)=>{an.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{i.type="string";let{minimum:a,maximum:o,format:s,patterns:l,contentEncoding:u,laxFormat:p}=oU(t);if("number"==typeof a&&(i.minLength=a),"number"==typeof o&&(i.maxLength=o),s&&(i.format=oH[s]??s,""===i.format&&delete i.format,("time"===s||p)&&delete i.format),u&&(i.contentEncoding=u),l&&l.size>0){let t=[...l].map(oZ);1===t.length?i.pattern=t[0].source:t.length>1&&(i.allOf=[...t.map(t=>({..."draft-07"===r.target||"draft-04"===r.target||"openapi-3.0"===r.target?{type:"string"}:{},pattern:t.source}))])}})(t,r,i,0)},nt({format:t=>oU(t).format??null,minLength:t=>oU(t).minimum??null,maxLength:t=>oU(t).maximum??null},{regex(...t){return this.check(function(t,r){return new n1({check:"string_format",format:"regex",...iZ(r),pattern:t})}(...t))},includes(...t){return this.check(function(t,r){return new n4({check:"string_format",format:"includes",...iZ(r),includes:t})}(...t))},startsWith(...t){return this.check(function(t,r){return new n5({check:"string_format",format:"starts_with",...iZ(r),prefix:t})}(...t))},endsWith(...t){return this.check(function(t,r){return new n6({check:"string_format",format:"ends_with",...iZ(r),suffix:t})}(...t))},min(...t){return this.check(ov(...t))},max(...t){return this.check(oy(...t))},length(...t){return this.check(ob(...t))},nonempty(...t){return this.check(ov(1,...t))},lowercase(t){return this.check(new n2({check:"string_format",format:"lowercase",...iZ(t)}))},uppercase(t){return this.check(new n3({check:"string_format",format:"uppercase",...iZ(t)}))},trim(){return this.check(ox(t=>t.trim()))},normalize(...t){return this.check(function(t){return ox(r=>r.normalize(t))}(...t))},toLowerCase(){return this.check(ox(t=>t.toLowerCase()))},toUpperCase(){return this.check(ox(t=>t.toUpperCase()))},slugify(){return this.check(ox(t=>t.toLowerCase().trim().replace(/[^\w\s-]/g,"").replace(/[\s_-]+/g,"-").replace(/^-+|-+$/g,"")))}})),sw=ns("ZodString",(t,r)=>{an.init(t,r),sx.init(t,r)},{email(t){return this.check(new sA({type:"string",format:"email",check:"string_format",abort:!1,...iZ(t)}))},url(t){return this.check(new sk({type:"string",format:"url",check:"string_format",abort:!1,...iZ(t)}))},jwt(t){return this.check(new sV({type:"string",format:"jwt",check:"string_format",abort:!1,...iZ(t)}))},emoji(t){return this.check(new sO({type:"string",format:"emoji",check:"string_format",abort:!1,...iZ(t)}))},guid(t){return this.check(new sz({type:"string",format:"guid",check:"string_format",abort:!1,...iZ(t)}))},uuid(t){return this.check(new sC({type:"string",format:"uuid",check:"string_format",abort:!1,...iZ(t)}))},uuidv4(t){return this.check(new sC({type:"string",format:"uuid",check:"string_format",abort:!1,version:"v4",...iZ(t)}))},uuidv6(t){return this.check(new sC({type:"string",format:"uuid",check:"string_format",abort:!1,version:"v6",...iZ(t)}))},uuidv7(t){return this.check(new sC({type:"string",format:"uuid",check:"string_format",abort:!1,version:"v7",...iZ(t)}))},nanoid(t){return this.check(new sE({type:"string",format:"nanoid",check:"string_format",abort:!1,...iZ(t)}))},cuid(t){return this.check(new sI({type:"string",format:"cuid",check:"string_format",abort:!1,...iZ(t)}))},cuid2(t){return this.check(new sF({type:"string",format:"cuid2",check:"string_format",abort:!1,...iZ(t)}))},ulid(t){return this.check(new sR({type:"string",format:"ulid",check:"string_format",abort:!1,...iZ(t)}))},base64(t){return this.check(new sW({type:"string",format:"base64",check:"string_format",abort:!1,...iZ(t)}))},base64url(t){return this.check(new sU({type:"string",format:"base64url",check:"string_format",abort:!1,...iZ(t)}))},xid(t){return this.check(new sD({type:"string",format:"xid",check:"string_format",abort:!1,...iZ(t)}))},ksuid(t){return this.check(new sj({type:"string",format:"ksuid",check:"string_format",abort:!1,...iZ(t)}))},ipv4(t){return this.check(new s$({type:"string",format:"ipv4",check:"string_format",abort:!1,...iZ(t)}))},ipv6(t){return this.check(new sN({type:"string",format:"ipv6",check:"string_format",abort:!1,...iZ(t)}))},cidrv4(t){return this.check(new sB({type:"string",format:"cidrv4",check:"string_format",abort:!1,...iZ(t)}))},cidrv6(t){return this.check(new sG({type:"string",format:"cidrv6",check:"string_format",abort:!1,...iZ(t)}))},e164(t){return this.check(new sH({type:"string",format:"e164",check:"string_format",abort:!1,...iZ(t)}))},datetime(t){return this.check(new sP({type:"string",format:"datetime",check:"string_format",offset:!1,local:!1,precision:null,...iZ(t)}))},date(t){return this.check(new sL({type:"string",format:"date",check:"string_format",...iZ(t)}))},time(t){return this.check(new sT({type:"string",format:"time",check:"string_format",precision:null,...iZ(t)}))},duration(t){return this.check(new sM({type:"string",format:"duration",check:"string_format",...iZ(t)}))}});function s_(t){return new sw(oc({type:"string",...iZ(t)}))}let sS=ns("ZodStringFormat",(t,r)=>{aa.init(t,r),sx.init(t,r)}),sP=ns("ZodISODateTime",(t,r)=>{ax.init(t,r),sS.init(t,r)}),sL=ns("ZodISODate",(t,r)=>{aw.init(t,r),sS.init(t,r)}),sT=ns("ZodISOTime",(t,r)=>{a_.init(t,r),sS.init(t,r)}),sM=ns("ZodISODuration",(t,r)=>{aS.init(t,r),sS.init(t,r)}),sA=ns("ZodEmail",(t,r)=>{al.init(t,r),sS.init(t,r)}),sz=ns("ZodGUID",(t,r)=>{ao.init(t,r),sS.init(t,r)}),sC=ns("ZodUUID",(t,r)=>{as.init(t,r),sS.init(t,r)}),sk=ns("ZodURL",(t,r)=>{af.init(t,r),sS.init(t,r)}),sO=ns("ZodEmoji",(t,r)=>{ad.init(t,r),sS.init(t,r)}),sE=ns("ZodNanoID",(t,r)=>{ah.init(t,r),sS.init(t,r)}),sI=ns("ZodCUID",(t,r)=>{ag.init(t,r),sS.init(t,r)}),sF=ns("ZodCUID2",(t,r)=>{am.init(t,r),sS.init(t,r)}),sR=ns("ZodULID",(t,r)=>{ay.init(t,r),sS.init(t,r)}),sD=ns("ZodXID",(t,r)=>{av.init(t,r),sS.init(t,r)}),sj=ns("ZodKSUID",(t,r)=>{ab.init(t,r),sS.init(t,r)}),s$=ns("ZodIPv4",(t,r)=>{aP.init(t,r),sS.init(t,r)}),sN=ns("ZodIPv6",(t,r)=>{aM.init(t,r),sS.init(t,r)}),sB=ns("ZodCIDRv4",(t,r)=>{aA.init(t,r),sS.init(t,r)}),sG=ns("ZodCIDRv6",(t,r)=>{az.init(t,r),sS.init(t,r)}),sW=ns("ZodBase64",(t,r)=>{aO.init(t,r),sS.init(t,r)}),sU=ns("ZodBase64URL",(t,r)=>{aI.init(t,r),sS.init(t,r)}),sH=ns("ZodE164",(t,r)=>{aF.init(t,r),sS.init(t,r)}),sV=ns("ZodJWT",(t,r)=>{aR.init(t,r),sS.init(t,r)}),sZ=ns("ZodNumber",(t,r)=>{aD.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let{minimum:a,maximum:o,multipleOf:s,exclusiveMaximum:l,exclusiveMinimum:u,isInt:p}=oU(t);i.type=p?"integer":"number";let c="number"==typeof u&&u>=(a??-1/0),f="number"==typeof l&&l<=(o??1/0),d="draft-04"===r.target||"openapi-3.0"===r.target;if(c?d?(i.minimum=u,i.exclusiveMinimum=!0):i.exclusiveMinimum=u:"number"==typeof a&&(i.minimum=a),f?d?(i.maximum=l,i.exclusiveMaximum=!0):i.exclusiveMaximum=l:"number"==typeof o&&(i.maximum=o),s){let a=new Set;for(let o of s)Number.isFinite(o)&&0!==o?a.add(Math.abs(o)):oS(t,r,i,n,`A multipleOf divisor of ${o} cannot be represented in JSON Schema`);let[o,...l]=a;void 0!==o&&(i.multipleOf=o),l.length&&(i.allOf=[...i.allOf??[],...l.map(t=>({multipleOf:t}))])}})(t,r,i,n),t.isFinite=!0},nt({minValue:t=>{let{minimum:r,exclusiveMinimum:i}=oU(t);return Math.max(r??-1/0,i??-1/0)},maxValue:t=>{let{maximum:r,exclusiveMaximum:i}=oU(t);return Math.min(r??1/0,i??1/0)},isInt:t=>{let{isInt:r,multipleOf:i}=oU(t);return!!r||!!i?.some(Number.isSafeInteger)},format:t=>oU(t).format??null},{gt(t,r){return this.check(oh(t,r))},gte(t,r){return this.check(og(t,r))},min(t,r){return this.check(og(t,r))},lt(t,r){return this.check(of(t,r))},lte(t,r){return this.check(od(t,r))},max(t,r){return this.check(od(t,r))},int(t){return this.check(sJ(t))},safe(t){return this.check(sJ(t))},positive(t){return this.check(oh(0,t))},nonnegative(t){return this.check(og(0,t))},negative(t){return this.check(of(0,t))},nonpositive(t){return this.check(od(0,t))},multipleOf(t,r){return this.check(om(t,r))},step(t,r){return this.check(om(t,r))},finite(){return this}}));function sq(t){return new sZ(oc({type:"number",checks:[],...iZ(t)}))}let sK=ns("ZodNumberFormat",(t,r)=>{aj.init(t,r),sZ.init(t,r)});function sJ(t){return new sK({type:"number",check:"number_format",abort:!1,format:"safeint",...iZ(t)})}let sY=ns("ZodUnknown",(t,r)=>{a$.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(t,r,i)=>{}});function sX(){return new sY({type:"unknown"})}let sQ=ns("ZodNever",(t,r)=>{aN.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(t,r,i)=>{r.not={}}}),s0=ns("ZodArray",(t,r)=>{sv(),aW.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let a=t._zod.def,{minimum:o,maximum:s}=oU(t);"number"==typeof o&&(i.minItems=o),"number"==typeof s&&(i.maxItems=s),i.type="array",i.items=oP(a.element,r,{...n,path:[...n.path,"items"]})})(t,r,i,n),t.element=r.element},{min(t,r){return this.check(ov(t,r))},nonempty(t){return this.check(ov(1,t))},max(t,r){return this.check(oy(t,r))},length(t,r){return this.check(ob(t,r))},unwrap(){return this.element}});function s1(t,r){return new s0({type:"array",element:t,...iZ(r)})}let s2=ns("ZodObject",(t,r)=>{var i;let n,a;sv(),aK.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let a=t._zod.def,o=a.shape;if(Object.getOwnPropertySymbols(o).length&&oS(t,r,i,n,"Symbol keys cannot be represented in JSON Schema"))return;for(let t in i.type="object",i.properties={},o)iO(i.properties,t,oP(o[t],r,{...n,path:[...n.path,"properties",t]}));let s=[];for(let t of Object.keys(o)){let i=a.shape[t];("input"===r.io?void 0===oq(i):void 0===i._zod.optout)&&s.push(t)}s.length>0&&(i.required=s),a.catchall?._zod.def.type==="never"?i.additionalProperties=!1:a.catchall?a.catchall&&(i.additionalProperties=oP(a.catchall,r,{...n,path:[...n.path,"additionalProperties"]})):"output"===r.io&&(i.additionalProperties=!1)})(t,r,i,n),i="shape",(a=i in(n=Object.getPrototypeOf(t))?void 0:n)&&Object.defineProperty(a,i,{configurable:!0,get(){let t={configurable:!0,writable:!0,enumerable:!1,value:void 0};return Object.defineProperty(this,i,t),t.value=(t=>t._zod.def.shape)(this),Object.defineProperty(this,i,t),t.value},set(t){Object.defineProperty(this,i,{configurable:!0,writable:!0,enumerable:!1,value:t})}})},{keyof(){var t;return new s9({type:"enum",entries:Array.isArray(t=Object.keys(this._zod.def.shape))?Object.fromEntries(t.map(t=>[t,t])):t,...iZ(void 0)})},catchall(t){return this.clone(ij(this._zod.def,{catchall:t}))},passthrough(){return this.clone(ij(this._zod.def,{catchall:sX()}))},loose(){return this.clone(ij(this._zod.def,{catchall:sX()}))},strict(){return this.clone(ij(this._zod.def,{catchall:new sQ({type:"never",...iZ(void 0)})}))},strip(){return this.clone(ij(this._zod.def,{catchall:void 0}))},extend(t){if(!iG(t))throw Error("Invalid input to extend: expected a plain object");let r=this._zod.def.checks;if(r&&r.length>0){let r=iI(this);for(let i of Reflect.ownKeys(t))if(void 0!==Object.getOwnPropertyDescriptor(r,i))throw Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.")}return iV(this,ij(this._zod.def,{shape:iX(this,t)}))},safeExtend(t){if(!iG(t))throw Error("Invalid input to safeExtend: expected a plain object");return iV(this,ij(this._zod.def,{shape:iX(this,t)}))},merge(t){if(!t?._zod?.def)throw Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");if(this._zod.def.checks?.length)throw Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");let r={};return iD(r,this,Reflect.ownKeys(iI(this))),iD(r,t,Reflect.ownKeys(iI(t))),iV(this,ij(this._zod.def,{shape:r,get catchall(){return t._zod.def.catchall},checks:t._zod.def.checks??[]}))},pick(t){return function(t,r){let i=t._zod.def,n=i.checks;if(n&&n.length>0)throw Error(".pick() cannot be used on object schemas containing refinements");let a={};return iD(a,t,iY(t,r)),iV(t,ij(i,{shape:a,checks:[]}))}(this,t)},omit(t){return function(t,r){let i=t._zod.def,n=i.checks;if(n&&n.length>0)throw Error(".omit() cannot be used on object schemas containing refinements");let a=new Set(iY(t,r)),o={};return iD(o,t,Reflect.ownKeys(iI(t)).filter(t=>!a.has(t))),iV(t,ij(i,{shape:o,checks:[]}))}(this,t)},partial(...t){return iQ(le,this,t[0])},exactPartial(...t){return iQ(lr,this,t[0],"exactPartial")},required(...t){var r;let i,n;return i=(r=t[0])?new Set(iY(this,r)):void 0,iD(n={},this,Reflect.ownKeys(iI(this)),(t,r)=>i&&!i.has(r)?t:new ls({type:"nonoptional",innerType:t})),iV(this,ij(this._zod.def,{shape:n}))}});function s3(t,r){return new s2({type:"object",shape:t??{},...iZ(r)})}let s4=ns("ZodUnion",(t,r)=>{aY.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a,o,s;return o=!1===(a=t._zod.def).inclusive,s=a.options.map((t,i)=>oP(t,r,{...n,path:[...n.path,o?"oneOf":"anyOf",i]})),void(o?i.oneOf=s:i.anyOf=s)},t.options=r.options}),s5=ns("ZodIntersection",(t,r)=>{aX.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a,o,s,l,u;return o=oP((a=t._zod.def).left,r,{...n,path:[...n.path,"allOf",0]}),s=oP(a.right,r,{...n,path:[...n.path,"allOf",1]}),void(i.allOf=u=[...(l=t=>"allOf"in t&&1===Object.keys(t).length)(o)?o.allOf:[o],...l(s)?s.allOf:[s]],r.intersections.push(u))}}),s6=ns("ZodRecord",(t,r)=>{sv(),a0.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let a=t._zod.def;i.type="object";let o=a.keyType,s=oU(o).patterns;if("loose"===a.mode&&s&&s.size>0){let t=oP(a.valueType,r,{...n,path:[...n.path,"patternProperties","*"]});for(let r of(i.patternProperties={},s))iO(i.patternProperties,oZ(r).source,t)}else{if("draft-07"===r.target||"draft-2020-12"===r.target){i.propertyNames=oP(a.keyType,r,{...n,path:[...n.path,"propertyNames"]});let o=oK.get(r);o||(o=[],oK.set(r,o),r.deferred.push(()=>(function(t){let r=new Map;for(let i of t.seen.values())i.def&&!r.has(i.schema)&&r.set(i.schema,i);let i=new Map;for(let n of oK.get(t)??[]){let a=t.seen.get(n),o=(a?.def??a?.schema)?.propertyNames;if(!o||!0===o||i.has(o))continue;let s=function t(r,i,n){if(i.$ref){if(n.has(i))return i;n.add(i);let a=r.get(i)?.def;if(!a)return i;let o=t(r,a,n);return o===a?i:o}for(let a of["anyOf","oneOf"]){let o=i[a];if(!Array.isArray(o))continue;let s=o.map(i=>t(r,i,n));s.some((t,r)=>t!==o[r])&&(i={...i,[a]:s})}let a=Array.isArray(i.type)?i.type:[i.type],o=!a.includes("string")&&a.some(t=>"number"===t||"integer"===t),s=i.enum??(void 0!==i.const?[i.const]:void 0);if(!o&&!s?.some(t=>"number"==typeof t))return i;let{minimum:l,maximum:u,exclusiveMinimum:p,exclusiveMaximum:c,multipleOf:f,format:d,id:h,...g}=i;return g.enum?g.enum=g.enum.map(t=>"number"==typeof t?String(t):t):"number"==typeof g.const&&(g.const=String(g.const)),o&&(g.type="string",s||(g.pattern=(a.includes("number")?nB:nN).source)),g}(r,o,new Set);s!==o&&i.set(o,s)}if(i.size)for(let r of t.seen.values())for(let t of[r.schema,r.def]){let r=t&&i.get(t.propertyNames);r&&(t.propertyNames=r)}})(r))),o.push(t)}i.additionalProperties=oP(a.valueType,r,{...n,path:[...n.path,"additionalProperties"]})}let l=o._zod.values,u="input"===r.io&&void 0!==oq(a.valueType);if(l&&!a.partial&&!u){let t=[...l].filter(t=>"string"==typeof t||"number"==typeof t);t.length>0&&(i.required=t.map(String))}})(t,r,i,n),t.keyType=r.keyType,t.valueType=r.valueType});function s8(t,r,i){return new s6(r&&r._zod?{type:"record",keyType:t,valueType:r,...iZ(i)}:{type:"record",keyType:s_(),valueType:t,...iZ(r)})}let s9=ns("ZodEnum",(t,r)=>{a1.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let a=iM(t._zod.def.entries);if(0===a.length){i.not={};return}a.every(t=>"number"==typeof t)&&(i.type="number"),a.every(t=>"string"==typeof t)&&(i.type="string"),i.enum=a})(t,0,i,0),t.enum=r.entries,t.options=[...t._zod.values];let i=new Set(Object.keys(r.entries));t.extract=(t,n)=>{let a={};for(let n of t)if(i.has(n))a[n]=r.entries[n];else throw Error(`Key ${n} not found in enum`);return new s9({...r,checks:[],...iZ(n),entries:a})},t.exclude=(t,n)=>{let a={...r.entries};for(let r of t)if(i.has(r))delete a[r];else throw Error(`Key ${r} not found in enum`);return new s9({...r,checks:[],...iZ(n),entries:a})}}),s7=ns("ZodTransform",(t,r)=>{sv(),a2.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{oS(t,r,i,n,"Transforms cannot be represented in JSON Schema")},t._zod.parse=(i,n)=>{if("backward"===n.direction)throw new nu(t.constructor.name);i.addIssue=n=>{"string"==typeof n?i.issues.push(i7(n,i.value,r)):(n.fatal&&(n.continue=!1),n.code??(n.code="custom"),"input"in n||(n.input=i.value),n.inst??(n.inst=t),i.issues.push(i7(n)))};let a=r.transform(i.value,i);return a instanceof Promise?a.then(t=>(i.value=t,i)):(i.value=a,i)}}),le=ns("ZodOptional",(t,r)=>{a4.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>oX(t,r,i,n),t.unwrap=()=>t._zod.def.innerType});function lt(t){return new le({type:"optional",innerType:t})}let lr=ns("ZodExactOptional",(t,r)=>{a5.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>oX(t,r,i,n),t.unwrap=()=>t._zod.def.innerType}),li=ns("ZodNullable",(t,r)=>{a6.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a,o,s;return o=oP((a=t._zod.def).innerType,r,n),s=r.seen.get(t),void("openapi-3.0"===r.target?(s.ref=a.innerType,i.nullable=!0):i.anyOf=[o,{type:"null"}])},t.unwrap=()=>t._zod.def.innerType});function ln(t){return new li({type:"nullable",innerType:t})}let la=ns("ZodDefault",(t,r)=>{a8.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a,o;return oP((a=t._zod.def).innerType,r,n),r.seen.get(t).ref=a.innerType,void((o=oY(a.defaultValue,t,r,i,n))!==oJ&&(i.default=o))},t.unwrap=()=>t._zod.def.innerType,t.removeDefault=t.unwrap}),lo=ns("ZodPrefault",(t,r)=>{a7.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let a=t._zod.def;if(oP(a.innerType,r,n),r.seen.get(t).ref=a.innerType,"input"!==r.io)return;let o=oY(a.defaultValue,t,r,i,n);o!==oJ&&(i._prefault=o)})(t,r,i,n),t.unwrap=()=>t._zod.def.innerType}),ls=ns("ZodNonOptional",(t,r)=>{oe.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a;oP((a=t._zod.def).innerType,r,n),r.seen.get(t).ref=a.innerType},t.unwrap=()=>t._zod.def.innerType}),ll=ns("ZodCatch",(t,r)=>{oi.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>((t,r,i,n)=>{let a,o=t._zod.def;oP(o.innerType,r,n),r.seen.get(t).ref=o.innerType;try{a=o.catchValue(void 0)}catch{oS(t,r,i,n,"Dynamic catch values are not supported in JSON Schema");return}i.default=a})(t,r,i,n),t.unwrap=()=>t._zod.def.innerType,t.removeCatch=t.unwrap}),lu=ns("ZodPipe",(t,r)=>{on.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a,o,s;return o=(a=t._zod.def).in._zod.traits.has("$ZodTransform"),void(oP(s="input"===r.io?o?a.out:a.in:a.out,r,n),r.seen.get(t).ref=s)},t.in=r.in,t.out=r.out});function lp(t,r){return new lu({type:"pipe",in:t,out:r})}let lc=ns("ZodReadonly",(t,r)=>{oo.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{let a;oP((a=t._zod.def).innerType,r,n),r.seen.get(t).ref=a.innerType,i.readOnly=!0},t.unwrap=()=>t._zod.def.innerType}),lf=ns("ZodCustom",(t,r)=>{ol.init(t,r),sb.init(t,r),t._zod.processJSONSchema=(r,i,n)=>{oS(t,r,i,n,"Custom types cannot be represented in JSON Schema")}});y||(y={});var ld=i(759088),lh=i(723446),lg=i(798190),lm=i(284175),ly=i(846487),lv=i(119754),lb=i(485032),lx=i(508994),lw=i(355230),l_=i(119608),lS=i(518742),lP=i(724862),lL=i(472653),lT=i(445800);let lM={dashAlignMode:"f32",dashGapPickable:"i32",dashUnits:"i32"},lA=`
struct PathStyleUniforms {
  dashAlignMode: f32,
  dashGapPickable: i32,
  dashUnits: i32,
};
@group(0) @binding(auto) var<uniform> pathStyle: PathStyleUniforms;

fn pathStyle_mod(value: f32, period: f32) -> f32 {
  return value - floor(value / period) * period;
}

fn pathStyle_dashIntegral(position: f32, solid: f32, period: f32) -> f32 {
  return floor(position / period) * solid + min(pathStyle_mod(position, period), solid);
}

fn pathStyle_fitPeriod(length: f32, period: f32) -> f32 {
  return max(length / max(round(length / period), 1.0), 0.0001);
}
`,lz=`
struct PathStyleUniforms {
  dashGapPickable: i32,
};
@group(0) @binding(auto) var<uniform> pathStyle: PathStyleUniforms;
const PATH_STYLE_PI = 3.141592653589793;
fn pathStyle_mod(value: f32, period: f32) -> f32 {
  return value - floor(value / period) * period;
}
`,lC=`
// Calculate position along rounded rectangle perimeter in stroke-width units
fn pathStyle_getPerimeterPosition(fragUV: vec2<f32>, dims: vec2<f32>, radii: vec4<f32>, lineWidth: f32) -> f32 {
  let width = dims.x;
  let height = dims.y;

  let maxRadius = min(width, height) * 0.5;
  let rBL = min(radii.w, maxRadius);
  let rTL = min(radii.z, maxRadius);
  let rTR = min(radii.x, maxRadius);
  let rBR = min(radii.y, maxRadius);

  let p = fragUV * dims;

  let leftLen = height - rBL - rTL;
  let topLen = width - rTL - rTR;
  let rightLen = height - rTR - rBR;
  let bottomLen = width - rBR - rBL;

  let arcBL = PATH_STYLE_PI * 0.5 * rBL;
  let arcTL = PATH_STYLE_PI * 0.5 * rTL;
  let arcTR = PATH_STYLE_PI * 0.5 * rTR;
  let arcBR = PATH_STYLE_PI * 0.5 * rBR;

  var pos = 0.0;

  let distLeft = p.x;
  let distRight = width - p.x;
  let distBottom = p.y;
  let distTop = height - p.y;
  let minDist = min(min(distLeft, distRight), min(distBottom, distTop));

  if (p.x < rBL && p.y < rBL) {
    let c = vec2<f32>(rBL, rBL);
    let d = p - c;
    let angle = atan2(-d.x, -d.y);
    pos = angle / (PATH_STYLE_PI * 0.5) * arcBL;
  } else if (p.x < rTL && p.y > height - rTL) {
    let c = vec2<f32>(rTL, height - rTL);
    let d = p - c;
    let angle = atan2(d.y, -d.x);
    pos = arcBL + leftLen + angle / (PATH_STYLE_PI * 0.5) * arcTL;
  } else if (p.x > width - rTR && p.y > height - rTR) {
    let c = vec2<f32>(width - rTR, height - rTR);
    let d = p - c;
    let angle = atan2(d.x, d.y);
    pos = arcBL + leftLen + arcTL + topLen + angle / (PATH_STYLE_PI * 0.5) * arcTR;
  } else if (p.x > width - rBR && p.y < rBR) {
    let c = vec2<f32>(width - rBR, rBR);
    let d = p - c;
    let angle = atan2(-d.y, d.x);
    pos = arcBL + leftLen + arcTL + topLen + arcTR + rightLen + angle / (PATH_STYLE_PI * 0.5) * arcBR;
  } else if (minDist == distLeft) {
    pos = arcBL + clamp(p.y - rBL, 0.0, leftLen);
  } else if (minDist == distTop) {
    pos = arcBL + leftLen + arcTL + clamp(p.x - rTL, 0.0, topLen);
  } else if (minDist == distRight) {
    pos = arcBL + leftLen + arcTL + topLen + arcTR + clamp(height - rTR - p.y, 0.0, rightLen);
  } else {
    pos = arcBL + leftLen + arcTL + topLen + arcTR + rightLen + arcBR + clamp(width - rBR - p.x, 0.0, bottomLen);
  }

  return pos / lineWidth;
}

// Simple rectangular perimeter calculation (no rounded corners)
fn pathStyle_getRectPerimeterPosition(fragUV: vec2<f32>, dims: vec2<f32>, lineWidth: f32) -> f32 {
  let width = dims.x;
  let height = dims.y;

  let distLeft = fragUV.x * width;
  let distRight = (1.0 - fragUV.x) * width;
  let distBottom = fragUV.y * height;
  let distTop = (1.0 - fragUV.y) * height;

  let minDist = min(min(distLeft, distRight), min(distBottom, distTop));

  var pos = 0.0;
  if (minDist == distLeft) {
    pos = fragUV.y * height;
  } else if (minDist == distTop) {
    pos = height + fragUV.x * width;
  } else if (minDist == distRight) {
    pos = height + width + (1.0 - fragUV.y) * height;
  } else {
    pos = 2.0 * height + width + (1.0 - fragUV.x) * width;
  }

  return pos / lineWidth;
}
`;var lk=i(907914),lO=i(452948),lE=i(782859),lI=i(639426);let lF={"glsl:vs:#main-end":`
#ifdef PATH_STYLE_OFFSET
float offsetWidth = abs(instanceOffsets * 2.0) + 1.0;
float offsetDir = sign(instanceOffsets);
vPathPosition.x = (vPathPosition.x + offsetDir) * offsetWidth - offsetDir;
vPathPosition.y *= offsetWidth;
vPathLength *= offsetWidth;
#ifdef DASH_ENABLED
vDashSegment *= offsetWidth;
#endif
#endif
#ifdef DASH_ENABLED
float strokeHalfWidth = width.x;
#ifdef PATH_STYLE_OFFSET
strokeHalfWidth /= offsetWidth;
#endif
float dashWidthPixels = path.billboard
? strokeHalfWidth * project.focalDistance
: strokeHalfWidth * project.scale;
float strokeHalfWidthPixels = path.billboard
? strokeHalfWidth
: strokeHalfWidth * project.scale;
float dashUnitPixels = strokeHalfWidthPixels;
if (pathStyle.dashUnits == 1) {
dashUnitPixels = 1.0;
} else if (pathStyle.dashUnits == 2) {
dashUnitPixels = project_size_to_pixel(1.0);
} else if (pathStyle.dashUnits == 3) {
dashUnitPixels = project.scale;
}
pathStyle_dashArray = instanceDashArrays * (dashUnitPixels / dashWidthPixels);
#ifdef DASH_MODE_PATH
vec2 dashOffsetAndLength = (instanceDashOffsets * project.scale) / dashWidthPixels;
pathStyle_dashPathLength = dashOffsetAndLength.y;
float dashUnitLength = pathStyle_dashArray.x + pathStyle_dashArray.y;
float dashPeriod = pathStyle.dashAlignMode == 0.0
? dashUnitLength
: pathStyle_dashPathLength / max(round(pathStyle_dashPathLength / max(dashUnitLength, 0.0001)), 1.0);
pathStyle_dashOffset = dashPeriod > 0.0 ? mod(dashOffsetAndLength.x, dashPeriod) : 0.0;
#else
pathStyle_dashOffset = 0.0;
pathStyle_dashPathLength = 0.0;
#endif
#endif
`,"glsl:fs:#main-end":`
#ifdef DASH_ENABLED
#ifdef ANTIALIASING
if (inRoundedDashGap) {
float pathCoverage = smoothedge(0.0, edgePixels);
float resolvedCapMultiplier =
min(pathCoverage, roundedDashResolvedCoverage) / max(pathCoverage, 1e-6);
dashCoverage = mix(
resolvedCapMultiplier,
roundedDashDutyCycle,
roundedDashSubPixelBlend
);
}
#endif
if (shouldDiscardDash) {
discard;
}
fragColor.a *= dashCoverage;
#endif
#ifdef PATH_STYLE_OFFSET
#ifndef ANTIALIASING
if (abs(vPathPosition.x) > 1.0) {
discard;
}
#endif
#endif
`},lR={"glsl:vs:#decl":`
layout(std140) uniform pathStyleUniforms {
float dashAlignMode;
bool dashGapPickable;
highp int dashUnits;
} pathStyle;
`,"glsl:fs:#decl":`
layout(std140) uniform pathStyleUniforms {
float dashAlignMode;
bool dashGapPickable;
highp int dashUnits;
} pathStyle;
in vec2 vDashSegment;
float dashPatternIntegral(float position, float solidLength, float unitLength) {
return floor(position / unitLength) * solidLength +
min(mod(position, unitLength), solidLength);
}
float dashPatternCoverage(
float position,
float solidLength,
float unitLength,
float filterWidth
) {
float halfFilter = 0.5 * filterWidth;
float reducedPosition = mod(position, unitLength);
return (dashPatternIntegral(reducedPosition + halfFilter, solidLength, unitLength) -
dashPatternIntegral(reducedPosition - halfFilter, solidLength, unitLength)) / filterWidth;
}
`,"glsl:fs:#main-start":`
float dashCoverage = 1.0;
bool shouldDiscardDash = false;
bool inRoundedDashGap = false;
float roundedDashResolvedCoverage = 1.0;
float roundedDashSubPixelBlend = 0.0;
float roundedDashDutyCycle = 1.0;
float solidLength = pathStyle_dashArray.x;
float gapLength = pathStyle_dashArray.y;
float unitLength = solidLength + gapLength;
if (unitLength > 0.0 && gapLength > 0.0) {
float offset;
if (pathStyle.dashAlignMode == 0.0) {
offset = pathStyle_dashOffset;
} else {
#ifdef DASH_MODE_PATH
unitLength = pathStyle_dashPathLength / max(round(pathStyle_dashPathLength / unitLength), 1.0);
#else
unitLength = vDashSegment.y / max(round(vDashSegment.y / unitLength), 1.0);
#endif
solidLength = min(solidLength, unitLength);
offset = solidLength / 2.0;
#ifdef DASH_MODE_PATH
offset += pathStyle_dashOffset;
#endif
}
float alongPath = vDashSegment.x + offset;
float unitOffset = mod(alongPath, unitLength);
float filterWidth = max(fwidth(alongPath), 0.0001);
if (bool(picking.isActive)) {
bool inGap = unitOffset > solidLength;
if (inGap && path.capType > 0.5) {
inGap = length(vec2(
min(unitOffset - solidLength, unitLength - unitOffset),
vPathPosition.x
)) > 1.0;
}
if (inGap && !pathStyle.dashGapPickable) {
shouldDiscardDash = true;
}
} else if (path.capType <= 0.5) {
float filterCenter = alongPath;
#ifndef DASH_MODE_PATH
if (pathStyle.dashAlignMode == 0.0 && vDashSegment.y > filterWidth) {
float halfFilter = 0.5 * filterWidth;
float segmentPosition = vDashSegment.x;
filterCenter += clamp(
clamp(segmentPosition, halfFilter, vDashSegment.y - halfFilter) - segmentPosition,
-halfFilter,
halfFilter
);
}
#endif
dashCoverage = dashPatternCoverage(filterCenter, solidLength, unitLength, filterWidth);
} else {
float distanceAlongGap = min(unitOffset - solidLength, unitLength - unitOffset);
float distanceToEnd = length(vec2(max(distanceAlongGap, 0.0), vPathPosition.x));
float capEdgePixels = (1.0 - distanceToEnd) / max(fwidth(distanceToEnd), 1e-6);
if (distanceAlongGap > 0.0) {
inRoundedDashGap = true;
roundedDashResolvedCoverage = smoothedge(0.0, capEdgePixels);
dashCoverage = roundedDashResolvedCoverage;
}
float subPixelBlend = smoothstep(unitLength, 2.0 * unitLength, filterWidth);
roundedDashSubPixelBlend = subPixelBlend;
float boundedSolidLength = min(solidLength, unitLength);
float effectiveGap = max(unitLength - boundedSolidLength, 0.0);
float capSpan = 2.0 * sqrt(max(1.0 - vPathPosition.x * vPathPosition.x, 0.0));
float roundedDutyCycle = clamp(
(boundedSolidLength + min(effectiveGap, capSpan)) / unitLength,
0.0,
1.0
);
roundedDashDutyCycle = roundedDutyCycle;
dashCoverage = mix(dashCoverage, roundedDutyCycle, subPixelBlend);
}
dashCoverage = clamp(dashCoverage, 0.0, 1.0);
shouldDiscardDash = shouldDiscardDash || dashCoverage <= 0.0;
}
`},lD={"glsl:vs:#main-end":`
pathStyle_dashArray = instanceDashArrays;
`,"glsl:fs:#decl":`
layout(std140) uniform pathStyleUniforms {
bool dashGapPickable;
} pathStyle;
#define PI 3.141592653589793
`,"glsl:fs:#main-start":`
bool inDashGap = false;
float dashUnitLength = pathStyle_dashArray.x + pathStyle_dashArray.y;
if (dashUnitLength > 0.0 && scatterplot.stroked > 0.5) {
float _distToCenter = length(unitPosition) * outerRadiusPixels;
float innerRadius = innerUnitRadius * outerRadiusPixels;
if (_distToCenter >= innerRadius) {
float strokeWidth = (1.0 - innerUnitRadius) * outerRadiusPixels;
float midStrokeRadius = (innerUnitRadius + 1.0) * 0.5 * outerRadiusPixels;
float angle = atan(unitPosition.y, unitPosition.x) + PI;
float circumference = 2.0 * PI * midStrokeRadius;
float posAlongStroke = (angle / (2.0 * PI)) * circumference / strokeWidth;
float unitOffset = mod(posAlongStroke, dashUnitLength);
if (unitOffset > pathStyle_dashArray.x) {
if (scatterplot.filled > 0.5) {
inDashGap = true;
} else {
if (!(pathStyle.dashGapPickable && bool(picking.isActive))) {
discard;
}
}
}
}
}
`,"glsl:fs:#main-end":`
if (inDashGap) {
float alphaFactor = fragColor.a / max(vLineColor.a, 0.001);
fragColor = vec4(vFillColor.rgb, vFillColor.a * alphaFactor);
fragColor = picking_filterPickingColor(fragColor);
fragColor = picking_filterHighlightColor(fragColor);
}
`},lj={"glsl:vs:#main-end":`
pathStyle_dashArray = instanceDashArrays;
`,"glsl:fs:#decl":`
layout(std140) uniform pathStyleUniforms {
bool dashGapPickable;
} pathStyle;
#define PI 3.141592653589793
float getPerimeterPosition(vec2 fragUV, vec2 dims, vec4 radii, float lineWidth) {
float width = dims.x;
float height = dims.y;
float maxRadius = min(width, height) * 0.5;
float rBL = min(radii.w, maxRadius);
float rTL = min(radii.z, maxRadius);
float rTR = min(radii.x, maxRadius);
float rBR = min(radii.y, maxRadius);
vec2 p = fragUV * dims;
float leftLen = height - rBL - rTL;
float topLen = width - rTL - rTR;
float rightLen = height - rTR - rBR;
float bottomLen = width - rBR - rBL;
float arcBL = PI * 0.5 * rBL;
float arcTL = PI * 0.5 * rTL;
float arcTR = PI * 0.5 * rTR;
float arcBR = PI * 0.5 * rBR;
float pos = 0.0;
float distLeft = p.x;
float distRight = width - p.x;
float distBottom = p.y;
float distTop = height - p.y;
float minDist = min(min(distLeft, distRight), min(distBottom, distTop));
if (p.x < rBL && p.y < rBL) {
vec2 c = vec2(rBL, rBL);
vec2 d = p - c;
float angle = atan(-d.x, -d.y);
pos = angle / (PI * 0.5) * arcBL;
} else if (p.x < rTL && p.y > height - rTL) {
vec2 c = vec2(rTL, height - rTL);
vec2 d = p - c;
float angle = atan(d.y, -d.x);
pos = arcBL + leftLen + angle / (PI * 0.5) * arcTL;
} else if (p.x > width - rTR && p.y > height - rTR) {
vec2 c = vec2(width - rTR, height - rTR);
vec2 d = p - c;
float angle = atan(d.x, d.y);
pos = arcBL + leftLen + arcTL + topLen + angle / (PI * 0.5) * arcTR;
} else if (p.x > width - rBR && p.y < rBR) {
vec2 c = vec2(width - rBR, rBR);
vec2 d = p - c;
float angle = atan(-d.y, d.x);
pos = arcBL + leftLen + arcTL + topLen + arcTR + rightLen + angle / (PI * 0.5) * arcBR;
} else if (minDist == distLeft) {
pos = arcBL + clamp(p.y - rBL, 0.0, leftLen);
} else if (minDist == distTop) {
pos = arcBL + leftLen + arcTL + clamp(p.x - rTL, 0.0, topLen);
} else if (minDist == distRight) {
pos = arcBL + leftLen + arcTL + topLen + arcTR + clamp(height - rTR - p.y, 0.0, rightLen);
} else {
pos = arcBL + leftLen + arcTL + topLen + arcTR + rightLen + arcBR + clamp(width - rBR - p.x, 0.0, bottomLen);
}
return pos / lineWidth;
}
float getRectPerimeterPosition(vec2 fragUV, vec2 dims, float lineWidth) {
float width = dims.x;
float height = dims.y;
float distLeft = fragUV.x * width;
float distRight = (1.0 - fragUV.x) * width;
float distBottom = fragUV.y * height;
float distTop = (1.0 - fragUV.y) * height;
float minDist = min(min(distLeft, distRight), min(distBottom, distTop));
float pos = 0.0;
if (minDist == distLeft) {
pos = fragUV.y * height;
} else if (minDist == distTop) {
pos = height + fragUV.x * width;
} else if (minDist == distRight) {
pos = height + width + (1.0 - fragUV.y) * height;
} else {
pos = 2.0 * height + width + (1.0 - fragUV.x) * width;
}
return pos / lineWidth;
}
`,"glsl:fs:#main-start":`
bool inDashGap = false;
float dashUnitLength = pathStyle_dashArray.x + pathStyle_dashArray.y;
if (dashUnitLength > 0.0 && textBackground.stroked) {
float distToEdge;
bool hasRoundedCorners = textBackground.borderRadius != vec4(0.0);
if (hasRoundedCorners) {
distToEdge = round_rect(uv, dimensions, textBackground.borderRadius);
} else {
distToEdge = rect(uv, dimensions);
}
if (distToEdge <= vLineWidth && distToEdge >= 0.0) {
float posAlongStroke;
if (hasRoundedCorners) {
posAlongStroke = getPerimeterPosition(uv, dimensions, textBackground.borderRadius, vLineWidth);
} else {
posAlongStroke = getRectPerimeterPosition(uv, dimensions, vLineWidth);
}
float unitOffset = mod(posAlongStroke, dashUnitLength);
if (unitOffset > pathStyle_dashArray.x) {
if (vFillColor.a > 0.0) {
inDashGap = true;
} else {
if (!(pathStyle.dashGapPickable && bool(picking.isActive))) {
discard;
}
}
}
}
}
`,"glsl:fs:#main-end":`
if (inDashGap) {
float alphaFactor = fragColor.a / max(vLineColor.a, 0.001);
fragColor = vec4(vFillColor.rgb, vFillColor.a * alphaFactor);
fragColor = picking_filterPickingColor(fragColor);
fragColor = picking_filterHighlightColor(fragColor);
}
`},l$={"glsl:vs:DECKGL_FILTER_SIZE":`
float offsetWidth = abs(instanceOffsets * 2.0) + 1.0;
size *= offsetWidth;
`},lN={widths:0,pixels:1,meters:2,common:3},lB=["instanceDashArrays","instanceDashOffsets","instanceOffsets"];function lG(t,r,i){let n=t.context.viewport;if(!(n instanceof A.A)||n.zoom<12)return t.projectPosition(r,t.state.preproject?{sourceCrs:t.internalState.packedCrs,modelMatrix:null,coordinateOrigin:[0,0,0],autoOffset:!1}:{autoOffset:!1});let a=lI.Z0([],[r[0],r[1],r[2]||0,1],i.modelMatrix);switch(t.props.coordinateSystem){case"meter-offsets":case"lnglat-offsets":break;default:if(t.internalState.packedCrs?.signature==="WGS84"&&Math.abs(a[1]-i.coordinateOrigin[1])>.25){let t=a[0];i.wrapLongitude&&(t=((t+180)%360+360)%360-180);let r=n.projectPosition([t,a[1],0]);return[r[0]-i.commonOrigin[0],r[1]-i.commonOrigin[1],a[2]*i.commonUnitsPerMeter[2]]}lE.jb(a,a,i.coordinateOrigin)}let o=a[1],s=lE.Ln([],i.commonUnitsPerWorldUnit,i.commonUnitsPerWorldUnit2,o);return lE.lw([],a,s)}class lW extends lS.A{constructor({dash:t=!1,offset:r=!1,dashMode:i,highPrecisionDash:n=!1}={}){let a=i??(n?"path":"segment");super({dash:t||n||void 0!==i,offset:r,dashMode:a,highPrecisionDash:"path"===a})}getLayerType(t){if("pathTesselator"in t.state)return"path";let r=t.constructor.layerName;return"ScatterplotLayer"===r?"scatterplot":"TextBackgroundLayer"===r?"textBackground":null}synchronizeAttributes(t){let r=t.getAttributeManager(),i=this.getLayerType(t);if(!r||!i)return!1;let n=r.getAttributes(),a=new Set;this.opts.dash&&a.add("instanceDashArrays"),"path"===i&&this.opts.dash&&"path"===this.opts.dashMode&&a.add("instanceDashOffsets"),"path"===i&&this.opts.offset&&a.add("instanceOffsets");let o=!1;for(let t of lB)n[t]&&!a.has(t)&&(r.remove([t]),o=!0);return a.has("instanceDashArrays")&&!n.instanceDashArrays&&(r.addInstanced({instanceDashArrays:{size:2,accessor:"getDashArray"}}),o=!0),a.has("instanceDashOffsets")&&!n.instanceDashOffsets&&(r.addInstanced({instanceDashOffsets:{size:2,accessor:["getPath"],update:this.calculateDashMetrics}}),o=!0),a.has("instanceOffsets")&&!n.instanceOffsets&&(r.addInstanced({instanceOffsets:{size:1,accessor:"getOffset"}}),o=!0),o}isEnabled(t){return null!==this.getLayerType(t)}getShaders(t){var r,i;let n=t.getLayerType(this);if(!n)return null;if("scatterplot"===n||"textBackground"===n)return t.opts.dash?{plugins:[{name:"pathStyle",module:{name:"pathStyle",source:(r="textBackground"===n)?lz+lC:lz,uniformTypes:{dashGapPickable:"i32"}},vertexInputs:{instanceDashArrays:"vec2<f32>"},interStageVariables:{pathStyle_dashArray:{type:"vec2<f32>"}},injections:{..."scatterplot"===n?lD:lj,"wgsl:vs:DECKGL_FILTER_GL_POSITION":"pathStyle_dashArray = instanceDashArrays;","wgsl:fs:#decl":`
var<private> pathStyle_inGap: bool;
var<private> pathStyle_fillColor: vec4<f32>;
var<private> pathStyle_lineAlpha: f32;
var<private> pathStyle_hasFill: bool;
`,"wgsl:fs:#main-start":r?`
pathStyle_inGap = false;
pathStyle_fillColor = varyings.vFillColor;
pathStyle_lineAlpha = varyings.vLineColor.a;
pathStyle_hasFill = varyings.vFillColor.a > 0.0;
let period = pathStyle_dashArray.x + pathStyle_dashArray.y;
if (period > 0.0 && textBackground.stroked != 0 && varyings.vLineWidth > 0.0) {
  let rounded = any(textBackground.borderRadius != vec4<f32>(0.0));
  var distance = rect(varyings.uv, varyings.dimensions);
  if (rounded) {
    distance = round_rect(varyings.uv, varyings.dimensions, textBackground.borderRadius);
  }
  if (distance >= 0.0 && distance <= varyings.vLineWidth) {
    var along = pathStyle_getRectPerimeterPosition(varyings.uv, varyings.dimensions, varyings.vLineWidth);
    if (rounded) {
      along = pathStyle_getPerimeterPosition(
        varyings.uv, varyings.dimensions, textBackground.borderRadius, varyings.vLineWidth
      );
    }
    pathStyle_inGap = pathStyle_mod(along, period) > pathStyle_dashArray.x;
  }
}
`:`
pathStyle_inGap = false;
pathStyle_fillColor = varyings.vFillColor;
pathStyle_lineAlpha = varyings.vLineColor.a;
pathStyle_hasFill = scatterplot.filled != 0;
let period = pathStyle_dashArray.x + pathStyle_dashArray.y;
let strokeWidth = 1.0 - varyings.innerUnitRadius;
if (period > 0.0 && scatterplot.stroked != 0 && strokeWidth > 0.0 &&
    length(varyings.unitPosition) >= varyings.innerUnitRadius) {
  let angle = atan2(varyings.unitPosition.y, varyings.unitPosition.x) + PATH_STYLE_PI;
  let along = angle * (1.0 + varyings.innerUnitRadius) * 0.5 / strokeWidth;
  pathStyle_inGap = pathStyle_mod(along, period) > pathStyle_dashArray.x;
}
`,"wgsl:fs:DECKGL_FILTER_COLOR":`
if (pathStyle_inGap) {
  if (pathStyle_hasFill) {
    let coverage = (*color).a / max(pathStyle_lineAlpha, 0.001);
    *color = vec4<f32>(pathStyle_fillColor.rgb, pathStyle_fillColor.a * coverage);
  } else if (!(pathStyle.dashGapPickable != 0 && picking.isActive > 0.5)) {
    discard;
  }
}
`}}]}:null;let a={};t.opts.dash&&(a.DASH_ENABLED=!0,"path"===t.opts.dashMode&&(a.DASH_MODE_PATH=!0)),t.opts.offset&&(a.PATH_STYLE_OFFSET=!0);let{dash:o,offset:s,dashMode:l}=t.opts,u={...(o||s)&&lF,...o&&lR,...s&&l$};return{defines:a,plugins:[(i="path"===l,{name:"pathStyle",module:{name:"pathStyle",...o&&{source:lA,uniformTypes:lM}},vertexInputs:{...s&&{instanceOffsets:"f32"},...o&&{instanceDashArrays:"vec2<f32>"},...o&&i&&{instanceDashOffsets:"vec2<f32>"}},interStageVariables:o?{pathStyle_dashArray:{type:"vec2<f32>"},pathStyle_dashOffset:{type:"f32"},pathStyle_dashPathLength:{type:"f32"}}:{},injections:{...u,...s&&{"wgsl:vs:DECKGL_FILTER_SIZE":"*size *= abs(instanceOffsets * 2.0) + 1.0;"},"wgsl:vs:DECKGL_PATH_STYLE_COORDINATES":`
var offsetWidth = 1.0;
#ifdef PATH_STYLE_OFFSET
  offsetWidth = abs(instanceOffsets * 2.0) + 1.0;
  let offsetDirection = sign(instanceOffsets);
  (*pathPosition).x = ((*pathPosition).x + offsetDirection) * offsetWidth - offsetDirection;
  (*pathPosition).y *= offsetWidth;
  *pathLength *= offsetWidth;
  #ifdef DASH_ENABLED
    *dashSegment *= offsetWidth;
  #endif
#endif
#ifdef DASH_ENABLED
  let strokeHalfWidth = halfWidth / offsetWidth;
  let dashWidthPixels = max(select(strokeHalfWidth * project.scale, strokeHalfWidth * project.focalDistance, path.billboard != 0), 0.0001);
  let strokeHalfWidthPixels = select(strokeHalfWidth * project.scale, strokeHalfWidth, path.billboard != 0);
  let dashUnitPixels = select(
    select(strokeHalfWidthPixels, 1.0, pathStyle.dashUnits == 1),
    select(project_unit_size_to_pixel(1.0, UNIT_METERS), project.scale, pathStyle.dashUnits == 3),
    pathStyle.dashUnits >= 2
  );
  pathStyle_dashArray = instanceDashArrays * (dashUnitPixels / dashWidthPixels);
  pathStyle_dashOffset = 0.0;
  pathStyle_dashPathLength = 0.0;
  #ifdef DASH_MODE_PATH
    let offsetAndLength = instanceDashOffsets * project.scale / dashWidthPixels;
    pathStyle_dashPathLength = offsetAndLength.y;
    let period = max(pathStyle_dashArray.x + pathStyle_dashArray.y, 0.0001);
    let fittedPeriod = pathStyle_fitPeriod(offsetAndLength.y, period);
    pathStyle_dashOffset = pathStyle_mod(offsetAndLength.x, select(period, fittedPeriod, pathStyle.dashAlignMode != 0.0));
  #endif
#endif
`,...o&&{"wgsl:fs:#decl":`
var<private> pathStyle_dashCoverage: f32;
var<private> pathStyle_discardDash: bool;
var<private> pathStyle_roundedGap: bool;
var<private> pathStyle_capCoverage: f32;
var<private> pathStyle_dutyCycle: f32;
var<private> pathStyle_subPixelBlend: f32;
`,"wgsl:fs:#main-start":`
let gap = pathStyle_dashArray.y;
let unitLength = max(pathStyle_dashArray.x + gap, 0.0001);
var fitLength = varyings.vDashSegment.y;
#ifdef DASH_MODE_PATH
  fitLength = pathStyle_dashPathLength;
#endif
let justified = pathStyle.dashAlignMode != 0.0;
let period = select(unitLength, pathStyle_fitPeriod(fitLength, unitLength), justified);
let solid = min(pathStyle_dashArray.x, period);
let along = varyings.vDashSegment.x + pathStyle_dashOffset + select(0.0, solid * 0.5, justified);
let phase = pathStyle_mod(along, period);
let filterWidth = max(fwidth(along), 0.0001);
let gapDistance = min(phase - solid, period - phase);
let transverse = varyings.vPathPosition.x;
let endDistance = length(vec2<f32>(max(gapDistance, 0.0), transverse));
let pathStyle_edgePixels = (1.0 - endDistance) / max(fwidth(endDistance), 1e-6);
pathStyle_capCoverage = smoothedge(0.0, pathStyle_edgePixels);
// Each segment restarts the pattern. Slide a footprint that reaches past a joint back inside
// the segment so it does not read this pattern's gap there and draw seams. Capping the slide at
// half a footprint keeps coverage continuous into join and cap fragments beyond the segment ends.
// Justified dashes end every segment on a half dash, so they keep the centered footprint.
var filterCenter = phase;
#ifndef DASH_MODE_PATH
  let segmentPosition = varyings.vDashSegment.x;
  let segmentLength = varyings.vDashSegment.y;
  if (!justified && segmentLength > filterWidth) {
    let halfFilter = 0.5 * filterWidth;
    filterCenter += clamp(
      clamp(segmentPosition, halfFilter, segmentLength - halfFilter) - segmentPosition,
      -halfFilter,
      halfFilter
    );
  }
#endif
let rectangularCoverage = (
  pathStyle_dashIntegral(filterCenter + 0.5 * filterWidth, solid, period) -
  pathStyle_dashIntegral(filterCenter - 0.5 * filterWidth, solid, period)
) / filterWidth;
let capSpan = 2.0 * sqrt(max(1.0 - transverse * transverse, 0.0));
pathStyle_dutyCycle = clamp((solid + min(period - solid, capSpan)) / period, 0.0, 1.0);
pathStyle_subPixelBlend = smoothstep(period, 2.0 * period, filterWidth);
let rounded = path.capType > 0.5;
pathStyle_roundedGap = gap > 0.0 && rounded && gapDistance > 0.0;
pathStyle_dashCoverage = 1.0;
pathStyle_discardDash = false;
if (gap > 0.0) {
  if (picking.isActive > 0.5) {
    let inGap = phase > solid && (!rounded || endDistance > 1.0);
    pathStyle_discardDash = inGap && pathStyle.dashGapPickable == 0;
  } else if (rounded) {
    pathStyle_dashCoverage = mix(
      select(1.0, pathStyle_capCoverage, pathStyle_roundedGap), pathStyle_dutyCycle, pathStyle_subPixelBlend
    );
  } else {
    pathStyle_dashCoverage = clamp(rectangularCoverage, 0.0, 1.0);
  }
}
`},"wgsl:fs:DECKGL_PATH_STYLE_COLOR":`
#ifdef DASH_ENABLED
  var coverage = pathStyle_dashCoverage;
  if (pathStyle_roundedGap && picking.isActive <= 0.5) {
    let resolved = min(pathCoverage, pathStyle_capCoverage) / max(pathCoverage, 1e-6);
    coverage = mix(resolved, pathStyle_dutyCycle, pathStyle_subPixelBlend);
  }
  if (pathStyle_discardDash || coverage <= 0.0) { discard; }
  (*color).a *= coverage;
#endif
#ifdef PATH_STYLE_OFFSET
  #ifndef ANTIALIASING
    if (abs(pathPosition.x) > 1.0) { discard; }
  #endif
#endif
`}})]}}initializeState(t,r){r.synchronizeAttributes(this)}updateState(t,r){if(r.isEnabled(this)){if(t.changeFlags.extensionsChanged){let t=r.synchronizeAttributes(this),i=this.getAttributeManager();if(i&&t)for(let t of(i.invalidateAll(),this.getModels()))t.setBufferLayout(i.getBufferLayouts(t))}if(r.opts.dash){let i=r.getLayerType(this);if("path"===i&&"path"===r.opts.dashMode&&function({props:t,oldProps:r,changeFlags:i}){return!(0,lk.b)(t.modelMatrix,r.modelMatrix,2)||i.projectionChanged||!(0,lk.b)(t.coordinateOrigin,r.coordinateOrigin,1)}(t)&&this.getAttributeManager()?.invalidate("instanceDashOffsets"),"scatterplot"===i||"textBackground"===i){let t={dashGapPickable:!!this.props.dashGapPickable};this.setShaderModuleProps({pathStyle:t})}else{let t={dashAlignMode:+!!this.props.dashJustified,dashGapPickable:!!this.props.dashGapPickable,dashUnits:lN[this.props.dashUnits??"widths"]};this.setShaderModuleProps({pathStyle:t})}}}}calculateDashMetrics(t,{startRow:r,endRow:i}){let n=this.state.pathTesselator,a=n?.vertexStarts,o=n?.instanceCount,s=n?.get("positions");if(!a||void 0===o||"function"!=typeof n?.getPathSegmentIndices)throw Error("PathStyleExtension requires PathLayer tessellation data for path dashes.");let l=this.props.data?.attributes?.getPath,u=ArrayBuffer.isView(l)?l:l?.value,p=ArrayBuffer.isView(u),c=s&&(!l||n.normalize||n.opts?.isWebGPU);if(l&&!p||!c&&!p)throw Error("PathStyleExtension cannot calculate whole-path dash metrics from GPU-only getPath data; supply data.attributes.instanceDashOffsets.");let f=t.value,d=t.size,h=Math.max(0,r),g=Math.min(i,a.length-1),m=3,y=3,v=0;if(!c){let t=u.BYTES_PER_ELEMENT;m=l?.size||("XY"===this.props.positionFormat?2:3),y=l?.stride?l.stride/t:m,v=l?.offset?l.offset/t:0}let b=[,,,],x=lO.A.getUniforms({viewport:this.context.viewport,modelMatrix:this.props.modelMatrix,coordinateSystem:this.props.coordinateSystem,sourceCrs:this.internalState.sourceCrs,coordinateOrigin:this.props.coordinateOrigin,autoWrapLongitude:this.wrapLongitude}),w=t=>{if(c)b[0]=s[3*t],b[1]=s[3*t+1],b[2]=s[3*t+2];else{let r=v+t*y;b[0]=u[r],b[1]=u[r+1],b[2]=3===m?u[r+2]:0}return b};t.startIndices=a;for(let t=h;t<g;t++){let r=a[t],i=Math.min(a[t+1]??o,o);f.fill(0,r*d,i*d);let s=n.getPathSegmentIndices(t),l=0,u=-2,p=null;for(let t of s){f[t*d]=l;let r=t===u+1&&p?p:lG(this,w(t),x),i=lG(this,w(t+1),x);l+=lE.xg(r,i),u=t,p=i}if(d>1)for(let t=r;t<i;t++)f[t*d+1]=l}}getDashOffsets(t){let r,i,n=[0],a="XY"===this.props.positionFormat?2:3,o=Array.isArray(t[0]),s=o?t.length:t.length/a;for(let l=0;l<s-1;l++)r=o?t[l]:t.slice(l*a,l*a+a),r=this.projectPosition(r,{autoOffset:!1}),l>0&&(n[l]=n[l-1]+lE.xg(i,r)),i=r;return n[s-1]=0,n}}lW.defaultProps={getDashArray:{type:"accessor",value:[0,0]},getOffset:{type:"accessor",value:0},dashJustified:!1,dashGapPickable:!1,dashUnits:"widths"},lW.extensionName="PathStyleExtension";let lU=lW;var lH=i(819751),lV=i(948314),lZ=i(779091),lq=i(805126),lK=i(843874),lJ=i(682759),lY=i(597506);let lX=`
struct FillUniforms {
  patternTextureSize: vec2<f32>,
  patternUnitScale: f32,
  patternEnabled: i32,
  patternMask: i32,
  procedural: i32,
  flipY: i32,
  uvCoordinateOrigin: vec2<f32>,
  uvCoordinateOrigin64Low: vec2<f32>,
};

@group(0) @binding(auto) var<uniform> fill: FillUniforms;
#ifdef FILL_PROCEDURAL_PATTERN
@group(0) @binding(auto) var fill_patternTexture: texture_2d<u32>;
#else
@group(0) @binding(auto) var fill_patternTexture: texture_2d<f32>;
@group(0) @binding(auto) var fill_patternTextureSampler: sampler;
#endif

fn fill_mod(value: f32, period: f32) -> f32 {
  return value - period * floor(value / period);
}

fn fill_getPatternCoordinate(axis: vec2<f32>, period: f32, offset: f32) -> f32 {
  let scale = max(abs(fill_patternCoordinateScale), 1e-20);
  let yDirection = select(-1.0, 1.0, fill.flipY != 0);
  let orientation = vec2<f32>(1.0, yDirection);
  let origin = fill.uvCoordinateOrigin * orientation;
  let local = (fill.uvCoordinateOrigin64Low + fill_uv) * orientation;
  let highPart = fill_mod(dot(origin, axis) / scale, period);
  return fill_mod(highPart + dot(local, axis) / scale + offset * period, period);
}

fn fill_getScreenSpaceAlpha(signedDistance: f32) -> f32 {
  let derivative = fwidth(signedDistance);
  let distanceInPixels = signedDistance / max(derivative, 1e-20);
  return select(
    1.0 - smoothstep(-0.5, 0.5, distanceInPixels),
    select(0.0, 1.0, signedDistance <= 0.0),
    derivative == 0.0
  );
}

fn fill_getLineAlpha(position: f32, center: f32, period: f32, strokeWidth: f32) -> f32 {
  let distance = abs(fill_mod(position - center + period * 0.5, period) - period * 0.5);
  return fill_getScreenSpaceAlpha(distance - strokeWidth * 0.5);
}

fn fill_getHatchAlpha(angle: f32, strokeWidth: f32, gaps: vec2<f32>, alternating: bool) -> f32 {
  let normal = vec2<f32>(-sin(angle), cos(angle));
  let period = max(select(strokeWidth + gaps.x, strokeWidth * 2.0 + gaps.x + gaps.y, alternating), 1e-20);
  let position = fill_getPatternCoordinate(normal, period, dot(fill_patternOffsets, normal));
  let first = fill_getLineAlpha(position, 0.0, period, strokeWidth);
  let second = fill_getLineAlpha(position, strokeWidth + gaps.x, period, strokeWidth);
  return select(first, max(first, second), alternating);
}

fn fill_getDotAlpha(angle: f32, skew: f32, radius: f32, gap: f32) -> f32 {
  let axis0 = vec2<f32>(cos(angle), sin(angle));
  let axis1Angle = angle + 1.5707963267948966 - skew;
  let axis1 = vec2<f32>(cos(axis1Angle), sin(axis1Angle));
  let determinant = axis0.x * axis1.y - axis0.y * axis1.x;
  let reciprocal0 = vec2<f32>(axis1.y, -axis1.x) / determinant;
  let reciprocal1 = vec2<f32>(-axis0.y, axis0.x) / determinant;
  let period = max(radius * 2.0 + gap, 1e-20);
  let lattice = vec2<f32>(
    fill_getPatternCoordinate(reciprocal0, period, fill_patternOffsets.x),
    fill_getPatternCoordinate(reciprocal1, period, fill_patternOffsets.y)
  );
  let cellOffset = lattice + vec2<f32>(period * 0.5) -
    floor((lattice + vec2<f32>(period * 0.5)) / period) * period - vec2<f32>(period * 0.5);
  var distanceSquared = 1e20;
  for (var x = -1; x <= 1; x++) {
    for (var y = -1; y <= 1; y++) {
      let neighbor = cellOffset + vec2<f32>(f32(x), f32(y)) * period;
      let offset = axis0 * neighbor.x + axis1 * neighbor.y;
      distanceSquared = min(distanceSquared, dot(offset, offset));
    }
  }
  return fill_getScreenSpaceAlpha(sqrt(distanceSquared) - radius);
}

fn fill_getProceduralPatternAlpha() -> f32 {
  let patternType = fill_patternParams0.x;
  let size = fill_patternParams0.y;
  let gaps = fill_patternParams0.zw;
  let angles = fill_patternParams1.xy;
  let hatch = fill_getHatchAlpha(angles.x, size, gaps, patternType == 1.0 && fill_patternParams1.z == 2.0);
  let crossHatch = max(hatch, fill_getHatchAlpha(angles.y, size, gaps, false));
  let dots = fill_getDotAlpha(angles.x, angles.y, size, gaps.x);
  return select(select(select(1.0, hatch, patternType == 1.0), crossHatch, patternType == 2.0), dots, patternType == 3.0);
}

fn fill_blendOverBackground(pattern: vec4<f32>, background: vec4<f32>) -> vec4<f32> {
  if (background.a == 0.0 || layer.opacity == 0.0) { return pattern; }
  let patternAlpha = pattern.a / layer.opacity;
  let blendedAlpha = patternAlpha + background.a * (1.0 - patternAlpha);
  let rgb = mix(background.rgb, pattern.rgb, patternAlpha / blendedAlpha);
  return vec4<f32>(rgb, blendedAlpha * layer.opacity);
}
`,lQ={"wgsl:vs:DECKGL_FILTER_GL_POSITION":`
if (fill.patternEnabled != 0) {
  let cameraFlatX = project_common_position_to_flat(project.cameraPosition).x;
  let flatPosition = project_common_position_to_flat_continuous(geometry.position.xyz, cameraFlatX);
  fill_patternOffsets = fillPatternOffsets;
  fill_backgroundColor = fillPatternBackgroundColors;
#ifdef FILL_PROCEDURAL_PATTERN
    fill_uv = flatPosition;
    fill_patternCoordinateScale = fill.patternUnitScale * fillPatternScales;
    let texelIndex = i32(fillPatternFrames.x) * 4;
    fill_patternParams0 = vec4<f32>(
      bitcast<vec2<f32>>(textureLoad(fill_patternTexture, vec2<i32>(texelIndex, 0), 0).rg),
      bitcast<vec2<f32>>(textureLoad(fill_patternTexture, vec2<i32>(texelIndex + 1, 0), 0).rg)
    );
    fill_patternParams1 = vec4<f32>(
      bitcast<vec2<f32>>(textureLoad(fill_patternTexture, vec2<i32>(texelIndex + 2, 0), 0).rg),
      bitcast<vec2<f32>>(textureLoad(fill_patternTexture, vec2<i32>(texelIndex + 3, 0), 0).rg)
    );
#else
    fill_patternBounds = fillPatternFrames / vec4<f32>(fill.patternTextureSize, fill.patternTextureSize);
    let frame = fill.patternUnitScale * fillPatternScales * fillPatternFrames.zw;
    let origin = fill.uvCoordinateOrigin - frame * floor(fill.uvCoordinateOrigin / frame) +
      fill.uvCoordinateOrigin64Low;
    fill_uv = (origin + flatPosition) / frame;
    fill_uv.y *= select(-1.0, 1.0, fill.flipY != 0);
    fill_uv += fillPatternOffsets;
#endif
}
`,"wgsl:fs:#decl":`
var<private> fill_sampledPattern: vec4<f32>;
`,"wgsl:fs:#main-start":`
if (fill.patternEnabled != 0) {
#ifdef FILL_PROCEDURAL_PATTERN
    fill_sampledPattern = vec4<f32>(1.0, 1.0, 1.0, fill_getProceduralPatternAlpha());
#else
    let uv = fill_patternBounds.xy + fill_patternBounds.zw * fract(fill_uv);
    fill_sampledPattern = textureSampleGrad(
      fill_patternTexture, fill_patternTextureSampler, uv,
      fill_patternBounds.zw * dpdx(fill_uv), fill_patternBounds.zw * dpdy(fill_uv)
    );
#endif
}
`,"wgsl:fs:DECKGL_FILTER_COLOR":`
if (fill.patternEnabled != 0) {
  let rgb = select(fill_sampledPattern.rgb, (*color).rgb, fill.procedural != 0 || fill.patternMask != 0);
  *color = fill_blendOverBackground(
    vec4<f32>(rgb, (*color).a * fill_sampledPattern.a), fill_backgroundColor
  );
}
`};var l0=i(25667),l1=i(28533);let l2=`\
layout(std140) uniform fillUniforms {
  vec2 patternTextureSize;
  float patternUnitScale;
  bool patternEnabled;
  bool patternMask;
  bool procedural;
  bool flipY;
  vec2 uvCoordinateOrigin;
  vec2 uvCoordinateOrigin64Low;
} fill;
`,l3=`
uniform sampler2D fill_patternTexture;

in vec4 fillPatternFrames;
in float fillPatternScales;
in vec2 fillPatternOffsets;
in vec4 fillPatternBackgroundColors;

out vec2 fill_uv;
out vec4 fill_patternBounds;
out vec4 fill_patternPlacement;
out vec4 fill_backgroundColor;
out float fill_patternCoordinateScale;
flat out vec4 fill_patternParams0;
flat out vec4 fill_patternParams1;
`,l4=`
${l2}
${l3}
`,l5=`
uniform sampler2D fill_patternTexture;

in vec4 fill_patternBounds;
in vec4 fill_patternPlacement;
in vec4 fill_backgroundColor;
in vec2 fill_uv;
in float fill_patternCoordinateScale;
flat in vec4 fill_patternParams0;
flat in vec4 fill_patternParams1;

const float FILL_PATTERN_HATCH = 1.0;
const float FILL_PATTERN_CROSS_HATCH = 2.0;
const float FILL_PATTERN_DOTS = 3.0;

float fill_getPatternCoordinate(vec2 axis, float period, float offset) {
  float coordinateScale = max(abs(fill_patternCoordinateScale), 1.0e-20);
  vec2 coordinateOrigin = fill.uvCoordinateOrigin;
  vec2 coordinateOffset = fill.uvCoordinateOrigin64Low + fill_uv;
  float yDirection = fill.flipY ? 1.0 : -1.0;
  coordinateOrigin.y *= yDirection;
  coordinateOffset.y *= yDirection;

  // Reduce the high part before adding the local offset to retain precision in large coordinates.
  float highPart = mod(dot(coordinateOrigin, axis) / coordinateScale, period);
  float lowPart = dot(coordinateOffset, axis) / coordinateScale;
  return mod(highPart + lowPart + offset * period, period);
}

vec2 fill_getPatternCoords(
  vec2 axis0,
  vec2 axis1,
  vec2 period,
  vec2 offset
) {
  return vec2(
    fill_getPatternCoordinate(axis0, period.x, offset.x),
    fill_getPatternCoordinate(axis1, period.y, offset.y)
  );
}

float fill_getScreenSpaceAlpha(float signedDistance) {
  float distanceDerivative = fwidth(signedDistance);
  if (distanceDerivative == 0.0) {
    return signedDistance <= 0.0 ? 1.0 : 0.0;
  }
  // Normalize the SDF to screen pixels so the coverage ramp is independent of pattern units.
  float distanceInPixels = signedDistance / distanceDerivative;
  return 1.0 - smoothstep(-0.5, 0.5, distanceInPixels);
}

float fill_getLineAlpha(float position, float center, float period, float strokeWidth) {
  float distanceToLine = abs(mod(position - center + period * 0.5, period) - period * 0.5);
  return fill_getScreenSpaceAlpha(distanceToLine - strokeWidth * 0.5);
}

float fill_getHatchAlpha(float angle, float strokeWidth, vec2 gaps, bool alternating) {
  vec2 lineDirection = vec2(cos(angle), sin(angle));
  vec2 lineNormal = vec2(-lineDirection.y, lineDirection.x);
  float period = alternating
    ? strokeWidth * 2.0 + gaps.x + gaps.y
    : strokeWidth + gaps.x;
  float offset = dot(fill_patternPlacement.xy, lineNormal);
  float position = fill_getPatternCoordinate(lineNormal, period, offset);
  float alpha = fill_getLineAlpha(position, 0.0, period, strokeWidth);
  if (alternating) {
    alpha = max(
      alpha,
      fill_getLineAlpha(position, strokeWidth + gaps.x, period, strokeWidth)
    );
  }
  return alpha;
}

float fill_getDotAlpha(float angle, float skew, float radius, float gap) {
  vec2 axis0 = vec2(cos(angle), sin(angle));
  float axis1Angle = angle + 1.5707963267948966 - skew;
  vec2 axis1 = vec2(cos(axis1Angle), sin(axis1Angle));
  float determinant = axis0.x * axis1.y - axis0.y * axis1.x;

  // The reciprocal basis maps common coordinates into the skewed dot lattice.
  vec2 reciprocal0 = vec2(axis1.y, -axis1.x) / determinant;
  vec2 reciprocal1 = vec2(-axis0.y, axis0.x) / determinant;
  float period = radius * 2.0 + gap;
  vec2 latticeCoords = fill_getPatternCoords(
    reciprocal0,
    reciprocal1,
    vec2(period),
    fill_patternPlacement.xy
  );
  vec2 cellOffset = mod(latticeCoords + period * 0.5, period) - period * 0.5;
  float distanceToDotSquared = 1.0e20;
  // In a skewed lattice the closest dot is not necessarily in the independently wrapped cell.
  // Include adjacent cells to keep the repeated distance field continuous at cell boundaries.
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 neighborOffset = cellOffset + vec2(float(x), float(y)) * period;
      vec2 dotOffset = axis0 * neighborOffset.x + axis1 * neighborOffset.y;
      distanceToDotSquared = min(distanceToDotSquared, dot(dotOffset, dotOffset));
    }
  }
  float distanceToDot = sqrt(distanceToDotSquared);
  return fill_getScreenSpaceAlpha(distanceToDot - radius);
}

float fill_getProceduralPatternAlpha() {
  float patternType = fill_patternParams0.x;
  float size = fill_patternParams0.y;
  vec2 gaps = fill_patternParams0.zw;
  vec2 angles = fill_patternParams1.xy;
  float elementCount = fill_patternParams1.z;

  if (patternType == FILL_PATTERN_HATCH) {
    return fill_getHatchAlpha(angles.x, size, gaps, elementCount == 2.0);
  }
  if (patternType == FILL_PATTERN_CROSS_HATCH) {
    return max(
      fill_getHatchAlpha(angles.x, size, gaps, false),
      fill_getHatchAlpha(angles.y, size, gaps, false)
    );
  }
  if (patternType == FILL_PATTERN_DOTS) {
    return fill_getDotAlpha(angles.x, angles.y, size, gaps.x);
  }
  return 1.0;
}

// Draw the pattern over the background fill (Porter-Duff source-over)
vec4 fill_blendOverBackground(vec4 pattern, vec4 background) {
  if (background.a == 0.0 || layer.opacity == 0.0) return pattern;
  float patternAlpha = pattern.a / layer.opacity;
  float blendedAlpha = patternAlpha + background.a * (1.0 - patternAlpha);
  vec3 blendedRGB = mix(background.rgb, pattern.rgb, patternAlpha / blendedAlpha);
  return vec4(blendedRGB, blendedAlpha * layer.opacity);
}
`,l6={"glsl:vs:DECKGL_FILTER_GL_POSITION":`
    if (fill.patternEnabled) {
      // Patterns tile a flat plane. geometry.position is sphere XYZ under GlobeView, so flatten
      // it to Mercator; a no-op for flat projections. Pairs with getFlatCommonOrigin() on the CPU.
      // On the globe the Mercator seam is moved to the far side of the camera, so a polygon that
      // spans the antimeridian stays continuous; on flat maps the position is used as is.
      float fill_cameraFlatX = project_common_position_to_flat(project.cameraPosition).x;
      vec2 fill_flatPosition = project_common_position_to_flat_continuous(geometry.position, fill_cameraFlatX);
      fill_patternPlacement.xy = fillPatternOffsets;
      fill_backgroundColor = fillPatternBackgroundColors;
      if (fill.procedural) {
        fill_uv = fill_flatPosition;
        fill_patternCoordinateScale = fill.patternUnitScale * fillPatternScales;
        int texelIndex = int(fillPatternFrames.x) * 4;
        fill_patternParams0 = vec4(
          texelFetch(fill_patternTexture, ivec2(texelIndex, 0), 0).rg,
          texelFetch(fill_patternTexture, ivec2(texelIndex + 1, 0), 0).rg
        );
        fill_patternParams1 = vec4(
          texelFetch(fill_patternTexture, ivec2(texelIndex + 2, 0), 0).rg,
          texelFetch(fill_patternTexture, ivec2(texelIndex + 3, 0), 0).rg
        );
      } else {
        fill_patternBounds = fillPatternFrames / vec4(fill.patternTextureSize, fill.patternTextureSize);
        vec2 patternFrameCommon = fill.patternUnitScale * fillPatternScales * fillPatternFrames.zw;
        // Reduce the coordinate origin to within one tile before adding the vertex position. The
        // origin is large in common space, and fp32 cannot carry the sum at full precision.
        vec2 origin = mod(fill.uvCoordinateOrigin, patternFrameCommon) + fill.uvCoordinateOrigin64Low;
        fill_uv = (origin + fill_flatPosition) / patternFrameCommon;
        // Pattern atlases use top-left coordinates, so reverse common-space Y in bottom-left views.
        fill_uv.y *= fill.flipY ? 1.0 : -1.0;
        fill_uv += fillPatternOffsets;
      }
    }
  `,"glsl:fs:DECKGL_FILTER_COLOR":`
    if (fill.patternEnabled) {
      if (fill.procedural) {
        color.a *= fill_getProceduralPatternAlpha();
      } else {
        vec2 patternUV = fract(fill_uv);
        vec2 texCoords = fill_patternBounds.xy + fill_patternBounds.zw * patternUV;

        // Tiling is emulated by wrapping the coordinate, so texCoords jumps from the end of the
        // frame back to its start once per tile, leading to the wrong mip level being selected,
        // which leads to artifacts at pattern edges. fill_uv is continuous across the primitive,
        // meaning that the correct mip level is always selected
        vec4 grad = fill_patternBounds.zwzw * vec4(dFdx(fill_uv), dFdy(fill_uv));
        vec4 patternColor = textureGrad(fill_patternTexture, texCoords, grad.xy, grad.zw);

        color.a *= patternColor.a;
        if (!fill.patternMask) {
          color.rgb = patternColor.rgb;
        }
      }
      color = fill_blendOverBackground(color, fill_backgroundColor);
    }
  `},l8={name:"fill",vs:l4,fs:`
${l2}
${l5}
`,dependencies:[lO.A],getUniforms:function(t){if(!t)return{};let r={};if("fillPatternTexture"in t){let{fillPatternTexture:i}=t;r.fill_patternTexture=i,r.patternTextureSize=[i.width,i.height]}if("project"in t){let{fillPatternMask:i=!0,fillPatternEnabled:n=!0,fillPatternSizeUnits:a="meters",fillPatternCommonFrame:o=null,procedural:s=!1}=t,l=lO.A.getUniforms(t.project),u=function(t,r){switch(t){case"pixels":return 2**-Math.round(r.zoom);case"common":return 1;default:return 128e-7}}(a,t.project.viewport),p=(0,l1.xV)(l,t.project.viewport);o&&(p[0]%=u*o[0],p[1]%=u*o[1]),r.uvCoordinateOrigin=p,r.uvCoordinateOrigin64Low=[(0,l0.qk)(p[0]),(0,l0.qk)(p[1])],r.patternUnitScale=u,r.patternMask=i,r.patternEnabled=n,r.procedural=s,r.flipY=t.project.viewport?.flipY??!1}return r},uniformTypes:{patternTextureSize:"vec2<f32>",patternUnitScale:"f32",patternEnabled:"i32",patternMask:"i32",procedural:"i32",flipY:"i32",uvCoordinateOrigin:"vec2<f32>",uvCoordinateOrigin64Low:"vec2<f32>"}},l9={name:"pattern",module:l8,injections:l6},l7={...l9,module:{...l8,source:lX},vertexInputs:{fillPatternFrames:"vec4<f32>",fillPatternScales:"f32",fillPatternOffsets:"vec2<f32>",fillPatternBackgroundColors:"vec4<f32>"},interStageVariables:{fill_uv:{type:"vec2<f32>"},fill_patternBounds:{type:"vec4<f32>"},fill_patternOffsets:{type:"vec2<f32>"},fill_backgroundColor:{type:"vec4<f32>"},fill_patternCoordinateScale:{type:"f32"},fill_patternParams0:{type:"vec4<f32>",interpolation:"flat"},fill_patternParams1:{type:"vec4<f32>",interpolation:"flat"}},injections:lQ},ue=Math.PI/180,ut=[45,135];function ur(t,r){if(!Number.isFinite(t)||t<=0)throw Error(`${r} must be a finite number greater than 0`)}function ui(t,r){if(!Number.isFinite(t)||t<0)throw Error(`${r} must be a finite number greater than or equal to 0`)}function un(t,r){if(!Number.isFinite(t))throw Error(`${r} must be a finite number`)}function ua(t,r){if(!Number.isInteger(r)||r<=0)return 0;if(0===t)return r;let[i,n]=[t,r];for(;n>0;)[i,n]=[n,i%n];return t/i*r}let uo=[0,0,0,0];class us extends lS.A{constructor({pattern:t=!1,proceduralPattern:r=!1}={}){super({pattern:t||r,proceduralPattern:r})}isEnabled(t){return null!==t.getAttributeManager()&&!("pathTesselator"in t.state)}getSubLayerProps(t){var r;let i=super.getSubLayerProps(t),n=i.getFillPatternBackgroundColor,a=!this.parent&&!!this.context.normalizedColors;return a&&"function"==typeof n&&(i.updateTriggers.getFillPatternBackgroundColor=Array.isArray(r=i.updateTriggers.getFillPatternBackgroundColor)?[!0,...r]:r&&"object"==typeof r?{...r,_normalizedColors:!0}:[!0,r]),a&&n&&n!==uo&&(i.getFillPatternBackgroundColor="function"==typeof n?(t,r)=>uu(n(t,r)):uu(n)),i}getShaders(t){return t.isEnabled(this)?{plugins:t.opts.pattern?["webgpu"===this.context.device.type?l7:l9]:[],defines:{FILL_PROCEDURAL_PATTERN:t.opts.proceduralPattern}}:null}initializeState(t,r){if(!r.isEnabled(this))return;let i=this.getAttributeManager();r.opts.pattern&&i.add({fillPatternFrames:{size:4,stepMode:"dynamic",accessor:"getFillPattern",transform:r.opts.proceduralPattern?r.getProceduralPatternIndex.bind(this):r.getPatternFrame.bind(this)},fillPatternScales:{size:1,stepMode:"dynamic",accessor:"getFillPatternScale",defaultValue:1},fillPatternOffsets:{size:2,stepMode:"dynamic",accessor:"getFillPatternOffset"},fillPatternBackgroundColors:{size:4,type:"unorm8",semanticType:"color",stepMode:"dynamic",accessor:"getFillPatternBackgroundColor",defaultValue:[0,0,0,255]}}),this.setState({emptyTexture:this.context.device.createTexture({data:new Uint8Array(4),width:1,height:1}),...r.opts.proceduralPattern&&r.createProceduralPatternTexture.call(this,{})})}updateState({props:t,oldProps:r},i){if(i.isEnabled(this)){if(t.fillPatternMapping&&t.fillPatternMapping!==r.fillPatternMapping){if(i.opts.proceduralPattern&&"string"!=typeof t.fillPatternMapping){let r=this.state.proceduralPatternTexture;this.setState(i.createProceduralPatternTexture.call(this,t.fillPatternMapping)),r?.destroy()}this.getAttributeManager().invalidate("getFillPattern")}(t.fillPatternMapping!==r.fillPatternMapping||t.getFillPatternScale!==r.getFillPatternScale)&&this.setState({commonFrame:i.getCommonFrame(t)})}}draw(t,r){if(!r.isEnabled(this))return;let{fillPatternAtlas:i,fillPatternEnabled:n,fillPatternMask:a,fillPatternSizeUnits:o}=this.props,s={project:t.shaderModuleProps.project,fillPatternEnabled:n,fillPatternMask:a,fillPatternSizeUnits:o,procedural:r.opts.proceduralPattern,fillPatternTexture:r.opts.proceduralPattern?this.state.proceduralPatternTexture||this.state.emptyTexture:i||this.state.emptyTexture,fillPatternCommonFrame:this.state.commonFrame};this.setShaderModuleProps({fill:s})}finalizeState(){let t=this.state.emptyTexture;t?.destroy();let r=this.state.proceduralPatternTexture;r?.destroy()}getPatternFrame(t){let{fillPatternMapping:r}=this.getCurrentLayer().props,i=r&&r[t];return i&&"x"in i?[i.x,i.y,i.width,i.height]:[0,0,0,0]}getCommonFrame(t){let{fillPatternMapping:r,getFillPatternScale:i}=t;if("number"!=typeof i||!(i>0)||"object"!=typeof r)return null;let n=0,a=0;for(let t in r){let i=r[t];if(!("width"in i)||(n=ua(n,i.width),a=ua(a,i.height),!n||!a))return null}return n?[i*n,i*a]:null}getProceduralPatternIndex(t){let r=this.state.proceduralPatternIndices;return[r?.get(t)??0,0,0,0]}createProceduralPatternTexture(t){let r,i,n,a=(i=new Float32Array(((r=Object.entries(t)).length+1)*8),n=new Map,r.forEach(([t,r],a)=>{let o=a+1,s=8*o;switch(n.set(t,o),r.type){case"hatch":{let n=void 0===r.gap?1:r.gap,a=void 0===r.strokeWidth?1:r.strokeWidth,o=void 0===r.angle?0:r.angle;if(Array.isArray(n)&&2!==n.length)throw Error(`${t}.gap must be a number or a two-element array`);let l=Array.isArray(n)?n:[n,n];ur(a,`${t}.strokeWidth`),ui(l[0],`${t}.gap[0]`),ui(l[1],`${t}.gap[1]`),un(o,`${t}.angle`),i[s+0]=1,i[s+1]=a,i[s+2]=l[0],i[s+3]=l[1],i[s+4]=o*ue,i[s+6]=Array.isArray(n)?2:1;break}case"cross-hatch":{let n=void 0===r.angles?ut:r.angles,a=void 0===r.strokeWidth?1:r.strokeWidth,o=void 0===r.gap?1:r.gap;if(!Array.isArray(n)||2!==n.length)throw Error(`${t}.angles must be a two-element array`);ur(a,`${t}.strokeWidth`),ui(o,`${t}.gap`),un(n[0],`${t}.angles[0]`),un(n[1],`${t}.angles[1]`),i[s+0]=2,i[s+1]=a,i[s+2]=o,i[s+3]=o,i[s+4]=n[0]*ue,i[s+5]=n[1]*ue,i[s+6]=2;break}case"dots":{let n=void 0===r.radius?1:r.radius,a=void 0===r.gap?1:r.gap,o=void 0===r.angle?0:r.angle,l=void 0===r.skew?0:r.skew;ur(n,`${t}.radius`),ui(a,`${t}.gap`),un(o,`${t}.angle`),function(t,r){if(!Number.isFinite(t)||t<=-90||t>=90)throw Error(`${r} must be a finite number greater than -90 and less than 90`)}(l,`${t}.skew`),i[s+0]=3,i[s+1]=n,i[s+2]=a,i[s+3]=a,i[s+4]=o*ue,i[s+5]=l*ue,i[s+6]=2;break}default:throw Error(`${t}.type is not a supported procedural pattern type`)}}),{data:i,width:i.length/2,height:1,patternIndices:n});return{proceduralPatternIndices:a.patternIndices,proceduralPatternTexture:function(t,{data:r,width:i,height:n}){let a="webgpu"===t.type;return t.createTexture({data:a?new Uint32Array(r.buffer,r.byteOffset,r.length):r,format:a?"rg32uint":"rg32float",width:i,height:n,sampler:{minFilter:"nearest",magFilter:"nearest"}})}(this.context.device,a)}}}us.defaultProps={fillPatternEnabled:!0,fillPatternAtlas:{type:"image",value:null,async:!0},fillPatternMapping:{type:"object",value:{},async:!0},fillPatternMask:!0,fillPatternSizeUnits:"meters",getFillPattern:{type:"accessor",value:t=>t.pattern},getFillPatternScale:{type:"accessor",value:1},getFillPatternOffset:{type:"accessor",value:[0,0]},getFillPatternBackgroundColor:{type:"accessor",value:uo}},us.extensionName="FillStyleExtension";let ul=us;function uu(t){if(!Array.isArray(t))return t;let r=[0,0,0,255];return(0,lY.I)(t,r,0,4),r}function up(t,r,i,n){let a={id:null==t?null:t,type:r,geometry:i,tags:n,minX:1e400,minY:1e400,maxX:-Infinity,maxY:-Infinity};switch(r){case"Point":case"MultiPoint":uf(a,i);break;case"LineString":uf(a,i.points);break;case"Polygon":uf(a,i[0].points);break;case"MultiLineString":for(let t of i)uf(a,t.points);break;case"MultiPolygon":for(let t of i)uf(a,t[0].points)}return a}function uc(t){t.points.length>64&&(t.points=new Float64Array(t.points))}function uf(t,r){for(let i=0;i<r.length;i+=3)t.minX=Math.min(t.minX,r[i]),t.minY=Math.min(t.minY,r[i+1]),t.maxX=Math.max(t.maxX,r[i]),t.maxY=Math.max(t.maxY,r[i+1])}let ud=new class{projectX(t){return t/360+.5}projectY(t){let r=Math.sin(t*Math.PI/180),i=.5-.25*Math.log((1+r)/(1-r))/Math.PI;return i<0?0:i>1?1:i}unprojectX(t){return(t-.5)*360}unprojectY(t){return 360*Math.atan(Math.exp((180-360*t)*Math.PI/180))/Math.PI-90}},uh=new class{projectX(t){return t}projectY(t){return t}unprojectX(t){return t}unprojectY(t){return t}};function ug(t){return"unitSquare"===t?uh:ud}function um(t,r,i){let n=[];switch(t.type){case"FeatureCollection":for(let a=0;a<t.features.length;a++)uy(n,t.features[a],r,i,a);break;case"Feature":uy(n,t,r,i);break;default:uy(n,{type:"Feature",geometry:t,properties:void 0},r,i)}return n}function uy(t,r,i,n,a){let o=t.length;if(function t(r,i,n,a,o=0){var s,l,u,p,c,f,d,h,g,m,y,v,b,x,w,_,S;if(!i.geometry)return;if(o>1024)throw Error("GeometryCollection nesting exceeds supported depth: 1024");if("GeometryCollection"===i.geometry.type)return void function(r,i,n,a,o,s=0){for(let l of n.geometries)t(r,{id:i.id,type:"Feature",geometry:l,properties:i.properties},a,o,s)}(r,i,i.geometry,n,a,o+1);if(!i.geometry.coordinates?.length)return;let P=uv(i,n,a),L=Math.pow(n.tolerance/((1<<n.maxZoom)*n.extent),2),T=ug(n.coordinates);switch(i.geometry.type){case"Point":let M;s=r,l=P,u=i.geometry,p=T,c=i.properties,(M=[]).push(p.projectX(u.coordinates[0]),p.projectY(u.coordinates[1]),0),s.push(up(l,"Point",M,c));return;case"MultiPoint":!function(t,r,i,n,a){let o=[];for(let t of i.coordinates)o.push(n.projectX(t[0]),n.projectY(t[1]),0);t.push(up(r,"MultiPoint",o,a))}(r,P,i.geometry,T,i.properties);return;case"LineString":let A;f=r,d=P,h=i.geometry,g=L,m=T,y=i.properties,A={points:[]},ub(h.coordinates,A,g,!1,m),f.push(up(d,"LineString",A,y));return;case"MultiLineString":!function(t,r,i,n,a,o,s){if(o.lineMetrics)for(let o of i.coordinates){if(!o.length)continue;let i={points:[]};ub(o,i,n,!1,a),t.push(up(r,"LineString",i,s))}else{let o=[];if(ux(i.coordinates,o,n,!1,a),!o.length)return;t.push(up(r,"MultiLineString",o,s))}}(r,P,i.geometry,L,T,n,i.properties);return;case"Polygon":let z;v=r,b=P,x=i.geometry,w=L,_=T,S=i.properties,z=[],ux(x.coordinates,z,w,!0,_),z.length&&v.push(up(b,"Polygon",z,S));return;case"MultiPolygon":!function(t,r,i,n,a,o){let s=[];for(let t of i.coordinates){let r=[];ux(t,r,n,!0,a),r.length&&s.push(r)}s.length&&t.push(up(r,"MultiPolygon",s,o))}(r,P,i.geometry,L,T,i.properties);return;default:throw Error("Input data is not a valid GeoJSON object.")}}(t,r,i,a),!n)return;let s=uv(r,i,a);null!=s&&(t.length>o?n.delete(s):n.set(s,{...r,id:s}))}function uv(t,r,i){return r.promoteId?t.properties?.[r.promoteId]:r.generateId?i||0:t.id}function ub(t,r,i,n,a){let o,s,l=0;for(let i=0;i<t.length;i++){let u=a.projectX(t[i][0]),p=a.projectY(t[i][1]);r.points.push(u,p,0),i>0&&(n?l+=(o*p-u*s)/2:l+=Math.sqrt(Math.pow(u-o,2)+Math.pow(p-s,2))),o=u,s=p}let u=r.points.length-3;r.points[2]=1,i>0&&function(t,r,i,n){let a=[r,i];for(;a.length;)i=a.pop(),function(t,r,i,n,a){let o,s=n,l=r+(i-r>>1),u=i-r,p=t[r],c=t[r+1],f=t[i],d=t[i+1];for(let n=r+3;n<i;n+=3){let r=function(t,r,i,n,a,o){let s=a-i,l=o-n;if(0!==s||0!==l){let u=((t-i)*s+(r-n)*l)/(s*s+l*l);u>1?(i=a,n=o):u>0&&(i+=s*u,n+=l*u)}return(s=t-i)*s+(l=r-n)*l}(t[n],t[n+1],p,c,f,d);if(r>s){o=n,s=r;continue}if(r===s){let t=Math.abs(n-l);t<u&&(o=n,u=t)}}s>n&&(t[o+2]=s,o-r>3&&a.push(r,o),i-o>3&&a.push(o,i))}(t,r=a.pop(),i,n,a)}(r.points,0,u,i),r.points[u+2]=1,uc(r),r.size=Math.abs(l),r.start=0,r.end=r.size}function ux(t,r,i,n,a){for(let o=0;o<t.length;o++){if(!t[o].length)continue;let s={points:[]};ub(t[o],s,i,n,a),r.push(s)}}function uw(t,r=ud){let i={type:"Feature",geometry:function(t,r){let{type:i,geometry:n}=t;switch(i){case"Point":return{type:i,coordinates:uS(n[0],n[1],r)};case"MultiPoint":return{type:i,coordinates:u_(n,r)};case"LineString":return{type:i,coordinates:u_(n.points,r)};case"MultiLineString":case"Polygon":return{type:i,coordinates:n.map(t=>u_(t.points,r))};case"MultiPolygon":return{type:i,coordinates:n.map(t=>t.map(t=>u_(t.points,r)))}}}(t,r),properties:t.tags};return null!=t.id&&(i.id=t.id),i}function u_(t,r=ud){let i=[];for(let n=0;n<t.length;n+=3)i.push(uS(t[n],t[n+1],r));return i}function uS(t,r,i){return[i.unprojectX(t),i.unprojectY(r)]}function uP(t,r,i,n,a,o,s,l){if(i/=r,n/=r,o>=i&&s<n)return t;if(s<i||o>=n)return null;let u=[];for(let r of t){let t=0===a?r.minX:r.minY,o=0===a?r.maxX:r.maxY;if(t>=i&&o<n){u.push(r);continue}if(!(o<i)&&!(t>=n))switch(r.type){case"MultiPoint":!function(t,r,i,n,a){let o=[];if(function(t,r,i,n,a){for(let o=0;o<t.length;o+=3){let s=t[o+a];s>=i&&s<=n&&uA(r,t[o],t[o+1],t[o+2])}}(t.geometry,o,i,n,a),!o.length)return;let s=3===o.length?"Point":"MultiPoint";r.push(up(t.id,s,o,t.tags))}(r,u,i,n,a);continue;case"LineString":!function(t,r,i,n,a,o){let s=[];if(uL(t.geometry,s,i,n,a,!1,o.lineMetrics),s.length){if(o.lineMetrics){for(let i of s)r.push(up(t.id,"LineString",i,t.tags));return}if(s.length>1)return r.push(up(t.id,"MultiLineString",s,t.tags));r.push(up(t.id,"LineString",s[0],t.tags))}}(r,u,i,n,a,l);continue;case"MultiLineString":!function(t,r,i,n,a){let o=[];if(uM(t.geometry,o,i,n,a,!1),o.length){if(1===o.length)return r.push(up(t.id,"LineString",o[0],t.tags));r.push(up(t.id,"MultiLineString",o,t.tags))}}(r,u,i,n,a);continue;case"Polygon":!function(t,r,i,n,a){let o=[];uM(t.geometry,o,i,n,a,!0),o.length&&r.push(up(t.id,"Polygon",o,t.tags))}(r,u,i,n,a);continue;case"MultiPolygon":!function(t,r,i,n,a){let o=[];for(let r of t.geometry){let t=[];uM(r,t,i,n,a,!0),t.length&&o.push(t)}o.length&&r.push(up(t.id,"MultiPolygon",o,t.tags))}(r,u,i,n,a);continue}}return u.length?u:null}function uL(t,r,i,n,a,o,s){let l,u,p=uT(t),c=0===a?uz:uC,f=t.start;for(let d=0;d<t.points.length-3;d+=3){let h=t.points[d],g=t.points[d+1],m=t.points[d+2],y=t.points[d+3],v=t.points[d+4],b=0===a?h:g,x=0===a?y:v,w=!1;s&&(l=Math.sqrt(Math.pow(h-y,2)+Math.pow(g-v,2))),b<i?x>=i&&(u=c(p,h,g,y,v,i),s&&(p.start=f+l*u)):b>n?x<=n&&(u=c(p,h,g,y,v,n),s&&(p.start=f+l*u)):uA(p.points,h,g,m),x<i&&b>=i&&(u=c(p,h,g,y,v,i),w=!0),x>n&&b<=n&&(u=c(p,h,g,y,v,n),w=!0),!o&&w&&(s&&(p.end=f+l*u),r.push(p),p=uT(t)),s&&(f+=l)}let d=t.points.length-3,h=t.points[d],g=t.points[d+1],m=t.points[d+2],y=0===a?h:g;y>=i&&y<=n&&uA(p.points,h,g,m),d=p.points.length-3,o&&d>=3&&(p.points[d]!==p.points[0]||p.points[d+1]!==p.points[1])&&uA(p.points,p.points[0],p.points[1],p.points[2]),p.points.length&&(uc(p),r.push(p))}function uT(t){return{points:[],size:t.size,start:t.start,end:t.end}}function uM(t,r,i,n,a,o){for(let s of t)uL(s,r,i,n,a,o,!1)}function uA(t,r,i,n){t.push(r,i,n)}function uz(t,r,i,n,a,o){let s=(o-r)/(n-r);return uA(t.points,o,i+(a-i)*s,1),s}function uC(t,r,i,n,a,o){let s=(o-i)/(a-i);return uA(t.points,r+(n-r)*s,o,1),s}function uk(t,r){if(!r.wrap)return t;let i=r.buffer/r.extent,n=t,a=uP(t,1,-1-i,i,0,-1,2,r),o=uP(t,1,1-i,2+i,0,-1,2,r);return(a||o)&&(n=uP(t,1,-i,1+i,0,-1,2,r)||[],a&&(n=uO(a,1).concat(n)),o&&(n=n.concat(uO(o,-1)))),n}function uO(t,r){let i=[];for(let n of t)switch(n.type){case"Point":case"MultiPoint":{let t=function(t,r){let i=[];for(let n=0;n<t.length;n+=3)i.push(t[n]+r,t[n+1],t[n+2]);return i}(n.geometry,r);i.push(up(n.id,n.type,t,n.tags));continue}case"LineString":{let t=uE(n.geometry,r);i.push(up(n.id,n.type,t,n.tags));continue}case"MultiLineString":case"Polygon":{let t=[];for(let i of n.geometry)t.push(uE(i,r));i.push(up(n.id,n.type,t,n.tags));continue}case"MultiPolygon":{let t=[];for(let i of n.geometry){let n=[];for(let t of i)n.push(uE(t,r));t.push(n)}i.push(up(n.id,n.type,t,n.tags));continue}}return i}function uE(t,r){let i={points:[],size:t.size};void 0!==t.start&&(i.start=t.start,i.end=t.end);for(let n=0;n<t.points.length;n+=3)i.points.push(t.points[n]+r,t.points[n+1],t.points[n+2]);return uc(i),i}function uI(t,r,i,n,a){return uk(um({type:"FeatureCollection",features:[{type:"Feature",id:t,geometry:r,properties:i}]},{...n,promoteId:void 0,generateId:!1},a),n)}function uF(t){return t.removeAllProperties||t.removeProperties?.length>0||t.addOrUpdateProperties?.length>0}function uR(t,r){if(r.removeAllProperties)return{};let i={...t||{}};if(r.removeProperties)for(let t of r.removeProperties)delete i[t];if(r.addOrUpdateProperties)for(let{key:t,value:n}of r.addOrUpdateProperties)i[t]=n;return i}let uD=[Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array],uj=new Uint32Array(96);var u$=class t{static from(r){if(!r||void 0===r.byteLength||r.buffer)throw Error("Data must be an instance of ArrayBuffer or SharedArrayBuffer.");let[i,n]=new Uint8Array(r,0,2);if(219!==i)throw Error("Data does not appear to be in a KDBush format.");let a=n>>4;if(1!==a)throw Error(`Got v${a} data when expected v1.`);let o=uD[15&n];if(!o)throw Error("Unrecognized array type.");let[s]=new Uint16Array(r,2,1),[l]=new Uint32Array(r,4,1);return new t(l,s,o,void 0,r)}constructor(t,r=64,i=Float64Array,n=ArrayBuffer,a){if(isNaN(t)||t<0)throw Error(`Unexpected numItems value: ${t}.`);this.numItems=+t,this.nodeSize=Math.min(Math.max(+r,2),65535),this.ArrayType=i,this.IndexArrayType=t<65536?Uint16Array:Uint32Array;let o=uD.indexOf(this.ArrayType),s=2*t*this.ArrayType.BYTES_PER_ELEMENT,l=t*this.IndexArrayType.BYTES_PER_ELEMENT,u=(8-l%8)%8;if(o<0)throw Error(`Unexpected typed array class: ${i}.`);if(a)this.data=a,this.ids=new this.IndexArrayType(a,8,t),this.coords=new i(a,8+l+u,2*t),this._pos=2*t,this._finished=!0;else{let a=this.data=new n(8+s+l+u);this.ids=new this.IndexArrayType(a,8,t),this.coords=new i(a,8+l+u,2*t),this._pos=0,this._finished=!1,new Uint8Array(a,0,2).set([219,16+o]),new Uint16Array(a,2,1)[0]=r,new Uint32Array(a,4,1)[0]=t}}add(t,r){let i=this._pos>>1;return this.ids[i]=i,this.coords[this._pos++]=t,this.coords[this._pos++]=r,i}finish(){let t=this._pos>>1;if(t!==this.numItems)throw Error(`Added ${t} items when expected ${this.numItems}.`);return function t(r,i,n,a,o,s){if(o-a<=n)return;let l=a+o>>1;(function t(r,i,n,a,o,s){for(;o>a;){if(o-a>600){let l=o-a+1,u=n-a+1,p=Math.log(l),c=.5*Math.exp(2*p/3),f=.5*Math.sqrt(p*c*(l-c)/l)*(u-l/2<0?-1:1);t(r,i,n,Math.max(a,Math.floor(n-u*c/l+f)),Math.min(o,Math.floor(n+(l-u)*c/l+f)),s)}let l=i[2*n+s],u=a,p=o;for(uN(r,i,a,n),i[2*o+s]>l&&uN(r,i,a,o);u<p;){for(uN(r,i,u,p),u++,p--;i[2*u+s]<l;)u++;for(;i[2*p+s]>l;)p--}i[2*a+s]===l?uN(r,i,a,p):uN(r,i,++p,o),p<=n&&(a=p+1),n<=p&&(o=p-1)}})(r,i,l,a,o,s),t(r,i,n,a,l-1,1-s),t(r,i,n,l+1,o,1-s)}(this.ids,this.coords,this.nodeSize,0,this.numItems-1,0),this._finished=!0,this}range(t,r,i,n){if(!this._finished)throw Error("Data not yet indexed - call index.finish().");let{ids:a,coords:o,nodeSize:s}=this;uj[0]=0,uj[1]=a.length-1,uj[2]=0;let l=3,u=[];for(;l>0;){let p=uj[--l],c=uj[--l],f=uj[--l];if(c-f<=s){for(let s=f;s<=c;s++){let l=o[2*s],p=o[2*s+1];l>=t&&l<=i&&p>=r&&p<=n&&u.push(a[s])}continue}let d=f+c>>1,h=o[2*d],g=o[2*d+1];h>=t&&h<=i&&g>=r&&g<=n&&u.push(a[d]),(0===p?t<=h:r<=g)&&(uj[l++]=f,uj[l++]=d-1,uj[l++]=1-p),(0===p?i>=h:n>=g)&&(uj[l++]=d+1,uj[l++]=c,uj[l++]=1-p)}return u}within(t,r,i){let n=[];return this.withinInto(t,r,i,n),n}withinInto(t,r,i,n){if(!this._finished)throw Error("Data not yet indexed - call index.finish().");let{ids:a,coords:o,nodeSize:s}=this;uj[0]=0,uj[1]=a.length-1,uj[2]=0;let l=3,u=0,p=i*i;for(;l>0;){let c=uj[--l],f=uj[--l],d=uj[--l];if(f-d<=s){for(let i=d;i<=f;i++)uG(o[2*i],o[2*i+1],t,r)<=p&&(n[u++]=a[i]);continue}let h=d+f>>1,g=o[2*h],m=o[2*h+1];uG(g,m,t,r)<=p&&(n[u++]=a[h]),(0===c?t-i<=g:r-i<=m)&&(uj[l++]=d,uj[l++]=h-1,uj[l++]=1-c),(0===c?t+i>=g:r+i>=m)&&(uj[l++]=h+1,uj[l++]=f,uj[l++]=1-c)}return u}};function uN(t,r,i,n){uB(t,i,n),uB(r,2*i,2*n),uB(r,2*i+1,2*n+1)}function uB(t,r,i){let n=t[r];t[r]=t[i],t[i]=n}function uG(t,r,i,n){let a=t-i,o=r-n;return a*a+o*o}let uW={minZoom:0,maxZoom:16,minPoints:2,radius:40,extent:512,nodeSize:64,log:!1,generateId:!1,reduce:null,map:t=>t,coordinates:"lngLat",wrap:!0};function uU(t){return(t-.5)*0x40000000}function uH(t){return t/0x40000000+.5}function uV(t){return 0x7fffffff>Math.abs(uU(t))}var uZ=class{constructor(t){this.options=uq(t),this.worldCoordinateHelper=ug(this.options.coordinates),this.trees=Array(this.options.maxZoom+1),this.stride=this.options.reduce?5:4,this.clusterProps=[],this.points=[]}load(t){let r=[];for(let i of t)if(i.geometry)for(let[t,n]of"MultiPoint"===i.geometry.type?i.geometry.coordinates:[i.geometry.coordinates]){let[a,o]=[this.worldCoordinateHelper.projectX(t),this.worldCoordinateHelper.projectY(n)];if(!this.options.wrap&&!uJ([a,o]))continue;let s={id:i.id,type:"Point",geometry:[a,o],tags:i.properties};r.push(s)}this.createIndex(r)}initialize(t){let r=[];for(let i of t){if("Point"===i.type){if(!this.options.wrap&&!uJ(i.geometry))continue;r.push(i);continue}if("MultiPoint"===i.type)for(let t=0;t<i.geometry.length;t+=3){let n=[i.geometry[t],i.geometry[t+1]];(this.options.wrap||uJ(n))&&r.push({id:i.id,type:"Point",geometry:n,tags:i.tags})}}this.createIndex(r)}updateIndex(t,r,i){this.options=uq({...i.clusterOptions,coordinates:this.options.coordinates,wrap:this.options.wrap}),this.initialize(t)}createIndex(t){let{log:r,minZoom:i,maxZoom:n}=this.options;this.trees=Array(n+1),this.stride=this.options.reduce?5:4,this.clusterProps=[],r&&console.time("total time");let a=`prepare ${t.length} points`;r&&console.time(a),this.points=t;let o=this.stride,s=n+1,l=new Int32Array(2*t.length),u=new Int32Array(t.length*o),p=0;for(let r=0;r<t.length;r++){let i=t[r];if(!i?.geometry||!uV(i.geometry[0])||!uV(i.geometry[1]))continue;l[2*p]=Math.round(uU(i.geometry[0])),l[2*p+1]=Math.round(uU(i.geometry[1]));let n=p*o;u[n+0]=s,u[n+1]=r,u[n+2]=-1,u[n+3]=1,p++}let c=this.trees[n+1]=this.createTree(l,u,p);r&&console.timeEnd(a);let f=new Int32Array(2*p),d=new Int32Array(p*o);for(let t=n;t>=i;t--){let i=Date.now(),n=this.cluster(c,t,f,d);this.isSameAsTree(c,d,n)||(c=this.createTree(f.slice(0,2*n),d.slice(0,n*o),n)),this.trees[t]=c,r&&console.log("z%d: %d clusters in %dms",t,c.numItems,Date.now()-i)}r&&console.timeEnd("total time")}getClusters(t,r){return(!this.options.wrap?this.getClustersInWorld(t,r):"unitSquare"===this.options.coordinates?this.getClustersAcrossEdge(t,r):this.getClustersInternal(t,r)).map(t=>uw(t,this.worldCoordinateHelper))}getClustersInWorld(t,r){let i="unitSquare"!==this.options.coordinates,n=this.worldCoordinateHelper.projectY(i?Math.max(-90,Math.min(90,t[1])):t[1]),a=this.worldCoordinateHelper.projectY(i?Math.max(-90,Math.min(90,t[3])):t[3]),o=Math.max(0,this.worldCoordinateHelper.projectX(t[0])),s=Math.min(1,this.worldCoordinateHelper.projectX(t[2]));return o>s?[]:this.getClustersInRange([o,Math.min(n,a),s,Math.max(n,a)],r)}getClustersAcrossEdge([t,r,i,n],a){if(i<t&&(i+=1),i-t>=1)return this.getClustersInRange([0,r,1,n],a);let o=Math.floor(t),s=t-o,l=i-o;return l<=1?this.getClustersInRange([s,r,l,n],a):this.getClustersInRange([s,r,1,n],a).concat(this.getClustersInRange([0,r,l-1,n],a))}getClustersInternal(t,r){let i=((t[0]+180)%360+360)%360-180,n=Math.max(-90,Math.min(90,t[1])),a=180===t[2]?180:((t[2]+180)%360+360)%360-180,o=Math.max(-90,Math.min(90,t[3]));if(t[2]-t[0]>=360)i=-180,a=180;else if(i>a){let t=this.getClustersInternal([i,n,180,o],r),s=this.getClustersInternal([-180,n,a,o],r);return t.concat(s)}return this.getClustersInRange([this.worldCoordinateHelper.projectX(i),this.worldCoordinateHelper.projectY(o),this.worldCoordinateHelper.projectX(a),this.worldCoordinateHelper.projectY(n)],r)}getClustersInRange([t,r,i,n],a){let o=this.trees[this.limitZoom(a)],s=o.range(uU(t),uU(r),uU(i),uU(n)),l=o.flatCoords,u=o.flatData,p=[];for(let t of s){var c,f,d,h,g;let r=this.stride*t;p.push(u[r+3]>1?(c=l,f=t,d=u,h=r,g=this.clusterProps,{id:d[h+1],type:"Point",tags:uK(d,h,g),geometry:[uH(c[2*f]),uH(c[2*f+1])]}):this.points[u[r+1]])}return p}getChildren(t){let r=this.getOriginId(t),i=this.getOriginZoom(t),n=Error("No cluster with the specified id: "+t),a=this.trees[i];if(!a)throw n;let o=a.flatCoords,s=a.flatData;if(r>=a.numItems)throw n;let l=this.options.radius/(this.options.extent*Math.pow(2,i-1))*0x40000000,u=o[2*r],p=o[2*r+1],c=a.within(u,p,l),f=[];for(let r of c){var d,h,g,m,y,v;let i=r*this.stride;s[i+2]===t&&f.push(s[i+3]>1?(d=o,h=r,g=s,m=i,y=this.clusterProps,v=this.worldCoordinateHelper,{type:"Feature",id:g[m+1],properties:uK(g,m,y),geometry:{type:"Point",coordinates:[v.unprojectX(uH(d[2*h])),v.unprojectY(uH(d[2*h+1]))]}}):uw(this.points[s[i+1]],this.worldCoordinateHelper))}if(0===f.length)throw n;return f}getLeaves(t,r,i){r=r||10,i=i||0;let n=[];return this.appendLeaves(n,t,r,i,0),n}getTile(t,r,i){let n=this.trees[this.limitZoom(t)];if(!n)return null;let a=Math.pow(2,t);if(!this.options.wrap&&(r<0||r>=a||i<0||i>=a))return null;let{extent:o,radius:s}=this.options,l=s/o,u=uU((i-l)/a),p=uU((i+1+l)/a),c={transformed:!0,features:[],source:null,x:r,y:i,z:t};return this.addTileFeatures(n.range(uU((r-l)/a),u,uU((r+1+l)/a),p),n,r,i,a,c),this.options.wrap&&0===r&&this.addTileFeatures(n.range(uU(1-l/a),u,uU(1),p),n,a,i,a,c),this.options.wrap&&r===a-1&&this.addTileFeatures(n.range(uU(0),u,uU(l/a),p),n,-1,i,a,c),c}getClusterExpansionZoom(t){return this.getOriginZoom(t)}appendLeaves(t,r,i,n,a){for(let o of this.getChildren(r)){let r=o.properties;if(r?.cluster?a+r.point_count<=n?a+=r.point_count:a=this.appendLeaves(t,r.cluster_id,i,n,a):a<n?a++:t.push(o),t.length===i)break}return a}createTree(t,r,i){let n=new u$(i,this.options.nodeSize,Int32Array);for(let r=0;r<i;r++)n.add(t[2*r],t[2*r+1]);return n.finish(),n.flatCoords=t,n.flatData=r,n.data=null,n}isSameAsTree(t,r,i){if(i!==t.numItems)return!1;let n=t.flatData;for(let t=1;t<i*this.stride;t+=this.stride)if(r[t]!==n[t])return!1;return!0}addTileFeatures(t,r,i,n,a,o){let s=r.flatCoords,l=r.flatData;for(let r of t){let t,u,p,c,f=r*this.stride,d=l[f+3]>1;if(d)t=uK(l,f,this.clusterProps),u=uH(s[2*r]),p=uH(s[2*r+1]);else{let r=this.points[l[f+1]];t=r.tags,[u,p]=r.geometry}let h={type:1,geometry:[[Math.round(this.options.extent*(u*a-i)),Math.round(this.options.extent*(p*a-n))]],tags:t};void 0!==(c=d||this.options.generateId?l[f+1]:this.points[l[f+1]].id)&&(h.id=c),o.features.push(h)}}limitZoom(t){return Math.max(this.options.minZoom,Math.min(Math.floor(+t),this.options.maxZoom+1))}cluster(t,r,i,n){let{radius:a,extent:o,reduce:s,minPoints:l,maxZoom:u}=this.options,p=a/(o*Math.pow(2,r))*0x40000000,c=u+1,f=t.flatCoords,d=t.flatData,h=this.stride,g=new Uint32Array(t.numItems),m=0;for(let a=0;a<t.numItems;a++){let o=a*h;if(d[o+0]<=r)continue;d[o+0]=r;let u=f[2*a],y=f[2*a+1],v=t.withinInto(u,y,p,g),b=d[o+3],x=b;for(let t=0;t<v;t++){let i=g[t]*h;d[i+0]>r&&(x+=d[i+3])}if(x>b&&x>=l){let t,l=u*b,p=y*b,w=-1,_=(a<<5)+(r+1)+this.points.length;for(let i=0;i<v;i++){let n=g[i],a=n*h;if(d[a+0]<=r)continue;d[a+0]=r;let u=d[a+3];l+=f[2*n]*u,p+=f[2*n+1]*u,d[a+2]=_,s&&(t||(t=this.map(d,o,!0),w=this.clusterProps.length,this.clusterProps.push(t)),s(t,this.map(d,a)))}d[o+2]=_,i[2*m]=Math.round(l/x),i[2*m+1]=Math.round(p/x);let S=m*h;n[S+0]=c,n[S+1]=_,n[S+2]=-1,n[S+3]=x,s&&(n[S+4]=w),m++}else{i[2*m]=u,i[2*m+1]=y;for(let t=0;t<h;t++)n[m*h+t]=d[o+t];if(m++,x>1)for(let t=0;t<v;t++){let a=g[t],o=a*h;if(!(d[o+0]<=r)){d[o+0]=r,i[2*m]=f[2*a],i[2*m+1]=f[2*a+1];for(let t=0;t<h;t++)n[m*h+t]=d[o+t];m++}}}}return m}getOriginId(t){return t-this.points.length>>5}getOriginZoom(t){return(t-this.points.length)%32}map(t,r,i){if(t[r+3]>1){let n=this.clusterProps[t[r+4]];return i?Object.assign({},n):n}let n=this.points[t[r+1]].tags,a=this.options.map(n);return i&&a===n?Object.assign({},a):a}};function uq(t){let r=Object.assign(Object.create(uW),t);return r.minZoom=Math.min(r.minZoom,30),r.maxZoom=Math.min(r.maxZoom,30),r}function uK(t,r,i){let n=t[r+3],a=n>=1e4?`${Math.round(n/1e3)}k`:n>=1e3?`${Math.round(n/100)/10}k`:n,o=t[r+4];return Object.assign(-1===o?{}:Object.assign({},i[o]),{cluster:!0,cluster_id:t[r+1],point_count:n,point_count_abbreviated:a})}function uJ(t){return t[0]>=0&&t[0]<=1&&t[1]>=0&&t[1]<=1}function uY(t,r,i,n,a){let o=r===a.maxZoom?0:a.tolerance/((1<<r)*a.extent),s={transformed:!1,features:[],source:null,x:i,y:n,z:r,minX:2,minY:1,maxX:-1,maxY:0,numPoints:0,numSimplified:0,numFeatures:t.length};for(let r of t)!function(t,r,i,n){switch(t.minX=Math.min(t.minX,r.minX),t.minY=Math.min(t.minY,r.minY),t.maxX=Math.max(t.maxX,r.maxX),t.maxY=Math.max(t.maxY,r.maxY),r.type){case"Point":case"MultiPoint":!function(t,r){let i=[];for(let n=0;n<r.geometry.length;n+=3)i.push(r.geometry[n],r.geometry[n+1]),t.numPoints++,t.numSimplified++;if(!i.length)return;let n={type:1,tags:r.tags||null,geometry:i};null!==r.id&&(n.id=r.id),t.features.push(n)}(t,r);return;case"LineString":!function(t,r,i,n){let a=[];if(uX(a,r.geometry,t,i,!1,!1),!a.length)return;let o=r.tags||null;if(n.lineMetrics){for(let t in o={},r.tags)o[t]=r.tags[t];o.geojsonvt_clip_start=r.geometry.start/r.geometry.size,o.geojsonvt_clip_end=r.geometry.end/r.geometry.size}let s={type:2,tags:o,geometry:a};null!==r.id&&(s.id=r.id),t.features.push(s)}(t,r,i,n);return;case"MultiLineString":case"Polygon":!function(t,r,i){let n=[];for(let a=0;a<r.geometry.length;a++)uX(n,r.geometry[a],t,i,"Polygon"===r.type,0===a);if(!n.length)return;let a={type:"Polygon"===r.type?3:2,tags:r.tags||null,geometry:n};null!==r.id&&(a.id=r.id),t.features.push(a)}(t,r,i);return;case"MultiPolygon":!function(t,r,i){let n=[];for(let a=0;a<r.geometry.length;a++){let o=r.geometry[a];for(let r=0;r<o.length;r++)uX(n,o[r],t,i,!0,0===r)}if(!n.length)return;let a={type:3,tags:r.tags||null,geometry:n};null!==r.id&&(a.id=r.id),t.features.push(a)}(t,r,i);return}}(s,r,o,a);return s}function uX(t,r,i,n,a,o){let s=n*n;if(n>0&&r.size<(a?s:n)){i.numPoints+=r.points.length/3;return}let l=[];for(let t=0;t<r.points.length;t+=3)(0===n||r.points[t+2]>s)&&(i.numSimplified++,l.push(r.points[t],r.points[t+1])),i.numPoints++;a&&function(t,r){let i=0;for(let r=0,n=t.length,a=n-2;r<n;a=r,r+=2)i+=(t[r]-t[a])*(t[r+1]+t[a+1]);if(i>0===r)for(let r=0,i=t.length;r<i/2;r+=2){let n=t[r],a=t[r+1];t[r]=t[i-2-r],t[r+1]=t[i-1-r],t[i-2-r]=n,t[i-1-r]=a}}(l,o),t.push(l)}function uQ(t,r){if(t.transformed)return t;let i=1<<t.z,n=t.x,a=t.y;for(let o of t.features)1===o.type?function(t,r,i,n,a){let o=t.geometry,s=[];for(let t=0;t<o.length;t+=2)s.push(u0(o[t],o[t+1],r,i,n,a));t.geometry=s}(o,r,i,n,a):function(t,r,i,n,a){let o=t.geometry,s=[];for(let l of o)if(3===t.type)s.push(function(t,r,i,n,a){if(!t.length)return[];let o=t[0],s=t[1],l=u0(o,s,r,i,n,a),u=[l],p=0,c=0,f=0,d=0,h=0,g=0;for(let m=2;m<t.length;m+=2){let y=u0(t[m],t[m+1],r,i,n,a),v=t[m]-o,b=t[m+1]-s,x=y[0]-l[0],w=y[1]-l[1];h+=p*b-v*c,g+=f*w-x*d,p=v,c=b,f=x,d=w,u.push(y)}return h*g<0&&u.reverse(),u}(l,r,i,n,a));else{let t=[];for(let o=0;o<l.length;o+=2)t.push(u0(l[o],l[o+1],r,i,n,a));s.push(t)}t.geometry=s}(o,r,i,n,a);return t.transformed=!0,t}function u0(t,r,i,n,a,o){return[Math.round(i*(t*n-a)),Math.round(i*(r*n-o))]}var u1=class{constructor(t){this.options=t,this.total=0,this.stats={},this.tiles={},this.tileCoords=[],this.stats={},this.total=0}initialize(t){this.splitTile(this.clipToWorld(t),0,0,0),this.options.debug&&(t.length&&console.log("features: %d, points: %d",this.tiles[0].numFeatures,this.tiles[0].numPoints),console.timeEnd("generate tiles"),console.log("tiles generated:",this.total,JSON.stringify(this.stats)))}updateIndex(t,r,i){i.debug>1&&(console.log("invalidating tiles"),console.time("invalidating")),this.invalidateTiles(r),i.debug>1&&console.timeEnd("invalidating");let[n,a,o]=[0,0,0],s=this.clipToWorld(t),l=uY(s,n,a,o,i);l.source=s;let u=u2(n,a,o);if(this.tiles[u]=l,this.tileCoords.push({z:n,x:a,y:o,id:u}),i.debug){let t=`z${n}`;this.stats[t]=(this.stats[t]||0)+1,this.total++}}getClusterExpansionZoom(t){return null}getChildren(t){return null}getLeaves(t,r,i){return null}getTile(t,r,i){let n,{extent:a,debug:o}=this.options,s=1<<t;if(!this.options.wrap&&(r<0||r>=s))return null;let l=u2(t,r=r+s&s-1,i);if(this.tiles[l])return uQ(this.tiles[l],a);o>1&&console.log("drilling down to z%d-%d-%d",t,r,i);let u=t,p=r,c=i;for(;!n&&u>0;)u--,p>>=1,c>>=1,n=this.tiles[u2(u,p,c)];return n?.source&&(o>1&&(console.log("found parent tile z%d-%d-%d",u,p,c),console.time("drilling down")),this.splitTile(n.source,u,p,c,t,r,i),o>1&&console.timeEnd("drilling down"),this.tiles[l])?uQ(this.tiles[l],a):null}clipToWorld(t){let{wrap:r,coordinates:i}=this.options;if(r&&"unitSquare"!==i)return t;let n=this.options.buffer/this.options.extent;return uP(r?t:uP(t,1,-n,1+n,0,-Infinity,1e400,this.options)||[],1,-n,1+n,1,-Infinity,1e400,this.options)||[]}splitTile(t,r,i,n,a,o,s){let l=[t,r,i,n],u=this.options,p=u.debug;for(;l.length;){n=l.pop(),i=l.pop(),r=l.pop(),t=l.pop();let c=1<<r,f=u2(r,i,n),d=this.tiles[f];if(!d&&(p>1&&console.time("creation"),d=this.tiles[f]=uY(t,r,i,n,u),this.tileCoords.push({z:r,x:i,y:n,id:f}),p)){p>1&&(console.log("tile z%d-%d-%d (features: %d, points: %d, simplified: %d)",r,i,n,d.numFeatures,d.numPoints,d.numSimplified),console.timeEnd("creation"));let t=`z${r}`;this.stats[t]=(this.stats[t]||0)+1,this.total++}if(d.source=t,null==a){if(r===u.indexMaxZoom||d.numPoints<=u.indexMaxPoints)continue}else if(r===u.maxZoom||r===a)continue;else if(null!=a){let t=a-r;if(i!==o>>t||n!==s>>t)continue}if(d.source=null,!t.length)continue;p>1&&console.time("clipping");let h=.5*u.buffer/u.extent,g=.5-h,m=.5+h,y=1+h,v=null,b=null,x=null,w=null,_=uP(t,c,i-h,i+m,0,d.minX,d.maxX,u),S=uP(t,c,i+g,i+y,0,d.minX,d.maxX,u);_&&(v=uP(_,c,n-h,n+m,1,d.minY,d.maxY,u),b=uP(_,c,n+g,n+y,1,d.minY,d.maxY,u)),S&&(x=uP(S,c,n-h,n+m,1,d.minY,d.maxY,u),w=uP(S,c,n+g,n+y,1,d.minY,d.maxY,u)),p>1&&console.timeEnd("clipping"),l.push(v||[],r+1,2*i,2*n),l.push(b||[],r+1,2*i,2*n+1),l.push(x||[],r+1,2*i+1,2*n),l.push(w||[],r+1,2*i+1,2*n+1)}}invalidateTiles(t){if(!t.length)return;let r=this.options,{debug:i}=r,n=1e400,a=-Infinity,o=1e400,s=-Infinity;for(let r of t)n=Math.min(n,r.minX),a=Math.max(a,r.maxX),o=Math.min(o,r.minY),s=Math.max(s,r.maxY);let l=r.buffer/r.extent,u=new Set;for(let r in this.tiles){let p=this.tiles[r],c=1<<p.z,f=(p.x-l)/c,d=(p.x+1+l)/c,h=(p.y-l)/c,g=(p.y+1+l)/c;if(a<f||n>=d||s<h||o>=g)continue;let m=!1;for(let r of t)if(r.maxX>=f&&r.minX<d&&r.maxY>=h&&r.minY<g){m=!0;break}if(m){if(i){i>1&&console.log("invalidate tile z%d-%d-%d (features: %d, points: %d, simplified: %d)",p.z,p.x,p.y,p.numFeatures,p.numPoints,p.numSimplified);let t=`z${p.z}`;this.stats[t]=(this.stats[t]||0)-1,this.total--}delete this.tiles[r],u.add(r)}}u.size&&(this.tileCoords=this.tileCoords.filter(t=>!u.has(t.id)))}};function u2(t,r,i){return((1<<t)*i+r)*32+t}let u3={maxZoom:14,indexMaxZoom:5,indexMaxPoints:1e5,tolerance:3,extent:4096,buffer:64,lineMetrics:!1,promoteId:null,generateId:!1,updateable:!1,cluster:!1,clusterOptions:uW,debug:0,coordinates:"lngLat",wrap:!0};var u4=class{constructor(t,r){r=this.options=Object.assign({},u3,r),this.worldCoordinateHelper=ug(r.coordinates);let i=r.debug;if(i&&console.time("preprocess data"),r.maxZoom<0||r.maxZoom>24)throw Error("maxZoom should be in the 0-24 range");if(r.promoteId&&r.generateId)throw Error("promoteId and generateId cannot be used together.");r.updateable&&(this.unlocated=new Map),this.nextId="FeatureCollection"===t.type?t.features.length:1;let n=um(t,r,this.unlocated);i&&(console.timeEnd("preprocess data"),console.log("index: maxZoom: %d, maxPoints: %d",r.indexMaxZoom,r.indexMaxPoints),console.time("generate tiles")),n=uk(n,r),r.updateable&&(this.source=n),this.initializeIndex(n,r)}initializeIndex(t,r){this.tileIndex=r.cluster?new uZ({...r.clusterOptions,coordinates:r.coordinates,wrap:r.wrap}):new u1(r),t.length&&this.tileIndex.initialize(t)}getTile(t,r,i){return(t*=1,r*=1,i*=1,t<0||t>24)?null:this.tileIndex.getTile(t,r,i)}updateData(t,r){let i=this.options;if(!i.updateable)throw Error("to update tile geojson `updateable` option must be set to true");i.generateId&&t.add&&(t={...t,add:t.add.map(t=>({...t,id:this.nextId++}))});let{affected:n,source:a}=function(t,r,i,n){var a,o;let s=(a=r,o=i,a?{removeAll:a.removeAll,remove:new Set(a.remove||[]),add:new Map(a.add?.map(t=>[o.promoteId?t.properties?.[o.promoteId]:t.id,t])),update:new Map(a.update?.map(t=>[t.id,t]))}:{remove:new Set,add:new Map,update:new Map}),l=[];if(s.removeAll&&(l=t,t=[],n?.clear()),s.remove.size||s.add.size){for(let t of s.remove)n?.delete(t);let r=[];for(let i of t)(s.remove.has(i.id)||s.add.has(i.id))&&r.push(i);if(r.length){l=l.concat(r);let i=new Set(r.map(t=>t.id));t=t.filter(t=>!i.has(t.id))}if(s.add.size){let r=um({type:"FeatureCollection",features:Array.from(s.add.values())},{...i,generateId:!1},n);r=uk(r,i),l=l.concat(r),t=t.concat(r)}}if(s.update.size){let r=new Map,a=[];for(let i of t)s.update.has(i.id)?r.set(i.id,[...r.get(i.id)||[],i]):a.push(i);for(let[t,o]of s.update){let s=r.get(t);if(!s||0===s.length){if(!n?.has(t))continue;let r=function(t,r,i,n){let a=n.get(t),o=uF(r)?uR(a.properties,r):a.properties;return r.newGeometry?uI(t,r.newGeometry,o,i,n):(n.set(t,{...a,properties:o}),[])}(t,o,i,n);l=l.concat(r),a=a.concat(r);continue}let u=function(t,r,i,n){let a=!!r.newGeometry,o=uF(r);if(a){let a=t[0],s=o?uR(a.tags,r):a.tags;return uI(a.id,r.newGeometry,s,i,n)}if(o){let i=[];for(let n of t){let t={...n};t.tags=uR(t.tags,r),i.push(t)}return i}return t}(s,o,i,n);l=l.concat(s,u),a=a.concat(u)}t=a}return{affected:l,source:t}}(this.source,t,i,this.unlocated);r&&({affected:n,source:a}=this.filterUpdate(a,n,r)),n.length&&(this.source=a,this.tileIndex.updateIndex(a,n,i))}filterUpdate(t,r,i){let n=new Set;for(let a of t)void 0!=a.id&&(i(uw(a,this.worldCoordinateHelper))||(r.push(a),n.add(a.id)));for(let[r,a]of(t=t.filter(t=>!n.has(t.id)),this.unlocated??[]))a.geometry&&!i(a)&&this.unlocated.delete(r);return{affected:r,source:t}}getData(){if(!this.options.updateable)throw Error("to retrieve data the `updateable` option must be set to true");return function(t,r=ud){return{type:"FeatureCollection",features:t.map(t=>uw(t,r))}}(this.source,this.worldCoordinateHelper)}updateClusterOptions(t,r){let i=this.options.cluster;(this.options.cluster=t,this.options.clusterOptions=r,i==t)?this.tileIndex.updateIndex(this.source,[],this.options):this.initializeIndex(this.source,this.options)}getClusterExpansionZoom(t){return this.tileIndex.getClusterExpansionZoom(t)}getClusterChildren(t){return this.tileIndex.getChildren(t)}getClusterLeaves(t,r,i){return this.tileIndex.getLeaves(t,r,i)}},u5=i(402684),u6=i(953439),u8=i(475027),u9=i(946731),u7=i(601592),pe=i(701659),pt=i(586982),pr=i(658974);class pi{constructor(t,r,i){this.centerX=[],this.centerY=[],this.halfSide=[],this.reach=[],this.heap=[],this.bestX=NaN,this.bestY=NaN,this.bestDistance=-1/0,this.polygon=t,this.vertexCount=r,this.budget=i}bestPoint(){return this.bestDistance>0?[this.bestX,this.bestY]:null}score(t,r,i){if(this.budget.segmentTests<this.vertexCount)return!1;this.budget.segmentTests-=this.vertexCount;let n=function(t,r,i){let n=1/0,a=0;for(let o of t){let t=o[o.length-1];for(let s of o){if(t[1]<=i!=s[1]<=i){let n=(i-t[1])/(s[1]-t[1]);t[0]+n*(s[0]-t[0])>r&&a++}n=Math.min(n,function(t,r,i,n){let a=n[0]-i[0],o=n[1]-i[1],s=a*a+o*o,l=0===s?0:Math.max(0,Math.min(1,((t-i[0])*a+(r-i[1])*o)/s)),u=i[0]+l*a-t,p=i[1]+l*o-r;return u*u+p*p}(r,i,t,s)),t=s}}if(0===n)return 0;let o=Math.sqrt(n);return a%2==1?o:-o}(this.polygon,t,r);return n>this.bestDistance&&(this.bestX=t,this.bestY=r,this.bestDistance=n),i>0&&this.enqueue(t,r,i,n+i*Math.SQRT2),!0}refine(t,r){for(;this.heap.length>0;){let i=this.dequeue(),n=this.reach[i];if(this.bestDistance>0?n-this.bestDistance<=t:n<=0)return;if(this.bestDistance<=0&&this.halfSide[i]*Math.SQRT2<=r)continue;let a=this.halfSide[i]/2,o=this.centerX[i],s=this.centerY[i];if(!this.score(o-a,s-a,a)||!this.score(o+a,s-a,a)||!this.score(o-a,s+a,a)||!this.score(o+a,s+a,a))return}}enqueue(t,r,i,n){let a=this.reach.length;this.centerX.push(t),this.centerY.push(r),this.halfSide.push(i),this.reach.push(n);let{heap:o}=this,s=o.length;for(o.push(a);s>0;){let t=s-1>>1;if(this.reach[o[t]]>=n)break;o[s]=o[t],s=t}o[s]=a}dequeue(){let{heap:t,reach:r}=this,i=t[0],n=t.pop(),a=t.length;if(0===a)return i;let o=0;for(;;){let i=2*o+1;if(i>=a||(i+1<a&&r[t[i+1]]>r[t[i]]&&(i+=1),r[t[i]]<=r[n]))break;t[o]=t[i],o=i}return t[o]=n,i}}var pn=i(562376),pa=i(775712);function po(t){let{shadowEnabled:r}=t.layer.props;return"shadow"===t.renderPass&&!1===r}function ps(t,r){let{shadowEnabled:i}=r.props;return!1===i?{...t,shadowEnabled:!1}:t}function pl(t){if(!t||"object"!=typeof t)return!1;let{projectionMode:r}=t;return"number"==typeof r?2===r:t instanceof K.Ay}function pu(t){if(!t||"object"!=typeof t)return!1;let{projectionMode:r}=t;return 3===r}function pp(t){return pl(t)||pu(t)}function pc(t){let r=Math.max(-85.051129,Math.min(85.051129,t[1]))*Math.PI/180;return[512*(t[0]+180)/360,512*(Math.PI+Math.log(Math.tan(Math.PI/4+r/2)))/(2*Math.PI)]}function pf(t){return[180*(t[0]/512*2*Math.PI-Math.PI)/Math.PI,180*(2*(Math.atan(Math.exp(t[1]/512*2*Math.PI-Math.PI))-Math.PI/4))/Math.PI]}var pd=new WeakMap;function ph(t){var r;let i=pd.get(t);if(void 0!==i)return i;let n=function(t){if(!t.projectPosition)return null;try{let r=t.unproject([t.width/2,t.height/2]),i=[r[0],Math.max(-85.051029,Math.min(85.051029,r[1]))],n=[i[0]+1e-4,i[1]],a=[i[0],i[1]+1e-4],o=[i,n,a].map(r=>t.projectPosition([r[0],r[1],0])),s=[i,n,a].map(pc),l=(t,r)=>Math.hypot(t[r][0]-t[0][0],t[r][1]-t[0][1]),u=Math.sqrt(l(s,1)/l(o,1)*(l(s,2)/l(o,2))),p=t.zoom-Math.log2(u);return u>0&&Number.isFinite(p)?p:null}catch{return null}}(r=t)??function(t){let{width:r,height:i}=t,n=[r/2,i/2],a=pg(t,n),o=pg(t,[n[0]+16,n[1]]),s=pg(t,[n[0],n[1]+16]);if(!a||!o||!s)return t.zoom;let l=-Math.log2(Math.sqrt(Math.hypot(o[0]-a[0],o[1]-a[1])*Math.hypot(s[0]-a[0],s[1]-a[1]))/16);return Number.isFinite(l)?l:t.zoom}(r);return pd.set(t,n),n}function pg(t,r){let i;try{i=t.unproject(r)}catch{return null}return!Number.isFinite(i[0])||!Number.isFinite(i[1])||Math.abs(i[1])>85.051129?null:pc(i)}function pm(t){return t?pu(t)?ph(t):t.zoom||0:0}function py(t,r,i){let n,a,o=i*Math.PI/180,s=Math.cos(r[1]*Math.PI/180);try{let i=t.projectPosition([r[0],r[1],0]),l=t.projectPosition([r[0]+1e-4*Math.cos(o),r[1]+1e-4*Math.sin(o)*s,0]);n=l[0]-i[0],a=l[1]-i[1]}catch{return i}return Number.isFinite(n)&&Number.isFinite(a)&&(0!==n||0!==a)?180*Math.atan2(a,n)/Math.PI:i}function pv(t){return t?.isGeospatial===!0&&t.constructor.displayName===J.A.displayName}function pb(t,r){let[i,n]=t.unprojectFlat([t.center[0],t.center[1]]),a=t.unprojectFlat([0,0]),o=Math.abs(t.unprojectFlat([1/t.scale,0])[0]-a[0]),s=Math.max(t.width,t.height)*o;if(!Number.isFinite(i)||!Number.isFinite(n)||!(s>0)||!Number.isFinite(s))return r??null;let l=s*(t.pitch?64:4);if(pv(t)){let{width:r,height:a}=t,o=Math.acos(6378137/(6378137+Math.max(0,t.cameraPosition[2]/t.distanceScales.unitsPerMeter[2]))),u=n*Math.PI/180,p=180*o/Math.PI,c=o>=Math.PI/2-Math.abs(u)?180:180*Math.asin(Math.sin(o)/Math.cos(u))/Math.PI,f=Math.max(...[[0,0],[r,0],[r,a],[0,a]].map(([r,a])=>{let[o,s]=t.unproject([r,a,1]),l=o-i;return Math.max(Math.min(Math.abs(l-360*Math.round(l/360)),c),Math.min(Math.abs(s-n),p))}));Number.isFinite(f)&&(l=Math.max(4*s,f))}if(r&&r.viewReach>=l/2&&r.viewReach<=2*l){let t=Math.min(.5*r.reach,r.reach-l);if(Math.abs(i-r.center[0])<=t&&Math.abs(n-r.center[1])<=t)return r}return{center:[i,n],reach:2*l,viewReach:l}}var px=class extends S.A{static layerName="ProjectedBackgroundLayer";static defaultProps={getFillColor:{type:"color",value:[0,0,0,255]},geographic:!1};initializeState(){this.state={square:null,polygons:[],commonScale:1}}shouldUpdateState(t){return!!super.shouldUpdateState(t)||t.changeFlags.viewportChanged&&pb(t.context.viewport,this.state.square)!==this.state.square}updateState(){let t=pb(this.context.viewport,this.state.square);if(t!==this.state.square){let[r,i]=t?.center??[0,0],n=t?.reach??0,a=this.props.geographic?85.051129:1/0,o=Math.max(i-n,-a),s=Math.min(i+n,a),l=t?[[[r-n,o],[r+n,o],[r+n,s],[r-n,s]]]:[],{viewport:u}=this.context,p=2**pm(u)/u.scale;this.setState({square:t,polygons:l,commonScale:p})}}renderLayers(){let{getFillPatternScale:t}=this.props,r=this.getSubLayerProps({id:"fill",data:this.state.polygons,coordinateSystem:this.props.geographic?"lnglat":"cartesian",getPolygon:t=>t,getFillColor:this.props.getFillColor,updateTriggers:{getFillColor:this.props.getFillColor}});return void 0!==t&&(r.getFillPatternScale=t*this.state.commonScale),new Y.A(r)}};function pw(t,r){let i=Math.cos(r);return[i*Math.cos(t),i*Math.sin(t),Math.sin(r)]}var p_=class{centers=new Map;noteViewport(t){let r=function(t){let{longitude:r,latitude:i}=t;if(!t.isGeospatial||!Number.isFinite(r)||!Number.isFinite(i)||pu(t)||pv(t))return null;if(pl(t)){let[t,n,a]=pw(r*Math.PI/180,i*Math.PI/180);return{kind:"globe",x:t,y:n,z:a}}let[n,a]=[((r+180)/360%1+1)%1,(1-Math.asinh(Math.tan(Math.max(-85.0511287798066,Math.min(85.0511287798066,i))*Math.PI/180))/Math.PI)/2];return{kind:"map",x:n,y:a}}(t);r?this.centers.set(t.id,r):this.centers.delete(t.id)}getPriority(t){if(!t||0===this.centers.size)return 0;let r=1/0;for(let i of this.centers.values())r=Math.min(r,function(t,r){let i=2**r.z,n=((r.x+.5)/i%1+1)%1,a=(r.y+.5)/i;if("map"===t.kind){let r=Math.abs(n-t.x);return Math.min(r,1-r)**2+(a-t.y)**2}let[o,s,l]=pw(2*n*Math.PI-Math.PI,Math.atan(Math.sinh(Math.PI*(1-2*a))));return(o-t.x)**2+(s-t.y)**2+(l-t.z)**2}(i,t));return r}};function pS(t){if("function"!=typeof requestAnimationFrame)return void setTimeout(t,0);let r=!1,i=()=>{r||(r=!0,clearTimeout(n),setTimeout(t,0))},n=setTimeout(i,100);requestAnimationFrame(i)}var pP=class{entries=[];getPriority;getVisibleTiles;maxHoldMs;requestStep;now;burstStart=null;stepRequested=!1;lastHandOver=null;stepSize=1/0;viewLoad=null;constructor(t){this.getPriority=t.getPriority,this.getVisibleTiles=t.getVisibleTiles,this.maxHoldMs=t.maxHoldMs??500,this.requestStep=t.requestStep??pS,this.now=t.now??(()=>performance.now())}get size(){return this.entries.length}wait(t){return t.signal?.aborted?Promise.resolve(!1):new Promise(r=>{this.burstStart??=this.now(),this.entries.push({id:t.id,index:t.index,signal:t.signal,resolve:r}),this.scheduleStep()})}step(){let t;this.stepRequested=!1,this.measureLastHandOver();let r=new Map;for(let t of this.getVisibleTiles())r.set(t.id,t);let i=new Set;for(let t of r.values())t.isLoading&&i.add(t.id);this.updateViewLoad(i);for(let t=this.entries.length-1;t>=0;t--){let i=this.entries[t];i.signal?.aborted?(this.entries.splice(t,1),this.viewLoad?.done.add(i.id),i.resolve(!1)):r.has(i.id)||(this.entries.splice(t,1),this.viewLoad?.done.add(i.id),i.resolve(!0))}if(0===this.entries.length){this.burstStart=null,0===i.size&&(this.viewLoad=null);return}let n=this.entries[0],a=this.getPriority(n.index);for(let t of this.entries.slice(1)){let r=this.getPriority(t.index);r<a&&(n=t,a=r)}let o=new Set(this.entries.map(t=>t.id)),s=[...r.values()].some(t=>t.isLoading&&!o.has(t.id)&&this.getPriority(t.index)<a);if(s&&this.now()-(this.burstStart??0)<this.maxHoldMs)return void this.scheduleStep();let l=this.viewLoad;for(let r of(t=s||l.handedOver?this.getNearestEntries(this.stepSize):[n],l.handedOver=!0,this.entries.splice(0,this.entries.length,...this.entries.filter(r=>!t.includes(r))),t))l.done.add(r.id),r.resolve(!0);if(0===this.entries.length&&(this.burstStart=null,![...i].some(t=>!l.done.has(t)))){this.viewLoad=null;return}this.lastHandOver={time:this.now(),count:t.length},this.scheduleStep()}measureLastHandOver(){if(this.lastHandOver){let{time:t,count:r}=this.lastHandOver,i=(this.now()-t)/r;this.stepSize=i>100?1/0:Math.max(1,Math.floor(50/i)),this.lastHandOver=null}}getNearestEntries(t){return t>=this.entries.length?[...this.entries]:this.entries.map(t=>({entry:t,priority:this.getPriority(t.index)})).sort((t,r)=>t.priority-r.priority).slice(0,t).map(({entry:t})=>t)}updateViewLoad(t){let{viewLoad:r}=this;r&&([...t].some(t=>!r.tiles.has(t))||this.entries.some(t=>r.done.has(t.id)))&&(this.viewLoad=null),!this.viewLoad&&this.entries.length>0&&(this.viewLoad={tiles:new Set([...t,...this.entries.map(t=>t.id)]),done:new Set,handedOver:!1})}scheduleStep(){this.stepRequested||(this.stepRequested=!0,this.requestStep(()=>this.step()))}},pL=class{delay=0;zooms=new Map;lastChange=-1/0;noteZoom(t,r,i=performance.now()){let n=this.zooms.get(t);n!==r&&(void 0!==n&&(this.lastChange=i),this.zooms.set(t,r))}getRemainingDelay(t=performance.now()){return Math.max(0,this.lastChange+this.delay-t)}async wait(t,r=()=>!0){let i=!1;for(let n=this.getRemainingDelay();n>0&&!t?.aborted&&r();n=this.getRemainingDelay())i=!0,await new Promise(r=>{let i=setTimeout(a,n);function a(){clearTimeout(i),t?.removeEventListener("abort",a),r()}t?.addEventListener("abort",a,{once:!0})});return i}};function pT(t){if(!pu(t))return null;let{crs:r,resolution:i,targetToCommonMatrix:n,distanceScales:a}=t,o=a?.unitsPerWorldUnit;return"string"!=typeof r?.signature||i||n||!o||r.signature.startsWith("[")?null:{crs:r.signature,unitsPerWorldUnit:Array.from(o)}}var pM=512/360;function pA(t){return((t+180)%360+360)%360-180}function pz(t){let r=pc([pA(t[0]),t[1]]);return{u:r[0]/512,v:1-r[1]/512}}function pC(t,r){return pf([512*t,(1-r)*512])}function pk(t,r){try{let i=t.project([r[0],r[1],0]);return Number.isFinite(i[0])&&Number.isFinite(i[1])?i:null}catch{return null}}function pO(t,r){try{let i=t.unproject([r[0],r[1]]);return Number.isFinite(i[0])&&Number.isFinite(i[1])?i:null}catch{return null}}function pE(t){let r=t[2];return void 0===r||r>=0&&r<=1}var pI=([t,r],i,n)=>t>=0&&t<=i&&r>=0&&r<=n;function pF(t,r,i){let n=[[0,0],[r,0],[r,i],[0,i]];for(let a=0;a<t.length;a++){let o=t[a],s=t[(a+1)%t.length];if(o&&(pI(o,r,i)||s&&n.some((t,r)=>(function(t,r,i,n){let a=(t,r,i)=>Math.sign((r[0]-t[0])*(i[1]-t[1])-(r[1]-t[1])*(i[0]-t[0]));return a(t,r,i)!==a(t,r,n)&&a(i,n,t)!==a(i,n,r)})(o,s,t,n[(r+1)%4]))))return!0}return!1}function pR(t,{x:r,y:i,z:n}){let{width:a,height:o}=t,s=2**n,l=360/s*.001,u=[],p=[];for(let n=0;n<4;n++)for(let a=0;a<8;a++){let o=a/8,[l,c]=[[o,0],[1,o],[1-o,1],[0,1-o]][n],f=pC((r+l)/s,(i+c)/s),d=pk(t,f);u[u.length]=f,p[p.length]=d&&pE(d)?d:null}return!!pF(p,a,o)&&pF(p.map((r,i)=>{let n=r&&pO(t,r),a=u[i],o=n&&Math.abs(pA(n[0]-a[0]))<=l&&Math.abs(n[1]-a[1])<=l;return r&&o?[r[0],r[1]]:null}),a,o)}function pD(t,r){try{return t.projectPosition([r[0],r[1],0])}catch{return null}}function pj(t,r,i,n){if(!i||!n)return 1/0;let a=Math.cos((t[1]+r[1])/2*Math.PI/180),o=Math.hypot(pA(r[0]-t[0])*a,r[1]-t[1]),s=Math.hypot(n[0]-i[0],n[1]-i[1]);return Number.isFinite(s)?s/o:1/0}var p$=new WeakMap;function pN(t,r,i){return!(function(t,{x:r,y:i,z:n}){let{crs:a}=t,o=a&&p$.get(a);a&&!o&&(o=new Map,p$.set(a,o));let s=`${n}/${r}/${i}`,l=o?.get(s);if(void 0!==l)return l;let u=function(t,{x:r,y:i,z:n}){let a=2**n,o=pC(r/a,i/a),s=pD(t,o),l=0;for(let n=0;n<4;n++)for(let u=1;u<=8;u++){let p=u/8,[c,f]=[[p,0],[1,p],[1-p,1],[0,1-p]][n],d=pC((r+c)/a,(i+f)/a),h=pD(t,d),g=pj(o,d,s,h);if(!Number.isFinite(g))return 1/0;l=Math.max(l,g),o=d,s=h}return l}(t,{x:r,y:i,z:n});return o&&(o.size>=4096&&o.delete(o.keys().next().value),o.set(s,u)),u}(t,r)<=i)}function pB(t,{z:r,extent:i=null,maxTiles:n=512,maxZoom:a,minZoom:o=0,maxStretch:s=4}){if(!(t.width>0)||!(t.height>0)||!Number.isFinite(r))return[];let l=function(t){let r=[],i=[],n=n=>{let a=pO(t,n);if(!a||Math.abs(a[1])>85.051129)return;let o=pk(t,a);o&&pE(o)&&(1>=Math.abs(o[0]-n[0])&&1>=Math.abs(o[1]-n[1])?r.push(pz(a)):pI(o,t.width,t.height)&&i.push(o))};for(let r=0;r<=16;r++)for(let i=0;i<=16;i++)n([r/16*t.width,i/16*t.height]);if(!r.length)for(let t of i.splice(0))n(t);return r}(t),u={x:0,y:0,z:0,samples:l};if(!l.length&&!pR(t,u))return[];let p=(r,n=i)=>{let a=[],o=2**(r.z+1);for(let i=0;i<4;i++){let s={x:2*r.x+(1&i),y:2*r.y+(i>>1),z:r.z+1};if(n&&!function({x:t,y:r,z:i},n){let a=2**i,[o,s]=pC(t/a,r/a),[l,u]=pC((t+1)/a,(r+1)/a);return o<n[2]&&l>n[0]&&u<n[3]&&s>n[1]}(s,n))continue;let l=r.samples.filter(t=>Math.min(o-1,Math.floor(t.u*o))===s.x&&Math.min(o-1,Math.floor(t.v*o))===s.y);(l.length||pR(t,s))&&(a[a.length]={...s,samples:l})}return a},c=[u];for(let t=0;t<r;t++){let r=c.flatMap(t=>p(t));if(!r.length&&i&&c.some(t=>p(t,null).length))return[];if(!r.length||r.length>n){if(t<o)return[];break}c=r}c=function(t,r,i,{maxTiles:n,maxZoom:a=1/0,maxStretch:o}){let s,l=null===(s=function(t){let r=pO(t,[t.width/2,t.height/2]);if(!r||!t.projectPosition)return null;let i=[r[0]+.001,r[1]],n=[r[0],r[1]+.001],a=pD(t,r),o=Math.sqrt(pj(r,i,a,pD(t,i))*pj(r,n,a,pD(t,n)));return Number.isFinite(o)&&o>0?o:null}(t))?null:o*Math.max(pM,s/2);if(null===l)return r;let u=Math.min(5,a),p=new Map,c=({x:r,y:i,z:n})=>{if(n<=u)return pN(t,{x:r,y:i,z:n},l);let a=2**(n-u),o={x:Math.floor(r/a),y:Math.floor(i/a),z:u},s=`${o.x}/${o.y}`,c=p.get(s);return void 0===c&&(c=pN(t,o,l),p.set(s,c)),c},f=[],d=t=>{if(c(t)){if(t.z<u&&f.length<=n)for(let r of i(t))d(r)}else f[f.length]=t};for(let t of r)d(t);return f.length<=n?f:r.filter(t=>!c(t))}(t,c,p,{maxTiles:n,maxZoom:a,maxStretch:s});let f=pO(t,[t.width/2,t.height/2]),d=f?pz(f):null,h=c.map(({x:t,y:r,z:i})=>({x:t,y:r,z:i}));if(d){let t=t=>Math.hypot((t.x+.5)/2**t.z-d.u,(t.y+.5)/2**t.z-d.v);h.sort((r,i)=>t(r)-t(i))}return h}function pG(t,{tileSize:r=512,zoomOffset:i=0,minZoom:n,maxZoom:a,extent:o}){let s=Math.round(ph(t)+Math.log2(512/r)+i);if("number"==typeof n&&Number.isFinite(n)&&s<n){if(!o)return null;s=n}return"number"==typeof a&&Number.isFinite(a)&&s>a&&(s=a),Math.max(0,s)}function pW(t){let{layer:r,cullRect:i}=t,n=r.state?.terrainDrawMode;return i&&n?{...t,cullRect:void 0}:t}var pU=/\{y\}/g,pH=new WeakMap;function pV(t){let{tiles:r}=t;if("tms"!==t.scheme||!Array.isArray(r))return r;let i=pH.get(t);return i&&i.tiles===r||(i={tiles:r,templates:r.map(t=>t.replace(pU,"{-y}"))},pH.set(t,i)),i.templates}var pZ=new WeakMap;function pq(t){let{bounds:r}=t;if(!Array.isArray(r)||4!==r.length||!r.every(t=>"number"==typeof t&&!Number.isNaN(t)))return null;let i=pZ.get(t);if(!i||i.bounds!==r){let[n,a,o,s]=r;i={bounds:r,clamped:[Math.max(-180,n),Math.max(-90,a),Math.min(180,o),Math.min(90,s)]},pZ.set(t,i)}return i.clamped}function pK(t){return(180-180/Math.PI*Math.log(Math.tan(Math.PI/4+t*Math.PI/360)))/360}function pJ(t,r){return r?t.filter(t=>(function({x:t,y:r,z:i},n){let[a,o,s,l]=n,u=2**i,p=(t%u+u)%u;return p>=Math.floor((180+a)/360*u)&&p<Math.ceil((180+s)/360*u)&&r>=Math.floor(pK(l)*u)&&r<Math.ceil(pK(o)*u)})(t,r)):t}var pY=[-180,-85.051129,180,85.051129];function pX(t,r){return{...O,getTileIndices(i){let{viewState:n,extent:a,minZoom:o,maxZoom:s}=i;if(!pu(n))return pJ(O.getTileIndices(i),r);let l=pG(n,i);return null===l?[]:pJ(pB(n,{z:l,extent:a,minZoom:o,maxZoom:s,maxStretch:t}),r)}}}var pQ=new Map;function p0(t=4,r=null){let i=pQ.get(t);if(i||(i={unbounded:pX(t,null),bounded:new WeakMap},pQ.set(t,i)),!r)return i.unbounded;let n=i.bounded.get(r);return n||(n=pX(t,r),i.bounded.set(r,n)),n}var p1=p0(),p2=class extends X.TL{selectionViewport=null;getTileIndices(t){let{tileBounds:r,hidden:i}=this.opts;return pJ(i?[]:this.getViewTileIndices(t),r)}getViewTileIndices(t){let{viewport:r}=t;if(this.selectionViewport=r||null,!r||!pu(r))return super.getTileIndices(t);let{tileSize:i,zoomOffset:n,extent:a}=this.opts,{maxStretch:o}=this.opts,s=pG(r,{tileSize:i,zoomOffset:n,minZoom:t.minZoom,maxZoom:t.maxZoom,extent:a});return null===s?[]:pB(r,{z:s,extent:a,minZoom:t.minZoom,maxZoom:t.maxZoom,maxStretch:o})}isTileVisible(...t){return this.selectionViewport&&pu(this.selectionViewport)?super.isTileVisible(t[0]):super.isTileVisible(...t)}},p3=class extends Z.A{static layerName="ProjectedTileLayer";static defaultProps={TilesetClass:p2,maxStretch:4,tileBounds:null,hidden:!1};_getTilesetOptions(){return{...super._getTilesetOptions(),maxStretch:this.props.maxStretch,tileBounds:this.props.tileBounds,hidden:this.props.hidden}}filterSubLayer(t){return super.filterSubLayer(pW(t))}},p4=class extends Error{kind;sourceId;url;status;tile;constructor(t,r,i={}){let n=i.sourceId?` of source "${i.sourceId}"`:"",a=i.url?` ${i.url}`:"";super(`Failed to load ${t}${n}${a}: ${r.message}`,{cause:r}),this.name="BasemapLoadError",this.kind=t,Object.assign(this,i)}},p5=class extends Error{constructor(t,r,i){super(t),this.url=r,this.status=i,this.name="BasemapFetchError"}url;status};function p6(t,r,i={}){let n="string"==typeof r?.url&&r.url?r.url:i.url,a=r?.status??r?.response?.status;return new p4(t,r instanceof Error?r:Error(String(r)),{...i,...n?{url:n}:{},..."number"==typeof a?{status:a}:{}})}var p8=new Set(["http","https","file"]),p9=/^[a-z][a-z\d+.-]*$/i,p7=new Map;function ce(t){let r=t.indexOf("://");if(r<=0)return null;let i=t.slice(0,r).toLowerCase();return p9.test(i)&&!p8.has(i)?i:null}function ct(t){if("string"!=typeof t)return!1;let r=ce(t);return null!==r&&p7.has(r)}function cr(t){return t.reason??new DOMException("The operation was aborted.","AbortError")}async function ci(t,r,i,n){let a=n?.signal??void 0;if(a?.aborted)throw cr(a);let o=new AbortController,s={url:r,type:i};for(let t of["headers","method","body","credentials","cache"])n?.[t]!==void 0&&(s[t]=n[t]);if(!a)return(await t(s,o))?.data;let l=()=>{},u=new Promise((t,r)=>{l=()=>{o.abort(a.reason),r(cr(a))},a.addEventListener("abort",l,{once:!0})});try{let r=await Promise.race([t(s,o),u]);return r?.data}finally{a.removeEventListener("abort",l)}}function cn(t,r,i){var n;if(null==i||"string"==typeof i||(n=i)instanceof ArrayBuffer||ArrayBuffer.isView(n)||"u">typeof Blob&&n instanceof Blob)return i??null;if("json"===r&&"object"==typeof i)return JSON.stringify(i);throw Error(`The basemap protocol handler of ${t} returned ${Object.prototype.toString.call(i)}; return bytes, a string or, for a json request, a JSON value`)}function ca(t,r){return Error(`No basemap protocol is registered for "${t}://" (${r}). Call registerBasemapProtocol('${t}', handler) first.`)}var co=new Map,cs=iP.A.defaultProps.fetch.value,cl=(t,{layer:r,loadOptions:i,signal:n})=>(0,iL.H)(t,r.props.loaders,{...i,core:{...i?.core,fetch:{...i?.core?.fetch,signal:n}}});function cu(t){return t.loadOptions||t.layer.getLoadOptions()}function cp(t,r){let{fetch:i,fetchOptions:n,mimeType:a,core:o,...s}=t,l=i??o?.fetch,u={..."object"==typeof l?l:void 0,...n};return{...s,signal:r??s.signal,core:{...o,mimeType:o?.mimeType??a,fetch:"function"==typeof l?(t,r)=>{let i=new Headers(u.headers);return new Headers(r?.headers).forEach((t,r)=>i.set(r,t)),l(t,{...u,...r,headers:i})}:u}}}async function cc(t,r,i,n){let a=cu(n),o=await ci(t,r,i,{...a?.fetchOptions,signal:n.signal}),s=cn(r,i,o),l="u">typeof Blob&&s instanceof Blob?await s.arrayBuffer():ArrayBuffer.isView(s)?s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength):s;return null===l||""===l||l instanceof ArrayBuffer&&0===l.byteLength?null:(0,iT.q)(l,n.loaders||n.layer.props.loaders,a&&cp(a,n.signal))}var cf=["method","body","credentials","cache"];function cd(t,r,i,n){let a=t?.(r,i);if(!a)return{url:r,init:n};let o={...n};for(let t of cf)void 0!==a[t]&&(o[t]=a[t]);if(void 0!==a.headers){let t=new Headers(n?.headers);new Headers(a.headers).forEach((r,i)=>t.set(i,r)),o.headers=t}return{url:"string"==typeof a.url&&a.url?a.url:r,init:o}}var ch=new Map;function cg(t,r,i={}){var n;return function(t,{fetch:r,transformRequest:i}={}){let n=r||((...t)=>globalThis.fetch(...t));return i?(r,a)=>{let o="string"==typeof r?r:r instanceof URL?r.href:r.url;if(o.startsWith("pmtiles://"))return n(r,a);let s=cd(i,o,t,a);return n(s.url,s.init)}:n}(t,{fetch:(n=i.fetch,async(t,i)=>{let a="string"==typeof t?t:t instanceof URL?t.href:t.url,o=ce(a),s=o?p7.get(o):void 0;if(s){let t=await ci(s,a,r,i);return new Response(cn(a,r,t),{status:200})}if(o&&!n)throw ca(o,a);return n?n(t,i):globalThis.fetch(t,i)}),transformRequest:i.transformRequest})}function cm(t,r,i,n="Tile"){let a,o;return function(t,r,i="Tile"){if(!r)return t;let n=ch.get(i);n||(n=new WeakMap,ch.set(i,n));let a=n.get(r);a||(a=new WeakMap,n.set(r,a));let o=a.get(t);return o||(o=(n,a)=>{var o,s;let l,u,p,c,f;if(n.startsWith("pmtiles://"))return t(n,a);let d=cd(r,n,i);return d.init&&0!==Object.keys(d.init).length?t(d.url,{...a,loadOptions:(o=a,s=d.init,l=o.loadOptions||o.layer.getLoadOptions(),p="function"==typeof(u=l?.fetch??l?.core?.fetch)?u:(t,r)=>globalThis.fetch(t,{...u,...r}),c={...l?.fetchOptions,...s},f=new Headers(l?.fetchOptions?.headers),new Headers(s.headers).forEach((t,r)=>f.set(r,t)),c.headers=f,{...l,fetchOptions:c,fetch:(t,r)=>{let i=r?.signal??o.signal,n=new Headers(r?.headers);return new Headers(s.headers).forEach((t,r)=>n.set(r,t)),p(t,{...r,...s,headers:n,...i?{signal:i}:{}})}})}):t(d.url,a)},a.set(t,o)),o}(((a=co.get(r))||(a=new WeakMap,co.set(r,a)),(o=a.get(t))||(o=(i,n)=>{var a;let o="string"==typeof i?ce(i):null,s=o?p7.get(o):void 0;if(s)return cc(s,i,r,n);if((a=t)===cs||a===cl){let r=cu(n),a=r?.fetch??r?.core?.fetch;if(o&&"function"!=typeof a)return Promise.reject(ca(o,i));if(r&&(a||r.fetchOptions||r.mimeType)){let a=cp(r,n.signal),o="function"==typeof a.core?.fetch;return o&&t===cl?(0,iL.H)(i,n.loaders||n.layer.props.loaders,a):t(i,{...n,loadOptions:a,signal:o?void 0:n.signal})}}return t(i,n)},a.set(t,o)),o),i,n)}var cy=s3({type:s_().optional(),url:s_().optional(),tiles:s1(s_()).optional(),minzoom:sq().optional(),maxzoom:sq().optional(),tileSize:sq().optional()}).catchall(sX()),cv=s3({id:s_(),type:s_().optional(),ref:s_().optional(),source:s_().optional(),"source-layer":s_().optional(),minzoom:sq().optional(),maxzoom:sq().optional(),filter:s1(sX()).optional(),paint:s8(s_(),sX()).optional(),layout:s8(s_(),sX()).optional()}).catchall(sX()).superRefine((t,r)=>{t.type||t.ref||r.addIssue({code:"custom",message:'Style layers must define either "type" or "ref".',path:["type"]})}),cb=s3({id:s_(),type:s_(),source:s_().optional(),"source-layer":s_().optional(),minzoom:sq().optional(),maxzoom:sq().optional(),filter:s1(sX()).optional(),paint:s8(s_(),sX()).optional(),layout:s8(s_(),sX()).optional()}).catchall(sX()),cx=s3({version:sq().optional(),metadata:s8(s_(),sX()).optional(),sources:s8(s_(),cy).optional(),layers:s1(cv).optional()}).catchall(sX()),cw=s3({version:sq().optional(),metadata:s8(s_(),sX()).optional(),sources:s8(s_(),cy),layers:s1(cb)}).catchall(sX()),c_="pmtiles://",cS={[ld.nb.Mvt]:{sourceTypes:["vector"],mimeType:"application/vnd.mapbox-vector-tile",name:"MVT"},[ld.nb.Png]:{sourceTypes:["raster","raster-dem"],mimeType:"image/png",name:"PNG"},[ld.nb.Jpeg]:{sourceTypes:["raster","raster-dem"],mimeType:"image/jpeg",name:"JPEG"},[ld.nb.Webp]:{sourceTypes:["raster","raster-dem"],mimeType:"image/webp",name:"WebP"},[ld.nb.Avif]:{sourceTypes:["raster","raster-dem"],mimeType:"image/avif",name:"AVIF"}},cP=new Set([ld.Pr.None,ld.Pr.Gzip]),cL=/^pmtiles:\/\/(.+)\/(\d+)\/(\d+)\/(\d+)$/;function cT(t){return"string"==typeof t&&t.startsWith(c_)}var cM=class{constructor(t,r){this.url=t,this.loadOptions=r}url;loadOptions;tileDataOffset=1/0;tileDataEnd=1/0;getKey(){return this.url}async getBytes(t,r,i){let n=await this.fetchRange(t,t+r-1,i);if(0===t&&416===n.status){let t=Number(n.headers.get("Content-Range")?.match(/^bytes \*\/(\d+)$/)?.[1]);if(await n.body?.cancel(),!t)throw Error(`PMTiles archive ${this.url}: no size in the 416 response`);n=await this.fetchRange(0,t-1,i)}if(!n.ok)throw await n.body?.cancel(),Error(`Failed to load PMTiles archive: ${this.url} (${n.status})`);let a=await this.readAtMost(n,r);if(0===t&&a.byteLength>=127){let t=(0,ld.WC)(a.slice(0,127));this.tileDataOffset=t.tileDataOffset,this.tileDataEnd=t.tileDataOffset+(t.tileDataLength??0)}return{data:a}}async readAtMost(t,r){let i=()=>Error(`PMTiles archive ${this.url}: the server returned more bytes than requested. It must support HTTP range requests.`);if(Number(t.headers.get("Content-Length"))>r)throw await t.body?.cancel(),i();if(!t.body)return t.arrayBuffer();let n=t.body.getReader(),a=[],o=0;for(;;){let{done:t,value:s}=await n.read();if(t)break;if((o+=s.byteLength)>r)throw await n.cancel(),i();a.push(s)}let s=new Uint8Array(o),l=0;for(let t of a)s.set(t,l),l+=t.byteLength;return s.buffer}fetchRange(t,r,i){let n=this.loadOptions?.fetchOptions,a=new Headers(n?.headers);a.set("Range",`bytes=${t}-${r}`);let o=this.loadOptions?.fetch||fetch,s=cd(this.loadOptions?.transformRequest,this.url,t>=this.tileDataOffset&&t<this.tileDataEnd?"Tile":"Source",{...n,headers:a,...i?{signal:i}:{}}),l=new Headers(s.init?.headers);return l.set("Range",`bytes=${t}-${r}`),o(s.url,{...s.init,headers:l})}},cA={},cz=new WeakMap;function cC(t,r){let i=r?.fetch||cA,n=r?.fetchOptions||cA,a=cz.get(i);a||(a=new WeakMap,cz.set(i,a));let o=a.get(n);o||(o=new WeakMap,a.set(n,o));let s=r?.transformRequest||cA,l=o.get(s);l||(l=new Map,o.set(s,l));let u=l.get(t);if(u)l.delete(t);else if(u=new ld.HC(new cM(t,r)),l.size>=32){let[t]=l.keys();l.delete(t)}return l.set(t,u),u}async function ck(t,r,i){let n=await cC(t,i).getHeader(),a=cS[n.tileType];if(!a?.sourceTypes.includes(r))throw Error(`PMTiles archive ${t} holds ${a?.name??"unknown"} tiles, which a ${r} source cannot draw`);for(let r of[n.tileCompression,n.internalCompression])if(!cP.has(r))throw Error(`PMTiles archive ${t}: compression ${ld.Pr[r]} is not supported`);return{tiles:[`${c_}${t}/{z}/{x}/{y}`],minzoom:n.minZoom,maxzoom:n.maxZoom,bounds:[n.minLon,n.minLat,n.maxLon,n.maxLat]}}var cO=new WeakMap;function cE(t,r){if(!t.tiles?.some(cT))return r;let i=r||cA,n=cO.get(i);!n&&(n={...r,fetch:async(t,i)=>{var n;let a,o=(n="string"==typeof t?t:t instanceof URL?t.href:t.url,(a=cL.exec(n))?{archiveUrl:a[1],z:Number(a[2]),x:Number(a[3]),y:Number(a[4])}:null);if(!o)return(r?.fetch||fetch)(t,i);let s=cC(o.archiveUrl,r),l=await s.getHeader(),u=await s.getZxy(o.z,o.x,o.y,i?.signal??void 0);if(!u)return new Response(null,{status:204});let p=cS[l.tileType]?.mimeType||"application/octet-stream";return new Response(u.data,{headers:{"Content-Type":p}})}},cO.set(i,n));return n}function cI(t){return JSON.stringify(t,(t,r)=>r&&"object"==typeof r&&!Array.isArray(r)?Object.fromEntries(Object.keys(r).sort().map(t=>[t,r[t]])):r)}function cF(t,r){if(!t||ct(t))return t;try{return decodeURI(new URL(t,r).toString())}catch{return t}}function cR(t,r){return Array.isArray(t)?t.map(t=>cF(t,r)||t):t}var cD=/\/(VectorTileServer|MapServer)$/i;async function cj(t,r,i){let n=cg(i,"json",r||void 0),a=await n(t,r?.fetchOptions);if(!a.ok)throw new p5(`Failed to load basemap resource: ${t} (${a.status})`,t,a.status);return await a.json()}var c$=new Set(["vector","raster","raster-dem"]),cN=["tiles","minzoom","maxzoom","attribution","bounds","scheme","tileSize","encoding"];async function cB(t,r,i){return"string"!=typeof t.data?{...t}:{...t,data:await cG(t.data,r,i)}}async function cG(t,r,i){let n=cF(t,r)||t,a=await cj(n,i,"Source");if(!a||"object"!=typeof a||Array.isArray(a))throw Error(`Invalid GeoJSON: ${n}`);return a}async function cW(t,r,i){if(!t)return t;if("geojson"===t.type)return await cB(t,r,i);if("image"===t.type&&"string"==typeof t.url)return{...t,url:cF(t.url,r)};if(!t.url||!c$.has(String(t.type)))return t.tiles?{...t,tiles:cR(t.tiles,r)}:{...t};if(cT(t.url)&&!ct(t.url))return await cU(t,r,i);let n=cF(t.url,r),a=function(t){let r={};if(!t||"object"!=typeof t||Array.isArray(t))return r;for(let i of cN)Object.prototype.hasOwnProperty.call(t,i)&&(r[i]=t[i]);return r}(await cj(n||t.url,i,"Source")),o={...a,...t,url:n,tiles:t.tiles?cR(t.tiles,r):cR(a.tiles,function(t){if(!t)return t;try{let r=new URL(t);return cD.test(r.pathname)&&(r.pathname=`${r.pathname}/`),r.toString()}catch{return t}}(n))},s=cy.safeParse(o);if(!s.success)throw Error(`Invalid TileJSON: ${n} (${s.error.issues[0]?.message})`);if(!o.tiles?.length)throw Error(`TileJSON has no tiles: ${n}`);return o}async function cU(t,r,i){let n=String(t.url).slice(c_.length),a=cF(n,r)||n,o=await ck(a,String(t.type),i);return{...o,...t,url:`${c_}${a}`,tiles:t.tiles?cR(t.tiles,r):o.tiles}}var cH=new WeakMap;function cV(t){return"object"==typeof t&&null!==t&&cH.has(t)}async function cZ(t,r){var i;let n=cx.parse("string"==typeof t?await cj(t,r,"Style"):structuredClone(t)),a="string"==typeof t?t:r?.baseUrl,o={},s=r?.sourceCache,l=new Map;if(await Promise.all(Object.entries(n.sources||{}).map(async([t,i])=>{let n=s?cI([i,a]):"";try{let u=s?.get(n)??(await cW(i,a,r)||{});o[t]=u,l.set(n,u)}catch(s){if(r?.fetchOptions?.signal?.aborted||s?.name==="AbortError")throw r?.fetchOptions?.signal?.aborted?r.fetchOptions.signal.reason??s:s;let n=i?.tiles?.length?cR(i.tiles,a):void 0;if(r?.onError){let n="string"==typeof i?.data?i.data:i?.url;r.onError(p6("source",s,{sourceId:t,url:cF(n,a)}))}else Q.A.warn(`[BasemapLayer] Source "${t}" could not be loaded; ${n?"using its inline tiles":"its layers are skipped"}: ${String(s?.message??s)}`)();o[t]=i?.type==="geojson"?{...i,data:void 0}:{...i,url:void 0,tiles:n}}})),s)for(let[t,r]of(s.clear(),l))s.set(t,r);return i=cw.parse({...n,sources:o,layers:er([...n.layers||[]])}),cH.set(i,a),i}var cq={Point:1,MultiPoint:1,LineString:2,MultiLineString:2,Polygon:3,MultiPolygon:3},cK=new WeakMap,cJ=new WeakMap,cY=new Set,cX=new WeakMap,cQ=new WeakMap,c0=0;function c1(t,r,i){let n=`${t}:${JSON.stringify(r)}`;cY.has(n)||(cY.add(n),Q.A.warn(`Ignoring invalid style value for ${t}: ${String(i)}`)())}function c2(t,r){cX.set(t,r),cQ.set(t,++c0)}function c3(t){return t&&"object"==typeof t?cX.get(t):void 0}function c4(t){return t&&cQ.get(t)||0}function c5(t){for(let r of[...ee.layout,...ee.paint]){let i=ee[r]?.[t];if(i)return i}return null}function c6(t){return 1===t.type||2===t.type||3===t.type?t.type:cq[t.geometry?.type||""]}var c8=["Unknown","Point","LineString","Polygon"];function c9(t){return{type:c6(t),id:t.id,properties:t.properties||{}}}function c7(t){return t?c9(t):void 0}function fe(t){let[r,i,n,a]=t.rgb;return 0===a?[0,0,0,0]:[255*r,255*i,255*n,a]}function ft(t){let r=c5(t),i=r?.default;if(r?.type==="color"&&"string"==typeof i){let t=e3.parse(i);return t?fe(t):void 0}return r?.type==="padding"?e9.parse(i)?.values:r?.type==="numberArray"?e7.parse(i)?.values:r?.type==="colorArray"?te.parse(i)?.values.map(fe):i}function fr(t){return t instanceof e9||t instanceof e7?t.values:t instanceof te?t.values.map(fe):t instanceof ti?t.values:t instanceof e3?fe(t):t}function fi(t){return Array.isArray(t)&&2===t.length&&"get"===t[0]&&"string"==typeof t[1]?t[1]:void 0}function fn(t){for(;Array.isArray(t)&&["all","any","!","case"].includes(t[0]);)t=t[1];if(!Array.isArray(t)||3!==t.length||!["<","<=",">",">="].includes(t[0]))return;let[,r,i]=t;return"number"==typeof i||"string"==typeof i?fi(r):"number"==typeof r||"string"==typeof r?fi(i):void 0}function fa(t,r,i){let n,a=c5(t);try{let t=a?.type==="array"||a?.type==="padding"||a?.type==="numberArray"||a?.type==="colorArray"||a?.type==="variableAnchorOffsetCollection";if(Array.isArray(r)&&!t&&!r$(r))throw Error(`Unknown expression "${String(r[0])}"`);let o=r;if(a?.type==="number"&&"number"==typeof a.default||a?.type==="color"&&"string"==typeof a.default){let t=fn(r);void 0!==t?o=["case",["==",["get",t],null],a.default,r]:void 0!==fi(r)&&(o=["coalesce",r,a.default])}n=iS(o,a,i)}catch(i){return c1(t,r,i),null}let o=n.kind,s=n.interpolationType??null;if("composite"===o&&r&&"object"==typeof r&&"stops"in r){let t="base"in r&&"number"==typeof r.base?r.base:1;s=1===t?{name:"linear"}:{name:"exponential",base:t}}return{isZoomDependent:"camera"===o||"composite"===o,isFeatureDependent:"source"===o||"composite"===o,isStateDependent:!!n.isStateDependent,isGlobalStateDependent:!!n.globalStateRefs?.size,zoomInterpolation:s,evaluate:(t,r,i,a)=>fr(n.evaluate({zoom:t},c7(r),a,void 0,i)),evaluateWithGlobals:(t,r)=>fr(n.evaluate(t,c7(r)))}}function fo(t,r,i,n){return!t||r<=i?0:r>=n?1:Math.max(0,Math.min(1,tA.interpolationFactor(t,r,i,n)))}function fs(t,r){let i=cK.get(t);i||(i=new Map,cK.set(t,i));let n=i.get(r),a=n?.propertyType??(ee.layout.some(t=>ee[t]?.[r])?"layout":"paint"),o=t[a]?.[r];return n&&n.value===o||(n={propertyType:a,value:o,compiled:void 0===o?null:fa(r,o,cX.get(t))},i.set(r,n)),n.compiled}function fl(t,r,i){if(void 0===r)return null;let n=rW(r,c5(t));if("success"!==n.result)return c1(t,r,n.value.map(t=>t.message).join(", ")),null;let a=n.value,o="constant"===a.kind?a._styleExpression?.expression:null;if(!(o instanceof tA))return null;let s=[...o.labels],l=s.map(t=>{let r=a.evaluate({[i]:t});return[r.r,r.g,r.b,r.a]});return{inputs:s,colors:l}}function fu(t,r){let i,n,a=!!t&&"object"==typeof t,o=a?r??JSON.stringify(t):"",s=a?cJ.get(t):void 0;if(s&&s.snapshot===o)return s;try{let r=a?cX.get(t):void 0,o=function(t,r){if(null==t)return{filter:()=>!0,needGeometry:!1,getGlobalStateRefs:()=>new Set};rZ(t)||(t=function t(r){if(!r)return!0;let i=r[0];return r.length<=1?"any"!==i:"=="===i?rJ(r[1],r[2],"=="):"!="===i?rQ(rJ(r[1],r[2],"==")):"<"===i||">"===i||"<="===i||">="===i?rJ(r[1],r[2],i):"any"===i?["any"].concat(r.slice(1).map(t)):"all"===i?["all"].concat(r.slice(1).map(t)):"none"===i?["all"].concat(r.slice(1).map(t).map(rQ)):"in"===i?rY(r[1],r.slice(2)):"!in"===i?rQ(rY(r[1],r.slice(2))):"has"===i?rX(r[1]):"!has"!==i||rQ(rX(r[1]))}(t));let i=rN(t,rq,r);if("error"!==i.result)return{filter:(t,r,n)=>i.value.evaluate(t,r,{},n),needGeometry:function t(r){if(!Array.isArray(r))return!1;if("within"===r[0]||"distance"===r[0])return!0;for(let i=1;i<r.length;i++)if(t(r[i]))return!0;return!1}(t),getGlobalStateRefs:()=>rH(i.value.expression)};throw Error(i.value.map(t=>`${t.key}: ${t.message}`).join(", "))}(t,r).filter,s=rZ(t),l=s?fn(t):void 0,u=(t,r)=>(void 0===l||null!=r.properties[l])&&o(t,r);i=(t,r)=>u(t,c9(r));let p=[];(function t(r,i,n){if(!Array.isArray(r))return;if("all"===r[0]){for(let a=1;a<r.length;a++)t(r[a],i,n);return}let a=i?function(t){let r=t[0];if("=="===r&&3===t.length){let[,r,i]=t,n=fc(r);if(void 0!==n&&fp(i))return{key:n,values:[i]};let a=fc(i);return void 0!==a&&fp(r)?{key:a,values:[r]}:null}if("in"===r&&3===t.length){let r=fc(t[1]),i=t[2];return void 0!==r&&Array.isArray(i)&&2===i.length&&"literal"===i[0]&&Array.isArray(i[1])&&i[1].every(fp)?{key:r,values:i[1]}:null}if("match"===r&&t.length>=5&&t.length%2==1){let r=fc(t[1]);if(void 0===r||!1!==t[t.length-1])return null;let i=[];for(let r=2;r<t.length-1;r+=2){let n=t[r],a=Array.isArray(n)?n:[n];if(!a.every(fp))return null;!1!==t[r+1]&&i.push(...a)}return{key:r,values:i}}return null}(r):function(t){let[r,i]=t;if("string"!=typeof i||"$id"===i)return null;let n="$type"===i?null:i;if("=="===r&&3===t.length&&fp(t[2]))return{key:n,values:[t[2]]};if("in"===r){let r=t.slice(2);return r.every(fp)?{key:n,values:r}:null}return null}(r);a&&n.push(a)})(t,s,p),n={evaluate:u,conditions:p}}catch(r){c1("filter",t,r),i=()=>!1,n={evaluate:()=>!1,conditions:[]}}let l={snapshot:o,compiled:i,evaluator:n};return a&&cJ.set(t,l),l}function fp(t){return"string"==typeof t||"number"==typeof t||"boolean"==typeof t}function fc(t){return Array.isArray(t)&&1===t.length&&"geometry-type"===t[0]?null:fi(t)}var ff=["anchor","position","color","intensity"],fd=new WeakMap,fh=["sky-color","horizon-color","fog-color","sky-horizon-blend","horizon-fog-blend","fog-ground-blend","atmosphere-blend"],fg=new WeakMap;function fm(t,r){let i={},n=t?.state;if(n&&"object"==typeof n)for(let[t,r]of Object.entries(n))r&&"object"==typeof r&&"default"in r&&(i[t]=r.default);for(let[t,n]of Object.entries(r||{}))null!=n&&(i[t]=n);return i}function fy(t,r){if(Array.isArray(t)){if("literal"!==t[0]){if("global-state"===t[0]&&"string"==typeof t[1])return void r.add(t[1]);for(let i of t)fy(i,r)}}else if(t&&"object"==typeof t)for(let i of Object.values(t))fy(i,r)}function fv(t,r){return void 0!==t&&t.length===r.length&&t.every((t,i)=>Object.is(t,r[i]))}function fb(t){let{paint:r,layout:i,filter:n}=t;return[void 0===n?void 0:JSON.stringify(n),r,...r?Object.entries(r).flat():[],i,...i?Object.entries(i).flat():[]]}var fx=new WeakMap;function fw(t){let r=t.layout?.visibility;return void 0!==r&&"visible"!==r&&"none"!==r}var f_=1/16,fS=t=>Math.max(-1,Math.min(2,t));function fP(t,r){let i=[];return t.forEach((n,a)=>{let o=t[a-1];if(o){let t,a=(t=Math.min(64,Math.ceil(Math.max(Math.abs(fS(n[0])-fS(o[0])),Math.abs(fS(n[1])-fS(o[1])))/f_)))>=1?t:1;if(a-1<=r.remaining){r.remaining-=a-1;for(let t=1;t<a;t++){let r=t/a;i[i.length]=o.map((t,i)=>t+(n[i]-t)*r)}}}i[i.length]=n}),i}var fL=new WeakMap;function fT(t,r,i=!0){let n=`${i}/${r.x}/${r.y}/${r.z}`,a=fL.get(t);a||(a=new Map,fL.set(t,a));let o=a.get(n);if(!o){let s=2**r.z,l={remaining:65536},u=t=>{if("number"==typeof t[0]){let[i,n,...a]=t;return[...pf([512*(r.x+i)/s,512*(1-(r.y+n)/s)]),...a]}return t.map(u)},p=t=>t&&("GeometryCollection"===t.type?{...t,geometries:t.geometries.map(p)}:{...t,coordinates:u(i?function(t,r,i){switch(t){case"LineString":return fP(r,i);case"MultiLineString":case"Polygon":return r.map(t=>fP(t,i));case"MultiPolygon":return r.map(t=>t.map(t=>fP(t,i)));default:return r}}(t.type,t.coordinates,l):t.coordinates)});o=t.map(t=>({...t,geometry:p(t.geometry)})),a.set(n,o)}return o}var fM=new class extends lg.A{static extensionName="PathRangeClip";static defaultProps={...lg.A.defaultProps,getPathTile:{type:"accessor",value:[0,0,0,0]}};initializeState(){"zoomPaint"in this.props&&this.props.zoomPaint||this.getAttributeManager()?.add({instancePathTile:{size:4,stepMode:"vertex",accessor:"getPathTile"}})}getShaders(){let t=lg.A.prototype.getShaders.call(this).plugins[0],r=t.injections;if(!r||Array.isArray(r))throw Error("Missing map clip hooks");return{plugins:[{...t,name:"path-range-clip",...!("zoomPaint"in this.props&&this.props.zoomPaint)?{vertexInputs:{instancePathTile:"vec4<f32>"}}:{},interStageVariables:"webgpu"===this.context.device.type?t.interStageVariables:{...t.interStageVariables,tileBox:{type:"vec4<f32>",interpolation:"flat"}},injections:{"glsl:vs:DECKGL_FILTER_GL_POSITION":r["glsl:vs:DECKGL_FILTER_GL_POSITION"]+`
          tileBox = instancePathTile.w > 0.0 ? clip.bounds + instancePathTile.yzyz : vec4(0.0);`,"wgsl:vs:DECKGL_FILTER_GL_POSITION":r["wgsl:vs:DECKGL_FILTER_GL_POSITION"]+`
          clip_commonPosition = select(vec2<f32>(-1.0e30), clip_commonPosition - instancePathTile.yz, instancePathTile.w > 0.0);`,"glsl:fs:DECKGL_FILTER_COLOR":"if (any(lessThan(clip_commonPosition, tileBox.xy)) || any(greaterThanEqual(clip_commonPosition, tileBox.zw))) discard;","wgsl:fs:DECKGL_FILTER_COLOR":"if (any(clip_commonPosition < clip.bounds.xy) || any(clip_commonPosition >= clip.bounds.zw)) { discard; }"}}]}}};function fA(t){return"extensionName"in t.constructor?String(t.constructor.extensionName):""}var fz=new Set(["ClipExtension","LineShapeExtension","LineBlurExtension","LineDashExtension","PathStyleExtension","ZoomPaintExtension"]),fC=[0,0,0,0],fk=t=>t.dash,fO=new Set(["landuse_pitch","landuse_school","water"]),fE=t=>t.props.mapFill?16:8,fI=new WeakMap,fF=new WeakMap;function fR(t){let r=fF.get(t);if(!r){let{id:i,tile:n,data:a,coordinateOrigin:o,styleLayerParts:s,zoomPaintGeneration:l,...u}=t.props;fF.set(t,r=u)}return r}var fD=new WeakMap,fj=new WeakMap,f$=new WeakMap,fN=new WeakMap;function fB(t){let r=t[0],i=t[t.length-1];return!!(r&&i&&r[0]===i[0]&&r[1]===i[1]&&(r[2]??0)===(i[2]??0))}function fG(t,r){return t.length===r.length&&fB(t)===fB(r)}function fW(t,r,i,n,a){let o=new Set(r),s=(i?.slots??[]).map(t=>{let r=t.source&&o.delete(t.source)?t.source:null;return{start:t.start,end:t.end,source:r,visible:!!(r&&n(r.props.tile))}});if(i&&o.size===r.length)return fW(t,r,void 0,n,a);if(i&&!o.size&&s.every((t,r)=>t.visible===i.slots[r].visible&&t.source===i.slots[r].source))return i;let l=r.find(t=>n(t.props.tile))??r[0],u=new Set,p=s.some((t,r)=>!t.source&&i?.slots[r].source),c=i?o.size||p?i.rows.slice():i.rows:[];for(let t of o){let r=t.props.mapFill?function(t){let r=[];for(let i of t){let t=i.geometry;if(t?.type!=="Polygon"&&t?.type!=="MultiPolygon")return null;let n="Polygon"===t.type?t.coordinates:t.coordinates.flat();r.push({type:"Feature",properties:i.properties,geometry:{type:"MultiLineString",coordinates:n}})}return r}(t.props.data):t.props.data;if(!r||!r.every(t=>t.geometry?.type==="LineString"||t.geometry?.type==="MultiLineString"))return null;let i=s.findIndex(t=>(function(t,r,i){return!r.source&&r.end-r.start===i.length&&i.every((i,n)=>{var a,o;return a=t[r.start+n].geometry,o=i.geometry,"LineString"===a.type?"LineString"===o.type&&fG(a.coordinates,o.coordinates):"MultiLineString"===o.type&&a.coordinates.length===o.coordinates.length&&a.coordinates.every((t,r)=>fG(t,o.coordinates[r]))})})(c,t,r));if(i<0&&s.length===fE(t))return null;let o=i<0?s.length:i,l=i<0?c.length:s[o].start;!function(t,r,i,n,a,o){let{coordinateOrigin:s,modelMatrix:l,styleLayerParts:u,getDashArray:p}=i.props,c=s[0]-a[0],f=s[1]-a[1],d=(s[0]-a[0])/l[0],h=(s[1]-a[1])/l[5];for(let a=0;a<n.length;a++){let s=n[a],l=!i.props.mapFill&&(d||h)?function(t,r,i){let n=([t,n,...a])=>[t+r,n+i,...a];return"LineString"===t.type?{type:"LineString",coordinates:t.coordinates.map(n)}:{type:"MultiLineString",coordinates:t.coordinates.map(t=>t.map(n))}}(s.geometry,d,h):s.geometry;t[r+a]={type:"Feature",properties:{},geometry:l,slot:o,paint:[u?.[a]??0,c,f,1],dash:"function"==typeof p?Array.from(p(s,{index:a,data:n,target:[]})):void 0}}}(c,l,t,r,a,o),s[o]={source:t,start:l,end:l+r.length,visible:n(t.props.tile)},u.add(o)}let f=[];for(let t=0;t<s.length;t++){let r=s[t];if(!r.source&&i?.slots[t].source&&(!function(t,r,i){let n=new Map,a=[0,0],o=[1,0],s=t=>({type:"Feature",properties:{},geometry:t,slot:i,paint:fC,dash:[1,0]}),l=t=>{let r=fB(t),i=2*t.length+Number(r),l=n.get(i);if(!l){let u=Array(t.length).fill(a);!r&&t.length&&(u[t.length-1]=o),l=s({type:"LineString",coordinates:u}),n.set(i,l)}return l};for(let i=r.start;i<r.end;i++){let r=t[i].geometry;t[i]="LineString"===r.type?l(r.coordinates):s({type:"MultiLineString",coordinates:r.coordinates.map(t=>l(t).geometry.coordinates)})}}(c,r,t),u.add(t)),!u.has(t))continue;let n=f[f.length-1];n?.endRow===r.start?n.endRow=r.end:f.push({startRow:r.start,endRow:r.end})}if(c.length>=0xffffff)return null;let d=s.some(t=>t.visible),h=!d&&i?i.hidden:s.reduce((t,r,i)=>r.visible?t:t|1<<i,0),g={id:t,data:c,tile:void 0,coordinateOrigin:a,...l.props.mapFill?{pickable:!1}:{},visible:l.props.visible&&d,extensions:l.props.extensions.map(t=>"ClipExtension"===fA(t)?fM:t),getPathTile:t=>h&1<<t.slot?fC:t.paint,updateTriggers:{...l.props.updateTriggers,getPathTile:h},getStylePart:0,..."function"==typeof l.props.getDashArray?{getDashArray:fk}:{},_dataDiff:i&&f.length?()=>f:null},m=l.clone(g);return fN.set(m,s),{origin:a,rows:c,slots:s,layer:m,hidden:h}}function fU(t,r){let i=new Map(r.map((t,r)=>[t,r])),n=[];for(let{source:r,visible:a}of t.slots){if(!a)continue;let t=r?i.get(r):void 0;if(!r||void 0===t)return!1;for(let i of n)if(i.position>t&&function(t,r){let{modelMatrix:i}=t.props,[n,a]=t.props.coordinateOrigin,[o,s]=r.props.coordinateOrigin;return Math.abs(n-o)<Math.abs(i[0])&&Math.abs(a-s)<Math.abs(i[5])}(i.source,r))return!1;n.push({source:r,position:t})}return n.length===r.length}function fH(t){let{modelMatrix:r}=t[0].props,i=16*Math.abs(r[0]),n=16*Math.abs(r[5]),a=1/0,o=1/0,s=1/0;for(let{props:{coordinateOrigin:r}}of t)a=Math.min(a,r[0]),o=Math.min(o,r[1]),s=Math.min(s,r[2]??0);return[Math.floor(a/i)*i,Math.floor(o/n)*n,s]}var fV=class{current=new Map;runStarts=new WeakSet;last=null;collect(t,r,i){let n=t.map(t=>{let i=t.props.tile;return!i||r(i)}),a=this.last;if(a&&a.same===i&&a.layers.length===t.length&&t.every((t,r)=>t===a.layers[r]&&n[r]===a.visible[r]))return a.result;let o=this.group(t,n,r,i);return this.last={layers:t.slice(),visible:n,same:i,result:o},o}group(t,r,i,n){let a=new Map,o=new Map,s=new Map;for(let[i,n]of t.entries()){if(r[i]&&s.set(n,s.size),f$.delete(n),!function(t){let r=fI.get(t);return void 0===r&&fI.set(t,r=function(t){let r=t.props;return!!(r.tile&&!r.wrapLongitude&&r.styleLayerIds&&r.stroked&&r.drawsLineStrings&&(!r.filled||r.mapFill&&1===r.styleLayerIds.length&&fO.has(r.styleLayerIds[0]))&&"cartesian"===r.coordinateSystem&&r.modelMatrix?.[0]&&r.modelMatrix[5]===-r.modelMatrix[0]&&r.coordinateOrigin&&"0,0,1,1"===String(r.clipBounds)&&(r.zoomPaint||r.mapFill)&&null==r.zoomPaintBucket&&"function"!=typeof r.getLineWidth&&"function"!=typeof r.getLineColor&&"function"!=typeof r.getBlur&&r.extensions?.some(t=>"ClipExtension"===fA(t))&&(r.mapFill&&!r.zoomPaint&&1===r.extensions.length||r.extensions.some(t=>"ZoomPaintExtension"===fA(t)&&!(t.opts&&"object"==typeof t.opts&&"composite"in t.opts&&t.opts.composite)))&&r.extensions.every(t=>fz.has(fA(t))&&!(t.opts&&"object"==typeof t.opts&&"offset"in t.opts&&t.opts.offset))&&Array.isArray(r.data)&&r.data.length&&!r.transitions)}(t)),r}(n))continue;let t=n.props.mapFill?null:function(t){let r=fD.get(t);if(r)return r;let i=t.props,n=i.data;if(1!==i.styleLayerIds.length||i.styleLayerParts||!("getStylePart"in i)||0!==i.getStylePart||!n.every(t=>t.geometry?.type==="Polygon"||t.geometry?.type==="MultiPolygon"))return null;let a={extensions:i.extensions.map(t=>"ClipExtension"===fA(t)?fM:t),getPathTile:[0,0,0,1]},o=t.clone(a);return fD.set(t,o),o}(n);if(t){f$.set(n,t),a.set(n,t);continue}let l=n.props,u="-"+l.tile.id+"-";if(!n.id.includes(u))continue;let p=n.id.replace(u,(l.mapFill?"-map-outline-":"-map-path-")+l.tile.index.z+"-"),c=o.get(p);c||o.set(p,c=[]),c.push(n)}let l=new Map;for(let[t,r]of o){let o=r.find(t=>s.has(t))??r[0],u=fR(o),p=t=>t.props.zoomPaint===o.props.zoomPaint&&n(u,fR(t));if(r.some(t=>s.has(t)&&!p(t)))continue;let c=r.filter(p),f=fE(c[0]);if(!(c.length>f)||!(c.filter(t=>s.has(t)).length>f))for(let[r,n]of(function(t,r,i){let n,a=!t.some(t=>r.has(t)),o=[],s=[];for(let l of t){let t=r.get(l);(a?i.has(l):void 0!==t&&void 0!==n&&t!==n+1)&&s.length?(o.push(s),s=[],i.add(l)):i.delete(l),void 0!==t&&(n=t),s.push(l)}return o.push(s),o})(c,s,this.runStarts).entries()){let o=r?t+"-run-"+r:t,u=n.filter(t=>s.has(t)),p=u[0]??n[0],c=function(t,r,i,n,a){let o=fE(r[0]);if(i.length>o)return null;let s=i.length?fH(i):n?.origin??fH([r[0]]);if(n&&String(n.origin)!==String(s)&&(n=void 0),r.length<=o){let o=fW(t,r,n,a,s);return o&&fU(o,i)?o:n?fW(t,r,void 0,a,s):null}let l=new Set(n?.slots.map(t=>t.source));for(let t of i)l.add(t);let u=r.filter(t=>l.has(t));if(u.length&&u.length<=o){let r=fW(t,u,n,a,s);if(r&&fU(r,i))return r}return fW(t,i.length?i:[r[0]],void 0,a,s)}(o,n,u,this.current.get(o),i);if(c)for(let t of(l.set(o,c),n))f$.set(t,c.layer),a.set(t,t===p?c.layer:null)}}for(let[t,r]of this.current)if(l.get(t)!==r)for(let{source:t}of r.slots)t&&f$.get(t)===r.layer&&f$.delete(t);return this.current=l,t.flatMap(t=>{if(!a.has(t))return t;let r=a.get(t);if(t.props.pickable&&t.props.mapFill){let i=function(t){let r=fj.get(t);if(r)return r;let i={id:t.id+"-pick",mapFillPickOnly:!0},n=t.clone(i);return fj.set(t,n),n}(t);return r?[r,i]:[i]}return r??[]})}},fZ=new WeakMap;function fq(t){if(t.length<=500)return t;let r=fZ.get(t);if(!r){let i=t.slice(1).map((t,r)=>({index:r,area:function(t){let r=0;for(let i=0,n=t.length-1;i<t.length;n=i++)r+=(t[n][0]-t[i][0])*(t[n][1]+t[i][1]);return Math.abs(r)/2}(t)}));i.sort((t,r)=>r.area-t.area);let n=i.slice(0,499).map(t=>t.index).sort((t,r)=>t-r);r=[t[0],...n.map(r=>t[r+1])],fZ.set(t,r)}return r}var fK="clockwise",fJ="counter-clockwise";function fY(t){return Array.isArray(t)&&t.every(t=>Array.isArray(t))}function fX(t){let r=t?.geometry;return r?.type==="Polygon"&&fY(r.coordinates)?[r.coordinates]:r?.type==="MultiPolygon"&&Array.isArray(r.coordinates)?r.coordinates.filter(fY):[]}function fQ(t){let r=0,i=0,n=t.map(t=>{let n=fq(t);for(let t of(r+=n.length,n))i+=t.length;return n}),a=new Float64Array(2*i),o=new Uint32Array(r+1),s=new Uint32Array(t.length+1),l=0,u=0;return n.forEach((t,r)=>{for(let r of t)for(let t of(o[l++]=u/2,r))a[u++]=t?.[0]||0,a[u++]=t?.[1]||0;s[r+1]=l}),o[l]=u/2,{positions:a,ringStarts:o,polygonStarts:s}}var f0=class{values=new Float64Array(1024);length=0;reserve(t){if(t>this.values.length){let r=new Float64Array(Math.max(t,2*this.values.length));r.set(this.values.subarray(0,this.length)),this.values=r}}};function f1({positions:t,ringStarts:r,polygonStarts:i,projection:n},a){if(n&&!a)throw Error(`No converter for the projection ${n.crs}`);let o=i.length-1,s=new Uint32Array(o+1),l=new Uint32Array(o+1),u=new f0;u.reserve(t.length+(r.length-1)*2);let p=[],c=0,f=new f0;for(let d=0;d<o;d++){f.length=0;let o=[];for(let n=i[d];n<i[d+1];n++){let i=2*r[n],a=2*r[n+1];if(a===i)continue;let s=t[i]===t[a-2]&&t[i+1]===t[a-1];f.reserve(f.length+a-i+2);let l=f.length;l>0&&o.push(l/2),f.values.set(t.subarray(i,a),l),f.length+=a-i,s||(f.values[f.length++]=t[i],f.values[f.length++]=t[i+1]),(0,l_.UD)(f.values,0===l?fK:fJ,{start:l,end:f.length,size:2,isClosed:!0})}let h=f.values.subarray(0,f.length),g=h;if(n&&a&&h.length>0){let t=[...o.map(t=>2*t),h.length];g=function(t,r,i){let n=new Float64Array(t.length);for(let a=0;a<t.length;a+=2){let o=r.to([t[a],t[a+1]]),s=r.from(r.normalize(o));n[a]=s[0]*i[0],n[a+1]=s[1]*i[1]}return n}(h=function(t,r,i){let n=new Float64Array(t.length);for(let r=0;r<t.length;r+=2){let a=i.from(i.normalize([t[r],t[r+1],0]));n[r]=a[0],n[r+1]=a[1]}let a=0;return r.forEach((t,r)=>{(0,l_.UD)(n,0===r?fK:fJ,{start:a,end:t,size:2,isClosed:!0}),a=t}),n}(h,t,a),a,n.unitsPerWorldUnit)}let m=h.length>0?lw(g,o,2):[];p.push(m),c+=m.length,l[d+1]=c,u.reserve(u.length+h.length),u.values.set(h,u.length),u.length+=h.length,s[d+1]=u.length/2}let d=new Uint32Array(c),h=0;for(let t of p)d.set(t,h),h+=t.length;return{positions:u.values.slice(0,u.length),vertexStarts:s,indices:d,indexStarts:l,...n?{projection:n.crs}:{}}}var f2=new WeakMap;function f3(t,r,i=0){t.forEach((t,n)=>{f2.set(t,{triangles:r,index:i+n})})}function f4(t,r=null){if(0===t.length)return null;let i=[],n=0,a=0;for(let o of t){let t=o.geometry?.coordinates,s=t&&"object"==typeof t?f2.get(t):void 0;if(!s||(s.triangles.projection??null)!==r)return null;let{vertexStarts:l,indexStarts:u}=s.triangles;n+=l[s.index+1]-l[s.index],a+=u[s.index+1]-u[s.index],i.push(s)}let o=new Float64Array(2*n),s=new Uint32Array(a),l=new Uint32Array(t.length+1),u=0,p=0;i.forEach(({triangles:t,index:r},i)=>{let n=t.vertexStarts[r],a=t.vertexStarts[r+1];o.set(t.positions.subarray(2*n,2*a),2*u);for(let i=t.indexStarts[r];i<t.indexStarts[r+1];i++)s[p++]=t.indices[i]+u;u+=a-n,l[i+1]=u});let c=t.slice();return c.startIndices=l,c.attributes={getPolygon:{value:o,size:2},indices:s},c}var f5=class{holes=[];end=0;reserve(t){let r=this.holes.findIndex(r=>r.size>=t);if(r<0){let r=this.end;return this.end+=t,{start:r,size:t}}let i=this.holes[r],n=i.start;return i.start+=t,i.size-=t,i.size||this.holes.splice(r,1),{start:n,size:t}}release(t){if(!t.size)return;let{start:r,size:i}=t,n=this.holes.findIndex(t=>t.start>r);n<0&&(n=this.holes.length);let a=this.holes[n-1];a&&a.start+a.size===r&&(r=a.start,i+=a.size,this.holes.splice(--n,1));let o=this.holes[n];o&&r+i===o.start&&(i+=o.size,this.holes.splice(n,1)),r+i===this.end?this.end=r:this.holes.splice(n,0,{start:r,size:i})}};function f6(t){return r=>{for(let{start:i,size:n,data:a,tile:o}of t){let t=r-i;if(t>=0&&t<n)return{index:t,object:a[t],tile:o}}return null}}function f8(t,r,i){return"function"==typeof t?t(r.data[i],{index:i,data:r.data,target:[]}):t}function f9(t,r,i){t[r]=i[0],t[r+1]=i[1],t[r+2]=i[2],t[r+3]=i[3]??255}var f7=class{constructor(t){this.device=t}device;vertices=new f5;elements=new f5;picks=new f5;ranges=new Map;vertexBuffer;indexBuffer;indexCount=0;lookup=f6([]);grow(t,r,i){if(t&&t.byteLength>=r)return t;let n=this.device.createBuffer({byteLength:Math.max(4096,2**Math.ceil(Math.log2(r))),usage:i|lx.h.COPY_DST|lx.h.COPY_SRC,...i===lx.h.INDEX?{indexType:"uint32"}:{}});if(t){let r=this.device.createCommandEncoder();r.copyBufferToBuffer({sourceBuffer:t,destinationBuffer:n,size:t.byteLength}),this.device.submit(r.finish()),t.destroy()}return n}setVisible(t,r){t.enabled===r||(t.enabled=r,t.indices.length&&this.indexBuffer.write(r?t.indices:new Uint32Array(t.indices.length),4*t.elements.start))}add(t){let{rows:r,starts:i,positions:n,indices:a}=function(t){let r=[];t.forEach(({geometry:t},i)=>{if(t?.type==="Polygon")r.push({geometry:{coordinates:t.coordinates},index:i});else if(t?.type==="MultiPolygon")for(let n of t.coordinates)r.push({geometry:{coordinates:n},index:i})});let i=f4(r);if(i){let{startIndices:t,attributes:n}=i;return{rows:r,starts:t,positions:n.getPolygon.value,indices:n.indices}}let{vertexStarts:n,positions:a,indices:o,indexStarts:s}=f1(fQ(r.map(t=>t.geometry.coordinates)));for(let t=0;t<r.length;t++)for(let r=s[t];r<s[t+1];r++)o[r]+=n[t];return{rows:r,starts:n,positions:a,indices:o}}(t.data),o=this.vertices.reserve(n.length/2),s=this.elements.reserve(a.length),l=this.picks.reserve(t.data.length),u={source:t,vertices:o,elements:s,picks:l,indices:a,enabled:!1};if(this.ranges.set(t.tile.id,u),!a.length)return;if(l.start+l.size>0xffffff)throw Error("Fill picking range exceeded");let p=new Uint8Array(32*o.size),c=new Float32Array(p.buffer),f=new Uint32Array(p.buffer),{x:d,y:h,z:g}=t.tile.index,m=512/2**g;for(let a=0;a<r.length;a++){let{index:o}=r[a],s=f8(t.color,t,o),u=t.nextColor?f8(t.nextColor,t,o):s;for(let t=i[a];t<i[a+1];t++){let r=8*t;c[r]=m*d,c[r+1]=512-m*h,c[r+2]=m,c[r+3]=n[2*t],c[r+4]=n[2*t+1],f[r+5]=l.start+o,f9(p,4*r+24,s),f9(p,4*r+28,u)}}for(let t=0;t<a.length;t++)a[t]+=o.start;this.vertexBuffer=this.grow(this.vertexBuffer,32*this.vertices.end,lx.h.VERTEX),this.indexBuffer=this.grow(this.indexBuffer,4*this.elements.end,lx.h.INDEX),this.vertexBuffer.write(p,32*o.start),this.setVisible(u,!0)}update(t){let r=new Map(t.map(t=>[t.tile.id,t])),i=t.some(t=>t.visible);for(let[t,n]of this.ranges){let a=r.get(t);a&&a.tile===n.source.tile&&a.version===n.source.version?(i&&this.setVisible(n,a.visible),n.source=a,r.delete(t)):(this.setVisible(n,!1),this.vertices.release(n.vertices),this.elements.release(n.elements),this.picks.release(n.picks),this.ranges.delete(t))}for(let t of r.values())t.visible&&this.add(t);this.indexCount=0;let n=[];for(let{source:t,elements:r,picks:i}of this.ranges.values())t.visible&&(this.indexCount=Math.max(this.indexCount,r.start+r.size),n.push({start:i.start,size:i.size,tile:t.tile,data:t.data}));this.lookup=f6(n)}destroy(){this.vertexBuffer?.destroy(),this.indexBuffer?.destroy(),this.ranges.clear(),this.lookup=f6([])}};function de(t){return .25*Math.floor(t/.25)}function dt(t,r){return void 0===r||de(t)===de(r)?t:r}function dr(t){return Math.floor(t)}function di(t,r){let i=r.filter(r=>void 0!==r&&!Number.isInteger(r)&&t>=r).length;return`${de(t)}:${i}`}function dn(t,r){let i=r.names.map(r=>fs(t,r)),n=i.filter(t=>t?.isZoomDependent),a=i.some(t=>t?.isFeatureDependent),o=n.filter(t=>t?.zoomInterpolation),s=o[0]?.zoomInterpolation??null,l=JSON.stringify(s),u=o.every(t=>JSON.stringify(t?.zoomInterpolation)===l),p=a?[]:i.map(t=>t?.isZoomDependent?void 0:t?.evaluate(0)),c=a||n.length?void 0:r.combine(p);return{evaluate:a?()=>void 0:n.length?t=>r.combine(i.map((r,i)=>r?.isZoomDependent?r.evaluate(t):p[i])):()=>c,isZoomDependent:n.length>0,isFeatureDependent:a,interpolation:a?u?s:{name:"linear"}:null}}var da=new WeakMap;function ds(t,r,i,n,a,{exactZoom:o=!1,stepZoom:s}={}){var l,u;let p=r.map(r=>fs(t,r)),c=p.some(t=>t?.isFeatureDependent),f=o?i:de(i),d=p.map(t=>t?.isZoomDependent&&!t.zoomInterpolation?s??f:f);if(!c)return{value:n(p.map((t,r)=>t?.evaluate(d[r])))};let h=p.some(t=>t?.isZoomDependent),g=p.some(t=>t?.isStateDependent)?a:void 0,m=g?`${h?f:""}:state-${g.token}`:h?f:void 0;return{value:t=>{let r=g?.get(t);return n(p.map((i,n)=>i?.evaluate(d[n],t,void 0,r)))},updateTrigger:`${l=m,((u=p.some(t=>t?.isGlobalStateDependent)?c4(t):0)?`${l??""}:global-${u}`:l)??""}|${p.map((i,n)=>{if(!i)return"";let a=da.get(i);if(void 0===a){let o=r[n];a=JSON.stringify(t.paint?.[o]??t.layout?.[o])??"",da.set(i,a)}return a}).join("|")}`}}function dl(t,r=1){if(!t)return[0,0,0,0];let i=t.length>3?t[3]<=1?255*t[3]:t[3]:255;return[t[0],t[1],t[2],Math.round(i*r)]}function du(t,r,i,n){return"webgpu"===t.type?t.createBuffer({byteLength:i*n*("rgba32float"===r?16:4),usage:lx.h.STORAGE|lx.h.COPY_DST}):t.createTexture({format:r,width:i,height:n,mipLevels:1,sampler:{minFilter:"nearest",magFilter:"nearest"}})}function dp(t,r){"writeData"in t?t.writeData(r):t.write(r)}function dc(t){let{inject:r,...i}=t;return{name:i.name,module:i,injections:Object.entries(r).map(([t,r])=>{let i=t.indexOf(":");return{stage:t.startsWith("vs:")?"vertex":"fragment",target:t.slice(i+1),glsl:"string"==typeof r?r:r.injection,order:"string"==typeof r?void 0:r.order}})}}function df(t,r){return(64*t+r)*4}var dd=class{constructor(t,r){this.evaluate=t,this.partCount=r}evaluate;partCount;table=null;written=null;getValues(t,r=de(t)){return this.evaluate(t,r)}isVisible(t,r,i,n){let a=this.getValues(t,r);for(let t=0;t<this.partCount;t++)if(i&&0!==a[df(2,t)+3]||n&&a[df(0,t)]>0&&0!==a[df(1,t)+3])return!0;return!1}getTable(t,r,i){this.table?.device!==t&&(this.destroy(),this.table=du(t,"rgba32float",64,4));let n=this.getValues(r,i);return this.written!==n&&(dp(this.table,n),this.written=n),this.table}destroy(){this.table?.destroy(),this.table=null,this.written=null}},dh={name:"zoomPaint",vs:"uniform highp sampler2D zoomPaintTable;"},dg=`
vec4 zoomPaint_get(int row) {
  return texelFetch(zoomPaintTable, ivec2(int(ZOOM_PAINT_PART + 0.5), row), 0);
}

vec4 zoomPaint_color(vec4 color, int row) {
  vec4 partColor = zoomPaint_get(row);
  return partColor.a < 0.0 ? color : vec4(partColor.rgb, partColor.a * layer.opacity);
}
`,dm=`
in vec4 instancePathTile;
#define ZOOM_PAINT_PART instancePathTile.x
`,dy=`
in float instanceStyleParts;
#define ZOOM_PAINT_PART instanceStyleParts
`,dv=`
in float instanceNextLineWidths;
in vec4 instanceNextLineColors;
#define ZOOM_PAINT_NEXT_WIDTH instanceNextLineWidths
#define ZOOM_PAINT_NEXT_COLOR instanceNextLineColors
`,db=`
in vec4 instanceNextDashedPaint;
#define ZOOM_PAINT_PART instanceNextDashedPaint.x
#define ZOOM_PAINT_NEXT_WIDTH instanceNextDashedPaint.y
#define ZOOM_PAINT_NEXT_COLOR zoomPaint_unpackColor(instanceNextDashedPaint.zw)

vec4 zoomPaint_unpackColor(vec2 packedColor) {
  vec2 highBytes = floor(packedColor / 256.0);
  vec2 lowBytes = packedColor - highBytes * 256.0;
  return vec4(highBytes.x, lowBytes.x, highBytes.y, lowBytes.y) / 255.0;
}
`,dx=new Uint8ClampedArray(4);function dw(t,r=!1,i=!1,n=!1){let a=t?1:2;return dc({...dh,inject:{"vs:#decl":(i?db:n?dm:dy)+dg+(t&&r?"float zoomPaint_currentWidth;\n":"")+(r&&!i?t?dv:"in vec4 nextFillColors;":""),...t&&r?{"vs:#main-start":"zoomPaint_currentWidth = instanceStrokeWidths;"}:{},...t?{"vs:DECKGL_FILTER_SIZE":{order:-1,injection:(r?`
  float currentWidth = zoomPaint_currentWidth;
  float widthFactor = zoomPaint_get(3).r;
  if (widthFactor > 0.0) {
    float width = mix(currentWidth, ZOOM_PAINT_NEXT_WIDTH, widthFactor);
    if (currentWidth > 0.0) {
      size *= width / currentWidth;
    } else {
      vec2 halfWidth = vec2(project_size_to_pixel(width * path.widthScale, path.widthUnits) / 2.0);
      size.xy = path.billboard ? halfWidth : project_pixel_size(halfWidth);
    }
  }
`:"")+`
  size *= zoomPaint_get(0).r;
`}}:{},"vs:DECKGL_FILTER_COLOR":(r?`
  vec4 nextColor = ${t?"ZOOM_PAINT_NEXT_COLOR":"nextFillColors"};
  nextColor.a *= layer.opacity;
  color = mix(color, nextColor, zoomPaint_get(3).${t?"g":"b"});
`:"")+`
  color = zoomPaint_color(color, ${a});
`,"vs:#main-end":`
  if (zoomPaint_get(${a}).a == 0.0) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }
`}})}function d_(t,r=!1,i=!1,n=!1){let a=n?"instancePathTile.x":i?"instanceNextDashedPaint.x":"instanceStyleParts",o=t=>`zoomPaintTable[${64*t} + i32(${a} + 0.5)]`,s=i?{instanceNextDashedPaint:"vec4<f32>"}:n?{instancePathTile:"vec4<f32>"}:{instanceStyleParts:"f32"};r&&!i&&(t?(s.instanceNextLineWidths="f32",s.instanceNextLineColors="vec4<f32>"):s.nextFillColors="vec4<f32>");let l=t?1:2;return{name:"zoomPaint",module:{name:"zoomPaint",source:`
@group(0) @binding(auto) var<storage, read> zoomPaintTable: array<vec4<f32>>;
${i?`
fn zoomPaint_unpackColor(bytes: vec2<f32>) -> vec4<f32> {
  let high = floor(bytes / 256.0);
  let low = bytes - high * 256.0;
  return vec4<f32>(high.x, low.x, high.y, low.y) / 255.0;
}
`:""}
`},vertexInputs:s,...t?{}:{interStageVariables:{zoomPaintAlpha:{type:"f32",interpolation:"flat"}}},injections:[...t?[{stage:"vertex",target:"DECKGL_FILTER_SIZE",order:-1,wgsl:(r?`
  let halfWidth = mix((*size).x, ${i?"instanceNextDashedPaint.y":"instanceNextLineWidths"} * 0.5, ${o(3)}.r);
  *size = vec3<f32>(halfWidth, halfWidth, 0.0);
`:"")+`*size *= ${o(0)}.r;`}]:[],{stage:"vertex",target:t?"DECKGL_FILTER_PATH_COLOR_VERTEX":"DECKGL_FILTER_COLOR",wgsl:`
  ${r?`
  let nextColor = ${i?"zoomPaint_unpackColor(instanceNextDashedPaint.zw)":t?"instanceNextLineColors":"nextFillColors"};
  let blend = ${o(3)}.${t?"g":"b"};
  *color = mix(*color, vec4<f32>(nextColor.rgb, nextColor.a * layer.opacity), blend);
`:""}
  let paint = ${o(l)};
  ${t?"":"zoomPaintAlpha = paint.a;"}
  if (paint.a >= 0.0) {
    *color = vec4<f32>(paint.rgb, paint.a * layer.opacity);
  }
`},t?{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:1,wgsl:`if (${o(l)}.a == 0.0) { *position = vec4<f32>(0.0, 0.0, 2.0, 1.0); }`}:{stage:"fragment",target:"DECKGL_FILTER_COLOR",wgsl:"if (zoomPaintAlpha == 0.0) { discard; }"}]}}var dS=d_(!0,!0),dP=d_(!0,!0,!0),dL=d_(!1,!0),dT=d_(!0,!1,!1,!0),dM=dw(!0,!1,!1,!0),dA=d_(!0),dz=d_(!1),dC=dw(!0),dk=dw(!0,!0),dO=dw(!0,!0,!0),dE=dw(!1),dI=dw(!1,!0);function dF(t){let r=t.state;return r&&"pathTesselator"in r?"path":r&&"polygonTesselator"in r?"polygon":null}var dR=new WeakMap,dD=class extends lS.A{static extensionName="ZoomPaintExtension";static defaultProps={zoomPaint:{type:"object",value:null},zoomPaintGeneration:{type:"object",value:null},zoomPaintBucket:{type:"number",value:null,optional:!0},getStylePart:{type:"accessor",value:0},getNextLineWidth:{type:"accessor",value:1},getNextLineColor:{type:"accessor",value:[0,0,0,0]},getNextFillColor:{type:"accessor",value:[0,0,0,0]},getNextDashedPaint:{type:"accessor",value:[0,1,0,0]}};constructor({composite:t=!1,packedPath:r=!1}={}){super({composite:t,packedPath:r})}isEnabled(t){return null!==dF(t)}getShaders(t){let r=dF(this);if(!r)return null;let{composite:i,packedPath:n}=t.opts;return"path"===r&&!i&&"getPathTile"in this.props?{plugins:["webgpu"===this.context.device.type?dT:dM]}:this.context?.device?.type==="webgpu"?i?{plugins:["path"===r?n?dP:dS:dL]}:{plugins:["path"===r?dA:dz]}:{plugins:[i?"path"===r?n?dO:dk:dI:"path"===r?dC:dE]}}synchronizeAttributes(t){let r=dF(t),i=t.getAttributeManager();if(!r||!i)return;let{composite:n,packedPath:a}=this.opts,o=n&&"path"===r&&a,s=o?{instanceNextDashedPaint:{size:4,stepMode:"instance",accessor:"getNextDashedPaint"}}:"path"===r&&!n&&"getPathTile"in t.props?{instancePathTile:{size:4,stepMode:"instance",accessor:"getPathTile"}}:{instanceStyleParts:{size:1,stepMode:"dynamic",accessor:"getStylePart",defaultValue:0}};n&&!o&&("path"===r?(s.instanceNextLineWidths={size:1,stepMode:"instance",accessor:"getNextLineWidth"},s.instanceNextLineColors={size:4,type:"unorm8",stepMode:"instance",accessor:"getNextLineColor"}):s.nextFillColors={size:4,type:"unorm8",stepMode:"dynamic",accessor:"getNextFillColor"});let l=i.getAttributes(),u=["instanceNextDashedPaint","instancePathTile","instanceStyleParts","instanceNextLineWidths","instanceNextLineColors","nextFillColors"].filter(t=>l[t]&&!s[t]),p=Object.entries(s).filter(([t])=>!l[t]);if(u.length||p.length)for(let r of(i.remove(u),i.add(Object.fromEntries(p)),i.invalidateAll(),t.getModels()))r.setBufferLayout(i.getBufferLayouts(r))}initializeState(t,r){r.synchronizeAttributes(this)}updateState(t,r){t.changeFlags.extensionsChanged&&r.synchronizeAttributes(this)}draw(t,r){let{zoomPaint:i,zoomPaintGeneration:n,zoomPaintBucket:a}=this.props;if(!i||!r.isEnabled(this))return;let o=i.getTable(this.context.device,dt(pm(this.context.viewport),n?.zoom),a??void 0),s=this.getModels();if(s.some(t=>dR.get(t)!==o))for(let t of(this.setShaderModuleProps({zoomPaint:{zoomPaintTable:o}}),s))dR.set(t,o)}},dj={name:"rangePaint",vs:`layout(std140) uniform rangePaintUniforms {
    vec4 rgba;
    float blend;
  } rangePaint;`,source:`struct RangePaintUniforms {
    rgba: vec4<f32>,
    blend: f32,
  };
  @group(0) @binding(auto) var<uniform> rangePaint: RangePaintUniforms;`,uniformTypes:{rgba:"vec4<f32>",blend:"f32"}},d$=`#version 300 es
in vec3 tileFrame;
in vec2 tilePosition;
in float rowIndexes;
in vec4 fillColors;
in vec4 nextFillColors;
out vec2 localPosition;
out vec4 vColor;
void main() {
  geometry.worldPosition = vec3(tileFrame.xy, 0.);
  geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
  vec3 offset = vec3(tilePosition * vec2(tileFrame.z, -tileFrame.z), 0.);
  gl_Position = project_position_to_clipspace(geometry.worldPosition, vec3(0.), offset, geometry.position);
  DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
  localPosition = tilePosition;
  vColor = rangePaint.rgba.a < 0. ? mix(fillColors, nextFillColors, rangePaint.blend) : rangePaint.rgba;
  vColor.a *= layer.opacity;
  DECKGL_FILTER_COLOR(vColor, geometry);
}
`,dN=`#version 300 es
precision highp float;
in vec2 localPosition;
in vec4 vColor;
out vec4 fragColor;
void main() {
  if (localPosition.x < 0. || localPosition.x >= 1. || localPosition.y <= 0. || localPosition.y > 1.) discard;
  geometry.uv = vec2(0.);
  fragColor = vColor;
  DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,dB=`
struct Attributes {
  @location(0) tileFrame: vec3<f32>,
  @location(1) tilePosition: vec2<f32>,
  @location(2) rowIndexes: u32,
  @location(3) fillColors: vec4<f32>,
  @location(4) nextFillColors: vec4<f32>,
};
struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) localPosition: vec2<f32>,
  @location(1) vColor: vec4<f32>,
  @location(2) pickingColor: vec3<f32>,
};
@vertex
fn vertexMain(a: Attributes) -> Varyings {
  var output: Varyings;
  geometry.worldPosition = vec3<f32>(a.tileFrame.xy, 0.0);
  geometry.pickingColor = picking_getPickingColorFromIndex(a.rowIndexes);
  let offset = vec3<f32>(a.tilePosition * vec2<f32>(a.tileFrame.z, -a.tileFrame.z), 0.0);
  let pos = project_position_to_clipspace_and_commonspace(geometry.worldPosition, vec3<f32>(0.0), offset);
  geometry.position = pos.commonPosition;
  output.position = pos.clipPosition;
  output.localPosition = a.tilePosition;
  output.pickingColor = geometry.pickingColor;
  output.vColor = select(mix(a.fillColors, a.nextFillColors, rangePaint.blend),
    rangePaint.rgba, rangePaint.rgba.a >= 0.0);
  output.vColor.a *= layer.opacity;
  return output;
}

@fragment
fn fragmentMain(input: Varyings) -> @location(0) vec4<f32> {
  let p = input.localPosition;
  if (p.x < 0.0 || p.x >= 1.0 || p.y <= 0.0 || p.y > 1.0) { discard; }
  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(input.pickingColor)) { discard; }
    return vec4<f32>(input.pickingColor, 1.0);
  }
  var result = input.vColor;
  DECKGL_FILTER_COLOR(&result, fragmentGeometry);
  return deckgl_premultiplied_alpha(result);
}
`,dG=new Float32Array([0,0,0,-1]),dW=df(2,0),dU=df(3,0)+2,dH=class extends iP.A{static layerName="PersistentFillLayer";pickRow;initializeState(){this.state={ranges:new f7(this.context.device),model:new lb.K(this.context.device,{...this.getShaders({vs:d$,fs:dN,source:dB,modules:[lm.A,ly.A,lv.Ay,dj]}),id:this.id,topology:"triangle-list",isInstanced:!1,vertexCount:0,bufferLayout:[{name:"fillData",byteStride:32,stepMode:"vertex",attributes:[{attribute:"tileFrame",format:"float32x3",byteOffset:0},{attribute:"tilePosition",format:"float32x2",byteOffset:12},{attribute:"rowIndexes",format:"uint32",byteOffset:20},{attribute:"fillColors",format:"unorm8x4",byteOffset:24},{attribute:"nextFillColors",format:"unorm8x4",byteOffset:28}]}]})}}updateState(){let{ranges:t,model:r}=this.state,{vertexBuffer:i,indexBuffer:n}=t;t.update(this.props.data),t.vertexBuffer&&i!==t.vertexBuffer&&r.setAttributes({fillData:t.vertexBuffer}),t.indexBuffer&&n!==t.indexBuffer&&r.setIndexBuffer(t.indexBuffer),r.setIndexCount(t.indexCount),r.setVertexCount(t.indexCount)}draw(t){let{model:r,ranges:i}=this.state;if(!i.indexCount)return;let{zoomPaint:n,zoomPaintBucket:a,zoomPaintGeneration:o}=this.props,s=n?.getValues(dt(pm(this.context.viewport),o?.zoom),a);s?.[dW+3]!==0&&(r.shaderInputs.setProps({rangePaint:{rgba:s?s.subarray(dW,dW+4):dG,blend:s?.[dU]??0}}),this.pickRow=i.lookup,r.draw(t.renderPass,this.getModelDrawOptions(r,t)))}getPickingInfo({info:t}){return Object.assign(t,this.pickRow?.(t.index))}finalizeState(t){super.finalizeState(t),this.state.ranges.destroy()}},dV=new WeakMap,dZ={id:"tangram-fill-triangles",worker:{create:()=>new Worker(new URL(i.p+i.u("89454"),i.b),Object.assign({},{type:"module"},{type:void 0})),capabilities:{atomic:!0,streaming:!1}},process:t=>{if(t.projection)return{error:`The map fill worker has no projection ${t.projection.crs}`};try{return{triangles:f1(t)}}catch(t){return{error:t instanceof Error?t.message:String(t)}}}},dq={id:"tangram-projected-fill-triangles",worker:{create:()=>new Worker(new URL(i.p+i.u("74167"),i.b),Object.assign({},{type:"module"},{type:void 0})),capabilities:{atomic:!0,streaming:!1}}},dK=["Point","MultiPoint","LineString","MultiLineString","Polygon","MultiPolygon"],dJ=[0,1,1,2,2,3];function dY(t,r){return lL.MVTGeoJSONLoaderWithParser.parseSync(t,{mvt:r}).features}var dX=class{featureCount;bytes;mvt;parts=[];selections=new Map;all=null;loadZooms;maxZoom;preparation=null;constructor(t,r,i,{loadZooms:n=null,maxZoom:a=1/0}={}){this.bytes=t,this.mvt=r,this.featureCount=i.count,this.loadZooms=n,this.maxZoom=a,this.addPart(i)}prepareForZoom(t){if(!this.loadZooms||this.all||!(t>=this.maxZoom))return;let r=[],i=dr(t)+2;for(;this.maxZoom<i;)r.push(++this.maxZoom);let n=new Set;for(let[t,[{selection:r}]]of this.selections)r.zooms||n.add(t);this.preparation??=new AbortController,this.loadZooms(r,n,this.preparation.signal).then(t=>{t&&!this.all&&t.count===this.featureCount&&this.addPart(t)})}addPart(t){let r={result:t,objects:Array(t.features.indices.length)};for(let i of(this.parts.push(r),t.selections)){let t=this.selections.get(i.key);t?t.push({part:r,selection:i}):this.selections.set(i.key,[{part:r,selection:i}])}}getSelection(t,r){for(let{part:i,selection:n}of this.selections.get(t)??[]){let t=n.selections[n.zooms?n.zooms.indexOf(r):0];if(t){let r=Array(t.length);for(let n=0;n<t.length;n++)r[n]=this.getFeature(i,t[n]);return r}}return null}getAll(){if(!this.all){this.preparation?.abort();let t=dY(this.bytes,this.mvt);if(t.length===this.featureCount){for(let{result:r,objects:i}of this.parts){let{indices:n}=r.features;for(let r=0;r<n.length;r++)i[r]&&(t[n[r]]=i[r])}for(let r of this.parts){let{indices:i}=r.result.features;for(let n=0;n<i.length;n++)r.objects[n]||this.adopt(r,n,t[i[n]])}}this.all=t}return this.all}getFeature(t,r){let i=t.objects[r];if(!i){let n=t.result.features.indices[r];i=this.all?this.all[n]:this.findFeature(t,n)??this.makeFeature(t,r),this.adopt(t,r,i)}return i}findFeature(t,r){for(let{result:i,objects:n}of this.parts)if(n!==t.objects){let t=function(t,r){let i=0,n=t.length-1;for(;i<=n;){let a=i+n>>1;if(t[a]===r)return a;t[a]<r?i=a+1:n=a-1}return -1}(i.features.indices,r);if(t>=0&&n[t])return n[t]}}adopt(t,r,i){t.objects[r]=i;let{fills:n}=t.result;if(n){let t=n.fillPolygonStarts[r],a=n.fillPolygonStarts[r+1];if(a>t){let r=fX(i);r.length===a-t&&f3(r,n.triangles,t)}}}makeFeature({result:t},r){let i=t.features,n=i.geometryTypes[r],a=i.lengthStarts[r],o=i.positionStarts[r],{lengths:s,positions:l}=i,u=t=>{if(0===t){let t=[l[o],l[o+1]];return o+=2,t}let r=s[a++],i=Array(r);for(let n=0;n<r;n++)i[n]=u(t-1);return i},p=u(dJ[n]),c={},{keys:f,values:d}=i,h=i.properties;for(let t=2*i.propertyStarts[r];t<2*i.propertyStarts[r+1];t+=2){let r=f[h[t]];"__proto__"===r?Object.defineProperty(c,r,{value:d[h[t+1]],enumerable:!0,configurable:!0,writable:!0}):c[r]=d[h[t+1]]}let g={type:"Feature",geometry:{type:dK[n],coordinates:p},properties:c};return i.hasIds[r]&&(g.id=i.ids[r]),this.mvt.sourceLayer&&(g.sourceLayer=t.layerNames[i.layers[r]]),g}};function dQ(t){return t instanceof dX}function d0(t){return Array.isArray(t)?t:dQ(t)?t.getAll():null}function d1(t){return dQ(t)?t.featureCount:t.length}function d2(t,r){let i="";if(r.includes('"global-state"')){let r=c3(t.filter)??null;if(!function t(r,i=[]){if(null===r||"boolean"==typeof r||"string"==typeof r)return!0;if("number"==typeof r)return Number.isFinite(r)&&!Object.is(r,-0);if("object"!=typeof r||i.includes(r)||"function"==typeof r.toJSON)return!1;let n=Object.getPrototypeOf(r);if(!(Array.isArray(r)?n===Array.prototype:n===Object.prototype||null===n))return!1;i.push(r);let a=(Array.isArray(r)?Array.from(r):Object.values(r)).every(r=>t(r,i));return i.pop(),a}(r))return;i=JSON.stringify(r)}return`${t["source-layer"]??""}\0${r}\0${i}`}var d3=new WeakMap,d4=new WeakMap,d5=class{snapshots=new Map;getSnapshot(t){let r=this.snapshots.get(t);return void 0===r&&(r=void 0===t.filter?"":JSON.stringify(t.filter),this.snapshots.set(t,r)),r}forTile(t){return new d6(this,t)}},d6=class{filters;content;evaluationFeatures=null;results=null;conditionIndices=null;constructor(t,r){this.filters=t,this.content=r}filter(t,r){let{content:i}=this,n=dQ(i)?i:null,a=t["source-layer"],{filter:o}=t;if(!a&&!o)return n?n.getAll():i;let s=this.filters.getSnapshot(t),l=s.includes('["zoom"]')?dr(r):null,u=d1(i),p=d3.get(i);p||(p=new WeakMap,d3.set(i,p));let c=p.get(t);if(c&&c.filterSnapshot===s&&c.sourceLayer===a&&c.filterZoom===l&&c.length===u)return c.features;let f=null;if(n){let i=d2(t,s);f=void 0===i?null:n.getSelection(i,dr(r))}if(!f){let t=n?n.getAll():i,l=a?function(t,r){let i=d4.get(t),n=i?.length===t.length?i.bySourceLayer:void 0;if(!n){for(let r of(n=new Map,t)){let t=r.properties?.layerName,i=n.get(t);i||(i=[],n.set(t,i)),i.push(r)}d4.set(t,{length:t.length,bySourceLayer:n})}return n.get(r)||[]}(t,a):t;f=o?this.filterSourceFeatures(l,a,o,s,r):l}return p.set(t,{filterSnapshot:s,sourceLayer:a,filterZoom:l,length:u,features:f}),f}filterSourceFeatures(t,r,i,n,a){if(0===t.length)return[];let o=n.includes('"global-state"')?null:`${r??""}\0${dr(a)}\0${n}`,s=null===o?void 0:this.results?.get(o);if(s)return s.slice();let l=fu(i,n).evaluator,u=this.evaluate(t,l,{zoom:dr(a)});return null!==o&&(this.results||=new Map).set(o,u),u}getCandidates(t,r){let i=[],n=1/0;for(let{key:a,values:o}of r){let r=this.getConditionIndex(t,a),s=[],l=0;for(let t of new Set(o)){let i=r.get(t);i&&(s.push(i),l+=i.length)}l<n&&(i=s,n=l)}if(i.length<=1)return i[0]??[];let a=new Uint32Array(n),o=0;for(let t of i)a.set(t,o),o+=t.length;return a.sort()}getConditionIndex(t,r){let i=this.conditionIndices?.get(t);i||(i=new Map,(this.conditionIndices||=new Map).set(t,i));let n=i.get(r);if(!n){n=new Map;for(let i=0;i<t.length;i++){let a=d8(t[i],r),o=n.get(a);o?o.push(i):n.set(a,[i])}i.set(r,n)}return n}evaluate(t,r,i){let{conditions:n,evaluate:a}=r,o=this.evaluationFeatures?.get(t);o||(o=Array(t.length),(this.evaluationFeatures||=new Map).set(t,o));let s=[],l=n.length>0?this.getCandidates(t,n):null,u=l?l.length:t.length;for(let r=0;r<u;r++){let u=l?l[r]:r,p=t[u];if(n.length>0&&!function(t,r){for(let i=0;i<r.length;i++){let{key:n,values:a}=r[i],o=d8(t,n);if(!a.includes(o))return!1}return!0}(p,n))continue;let c=o[u];c||(c=c9(p),o[u]=c),a(i,c)&&s.push(p)}return s}};function d8(t,r){let i;return null===r?void 0===(i=c6(t))?void 0:c8[i]:t.properties?.[r]}var d9=class extends Error{},d7=new TextDecoder("utf-8"),he=new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}),ht=class{bytes;view;pos=0;constructor(t){this.bytes=t,this.view=new DataView(t.buffer,t.byteOffset,t.byteLength)}varint(t=!1){let{bytes:r}=this,i=r[this.pos++];if(i<128)return i;let n=127&i;return(n|=(127&(i=r[this.pos++]))<<7,i<128||(n|=(127&(i=r[this.pos++]))<<14,i<128||(n|=(127&(i=r[this.pos++]))<<21,i<128)))?n:this.varintHigh(n,t)}varintHigh(t,r){let{bytes:i}=this,n=i[this.pos],a=t|(15&n)<<28,o=(112&n)>>4;this.pos++;let s=3;for(;n>=128;){if(s>31)throw new d9("A varint has more than 10 bytes");n=i[this.pos++],o|=(31===s?1&n:127&n)<<s,s+=7}return r?0x100000000*o+(a>>>0):(o>>>0)*0x100000000+(a>>>0)}end(){let t=this.varint()+this.pos;if(t>this.bytes.length)throw new d9("A value ends after the tile");return t}svarint(){let{bytes:t}=this,r=t[this.pos];if(r<128)return this.pos++,r>>>1^-(1&r);let i=t[this.pos+1];if(i<128){this.pos+=2;let t=127&r|i<<7;return t>>>1^-(1&t)}let n=this.varint();return n%2==1?-((n+1)/2):n/2}string(){let t=this.end(),r=this.pos;this.pos=t;let{bytes:i}=this;if(t-r>=12)return d7.decode(i.subarray(r,t));let n="";for(let a=r;a<t;a++){if(i[a]>=128)try{return he.decode(i.subarray(r,t))}catch{throw new d9("A string is not valid UTF-8")}n+=String.fromCharCode(i[a])}return n}float(){let t=this.view.getFloat32(this.pos,!0);return this.pos+=4,t}double(){let t=this.view.getFloat64(this.pos,!0);return this.pos+=8,t}skip(t){if(0===t)for(;this.bytes[this.pos++]>127;);else if(2===t)this.pos=this.end();else if(5===t)this.pos+=4;else if(1===t)this.pos+=8;else throw new d9(`Unknown wire type ${t}`)}};function hr(t,r){for(let i of t)i[0]/=r,i[1]/=r}var hi=class{keys=[];values=[];layers=new Map;layerProperty;layerPropertyIndex=-1;constructor(t){this.layerProperty=t?String(t):null}write(t,r,i,n){if(-2===i)throw new d9("A feature has more than one tags field");let a=this.layers.get(r);if(a||(a={keys:new Int32Array(r.keys.length).fill(-1),values:new Int32Array(r.values.length).fill(-1),name:-1},this.layers.set(r,a)),i>=0){t.pos=i;let o=t.end();for(;t.pos<o;){let i=t.varint(),o=t.varint(),s=a.keys[i];s<0&&(s=this.keys.push(r.keys[i])-1,a.keys[i]=s);let l=a.values[o];l<0&&(l=this.values.push(r.values[o])-1,a.values[o]=l),n.push(s),n.push(l)}}null!==this.layerProperty&&(this.layerPropertyIndex<0&&(this.layerPropertyIndex=this.keys.push(this.layerProperty)-1),a.name<0&&(a.name=this.values.push(r.name)-1),n.push(this.layerPropertyIndex),n.push(a.name))}},hn=new class{positions=new Float64Array(1024);starts=new Uint32Array(64);count=0;length=0;addPosition(t,r){if(2*this.length+2>this.positions.length){let t=new Float64Array(2*this.positions.length);t.set(this.positions),this.positions=t}this.positions[2*this.length]=t,this.positions[2*this.length+1]=r,this.length++}addLine(){if(this.count+2>this.starts.length){let t=new Uint32Array(2*this.starts.length);t.set(this.starts),this.starts=t}this.starts[this.count++]=this.length}};function ha(t,r,i,n){n.push(t.positions[2*r]/i),n.push(t.positions[2*r+1]/i)}function ho(t,r,i,n,a){let o=t.starts[r],s=t.starts[r+1];n.push(s-o);for(let r=o;r<s;r++)ha(t,r,i,a)}function hs(t,r,i,n,a){for(let o of(n.push(r.length),r))ho(t,o,i,n,a)}var hl=class{constructor(t){this.Type=t,this.values=new t(256)}Type;values;length=0;push(t){if(this.length===this.values.length){let t=new this.Type(2*this.values.length);t.set(this.values),this.values=t}this.values[this.length++]=t}toArray(){return this.values.slice(0,this.length)}},hu=new Set(["type","geometry","properties","id","sourceLayer"]),hp=class{values=[];indices=new Map;negativeZero=-1;get(t){if(Object.is(t,-0))return this.negativeZero<0&&(this.negativeZero=this.values.push(t)-1),this.negativeZero;let r=this.indices.get(t);return void 0===r&&(r=this.values.push(t)-1,this.indices.set(t,r)),r}},hc=new Map,hf=new d5;function hd(t){let r=hc.get(t.key);if(!r){hc.size>=2e3&&(hc=new Map,hf=new d5);let i=t.filter;t.globalState&&i&&"object"==typeof i&&c2(i,t.globalState),r={styleLayer:{id:t.key,type:"line","source-layer":t.sourceLayer,filter:i},readsZoom:void 0!==i&&JSON.stringify(i).includes('["zoom"]')},hc.set(t.key,r)}return r}var hh=class{positions=new hl(Float64Array);ringStarts=new hl(Uint32Array);polygonStarts=new hl(Uint32Array);constructor(){this.polygonStarts.push(0)}get polygonCount(){return this.polygonStarts.length-1}addFeature(t,r){let i=dK[t.geometryTypes[r]];if("Polygon"!==i&&"MultiPolygon"!==i)return;let{lengths:n,positions:a}=t,o=t.lengthStarts[r],s=t.positionStarts[r]/2,l="Polygon"===i?1:n[o++];for(let t=0;t<l;t++){let t=n[o++],r=[];for(let i=0;i<t;i++){let t=n[o++];r.push({start:s,length:t}),s+=t}this.addPolygon(a,r)}}addPolygon(t,r){let i=r;if(r.length>500){let n=r.map(({start:r,length:i})=>Array.from({length:i},(i,n)=>[t[(r+n)*2],t[(r+n)*2+1]])),a=new Set(fq(n));i=r.filter((t,r)=>a.has(n[r]))}for(let{start:r,length:n}of i){this.ringStarts.push(this.positions.length/2);for(let i=2*r;i<(r+n)*2;i++)this.positions.push(t[i]||0)}this.polygonStarts.push(this.ringStarts.length)}toFillPolygons(){return this.ringStarts.push(this.positions.length/2),{positions:this.positions.toArray(),ringStarts:this.ringStarts.toArray(),polygonStarts:this.polygonStarts.toArray()}}};function hg(t){let r=new hp,i=new hp;return{features:t,getGeometry:r=>t[r].geometry,writeGeometry:(r,i,n)=>(function(t,r,i,n){let a=t[r].geometry,o=dK.indexOf(a?.type);if(o<0)throw Error(`A tile feature has the geometry type ${a?.type}`);return!function t(r,i,n,a){if(0===i){if(!Array.isArray(r)||2!==r.length||"number"!=typeof r[0]||"number"!=typeof r[1])throw Error("A tile feature has a position that is not two numbers");a.push(r[0]),a.push(r[1]);return}if(!Array.isArray(r))throw Error("A tile feature has geometry that is not nested arrays");for(let o of(n.push(r.length),r))t(o,i-1,n,a)}(a.coordinates,dJ[o],i,n),o})(t,r,i,n),writeProperties:(n,a)=>{let o=t[n].properties||{};for(let t of Object.keys(o))a.push(r.get(t)),a.push(i.get(o[t]))},getTables:()=>({keys:r.values,values:i.values}),decoded:!0}}function hm({mvt:t,groups:r,zooms:i},n){let{features:a}=n,o=r.map(hd),s=hf.forTile(a),l=t=>t.index;if(n.decoded){let t=new Map;a.forEach((r,i)=>t.set(r,i)),l=r=>t.get(r)}let u=r.map((r,n)=>{let{styleLayer:a,readsZoom:u}=o[n],p=u?i:[t.tileIndex?.z??0];return{group:r,zooms:u?i:null,selections:p.map(t=>s.filter(a,t).map(l))}}),p=new Uint8Array(a.length),c=new Uint8Array(a.length);for(let{group:t,selections:r}of u)for(let i of r)for(let r of i)p[r]=1,t.fill&&(c[r]=1);let f=[],d=new Uint32Array(a.length);p.forEach((t,r)=>{t&&(d[r]=f.length,f.push(r))});let h=new hp,g=function(t,r,{writeGeometry:i,writeProperties:n,getTables:a},o,s,l){let u=r.length,p=new Uint16Array(u),c=new Uint8Array(u),f=new Uint32Array(u+1),d=new Uint32Array(u+1),h=new Uint8Array(u),g=new Float64Array(u),m=new Uint32Array(u+1),y=new hl(Uint32Array),v=new hl(Float64Array),b=new hl(Uint32Array);for(let a=0;a<u;a++){let u=t[r[a]];if(l){for(let t in u)if(!hu.has(t))throw Error(`A tile feature has the field ${t}`)}if(c[a]=i(r[a],y,v),f[a+1]=y.length,d[a+1]=v.length,void 0!==u.id){if("number"!=typeof u.id)throw Error("A tile feature has an id that is not a number");h[a]=1,g[a]=u.id}n(r[a],b),m[a+1]=b.length/2;let x=u.properties||{};p[a]=o.get(u.sourceLayer??(null==s?void 0:x[s]))}return{indices:r,layers:p,geometryTypes:c,lengthStarts:f,lengths:y.toArray(),positionStarts:d,positions:v.toArray(),hasIds:h,ids:g,propertyStarts:m,properties:b.toArray(),...a()}}(a,Uint32Array.from(f),n,h,t.layerProperty,n.decoded),m=null,y=new hh,v=new Uint32Array(f.length+1);return f.forEach((t,r)=>{c[t]&&y.addFeature(g,r),v[r+1]=y.polygonCount}),y.polygonCount>0&&(m={triangles:f1(y.toFillPolygons()),fillPolygonStarts:v}),{count:a.length,layerNames:h.values,features:g,selections:u.map(({group:t,zooms:r,selections:i})=>({key:t.key,zooms:r,selections:i.map(t=>Uint32Array.from(t,t=>d[t]))})),fills:m}}var hy={id:"tangram-vector-tile",worker:{create:()=>new Worker(new URL(i.p+i.u("28341"),i.b),Object.assign({},{type:"module"},{type:void 0})),capabilities:{atomic:!0,streaming:!1}},process:t=>{try{var r;try{let i,n,a=(r=t.groups,i=new Set,n=t=>{if("string"==typeof t)return i.add(t),!0;if(Array.isArray(t)){let[r,i]=t;return"properties"!==r&&("get"!==r&&"has"!==r||"string"==typeof i)&&t.every(n)}return!t||"object"!=typeof t||Object.values(t).every(n)},r.every(t=>n(t.filter))?i:null);return hm(t,function(t,r,i){let n=null;try{n=function(t,r,i=null){if("local"!==(r.coordinates||"local"))return null;let n=[],a=[],o=[],s=[],l=new ht(new Uint8Array(t));if(t.byteLength>0){let t=function(t){let r=Object.create(null),i=t.bytes.length;for(;t.pos<i;){let i=t.varint(),n=i>>3,a=7&i;if(3===n){if(2!==a)throw new d9(`A tile field 3 has the wire type ${a}`);let i=t.end(),n=function(t,r){let i={name:"",extent:4096,keys:[],values:[],features:[]};for(;t.pos<r;){let r=t.varint(),n=r>>3,a=7&r;if(15===n&&0===a)t.varint();else if(1===n&&2===a)i.name=t.string();else if(5===n&&0===a)i.extent=t.varint();else if(2===n&&2===a)i.features.push(t.pos),t.skip(2);else if(3===n&&2===a)i.keys.push(t.string());else if(4===n&&2===a)i.values.push(function(t){let r=t.end(),i=null;for(;t.pos<r;){let r=t.varint()>>3;if(1===r)i=t.string();else if(2===r)i=t.float();else if(3===r)i=t.double();else if(4===r)i=t.varint(!0);else if(5===r)i=t.varint();else if(6===r)i=t.svarint();else if(7===r)i=!!t.varint();else throw new d9(`A value has the field ${r}`)}return i}(t));else if(15===n||1===n||5===n||2===n||3===n||4===n)throw new d9(`A layer field ${n} has the wire type ${a}`);else t.skip(a)}return i}(t,i);n.features.length>0&&(r[n.name]=n)}else t.skip(a)}if(t.pos>i)throw new d9("A field ends after the tile");return r}(l);for(let u of Array.isArray(r.layers)?r.layers:Object.keys(t)){let p=t[u];if(!p)continue;let c=i?Uint8Array.from(p.keys,t=>+!!i.has(t)):null;for(let t of p.features){let i={type:0,id:null,properties:{},tags:-1};if(a.push(function(t,r,i,n,a){t.pos=n;let o=t.end(),s=-1;for(;t.pos<o;){let n=t.varint(),o=n>>3,c=7&n;if(1===o&&0===c)a.id=t.varint();else if(2===o&&2===c){a.tags=-1===a.tags?t.pos:-2;let n=t.end();for(;t.pos<n;){var l,u,p;let n=t.varint(),o=t.varint();if(n>=r.keys.length||o>=r.values.length)throw new d9("A feature tag is out of range");(null===i||1===i[n])&&(l=a.properties,u=r.keys[n],p=r.values[o],"__proto__"===u?Object.defineProperty(l,u,{value:p,enumerable:!0,configurable:!0,writable:!0}):l[u]=p)}}else if(3===o&&0===c)a.type=t.varint();else if(4===o&&2===c)s=t.pos,t.skip(2);else if(o>=1&&o<=4)throw new d9(`A feature field ${o} has the wire type ${c}`);else t.skip(c)}return s}(l,p,c,t,i)),o.push(i.tags),1!==i.type&&2!==i.type&&3!==i.type)throw new d9(`A feature has the type ${i.type}`);let f={type:i.type,properties:i.properties,index:n.length};null!==i.id&&(f.id=i.id),r.layerProperty&&(f.properties[r.layerProperty]=u),r.sourceLayer&&(f.sourceLayer=u),n.push(f),s.push(p)}}}let u=new hi(r.layerProperty);return{features:n,getGeometry:t=>(function(t,r,i,n){let a,o;if(r<0)throw new d9("A feature has no geometry");let s=function(t,r){let i;t.pos=r;let n=t.end(),a=1,o=0,s=0,l=0,u=[];for(;t.pos<n;){if(o<=0){let r=t.varint();a=7&r,o=r>>3}if(o--,1===a||2===a)s+=t.svarint(),l+=t.svarint(),1===a&&(i&&u.push(i),i=[]),i&&i.push([s,l]);else if(7===a)i&&i.push(i[0].slice());else throw new d9(`unknown command ${a}`)}return i&&u.push(i),u}(t,r);if(1===i){if(0===s.length)throw new d9("A point feature has no positions");let t=s.map(t=>t[0]);hr(t,n),a=t,o="Point"}else if(2===i){for(let t of s)hr(t,n);a=s,o="LineString"}else{let t=function(t){let r,i;if(t.length<=1)return[t];let n=[];for(let a of t){let t=function(t){let r=0;for(let i=0,n=t.length-1;i<t.length;n=i++){let a=t[i],o=t[n];r+=(o[0]-a[0])*(a[1]+o[1])}return r}(a);0!==t&&(void 0===i&&(i=t<0),i===t<0?(r&&n.push(r),r=[a]):r&&r.push(a))}return r&&n.push(r),n}(s);for(let r of t)for(let t of r)hr(t,n);a=t,o="Polygon"}return 1===a.length?{type:o,coordinates:a[0]}:{type:`Multi${o}`,coordinates:a}})(l,a[t],n[t].type,s[t].extent),writeGeometry:(t,r,i)=>(function(t,r,i,n,a,o){if(r<0)throw new d9("A feature has no geometry");let s=function(t,r){hn.count=0,hn.length=0,t.pos=r;let i=t.end(),n=1,a=0,o=0,s=0;for(;t.pos<i;){if(a<=0){let r=t.varint();n=7&r,a=r>>3}if(a--,1===n||2===n)o+=t.svarint(),s+=t.svarint(),1===n&&hn.addLine(),hn.count>0&&hn.addPosition(o,s);else if(7===n){if(hn.count>0){let t=2*hn.starts[hn.count-1];hn.addPosition(hn.positions[t],hn.positions[t+1])}}else throw new d9(`unknown command ${n}`)}return hn.starts[hn.count]=hn.length,hn}(t,r);if(1===i){if(0===s.count)throw new d9("A point feature has no positions");s.count>1&&a.push(s.count);for(let t=0;t<s.count;t++)ha(s,s.starts[t],n,o);return+(1!==s.count)}if(2===i){1!==s.count&&a.push(s.count);for(let t=0;t<s.count;t++)ho(s,t,n,a,o);return 1===s.count?2:3}let l=function(t){let r,i;if(t.count<=1)return[1===t.count?[0]:[]];let n=[];for(let a=0;a<t.count;a++){let o=function(t,r){let{positions:i}=t,n=t.starts[r],a=t.starts[r+1],o=0;for(let t=n,r=a-1;t<a;r=t++)o+=(i[2*r]-i[2*t])*(i[2*t+1]+i[2*r+1]);return o}(t,a);0!==o&&(void 0===i&&(i=o<0),i===o<0?(r&&n.push(r),r=[a]):r&&r.push(a))}return r&&n.push(r),n}(s);if(1===l.length)return hs(s,l[0],n,a,o),4;for(let t of(a.push(l.length),l))hs(s,t,n,a,o);return 5})(l,a[t],n[t].type,s[t].extent,r,i),writeProperties:(t,r)=>u.write(l,s[t],o[t],r),getTables:()=>({keys:u.keys,values:u.values})}}(t,r,i)}catch{}if(n){let{features:t,getGeometry:r,writeGeometry:i,writeProperties:a,getTables:o}=n,s=t=>(...r)=>{try{return t(...r)}catch(t){throw t instanceof d9?t:new d9(String(t))}};return{features:t,getGeometry:s(r),writeGeometry:s(i),writeProperties:s(a),getTables:o,decoded:!1}}return hg(dY(t,r))}(t.bytes,t.mvt,a))}catch(r){if(!(r instanceof d9))throw r;return hm(t,hg(dY(t.bytes,t.mvt)))}}catch(t){return{error:t instanceof Error?t.message:String(t)}}}},hv=class{failed=!1;count=Math.min(4,Math.max(2,("u">typeof navigator&&navigator.hardwareConcurrency||0)-2));runner=new lP.u({maxConcurrency:this.count});idle;waiting=new Map;constructor(t){this.idle=Array.from({length:this.count},()=>this.runner.initializeTask(t,{},{execution:"worker"}).catch(()=>(this.fail(),null)))}fail(){this.failed||(this.failed=!0,this.runner.terminate().catch(()=>{}))}release(t){let r=null,i=1/0;for(let[t,n]of this.waiting){let a=n();(null===r||a<i)&&(r=t,i=a)}r?(this.waiting.delete(r),r(t)):this.idle.push(t)}run(t,r,i=()=>0){return new Promise(n=>{let a=i=>{this.process(i,t,r).then(n,()=>n(null)).finally(()=>{r?.removeEventListener("abort",o),this.release(i)})},o=()=>{this.waiting.delete(a),n(null)};r?.addEventListener("abort",o,{once:!0});let s=this.idle.shift();s?a(s):this.waiting.set(a,i)})}async process(t,r,i){let n,a=await t;if(!a||this.failed||i?.aborted)return null;let o=r();try{n=await a.runTask(o,{inputOwnership:"transfer",outputOwnership:"transfer"})}catch{return this.fail(),null}return i?.aborted?null:n}};async function hb(t,r,i,n,a,o){let s=await t.run(()=>{let t=fQ(r);return i&&(t.projection=i,n.length>0&&(t.paths=function(t){let r=0;for(let i of t)r+=i.length;let i=new Float64Array(3*r),n=new Uint32Array(t.length+1),a=0;return t.forEach((t,r)=>{for(let r of t)i[a++]=r?.[0]||0,i[a++]=r?.[1]||0,i[a++]=r?.[2]||0;n[r+1]=a/3}),{positions:i,pathStarts:n}}(n))),t},a,o);if(s&&"triangles"in s){var l;f3(r,s.triangles),s.paths&&(l=s.paths,n.forEach((t,r)=>{dV.set(t,{paths:l,index:r})}))}}var hx=new Map;function hw(t){if("u"<typeof Worker)return null;let r=hx.get(t);if(void 0===r){try{r=new hv(t)}catch{r=null}hx.set(t,r)}return r?.failed?null:r}function h_(){let t=hw(hy);return t&&{run:(r,i,n)=>t.run(r,i,n)}}async function hS(t,r,i=null,n,a,o){if(a?.aborted||!Array.isArray(t))return;let s=hw(i?dq:dZ);if(!s)return;let l=function(t,r){let i=[];for(let n of t)(!r||r.has(n?.properties?.layerName))&&i.push(...fX(n));return i}(t,r),u=i&&void 0!==n?function(t,r){let i=[],n=t=>{Array.isArray(t)&&t.every(t=>Array.isArray(t))&&i.push(t)};for(let i of t){if(r&&!r.has(i?.properties?.layerName))continue;let{type:t,coordinates:a}=i?.geometry??{};if(Array.isArray(a)){if("LineString"===t)n(a);else if("MultiLineString"===t||"Polygon"===t)a.forEach(n);else if("MultiPolygon"===t)for(let t of a)Array.isArray(t)&&t.forEach(n)}}return i}(t,n):[];(l.length>0||u.length>0)&&await hb(s,l,i,u,a,o)}var hP="tangram-tile-bytes",{preload:hL,serializeWorkerResult:hT,deserializeWorkerResult:hM,workerSourceNode:hA,...hz}=lh.h,hC={...hz,name:"Mapbox Vector Tile (bytes for the tile worker)",worker:!1,parse:async(t,r)=>({shape:hP,bytes:t,options:r||{}})};function hk(t,r){let i=new d5,n=new Map;for(let a of t){if(r&&!function(t,r){let i=Math.min(...r),n=Math.max(...r)+1;return(t.minzoom??0)<n&&(t.maxzoom??1/0)>i}(a,r))continue;let t=i.getSnapshot(a),o=d2(a,t);if(void 0===o)continue;let s=n.get(o);if(!s){if(s={key:o,fill:!1},void 0!==a["source-layer"]&&(s.sourceLayer=a["source-layer"]),void 0!==a.filter){s.filter=JSON.parse(t);let r=c3(a.filter);r&&(s.globalState=JSON.parse(JSON.stringify(r)))}n.set(o,s)}s.fill||="fill"===a.type}return[...n.values()]}var hO=Number.MAX_VALUE,hE=!1;async function hI(t,r,i,n,{viewZoom:a,sourceMaxZoom:o}={}){let s=t.options.mvt||{},l=t.bytes.byteLength>0&&function(t){try{return structuredClone(t),!0}catch(t){return hE||(hE=!0,Q.A.warn(`[BasemapLayer] The MVT loader options cannot go to a worker; such tiles are decoded on the main thread (${String(t)})`)()),!1}}(s)?h_():null;if(l){let u=s.tileIndex?.z??0,p=void 0===o||u>=o,c=function(t,r,i=!1){if(void 0!==r&&Number.isFinite(r)){let t=dr(r),n=Math.max(0,t-2);return Array.from({length:t+(i?1:3)-n+1},(t,r)=>n+r)}return[t,t+1,t+2]}(u,a,p),f=hk(r(),c),d=await l.run(()=>({bytes:t.bytes.slice(0),mvt:s,groups:f,zooms:c}),i,n);if(i?.aborted)return null;if(d&&!("error"in d)){let i=async(i,n,a)=>{let o=hk(r(),i).filter(t=>!n.has(t.key)),l=o.length>0?await h_()?.run(()=>({bytes:t.bytes.slice(0),mvt:s,groups:o,zooms:i}),a,()=>hO):null;return!l||"error"in l?null:l};return new dX(t.bytes,s,d,{loadZooms:p?i:null,maxZoom:c[c.length-1]})}}let u=await (0,iT.q)(t.bytes,lh.h,t.options);return u?.shape==="geojson-table"?u.features:u}var hF=()=>performance.now(),hR={opacity:1,mix:0},hD=dc({name:"rasterFade",fs:`uniform sampler2D rasterFadeParentTexture;

layout(std140) uniform rasterFadeUniforms {
  vec2 parentTopLeft;
  float parentScale;
  float parentMix;
  float opacity;
} rasterFade;
`,uniformTypes:{parentTopLeft:"vec2<f32>",parentScale:"f32",parentMix:"f32",opacity:"f32"},inject:{"fs:DECKGL_FILTER_COLOR":{order:-1,injection:`
  if (rasterFade.parentMix > 0.0) {
    vec4 rasterFade_parent = texture(
      rasterFadeParentTexture,
      rasterFade.parentTopLeft + geometry.uv * rasterFade.parentScale
    );
    color = mix(color, vec4(rasterFade_parent.rgb, rasterFade_parent.a * layer.opacity), rasterFade.parentMix);
  }
  color.a *= rasterFade.opacity;
`}}}),hj={...hD,module:{...hD.module,name:"rasterFade",source:`
struct RasterFadeUniforms {
  parentTopLeft: vec2<f32>,
  parentScale: f32,
  parentMix: f32,
  opacity: f32,
};
@group(0) @binding(auto) var<uniform> rasterFade: RasterFadeUniforms;
@group(0) @binding(auto) var rasterFadeParentTexture: texture_2d<f32>;
@group(0) @binding(auto) var rasterFadeParentTextureSampler: sampler;
`},injections:[{stage:"fragment",target:"DECKGL_FILTER_COLOR",order:-1,wgsl:`
  if (rasterFade.parentMix > 0.0) {
    let parentColor = textureSample(
      rasterFadeParentTexture, rasterFadeParentTextureSampler,
      rasterFade.parentTopLeft + geometry.uv * rasterFade.parentScale
    );
    *color = mix(*color, vec4<f32>(parentColor.rgb, parentColor.a * layer.opacity), rasterFade.parentMix);
  }
  (*color).a *= rasterFade.opacity;
`}]},h$=class extends lS.A{static extensionName="RasterFadeExtension";static defaultProps={rasterFadeDuration:0,rasterFadeClock:{type:"function",value:hF},rasterFade:{type:"object",value:null},rasterFadeParentImage:{type:"image",value:null,async:!0}};getShaders(){return{plugins:["webgpu"===this.context.device.type?hj:hD]}}draw(){let{rasterFade:t,rasterFadeDuration:r=0,rasterFadeParentImage:i,image:n}=this.props,a=this.props.rasterFadeClock||hF,o=t?.parent&&i?t.parent:null,s=t?function(t,r,i){if(!(r>0))return hR;let n=Math.min(1,Math.max(0,t/r));return i?{opacity:1,mix:1-n}:{opacity:n,mix:0}}(a()-t.start,r,!!o):hR;this.setShaderModuleProps({rasterFade:{parentTopLeft:o?.topLeft??[0,0],parentScale:o?.scale??1,parentMix:s.mix,opacity:s.opacity,rasterFadeParentTexture:o?i:n}});let l=s.opacity===hR.opacity&&s.mix===hR.mix;this.state.rasterFadeDrawnFadedIn=l,l?o&&r>0&&this.parent?.setNeedsUpdate():this.setNeedsRedraw()}},hN=new Set(["opacity","hidden","updateTriggers"]);function hB(t){if(Array.isArray(t))return!0;if(!t||"object"!=typeof t)return!1;let r=Object.getPrototypeOf(t);return r===Object.prototype||null===r}var hG=class extends p3{static layerName="RasterFadeTileLayer";static defaultProps={...p3.defaultProps,rasterFadeDuration:0,rasterFadeClock:{type:"function",value:hF}};getReleasedParentImage(){return this.state.releasedParentImage||=this.context.device.createTexture({id:`${this.id}-released-parent-image`,width:1,height:1}),this.state.releasedParentImage}finalizeState(){super.finalizeState(),this.state?.releasedParentImage?.destroy(),this.state&&(this.state.releasedParentImage=void 0)}fades(){return this.props.rasterFadeDuration>0}updateState(t){let{props:r,oldProps:i,changeFlags:n}=t;if(n.propsChanged&&!n.dataChanged&&!n.updateTriggersChanged&&function(t,r,i){for(let n of new Set([...Object.keys(t),...Object.keys(r)])){if(i.has(n))continue;let a=t[n],o=r[n];if(a!==o&&"function"!=typeof a&&(!hB(a)||!hB(o)||JSON.stringify(a)!==JSON.stringify(o)))return!1}return!0}(r,i,hN)){r.hidden!==i.hidden&&this.state.tileset?.setOptions(this._getTilesetOptions()),super.updateState({...t,changeFlags:{...n,propsChanged:!1,propsOrDataChanged:!1}});return}super.updateState(t)}getSubLayerPropsByTile(t){if(!t.content)return null;let r=this.fades()?this.getTileFade(t):null,{opacity:i}=this.props;this.state.tileSubLayerProps||=new WeakMap;let n=this.state.tileSubLayerProps.get(t);if(n&&n.fade===r&&n.opacity===i)return n.props;let a=r?{...r,opacity:i}:{opacity:i};return this.state.tileSubLayerProps.set(t,{fade:r,opacity:i,props:a}),a}getTileFade(t){this.state.tileFades||=new WeakMap;let r=this.state.tileFades.get(t);if(r)r.rasterFade.parent&&this.props.rasterFadeClock()-r.rasterFade.start>=this.props.rasterFadeDuration&&(r={rasterFade:{start:r.rasterFade.start,parent:null},rasterFadeParentImage:this.getReleasedParentImage()},this.state.tileFades.set(t,r));else{var i,n;let a,o=function(t){let{z:r}=t.index;for(let i=t.parent;i&&!(r-i.index.z>5);i=i.parent)if(i.isLoaded&&i.content)return i;return null}(t);r={rasterFade:{start:this.props.rasterFadeClock(),parent:o?(i=t.index,n=o.index,a=2**(n.z-i.z),{topLeft:[i.x*a%1,i.y*a%1],scale:a}):null},rasterFadeParentImage:o?o.content:null},this.state.tileFades.set(t,r)}return r}get isLoaded(){return!!super.isLoaded&&(!this.fades()||(this.state.tileset?.selectedTiles||[]).every(t=>{let r=t.layers;return!this.state.tileFades?.has(t)||!!(r?.length&&r.every(t=>t.state?.rasterFadeDrawnFadedIn===!0))}))}};function hW(t){let r=t+1,i=new Float64Array(r*r*2),n=new Uint32Array(t*t*6),a=0;for(let o=0;o<r;o++)for(let s=0;s<r;s++){let l=o*r+s;i[2*l]=o/t,i[2*l+1]=s/t,o>0&&s>0&&(n[a++]=l-r,n[a++]=l-r-1,n[a++]=l-1,n[a++]=l-r,n[a++]=l-1,n[a++]=l)}return{positions:i,indices:n}}var hU={vertexCount:0,positions:new Float64Array(0),projectedPositions:new Float64Array(0),indices:new Uint32Array(0),texCoords:new Float32Array(0)},hH=class extends lZ.A{static layerName="ProjectedBitmapLayer";_createMesh(){let{bounds:t}=this.props,r=this.usePositionTransforms().transform;if(!r||!pu(this.context.viewport)||!(Array.isArray(t)&&4===t.length&&t.every(Number.isFinite)))return super._createMesh();let{crs:i}=this.context.viewport,n=i?.converter?.WGS84?.normalize;return function(t,r,i=512,n){let[a,o]=pc([t[0],t[1]]),[s,l]=pc([t[2],t[3]]),[u,p,c,f]=function(t,r){if(!r)return[0,0,1,1];let[i,n]=pc([t[0],t[1]]),[a,o]=pc([t[2],t[3]]),[s,l]=pc([r[0],r[1]]),[u,p]=pc([r[2],r[3]]),c=t=>Math.max(0,Math.min(1,t));return[c((s-i)/(a-i)),c((l-n)/(o-n)),c((u-i)/(a-i)),c((p-n)/(o-n))]}(t,n);if(!(c>u&&f>p))return hU;let d=(t,r)=>[u+t*(c-u),p+r*(f-p)],h=(t,r)=>{let[i,n]=d(t,r);return pf([a+i*(s-a),o+n*(l-o)])},g=t=>{let i=r([...h(t[0],t[1]),0]);return[i[0],i[1],i[2]??0]},m=t=>{try{return g(t)}catch{return[NaN,NaN,0]}},y=m([0,0]),v=m([1,1]),b=m([0,1]),x=m([1,0]),w=(Math.hypot(v[0]-y[0],v[1]-y[1])+Math.hypot(x[0]-b[0],x[1]-b[1]))/2/(i*Math.SQRT2)*.5,_=null,S=null,P=null;if(Number.isFinite(w)&&w>0)try{let t=(0,lq.T)(hW(4),{size:2,targetSize:3,tolerance:w,transform:g});_=t.sourcePositions,S=t.positions,P=t.indices}catch{}if(!_||!S||!P){let t=hW(16),r=new Float64Array(t.positions.length/2*3);for(let i=0;i<t.positions.length/2;i++)r.set(m(t.positions.subarray(2*i,2*i+2)),3*i);_=t.positions,S=r,P=t.indices}let L=_.length/2,T=new Float64Array(3*L),M=new Float32Array(2*L);for(let t=0;t<L;t++){let r=_[2*t],i=_[2*t+1];T.set(h(r,i),3*t);let[n,a]=d(r,i);M[2*t]=n,M[2*t+1]=1-a}return{vertexCount:P.length,positions:T,projectedPositions:Float64Array.from(S),indices:P,texCoords:M}}(t,t=>r.call(this,t),512,n?function(t,r){let i;if(!(t[2]-t[0]<360))return null;try{i=[[t[0],t[1]],[t[2],t[1]],[t[2],t[3]],[t[0],t[3]]].map(([t,i])=>r([t,i,0]))}catch{return null}let[n,a,o,s]=[i[0][0],i[0][1],i[2][0],i[2][1]];return[n,a,o,s].every(Number.isFinite)&&n<=o&&a<=s&&i[1][0]===o&&i[1][1]===a&&i[3][0]===n&&i[3][1]===s?[n,a,o,s]:null}(t,n):null)}};function hV(t){return Array.isArray(t)&&2===t.length&&t.every(Number.isFinite)&&540>=Math.abs(t[0])&&85.051129>=Math.abs(t[1])}function hZ(t){let{coordinates:r}=t;return Array.isArray(r)&&4===r.length&&r.every(hV)?r.map(([t,r])=>[t,r]):null}function hq(t){return t?.type==="image"&&"string"==typeof t.url&&t.url.length>0&&null!==hZ(t)}var hK=[0,0,1];function hJ(t){return t.map(t=>pc(t))}function hY([t,r,i,n]){let a=1e-9*Math.hypot(i[0]-t[0],i[1]-t[1]);return Math.abs(t[0]+i[0]-r[0]-n[0])<=a&&Math.abs(t[1]+i[1]-r[1]-n[1])<=a}var hX=class extends lZ.A{static layerName="ImageQuadLayer";_createMesh(){return function(t,r=0){let i=hJ(t),n=function(t){let r=hJ(t);if(hY(r))return hK;let[i,n,a,o]=r,s=i[0]-n[0]+a[0]-o[0],l=i[1]-n[1]+a[1]-o[1],u=n[0]-a[0],p=n[1]-a[1],c=o[0]-a[0],f=o[1]-a[1],d=u*f-c*p,h=(s*f-c*l)/d,g=(u*l-s*p)/d,m=[1,1+h,1+h+g,1+g],y=Math.max(...m)/Math.min(...m),v=Math.max(0,(1-4/y)/(1-4/512));return!(y>=1&&y<=512)||v>=1?hK:[h,g,v]}(t),a=function(t,r=0){let i=hY(hJ(t))?1:32;if(r>0){let n=t.map(t=>t[0]),a=t.map(t=>t[1]);i=Math.max(i,Math.ceil(Math.max(Math.max(...n)-Math.min(...n),Math.max(...a)-Math.min(...a))/r))}return Math.min(i,256)}(t,r),o=a+1,s=new Float64Array(o*o*3),l=new Float32Array(o*o*2),u=new Uint32Array(a*a*6),p=0;for(let t=0;t<o;t++)for(let r=0;r<o;r++){let c=t*o+r,f=r/a,d=t/a;if(s.set(pf(function([t,r,i,n],[a,o,s],l,u){let p=[0,0],c=a*l+o*u+1;for(let f=0;f<2;f++){let d=t[f]+(r[f]-t[f])*l,h=d+(n[f]+(i[f]-n[f])*l-d)*u,g=((r[f]-t[f]+a*r[f])*l+(n[f]-t[f]+o*n[f])*u+t[f])/c;p[f]=g+(h-g)*s}return p}(i,n,f,d)),3*c),l[2*c]=f,l[2*c+1]=d,t>0&&r>0){let t=c-1,r=c-o,i=c-o-1;u.set([r,i,t,r,t,c],p),p+=6}}return{vertexCount:u.length,positions:s,indices:u,texCoords:l}}(this.props.corners,this.getSubdivisionStep())}},hQ={image:"",corners:{type:"array",value:[[0,0],[0,0],[0,0],[0,0]],compare:!0},textureParameters:{type:"object",value:null,compare:!0},loadOptions:{type:"object",value:null,compare:!0}},h0=class extends S.A{static layerName="ImageSourceLayer";static defaultProps=hQ;renderLayers(){let{image:t,corners:r,textureParameters:i,loadOptions:n}=this.props,a=this.getSubLayerProps({id:"image"}),o=a.rasterColorBlendParameters;return new hX({...a,id:i?`${a.id}-filtered`:a.id,...n?{loadOptions:n}:{},image:t,corners:r,bounds:function([t,r,i,n]){return[n,t,r,i]}(r),textureParameters:i,parameters:o?{...a.parameters,...o}:a.parameters})}},h1=1e5/6371e3,h2=`layout(std140) uniform basemapSkyUniforms {
  mat4 inverseProjection;
  vec4 skyColor;
  vec4 horizonColor;
  vec4 globe;
  vec4 sun;
  vec4 screen;
  vec4 ground;
  vec4 options;
  vec4 globeColor;
} basemapSky;
`,h3={name:"basemapSky",source:`struct BasemapSkyUniforms {
  inverseProjection: mat4x4<f32>,
  skyColor: vec4<f32>,
  horizonColor: vec4<f32>,
  globe: vec4<f32>,
  sun: vec4<f32>,
  screen: vec4<f32>,
  ground: vec4<f32>,
  options: vec4<f32>,
  globeColor: vec4<f32>,
};

@group(0) @binding(auto) var<uniform> basemapSky: BasemapSkyUniforms;
`,vs:h2,fs:h2,uniformTypes:{inverseProjection:"mat4x4<f32>",skyColor:"vec4<f32>",horizonColor:"vec4<f32>",globe:"vec4<f32>",sun:"vec4<f32>",screen:"vec4<f32>",ground:"vec4<f32>",options:"vec4<f32>",globeColor:"vec4<f32>"}},h4=`#version 300 es
#define SHADER_NAME basemap-sky-vertex-shader

in vec2 positions;
out vec2 vClip;
out vec3 vRay;

void main(void) {
  vClip = positions;
  // The ray of the pixel in view space: through its point on the near plane.
  vec4 near = basemapSky.inverseProjection * vec4(positions, -1.0, 1.0);
  vRay = near.xyz / near.w;
  gl_Position = vec4(positions, 0.0, 1.0);
}
`,h5=`#version 300 es
#define SHADER_NAME basemap-sky-fragment-shader

precision highp float;

in vec2 vClip;
in vec3 vRay;
out vec4 fragColor;

const float ATMOSPHERE_HEIGHT = ${h1};
const float PI = 3.141592653589793;
// Earth and the top of its atmosphere, in meters.
const float PLANET_RADIUS = 6371e3;
const float AIR_RADIUS = 6471e3;
const vec3 RAYLEIGH = vec3(5.5e-6, 13.0e-6, 22.4e-6);
const float MIE = 21e-6;
const float RAYLEIGH_HEIGHT = 8e3;
const float MIE_HEIGHT = 1.2e3;
const float MIE_ANISOTROPY = 0.758;
const float SUN_INTENSITY = 22.0;
const int VIEW_SAMPLES = 5;
const int SUN_SAMPLES = 3;

// The sky color at blend pixels above the horizon line, premultiplied.
vec4 skyGradient(float blend) {
  float band = basemapSky.screen.w;
  if (blend < band) {
    float t = 1.0 - blend / band;
    return mix(basemapSky.skyColor, basemapSky.horizonColor, t * t);
  }
  return basemapSky.skyColor;
}

// The distances along a ray from origin to where it enters and leaves a sphere at the origin.
// The first is larger than the second when the ray misses the sphere.
vec2 sphereDistances(vec3 origin, vec3 direction, float radius) {
  float b = dot(origin, direction);
  float c = dot(origin, origin) - radius * radius;
  float discriminant = b * b - c;
  if (discriminant < 0.0) {
    return vec2(1e9, -1e9);
  }
  float root = sqrt(discriminant);
  return vec2(-b - root, -b + root);
}

// Single scattering of sunlight along the ray, in the units of Earth. Returns the scattered color
// and the share of the light behind that goes through.
vec4 scatter(vec3 origin, vec3 direction, vec3 sun) {
  vec2 air = sphereDistances(origin, direction, AIR_RADIUS);
  if (air.x > air.y) {
    return vec4(0.0, 0.0, 0.0, 1.0);
  }
  float start = max(air.x, 0.0);
  float end = air.y;
  vec2 ground = sphereDistances(origin, direction, PLANET_RADIUS);
  if (ground.x <= ground.y && ground.x > 0.0) {
    end = min(end, ground.x);
  }
  float stepLength = (end - start) / float(VIEW_SAMPLES);

  float cosine = dot(direction, sun);
  float rayleighPhase = 3.0 / (16.0 * PI) * (1.0 + cosine * cosine);
  float g2 = MIE_ANISOTROPY * MIE_ANISOTROPY;
  float miePhase = 3.0 / (8.0 * PI) * ((1.0 - g2) * (1.0 + cosine * cosine)) /
    (pow(1.0 + g2 - 2.0 * cosine * MIE_ANISOTROPY, 1.5) * (2.0 + g2));

  vec3 rayleighSum = vec3(0.0);
  vec3 mieSum = vec3(0.0);
  float rayleighDepth = 0.0;
  float mieDepth = 0.0;
  for (int i = 0; i < VIEW_SAMPLES; i++) {
    vec3 point = origin + direction * (start + stepLength * (float(i) + 0.5));
    float altitude = length(point) - PLANET_RADIUS;
    float rayleighStep = exp(-altitude / RAYLEIGH_HEIGHT) * stepLength;
    float mieStep = exp(-altitude / MIE_HEIGHT) * stepLength;
    rayleighDepth += rayleighStep;
    mieDepth += mieStep;

    float sunStep = sphereDistances(point, sun, AIR_RADIUS).y / float(SUN_SAMPLES);
    float sunRayleighDepth = 0.0;
    float sunMieDepth = 0.0;
    for (int j = 0; j < SUN_SAMPLES; j++) {
      vec3 sunPoint = point + sun * (sunStep * (float(j) + 0.5));
      float sunAltitude = length(sunPoint) - PLANET_RADIUS;
      sunRayleighDepth += exp(-sunAltitude / RAYLEIGH_HEIGHT) * sunStep;
      sunMieDepth += exp(-sunAltitude / MIE_HEIGHT) * sunStep;
    }
    vec3 attenuation = exp(
      -(MIE * (mieDepth + sunMieDepth) + RAYLEIGH * (rayleighDepth + sunRayleighDepth))
    );
    rayleighSum += rayleighStep * attenuation;
    mieSum += mieStep * attenuation;
  }
  // One gray transmittance for the whole spectrum.
  float transmittance = exp(-(length(RAYLEIGH) * length(rayleighSum) + MIE * length(mieSum)));
  vec3 color = SUN_INTENSITY * (rayleighPhase * RAYLEIGH * rayleighSum + miePhase * MIE * mieSum);
  return vec4(color, transmittance);
}

void main(void) {
  float mode = basemapSky.options.x;
  vec3 ray = normalize(vRay);

  if (mode < 0.5) {
    // A map: the sky above MapLibre GL JS's horizon line.
    float y = (vClip.y * 0.5 + 0.5) * basemapSky.screen.x;
    float blend = y - basemapSky.screen.z;
    if (blend > 0.0) {
      fragColor = skyGradient(blend);
      return;
    }
    // Below the line, deck.gl's far plane can end the ground before MapLibre's does. The gap
    // takes the color of the horizon, where the sky meets it.
    float facing = dot(basemapSky.ground.xyz, ray);
    float groundDistance = facing < 0.0 ? basemapSky.ground.w / facing : -1.0;
    if (groundDistance <= 0.0 || -ray.z * groundDistance > basemapSky.options.y) {
      fragColor = basemapSky.horizonColor;
      return;
    }
    discard;
  }

  vec3 center = basemapSky.globe.xyz;
  float radius = basemapSky.globe.w;
  float centerDistance = length(center);

  if (mode < 1.5) {
    // A globe: the sky around it, which fades out as the camera leaves the atmosphere.
    float angle = acos(clamp(dot(ray, center) / centerDistance, -1.0, 1.0));
    float horizonAngle = asin(min(radius / centerDistance, 1.0));
    // The ray meets the globe: its ground, up to the limb that the flat patches do not reach.
    if (angle < horizonAngle && basemapSky.globeColor.a > 0.0) {
      fragColor = basemapSky.globeColor;
      return;
    }
    float blend = (angle - horizonAngle) * basemapSky.screen.y + 1.0;
    if (blend <= 0.0) {
      discard;
    }
    float closest = max(dot(ray, center), 0.0);
    float lowest = sqrt(max(centerDistance * centerDistance - closest * closest, 0.0)) - radius;
    float airHeight = radius * ATMOSPHERE_HEIGHT;
    float inside = 1.0 - smoothstep(airHeight, 10.0 * airHeight, centerDistance - radius);
    float through = 1.0 - smoothstep(0.0, airHeight, lowest);
    fragColor = skyGradient(blend) * inside * through * (1.0 - basemapSky.sun.w);
    return;
  }

  // The atmosphere: the camera and the globe scaled to the size of Earth.
  vec3 origin = -center * (PLANET_RADIUS / radius);
  vec4 light = scatter(origin, ray, normalize(basemapSky.sun.xyz));
  vec3 color = pow(1.0 - exp(-light.rgb), vec3(1.0 / 2.2));
  float transmittance = pow(light.a, 1.0 / 2.2);
  fragColor = vec4(color, 1.0 - transmittance) * basemapSky.sun.w;
}
`,h6=`const ATMOSPHERE_HEIGHT: f32 = ${h1};
const PI: f32 = 3.141592653589793;
const PLANET_RADIUS: f32 = 6371e3;
const AIR_RADIUS: f32 = 6471e3;
const RAYLEIGH: vec3<f32> = vec3<f32>(5.5e-6, 13.0e-6, 22.4e-6);
const MIE: f32 = 21e-6;
const RAYLEIGH_HEIGHT: f32 = 8e3;
const MIE_HEIGHT: f32 = 1.2e3;
const MIE_ANISOTROPY: f32 = 0.758;
const SUN_INTENSITY: f32 = 22.0;
const VIEW_SAMPLES: i32 = 5;
const SUN_SAMPLES: i32 = 3;

struct Attributes {
  @location(0) positions: vec2<f32>,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) clip: vec2<f32>,
  @location(1) ray: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var output: Varyings;
  output.clip = attributes.positions;
  let near = basemapSky.inverseProjection * vec4<f32>(attributes.positions, -1.0, 1.0);
  output.ray = near.xyz / near.w;
  output.position = vec4<f32>(attributes.positions, 0.0, 1.0);
  return output;
}

fn skyGradient(blend: f32) -> vec4<f32> {
  let band = basemapSky.screen.w;
  if (blend < band) {
    let t = 1.0 - blend / band;
    return mix(basemapSky.skyColor, basemapSky.horizonColor, t * t);
  }
  return basemapSky.skyColor;
}

fn sphereDistances(origin: vec3<f32>, direction: vec3<f32>, radius: f32) -> vec2<f32> {
  let b = dot(origin, direction);
  let c = dot(origin, origin) - radius * radius;
  let discriminant = b * b - c;
  if (discriminant < 0.0) {
    return vec2<f32>(1e9, -1e9);
  }
  let root = sqrt(discriminant);
  return vec2<f32>(-b - root, -b + root);
}

fn scatter(origin: vec3<f32>, direction: vec3<f32>, sun: vec3<f32>) -> vec4<f32> {
  let air = sphereDistances(origin, direction, AIR_RADIUS);
  if (air.x > air.y) {
    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
  }
  let start = max(air.x, 0.0);
  var end = air.y;
  let ground = sphereDistances(origin, direction, PLANET_RADIUS);
  if (ground.x <= ground.y && ground.x > 0.0) {
    end = min(end, ground.x);
  }
  let stepLength = (end - start) / f32(VIEW_SAMPLES);

  let cosine = dot(direction, sun);
  let rayleighPhase = 3.0 / (16.0 * PI) * (1.0 + cosine * cosine);
  let g2 = MIE_ANISOTROPY * MIE_ANISOTROPY;
  let miePhase = 3.0 / (8.0 * PI) * ((1.0 - g2) * (1.0 + cosine * cosine)) /
    (pow(1.0 + g2 - 2.0 * cosine * MIE_ANISOTROPY, 1.5) * (2.0 + g2));

  var rayleighSum = vec3<f32>(0.0);
  var mieSum = vec3<f32>(0.0);
  var rayleighDepth = 0.0;
  var mieDepth = 0.0;
  for (var i = 0; i < VIEW_SAMPLES; i++) {
    let point = origin + direction * (start + stepLength * (f32(i) + 0.5));
    let altitude = length(point) - PLANET_RADIUS;
    let rayleighStep = exp(-altitude / RAYLEIGH_HEIGHT) * stepLength;
    let mieStep = exp(-altitude / MIE_HEIGHT) * stepLength;
    rayleighDepth += rayleighStep;
    mieDepth += mieStep;

    let sunStep = sphereDistances(point, sun, AIR_RADIUS).y / f32(SUN_SAMPLES);
    var sunRayleighDepth = 0.0;
    var sunMieDepth = 0.0;
    for (var j = 0; j < SUN_SAMPLES; j++) {
      let sunPoint = point + sun * (sunStep * (f32(j) + 0.5));
      let sunAltitude = length(sunPoint) - PLANET_RADIUS;
      sunRayleighDepth += exp(-sunAltitude / RAYLEIGH_HEIGHT) * sunStep;
      sunMieDepth += exp(-sunAltitude / MIE_HEIGHT) * sunStep;
    }
    let attenuation = exp(
      -(MIE * (mieDepth + sunMieDepth) + RAYLEIGH * (rayleighDepth + sunRayleighDepth))
    );
    rayleighSum += rayleighStep * attenuation;
    mieSum += mieStep * attenuation;
  }
  let transmittance = exp(-(length(RAYLEIGH) * length(rayleighSum) + MIE * length(mieSum)));
  let color = SUN_INTENSITY * (rayleighPhase * RAYLEIGH * rayleighSum + miePhase * MIE * mieSum);
  return vec4<f32>(color, transmittance);
}

@fragment
fn fragmentMain(input: Varyings) -> @location(0) vec4<f32> {
  let mode = basemapSky.options.x;
  let ray = normalize(input.ray);

  if (mode < 0.5) {
    let y = (input.clip.y * 0.5 + 0.5) * basemapSky.screen.x;
    let blend = y - basemapSky.screen.z;
    if (blend > 0.0) {
      return skyGradient(blend);
    }
    let facing = dot(basemapSky.ground.xyz, ray);
    var groundDistance = -1.0;
    if (facing < 0.0) {
      groundDistance = basemapSky.ground.w / facing;
    }
    if (groundDistance <= 0.0 || -ray.z * groundDistance > basemapSky.options.y) {
      return basemapSky.horizonColor;
    }
    discard;
    return vec4<f32>(0.0);
  }

  let center = basemapSky.globe.xyz;
  let radius = basemapSky.globe.w;
  let centerDistance = length(center);

  if (mode < 1.5) {
    let angle = acos(clamp(dot(ray, center) / centerDistance, -1.0, 1.0));
    let horizonAngle = asin(min(radius / centerDistance, 1.0));
    if (angle < horizonAngle && basemapSky.globeColor.a > 0.0) {
      return basemapSky.globeColor;
    }
    let blend = (angle - horizonAngle) * basemapSky.screen.y + 1.0;
    if (blend <= 0.0) {
      discard;
      return vec4<f32>(0.0);
    }
    let closest = max(dot(ray, center), 0.0);
    let lowest = sqrt(max(centerDistance * centerDistance - closest * closest, 0.0)) - radius;
    let airHeight = radius * ATMOSPHERE_HEIGHT;
    let inside = 1.0 - smoothstep(airHeight, 10.0 * airHeight, centerDistance - radius);
    let through = 1.0 - smoothstep(0.0, airHeight, lowest);
    return skyGradient(blend) * inside * through * (1.0 - basemapSky.sun.w);
  }

  let origin = -center * (PLANET_RADIUS / radius);
  let light = scatter(origin, ray, normalize(basemapSky.sun.xyz));
  let color = pow(1.0 - exp(-light.rgb), vec3<f32>(1.0 / 2.2));
  let transmittance = pow(light.a, 1.0 / 2.2);
  return vec4<f32>(color, 1.0 - transmittance) * basemapSky.sun.w;
}
`,h8={blend:!0,blendColorOperation:"add",blendColorSrcFactor:"one",blendColorDstFactor:"one-minus-src-alpha",blendAlphaOperation:"add",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"one-minus-src-alpha",depthWriteEnabled:!1,depthCompare:"always",cullMode:"none"};function h9([t,r,i,n]){return[t/255*n,r/255*n,i/255*n,n]}function h7(t,[r,i,n],a){return[0,1,2].map(o=>t[o]*r+t[o+4]*i+t[o+8]*n+t[o+12]*a)}function ge([t,r,i]){return Math.hypot(t,r,i)}var gt=class extends iP.A{static layerName="BasemapSkyLayer";static defaultProps={pass:"sky",sky:{type:"object",value:null,compare:!0},zoom:0,light:{type:"object",value:null,compare:!0},globeColor:{type:"array",value:null,compare:!0}};initializeState(){this.state={model:new lb.K(this.context.device,{id:`${this.props.id}-sky`,source:h6,vs:h4,fs:h5,modules:[h3],geometry:new lK.V2({topology:"triangle-strip",attributes:{positions:{size:2,value:new Float32Array([-1,-1,1,-1,-1,1,1,1])}}}),parameters:h8})}}setShaderModuleProps(){}draw({shaderModuleProps:t}){let{model:r}=this.state;if(!r||!this.props.sky||t?.picking?.isActive)return;let{viewport:i}=this.context,{pass:n,light:a,globeColor:o}=this.props,s=dt(pm(i),this.props.zoom),l=function(t,{pass:r,sky:i,light:n,globeColor:a}){var o;let s,l,u=pl(t),{pitch:p}=t;if("atmosphere"===r?!u:!u&&!(t.isGeospatial&&Number.isFinite(p)))return null;let{projectionMatrix:c,viewMatrix:f,height:d}=t;if(-1!==c[11])return null;let h=d/2*c[5],g=c[14]/(c[10]+1),m={inverseProjection:new T.k(c).invert(),skyColor:h9(i["sky-color"]),horizonColor:h9(i["horizon-color"]),globe:[0,0,0,1],sun:[0,0,1,0],screen:[d,h,0,i["sky-horizon-blend"]*d/2],ground:[0,0,1,0],options:[0,g,0,0],globeColor:[0,0,0,0]};if(!u){let r=p*Math.PI/180,i=h*Math.min(.85*Math.tan(Math.PI/2-r),Math.tan(89.25*Math.PI/180-r));m.screen[2]=d/2*(1-c[9])+i;let n=h7(f,[0,0,1],0),a=ge(n),[o,s]=t.center,l=h7(f,[o,s,0],1),u=n.map(t=>t/a);return m.ground=[u[0],u[1],u[2],u[0]*l[0]+u[1]*l[1]+u[2]*l[2]],m}let y=h7(f,[0,0,0],1),{longitude:v,latitude:b}=t,x=h7(f,t.projectPosition([v,b,0]),1),w=ge([x[0]-y[0],x[1]-y[1],x[2]-y[2]]),_=i["atmosphere-blend"]*(o=ge(y)-w,(l=Math.min(Math.max((o-(s=w*h1))/(9*s),0),1))*l*(3-2*l));m.globe=[y[0],y[1],y[2],w],a&&(m.globeColor=h9([...a.slice(0,3),(a[3]??255)/255]));let[S,P,L]=function(t,r){let[i,n,a]=t.position,o=(n+90)*Math.PI/180,s=a*Math.PI/180,l=-i*Math.cos(o)*Math.sin(s),u=-i*Math.sin(o)*Math.sin(s),p=-i*Math.cos(s),c="map"===t.anchor?h7(r,[l,-p,u],0):[l,u,p],f=ge(c)||1;return c.map(t=>t/f)}(n,f);return(m.sun=[S,P,L,_],m.options[0]="atmosphere"===r?2:1,"atmosphere"===r&&0===_)?null:m}(i,{pass:n,sky:function(t,r){let i=t&&"object"==typeof t?t:{},n=fg.get(i);if(!n){for(let t of(n=new Map,fh)){let r=null;if(void 0!==i[t])try{r=iS(i[t],ee.sky[t])}catch(r){c1(`sky.${t}`,i[t],r)}n.set(t,r)}fg.set(i,n)}let a={};for(let t of fh){let i=ee.sky[t],o=()=>"color"===i.type?fe(e3.parse(i.default)):i.default,s=n.get(t),l=s?fr(s.evaluate({zoom:r})):o();l="color"===i.type?Array.isArray(l)&&4===l.length?l:o():Number.isFinite(l)?Math.min(Math.max(l,0),1):o(),a[t]=l}return a}(this.props.sky,s),light:a,globeColor:o});l&&(r.shaderInputs.setProps({basemapSky:l}),r.setParameters(h8),r.draw(this.context.renderPass))}},gr=()=>performance.now(),gi=class{lastZoom=0;lastFloorZoom=0;lastIntegerZoom=0;lastIntegerZoomTime=0;first=!0;update(t,r){let i=Math.floor(t);return this.first?(this.first=!1,this.lastIntegerZoom=i,this.lastIntegerZoomTime=0,this.lastZoom=t,this.lastFloorZoom=i,!0):(this.lastFloorZoom>i?(this.lastIntegerZoom=i+1,this.lastIntegerZoomTime=r):this.lastFloorZoom<i&&(this.lastIntegerZoom=i,this.lastIntegerZoomTime=r),t!==this.lastZoom&&(this.lastZoom=t,this.lastFloorZoom=i,!0))}},gn=new WeakMap;function ga(t){return"webgpu"!==t.context.device.type}var go=dc({name:"fillTranslate",dependencies:[lO.A],vs:`layout(std140) uniform fillTranslateUniforms {
  vec2 offset;
} fillTranslate;

vec4 fillTranslate_getPosition(vec4 position) {
  vec2 pixels = vec2(fillTranslate.offset.x, -fillTranslate.offset.y);
  if (project.projectionMode == PROJECTION_MODE_GLOBE) {
    // The globe is centred at the origin with its axis along z.
    vec3 up = normalize(position.xyz);
    vec3 east = vec3(-up.y, up.x, 0.0);
    east = length(east) > 0.0 ? normalize(east) : vec3(1.0, 0.0, 0.0);
    vec3 north = cross(up, east);
    position.xyz += (east * pixels.x + north * pixels.y) / project.scale;
  } else {
    position.xy += pixels / project.scale;
  }
  return position;
}
`,uniformTypes:{offset:"vec2<f32>"},inject:{"vs:DECKGL_FILTER_GL_POSITION":{order:-1,injection:`
  if (fillTranslate.offset != vec2(0.0)) {
    position = project_common_position_to_clipspace(fillTranslate_getPosition(geometry.position));
  }
`}}}),gs={name:"fillTranslate",dependencies:[lO.A],source:`struct FillTranslateUniforms {
  offset: vec2<f32>,
};

@group(0) @binding(auto) var<uniform> fillTranslate: FillTranslateUniforms;

// The common position moved by the offset, as the GLSL injection moves it.
fn fillTranslate_getPosition(position: vec4<f32>) -> vec4<f32> {
  let pixels = vec2<f32>(fillTranslate.offset.x, -fillTranslate.offset.y);
  if (project.projectionMode == PROJECTION_MODE_GLOBE) {
    // The globe is centred at the origin with its axis along z.
    let up = normalize(position.xyz);
    var east = vec3<f32>(-up.y, up.x, 0.0);
    east = select(vec3<f32>(1.0, 0.0, 0.0), normalize(east), length(east) > 0.0);
    let north = cross(up, east);
    return vec4<f32>(position.xyz + (east * pixels.x + north * pixels.y) / project.scale, position.w);
  }
  return vec4<f32>(position.xy + pixels / project.scale, position.zw);
}
`,uniformTypes:{offset:"vec2<f32>"}},gl={name:"fillTranslate",module:gs,injections:[{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:-1,wgsl:`
  if (any(fillTranslate.offset != vec2<f32>(0.0))) {
    *position = project_common_position_to_clipspace(fillTranslate_getPosition(geometry.position));
  }
`}]};function gu(t,r,i){let[n,a]=t;if("viewport"!==r||!i)return[n,a];let o=i*Math.PI/180,s=Math.cos(o),l=Math.sin(o);return[n*s-a*l,n*l+a*s]}var gp=class extends lS.A{static extensionName="FillTranslateExtension";static defaultProps={fillTranslate:{type:"array",value:[0,0],compare:!0},fillTranslateAnchor:"map"};getShaders(){return{plugins:[ga(this)?go:gl]}}draw(){let{fillTranslate:t=[0,0],fillTranslateAnchor:r="map"}=this.props,i=this.context.viewport.bearing||0;this.setShaderModuleProps({fillTranslate:{offset:gu(t,r,i)}})}},gc=dc({name:"symbolTranslateGlobe",dependencies:[lO.A],vs:`layout(std140) uniform symbolTranslateGlobeUniforms {
  float billboard;
} symbolTranslateGlobe;
`,uniformTypes:{billboard:"f32"},inject:{"vs:DECKGL_FILTER_GL_POSITION":{order:-1,injection:`
  if (fillTranslate.offset != vec2(0.0) && symbolTranslateGlobe.billboard > 0.5) {
    vec4 symbolTranslate_moved = fillTranslate_getPosition(geometry.position);
    if (project_globe_is_occluded(symbolTranslate_moved.xyz)) {
      position = vec4(0.0, 0.0, 2.0, 1.0);
    } else {
      position = project_globe_billboard_clipspace(position, symbolTranslate_moved.xyz);
    }
  }
`}}}),gf={name:"symbolTranslateGlobe",module:{name:"symbolTranslateGlobe",dependencies:[gs],source:`struct SymbolTranslateGlobeUniforms {billboard: f32};
@group(0) @binding(auto) var<uniform> symbolTranslateGlobe: SymbolTranslateGlobeUniforms;`,uniformTypes:{billboard:"f32"}},injections:[{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:-1,wgsl:`
  if (any(fillTranslate.offset != vec2<f32>(0.0)) && (*position).w != 0.0) {
    let anchor = geometry.position;
    let moved = fillTranslate_getPosition(anchor);
    var oldClip = project_common_position_to_clipspace(anchor);
    var newClip = project_common_position_to_clipspace(moved);
    if (symbolTranslateGlobe.billboard > 0.5) {
      oldClip = project_globe_billboard_clipspace(oldClip, anchor.xyz);
      newClip = project_globe_billboard_clipspace(newClip, moved.xyz);
    }
    // Keep the offset of each corner and preserve the hidden vertices of clipped glyphs.
    if (symbolTranslateGlobe.billboard > 0.5 &&
        (project_globe_is_occluded(anchor.xyz) || project_globe_is_occluded(moved.xyz))) {
      *position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    } else {
      *position += newClip - oldClip;
    }
  }
`}]},gd=class extends gp{static extensionName="SymbolTranslateExtension";getShaders(){return{plugins:ga(this)?[go,gc]:[gf]}}draw(){gp.prototype.draw.call(this),this.setShaderModuleProps({symbolTranslateGlobe:{billboard:+(!1!==this.props.billboard)}})}},gh=dc({name:"globeFillPattern",dependencies:[lO.A],inject:{"vs:DECKGL_FILTER_GL_POSITION":{order:1,injection:`
  if (project.projectionMode == PROJECTION_MODE_GLOBE && fill.patternEnabled && !fill.procedural) {
    vec2 globePattern_frame = fill.patternUnitScale * fillPatternScales * fillPatternFrames.zw;
    // Pattern atlases use top-left coordinates; Web Mercator y grows northward.
    fill_uv = project_mercator_(geometry.worldPosition.xy) / globePattern_frame * vec2(1.0, -1.0);
    fill_uv += fillPatternOffsets;
  }
`}}}),gg="project_common_position_to_flat_continuous(geometry.position,",gm=new WeakMap;function gy(t){let{injections:r}=t;if(!r||Array.isArray(r))return t;let i="wgsl:vs:DECKGL_FILTER_GL_POSITION";if(!r[i]?.includes(gg))return t;let n=gm.get(t);return n||(n={...t,injections:{...r,[i]:r[i].replaceAll(gg,"project_common_position_to_flat_continuous(geometry.position.xyz,")}},gm.set(t,n)),n}var gv=`layout(std140) uniform fillFadeUniforms {
  bool enabled;
  bool zoomIn;
  float fromScale;
  float t;
} fillFade;
`,gb={name:"fillFade",module:{name:"fillFade",dependencies:[lO.A],vs:`${gv}
in vec4 fillPatternFadeInFrames;
in vec4 fillPatternFadeOutFrames;
in vec4 fillPatternFadeTransforms;
out vec2 fillFade_uv;
out vec4 fillFade_bounds;
`,fs:`${gv}
in vec2 fillFade_uv;
in vec4 fillFade_bounds;
`,uniformTypes:{enabled:"i32",zoomIn:"i32",fromScale:"f32",t:"f32"}},injections:[{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:3,glsl:`
  if (fillFade.enabled && fill.patternEnabled && !fill.procedural) {
    vec4 fillFade_frame = fillFade.zoomIn ? fillPatternFadeInFrames : fillPatternFadeOutFrames;
    // The "from" image's size relative to the "to" image's scale, and its row offset.
    vec2 fillFade_transform = fillFade.zoomIn
      ? fillPatternFadeTransforms.xz
      : fillPatternFadeTransforms.yw;
    vec2 fillFade_toFrame = fill.patternUnitScale * fillPatternScales * fillPatternFrames.zw;
    vec2 fillFade_fromFrame = fill.patternUnitScale * fillPatternScales * fillFade_transform.x *
      fillFade.fromScale * fillFade_frame.zw;
    // The "to" image's coordinates, in repeats of the "from" image.
    fillFade_uv = (fill_uv - fillPatternOffsets) * (fillFade_toFrame / fillFade_fromFrame);
    if (project.projectionMode != PROJECTION_MODE_GLOBE) {
      // On a map, FillStyleExtension drops multiples of the "to" image's size from the origin:
      // restore the part of them that is not a multiple of the "from" image's size.
      vec2 fillFade_dropped = fill.uvCoordinateOrigin - mod(fill.uvCoordinateOrigin, fillFade_toFrame);
      vec2 fillFade_shift = mod(fillFade_dropped, fillFade_fromFrame) / fillFade_fromFrame;
      fillFade_shift.y *= fill.flipY ? 1.0 : -1.0;
      fillFade_uv += fillFade_shift;
    }
    fillFade_uv.y += fillFade_transform.y;
    fillFade_bounds = fillFade_frame / vec4(fill.patternTextureSize, fill.patternTextureSize);
  }
`},{stage:"fragment",target:"DECKGL_FILTER_COLOR",order:-2,glsl:`
  vec4 fillFade_baseColor = color;
`},{stage:"fragment",target:"DECKGL_FILTER_COLOR",order:.5,glsl:`
  if (fillFade.enabled && fill.patternEnabled && !fill.procedural && fillFade.t < 1.0) {
    vec2 fillFade_texCoords = fillFade_bounds.xy + fillFade_bounds.zw * fract(fillFade_uv);
    vec4 fillFade_grad = fillFade_bounds.zwzw * vec4(dFdx(fillFade_uv), dFdy(fillFade_uv));
    vec4 fillFade_from = textureGrad(
      fill_patternTexture, fillFade_texCoords, fillFade_grad.xy, fillFade_grad.zw
    );
    // Mixed premultiplied, as MapLibre GL JS mixes its premultiplied images.
    float fillFade_fromAlpha = fillFade_baseColor.a * fillFade_from.a;
    float fillFade_alpha = mix(fillFade_fromAlpha, color.a, fillFade.t);
    vec3 fillFade_rgb = mix(fillFade_from.rgb * fillFade_fromAlpha, color.rgb * color.a, fillFade.t);
    color = vec4(fillFade_alpha > 0.0 ? fillFade_rgb / fillFade_alpha : color.rgb, fillFade_alpha);
  }
`}]},gx={name:"fillFade",module:{name:"fillFade",uniformTypes:{enabled:"i32",zoomIn:"i32",fromScale:"f32",t:"f32"},source:`
struct FillFadeUniforms {
  enabled: i32,
  zoomIn: i32,
  fromScale: f32,
  t: f32,
};
@group(0) @binding(auto) var<uniform> fillFade: FillFadeUniforms;
`},vertexInputs:{fillPatternFadeInFrames:"vec4<f32>",fillPatternFadeOutFrames:"vec4<f32>",fillPatternFadeTransforms:"vec4<f32>"},interStageVariables:{fillFade_uv:{type:"vec2<f32>"},fillFade_bounds:{type:"vec4<f32>"}},injections:{"wgsl:vs:DECKGL_FILTER_GL_POSITION":`
if (fillFade.enabled != 0 && fill.patternEnabled != 0 && fillFade.t < 1.0) {
  let zoomIn = fillFade.zoomIn != 0;
  let previous = select(fillPatternFadeOutFrames, fillPatternFadeInFrames, zoomIn);
  let transform = select(fillPatternFadeTransforms.yw, fillPatternFadeTransforms.xz, zoomIn);
  let scale = fill.patternUnitScale * fillPatternScales;
  let toSize = scale * fillPatternFrames.zw;
  let fromSize = scale * transform.x * fillFade.fromScale * previous.zw;
  fillFade_uv = (fill_uv - fillPatternOffsets) * (toSize / fromSize);
  if (project.projectionMode != PROJECTION_MODE_GLOBE &&
      project.projectionMode != PROJECTION_MODE_GLOBE_METER_OFFSETS) {
    // Restore the part of the origin that is not a multiple of the previous frame.
    let dropped = toSize * floor(fill.uvCoordinateOrigin / toSize);
    fillFade_uv += fract(dropped / fromSize) * vec2<f32>(1.0, select(-1.0, 1.0, fill.flipY != 0));
  }
  fillFade_uv.y += transform.y;
  fillFade_bounds = previous / vec4<f32>(fill.patternTextureSize, fill.patternTextureSize);
}
`,"wgsl:fs:#main-start":`
if (fillFade.enabled != 0 && fill.patternEnabled != 0 && fillFade.t < 1.0) {
  let uv = fillFade_bounds.xy + fillFade_bounds.zw * fract(fillFade_uv);
  let previous = textureSampleGrad(
    fill_patternTexture, fill_patternTextureSampler, uv,
    fillFade_bounds.zw * dpdx(fillFade_uv), fillFade_bounds.zw * dpdy(fillFade_uv)
  );
  let current = fill_sampledPattern;
  let alpha = mix(previous.a, current.a, fillFade.t);
  let rgb = mix(previous.rgb * previous.a, current.rgb * current.a, fillFade.t);
  fill_sampledPattern = vec4<f32>(select(current.rgb, rgb / alpha, alpha > 0.0), alpha);
}
`}},gw=class extends ul{static extensionName="FillPatternExtension";static defaultProps={...ul.defaultProps,getFillPatternFadeIn:{type:"accessor",value:null},getFillPatternFadeOut:{type:"accessor",value:null},getFillPatternFadeTransform:{type:"accessor",value:[1,1,0,0]},fillPatternFadeDuration:300,fillPatternFadeClock:{type:"function",value:gr}};crossfade;constructor({crossfade:t=!0}={}){super({pattern:!0}),this.crossfade=t,this.opts.crossfade=t}hasCrossfade(t){return this.crossfade&&this.isEnabled(t)}getShaders(t){let r=super.getShaders.call(this,t);return r&&{...r,plugins:ga(this)?[...r.plugins??[],gh,...t.crossfade?[gb]:[]]:[...(r.plugins??[]).map(gy),...t.crossfade?[gx]:[]]}}initializeState(t,r){if(super.initializeState.call(this,t,r),!r.hasCrossfade(this))return;let i=r.getPatternFrame.bind(this);this.getAttributeManager().add({fillPatternFadeInFrames:{size:4,stepMode:"dynamic",bufferGroup:"fillFade",accessor:"getFillPatternFadeIn",transform:i},fillPatternFadeOutFrames:{size:4,stepMode:"dynamic",bufferGroup:"fillFade",accessor:"getFillPatternFadeOut",transform:i},fillPatternFadeTransforms:{size:4,stepMode:"dynamic",bufferGroup:"fillFade",accessor:"getFillPatternFadeTransform",defaultValue:[1,1,0,0]}})}updateState(t,r){super.updateState.call(this,t,r);let{props:i,oldProps:n}=t;r.hasCrossfade(this)&&i.fillPatternMapping&&i.fillPatternMapping!==n.fillPatternMapping&&(this.getAttributeManager().invalidate("getFillPatternFadeIn"),this.getAttributeManager().invalidate("getFillPatternFadeOut"))}getCommonFrame(t){let r=super.getCommonFrame(t);return r&&this.crossfade?[2*r[0],2*r[1]]:r}draw(t,r){var i,n;let a,o;if(super.draw.call(this,t,r),!r.hasCrossfade(this))return;let{viewport:s}=this.context,l=pm(s),u=(this.props.fillPatternFadeClock||gr)(),p=(i=this.context,n=s.id,(a=gn.get(i))||(a=new Map,gn.set(i,a)),(o=a.get(n))||(o=new gi,a.set(n,o)),o);p.update(l,u);let c=function(t,r,i,n=300){let a=t-Math.floor(t),o=n>0?Math.min(Math.max((i-r.lastIntegerZoomTime)/n,0),1):1;return t>r.lastIntegerZoom?{zoomIn:!0,fromScale:2,toScale:1,t:a+(1-a)*o,timeFactor:o}:{zoomIn:!1,fromScale:.5,toScale:1,t:1-(1-o)*a,timeFactor:o}}(l,p,u,this.props.fillPatternFadeDuration),f=!!this.props.getFillPatternFadeIn;this.setShaderModuleProps({fillFade:{enabled:f,zoomIn:c.zoomIn,fromScale:c.fromScale,t:c.t}}),f&&c.timeFactor<1&&this.setNeedsRedraw()}},g_=new WeakMap;function gS(t,r,i,n){let a=r.layout?.[i];if(void 0===a)return t;let o=ds(r,[i],n,([t])=>Number(t)||0),{value:s}=o,l=[i,a,t.length,"function"==typeof s?o.updateTrigger:s],u=g_.get(t);u||(u=new WeakMap,g_.set(t,u));let p=u.get(r);if(p&&p.key.every((t,r)=>t===l[r]))return p.features;let c="function"==typeof s?t.map(t=>({feature:t,key:s(t)})).sort((t,r)=>t.key-r.key).map(t=>t.feature):t;return u.set(r,{key:l,features:c}),c}var gP=ft("circle-radius"),gL=ft("circle-color"),gT=ft("circle-opacity"),gM=ft("circle-stroke-width"),gA=ft("circle-stroke-color"),gz=ft("circle-stroke-opacity"),gC=ft("circle-blur"),gk={names:["circle-radius"],combine:([t])=>Math.max(0,Number(t??gP))},gO={names:["circle-stroke-width"],combine:([t])=>Math.max(0,Number(t??gM))},gE={names:["circle-color","circle-opacity"],combine:([t,r])=>dl(t??gL,r??gT)},gI={names:["circle-stroke-color","circle-stroke-opacity"],combine:([t,r])=>dl(t??gA,r??gz)},gF=["getRadius","getLineWidth","getFillColor","getLineColor","getColor","positions","radii","lineWidths","fillColors","lineColors"],gR={size:"vec2<f32>",fillColor:"vec4<f32>",lineColor:"vec4<f32>",blend:"vec4<f32>"},gD=dc({name:"circleZoomPaint",vs:`
layout(std140) uniform circleZoomPaintUniforms {
  vec2 size;
  vec4 fillColor;
  vec4 lineColor;
  vec4 blend;
} circleZoomPaint;
`,uniformTypes:gR,inject:{"vs:#decl":`
in vec2 instanceNextCircleSize;
in vec4 instanceNextCircleFillColors;
in vec4 instanceNextCircleLineColors;

vec4 circleZoomPaint_color(vec4 currentColor, vec4 nextColor, vec4 uniformColor, float blend) {
  return uniformColor.a < 0.0 ? mix(currentColor, nextColor, blend) : uniformColor;
}
`,"vs:#main-start":`
  // Locals shadow the input attributes for the rest of main. The size is in pixels.
  vec2 circleZoomPaint_size = mix(
    vec2(instanceRadius, instanceLineWidths), instanceNextCircleSize, circleZoomPaint.blend.xy
  );
  vec4 circleZoomPaint_fill = circleZoomPaint_color(
    instanceFillColors, instanceNextCircleFillColors, circleZoomPaint.fillColor, circleZoomPaint.blend.z
  );
  vec4 circleZoomPaint_line = circleZoomPaint_color(
    instanceLineColors, instanceNextCircleLineColors, circleZoomPaint.lineColor, circleZoomPaint.blend.w
  );
  vec2 resolvedSize = mix(circleZoomPaint_size, circleZoomPaint.size, greaterThanEqual(circleZoomPaint.size, vec2(0.0)));
  float instanceLineWidths = resolvedSize.y;
  float instanceRadius = resolvedSize.x + instanceLineWidths / 2.0;
  vec4 instanceFillColors = circleZoomPaint_fill;
  vec4 instanceLineColors = circleZoomPaint_line;
`,"vs:#main-end":`
  if (outerRadiusPixels <= 0.0) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  } else if (instanceLineWidths == 0.0 && scatterplot.lineWidthMinPixels == 0.0) {
    // A zoom-dependent stroke can have width zero while the layer is still marked stroked.
    // Move its inner edge beyond the antialiasing padding so only the fill draws.
    innerUnitRadius = 1.0 + 2.0 * SMOOTH_EDGE_RADIUS / outerRadiusPixels;
  }
`}}),gj={name:"circleZoomPaint",module:{name:"circleZoomPaint",source:`
struct CircleZoomPaintUniforms {
  size: vec2<f32>,
  fillColor: vec4<f32>,
  lineColor: vec4<f32>,
  blend: vec4<f32>
};
@group(0) @binding(auto) var<uniform> circleZoomPaint: CircleZoomPaintUniforms;

fn circleZoomPaint_color(current: vec4<f32>, next: vec4<f32>, constant: vec4<f32>, blend: f32) -> vec4<f32> {
  return select(mix(current, next, blend), constant, constant.a >= 0.0);
}
`,uniformTypes:gR},vertexInputs:{instanceNextCircleSize:"vec2<f32>",instanceNextCircleFillColors:"vec4<f32>",instanceNextCircleLineColors:"vec4<f32>"}},g$={instanceNextCircleSize:{size:2,accessor:"getNextCircleSize"},instanceNextCircleFillColors:{size:4,type:"unorm8",accessor:"getNextCircleFillColor"},instanceNextCircleLineColors:{size:4,type:"unorm8",accessor:"getNextCircleLineColor"}},gN=class extends lJ.A{static layerName="ZoomPaintScatterplotLayer";static defaultProps={...lJ.A.defaultProps,circleZoomPaint:{type:"function",value:null,optional:!0,ignore:!1},getNextCircleSize:{type:"accessor",value:[0,0]},getNextCircleFillColor:{type:"accessor",value:[0,0,0,0]},getNextCircleLineColor:{type:"accessor",value:[0,0,0,0]}};getShaders(){let t=super.getShaders();if(this.props.circleZoomPaint){let r="webgpu"===this.context.device.type;r&&(t.source=t.source.replace("fn vertexMain(attributes: Attributes) -> Varyings {",`
fn vertexMain(input: Attributes) -> Varyings {
  var attributes = input;
  let endpoints = mix(vec2<f32>(input.instanceRadius, input.instanceLineWidths),
    instanceNextCircleSize, circleZoomPaint.blend.xy);
  let resolved = select(endpoints, circleZoomPaint.size, circleZoomPaint.size >= vec2<f32>(0.0));
  attributes.instanceRadius = resolved.x + 0.5 * resolved.y;
  attributes.instanceLineWidths = resolved.y;
  attributes.instanceFillColors = circleZoomPaint_color(input.instanceFillColors,
    instanceNextCircleFillColors, circleZoomPaint.fillColor, circleZoomPaint.blend.z);
  attributes.instanceLineColors = circleZoomPaint_color(input.instanceLineColors,
    instanceNextCircleLineColors, circleZoomPaint.lineColor, circleZoomPaint.blend.w);
  if (attributes.instanceRadius <= 0.0) {
    var hidden: Varyings;
    hidden.position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    return hidden;
  }`).replace("if (scatterplot.billboard != 0)",`
  if (lineWidthPixels == 0.0) {
    varyings.innerUnitRadius = 1.0 + 2.0 * SMOOTH_EDGE_RADIUS / varyings.outerRadiusPixels;
  }
  if (scatterplot.billboard != 0)`)),t.plugins=[...t.plugins||[],r?gj:gD]}return t}updateState(t){let r=!!t.props.circleZoomPaint,i=this.getAttributeManager();!!i?.getAttributes().instanceNextCircleSize!==r&&(r?i?.addInstanced(g$):i?.remove(Object.keys(g$)),t={...t,changeFlags:{...t.changeFlags,extensionsChanged:!0}}),super.updateState(t)}draw(t){this.props.circleZoomPaint&&this.setShaderModuleProps({circleZoomPaint:this.props.circleZoomPaint(pm(this.context.viewport))}),super.draw(t)}},gB={name:"circleBlur",vertexInputs:{instanceCircleBlur:"f32"},interStageVariables:{circleBlur_blur:{type:"f32",interpolation:"flat"}},injections:[{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",wgsl:`
  circleBlur_blur = instanceCircleBlur;
`},{stage:"fragment",target:"DECKGL_FILTER_COLOR",wgsl:`
  if (circleBlur_blur > 0.0) {
    (*color).a *= 1.0 - smoothstep(1.0 - circleBlur_blur, 1.0, length(geometry.uv));
  }
`}]},gG=new class extends lS.A{static extensionName="CircleBlurExtension";static defaultProps={getBlur:{type:"accessor",value:0}};initializeState(){this.getAttributeManager()?.addInstanced({instanceCircleBlur:{size:1,accessor:"getBlur",defaultValue:0}})}getShaders(){return"webgpu"===this.context.device.type?{plugins:[gB]}:{inject:{"vs:#decl":"in float instanceCircleBlur;\nout float circleBlur_blur;","vs:#main-end":"circleBlur_blur = instanceCircleBlur;","fs:#decl":"in float circleBlur_blur;","fs:DECKGL_FILTER_COLOR":`
  if (circleBlur_blur > 0.0) {
    color.a *= 1.0 - smoothstep(1.0 - circleBlur_blur, 1.0, length(geometry.uv));
  }
`}}}},gW=dc({name:"circleTranslateGlobe",dependencies:[lO.A],inject:{"vs:DECKGL_FILTER_GL_POSITION":`
  if (fillTranslate.offset != vec2(0.0) && scatterplot.billboard) {
    vec4 moved = fillTranslate_getPosition(geometry.position);
    if (project_globe_is_occluded(moved.xyz)) {
      position = vec4(0.0, 0.0, 2.0, 1.0);
    } else {
      position = project_globe_billboard_clipspace(position, moved.xyz);
    }
  }
`}}),gU={name:"circleTranslate",module:{name:"circleTranslate",dependencies:[gs],source:`
var<private> circleTranslate_center: vec4<f32>;
`},injections:[{stage:"vertex",target:"DECKGL_FILTER_SIZE",wgsl:`
  // Scatterplot's billboard geometry still holds the center at this hook.
  circleTranslate_center = geometry.position;
`},{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:-1,wgsl:`
  if (any(fillTranslate.offset != vec2<f32>(0.0))) {
    if (scatterplot.billboard == 0) {
      *position = project_common_position_to_clipspace(fillTranslate_getPosition(geometry.position));
    } else if (!project_globe_is_occluded(circleTranslate_center.xyz)) {
      let center = circleTranslate_center;
      let moved = fillTranslate_getPosition(center);
      if (project_globe_is_occluded(moved.xyz)) {
        *position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
      } else {
        let centerClip = project_globe_billboard_clipspace(
          project_common_position_to_clipspace(center), center.xyz
        );
        let corner = *position - centerClip;
        *position = project_globe_billboard_clipspace(
          project_common_position_to_clipspace(moved), moved.xyz
        ) + corner;
      }
    }
  }
`}]},gH=new class extends gp{static extensionName="CircleTranslateExtension";getShaders(){if("webgpu"===this.context.device.type)return{plugins:[gU]};let{plugins:t}=gp.prototype.getShaders.call(this);return{plugins:[...t,gW]}}};function gV(t){return dc({name:t?"circlePitchScaleViewportTranslated":"circlePitchScaleViewport",dependencies:[lO.A],inject:{"vs:DECKGL_FILTER_SIZE":`
  vec4 circlePitchScale_common = project_position(vec4(geometry.worldPosition, 1.0));
  ${t?"circlePitchScale_common = fillTranslate_getPosition(circlePitchScale_common);":""}
  vec4 circlePitchScale_center = project_common_position_to_clipspace(circlePitchScale_common);
  size *= circlePitchScale_center.w / project.focalDistance;
`}})}function gZ(t){return{name:t?"circlePitchScaleViewportTranslated":"circlePitchScaleViewport",injections:[{stage:"vertex",target:"DECKGL_FILTER_SIZE",wgsl:`
  {
    var circlePitchScale_common = vec4<f32>(project_position_vec3_f32(geometry.worldPosition), 1.0);
    ${t?"circlePitchScale_common = fillTranslate_getPosition(circlePitchScale_common);":""}
    let center = project_common_position_to_clipspace(circlePitchScale_common);
    *size = *size * (center.w / project.focalDistance);
  }
`}]}}var gq={glsl:[gV(!1),gV(!0)],wgsl:[gZ(!1),gZ(!0)]},gK=class extends lS.A{static extensionName="CirclePitchScaleViewportExtension";constructor(t){super(t)}getShaders(t){let r=Number(t.opts.translated);return{plugins:["webgpu"===this.context.device.type?gq.wgsl[r]:gq.glsl[r]]}}},gJ=new gK({translated:!1}),gY=new gK({translated:!0}),gX=new WeakMap,gQ=-(180/Math.PI*Math.atan(Math.sinh(Math.PI))),g0=new WeakMap,g1=ft("heatmap-radius"),g2=ft("heatmap-weight"),g3=ft("heatmap-intensity"),g4=ft("heatmap-opacity"),g5=`layout(std140) uniform heatmapKernelUniforms {
  float intensity;
} heatmapKernel;
`,g6={name:"heatmapKernel",source:`
struct HeatmapKernelUniforms { intensity: f32 };
@group(0) @binding(auto) var<uniform> heatmapKernel: HeatmapKernelUniforms;
`,vs:g5,fs:g5,uniformTypes:{intensity:"f32"}},g8=`#version 300 es
#define SHADER_NAME basemap-heatmap-kernel-vertex-shader

in vec3 positions;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in float instanceWeights;
in float instanceRadius;

out vec2 vExtrude;
out float vWeight;

const float ZERO = 1.0 / 255.0 / 16.0;
const float GAUSS_COEF = 0.3989422804014327;

void main(void) {
  geometry.worldPosition = instancePositions;
  vWeight = instanceWeights;
  float S = sqrt(-2.0 * log(ZERO / instanceWeights / heatmapKernel.intensity / GAUSS_COEF)) / 3.0;
  if (!(S > 0.0) || !(instanceRadius > 0.0)) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    return;
  }
  vExtrude = S * positions.xy;
  vec3 offset = vec3(project_pixel_size(vExtrude * instanceRadius), 0.0);
  gl_Position = project_position_to_clipspace(
    instancePositions, instancePositions64Low, offset, geometry.position
  );
}
`,g9=`#version 300 es
#define SHADER_NAME basemap-heatmap-kernel-fragment-shader

precision highp float;

in vec2 vExtrude;
in float vWeight;

out vec4 fragColor;

const float GAUSS_COEF = 0.3989422804014327;

void main(void) {
  float d = -0.5 * 3.0 * 3.0 * dot(vExtrude, vExtrude);
  float density = vWeight * heatmapKernel.intensity * GAUSS_COEF * exp(d);
  fragColor = vec4(density, 1.0, 1.0, 1.0);
}
`,g7=`
struct Attributes {
  @location(0) positions: vec3<f32>,
  @location(1) instancePositions: vec3<f32>,
  @location(2) instancePositions64Low: vec3<f32>,
  @location(3) instanceWeights: f32,
  @location(4) instanceRadius: f32,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) extrude: vec2<f32>,
  @location(1) weight: f32,
};

const GAUSS_COEF = 0.3989422804014327;
const ZERO = 1.0 / 255.0 / 16.0;

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var result: Varyings;
  let peak = attributes.instanceWeights * heatmapKernel.intensity * GAUSS_COEF;
  if (peak <= ZERO || attributes.instanceRadius <= 0.0) {
    result.position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    return result;
  }
  result.weight = attributes.instanceWeights;
  result.extrude = sqrt(-2.0 * log(ZERO / peak)) / 3.0 * attributes.positions.xy;
  let offset = vec3<f32>(project_pixel_size_vec2(result.extrude * attributes.instanceRadius), 0.0);
  result.position = project_position_to_clipspace_and_commonspace(
    attributes.instancePositions, attributes.instancePositions64Low, offset
  ).clipPosition;
  return result;
}

@fragment
fn fragmentMain(input: Varyings) -> @location(0) vec4<f32> {
  let d = -4.5 * dot(input.extrude, input.extrude);
  let density = input.weight * heatmapKernel.intensity * GAUSS_COEF * exp(d);
  return vec4<f32>(density, 1.0, 1.0, 1.0);
}
`,me=`layout(std140) uniform heatmapColorUniforms {
  float opacity;
} heatmapColor;
`,mt={name:"heatmapColor",source:`
struct HeatmapColorUniforms { opacity: f32 };
@group(0) @binding(auto) var<uniform> heatmapColor: HeatmapColorUniforms;
`,vs:me,fs:me,uniformTypes:{opacity:"f32"}},mr=`#version 300 es
#define SHADER_NAME basemap-heatmap-color-vertex-shader

in vec2 positions;
out vec2 vTexCoord;

void main(void) {
  vTexCoord = positions * 0.5 + 0.5;
  gl_Position = vec4(positions, 0.0, 1.0);
}
`,mi=`#version 300 es
#define SHADER_NAME basemap-heatmap-color-fragment-shader

precision highp float;

uniform sampler2D densityTexture;
uniform sampler2D colorRamp;

in vec2 vTexCoord;
out vec4 fragColor;

void main(void) {
  float density = texture(densityTexture, vTexCoord).r;
  fragColor = texture(colorRamp, vec2(density, 0.5)) * heatmapColor.opacity;
}
`,mn=`
@group(0) @binding(auto) var densityTexture: texture_2d<f32>;
@group(0) @binding(auto) var densityTextureSampler: sampler;
@group(0) @binding(auto) var colorRamp: texture_2d<f32>;
@group(0) @binding(auto) var colorRampSampler: sampler;

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vertexMain(@location(0) positions: vec2<f32>) -> Varyings {
  var result: Varyings;
  result.position = vec4<f32>(positions, 0.0, 1.0);
  result.uv = positions * vec2<f32>(0.5, -0.5) + 0.5;
  return result;
}

@fragment
fn fragmentMain(input: Varyings) -> @location(0) vec4<f32> {
  let density = textureSample(densityTexture, densityTextureSampler, input.uv).r;
  return textureSample(colorRamp, colorRampSampler, vec2<f32>(density, 0.5)) * heatmapColor.opacity;
}
`,ma={blend:!0,blendColorOperation:"add",blendColorSrcFactor:"one",blendColorDstFactor:"one",blendAlphaOperation:"add",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"one",depthWriteEnabled:!1,depthCompare:"always",cullMode:"none"},mo={blend:!0,blendColorOperation:"add",blendColorSrcFactor:"one",blendColorDstFactor:"one-minus-src-alpha",blendAlphaOperation:"add",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"one-minus-src-alpha",depthWriteEnabled:!1,depthCompare:"always",cullMode:"none"},ms=class extends iP.A{static layerName="BasemapHeatmapLayer";static defaultProps={getPosition:{type:"accessor",value:t=>t.position},getWeight:{type:"accessor",value:g2},getRadius:{type:"accessor",value:g1},intensity:{type:"number",value:g3},colorRamp:{type:"object",value:null,compare:!0}};getShaders(){return super.getShaders({source:g7,vs:g8,fs:g9,modules:[lm.A,g6]})}initializeState(){let{device:t}=this.context;this.state={densityTargets:new Map,densityFormat:"rgba16float"},t.isTextureFormatRenderable("rgba16float")||(Q.A.warn(`${this.id}: rendering to half-float textures is not supported, heatmap densities are clamped`)(),this.state.densityFormat="rgba8unorm"),this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),accessor:"getPosition",...this.usePositionTransforms()},instanceWeights:{size:1,accessor:"getWeight",defaultValue:g2},instanceRadius:{size:1,accessor:"getRadius",defaultValue:g1}}),this.state.model=this.getKernelModel(),this.state.compositeModel=new lb.K(t,{id:`${this.props.id}-color`,source:mn,vs:mr,fs:mi,modules:[mt],geometry:new lK.V2({topology:"triangle-strip",attributes:{positions:{size:2,value:new Float32Array([-1,-1,1,-1,-1,1,1,1])}}}),parameters:mo}),this.state.colorRampTexture=t.createTexture({format:"rgba8unorm",width:256,height:1,mipLevels:1,sampler:{minFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}})}getKernelModel(){return new lb.K(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:new lK.V2({topology:"triangle-strip",attributes:{positions:{size:3,value:new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0])}}}),isInstanced:!0})}updateState(t){if(super.updateState(t),!this.state.model)return;t.changeFlags.extensionsChanged&&(this.state.model.destroy(),this.state.model=this.getKernelModel(),this.getAttributeManager().invalidateAll());let{colorRamp:r}=t.props;r&&r!==t.oldProps.colorRamp&&this.state.colorRampTexture.writeData(r)}finalizeState(t){for(let r of(super.finalizeState(t),this.state.compositeModel?.destroy(),this.state.colorRampTexture?.destroy(),this.state.densityTargets.values()))r.framebuffer.destroy(),r.texture.destroy();this.state.densityTargets.clear()}getDensityTarget(t,r){let{viewport:i,device:n}=this.context,a=i.id||"default",o=this.state.densityTargets.get(a);if(o&&(o.texture.width!==t||o.texture.height!==r)&&(o.framebuffer.destroy(),o.texture.destroy(),o=void 0),!o){let i=n.createTexture({id:`${this.props.id}-density`,format:this.state.densityFormat,width:t,height:r,mipLevels:1,sampler:{minFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}});o={framebuffer:n.createFramebuffer({width:t,height:r,colorAttachments:[i],depthStencilAttachment:"webgpu"===n.type?"depth24plus":null}),texture:i},this.state.densityTargets.set(a,o)}return o}draw({shaderModuleProps:t}){let{model:r,compositeModel:i,colorRampTexture:n}=this.state,{opacity:a,intensity:o,colorRamp:s}=this.props,l=this.getNumInstances();if(!r||!i||!s||!(a>0)||0===l||t?.picking?.isActive)return;let{viewport:u,device:p,renderPass:c}=this.context,f=t?.project?.devicePixelRatio??1,d=Math.max(1,Math.floor(u.width*f/4)),h=Math.max(1,Math.floor(u.height*f/4)),g=this.getDensityTarget(d,h);r.shaderInputs.setProps({heatmapKernel:{intensity:o}}),r.setInstanceCount(l),r.setParameters(ma);let m="webgpu"===p.type?p.createCommandEncoder():null,y=(m??p).beginRenderPass({id:`${this.props.id}-density`,framebuffer:g.framebuffer,parameters:{viewport:[0,0,d,h]},clearColor:[0,0,0,0],clearDepth:!1,clearStencil:!1});try{r.draw(y)}finally{y.end()}m&&p.submit(m.finish()),i.shaderInputs.setProps({heatmapColor:{opacity:a}}),i.setBindings({densityTexture:g.texture,colorRamp:n}),i.draw(c)}},ml=new WeakMap,mu=new WeakMap;function mp(t){let{value:r}=t;return"function"!=typeof r?t:{...t,value:t=>r(t.feature)}}function mc(t,r,i){let n=r?.type==="vector"?r.promoteId:void 0,a=t.id;if(null!=n){let r="string"==typeof n?n:i&&"object"==typeof n?n[i]:void 0;a="string"==typeof r?t.properties?.[r]:void 0}return"boolean"==typeof a&&(a=Number(a)),"string"==typeof a||"number"==typeof a?a:void 0}var mf=new WeakMap,md=1,mh={Point:0,MultiPoint:1,LineString:1,MultiLineString:2,Polygon:2,MultiPolygon:3};function mg(t,r,i=!1){let n=i?function(t,{generateId:r=!1,lineMetrics:i=!1}={}){let n=0,a=t=>{let r=t?.geometry;if(!r||mS(r))return[t];n++;let a="LineString"===r.type||"MultiLineString"===r.type;if(i&&a)return("LineString"===r.type?[r.coordinates]:r.coordinates).flatMap(mw).map(({line:r,start:i,end:n})=>({...t,geometry:{type:"LineString",coordinates:r},properties:{...t.properties,[mL]:i,[mT]:n}}));let o=function t(r){let{type:i,coordinates:n}=r,a=(t,r,i)=>0===r.length?null:1===r.length?{type:i,coordinates:r[0]}:{type:t,coordinates:r};switch(i){case"Point":return mb(n)?r:null;case"MultiPoint":return a("MultiPoint",n.filter(mb),"Point");case"LineString":return a("MultiLineString",mP(mw(n)),"LineString");case"MultiLineString":return a("MultiLineString",mP(n.flatMap(mw)),"LineString");case"Polygon":return a("MultiPolygon",[m_(n)].filter(Boolean),"Polygon");case"MultiPolygon":return a("MultiPolygon",n.map(m_).filter(Boolean),"Polygon");case"GeometryCollection":{let n=(r.geometries||[]).map(r=>mS(r)?r:t(r)).filter(t=>null!==t);return n.length?{type:i,geometries:n}:null}default:return r}}(r);return o?[{...t,geometry:o}]:[]},o=(t,i)=>r?t.map(t=>t&&{...t,id:i}):t;if(t?.type==="FeatureCollection"&&Array.isArray(t.features)){let r=t.features.map(a);return n?{data:{...t,features:r.flatMap(o)},outside:n}:{data:t,outside:n}}if(t?.type==="Feature"){let r=a(t);return n?{data:{type:"FeatureCollection",features:o(r,0)},outside:n}:{data:t,outside:n}}return t&&"object"==typeof t&&"type"in t?mS(t)?{data:t,outside:n}:{data:{type:"FeatureCollection",features:o(a({type:"Feature",properties:{},geometry:t}),0)},outside:n}:{data:t,outside:n}}(t,r):{data:t,outside:0},a=n.data!==t&&r.generateId?{...r,generateId:!1}:r;return{index:new u4(n.data,a),outside:n.outside}}var mm=180*Math.atan(Math.sinh(Math.PI))/Math.PI;function my(t){let r=Math.sin(Math.max(-89.9999,Math.min(89.9999,t))*Math.PI/180);return .5-.25*Math.log((1+r)/(1-r))/Math.PI}var mv=t=>t>=-1e-12&&t<=1.000000000001;function mb(t){return Math.abs(t[1])<=mm}function mx(t,r,i,n){return[t[0]+i*(r[0]-t[0]),0===n?mm:-mm]}function mw(t){let r=[];for(let i=0;i<t.length;i++){if(i>0){let n=t[i-1],a=my(n[1]),o=my(t[i][1])-a;for(let{edge:s,t:l}of[0,1].map(t=>({edge:t,t:(t-a)/o})).filter(({t})=>t>0&&t<1).sort((t,r)=>t.t-r.t))r.push(mx(n,t[i],l,s))}r.push(t[i])}let i=r.map(t=>my(t[1])),n=[0];for(let t=1;t<r.length;t++){let a=(r[t][0]-r[t-1][0])/360,o=Math.min(1,Math.max(0,i[t]))-Math.min(1,Math.max(0,i[t-1]));n.push(n[t-1]+Math.hypot(a,o))}let a=n[n.length-1]||1,o=[],s=-1;for(let t=0;t<r.length;t++){let l=mv(t<r.length-1?(i[t]+i[t+1])/2:NaN);l&&s<0?s=t:!l&&s>=0&&(o.push({line:r.slice(s,t+1),start:n[s]/a,end:n[t]/a}),s=-1)}return o}function m_(t){let[r,...i]=t.map(t=>t.every(mb)?t:function(t){let r=t;for(let t of[0,1]){let i=r=>0===t?r>=-1e-12:r<=1.000000000001,n=[];for(let a=0;a<r.length;a++){let o=r[a],s=r[(a+1)%r.length],l=my(o[1]),u=my(s[1]);i(l)&&n.push(o),i(l)!==i(u)&&n.push(mx(o,s,(t-l)/(u-l),t))}r=n}let[i]=r,n=r[r.length-1];return i&&(i[0]!==n[0]||i[1]!==n[1])&&r.push(i),r.length>=4?r:null}(t));return r?[r,...i.filter(t=>null!==t)]:null}function mS(t){if("GeometryCollection"===t.type)return(t.geometries||[]).every(mS);let r=t=>!Array.isArray(t)||("number"==typeof t[0]?mb(t):t.every(r));return r(t.coordinates)}var mP=t=>t.map(t=>t.line),mL="tangram_line_part_start",mT="tangram_line_part_end",mM="geojsonvt_clip_start",mA="geojsonvt_clip_end";function mz(t,r,i,n){let a=[],o=[],s=[],l=(t,r)=>{if(0===r)return void o.push(t[0],t[1]);for(let i of(s.push(t.length),t))l(i,r-1)};for(let o of t.getTile(r,i,n)?.features||[]){let t=function(t){if(1===t.type){let r=t.geometry;return 1===r.length?{type:"Point",coordinates:r[0]}:{type:"MultiPoint",coordinates:r}}if(2===t.type){let r=t.geometry;return 1===r.length?{type:"LineString",coordinates:r[0]}:{type:"MultiLineString",coordinates:r}}let r=function(t){let r,i,n=[];for(let a of t){let t=function(t){let r=0;for(let i=0,n=t.length-1;i<t.length;n=i++)r+=(t[n][0]-t[i][0])*(t[i][1]+t[n][1]);return r}(a);0!==t&&((i??=t<0)===t<0?(r=[a],n.push(r)):r?.push(a))}return n}(t.geometry);return 0===r.length?null:1===r.length?{type:"Polygon",coordinates:r[0]}:{type:"MultiPolygon",coordinates:r}}(o);if(!t)continue;l(t.coordinates,mh[t.type]);let r={type:t.type,properties:function(t){if(!t||!(mL in t))return t||{};let{[mL]:r,[mT]:i,...n}=t;return mM in n&&(n[mM]=r+n[mM]*(i-r),n[mA]=r+n[mA]*(i-r)),n}(o.tags)};void 0!==o.id&&(r.id=o.id),a.push(r)}return{features:a,positions:Int32Array.from(o),lengths:Uint32Array.from(s)}}function mC(t){let{positions:r,lengths:i}=t,n=0,a=0,o=t=>{if(0===t){let t=[r[n]/8192,r[n+1]/8192];return n+=2,t}let s=i[a++],l=Array(s);for(let r=0;r<s;r++)l[r]=o(t-1);return l};return t.features.map(({type:t,properties:r,id:i})=>{let n={type:"Feature",geometry:{type:t,coordinates:o(mh[t])},properties:r};return void 0!==i&&(n.id=i),n})}var mk={id:"tangram-geojson",worker:{create:()=>new Worker(new URL(i.p+i.u("50148"),i.b),Object.assign({},{type:"module"},{type:void 0})),capabilities:{atomic:!0,streaming:!1}},initialize:t=>({pendingFeatures:new Map,indexes:new Map}),process:(t,r,{state:i})=>{try{let r=function(t,r){switch(r.type){case"features":{let i=t.pendingFeatures.get(r.source);if(i)for(let t of r.features)i.push(t);else t.pendingFeatures.set(r.source,r.features);return null}case"index":{let i=r.data??{type:"FeatureCollection",features:t.pendingFeatures.get(r.source)||[]};t.pendingFeatures.delete(r.source);try{let{index:n,outside:a}=mg(i,r.options,r.clipToMercatorRange);return t.indexes.set(r.source,n),a}catch(i){return t.indexes.set(r.source,i instanceof Error?i:Error(String(i))),0}}case"tile":{let i=t.indexes.get(r.source);if(!i)throw Error("GeoJSON source has no index");if(i instanceof Error)throw i;return mz(i,r.z,r.x,r.y)}case"remove":return t.pendingFeatures.delete(r.source),t.indexes.delete(r.source),null}}(i,t);return"number"==typeof r?{tile:null,outside:r}:{tile:r}}catch(t){return{error:t instanceof Error?t.message:String(t)}}}};function mO(t){return Math.max(0,Math.min(Math.round(mE(t.maxzoom,18)),24))}function mE(t,r){return"number"==typeof t&&Number.isFinite(t)?t:r}function mI(t){let r=mO(t),i=!!t.generateId,n="string"==typeof t.promoteId?t.promoteId:void 0,a={maxZoom:r,extent:8192,buffer:16*mE(t.buffer,128),tolerance:16*mE(t.tolerance,.375),generateId:i,promoteId:i?void 0:n,lineMetrics:!!t.lineMetrics};if(t.cluster){let n=mE(t.clusterMaxZoom,r-1);a.cluster=!0,a.clusterOptions={maxZoom:Math.max(0,Math.min(Math.round(n),r)),minPoints:Math.max(2,mE(t.clusterMinPoints,2)),extent:8192,radius:16*mE(t.clusterRadius,50),log:!1,generateId:i}}return a}var mF=new WeakSet;function mR(t,r){!r||mF.has(t)||(mF.add(t),Q.A.warn(`[BasemapLayer] GeoJSON features past +-85.051129 degrees of latitude, the edge of Web Mercator tiles, are cut at that latitude (features cut in this source: ${r})`)())}var mD=class{failed=!1;runner=new lP.u;resource;queue=Promise.resolve();nextId=0;sources=[0,1].map(()=>new WeakMap);registry=new FinalizationRegistry(t=>void this.post({type:"remove",source:t}));constructor(){this.resource=this.runner.initializeTask(mk,{},{execution:"worker"})}async getTileFeatures(t,r,i){let n=this.sources[Number(i)],a=n.get(t);if(!a){let r=this.nextId++;a={id:r,sent:this.sendSource(r,t,i)},n.set(t,a),this.registry.register(t,r)}if(await a.sent,this.failed)return m$(t,r,i);let o=this.nextId++,s=await this.post({type:"tile",source:a.id,request:o,...r});if(this.failed||!s)return m$(t,r,i);if("error"in s)throw Error(s.error);if(!s.tile)throw Error("GeoJSON worker returned no tile");return mC(s.tile)}async sendSource(t,r,i){let n=mI(r),a=r.data,o=async a=>{let o=await this.post({type:"index",source:t,options:n,clipToMercatorRange:i,...a});mR(r,o&&"outside"in o?o.outside:0)};if("FeatureCollection"!==a.type||!Array.isArray(a.features))return void await o({data:a});let s=[],l=0;for(let r of a.features)if(s.push(r),(l+=function t(r){let{type:i,coordinates:n,geometries:a}=r||{};if("GeometryCollection"===i)return(a||[]).reduce((r,i)=>r+t(i),0);let o=t=>{if(!Array.isArray(t))return 0;if("number"==typeof t[0])return 1;let r=0;for(let i of t)r+=o(i);return r};return o(n)}(r?.geometry))>=1e5&&(await this.post({type:"features",source:t,features:s}),s=[],l=0,await new Promise(t=>{let r=new MessageChannel;r.port1.onmessage=()=>{r.port1.close(),t()},r.port2.postMessage(null)}),this.failed))return;await this.post({type:"features",source:t,features:s}),await o({})}post(t){let r=this.queue.then(async()=>{if(!this.failed)try{let r=await this.resource;return await r.runTask(t,{inputOwnership:"copy",outputOwnership:"copy"})}catch{this.failed=!0,this.runner.terminate().catch(()=>{});return}});return this.queue=r.then(()=>{}),r}},mj=[0,1].map(()=>new WeakMap);function m$(t,r,i){let n=mj[Number(i)],a=n.get(t);if(!a){let r=mg(t.data,mI(t),i);a=r.index,n.set(t,a),mR(t,r.outside)}return mC(mz(a,r.z,r.x,r.y))}async function mN(t,r,{clipToMercatorRange:i=!1}={}){let n=function(){if("u"<typeof Worker)return null;if(void 0===b)try{b=new mD}catch{b=null}return b?.failed?null:b}();return n?n.getTileFeatures(t,r,i):m$(t,r,i)}function mB(t,r){let{left:i,top:n}=r,a=r.right-i,o=r.bottom-n,s=t.content,l=(s[2]-s[0])/(s[3]-s[1]),u=t.textFitWidth??"stretchOrShrink",p=t.textFitHeight??"stretchOrShrink";if("proportional"===p){if("stretchOnly"===u&&a/o<l||"proportional"===u){let t=Math.ceil(o*l);i*=t/a,a=t}}else if("proportional"===u&&"stretchOnly"===p&&0!==l&&a/o>l){let t=Math.ceil(a/l);n*=t/o,o=t}return{left:i,top:n,right:i+a,bottom:n+o}}function mG(t){return!!(t.content&&(t.textFitWidth||t.textFitHeight))}function mW(t,r,i){let n=0;for(let[a,o]of t)n+=Math.max(r,Math.min(i,o))-Math.max(r,Math.min(i,a));return n}function mU(t,r,i){let n=[{fixed:0,stretch:0}];for(let[r,i]of t){let t=n[n.length-1];n.push({fixed:r-t.stretch,stretch:t.stretch}),n.push({fixed:r-t.stretch,stretch:t.stretch+(i-r)})}return n.push({fixed:r,stretch:i}),n}function mH(t,r){let{width:i,height:n,pixelRatio:a,content:o}=t,s=t.stretchX?.length?t.stretchX:null,l=t.stretchY?.length?t.stretchY:null,u=s||[[0,i]],p=l||[[0,n]],c=mW(u,0,i),f=mW(p,0,n),d=i-c,h=n-f,g=0,m=c,y=0,v=f,b=0,x=d,w=0,_=h,S=r;o&&(mG(t)&&(S=mB(t,r)),g=mW(u,0,o[0]),y=mW(p,0,o[1]),m=mW(u,o[0],o[2]),v=mW(p,o[1],o[3]),b=o[0]-g,w=o[1]-y,x=o[2]-o[0]-m,_=o[3]-o[1]-v);let P=S.right-S.left,L=S.bottom-S.top,T=(t,r,i,n)=>(r?t/r*i:0)+n,M=(t,r,i,n)=>t-(n?r*i/n:0),A=[P?x/a/P:0,L?_/a/L:0],z=(t,r,i,n)=>{let o=t.stretch+t.fixed,s=i.stretch+i.fixed,l=r.stretch+r.fixed,u=n.stretch+n.fixed;if(!(s>o&&u>l))return null;let p=t=>T(t.stretch-g,m,P,S.left),d=t=>T(t.stretch-y,v,L,S.top),h=t=>M(t.fixed-b,x,t.stretch,c)/a,z=t=>M(t.fixed-w,_,t.stretch,f)/a;return{image:{x:o,y:l,width:s-o,height:u-l},em:{left:p(t),top:d(r),right:p(i),bottom:d(n)},px:{left:h(t),top:z(r),right:h(i),bottom:z(n)},minScale:A}};if(!s&&!l){let t=z({fixed:0,stretch:0},{fixed:0,stretch:0},{fixed:0,stretch:i},{fixed:0,stretch:n});return t?[t]:[]}let C=mU(u,d,c),k=mU(p,h,f),O=[];for(let t=0;t<C.length-1;t++)for(let r=0;r<k.length-1;r++){let i=z(C[t],k[r],C[t+1],k[r+1]);i&&O.push(i)}return O}function mV(t,r){let i=t=>{if(ct(t))return t;try{return new URL(t,r).toString()}catch{return t}};return"string"==typeof t&&t?[{id:"default",url:i(t)}]:Array.isArray(t)?t.filter(t=>t&&"string"==typeof t.id&&"string"==typeof t.url).map(t=>({id:t.id,url:i(t.url)})):[]}var mZ=["stretchX","stretchY","content","textFitWidth","textFitHeight"];async function mq(t,r,i){if("function"!=typeof createImageBitmap)return t;let n=await r(t,i);if(!n.ok)throw new p5(`Failed to load sprite image: ${t} (${n.status})`,t,n.status);return await createImageBitmap(await n.blob(),{premultiplyAlpha:"none"})}function mK(t,r,i){let n=t.search(/[?#]/);return n<0?`${t}${r}${i}`:`${t.slice(0,n)}${r}${i}${t.slice(n)}`}async function mJ(t,r){let i,n=cg("SpriteJSON","json",r);for(let a of(r.pixelRatio??1)>1?["@2x",""]:[""]){let o=mK(t.url,a,".json");try{let i=await n(o,r.fetchOptions);if(!i.ok)throw new p5(`Failed to load sprite: ${o} (${i.status})`,o,i.status);let s=await i.json();return{id:t.id,image:await mq(mK(t.url,a,".png"),cg("SpriteImage","image",r),r.fetchOptions),mapping:function(t){let r={};for(let[i,n]of Object.entries(t||{})){let t={x:n.x,y:n.y,width:n.width,height:n.height,mask:!!n.sdf,pixelRatio:n.pixelRatio||1};for(let r of mZ)void 0!==n[r]&&(t[r]=n[r]);if(!function(t){let r=(t,r)=>{if(void 0===t)return!0;if(!Array.isArray(t))return!1;let i=0;for(let n of t){if(!Array.isArray(n)||2!==n.length||!n.every(Number.isFinite)||n[0]<i||n[1]<n[0]||r<n[1])return!1;i=n[1]}return!0},{content:i,width:n,height:a}=t,o=void 0===i||Array.isArray(i)&&4===i.length&&i.every(Number.isFinite)&&i[0]>=0&&i[0]<=n&&i[1]>=0&&i[1]<=a&&i[2]>=i[0]&&i[2]<=n&&i[3]>=i[1]&&i[3]<=a;return r(t.stretchX,n)&&r(t.stretchY,a)&&o}(t)){Q.A.warn(`[BasemapLayer] Sprite image "${i}" has invalid stretch metadata; skipped`)();continue}r[i]=t}return r}(s)}}catch(t){i=t}}throw i}async function mY(t,r={}){let i=mV(t,r.baseUrl);return(await Promise.all(i.map(t=>mJ(t,r).catch(i=>(r.onError?r.onError(p6("sprite",i,{url:t.url})):Q.A.warn(`[BasemapLayer] Sprite ${t.url} failed to load; its icons are skipped`,i)(),null))))).filter(t=>!!t)}var mX=new WeakMap;function mQ(t){if(!t)return[];let r=mX.get(t);return r||(r=t.flatMap(t=>Object.keys(t.mapping).map(r=>"default"===t.id?r:`${t.id}:${r}`)),mX.set(t,r)),r}function m0(t,r){if(!t||!r)return null;let i=r.indexOf(":");if(i>0){let n=t.find(t=>t.id===r.slice(0,i)),a=r.slice(i+1);if(n?.mapping[a])return{atlas:n,name:a,entry:n.mapping[a]}}let n=t.find(t=>"default"===t.id);return n?.mapping[r]?{atlas:n,name:r,entry:n.mapping[r]}:null}function m1(t){return!!(t.stretchX?.length||t.stretchY?.length)}var m2=new WeakMap,m3=new Set;function m4(t,r){return t&&t.atlas===r.atlas?t:r}function m5({to:t,zoomIn:r,zoomOut:i}){return[t.entry.pixelRatio/r.entry.pixelRatio,t.entry.pixelRatio/i.entry.pixelRatio]}var m6=new Set,m8=new WeakMap;function m9(t,r,i,n,a="fill-pattern"){let o=fs(r,a);if(!o||!n?.length)return[];let s=Math.floor(i),l=mQ(n),u=(t,r)=>{let i,s=o.evaluate(t,r,l),u=null==s?"":String(s);if(!u)return null;let p=m0(n,u);return!p&&(i=`${a}:${u}`,m6.has(i)||(m6.add(i),Q.A.warn(`[BasemapLayer] ${a} "${u}" is not in the style's sprite; skipped`)())),p},p=t=>{let r=u(s,t);if(!r)return null;if(!o.isZoomDependent)return{to:r,zoomIn:r,zoomOut:r};let i=m4(u(s-1,t),r),n=m4(u(s+1,t),r);return{to:r,zoomIn:"fill-pattern"!==a||o.isFeatureDependent||i.name===n.name?i:r,zoomOut:n}};if(!o.isFeatureDependent){let r=p();if(!r)return[];let{to:i,zoomIn:a,zoomOut:o}=r;return[{atlas:i.atlas,atlasIndex:n.indexOf(i.atlas),features:t,getFillPattern:i.name,getPixelRatio:i.entry.pixelRatio,names:[...new Set([i.name,a.name,o.name])].sort(),getFillPatternFade:{zoomIn:a.name,zoomOut:o.name,scales:m5(r)}}]}let c=[n,o.isZoomDependent?s:null],f=m8.get(t);f||(f=new WeakMap,m8.set(t,f));let d=f.get(r);if(d&&d.key.every((t,r)=>t===c[r]))return d.groups;let h=new Map,g=new Map,m=new Map;for(let r of t){let t=p(r);if(!t)continue;let i=t.to;h.set(r,t);let a=g.get(i.atlas);a||(a={atlas:i.atlas,atlasIndex:n.indexOf(i.atlas),features:[],getFillPattern:t=>h.get(t).to.name,getPixelRatio:t=>h.get(t).to.entry.pixelRatio,names:[],getFillPatternFade:{zoomIn:t=>h.get(t).zoomIn.name,zoomOut:t=>h.get(t).zoomOut.name,scales:t=>m5(h.get(t))}},g.set(i.atlas,a),m.set(i.atlas,new Set)),a.features.push(r),a.names.push(i.name,t.zoomIn.name,t.zoomOut.name);let o=m.get(i.atlas);o.add(i.entry.pixelRatio),o.add(t.zoomIn.entry.pixelRatio),o.add(t.zoomOut.entry.pixelRatio)}let y=[...g.values()];for(let t of y)t.names=[...new Set(t.names)].sort();for(let t of y){let r=m.get(t.atlas);1===r.size&&(t.getPixelRatio=[...r][0],t.getFillPatternFade.scales=[1,1])}return f.set(r,{key:c,groups:y}),y}var m7={mipmapFilter:"none",lodMaxClamp:0},ye=new WeakMap;function yt(t){let r="string"==typeof t.getFillPattern||1===t.names.length;return t.patternAtlas??=r?function(t,r){if(0===r.length||r.length>3)return yr(t,r);let i=ye.get(t);i||(i=new Map,ye.set(t,i));let n=JSON.stringify(r),a=i.get(n);return a||(a=yr(t,r),i.set(n,a)),a}(t.atlas,t.names):yr(t.atlas,t.names),t.patternAtlas}function yr(t,r){let i={image:t.image,mapping:t.mapping},n=r.map(r=>t.mapping[r]),a=function(t,r=4096){let i=t.map((t,r)=>r).sort((r,i)=>t[i].height-t[r].height),n=Array(t.length),a=0,o=0,s=0,l=0;for(let u of i){let i=t[u].width+2,p=t[u].height+2;if(a>0&&a+i>r&&(o+=s,a=0,s=0),a+i>r||o+p>r)return null;n[u]=[a+1,o+1],a+=i,s=Math.max(s,p),l=Math.max(l,a)}return{positions:n,width:l,height:o+s}}(n);if(!a)return Q.A.warn("[BasemapLayer] fill-pattern images exceed the pattern atlas size; using the sprite")(),i;let o="string"==typeof t.image?null:function(t,r){if("u">typeof OffscreenCanvas)return new OffscreenCanvas(t,r);if("u">typeof document){let i=document.createElement("canvas");return i.width=t,i.height=r,i}return null}(a.width,a.height),s=o?.getContext("2d",{willReadFrequently:!0});if(!o||!s)return i;let l={};r.forEach((r,i)=>{let o=n[i],{x:u,y:p,width:c,height:f}=o,[d,h]=a.positions[i];for(let r of[-1,0,1])for(let i of[-1,0,1]){let n=0===r?u:r<0?u+c-1:u,a=0===i?p:i<0?p+f-1:p,o=0===r?c:1,l=0===i?f:1,g=d+(0===r?0:r<0?-1:c),m=h+(0===i?0:i<0?-1:f);s.drawImage(t.image,n,a,o,l,g,m,o,l)}l[r]={...o,x:d,y:h}});let u=s.getImageData(0,0,a.width,a.height);return r.forEach((t,r)=>{let[i,o]=a.positions[r],{width:s,height:l}=n[r];!function({data:t,width:r,height:i},[n,a,o,s]=[0,0,r,i]){for(let i=a;i<s;i++)for(let l=n;l<o;l++){let u=(i*r+l)*4;if(0!==t[u+3])continue;let p=0,c=0,f=0,d=0;for(let u=-1;u<=1;u++)for(let h=-1;h<=1;h++){let g=l+h,m=i+u;if(g<n||m<a||g>=o||m>=s)continue;let y=(m*r+g)*4,v=t[y+3];p+=t[y]*v,c+=t[y+1]*v,f+=t[y+2]*v,d+=v}d&&(t[u]=p/d,t[u+1]=c/d,t[u+2]=f/d)}}(u,[i-1,o-1,i+s+1,o+l+1])}),{image:u,mapping:l}}var yi=new WeakMap;function yn(t,r){let i=yi.get(r);if(i)return i;let n=new Map;for(let t of r)for(let r of t.features)n.set(r,t);let a=[],o=new Map;for(let r of t){let t=n.get(r);if(!t)continue;let i=a[a.length-1];if(i?.group!==t){let r=o.get(t)??0;o.set(t,r+1);let n=r?`${t.atlasIndex}-${r}`:`${t.atlasIndex}`;i={group:t,features:[],key:n},a.push(i)}i.features.push(r)}for(let t of a)1===o.get(t.group)&&(t.features=t.group.features);return yi.set(r,a),a}var ya=new WeakMap;function yo(t,r){let i=2**-Math.floor(r),{getPixelRatio:n}=t,{image:a,mapping:o}=yt(t);return{fillPatternAtlas:a,fillPatternMapping:o,fillPatternMask:!1,textureParameters:m7,fillPatternSizeUnits:"common",getFillPattern:t.getFillPattern,getFillPatternScale:"function"==typeof n?t=>i/n(t):i/n,getFillPatternFadeIn:t.getFillPatternFade.zoomIn,getFillPatternFadeOut:t.getFillPatternFade.zoomOut,getFillPatternFadeTransform:ys(t.getFillPatternFade.scales,[0,0])}}function ys(t,r){return"function"==typeof t?i=>[...t(i),...r]:[...t,...r]}function yl(t,r){let i=r.shaderModuleProps?.terrain;if(!i?.dummyHeightMap||!0!==i.terrainSkipRender)return!1;let n=r.renderPass.props.framebuffer;return"webgl"===t.context.device.type&&"drape"===t.state.terrainDrawMode&&(!n||null===n.handle)&&!r.shaderModuleProps.picking?.isActive&&!i.isPicking&&!i.isPickingCover&&!i.terrainCover&&!i.drawToTerrainHeightMap&&!i.useTerrainHeightMap}var yu=class extends lV.A{static layerName="DrapedPathLayer";shouldUpdateState(t){let{changeFlags:r}=t,i=this.state;return!r.propsOrDataChanged&&!r.extensionsChanged&&this.keepsDashDistances()&&i.subdivisionStep===this.getSubdivisionStep()?(i.keptViewport=this.context.viewport,!1):super.shouldUpdateState(t)}updateState(t){let r=this.state;r.keptViewport&&(this.keepsDashDistances()&&(r.pathProjectionScale=this.getPathProjectionScale(r.keptViewport)),r.keptViewport=void 0),super.updateState(t);let{changeFlags:i}=t;r.mercatorUpdate=this.context.viewport instanceof A.A,(void 0===r.flatPaths||i.dataChanged||i.propsChanged||i.updateTriggersChanged||i.extensionsChanged)&&(r.flatPaths=function(t){if(!t)return!1;for(let r=2;r<t.length;r+=3)if(0!==t[r])return!1;return!0}(r.pathTesselator?.get("positions")))}keepsDashDistances(){var t;let{props:r}=this,i=r.data,n=this.state;return!!(n.flatPaths&&n.mercatorUpdate)&&this.context.viewport instanceof A.A&&"cartesian"===r.coordinateSystem&&!r.wrapLongitude&&!i?.attributes&&(!(t=r.modelMatrix)||0===t[2]&&0===t[6]&&0===t[14])&&!!this.getAttributeManager()?.getAttributes().instanceDashOffsets}draw(t){yl(this,t)||super.draw(t)}},yp=class extends Y.A{static layerName="DrapedPolygonLayer";draw(t){yl(this,t)||super.draw(t)}},yc=`#version 300 es
#define SHADER_NAME fill-outline-layer-fragment-shader

precision highp float;

in vec4 vColor;
in vec3 vPixel;
flat in vec4 vEnds;

out vec4 fragColor;

// The specification's e: large enough that e^2 is not lost to rounding a few thousand pixels
// from the origin, small enough not to show.
const vec2 FILL_OUTLINE_NUDGE = vec2(1.0 / 32.0, 1.0 / 1024.0);

float fillOutline_diamondDistance(vec2 offset) {
  return abs(offset.x) + abs(offset.y);
}

/** The least diamond (L1) distance from the pixel center, at the origin, to the segment a to b. */
float fillOutline_segmentDistance(vec2 a, vec2 b) {
  vec2 delta = b - a;
  float distance = min(fillOutline_diamondDistance(a), fillOutline_diamondDistance(b));
  // The distance is piecewise linear along the segment: least at an end or an axis crossing.
  if (delta.x != 0.0) {
    distance = min(distance, fillOutline_diamondDistance(a + delta * clamp(-a.x / delta.x, 0.0, 1.0)));
  }
  if (delta.y != 0.0) {
    distance = min(distance, fillOutline_diamondDistance(a + delta * clamp(-a.y / delta.y, 0.0, 1.0)));
  }
  return distance;
}

/** The opacity of a pixel, at the origin, at its distance from the line through a and b. */
float fillOutline_getFade(vec2 a, vec2 b) {
  vec2 delta = b - a;
  float distance = abs(a.x * b.y - a.y * b.x) / length(delta);
  return 1.0 - smoothstep(0.0, 1.0, distance);
}

void main(void) {
  // The pixel's center: the interpolated position can be that of a sample of the pixel, on a
  // multisampled canvas, anywhere within it.
  vec2 pixel = floor(vPixel.xy / vPixel.z) + 0.5;
  vec2 start = vEnds.xy + FILL_OUTLINE_NUDGE - pixel;
  vec2 end = vEnds.zw + FILL_OUTLINE_NUDGE - pixel;
  if (fillOutline_segmentDistance(start, end) >= 0.5 || fillOutline_diamondDistance(end) < 0.5) {
    discard;
  }
  geometry.uv = vec2(0.0);
  fragColor = vColor;
  fragColor.a *= fillOutline_getFade(start, end);
  DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,yf=[0,1,2,2,1,3];function yd({instanceCount:t,objectStarts:r},i){return[r[i],Math.min(r[i+1]??t,t-1)]}function yh(t,r){let[i,n]=yd(t,r),a=0;for(let r=i;r<n;r++)t.segmentTypes[r]<4&&a++;return a}function yg(t,r,i,n){let{startPositions:a,endPositions:o,indices:s}=t,{positions:l,segmentTypes:u}=r,[p,c]=yd(r,i);for(let t=p;t<c;t++)if(!(u[t]>=4)){for(let r=0;r<4;r++)for(let i=0;i<3;i++)a[12*n+3*r+i]=l[3*t+i],o[12*n+3*r+i]=l[3*t+3+i];for(let t=0;t<6;t++)s[6*n+t]=4*n+yf[t];n++}return n}function ym(t,r){let i={startPositions:new Float64Array(12*t),endPositions:new Float64Array(12*t),indices:new Uint32Array(6*t),vertexStarts:r?r.vertexStarts.slice():[0],indexStarts:r?r.indexStarts.slice():[0]};return r&&(i.startPositions.set(r.startPositions),i.endPositions.set(r.endPositions),i.indices.set(r.indices)),i}function yy(t,r){t.vertexStarts.push(4*r),t.indexStarts.push(6*r)}var yv=class extends u5.A{add(t){super.add(Object.fromEntries(Object.entries(t).map(([t,r])=>[t,{...r,stepMode:"vertex"}])))}addInstanced(t){this.add(t)}},yb=class extends lV.A{static layerName="FillOutlineLayer";getShaders(){let t="getPathTile"in this.props;return{...super.getShaders(),vs:`#version 300 es
#define SHADER_NAME fill-outline-layer-vertex-shader

in vec3 outlineStartPositions;
in vec3 outlineEndPositions;
in vec3 outlineStartPositions64Low;
in vec3 outlineEndPositions64Low;
in float instanceStrokeWidths;
in vec4 instanceColors;
in float rowIndexes;

out vec4 vColor;
// The vertex's position in device pixels, times its clip w, and its clip w: their ratio is
// interpolated linearly in screen space.
out vec3 vPixel;
// The segment's start and end in device pixels.
flat out vec4 vEnds;

const float EPSILON = 0.001;
// The reach of the strip past the segment, in pixels, along each axis: a pixel the line draws has
// its center within half a pixel of the segment, and its edges within another half.
const float FILL_OUTLINE_REACH = 1.05;

/** A position in clip space, as the layer's extensions move it. Sets \`geometry.position\`. */
vec4 fillOutline_getClipPosition(vec3 position, vec3 position64Low) {
  geometry.worldPosition = position;
  vec3 tileOffset = ${t?"vec3(instancePathTile.yz, 0.0)":"vec3(0.0)"};
  // Project once: each inlined \`project_position\` copy costs link time on mobile GPUs.
  vec3 commonPosition = project_position(position, position64Low);
  // Use the same projection as an ordinary tile for a zero offset: add no offset. On Metal,
  // a variable zero offset can move an outline across a tile edge at pitch.
  if (!all(equal(tileOffset, vec3(0.0)))) {
    // The offset is east-north-up. On a globe, rotate it onto the surface.
    mat3 rotation;
    commonPosition += project_needs_rotation(commonPosition, rotation) ? rotation * tileOffset : tileOffset;
  }
  geometry.position = vec4(commonPosition, 1.0);
  vec4 clipPosition = project_common_position_to_clipspace(geometry.position);
  DECKGL_FILTER_GL_POSITION(clipPosition, geometry);
  return clipPosition;
}

/** Moves a point behind the camera along the segment to just in front of it. */
vec4 fillOutline_clip(vec4 position, vec4 other) {
  if (position.w < EPSILON) {
    float ratio = (EPSILON - other.w) / (position.w - other.w);
    return other + (position - other) * ratio;
  }
  return position;
}

vec2 fillOutline_toPixels(vec4 clipPosition) {
  return (clipPosition.xy / clipPosition.w * 0.5 + 0.5) * project.viewportSize;
}

/** Whether the ground under a common position faces away from the camera, on a globe. */
bool fillOutline_isFarSide(vec3 commonPosition) {
  if (project.projectionMode != PROJECTION_MODE_GLOBE && project.projectionMode != PROJECTION_MODE_GLOBE_METER_OFFSETS) {
    return false;
  }
  vec3 normal = normalize(commonPosition);
  mat4 matrix = project.viewProjectionMatrix;
  vec3 wRow = vec3(matrix[0][3], matrix[1][3], matrix[2][3]);
  // An orthographic camera looks along the direction in which depth grows.
  return dot(wRow, wRow) == 0.0
    ? dot(normal, vec3(matrix[0][2], matrix[1][2], matrix[2][2])) > 0.0
    : dot(normal, project.cameraPosition) < GLOBE_RADIUS;
}

void main() {
  geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
  int corner = gl_VertexID % 4;
  bool isEnd = corner >= 2;
  float side = corner % 2 == 0 ? -1.0 : 1.0;

  // The other end first, so that \`geometry\` holds this vertex's own end for the later hooks.
  // Select the inputs, not the calls: one inlined projection for each end.
  vec4 other = fillOutline_getClipPosition(
    isEnd ? outlineStartPositions : outlineEndPositions,
    isEnd ? outlineStartPositions64Low : outlineEndPositions64Low
  );
  vec3 otherCommon = geometry.position.xyz;
  vec4 own = fillOutline_getClipPosition(
    isEnd ? outlineEndPositions : outlineStartPositions,
    isEnd ? outlineEndPositions64Low : outlineStartPositions64Low
  );
  // Both ends give the same sum, so the four vertices of a strip agree.
  bool isFarSide = fillOutline_isFarSide(geometry.position.xyz + otherCommon);
  bool isVisible = own.w >= EPSILON || other.w >= EPSILON;
  own = fillOutline_clip(own, other);
  other = fillOutline_clip(other, own);

  float widthPixels = clamp(
    project_size_to_pixel(instanceStrokeWidths * path.widthScale, path.widthUnits),
    path.widthMinPixels, path.widthMaxPixels
  ) / 2.0;
  vec3 size = vec3(project_pixel_size(vec2(widthPixels)), 0.0);
  DECKGL_FILTER_SIZE(size, geometry);

  vec2 ownPixels = fillOutline_toPixels(own);
  vec2 otherPixels = fillOutline_toPixels(other);
  vec2 startPixels = isEnd ? otherPixels : ownPixels;
  vec2 endPixels = isEnd ? ownPixels : otherPixels;
  vec2 delta = endPixels - startPixels;
  bool isXMajor = abs(delta.x) >= abs(delta.y);
  float majorLength = isXMajor ? abs(delta.x) : abs(delta.y);
  // Counterclockwise: the side below a segment that runs in +x is -y, that of one in +y is +x.
  vec2 minorAxis = isXMajor ? vec2(0.0, -sign(delta.x)) : vec2(sign(delta.y), 0.0);
  if (isFarSide) {
    minorAxis = -minorAxis;
  }
  vec2 along = delta / max(majorLength, EPSILON) * FILL_OUTLINE_REACH;
  vec2 offsetPixels = along * (isEnd ? 1.0 : -1.0) + minorAxis * side * FILL_OUTLINE_REACH;

  gl_Position = own + vec4(offsetPixels / project.viewportSize * 2.0 * own.w, 0.0, 0.0);
  vPixel = vec3((ownPixels + offsetPixels) * gl_Position.w, gl_Position.w);
  vEnds = vec4(startPixels, endPixels);

  vColor = vec4(instanceColors.rgb, instanceColors.a * layer.opacity);
  DECKGL_FILTER_COLOR(vColor, geometry);

  // Outside the clip volume: a line without width, a segment of no length on screen, or one behind
  // the camera.
  if (size.x <= 0.0 || majorLength == 0.0 || !isVisible) {
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
  }
}
`,fs:yc,source:`const EPSILON: f32 = 0.001;
const FILL_OUTLINE_REACH: f32 = 1.05;
const FILL_OUTLINE_NUDGE = vec2<f32>(1.0 / 32.0, 1.0 / 1024.0);

struct Attributes {
  @builtin(vertex_index) vertexIndex: u32,
  @location(0) outlineStartPositions: vec3<f32>,
  @location(1) outlineEndPositions: vec3<f32>,
  @location(2) outlineStartPositions64Low: vec3<f32>,
  @location(3) outlineEndPositions64Low: vec3<f32>,
  @location(4) instanceStrokeWidths: f32,
  @location(5) instanceColors: vec4<f32>,
  @location(6) rowIndexes: u32,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) vColor: vec4<f32>,
  @location(1) @interpolate(linear) vPixel: vec2<f32>,
  @location(2) @interpolate(flat) vEnds: vec4<f32>,
  @location(3) @interpolate(flat) pickingColor: vec3<f32>,
};

fn fillOutline_getClipPosition(position: vec3<f32>, position64Low: vec3<f32>) -> vec4<f32> {
  geometry.worldPosition = position;
  let tileOffset = ${t?"vec3<f32>(instancePathTile.yz, 0.0)":"vec3<f32>(0.0)"};
  let projection = project_position_to_clipspace_and_commonspace(position, position64Low, tileOffset);
  geometry.position = projection.commonPosition;
  var clipPosition = projection.clipPosition;
  DECKGL_FILTER_GL_POSITION(&clipPosition, geometry);
  return clipPosition;
}

fn fillOutline_clip(position: vec4<f32>, other: vec4<f32>) -> vec4<f32> {
  if (position.w < EPSILON) {
    let ratio = (EPSILON - other.w) / (position.w - other.w);
    return other + (position - other) * ratio;
  }
  return position;
}

fn fillOutline_toPixels(clipPosition: vec4<f32>) -> vec2<f32> {
  return (clipPosition.xy / clipPosition.w * 0.5 + 0.5) * project.viewportSize;
}

fn fillOutline_isFarSide(commonPosition: vec3<f32>) -> bool {
  if (project.projectionMode != PROJECTION_MODE_GLOBE && project.projectionMode != PROJECTION_MODE_GLOBE_METER_OFFSETS) {
    return false;
  }
  let normal = normalize(commonPosition);
  let matrix = project.viewProjectionMatrix;
  let wRow = vec3<f32>(matrix[0][3], matrix[1][3], matrix[2][3]);
  if (dot(wRow, wRow) == 0.0) {
    return dot(normal, vec3<f32>(matrix[0][2], matrix[1][2], matrix[2][2])) > 0.0;
  }
  return dot(normal, project.cameraPosition) < GLOBE_RADIUS;
}

fn fillOutline_diamondDistance(offset: vec2<f32>) -> f32 {
  return abs(offset.x) + abs(offset.y);
}

fn fillOutline_getFade(a: vec2<f32>, b: vec2<f32>) -> f32 {
  let distance = abs(a.x * b.y - a.y * b.x) / length(b - a);
  return 1.0 - smoothstep(0.0, 1.0, distance);
}

fn fillOutline_segmentDistance(a: vec2<f32>, b: vec2<f32>) -> f32 {
  let delta = b - a;
  var distance = min(fillOutline_diamondDistance(a), fillOutline_diamondDistance(b));
  if (delta.x != 0.0) {
    distance = min(distance, fillOutline_diamondDistance(a + delta * clamp(-a.x / delta.x, 0.0, 1.0)));
  }
  if (delta.y != 0.0) {
    distance = min(distance, fillOutline_diamondDistance(a + delta * clamp(-a.y / delta.y, 0.0, 1.0)));
  }
  return distance;
}

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.rowIndexes);
  let corner = attributes.vertexIndex % 4u;
  let isEnd = corner >= 2u;
  let side = select(1.0, -1.0, corner % 2u == 0u);

  // Select the inputs, not the calls: one projection for each end.
  var other = fillOutline_getClipPosition(
    select(attributes.outlineEndPositions, attributes.outlineStartPositions, isEnd),
    select(attributes.outlineEndPositions64Low, attributes.outlineStartPositions64Low, isEnd)
  );
  let otherCommon = geometry.position.xyz;
  var own = fillOutline_getClipPosition(
    select(attributes.outlineStartPositions, attributes.outlineEndPositions, isEnd),
    select(attributes.outlineStartPositions64Low, attributes.outlineEndPositions64Low, isEnd)
  );
  let isFarSide = fillOutline_isFarSide(geometry.position.xyz + otherCommon);
  let isVisible = own.w >= EPSILON || other.w >= EPSILON;
  own = fillOutline_clip(own, other);
  other = fillOutline_clip(other, own);

  let widthPixels = clamp(
    project_unit_size_to_pixel(attributes.instanceStrokeWidths * path.widthScale, path.widthUnits),
    path.widthMinPixels,
    path.widthMaxPixels
  ) / 2.0;
  var size = vec3<f32>(project_pixel_size_float(widthPixels), project_pixel_size_float(widthPixels), 0.0);
  DECKGL_FILTER_SIZE(&size, geometry);

  let ownPixels = fillOutline_toPixels(own);
  let otherPixels = fillOutline_toPixels(other);
  let startPixels = select(ownPixels, otherPixels, isEnd);
  let endPixels = select(otherPixels, ownPixels, isEnd);
  let delta = endPixels - startPixels;
  let isXMajor = abs(delta.x) >= abs(delta.y);
  let majorLength = select(abs(delta.y), abs(delta.x), isXMajor);
  let minorAxis = select(vec2<f32>(sign(delta.y), 0.0), vec2<f32>(0.0, -sign(delta.x)), isXMajor)
    * select(1.0, -1.0, isFarSide);
  let along = delta / max(majorLength, EPSILON) * FILL_OUTLINE_REACH;
  let offsetPixels = along * select(-1.0, 1.0, isEnd) + minorAxis * side * FILL_OUTLINE_REACH;

  varyings.position = own + vec4<f32>(offsetPixels / project.viewportSize * 2.0 * own.w, 0.0, 0.0);
  varyings.vPixel = ownPixels + offsetPixels;
  varyings.vEnds = vec4<f32>(startPixels, endPixels);
  varyings.vColor = vec4<f32>(attributes.instanceColors.rgb, attributes.instanceColors.a * layer.opacity);
  DECKGL_FILTER_PATH_COLOR_VERTEX(&varyings.vColor, vec2<f32>(0.0), 0.0);
  varyings.pickingColor = geometry.pickingColor;

  if (size.x <= 0.0 || majorLength == 0.0 || !isVisible) {
    varyings.position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
  }
  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  let pixel = floor(varyings.vPixel) + 0.5;
  let start = varyings.vEnds.xy + FILL_OUTLINE_NUDGE - pixel;
  let end = varyings.vEnds.zw + FILL_OUTLINE_NUDGE - pixel;
  if (fillOutline_segmentDistance(start, end) >= 0.5 || fillOutline_diamondDistance(end) < 0.5) {
    discard;
  }
  fragmentGeometry.uv = vec2<f32>(0.0);
  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(varyings.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    return vec4<f32>(varyings.pickingColor, 1.0);
  }
  var color = varyings.vColor;
  color.a *= fillOutline_getFade(start, end);
  if (picking.isHighlightActive > 0.5) {
    let selected = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - selected))) {
      let alpha = picking.highlightColor.a;
      let blendedAlpha = alpha + color.a * (1.0 - alpha);
      let ratio = alpha / max(blendedAlpha, 0.000001);
      color = vec4<f32>(mix(color.rgb, picking.highlightColor.rgb, ratio), blendedAlpha);
    }
  }
  DECKGL_FILTER_COLOR(&color, fragmentGeometry);
  return deckgl_premultiplied_alpha(color);
}
`}}_getAttributeManager(){let{device:t,stats:r,timeline:i}=this.context;return new yv(t,{id:this.props.id,stats:r,timeline:i})}initializeState(){super.initializeState();let t=this.getAttributeManager();t.remove(["vertexPositions","pathPositions","instanceTypes"]);let r=this.use64bitPositions();t.add({indices:{size:1,isIndexed:!0,noAlloc:!0,update:this.calculateOutlineIndices},outlineStartPositions:{...this.usePositionTransforms(),size:3,type:"float64",fp64:r,transition:!1,noAlloc:!0,update:this.calculateOutlineStartPositions},outlineEndPositions:{...this.usePositionTransforms(),size:3,type:"float64",fp64:r,transition:!1,noAlloc:!0,update:this.calculateOutlineEndPositions}});let{pathTesselator:i}=this.state,n=i.updateGeometry;i.updateGeometry=t=>{n.call(i,t);let r=this.state.outlineChanged,{dataChanged:a}=t;this.state.outlineChanged=!Array.isArray(a)||!0===r||[...r||[],...a]}}updateState(t){super.updateState(t);let r=this.state.outlineChanged;if(r){let{pathTesselator:t,outline:i}=this.state,n={positions:t.get("positions")??[],segmentTypes:t.get("segmentTypes")??[],instanceCount:t.instanceCount,objectStarts:t.vertexStarts,objectCount:t.vertexStarts.length-1},a=!0!==r&&i?function(t,r,i){let n=t.vertexStarts.length-1;if(r.objectCount<n)return null;let a=r=>(t.vertexStarts[r+1]-t.vertexStarts[r])/4,o=[];for(let{startRow:t,endRow:s=1/0}of i)for(let i=Math.max(t,0);i<Math.min(s,n);i++){if(yh(r,i)!==a(i))return null;o.push(i)}if(n&&r.objectCount>n&&yh(r,n-1)!==a(n-1))return null;let s=t.vertexStarts[n]/4,l=[];for(let t=n;t<r.objectCount;t++)l.push(s+=yh(r,t));let u=ym(s,t);for(let t of o)yg(u,r,t,u.vertexStarts[t]/4);let p=t.vertexStarts[n]/4;for(let t=n;t<r.objectCount;t++)p=yg(u,r,t,p),yy(u,l[t-n]);return u}(i,n,r):null,o=a??function(t){let r=0;for(let i=0;i+1<t.instanceCount;i++)t.segmentTypes[i]<4&&r++;let i=ym(r),n=0;for(let r=0;r<t.objectCount;r++)n=yg(i,t,r,n),yy(i,n);return i}(n);this.setState({outline:o,outlineChanged:!1,numInstances:o.vertexStarts[o.vertexStarts.length-1],startIndices:o.vertexStarts});let s=(i?.vertexStarts.length??1)-1;a?n.objectCount>s&&this.getAttributeManager().invalidateAll({startRow:s,endRow:n.objectCount}):this.getAttributeManager().invalidateAll()}}getBounds(){return"webgpu"===this.context.device.type?null:this.getAttributeManager()?.getBounds(["outlineStartPositions"])??null}draw(t){yl(this,t)||(this.state.model?.setVertexCount(this.state.outline?.indices.length??0),super.draw(t))}_getModel(){return new lb.K(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),topology:"triangle-list",vertexCount:0,isInstanced:!1})}calculateOutlineIndices(t){t.startIndices=this.state.outline?.indexStarts??null,t.value=this.state.outline?.indices??new Uint32Array(0)}calculateOutlineStartPositions(t){t.startIndices=this.state.outline?.vertexStarts??null,t.value=this.state.outline?.startPositions??new Float64Array(0)}calculateOutlineEndPositions(t){t.startIndices=this.state.outline?.vertexStarts??null,t.value=this.state.outline?.endPositions??new Float64Array(0)}};function yx(t){return(t.props?.extensions??[]).some(t=>!!t.opts?.offset)}function yw(t){return`fn ${t}(a: vec2<f32>, b: vec2<f32>, delta: vec2<f32>, cap: bool) -> f32 {
  if (cap || path.jointType > 0.5 || length(a) == 0.0 || length(b) == 0.0) {
    return -1.0;
  }
  let first = normalize(a);
  let second = normalize(b);
  let sine = sqrt(max(0.5 + 0.5 * dot(first, second), 0.0));
  let miter = 1.0 / max(sine, 0.001);
  let outward = first - second;
  if (miter <= path.miterLimit + 1.0 || length(outward) == 0.0) {
    return -1.0;
  }
  return dot(delta, normalize(outward)) - select(sine, 0.0, miter > 2.0);
}`}function y_(t){return`fn ${t}(p: Attributes, count: u32) -> array<vec3<f32>, 4> {
  var points = array<vec3<f32>, 4>(
    p.instanceStartPositions, p.instanceEndPositions, p.instanceLeftPositions, p.instanceRightPositions
  );
  var low = array<vec3<f32>, 4>(
    p.instanceStartPositions64Low, p.instanceEndPositions64Low,
    p.instanceLeftPositions64Low, p.instanceRightPositions64Low
  );
  let limit = count + u32(path.jointType < 0.0);
  for (var i = 0u; i < limit; i++) {
    points[i] = project_position_vec3_f64(points[i], low[i]);
  }
  return points;
}`}function yS(t){return{name:"lineShape",module:{name:"lineShape",source:`
struct LineShapeUniforms { squareCap: f32 };
@group(0) @binding(auto) var<uniform> lineShape: LineShapeUniforms;

${yw("lineShape_cut")}
${y_("lineShape_projectPoints")}
`,uniformTypes:{squareCap:"f32"}},interStageVariables:t?{}:{lineShape_distance:{type:"vec2<f32>"}},injections:{"wgsl:vs:#decl":"var<private> lineShape_input: Attributes; var<private> lineShape_width: f32;"+(t?" var<private> lineShape_distance: vec2<f32>;":""),"wgsl:vs:#main-start":"lineShape_input = attributes;","wgsl:vs:DECKGL_PATH_STYLE_COORDINATES":"lineShape_width = halfWidth;","wgsl:vs:DECKGL_FILTER_GL_POSITION":`
{
  let p = lineShape_input;
  let width = lineShape_width;
  if (path.billboard == 0 && width > 0.0) {
#ifdef PATH_STYLE_OFFSET
    let points = lineShape_projectPoints(p, 2u);
#else
    let points = lineShape_projectPoints(p, 4u);
#endif
    let start = points[0];
    let end = points[1];
    let first = p.instanceTypes == 1.0 || p.instanceTypes == 3.0;
    let last = p.instanceTypes == 2.0 || p.instanceTypes == 3.0;
    let atEnd = p.positions.x > 0.0;
    let rotation = project_needs_rotation(select(start, end, atEnd));
    var local = mat3x3<f32>(1,0,0,0,1,0,0,0,1);
    if (rotation.needsRotation) { local = rotation.transform; }
    let segment = ((end - start) * local).xy;
    if (lineShape.squareCap > 0.5 && length(segment) > 0.0 && select(first, last, atEnd)) {
      var reach = width;
#ifdef PATH_STYLE_OFFSET
      reach /= abs(instanceOffsets * 2.0) + 1.0;
      if (instanceOffsetAndCap.y != 0.0) { reach = project_pixel_size_float(abs(instanceOffsetAndCap.y)); }
#endif
      let extension = local * vec3<f32>(normalize(segment) * select(-reach, reach, atEnd), 0.0);
      *position += project.viewProjectionMatrix * vec4<f32>(extension, 0.0);
    }
#ifndef PATH_STYLE_OFFSET
    let left = points[2];
    let right = points[3];
    lineShape_distance = vec2<f32>(
      lineShape_cut(((start-left)*local).xy, segment, ((geometry.position.xyz-start)*local).xy / width, first),
      lineShape_cut(segment, ((right-end)*local).xy, ((geometry.position.xyz-end)*local).xy / width, last)
    );
#endif
  }
}
`,"wgsl:fs:DECKGL_PATH_STYLE_COLOR":"if (any(lineShape_distance > vec2<f32>(0.0))) { discard; }"}}}var yP={name:"lineOffset",module:{name:"lineOffset",source:`
struct LineOffsetUniforms { capRing: f32 };
@group(0) @binding(auto) var<uniform> lineOffset: LineOffsetUniforms;

${yw("lineOffset_cut")}
${y_("lineOffset_projectPoints")}
fn lineOffset_corner(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
  let scale = 1.0 + dot(a, b);
  let axis = select(a, (a + b) / max(scale, 0.000002), scale > 0.000002);
  return vec2<f32>(axis.y, -axis.x);
}
`,uniformTypes:{capRing:"f32"}},interStageVariables:{lineOffset_delta:{type:"vec4<f32>"},lineOffset_limits:{type:"vec4<f32>"},lineOffset_radii:{type:"vec2<f32>"}},injections:{"wgsl:vs:#decl":"var<private> instanceOffsets: f32; var<private> lineOffset_input: Attributes;","wgsl:vs:#main-start":"instanceOffsets = instanceOffsetAndCap.x; lineOffset_input = attributes;","wgsl:vs:DECKGL_PATH_STYLE_COORDINATES":`
{
  let p = lineOffset_input;
  let center = 2.0 * instanceOffsets;
  let width = halfWidth / (abs(center) + 1.0);
  if (path.billboard == 0 && width > 0.0) {
    let points = lineOffset_projectPoints(p, 4u);
    let start = points[0];
    let end = points[1];
    let left = points[2];
    let right = points[3];
    let rotation = project_needs_rotation(select(start, end, p.positions.x > 0.0));
    var local = mat3x3<f32>(1,0,0,0,1,0,0,0,1);
    if (rotation.needsRotation) { local = rotation.transform; }
    let before = ((start - left) * local).xy;
    let after = ((right - end) * local).xy;
    let segment = ((end - start) * local).xy;
    let dir = normalize(segment);
    let first = p.instanceTypes == 1.0 || p.instanceTypes == 3.0 || length(before) == 0.0;
    let last = p.instanceTypes == 2.0 || p.instanceTypes == 3.0 || length(after) == 0.0;
    let a = select(normalize(before), dir, first);
    let b = select(normalize(after), dir, last);
    let ring = lineOffset.capRing > 0.5;
    let edge = project_pixel_size_float(instanceOffsetAndCap.y) / width;
    let gap = select(-sign(edge) * (abs(edge) - 1.0), 0.0, ring);
    let outer = abs(gap) + 1.0;
    let inner = select(max(abs(gap) - 1.0, 0.0), abs(edge), ring);
    lineOffset_radii = vec2<f32>(outer, inner);
    let q0 = ((geometry.position.xyz-start)*local).xy / width - (center + select(gap,0.0,first))*lineOffset_corner(a,dir);
    let q1 = ((geometry.position.xyz-end)*local).xy / width - (center + select(gap,0.0,last))*lineOffset_corner(dir,b);
    lineOffset_delta = vec4<f32>(q0, q1);
    let round0 = select(path.jointType, path.capType, first) > 0.5 && (!ring || first);
    let round1 = select(path.jointType, path.capType, last) > 0.5 && (!ring || last);
    lineOffset_limits = vec4<f32>(
      select(-1.0, dot(q0, -dir), round0), select(-1.0, dot(q1, dir), round1),
      lineOffset_cut(a, dir, q0 / outer, first), lineOffset_cut(dir, b, q1 / outer, last)
    );
    // PathLayer uses y outside the segment to clip the unshifted join. Dashes have a separate coordinate.
    if (!first) { (*pathPosition).y = max((*pathPosition).y, 0.0); }
    if (!last) { (*pathPosition).y = min((*pathPosition).y, *pathLength); }
  }
}
`,"wgsl:fs:#decl":"var<private> lineOffset_coverage: f32;","wgsl:fs:#main-start":`
{
  let r = vec2<f32>(length(lineOffset_delta.xy), length(lineOffset_delta.zw));
  // Differentiate the vector before measuring its radius, including at the center.
  let normal = lineOffset_delta / max(r.xxyy, vec4<f32>(1e-6));
  let dx = dpdx(lineOffset_delta);
  let dy = dpdy(lineOffset_delta);
  let gradient = max(vec2<f32>(
    length(vec2<f32>(dot(dx.xy, normal.xy), dot(dy.xy, normal.xy))),
    length(vec2<f32>(dot(dx.zw, normal.zw), dot(dy.zw, normal.zw)))
  ), vec2<f32>(1e-6));
  let radii = lineOffset_radii;
  let beyond = lineOffset_limits.xy > vec2<f32>(0.0);
  let bevel = lineOffset_limits.zw;
  let chord = clamp(vec2<f32>(0.5) - bevel / max(fwidth(bevel), vec2<f32>(1e-6)), vec2<f32>(0.0), vec2<f32>(1.0));
  let distance = min(radii.x - r, r - radii.y);
  let fade = clamp(distance / gradient + 0.5, vec2<f32>(0.0), vec2<f32>(1.0));
  let coverage = select(chord, fade, beyond);
  lineOffset_coverage = min(coverage.x, coverage.y);
  if (lineOffset.capRing > 0.5) {
    let radius = select(r.y, r.x, beyond.x);
    let slope = select(gradient.y, gradient.x, beyond.x);
    let blur = lineBlur_values.x;
    let hole = clamp(((radius - radii.y) / slope + blur + 0.5) / (blur + 1.0), 0.0, 1.0);
    let outside = clamp(((radii.x - radius) / slope + 0.5) / (blur + 1.0), 0.0, 1.0);
    lineOffset_coverage = select(0.0, min(hole / max(outside, 1e-6), 1.0), any(beyond));
  }
}
`,"wgsl:fs:DECKGL_PATH_STYLE_COLOR":`
if (lineOffset_coverage <= 0.0) { discard; }
if (picking.isActive <= 0.5) { (*color).a *= lineOffset_coverage; }
`}},yL=`layout(std140) uniform lineBlurUniforms {
  float blur;
  float gapOffset;
  float gapSide;
} lineBlur;
`,yT=class extends lS.A{static extensionName="LineBlurExtension";static defaultProps={getBlur:{type:"accessor",value:0},blurGapSide:0,blurGapOffset:0};constructor({perFeature:t=!1}={}){super({perFeature:t})}initializeState(t,r){yM(this)&&r.opts.perFeature&&this.getAttributeManager()?.addInstanced({instanceLineBlur:{size:1,accessor:"getBlur",defaultValue:0}})}updateState(t,r){if(!yM(this))return;let{getBlur:i,blurGapSide:n,blurGapOffset:a}=this.props,o={blur:r.opts.perFeature?0:Math.max(0,Number(i)||0),gapOffset:Number(a)||0,gapSide:Math.sign(Number(n)||0)};this.setShaderModuleProps({lineBlur:o})}getShaders(t){return yM(this)?"webgpu"===this.context.device.type?{plugins:[function(t,r=!1){let i=t||r;return{name:"lineBlur",module:{name:"lineBlur",source:`
struct LineBlurUniforms { blur: f32, gapOffset: f32, gapSide: f32 };
@group(0) @binding(auto) var<uniform> lineBlur: LineBlurUniforms;
`,uniformTypes:{blur:"f32",gapOffset:"f32",gapSide:"f32"}},vertexInputs:t?{instanceLineBlur:"f32"}:{},interStageVariables:i?{lineBlur_values:{type:"vec3<f32>"}}:{},injections:{"wgsl:vs:DECKGL_PATH_STYLE_COORDINATES":`
{
  var center = 0.0;
  var side = 0.0;
#ifdef PATH_STYLE_OFFSET
  let radius = halfWidth * project.scale / (abs(instanceOffsets * 2.0) + 1.0);
  if (radius > 0.0) {
    center = 2.0 * instanceOffsets - lineBlur.gapOffset / radius;
    if (abs(center) * radius > 0.001) { side = lineBlur.gapSide; }
  }
#endif
  lineBlur_values = vec3<f32>(${t?"instanceLineBlur":"lineBlur.blur"} * project.devicePixelRatio, center, side);
}
`,"wgsl:fs:#decl":"var<private> lineBlur_edge: f32;"+(i?"":" var<private> lineBlur_values: vec3<f32>;"),"wgsl:fs:#main-start":(i?"":`
lineBlur_values = vec3<f32>(lineBlur.blur * project.devicePixelRatio, 0.0, 0.0);
`)+`
#ifdef ANTIALIASING
{
  let x = varyings.vPathPosition.x;
  let corner = length(varyings.vCornerOffset);
  let bodyPixels = (1.0 - abs(x)) / max(length(vec2<f32>(dpdx(x), dpdy(x))), 1e-6);
  let normal = varyings.vCornerOffset / max(corner, 1e-6);
  let slope = vec2<f32>(dot(normal, dpdx(varyings.vCornerOffset)), dot(normal, dpdy(varyings.vCornerOffset)));
  let cornerPixels = (1.0 - corner) / max(length(slope), 1e-6);
  let outside = varyings.vPathPosition.y < 0.0 || varyings.vPathPosition.y > varyings.vPathLength;
  lineBlur_edge = select(bodyPixels, min(bodyPixels, cornerPixels), outside && varyings.vJointType > 0.5);
}
#endif
`,"wgsl:fs:DECKGL_PATH_STYLE_COLOR":`
#ifdef ANTIALIASING
{
  if (lineBlur_values.z * (pathPosition.x - lineBlur_values.y) > 0.0) { discard; }
  if (pathCoverage > 0.0 && picking.isActive <= 0.5) {
    let fade = clamp((lineBlur_edge + 0.5) / (lineBlur_values.x + 1.0), 0.0, 1.0);
    (*color).a *= fade / pathCoverage;
  }
}
#endif
`}}}(t.opts.perFeature,yx(this))]}:{plugins:[dc({name:"lineBlur",inject:{"vs:#decl":`${yL}
#ifdef LINE_BLUR_PER_FEATURE
in float instanceLineBlur;
#endif
out float lineBlur_blur;
out float lineBlur_gapCenter;
out float lineBlur_gapSide;
out float lineBlur_padPixels;
// The line's width over the drawn stroke's (see DECKGL_FILTER_SIZE).
float lineBlur_widthRatio = 1.0;
`,"vs:DECKGL_FILTER_SIZE":`
  lineBlur_padPixels = 0.0;
#ifndef PATH_STYLE_OFFSET
  if (size.x > 0.0) {
    // \`size\` is half the stroke's width.
    vec2 lineBlur_pad = vec2(0.5 / project.devicePixelRatio);
    lineBlur_pad = path.billboard ? lineBlur_pad : project_pixel_size(lineBlur_pad);
    lineBlur_widthRatio = size.x / (size.x + lineBlur_pad.x);
    size.xy += lineBlur_pad;
    lineBlur_padPixels = 0.5;
  }
#endif
`,"vs:#main-end":`
#if defined(DASH_ENABLED) && !defined(PATH_STYLE_OFFSET)
  // PathStyleExtension measured the dashes in the drawn stroke's widths, MapLibre in the line's.
  // Offset lines are not widened, and keep the dash phase that the offset shader corrects.
  pathStyle_dashArray *= lineBlur_widthRatio;
#ifdef DASH_MODE_PATH
  float lineBlur_dashUnit = pathStyle_dashArray.x + pathStyle_dashArray.y;
  float lineBlur_dashPeriod = pathStyle.dashAlignMode == 0.0
    ? lineBlur_dashUnit
    : pathStyle_dashPathLength / max(round(pathStyle_dashPathLength / max(lineBlur_dashUnit, 0.0001)), 1.0);
  pathStyle_dashOffset = lineBlur_dashPeriod > 0.0 ? mod(dashOffsetAndLength.x, lineBlur_dashPeriod) : 0.0;
#endif
#endif
#ifdef LINE_BLUR_PER_FEATURE
  lineBlur_blur = instanceLineBlur;
#else
  lineBlur_blur = lineBlur.blur;
#endif
  // In device pixels.
  lineBlur_blur *= project.devicePixelRatio;
  // The gap's center across the stroke, in the units of vPathPosition.x: half the drawn width
  // from the stroke's center. PathStyleExtension puts the path at 2 * instanceOffsets, and
  // vPathPosition.x runs the other way to the offset.
  lineBlur_gapCenter = 0.0;
  lineBlur_gapSide = 0.0;
#ifdef PATH_STYLE_OFFSET
  if (widthPixels.x > 0.0) {
    lineBlur_gapCenter = 2.0 * instanceOffsets - lineBlur.gapOffset / widthPixels.x;
    // A path without a gap draws one line, centered on the gap's center: it is not clipped. A
    // line of a gap is always off the center, by at least 0.01 pixels (MIN_GAP_LINE_CENTER).
    if (abs(lineBlur_gapCenter) * widthPixels.x > 0.001) {
      lineBlur_gapSide = lineBlur.gapSide;
    }
  }
#endif
`,"fs:#decl":`${yL}
in float lineBlur_blur;
in float lineBlur_gapCenter;
in float lineBlur_gapSide;
in float lineBlur_padPixels;
`,"fs:#main-start":`
  float lineBlur_bodyGradient = max(
    length(vec2(dFdx(vPathPosition.x), dFdy(vPathPosition.x))), 1e-6
  );
  float lineBlur_cornerCoord = length(vCornerOffset);
  float lineBlur_cornerGradient = max(
    length(vec2(dFdx(lineBlur_cornerCoord), dFdy(lineBlur_cornerCoord))), 1e-6
  );
`,"fs:#main-end":`
#ifdef ANTIALIASING
  // The gap's other line draws past its center.
  if (lineBlur_gapSide * (vPathPosition.x - lineBlur_gapCenter) > 0.0) {
    discard;
  }
  float lineBlur_coverage = smoothedge(0.0, edgePixels);
  // In device pixels, as edgePixels. A round cap or join is bounded by both its circle and the
  // stroke's width, as PathLayer bounds it.
  float lineBlur_edgePixels = (1.0 - abs(vPathPosition.x)) / lineBlur_bodyGradient;
  if (isRound && isCorner) {
    lineBlur_edgePixels = min(
      lineBlur_edgePixels, (1.0 - lineBlur_cornerCoord) / lineBlur_cornerGradient
    );
  }
  lineBlur_edgePixels -= lineBlur_padPixels;
  // Picking colors keep the coverage PathLayer gave them.
  float lineBlur_fade = lineBlur_coverage;
  if (lineBlur_coverage > 0.0 && !bool(picking.isActive)) {
    lineBlur_fade = clamp(
      (lineBlur_edgePixels + 0.5) / (lineBlur_blur + 1.0), 0.0, 1.0
    );
    fragColor.a *= lineBlur_fade / lineBlur_coverage;
  }
#endif
`},uniformTypes:{blur:"f32",gapOffset:"f32",gapSide:"f32"}})],defines:{LINE_BLUR_ENABLED:!0,LINE_BLUR_PER_FEATURE:t.opts.perFeature}}:{}}};function yM(t){return"pathTesselator"in(t.state||{})}function yA(t,r,i){return t>0&&r>0?t+Math.max(0,i):t}var yz=new Map,yC=[],yk=new WeakMap,yO=!1,yE={name:"lineDash",module:{name:"lineDash",source:"@group(0) @binding(auto) var<storage, read> lineDash_patterns: array<vec4<f32>>;"},injections:{"wgsl:vs:DECKGL_PATH_STYLE_COORDINATES":`
#ifdef DASH_MODE_PATH
  if (instanceDashArrays.y < 0.0) {
    pathStyle_dashArray.y = instanceDashArrays.y;
    pathStyle_dashOffset = pathStyle_mod(offsetAndLength.x, max(pathStyle_dashArray.x, 0.0001));
  }
#endif
`,"wgsl:fs:#decl":"var<private> lineDash_coverage: f32;","wgsl:fs:#main-start":`
#ifdef DASH_MODE_PATH
{
  lineDash_coverage = 1.0;
  let row = i32(-pathStyle_dashArray.y - 1.0);
  let period = pathStyle_dashArray.x;
  let along = clamp(varyings.vDashSegment.x, 0.0, varyings.vDashSegment.y) + pathStyle_dashOffset;
  let filterWidth = max(fwidth(along), 0.0001);
  let x = varyings.vPathPosition.x;
  let rounded = path.capType > 0.5;
  var nearest = period;
  var duty = 1.0;
  if (row >= 0 && period > 0.0) {
    let header = lineDash_patterns[row * 17];
    let scale = period / header.y;
    let phase = pathStyle_mod(along, period);
    let low = phase - 0.5 * filterWidth;
    let high = phase + 0.5 * filterWidth;
    // Integrate full cycles and the two partial cycles at the filter edges.
    var covered = (floor(high / period) - floor(low / period)) * header.z * scale;
    let edges = vec2<f32>(pathStyle_mod(low, period), pathStyle_mod(high, period));
    var inDash = false;
    let span = 2.0 * sqrt(max(1.0 - x * x, 0.0));
    var previous = 0.0;
    var caps = 0.0;
    for (var index = 0; index < i32(header.x); index++) {
      let pair = lineDash_patterns[row * 17 + 1 + index / 2];
      let interval = select(pair.xy, pair.zw, index % 2 == 1) * scale;
      let delta = vec2<f32>(interval.x - phase, phase - interval.y);
      if (rounded) {
        nearest = min(nearest, min(max(max(delta.x, delta.y), 0.0), min(delta.x, delta.y) + period));
        caps += min(interval.x - previous, span);
        previous = interval.y;
      } else {
        let lengths = clamp(edges - interval.x, vec2<f32>(0.0), vec2<f32>(interval.y - interval.x));
        covered += lengths.y - lengths.x;
        inDash = inDash || (interval.y > interval.x && all(delta <= vec2<f32>(0.0)));
      }
    }
    if (rounded) {
      duty = clamp((header.z * scale + caps + min(max(period - previous, 0.0), span)) / period, 0.0, 1.0);
    } else {
      lineDash_coverage = select(clamp(covered / filterWidth, 0.0, 1.0), select(0.0, 1.0, inDash), picking.isActive > 0.5);
    }
  }
  let radius = length(vec2<f32>(nearest, x));
  // The GLSL dash cap reaches the padded stroke edge. WebGPU pads the vertices
  // without changing the coordinates, so add that half pixel to the radius here.
  var reach = 1.0;
#ifndef PATH_STYLE_OFFSET
  reach += 0.5 * length(vec2<f32>(dpdx(x), dpdy(x)));
#endif
  let edge = (reach - radius) / max(fwidth(radius), 1e-6);
  if (row >= 0 && period > 0.0 && rounded) {
    let fade = select(1.0, smoothedge(0.0, edge), nearest > 0.0);
    lineDash_coverage = select(mix(fade, duty, smoothstep(period, 2.0 * period, filterWidth)),
      select(0.0, 1.0, radius <= 1.0), picking.isActive > 0.5);
  }
}
#endif
`,"wgsl:fs:DECKGL_PATH_STYLE_COLOR":`
#ifdef DASH_MODE_PATH
  if (lineDash_coverage <= 0.0) { discard; }
  if (path.capType > 0.5 && pathCoverage > 0.0) {
    (*color).a *= min(lineDash_coverage / pathCoverage, 1.0);
  } else {
    (*color).a *= lineDash_coverage;
  }
#endif
`}},yI=dc({name:"lineDash",vs:`
#ifdef DASH_MODE_PATH
flat out float lineDash_row;
flat out float lineDash_period;
flat out float lineDash_offset;
#endif
`,fs:`
#ifdef DASH_MODE_PATH
uniform highp sampler2D lineDash_patterns;
flat in float lineDash_row;
flat in float lineDash_period;
flat in float lineDash_offset;
#endif
`,inject:{"vs:#main-end":{order:1,injection:`
#ifdef DASH_MODE_PATH
  // Deck has converted the period into path coordinates and LineBlurExtension has rescaled it.
  lineDash_row = instanceDashArrays.y < 0.0 ? -instanceDashArrays.y - 1.0 : -1.0;
  lineDash_period = pathStyle_dashArray.x;
  lineDash_offset = lineDash_period > 0.0 ? mod(dashOffsetAndLength.x, lineDash_period) : 0.0;
#endif
`},"fs:#main-start":{order:1,injection:`
#ifdef DASH_MODE_PATH
  float lineDash_coverage = 1.0;
  bool lineDash_discard = false;
  bool lineDash_valid = lineDash_row >= 0.0 && lineDash_period > 0.0;
  // Use the vertex phase on the geometry outside the segment's endpoints, including caps.
  float lineDash_along = clamp(vDashSegment.x, 0.0, vDashSegment.y) + lineDash_offset;
  float lineDash_filterWidth = max(fwidth(lineDash_along), 1e-4);
  bool lineDash_round = path.capType > 0.5;
  float lineDash_nearest = 0.0;
  float lineDash_duty = 1.0;
  float lineDash_subPixelBlend = 0.0;
  if (lineDash_valid) {
    int row = int(lineDash_row);
    vec3 header = texelFetch(lineDash_patterns, ivec2(0, row), 0).xyz;
    float scale = lineDash_period / header.y;
    float position = mod(lineDash_along, lineDash_period);
    float low = position - 0.5 * lineDash_filterWidth;
    float high = position + 0.5 * lineDash_filterWidth;
    float lowCycle = floor(low / lineDash_period);
    float highCycle = floor(high / lineDash_period);
    low = mod(low, lineDash_period);
    high = mod(high, lineDash_period);
    // F(x) counts complete periods plus the covered length inside the current period.
    // Evaluate F(high) - F(low) in one loop, with the filter centered in the first period.
    float covered = (highCycle - lowCycle) * header.z * scale;
    bool inDash = false;
    lineDash_nearest = lineDash_period;
    float capSpan = 2.0 * sqrt(max(1.0 - vPathPosition.x * vPathPosition.x, 0.0));
    float previousEnd = 0.0;
    float capLength = 0.0;
    for (int i = 0; i < 32; i++) {
      if (i >= int(header.x)) {
        break;
      }
      vec4 pair = texelFetch(lineDash_patterns, ivec2(1 + i / 2, row), 0);
      vec2 interval = (i % 2 == 0 ? pair.xy : pair.zw) * scale;
      float intervalLength = interval.y - interval.x;
      if (lineDash_round) {
        // The nearest interval can be across the seam of the period, including a zero-length dot.
        float forward = interval.x - position;
        float backward = position - interval.y;
        float distanceAlong = max(max(forward, backward), 0.0);
        distanceAlong = min(distanceAlong, min(forward + lineDash_period, backward + lineDash_period));
        lineDash_nearest = min(lineDash_nearest, distanceAlong);
        capLength += min(interval.x - previousEnd, capSpan);
        previousEnd = interval.y;
      } else {
        covered += clamp(high - interval.x, 0.0, intervalLength) -
          clamp(low - interval.x, 0.0, intervalLength);
        inDash = inDash || (intervalLength > 0.0 && position >= interval.x && position <= interval.y);
      }
    }
    if (lineDash_round) {
      capLength += min(max(lineDash_period - previousEnd, 0.0), capSpan);
      lineDash_duty = clamp((header.z * scale + capLength) / lineDash_period, 0.0, 1.0);
    } else if (bool(picking.isActive)) {
      lineDash_discard = !inDash;
    } else {
      lineDash_coverage = clamp(covered / lineDash_filterWidth, 0.0, 1.0);
    }
  }

  // Evaluate the derivative before PathLayer or a neighboring fragment can discard.
  float lineDash_distance = length(vec2(lineDash_nearest, vPathPosition.x));
  float lineDash_edgePixels = (1.0 - lineDash_distance) / max(fwidth(lineDash_distance), 1e-6);
  if (lineDash_valid && lineDash_round) {
    if (bool(picking.isActive)) {
      lineDash_discard = lineDash_distance > 1.0;
    } else {
      lineDash_coverage = lineDash_nearest > 0.0 ? smoothedge(0.0, lineDash_edgePixels) : 1.0;
      lineDash_subPixelBlend = smoothstep(lineDash_period, 2.0 * lineDash_period, lineDash_filterWidth);
    }
  }
#endif
`},"fs:#main-end":{order:1,injection:`
#ifdef DASH_MODE_PATH
  if (lineDash_valid) {
    if (lineDash_round && !bool(picking.isActive)) {
#ifdef ANTIALIASING
      // The resolved cap and stroke bound the same silhouette. Replace the stroke's coverage
      // with their intersection while preserving the line's opacity and color.
      float strokeCoverage = smoothedge(0.0, edgePixels);
#ifdef LINE_BLUR_ENABLED
      strokeCoverage = lineBlur_fade;
#endif
      if (strokeCoverage > 0.0) {
        lineDash_coverage = min(strokeCoverage, lineDash_coverage) / strokeCoverage;
      }
#endif
      // Unresolved periods still scale the stroke by the dash duty cycle.
      lineDash_coverage = mix(lineDash_coverage, lineDash_duty, lineDash_subPixelBlend);
    }
    if (lineDash_discard || lineDash_coverage <= 0.0) {
      discard;
    }
    fragColor.a *= lineDash_coverage;
  }
#endif
`}}}),yF=class extends lS.A{static extensionName="LineDashExtension";static defaultProps={getDashArray:{type:"accessor",value:[0,0]}};isEnabled(t){return"pathTesselator"in(t.state||{})}draw(t,r){r.isEnabled(this)&&this.setShaderModuleProps({lineDash:{lineDash_patterns:function(t){let r=yk.get(t),i=yC.length;if(r?.rows===i)return r.table;let n=2**Math.ceil(Math.log2(Math.max(i,1))),a=new Float32Array(17*n*4);yC.forEach(({intervals:t,period:r,dashLength:i},n)=>{let o=17*n*4;a.set([t.length,r,i,0],o),t.forEach((t,r)=>a.set(t,o+4+2*r))});let o=du(t,"rgba32float",17,n);return dp(o,a),r?.table.destroy(),yk.set(t,{table:o,rows:i}),o}(this.context.device)}})}getShaders(t){return t.isEnabled(this)?{plugins:["webgpu"===this.context.device.type?yE:yI]}:{}}};function yR(t){return function(r,{startRow:i,endRow:n}){let a=this.state?.pathTesselator,o=a?.vertexStarts,s=a?.get?.("positions"),l=r.value,{size:u}=r;if(!o||!s||"function"!=typeof a.getPathSegmentIndices)return;r.startIndices=o;let p=Math.max(0,i),c=Math.min(n,o.length),f=o[p]??0,d=o[c]??l.length/u;l.fill(0,f*u,d*u);let h=t=>this.projectPosition([s[3*t],s[3*t+1],s[3*t+2]||0],{autoOffset:!1}),g=[],m=[],{iterable:y,objectInfo:v}=(0,u6.X)(this.props.data,p,c),b=p;for(let r of y){v.index++;let i=a.getPathSegmentIndices(b++);g.length=0,m.length=0;let n=0,o=-2,s=null;for(let t of i){let r=t===o+1&&s?s:h(t),i=h(t+1);g.push(n),n+=Math.hypot(i[0]-r[0],i[1]-r[1],(i[2]||0)-(r[2]||0)),m.push(n),o=t,s=i}if(i.forEach((i,a)=>{let o=t({start:g[a],end:m[a],length:n},r,v);l.set(o,i*u)}),b>=c)break}}}var yD=new WeakMap;function yj(t){let r=t?.properties,i=Number(r?.geojsonvt_clip_start),n=Number(r?.geojsonvt_clip_end);return Number.isFinite(i)&&Number.isFinite(n)?[i,n]:[0,1]}var y$="lineGradient",yN=`in vec2 instanceLineProgress;
out float lineGradient_progress;
`,yB=`uniform sampler2D lineGradient_texture;
in float lineGradient_progress;
`,yG={name:y$,module:{name:y$,source:`
@group(0) @binding(auto) var lineGradient_texture: texture_2d<f32>;
@group(0) @binding(auto) var lineGradient_textureSampler: sampler;
`},vertexInputs:{instanceLineProgress:"vec2<f32>"},interStageVariables:{lineGradient_progress:{type:"f32"}},injections:{"wgsl:vs:DECKGL_FILTER_PATH_COLOR_VERTEX":`
  let along = select(0.0, pathPosition.y / pathLength, pathLength > 0.0);
  lineGradient_progress = mix(instanceLineProgress.x, instanceLineProgress.y, along);
`,"wgsl:fs:DECKGL_PATH_STYLE_COLOR":`
  if (picking.isActive <= 0.5) {
    *color *= textureSampleLevel(lineGradient_texture, lineGradient_textureSampler,
      vec2<f32>(lineGradient_progress, 0.5), 0.0);
  }
`}},yW=class extends lS.A{static extensionName="LineGradientExtension";static defaultProps={lineGradientImage:{type:"image",value:null,async:!0},getLineClip:{type:"accessor",value:[0,1]}};isEnabled(t){return"pathTesselator"in(t.state||{})}initializeState(t,r){if(!r.isEnabled(this))return;let i=(t,r,[i,n])=>i+(n-i)*(r>0?t/r:0);this.getAttributeManager()?.addInstanced({instanceLineProgress:{size:2,accessor:["getPath","getLineClip"],update:yR(({start:t,end:r,length:n},a,o)=>{let s=this.props.getLineClip,l="function"==typeof s?s(a,o):s;return[i(t,n,l),i(r,n,l)]}),noAlloc:!1}})}draw(t,r){r.isEnabled(this)&&this.props.lineGradientImage&&this.setShaderModuleProps({[y$]:{lineGradient_texture:this.props.lineGradientImage}})}getShaders(t){return t.isEnabled(this)?"webgpu"===this.context.device.type?{plugins:[yG]}:{plugins:[dc({name:y$,vs:yN,fs:yB,inject:{"vs:#main-end":`
  float lineGradient_along = vPathLength > 0.0 ? vPathPosition.y / vPathLength : 0.0;
  lineGradient_progress = mix(instanceLineProgress.x, instanceLineProgress.y, lineGradient_along);
`,"fs:DECKGL_FILTER_COLOR":`
  if (!bool(picking.isActive)) {
    color *= texture(lineGradient_texture, vec2(lineGradient_progress, 0.5));
  }
`}})]}:{}}},yU="linePattern",yH=`layout(std140) uniform linePatternUniforms {
  vec2 textureSize;
  float pixelsPerUnit;
} linePattern;
`,yV=`${yH}
in vec4 instanceLinePatternFrames;
in vec3 instanceLinePatternDistances;
flat out vec4 linePattern_frame;
flat out float linePattern_repeat;
out float linePattern_distance;
out float linePattern_across;
`,yZ=`${yH}
uniform sampler2D linePattern_texture;
flat in vec4 linePattern_frame;
flat in float linePattern_repeat;
in float linePattern_distance;
in float linePattern_across;
`,yq={name:yU,module:{name:yU,uniformTypes:{textureSize:"vec2<f32>",pixelsPerUnit:"f32"},source:`
struct LinePatternUniforms {
  textureSize: vec2<f32>,
  pixelsPerUnit: f32,
};
@group(0) @binding(auto) var<uniform> linePattern: LinePatternUniforms;
@group(0) @binding(auto) var linePattern_texture: texture_2d<f32>;
@group(0) @binding(auto) var linePattern_textureSampler: sampler;
`},vertexInputs:{instanceLinePatternFrames:"vec4<f32>",instanceLinePatternDistances:"vec3<f32>"},interStageVariables:{linePattern_frame:{type:"vec4<f32>",interpolation:"flat"},linePattern_repeat:{type:"f32",interpolation:"flat"},linePattern_distance:{type:"f32"},linePattern_across:{type:"f32"}},injections:{"wgsl:vs:#decl":"var<private> linePattern_widthRatio: f32 = 1.0;","wgsl:vs:DECKGL_FILTER_SIZE":`
#ifndef PATH_STYLE_OFFSET
  let halfWidth = (*size).x;
  if (halfWidth > 0.0) {
    linePattern_widthRatio = halfWidth / (halfWidth + 0.5 / project.devicePixelRatio);
  }
#endif
`,"wgsl:vs:DECKGL_FILTER_PATH_COLOR_VERTEX":`
  linePattern_across = pathPosition.x * linePattern_widthRatio;
  let along = select(0.0, pathPosition.y / pathLength, pathLength > 0.0);
  linePattern_distance = mix(instanceLinePatternDistances.x, instanceLinePatternDistances.y, along)
    * linePattern.pixelsPerUnit;
  linePattern_frame = instanceLinePatternFrames;
  linePattern_repeat = select(0.0,
    instanceLinePatternFrames.z / instanceLinePatternFrames.w * instanceLinePatternDistances.z,
    instanceLinePatternFrames.w > 0.0);
`,"wgsl:fs:DECKGL_PATH_STYLE_COLOR":`
  if (picking.isActive <= 0.5) {
    if (linePattern_repeat <= 0.0) { discard; }
    // At a repeat boundary, interpolation can put the same pixel just below or above
    // the integer. Use the first border texel on both backends within 1e-5 repeats.
    let phase = fract(linePattern_distance / linePattern_repeat);
    let position = vec2<f32>(select(phase, 0.0, phase > 0.99999),
      clamp(0.5 * linePattern_across + 0.5, 0.0, 1.0));
    let texel = 1.0 / linePattern.textureSize;
    let uv = mix(linePattern_frame.xy * texel - texel,
      (linePattern_frame.xy + linePattern_frame.zw) * texel + texel, position);
    *color *= textureSampleLevel(linePattern_texture, linePattern_textureSampler, uv, 0.0);
  }
`}},yK=class extends lS.A{static extensionName="LinePatternExtension";static defaultProps={linePatternAtlas:{type:"image",value:null,async:!0},linePatternMapping:{type:"object",value:{},async:!0},linePatternPixelsPerUnit:1,getLinePattern:{type:"accessor",value:""},getLinePatternWidth:{type:"accessor",value:1}};isEnabled(t){return"pathTesselator"in(t.state||{})}initializeState(t,r){r.isEnabled(this)&&this.getAttributeManager()?.addInstanced({instanceLinePatternFrames:{size:4,accessor:"getLinePattern",transform:t=>{let r=this.props.linePatternMapping?.[t];return r?[r.x,r.y,r.width,r.height]:[0,0,0,0]}},instanceLinePatternDistances:{size:3,accessor:["getPath","getLinePatternWidth"],update:yR(({start:t,end:r},i,n)=>{let a=this.props.getLinePatternWidth;return[t,r,"function"==typeof a?a(i,n):a]}),noAlloc:!1}})}updateState({props:t,oldProps:r},i){i.isEnabled(this)&&t.linePatternMapping!==r.linePatternMapping&&this.getAttributeManager()?.invalidate("getLinePattern")}draw(t,r){let i=this.props.linePatternAtlas;if(!r.isEnabled(this)||!i)return;let n={linePattern_texture:i,textureSize:[i.width,i.height],pixelsPerUnit:Number(this.props.linePatternPixelsPerUnit)||1};this.setShaderModuleProps({[yU]:n})}getShaders(t){return t.isEnabled(this)?"webgpu"===this.context.device.type?{plugins:[yq]}:{plugins:[dc({name:yU,vs:yV,fs:yZ,inject:{"vs:#main-end":`
  float linePattern_along = vPathLength > 0.0 ? vPathPosition.y / vPathLength : 0.0;
  linePattern_distance = mix(
    instanceLinePatternDistances.x, instanceLinePatternDistances.y, linePattern_along
  ) * linePattern.pixelsPerUnit;
  linePattern_frame = instanceLinePatternFrames;
  linePattern_repeat = instanceLinePatternFrames.w > 0.0
    ? instanceLinePatternFrames.z / instanceLinePatternFrames.w * instanceLinePatternDistances.z
    : 0.0;
  linePattern_across = vPathPosition.x;
`,"fs:DECKGL_FILTER_COLOR":`
  if (!bool(picking.isActive)) {
    if (linePattern_repeat <= 0.0) {
      discard;
    }
    // Use the same border texel at a repeat boundary as the WGSL shader.
    float linePattern_phase = fract(linePattern_distance / linePattern_repeat);
    vec2 linePattern_position = vec2(
      linePattern_phase > 0.99999 ? 0.0 : linePattern_phase,
      clamp(0.5 * linePattern_across + 0.5, 0.0, 1.0)
    );
    vec2 linePattern_texel = 1.0 / linePattern.textureSize;
    vec2 linePattern_uv = mix(
      linePattern_frame.xy * linePattern_texel - linePattern_texel,
      (linePattern_frame.xy + linePattern_frame.zw) * linePattern_texel + linePattern_texel,
      linePattern_position
    );
    color *= texture(linePattern_texture, linePattern_uv);
  }
`},uniformTypes:{textureSize:"vec2<f32>",pixelsPerUnit:"f32"}})]}:{}}},yJ=`
layout(std140) uniform lineShapeUniforms {
  float squareCap;
} lineShape;
`,yY=t=>`
vec3 ${t}_getJoint(vec2 deltaA, vec2 deltaB, bool isCap, bool isRound, float miterLimit) {
  float lenA = length(deltaA);
  float lenB = length(deltaB);
  if (isCap || isRound || lenA == 0.0 || lenB == 0.0) {
    return vec3(0.0, 0.0, 1e6);
  }
  vec2 dirA = deltaA / lenA;
  vec2 dirB = deltaB / lenB;
  float sinHalfAngle = sqrt(max(0.5 + 0.5 * dot(dirA, dirB), 0.0));
  float miterSize = 1.0 / max(sinHalfAngle, 0.001);
  vec2 outward = dirA - dirB;
  if (miterSize <= miterLimit || length(outward) == 0.0) {
    return vec3(0.0, 0.0, 1e6);
  }
  return vec3(normalize(outward), miterSize > 2.0 ? 0.0 : sinHalfAngle);
}
`,yX=dc({name:"lineShape",vs:`
${yJ}
${yY("lineShape")}
// Per joint: how far this vertex is beyond the joint, and where the joint is cut.
out vec2 lineShape_beyond;
out vec2 lineShape_cut;
`,fs:`
in vec2 lineShape_beyond;
in vec2 lineShape_cut;
`,uniformTypes:{squareCap:"f32"},inject:{"vs:#main-end":{order:1,injection:`
  lineShape_beyond = vec2(0.0);
  lineShape_cut = vec2(1e6);
  if (!path.billboard) {
    bool endVertex = positions.x > 0.0;
    // PathLayer has the previous, current and next points of this vertex. The segment's other
    // joint takes the point beyond the segment's other end.
    // Select the inputs, not the calls: one inlined projection, not two.
    vec3 otherPosition = project_position(
      endVertex ? instanceLeftPositions : instanceRightPositions,
      endVertex ? instanceLeftPositions64Low : instanceRightPositions64Low
    );
    vec3 left = endVertex ? otherPosition : prevPosition;
    vec3 start = endVertex ? prevPosition : currPosition;
    vec3 end = endVertex ? currPosition : nextPosition;
    vec3 right = endVertex ? nextPosition : otherPosition;
    mat3 rotationMatrix;
    bool needsRotation = project_needs_rotation(currPosition, rotationMatrix);
    mat3 rotation = needsRotation ? rotationMatrix : mat3(1.0);
    vec2 segment = ((end - start) * rotation).xy;
    vec2 beforeStart = ((start - left) * rotation).xy;
    vec2 afterEnd = ((right - end) * rotation).xy;
    bool isPathStart = instanceTypes == 1.0 || instanceTypes == 3.0;
    bool isPathEnd = instanceTypes == 2.0 || instanceTypes == 3.0;

    if (lineShape.squareCap > 0.5 && length(segment) > 0.0) {
      // MapLibre extends the cap's vertices beyond the endpoint and keeps the endpoint's line
      // distance on them, so the dashes of the first and last segments stretch over the caps.
      float capDirection = 0.0;
      if (!endVertex && isPathStart) {
        capDirection = -1.0;
      } else if (endVertex && isPathEnd) {
        capDirection = 1.0;
      }
      float capLength = width.x;
#ifdef PATH_STYLE_OFFSET
      capLength /= abs(instanceOffsets * 2.0) + 1.0;
#ifdef LINE_SHAPE_GAP_CAP
      // A gap's cap reaches as far past the end as the gap's outer edge is from its center.
      if (instanceOffsetAndCap.y != 0.0) {
        capLength = project_pixel_size(abs(instanceOffsetAndCap.y));
      }
#endif
#endif
      vec3 shift = vec3(normalize(segment) * capDirection * capLength, 0.0);
      if (needsRotation) {
        shift = rotationMatrix * shift;
      }
      geometry.position.xyz += shift;
      gl_Position += project.viewProjectionMatrix * vec4(shift, 0.0);
    }

#ifndef PATH_STYLE_OFFSET
    // Offset lines turn their corners away from the path: their joints keep PathLayer's cut.
    if (width.x > 0.0) {
      vec3 startJoint = lineShape_getJoint(
        beforeStart, segment, isPathStart, path.jointType > 0.5, path.miterLimit + 1.0
      );
      vec3 endJoint = lineShape_getJoint(
        segment, afterEnd, isPathEnd, path.jointType > 0.5, path.miterLimit + 1.0
      );
      vec2 fromStart = ((geometry.position.xyz - start) * rotation).xy / width.x;
      vec2 fromEnd = ((geometry.position.xyz - end) * rotation).xy / width.x;
      lineShape_beyond = vec2(dot(fromStart, startJoint.xy), dot(fromEnd, endJoint.xy));
      lineShape_cut = vec2(startJoint.z, endJoint.z);
    }
#endif
  }
`},"fs:#main-end":{order:1,injection:`
  // Both are affine in the fragment's position, so they interpolate exactly.
#ifndef PATH_STYLE_OFFSET
  if (lineShape_beyond.x > lineShape_cut.x || lineShape_beyond.y > lineShape_cut.y) {
    discard;
  }
#endif
`}}});function yQ(t){return"pathTesselator"in(t.state||{})}var y0=yS(!1),y1=yS(!0),y2=class extends lS.A{static extensionName="LineShapeExtension";static defaultProps={lineCapSquare:!1};updateState({props:t}){yQ(this)&&this.setShaderModuleProps({lineShape:{squareCap:+!!t.lineCapSquare}})}getShaders(){return yQ(this)?"webgpu"!==this.context.device.type?{plugins:[yX]}:{plugins:[yx(this)?y1:y0]}:{}}},y3=`
layout(std140) uniform lineOffsetUniforms {
  float capRing;
} lineOffset;
`,y4=dc({name:"lineOffset",vs:`
${y3}
${yY("lineOffset")}
// From the vertices at the segment's start and end, in the line's half widths.
out vec4 lineOffset_q;
// How far past the perpendicular of each vertex (xy), and along each join's outward direction (zw).
out vec4 lineOffset_beyond;
// The bevel cut of each end (xy) and what each end does (zw, OFFSET_JOIN_KIND).
flat out vec4 lineOffset_joint;
// The outer and inner radius of each end's round join or cap.
flat out vec4 lineOffset_radii;

/** Where an offset of one moves a vertex between segments in directions dirA and dirB. */
vec2 lineOffset_getCorner(vec2 dirA, vec2 dirB) {
  vec2 rightA = vec2(dirA.y, -dirA.x);
  vec2 rightB = vec2(dirB.y, -dirB.x);
  float denominator = 1.0 + dot(rightA, rightB);
  // The same longest miter as PathLayer's.
  return denominator > 2.0 * 0.000001
    ? (rightA + rightB) / denominator
    : rightA;
}
`,fs:`
${y3}
in vec4 lineOffset_q;
in vec4 lineOffset_beyond;
flat in vec4 lineOffset_joint;
flat in vec4 lineOffset_radii;

/** The coverage of a ring: 1 inside, 0 outside, over a pixel at its edges. */
float lineOffset_getRingCoverage(float radius, vec2 radii, float gradient) {
  return clamp(min(radii.x - radius, radius - radii.y) / gradient + 0.5, 0.0, 1.0);
}

/**
 * The coverage of a gap's round cap ring, in device pixels: as MapLibre GL JS fades a gap's stroke
 * by the distance from its center (\`line.fragment.glsl\`), and as the gap's two lines fade across
 * (see \`getBlurredLineWidth\`), the inner edge fades over \`blur\` and a pixel, from half a pixel
 * inside the gap's edge to \`blur\` and half a pixel into the gap. The outer edge has a pixel of
 * antialiasing, on which LineBlurExtension's fade draws the blur.
 */
vec2 lineOffset_getCapRingCoverage(float radius, vec2 radii, float gradient, float blur) {
  return vec2(
    clamp((radii.x - radius) / gradient + 0.5, 0.0, 1.0),
    clamp(((radius - radii.y) / gradient + blur + 0.5) / (blur + 1.0), 0.0, 1.0)
  );
}

/** The coverage of one end's join or cap. */
float lineOffset_getCoverage(
  float beyond, float outward, float radius, float cut, float kind, vec2 radii, vec2 gradient
) {
  if (kind == 1.0) {
    return clamp((cut - outward) / gradient.y + 0.5, 0.0, 1.0);
  }
  if (kind == 2.0 && beyond > 0.0) {
    return lineOffset_getRingCoverage(radius, radii, gradient.x);
  }
  return 1.0;
}
`,uniformTypes:{capRing:"f32"},inject:{"vs:#main-end":{order:2,injection:`
  lineOffset_q = vec4(0.0);
  lineOffset_beyond = vec4(0.0);
  lineOffset_joint = vec4(1e6, 1e6, 0.0, 0.0);
  lineOffset_radii = vec4(1.0, 0.0, 1.0, 0.0);
  float lineOffset_halfWidth = width.x / (abs(instanceOffsets * 2.0) + 1.0);
  if (!path.billboard && lineOffset_halfWidth > 0.0) {
    bool endVertex = positions.x > 0.0;
    // Select the inputs, not the calls: one inlined projection, not two.
    vec3 otherPosition = project_position(
      endVertex ? instanceLeftPositions : instanceRightPositions,
      endVertex ? instanceLeftPositions64Low : instanceRightPositions64Low
    );
    vec3 left = endVertex ? otherPosition : prevPosition;
    vec3 start = endVertex ? prevPosition : currPosition;
    vec3 end = endVertex ? currPosition : nextPosition;
    vec3 right = endVertex ? nextPosition : otherPosition;
    mat3 rotationMatrix;
    mat3 rotation = project_needs_rotation(currPosition, rotationMatrix)
      ? rotationMatrix
      : mat3(1.0);
    vec2 segment = ((end - start) * rotation).xy;
    vec2 beforeStart = ((start - left) * rotation).xy;
    vec2 afterEnd = ((right - end) * rotation).xy;
    vec2 dir = length(segment) > 0.0 ? normalize(segment) : vec2(1.0, 0.0);
    bool startCap = instanceTypes == 1.0 || instanceTypes == 3.0 || length(beforeStart) == 0.0;
    bool endCap = instanceTypes == 2.0 || instanceTypes == 3.0 || length(afterEnd) == 0.0;
    bool isRound = path.jointType > 0.5;
    bool capRing = lineOffset.capRing > 0.5;
    // In the line's half widths, positive to the right of the path.
    float lineCenter = 2.0 * instanceOffsets;
    float gapEdge = project_pixel_size(instanceOffsetAndCap.y) / lineOffset_halfWidth;
    // A join of a gap's line is around the gap's center, a cap around the line's own end.
    float gapCenter = capRing || gapEdge == 0.0 ? 0.0 : -sign(gapEdge) * (abs(gapEdge) - 1.0);
    vec2 joinRadii = vec2(abs(gapCenter) + 1.0, max(abs(gapCenter) - 1.0, 0.0));
    vec2 capRadii = capRing ? vec2(1.0, abs(gapEdge)) : vec2(1.0, 0.0);
    float capKind = capRing
      ? 3.0
      : path.capType > 0.5 ? 2.0 : 0.0;
    vec2 startCorner = startCap ? vec2(dir.y, -dir.x) : lineOffset_getCorner(normalize(beforeStart), dir);
    vec2 endCorner = endCap ? vec2(dir.y, -dir.x) : lineOffset_getCorner(dir, normalize(afterEnd));
    vec2 qStart = ((geometry.position.xyz - start) * rotation).xy / lineOffset_halfWidth -
      (lineCenter + (startCap ? 0.0 : gapCenter)) * startCorner;
    vec2 qEnd = ((geometry.position.xyz - end) * rotation).xy / lineOffset_halfWidth -
      (lineCenter + (endCap ? 0.0 : gapCenter)) * endCorner;
    vec3 startJoint = lineOffset_getJoint(
      beforeStart, segment, startCap, isRound, path.miterLimit + 1.0
    );
    vec3 endJoint = lineOffset_getJoint(segment, afterEnd, endCap, isRound, path.miterLimit + 1.0);
    float joinKind = capRing
      ? 4.0
      : isRound ? 2.0 : 1.0;
    float startKind = startCap
      ? capKind
      : joinKind == 1.0 && startJoint.z > 1e5
        ? 0.0
        : joinKind;
    float endKind = endCap
      ? capKind
      : joinKind == 1.0 && endJoint.z > 1e5
        ? 0.0
        : joinKind;
    lineOffset_q = vec4(qStart, qEnd);
    lineOffset_beyond = vec4(
      dot(qStart, -dir), dot(qEnd, dir), dot(qStart, startJoint.xy), dot(qEnd, endJoint.xy)
    );
    // The bevel's chord is between the outer corners of the gap's stroke.
    lineOffset_joint = vec4(
      startJoint.z * joinRadii.x, endJoint.z * joinRadii.x, startKind, endKind
    );
    lineOffset_radii = vec4(
      startCap ? capRadii : joinRadii, endCap ? capRadii : joinRadii
    );
    // The joins are tested here, not the wide stroke's. Caps keep PathLayer's test, whose circle
    // around the path's end contains the line's own.
    bool isCap = endVertex ? endCap : startCap;
    if (!isCap) {
      vJointType = 0.0;
      vMiterLength = 0.0;
    }
  }
`},"fs:#main-start":{order:2,injection:`
  // Taken before any fragment of the quad is discarded.
  vec2 lineOffset_radius = vec2(length(lineOffset_q.xy), length(lineOffset_q.zw));
  // A radius changes in every direction around its center, where fwidth would be up to 1.41
  // times its Euclidean gradient and shorten a blurred fade: the radii take the gradient's length.
  vec2 lineOffset_radiusDx = dFdx(lineOffset_radius);
  vec2 lineOffset_radiusDy = dFdy(lineOffset_radius);
  vec4 lineOffset_gradient = max(
    vec4(
      length(vec2(lineOffset_radiusDx.x, lineOffset_radiusDy.x)),
      length(vec2(lineOffset_radiusDx.y, lineOffset_radiusDy.y)),
      fwidth(lineOffset_beyond.zw)
    ),
    vec4(1e-6)
  );
`},"fs:#main-end":{order:2,injection:`
  float lineOffset_coverage;
  if (lineOffset.capRing > 0.5) {
    // Only past an end of the path, between the gap and the outer edge of the gap's lines.
    bool atStart = lineOffset_joint.z == 3.0 && lineOffset_beyond.x > 0.0;
    bool atEnd = lineOffset_joint.w == 3.0 && lineOffset_beyond.y > 0.0;
    float lineOffset_ringBlur = 0.0;
    // The coverage that LineBlurExtension drew, whose fade follows the ring's outer circle.
    float lineOffset_blurFade = 1.0;
#if defined(LINE_BLUR_ENABLED) && defined(ANTIALIASING)
    lineOffset_ringBlur = lineBlur_blur;
    lineOffset_blurFade = lineBlur_fade;
#endif
    vec2 lineOffset_ring = atStart
      ? lineOffset_getCapRingCoverage(
          lineOffset_radius.x, lineOffset_radii.xy, lineOffset_gradient.x, lineOffset_ringBlur
        )
      : lineOffset_getCapRingCoverage(
          lineOffset_radius.y, lineOffset_radii.zw, lineOffset_gradient.y, lineOffset_ringBlur
        );
    // The lines take the lesser of their two fades, so the ring takes the lesser of the outer
    // edge's coverage and the inner edge's fade, not their product.
    lineOffset_coverage = atStart || atEnd
      ? min(lineOffset_ring.x, min(lineOffset_ring.y / max(lineOffset_blurFade, 1e-6), 1.0))
      : 0.0;
  } else {
    lineOffset_coverage = min(
      lineOffset_getCoverage(
        lineOffset_beyond.x, lineOffset_beyond.z, lineOffset_radius.x,
        lineOffset_joint.x, lineOffset_joint.z, lineOffset_radii.xy, lineOffset_gradient.xz
      ),
      lineOffset_getCoverage(
        lineOffset_beyond.y, lineOffset_beyond.w, lineOffset_radius.y,
        lineOffset_joint.y, lineOffset_joint.w, lineOffset_radii.zw, lineOffset_gradient.yw
      )
    );
  }
  if (lineOffset_coverage <= 0.0) {
    discard;
  }
  if (!bool(picking.isActive)) {
    fragColor.a *= lineOffset_coverage;
  }
`}}}),y5=class extends lU{static extensionName="GapCapOffsetExtension";static defaultProps={...lU.defaultProps,getGapEdge:{type:"accessor",value:0},offsetCapRing:!1};getSubLayerProps(t){let r=lS.A.prototype.getSubLayerProps.call(this,t),{getOffset:i,getGapEdge:n,updateTriggers:a}=r,{getOffset:o,getGapEdge:s}=a;return{...r,getOffset:(t,r)=>["function"==typeof i?i(t,r):i,"function"==typeof n?n(t,r):n],updateTriggers:{...a,getOffset:Array.isArray(o)&&(void 0===s||s===o)?o:[o,s]}}}initializeState(t,r){y6(this),super.initializeState.call(this,t,r)}updateState(t,r){if(t.changeFlags.extensionsChanged&&y6(this),super.updateState.call(this,t,r),yQ(this)){let{offsetCapRing:t}=this.props;this.setShaderModuleProps({lineOffset:{capRing:+!!t}})}}getShaders(t){let r=super.getShaders.call(this,t);if(!yQ(this))return r;let i=r.plugins.map(t=>{let r={...t.vertexInputs};return delete r.instanceOffsets,r.instanceOffsetAndCap="vec2<f32>",{...t,vertexInputs:r,module:{...t.module,name:t.name,vs:`${t.module?.vs??""}
#define instanceOffsets instanceOffsetAndCap.x
`}}});return{...r,plugins:[...i,"webgpu"===this.context.device.type?yP:y4],defines:{...r.defines,LINE_SHAPE_GAP_CAP:!0}}}};function y6(t){if(!yQ(t))return;let r=t.getAttributeManager();r&&r.getAttributes().instanceOffsets?.size!==2&&(r.remove(["instanceOffsets"]),r.addInstanced({instanceOffsets:{size:2,accessor:"getOffset",shaderAttributes:{instanceOffsetAndCap:{}}}}),r.getAttributes().instanceOffsets.setLayoutChanged())}var y8=class extends Error{constructor(t,r){super(`This browser changes the pixels that a canvas reads back, so DEM tiles cannot be decoded exactly: ${t}`,r),this.name="DemPixelReadError"}};function y9(t){return createImageBitmap(t,{premultiplyAlpha:"none",colorSpaceConversion:"none"})}function y7(t){let{width:r,height:i}=t,n=function(t){let r=t.getContext("2d",{willReadFrequently:!0});if(!r)throw Error("DEM tiles need a 2D canvas context to read their pixels");return r}("u"<typeof OffscreenCanvas?Object.assign(document.createElement("canvas"),{width:r,height:i}):new OffscreenCanvas(r,i));return n.drawImage(t,0,0),Promise.resolve(n.getImageData(0,0,r,i).data)}async function ve(t){let{width:r,height:i}=t,n=new VideoFrame(t,{timestamp:0,alpha:"keep"});try{let{format:t}=n;if("RGBA"!==t&&"RGBX"!==t&&"BGRA"!==t&&"BGRX"!==t)throw Error(`VideoFrame has the pixel format ${t}, not an RGB one`);let a=new Uint8ClampedArray(r*i*4);await n.copyTo(a,{rect:{x:0,y:0,width:r,height:i},layout:[{offset:0,stride:4*r}]});let o=t.startsWith("B"),s=t.endsWith("X");if(o||s)for(let t=0;t<a.length;t+=4){if(o){let r=a[t];a[t]=a[t+2],a[t+2]=r}s&&(a[t+3]=255)}return a}finally{n.close()}}async function vt(t,r,i){let n=await t(r);return n.length===i.length&&n.every((t,r)=>t===i[r])}async function vr(){let t=function(){let t=new Uint8ClampedArray(262144);for(let r=0;r<65536;r++){for(let i=0;i<3;i++)t[4*r+i]=(3*r+i)%256;t[4*r+3]=255}return t}(),r=await y9(new ImageData(t,256,256));try{if(await vt(y7,r,t))return"canvas";if("u"<typeof VideoFrame)throw new y8("VideoFrame is not available");if(!await vt(ve,r,t))throw new y8("VideoFrame also changes the pixels");return"video-frame"}finally{r.close()}}var vi=async t=>(h||=vr().catch(t=>{throw t instanceof y8||(h=void 0),t}),await h==="canvas")?y7(t):ve(t);function vn(t){switch(t.encoding){case"terrarium":return[256,1,1/256,32768];case"custom":return[t.redFactor??1,t.greenFactor??1,t.blueFactor??1,t.baseShift??0];default:return[6553.6,25.6,.1,1e4]}}function va(t,r){let{dim:i}=t,n=[];for(let a=-1;a<=1;a++)for(let o=-1;o<=1;o++){let s=o||a?r(o,a):t;n.push(s&&s.dim===i?s:null)}return(r,a)=>{let o=r<0?-1:+(r>=i),s=a<0?-1:+(a>=i),l=n[(s+1)*3+o+1];if(l)return l.elevations[(a-s*i)*i+(r-o*i)];let u=Math.min(Math.max(r,0),i-1),p=Math.min(Math.max(a,0),i-1);return t.elevations[p*i+u]}}var vo={standard:0,combined:1,igor:2,multidirectional:3,basic:4};function vs(t,r){let i=(Array.isArray(t)?t:[t]).filter(t=>"number"==typeof t);return i.length?i:[r]}function vl(t){if(!Array.isArray(t)||t.length<3)return[0,0,0,0];let r=t[3]??1;return[t[0]/255*r,t[1]/255*r,t[2]/255*r,r]}function vu(t,r){return Array.isArray(t)&&0!==t.length?(Array.isArray(t[0])?t:[t]).map(vl):[r]}function vp(t,r){return t.concat(Array(r-t.length).fill(t[t.length-1]))}var vc={name:"hillshade",fs:`layout(std140) uniform hillshadeUniforms {
  vec4 accent;
  vec4 altitudes;
  vec4 azimuths;
  mat4 shadows;
  mat4 highlights;
  vec2 latRange;
  float exaggeration;
  float method;
  float lightCount;
} hillshade;

// MapLibre GL JS's hillshade fragment shader, for up to four light sources.
const float HILLSHADE_PI = 3.141592653589793;

float hillshade_getAspect(vec2 deriv) {
  return deriv.x != 0.0 ? atan(deriv.y, -deriv.x) : HILLSHADE_PI / 2.0 * (deriv.y > 0.0 ? 1.0 : -1.0);
}

vec4 hillshade_igor(vec2 deriv) {
  deriv = deriv * hillshade.exaggeration * 2.0;
  float aspect = hillshade_getAspect(deriv);
  float azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  float slopeStrength = atan(length(deriv)) * 2.0 / HILLSHADE_PI;
  float aspectStrength = 1.0 - abs(mod((aspect + azimuth) / HILLSHADE_PI + 0.5, 2.0) - 1.0);
  float shadowStrength = slopeStrength * aspectStrength;
  float highlightStrength = slopeStrength * (1.0 - aspectStrength);
  return hillshade.shadows[0] * shadowStrength + hillshade.highlights[0] * highlightStrength;
}

vec4 hillshade_standard(vec2 deriv) {
  float azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  float slope = atan(0.625 * length(deriv));
  float aspect = hillshade_getAspect(deriv);
  float intensity = hillshade.exaggeration;
  float base = 1.875 - intensity * 1.75;
  float maxValue = 0.5 * HILLSHADE_PI;
  float scaledSlope = intensity != 0.5
    ? ((pow(base, slope) - 1.0) / (pow(base, maxValue) - 1.0)) * maxValue
    : slope;
  float accent = cos(scaledSlope);
  vec4 accentColor = (1.0 - accent) * hillshade.accent * clamp(intensity * 2.0, 0.0, 1.0);
  float shade = abs(mod((aspect + azimuth) / HILLSHADE_PI + 0.5, 2.0) - 1.0);
  vec4 shadeColor = mix(hillshade.shadows[0], hillshade.highlights[0], shade) *
    sin(scaledSlope) * clamp(intensity * 2.0, 0.0, 1.0);
  return accentColor * (1.0 - shadeColor.a) + shadeColor;
}

vec4 hillshade_basic(vec2 deriv) {
  deriv = deriv * hillshade.exaggeration * 2.0;
  float azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  float cosAz = cos(azimuth);
  float sinAz = sin(azimuth);
  float cosAlt = cos(hillshade.altitudes[0]);
  float sinAlt = sin(hillshade.altitudes[0]);
  float cang = (sinAlt - (deriv.y * cosAz * cosAlt - deriv.x * sinAz * cosAlt)) /
    sqrt(1.0 + dot(deriv, deriv));
  float shade = clamp(cang, 0.0, 1.0);
  return shade > 0.5
    ? hillshade.highlights[0] * (2.0 * shade - 1.0)
    : hillshade.shadows[0] * (1.0 - 2.0 * shade);
}

vec4 hillshade_multidirectional(vec2 deriv) {
  deriv = deriv * hillshade.exaggeration * 2.0;
  vec4 color = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= hillshade.lightCount) {
      break;
    }
    float cosAlt = cos(hillshade.altitudes[i]);
    float sinAlt = sin(hillshade.altitudes[i]);
    float cosAz = -cos(hillshade.azimuths[i]);
    float sinAz = -sin(hillshade.azimuths[i]);
    float cang = (sinAlt - (deriv.y * cosAz * cosAlt - deriv.x * sinAz * cosAlt)) /
      sqrt(1.0 + dot(deriv, deriv));
    float shade = clamp(cang, 0.0, 1.0);
    color += (shade > 0.5
      ? hillshade.highlights[i] * (2.0 * shade - 1.0)
      : hillshade.shadows[i] * (1.0 - 2.0 * shade)) / hillshade.lightCount;
  }
  return color;
}

vec4 hillshade_combined(vec2 deriv) {
  deriv = deriv * hillshade.exaggeration * 2.0;
  float azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  float cosAz = cos(azimuth);
  float sinAz = sin(azimuth);
  float cosAlt = cos(hillshade.altitudes[0]);
  float sinAlt = sin(hillshade.altitudes[0]);
  float cang = acos((sinAlt - (deriv.y * cosAz * cosAlt - deriv.x * sinAz * cosAlt)) /
    sqrt(1.0 + dot(deriv, deriv)));
  cang = clamp(cang, 0.0, HILLSHADE_PI / 2.0);
  float shade = cang * atan(length(deriv)) * 4.0 / HILLSHADE_PI / HILLSHADE_PI;
  float highlight = (HILLSHADE_PI / 2.0 - cang) * atan(length(deriv)) * 4.0 / HILLSHADE_PI / HILLSHADE_PI;
  return hillshade.shadows[0] * shade + hillshade.highlights[0] * highlight;
}

// The premultiplied color of a pixel of the slope texture, at \`uv\` in the tile.
vec4 hillshade_getColor(sampler2D slopes, vec2 uv) {
  // The texture has a one-pixel border around the tile.
  vec2 size = vec2(textureSize(slopes, 0));
  vec4 pixel = texture(slopes, (uv * (size - 2.0) + 1.0) / size);
  // Slopes are scaled by the cosine of the latitude, interpolated across the tile.
  float scaleFactor = cos(radians(
    (hillshade.latRange[0] - hillshade.latRange[1]) * (1.0 - uv.y) + hillshade.latRange[1]
  ));
  vec2 deriv = (pixel.rg - 128.0 / 255.0) * 8.0 / scaleFactor;
  if (hillshade.method > 3.5) {
    return hillshade_basic(deriv);
  }
  if (hillshade.method > 2.5) {
    return hillshade_multidirectional(deriv);
  }
  if (hillshade.method > 1.5) {
    return hillshade_igor(deriv);
  }
  if (hillshade.method > 0.5) {
    return hillshade_combined(deriv);
  }
  return hillshade_standard(deriv);
}
`,source:`struct HillshadeUniforms {
  accent: vec4<f32>,
  altitudes: vec4<f32>,
  azimuths: vec4<f32>,
  shadows: mat4x4<f32>,
  highlights: mat4x4<f32>,
  latRange: vec2<f32>,
  exaggeration: f32,
  method: f32,
  lightCount: f32,
};

@group(0) @binding(auto) var<uniform> hillshade: HillshadeUniforms;

// The GLSL functions above, in WGSL.
const HILLSHADE_PI: f32 = 3.141592653589793;

// GLSL's \`mod\`, which rounds down. WGSL's \`%\` rounds toward zero.
fn hillshade_mod(x: f32, y: f32) -> f32 {
  return x - y * floor(x / y);
}

fn hillshade_getAspect(deriv: vec2<f32>) -> f32 {
  if (deriv.x != 0.0) {
    return atan2(deriv.y, -deriv.x);
  }
  return HILLSHADE_PI / 2.0 * select(-1.0, 1.0, deriv.y > 0.0);
}

fn hillshade_igor(derivIn: vec2<f32>) -> vec4<f32> {
  let deriv = derivIn * hillshade.exaggeration * 2.0;
  let aspect = hillshade_getAspect(deriv);
  let azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  let slopeStrength = atan(length(deriv)) * 2.0 / HILLSHADE_PI;
  let aspectStrength = 1.0 - abs(hillshade_mod((aspect + azimuth) / HILLSHADE_PI + 0.5, 2.0) - 1.0);
  let shadowStrength = slopeStrength * aspectStrength;
  let highlightStrength = slopeStrength * (1.0 - aspectStrength);
  return hillshade.shadows[0] * shadowStrength + hillshade.highlights[0] * highlightStrength;
}

fn hillshade_standard(deriv: vec2<f32>) -> vec4<f32> {
  let azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  let slope = atan(0.625 * length(deriv));
  let aspect = hillshade_getAspect(deriv);
  let intensity = hillshade.exaggeration;
  let base = 1.875 - intensity * 1.75;
  let maxValue = 0.5 * HILLSHADE_PI;
  var scaledSlope = slope;
  if (intensity != 0.5) {
    scaledSlope = ((pow(base, slope) - 1.0) / (pow(base, maxValue) - 1.0)) * maxValue;
  }
  let accent = cos(scaledSlope);
  let accentColor = (1.0 - accent) * hillshade.accent * clamp(intensity * 2.0, 0.0, 1.0);
  let shade = abs(hillshade_mod((aspect + azimuth) / HILLSHADE_PI + 0.5, 2.0) - 1.0);
  let shadeColor = mix(hillshade.shadows[0], hillshade.highlights[0], shade) *
    sin(scaledSlope) * clamp(intensity * 2.0, 0.0, 1.0);
  return accentColor * (1.0 - shadeColor.a) + shadeColor;
}

fn hillshade_basic(derivIn: vec2<f32>) -> vec4<f32> {
  let deriv = derivIn * hillshade.exaggeration * 2.0;
  let azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  let cosAz = cos(azimuth);
  let sinAz = sin(azimuth);
  let cosAlt = cos(hillshade.altitudes[0]);
  let sinAlt = sin(hillshade.altitudes[0]);
  let cang = (sinAlt - (deriv.y * cosAz * cosAlt - deriv.x * sinAz * cosAlt)) /
    sqrt(1.0 + dot(deriv, deriv));
  let shade = clamp(cang, 0.0, 1.0);
  if (shade > 0.5) {
    return hillshade.highlights[0] * (2.0 * shade - 1.0);
  }
  return hillshade.shadows[0] * (1.0 - 2.0 * shade);
}

fn hillshade_multidirectional(derivIn: vec2<f32>) -> vec4<f32> {
  let deriv = derivIn * hillshade.exaggeration * 2.0;
  var color = vec4<f32>(0.0);
  for (var i = 0; i < 4; i++) {
    if (f32(i) >= hillshade.lightCount) {
      break;
    }
    let cosAlt = cos(hillshade.altitudes[i]);
    let sinAlt = sin(hillshade.altitudes[i]);
    let cosAz = -cos(hillshade.azimuths[i]);
    let sinAz = -sin(hillshade.azimuths[i]);
    let cang = (sinAlt - (deriv.y * cosAz * cosAlt - deriv.x * sinAz * cosAlt)) /
      sqrt(1.0 + dot(deriv, deriv));
    let shade = clamp(cang, 0.0, 1.0);
    var lightColor = hillshade.shadows[i] * (1.0 - 2.0 * shade);
    if (shade > 0.5) {
      lightColor = hillshade.highlights[i] * (2.0 * shade - 1.0);
    }
    color += lightColor / hillshade.lightCount;
  }
  return color;
}

fn hillshade_combined(derivIn: vec2<f32>) -> vec4<f32> {
  let deriv = derivIn * hillshade.exaggeration * 2.0;
  let azimuth = hillshade.azimuths[0] + HILLSHADE_PI;
  let cosAz = cos(azimuth);
  let sinAz = sin(azimuth);
  let cosAlt = cos(hillshade.altitudes[0]);
  let sinAlt = sin(hillshade.altitudes[0]);
  let cang = clamp(
    acos((sinAlt - (deriv.y * cosAz * cosAlt - deriv.x * sinAz * cosAlt)) /
      sqrt(1.0 + dot(deriv, deriv))),
    0.0,
    HILLSHADE_PI / 2.0
  );
  let shade = cang * atan(length(deriv)) * 4.0 / HILLSHADE_PI / HILLSHADE_PI;
  let highlight = (HILLSHADE_PI / 2.0 - cang) * atan(length(deriv)) * 4.0 / HILLSHADE_PI / HILLSHADE_PI;
  return hillshade.shadows[0] * shade + hillshade.highlights[0] * highlight;
}

// The premultiplied color of a pixel of the slope texture, at \`uv\` in the tile. The slopes are
// sampled from the first mip level, as MapLibre samples them.
fn hillshade_getColor(slopes: texture_2d<f32>, slopesSampler: sampler, uv: vec2<f32>) -> vec4<f32> {
  let size = vec2<f32>(textureDimensions(slopes, 0));
  let pixel = textureSampleLevel(slopes, slopesSampler, (uv * (size - 2.0) + 1.0) / size, 0.0);
  let scaleFactor = cos(radians(
    (hillshade.latRange[0] - hillshade.latRange[1]) * (1.0 - uv.y) + hillshade.latRange[1]
  ));
  let deriv = (pixel.rg - 128.0 / 255.0) * 8.0 / scaleFactor;
  if (hillshade.method > 3.5) {
    return hillshade_basic(deriv);
  }
  if (hillshade.method > 2.5) {
    return hillshade_multidirectional(deriv);
  }
  if (hillshade.method > 1.5) {
    return hillshade_igor(deriv);
  }
  if (hillshade.method > 0.5) {
    return hillshade_combined(deriv);
  }
  return hillshade_standard(deriv);
}
`,uniformTypes:{accent:"vec4<f32>",altitudes:"vec4<f32>",azimuths:"vec4<f32>",shadows:"mat4x4<f32>",highlights:"mat4x4<f32>",latRange:"vec2<f32>",exaggeration:"f32",method:"f32",lightCount:"f32"}},vf={blendColorOperation:"add",blendColorSrcFactor:"one",blendColorDstFactor:"one-minus-src-alpha",blendAlphaOperation:"add",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"one-minus-src-alpha"},vd={"fs:#main-end":`
  if (!bool(picking.isActive)) {
    fragColor = hillshade_getColor(bitmapTexture, geometry.uv) * layer.opacity;
  }
`},vh={"fs:DECKGL_FILTER_COLOR":`
  let hillshadeColor = hillshade_getColor(bitmapTexture, bitmapTextureSampler, geometry.uv) *
    layer.opacity;
  *color = vec4<f32>(
    select(vec3<f32>(0.0), hillshadeColor.rgb / hillshadeColor.a, hillshadeColor.a > 0.0),
    hillshadeColor.a
  );
`},vg=class extends hH{static layerName="HillshadeBitmapLayer";getShaders(){let t=super.getShaders();return{...t,modules:[...t.modules,vc],inject:{...t.inject,..."webgpu"===this.context.device.type?vh:vd}}}draw(t){let{hillshadeParameters:r,hillshadeLatRange:i}=this.props,n=this.context.viewport.bearing??0;for(let t of this.getModels())t.shaderInputs.setProps({hillshade:function(t,r,i){let n=t=>t*Math.PI/180,a=t.viewportAnchored?n(((r+180)%360+360)%360-180):0,o=t.highlights.length,s=t=>vp(t,4).slice(0,4),l=t=>vp(t,4).slice(0,4).flat();return{accent:t.accent,altitudes:s(t.altitudes.map(n)),azimuths:s(t.directions.map(t=>n(t)+a)),shadows:l(t.shadows),highlights:l(t.highlights),latRange:i,exaggeration:t.exaggeration,method:t.method,lightCount:o}}(r,n,i)});super.draw(t)}};async function vm(t,r,{signal:i,loadOptions:n}={}){let a=cg("Tile","image",n||void 0),o=await a(t,{...n?.fetchOptions,signal:i});if(!o.ok)throw new p5(`Failed to load DEM tile: ${t} (${o.status})`,t,o.status);let s=await o.blob();if(0===s.size)return null;let l=await y9(s);try{return function(t,r,i,[n,a,o,s]){if(r!==i)throw RangeError("DEM tiles must be square");let l=new Float32Array(r*i);for(let r=0;r<l.length;r++)l[r]=t[4*r]*n+t[4*r+1]*a+t[4*r+2]*o-s;return{dim:r,elevations:l}}(await vi(l),l.width,l.height,r)}finally{l.close()}}var vy=new WeakMap,vv=class extends V{static layerName="DemTileLayer";static defaultProps={...V.defaultProps,adapter:{type:"object",value:p1},demTilesetOwner:{type:"object",value:null,compare:!1}};updateState(t){let r=this.props.demTilesetOwner||void 0;r!==this.state.demTilesetOwner&&(this.releaseDemTileset(),this.state.demTilesetConsumer??={},r?.consumers.add(this.state.demTilesetConsumer),this.state.demTilesetOwner=r),super.updateState(t)}finalizeState(){super.finalizeState(),this.releaseDemTileset()}releaseDemTileset(){let t=this.state.demTilesetOwner;t&&(t.consumers.delete(this.state.demTilesetConsumer),t.consumers.size||t.tileset.finalize(),this.state.demTilesetOwner=void 0)}filterSubLayer(t){let{tile:r}=t.layer.props;if(r&&pu(t.viewport)){let i=this.state.tilesetViews.get(t.viewport.id||"default");return!!i?.isTileVisible(r)}return super.filterSubLayer(pW(t))}_onTileLoad(t){let{x:r,y:i,z:n}=t.index,a=2**n;for(let o of this.state.tileset?.tiles||[]){let s=o.index,l=Math.abs(s.x-r);s.z===n&&1>=Math.abs(s.y-i)&&(l<=1||l===a-1)&&o!==t&&this.state.tileLayers.delete(o.id)}super._onTileLoad(t)}getLoadedDemTiles(){let t=new Map;for(let r of this.state.tileset?.tiles||[])if(r.contentReady&&r.content){let{x:i,y:n,z:a}=r.index;t.set(`${a}/${i}/${n}`,r.content)}return t}getDemNeighbors(t,r=this.getLoadedDemTiles()){let{x:i,y:n,z:a}=t.index,o=2**a,s=(t,s)=>r.get(`${a}/${(i+t+o)%o}/${n+s}`)??null,l=[-1,0,1].flatMap(t=>[-1,0,1].map(r=>(r||t)&&s(r,t)?1:0)).join("");return{getNeighbor:s,key:l}}},vb=class extends vv{static layerName="HillshadeTileLayer";static defaultProps={...vv.defaultProps,hillshadeParameters:{type:"object",value:null,compare:!1},hillshadeSubLayerProps:{type:"object",value:null,compare:!1}};renderSubLayers(t){var r;let i,n=t.data,a=t.tile;if(!n||"u"<typeof ImageData)return null;let{getNeighbor:o,key:s}=this.getDemNeighbors(a),l="number"==typeof(i=pu(r=this.context.viewport)?r.crs?.ellipsoid?.semiMajorAxis:void 0)&&i>0?i:6378137,u=`${s}:${l}`,p=vy.get(n);if(p?.key!==u){let t=n.dim+2;p={key:u,image:new ImageData(function(t,r,i=()=>null,n=6378137){let{dim:a}=t,o=va(t,i),s=a/2**((r<15?(r-15)*(r<2?.4:r<4.5?.35:.3):0)+(28.2562-r))/8*6378137/n,l=128/255,u=a+2,p=new Uint8ClampedArray(u*u*4);for(let t=0;t<u;t++){let r=t-1;for(let i=0;i<u;i++){let n=i-1,a=o(n-1,r-1),c=o(n,r-1),f=o(n+1,r-1),d=o(n-1,r),h=o(n+1,r),g=o(n-1,r+1),m=o(n,r+1),y=o(n+1,r+1),v=(t*u+i)*4;p[v]=Math.round(255*Math.min(Math.max((f+h+h+y-(a+d+d+g))*s+l,0),1)),p[v+1]=Math.round(255*Math.min(Math.max((g+m+m+y-(a+c+c+f))*s+l,0),1)),p[v+2]=255,p[v+3]=255}}return p}(n,a.index.z,o,l),t,t)},vy.set(n,p)}let{west:c,south:f,east:d,north:h}=a.bbox,{hillshadeParameters:g,hillshadeSubLayerProps:m}=this.props,y=m?.textureParameters;return new vg({...t,...m,id:y?.magFilter==="nearest"?`${t.id}-nearest`:t.id,parameters:{...m?.parameters,...vf},data:null,_imageCoordinateSystem:"cartesian",image:p.image,bounds:[c,f,d,h],hillshadeParameters:g,hillshadeLatRange:[h,f]})}},vx=[0,0,0,0],vw=new WeakMap;function v_(t,r){let i=function(t){if(!t||"object"!=typeof t)return fl("color-relief-color",t,"elevation");let r=JSON.stringify(t),i=vw.get(t);return i?.snapshot!==r&&(i={snapshot:r,stops:fl("color-relief-color",t,"elevation")},vw.set(t,i)),i.stops}(t),n=i?{elevationStops:[...i.inputs],colorStops:[...i.colors]}:{elevationStops:[],colorStops:[]};if(n.elevationStops.length<1&&(n.elevationStops=[0],n.colorStops=[vx]),n.elevationStops.length<2&&(n.elevationStops.push(n.elevationStops[0]+1),n.colorStops.push(n.colorStops[0])),n.elevationStops.length<=r)return n;let a={elevationStops:[],colorStops:[]},o=(n.elevationStops.length-1)/(r-1);for(let t=0;t<n.elevationStops.length-.5;t+=o)a.elevationStops.push(n.elevationStops[Math.round(t)]),a.colorStops.push(n.colorStops[Math.round(t)]);return a}function vS(t){return Math.min(Math.max(Math.round((t+32768)*256),0),0xffffff)}function vP(t,r,i){let n=vS(i);t[r]=Math.floor(n/65536),t[r+1]=Math.floor(n/256)%256,t[r+2]=n%256,t[r+3]=255}function vL(t){return vS(t)/256-32768}var vT={name:"colorRelief",fs:`layout(std140) uniform colorReliefUniforms {
  float opacity;
  float rampSize;
} colorRelief;

// Colors in the first row, elevations in the second, encoded as the DEM texture encodes them.
uniform sampler2D colorReliefRamp;

float colorRelief_getStop(int stop) {
  vec3 data = floor(texelFetch(colorReliefRamp, ivec2(stop, 1), 0).rgb * 255.0 + 0.5);
  return dot(data, vec3(256.0, 1.0, 1.0 / 256.0)) - 32768.0;
}

// MapLibre GL JS's color-relief fragment shader. \`uv\` is the position in the tile.
vec4 colorRelief_getColor(sampler2D dem, vec2 uv) {
  // The texture has a one-pixel border around the tile.
  vec2 size = vec2(textureSize(dem, 0));
  vec4 data = texture(dem, (uv * (size - 2.0) + 1.0) / size) * 255.0;
  data.a = -1.0;
  float elevation = dot(data, vec4(256.0, 1.0, 1.0 / 256.0, 32768.0));

  // Binary search for the stops around the elevation.
  int count = int(colorRelief.rampSize + 0.5);
  int r = count - 1;
  int l = 0;
  float elevationL = colorRelief_getStop(l);
  float elevationR = colorRelief_getStop(r);
  while (r - l > 1) {
    int m = (r + l) / 2;
    float elevationM = colorRelief_getStop(m);
    if (elevation < elevationM) {
      r = m;
      elevationR = elevationM;
    } else {
      l = m;
      elevationL = elevationM;
    }
  }
  // Stops that round to one elevation step have no width: an elevation at or above them takes the
  // upper stop's color, as the search does where equal stops are followed by another.
  float t = elevationR > elevationL
    ? (elevation - elevationL) / (elevationR - elevationL)
    : (elevation < elevationL ? 0.0 : 1.0);
  // MapLibre samples a linearly filtered texture of the colors, clamped to its edges.
  float x = clamp(float(l) + t, 0.0, float(count - 1));
  int i = min(int(x), count - 2);
  vec4 color = mix(
    texelFetch(colorReliefRamp, ivec2(i, 0), 0),
    texelFetch(colorReliefRamp, ivec2(i + 1, 0), 0),
    x - float(i)
  );
  return color * colorRelief.opacity;
}
`,source:`struct ColorReliefUniforms {
  opacity: f32,
  rampSize: f32,
};

@group(0) @binding(auto) var<uniform> colorRelief: ColorReliefUniforms;
// Colors in the first row, elevations in the second, encoded as the DEM texture encodes them.
@group(0) @binding(auto) var colorReliefRamp: texture_2d<f32>;

// The GLSL functions above, in WGSL.
fn colorRelief_getStop(stop: i32) -> f32 {
  let data = floor(textureLoad(colorReliefRamp, vec2<i32>(stop, 1), 0).rgb * 255.0 + 0.5);
  return dot(data, vec3<f32>(256.0, 1.0, 1.0 / 256.0)) - 32768.0;
}

// The elevation texture is sampled from its first mip level: it has no others.
fn colorRelief_getColor(dem: texture_2d<f32>, demSampler: sampler, uv: vec2<f32>) -> vec4<f32> {
  let size = vec2<f32>(textureDimensions(dem, 0));
  var data = textureSampleLevel(dem, demSampler, (uv * (size - 2.0) + 1.0) / size, 0.0) * 255.0;
  data.a = -1.0;
  let elevation = dot(data, vec4<f32>(256.0, 1.0, 1.0 / 256.0, 32768.0));

  let count = i32(colorRelief.rampSize + 0.5);
  var r = count - 1;
  var l = 0;
  var elevationL = colorRelief_getStop(l);
  var elevationR = colorRelief_getStop(r);
  while (r - l > 1) {
    let m = (r + l) / 2;
    let elevationM = colorRelief_getStop(m);
    if (elevation < elevationM) {
      r = m;
      elevationR = elevationM;
    } else {
      l = m;
      elevationL = elevationM;
    }
  }
  var t = select(1.0, 0.0, elevation < elevationL);
  if (elevationR > elevationL) {
    t = (elevation - elevationL) / (elevationR - elevationL);
  }
  let x = clamp(f32(l) + t, 0.0, f32(count - 1));
  let i = min(i32(x), count - 2);
  let color = mix(
    textureLoad(colorReliefRamp, vec2<i32>(i, 0), 0),
    textureLoad(colorReliefRamp, vec2<i32>(i + 1, 0), 0),
    x - f32(i)
  );
  return color * colorRelief.opacity;
}
`,uniformTypes:{opacity:"f32",rampSize:"f32"}},vM={"fs:#main-end":`
  if (!bool(picking.isActive)) {
    fragColor = colorRelief_getColor(bitmapTexture, geometry.uv) * layer.opacity;
  }
`},vA={"fs:DECKGL_FILTER_COLOR":`
  let colorReliefColor = colorRelief_getColor(bitmapTexture, bitmapTextureSampler, geometry.uv) *
    layer.opacity;
  *color = vec4<f32>(
    select(vec3<f32>(0.0), colorReliefColor.rgb / colorReliefColor.a, colorReliefColor.a > 0.0),
    colorReliefColor.a
  );
`},vz=class extends hH{static layerName="ColorReliefBitmapLayer";getShaders(){let t=super.getShaders();return{...t,modules:[...t.modules,vT],inject:{...t.inject,..."webgpu"===this.context.device.type?vA:vM}}}draw(t){let{colorRampTexture:r,colorReliefOpacity:i}=this.props,n={opacity:i,rampSize:r.size,colorReliefRamp:r.texture};for(let t of this.getModels())t.shaderInputs.setProps({colorRelief:n});super.draw(t)}},vC=new WeakMap,vk=class extends vv{static layerName="ColorReliefTileLayer";static defaultProps={...vv.defaultProps,colorReliefColor:{type:"object",value:null,compare:!1},colorReliefOpacity:{type:"number",value:1},colorReliefUnpack:{type:"array",value:[6553.6,25.6,.1,1e4],compare:!1},colorReliefSubLayerProps:{type:"object",value:null,compare:!1}};updateState(t){super.updateState(t);let{colorRamp:r}=this.state;r&&r.key!==this.getColorRampKey()&&this.state.tileLayers?.clear()}finalizeState(){super.finalizeState(),this.state.colorRamp?.texture.destroy(),this.state.colorRamp=void 0}getColorRampKey(){let{colorReliefColor:t,colorReliefUnpack:r}=this.props;return JSON.stringify([t,r])}getColorRampTexture(){let t,r,{device:i}=this.context,{colorReliefColor:n,colorReliefUnpack:a}=this.props,o=this.getColorRampKey(),s=this.state.colorRamp;if(s?.key===o&&s.device===i)return s;s?.texture.destroy();let l=v_(n,i.limits.maxTextureDimension2D),u=l.colorStops.length,p=i.createTexture({format:"rgba8unorm",width:u,height:2,mipLevels:1,sampler:{minFilter:"nearest",magFilter:"nearest"}});return p.writeData((r=new Uint8Array(2*(t=l.colorStops.length)*4),l.colorStops.forEach(([t,i,n,a],o)=>{let s=Math.round(255*a),l=t=>0===a?0:Math.round(Math.round(255*t/a)*s/255);r.set([l(t),l(i),l(n),s],4*o)}),l.elevationStops.forEach((i,n)=>{vP(r,(t+n)*4,function(t,[r,i,n,a]){let o=[r,i,n].filter(t=>0!==t);if(0===o.length)return vL(-a);let s=Math.min(...o),l=Math.round(255*o.reduce((t,r)=>t+r)/s);return vL(Math.min(Math.max(Math.round((t+a)/s),0),l)*s-a)}(i,a))}),r)),this.state.colorRamp={texture:p,size:u,key:o,device:i},this.state.colorRamp}renderSubLayers(t){let r=t.data,i=t.tile;if(!r||"u"<typeof ImageData)return null;let{getNeighbor:n,key:a}=this.getDemNeighbors(i),o=vC.get(r);if(o?.key!==a){let t=r.dim+2;o={key:a,image:new ImageData(function(t,r=()=>null){let i=va(t,r),n=t.dim+2,a=new Uint8ClampedArray(n*n*4);for(let t=0;t<n;t++)for(let r=0;r<n;r++)vP(a,(t*n+r)*4,i(r-1,t-1));return a}(r,n),t,t)},vC.set(r,o)}let{west:s,south:l,east:u,north:p}=i.bbox,{colorReliefOpacity:c,colorReliefSubLayerProps:f}=this.props,d=f?.textureParameters;return new vz({...t,...f,id:d?.magFilter==="nearest"?`${t.id}-nearest`:t.id,parameters:{...f?.parameters,...vf},data:null,_imageCoordinateSystem:"cartesian",image:o.image,bounds:[s,l,u,p],colorRampTexture:this.getColorRampTexture(),colorReliefOpacity:c})}},vO=class{width;height;cellSize;columns;rows;cells;shapes=[];modes=[];seen=[];query=0;constructor(t,r,i){this.width=t,this.height=r,this.cellSize=i,this.columns=Math.max(1,Math.ceil(t/i)),this.rows=Math.max(1,Math.ceil(r/i)),this.cells=Array.from({length:this.columns*this.rows},()=>[])}get size(){return this.modes.length}insert(t,r,i,n,a="never"){this.add([t,r,i,n],a,t,r,i,n)}insertCircle(t,r,i,n="never"){this.add([t,r,i,NaN],n,t-i,r-i,t+i,r+i)}hitTest(t,r,i,n,a="never"){return this.test(t,r,i,n,a,(a,o,s,l)=>Number.isNaN(l)?vE(a,o,s,t,r,i,n):t<=s&&r<=l&&i>=a&&n>=o)}hitTestCircle(t,r,i,n="never"){return this.test(t-i,r-i,t+i,r+i,n,(n,a,o,s)=>Number.isNaN(s)?(n-t)**2+(a-r)**2<=(o+i)**2:vE(t,r,i,n,a,o,s))}isInside(t,r,i,n){return i>=0&&n>=0&&t<this.width&&r<this.height}add(t,r,i,n,a,o){let s=this.modes.length;this.shapes.push(...t),this.modes.push(r),this.seen.push(-1),this.forEachCell(i,n,a,o,t=>(this.cells[t].push(s),!1))}test(t,r,i,n,a,o){if(!this.isInside(t,r,i,n))return!1;let s=++this.query,{shapes:l,modes:u,seen:p}=this;return this.forEachCell(t,r,i,n,t=>{for(let i of this.cells[t]){var r;if(p[i]===s)continue;p[i]=s;let t=4*i;if(r=u[i],"always"!==a&&("never"===a||"never"===r)&&o(l[t],l[t+1],l[t+2],l[t+3]))return!0}return!1})}forEachCell(t,r,i,n,a){let o=this.toCell(t,this.columns),s=this.toCell(r,this.rows),l=this.toCell(i,this.columns),u=this.toCell(n,this.rows);for(let t=o;t<=l;t++)for(let r=s;r<=u;r++)if(a(r*this.columns+t))return!0;return!1}toCell(t,r){return Math.max(0,Math.min(r-1,Math.floor(t/this.cellSize)))}};function vE(t,r,i,n,a,o,s){let l=t-Math.max(n,Math.min(t,o)),u=r-Math.max(a,Math.min(r,s));return l*l+u*u<=i*i}function vI(t,r,i){if(r.box){let[n,a,o,s]=r.box;return t.isInside(n,a,o,s)&&("always"===i||!t.hitTest(n,a,o,s,i))}let{circles:n}=r,a=!1;for(let r=0;r<n.length;r+=3){let[o,s,l]=[n[r],n[r+1],n[r+2]];if(a||=t.isInside(o-l,s-l,o+l,s+l),"always"!==i&&t.hitTestCircle(o,s,l,i))return!1}return a}function vF(t,r,i){if(r.box){let[n,a,o,s]=r.box;t.insert(n,a,o,s,i);return}let{circles:n}=r;for(let r=0;r<n.length;r+=3)t.insertCircle(n[r],n[r+1],n[r+2],i)}var vR=class{interval=300;layers=new Map;views=new Map;capacity=0;allocations=0;version=0;symbols=[];states=[];rootIndices={layers:null,byId:new Map};register(t){let r=t.getPlacementSlotCount(),i=this.layers.get(t);if(i&&i.count>=r)return i.count=r,i.base;let n=this.allocate(r,t),a=++this.allocations;return i?(i.base=n,i.count=r,i.allocation=a):this.layers.set(t,{base:n,count:r,allocation:a}),this.version++,n}unregister(t){this.layers.delete(t)&&this.version++}getSlotBase(t){return this.layers.get(t)?.base??-1}allocate(t,r){let i=[...this.layers].filter(([t])=>t!==r).map(([,{base:t,count:r}])=>[t,t+r]).sort((t,r)=>t[0]-r[0]),n=0;for(let[r,a]of i){if(r-n>=t)break;n=Math.max(n,a)}let a=Math.max(this.capacity,1024);for(;a<n+t;)a*=2;if(a!==this.capacity)for(let t of(this.capacity=a,this.views.values())){let r=new Uint8Array(4*a);r.set(t.values),t.values=r,t.dirty=!0}return n}getView(t){let r=this.views.get(t.id);return r||(r={values:new Uint8Array(4*Math.max(this.capacity,1024)),table:null,tableHeight:0,dirty:!0,viewport:null,revision:"",slotLayout:"",placedAt:-1/0,placements:0,frame:NaN,frameViewport:null,lastViewport:null,movedAt:-1/0,anchors:new WeakMap},this.views.set(t.id,r)),r}prepare(t,r,i,n,a=n){let o=this.getView(r);if(!i&&a!==o.frame){o.frame=a,o.lastViewport=o.frameViewport,o.frameViewport=r;let t=this.getRevision(r),i=this.getSlotLayout(),s=t!==o.revision||!o.viewport||!o.viewport.equals(r);o.lastViewport&&!o.lastViewport.equals(r)&&(o.movedAt=n);let l=o.movedAt+100-n;clearTimeout(o.frameTimer),s&&(l<=0||i!==o.slotLayout||n-o.placedAt>=this.interval?this.place(o,r,t,i,n):o.frameTimer=this.requestFrame(l))}return this.getTable(t,o)}requestFrame(t){return setTimeout(()=>{let[t]=this.layers.keys();t?.setNeedsRedraw()},t)}getRevision(t){let r=`${this.version}`,i=this.states;for(let[n,{base:a}]of(i.length=0,this.layers)){let o=n.isDrawnIn(t),s=this.getRootIndex(n);i.push({layer:n,base:a,drawn:o,rootIndex:s}),r+=`|${n.getPlacementRevision()}:${o?s:"hidden"}`}return r}getRootIndex(t){let r=t.getPlacementRoot?.();if(!r)return -1;if(r.layers!==this.rootIndices.layers){let t=new Map;r.layers.forEach((r,i)=>{r.parent||t.set(r.id,i)}),this.rootIndices={layers:r.layers,byId:t}}return this.rootIndices.byId.get(r.root.id)??-1}getSlotLayout(){let t="";for(let[r,{allocation:i}]of this.layers)t+=`|${i}:${r.getPlacementSlotRevision()}`;return t}getTable(t,r){let i=r.values.length/4/1024;return(r.table?.device!==t||r.tableHeight!==i)&&(r.table?.destroy(),r.table=du(t,"rgba8unorm",1024,i),r.tableHeight=i,r.dirty=!0),r.dirty&&(dp(r.table,r.values),r.dirty=!1),r.table}place(t,r,i,n,a){let o=new vO(r.width+200,r.height+200,25);t.values.fill(0);let s=this.symbols,l=t.anchors,u=new WeakMap;for(let{layer:i,base:n}of this.getPlacementOrder()){s.length=0;let a=i.getPlacementSymbols(r,n,s);if(a)for(let r of s){let{textAnchors:i}=r,n=function(t,r,i,n=-1){let a;if(r.occluded||r.iconPending&&!i.iconOptional)return 0;let{icon:o,textAnchors:s}=r,{text:l}=r,u=0;if(l&&s&&s.shapes.length>1){let r=function(t,r,i,n){if(n>=0&&n<r.length&&vI(t,r[n],"never"))return n;for(let n of"never"===i?["never"]:["never",i])for(let i=0;i<r.length;i++)if(vI(t,r[i],n))return i;return -1}(t,s.shapes,i.textOverlap,n);a=r>=0,u=Math.max(r,0),l=s.shapes[u]}else a=!!l&&vI(t,l,i.textOverlap);let p=!!o&&vI(t,o,i.iconOverlap),c=i.textOptional||!l,f=i.iconOptional||!o;c||f?f?c||(p=p&&a):a=p&&a:p=a=p&&a,a&&!i.textIgnorePlacement&&vF(t,l,i.textOverlap),p&&!i.iconIgnorePlacement&&vF(t,o,i.iconOverlap);let d="always"===i.textOverlap,h="always"===i.iconOverlap,g=d&&(h||!i.hasIconData||i.iconOptional),m=h&&(d||!i.hasTextData||i.textOptional);return(a||g&&l?1:0)|(p||m&&o?2:0)|u<<2}(o,r,a,i?l.get(i.key)??-1:-1),s=n>>2,p=i?i.slots[s]:r.slot;t.values[4*p]=1&n?255:0,t.values[4*r.slot+1]=2&n?255:0,i&&1&n&&u.set(i.key,s)}}t.anchors=u,s.length=0,t.viewport=r,t.revision=i,t.slotLayout=n,t.placedAt=a,t.placements++,t.dirty=!0}getVisibility(t){let r=this.views.get(t.id);return r?.placements?{values:r.values,placements:r.placements}:null}getPlacementOrder(){return this.states.filter(t=>t.drawn).map(t=>({state:t,order:t.layer.getPlacementOrder()})).sort((t,r)=>r.state.rootIndex-t.state.rootIndex||r.order-t.order).map(({state:t})=>t)}destroy(){for(let t of this.views.values())clearTimeout(t.frameTimer),t.table?.destroy();this.views.clear(),this.states.length=0,this.rootIndices={layers:null,byId:new Map}}},vD=new WeakMap;function vj(t){let r=vD.get(t);return r||(r={placement:new vR,users:0},vD.set(t,r)),r.users++,r.placement}function v$(t){let r=t&&vD.get(t);r&&0==--r.users&&(r.placement.destroy(),vD.delete(t))}function vN(t){let r=t.context;return r?.layerManager||r||t}var vB={name:"labelPlacement",vs:`uniform highp sampler2D labelPlacementTable;
layout(std140) uniform labelPlacementUniforms {
  float part;
} labelPlacement;
`,uniformTypes:{part:"f32"}},vG={"vs:#decl":`
in float instancePlacementSlots;
`,"vs:DECKGL_FILTER_GL_POSITION":`
  if (instancePlacementSlots >= 0.0) {
    int labelPlacement_slot = int(instancePlacementSlots + 0.5);
    vec2 labelPlacement_value = texelFetch(
      labelPlacementTable,
      ivec2(labelPlacement_slot % 1024, labelPlacement_slot / 1024),
      0
    ).rg;
    float labelPlacement_visible = labelPlacement.part < 0.5
      ? labelPlacement_value.r
      : labelPlacement_value.g;
    if (labelPlacement_visible < 0.5) {
      // Every vertex of the quad lands beyond the far plane, so it is clipped.
      position = vec4(0.0, 0.0, 2.0, 1.0);
    }
  }
`},vW={name:vB.name,module:{name:vB.name,source:`
struct LabelPlacementUniforms {
  part: f32,
};
@group(1) @binding(auto) var<uniform> labelPlacement: LabelPlacementUniforms;
@group(1) @binding(auto) var<storage, read> labelPlacementTable: array<u32>;
`,uniformTypes:vB.uniformTypes},vertexInputs:{instancePlacementSlots:"f32"},injections:{"wgsl:vs:DECKGL_FILTER_GL_POSITION":`
  if (instancePlacementSlots >= 0.0 && labelPlacement.part >= 0.0) {
    let parts = unpack4x8unorm(labelPlacementTable[u32(instancePlacementSlots + 0.5)]);
    if (select(parts.r, parts.g, labelPlacement.part >= 0.5) < 0.5) {
      *position = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    }
  }
`}},vU=new WeakMap,vH=new WeakMap,vV=class extends lS.A{static extensionName="LabelPlacementExtension";static defaultProps={labelPlacement:{type:"object",value:null,compare:!1},getPlacementSlot:{type:"accessor",value:-1},placementPart:0};isEnabled(t){return null!==t.getAttributeManager()}getShaders(t){return t.isEnabled(this)?"webgpu"===this.context.device.type?{plugins:[vW]}:{modules:[vB],inject:vG}:null}initializeState(t,r){r.isEnabled(this)&&this.getAttributeManager().add({instancePlacementSlots:{size:1,stepMode:"dynamic",accessor:"getPlacementSlot",defaultValue:-1}})}updateState(t,r){if(!r.isEnabled(this))return;let i="webgpu"!==this.context.device.type||this.props.labelPlacement?this.props.placementPart??0:-1;this.setShaderModuleProps({labelPlacement:{part:i}})}draw(t,r){var i;let n,{labelPlacement:a}=this.props,{device:o,viewport:s}=this.context;if(!a&&"webgpu"!==o.type||!s||!r.isEnabled(this))return;let l=!!t?.shaderModuleProps?.picking?.isActive,u=performance.now(),p=this.context.timeline?.getTime(),c=a?a.prepare(o,s,l,u,p??u):(i=this.state,(n=vU.get(i))||(n=du(o,"rgba8unorm",1,1),vU.set(i,n)),n),f=this.getModels();if(f.some(t=>vH.get(t)!==c))for(let t of(this.setShaderModuleProps({labelPlacement:{labelPlacementTable:c}}),f))vH.set(t,c)}finalizeState(){let t=vU.get(this.state);t&&(t.destroy(),vU.delete(this.state))}},vZ={name:"sdfIcon",vs:`in vec4 instanceSdfIcons;
in vec4 instanceSdfIconHaloColors;
out vec4 sdfIcon_params;
out vec4 sdfIcon_haloColor;
`,fs:`in vec4 sdfIcon_params;
in vec4 sdfIcon_haloColor;
`},vq="0.75",vK={"vs:#main-end":`
  float sdfIcon_scale = max(instanceSdfIcons.y, 1e-6);
  float sdfIcon_edgeGamma = 0.105 / max(project.devicePixelRatio, 1e-6);
  float sdfIcon_haloWidth = instanceSdfIcons.z / sdfIcon_scale;
  float sdfIcon_haloEdge = (6.0 - sdfIcon_haloWidth) / 8.0;
  float sdfIcon_haloBlur = instanceSdfIcons.w * 1.19 / 8.0;
  sdfIcon_params = vec4(
    instanceSdfIcons.x,
    sdfIcon_edgeGamma / sdfIcon_scale,
    sdfIcon_haloEdge,
    (sdfIcon_haloBlur + sdfIcon_edgeGamma) / sdfIcon_scale
  );
  sdfIcon_haloColor = instanceSdfIconHaloColors;
`,"float a = texColor.a * layer.opacity * vColor.a;":`
  if (sdfIcon_params.x > 0.5) {
    float sdfIcon_distance = texColor.a;
    float sdfIcon_edge = ${vq};
    float sdfIcon_gamma = sdfIcon_params.y;
    float sdfIcon_fill = vColor.a *
      smoothstep(sdfIcon_edge - sdfIcon_gamma, sdfIcon_edge + sdfIcon_gamma, sdfIcon_distance);
    float sdfIcon_halo = 0.0;
    if (sdfIcon_haloColor.a > 0.0) {
      // The halo is a ring: it fades out inside the fill's edge, so that a translucent fill does
      // not show it, and fades in at its outer edge.
      float sdfIcon_haloGamma = sdfIcon_params.w;
      float sdfIcon_inside = smoothstep(
        sdfIcon_edge, sdfIcon_edge + 2.0 * sdfIcon_haloGamma, sdfIcon_distance
      );
      float sdfIcon_outside = smoothstep(
        sdfIcon_params.z - sdfIcon_haloGamma, sdfIcon_params.z + sdfIcon_haloGamma, sdfIcon_distance
      );
      sdfIcon_halo = sdfIcon_haloColor.a * min(sdfIcon_outside, 1.0 - sdfIcon_inside);
    }
    // The fill over the halo, in one pass.
    float sdfIcon_alpha = sdfIcon_fill + (1.0 - sdfIcon_fill) * sdfIcon_halo;
    if (sdfIcon_alpha > 0.0) {
      vec3 sdfIcon_haloRgb = (1.0 - sdfIcon_fill) * sdfIcon_halo * sdfIcon_haloColor.rgb;
      color = (sdfIcon_fill * vColor.rgb + sdfIcon_haloRgb) / sdfIcon_alpha;
    }
    a = sdfIcon_alpha * layer.opacity;
  }
`},vJ=[[/@location\(9\) instancePixelOffset: vec2<f32>,/,`$&
  @location(12) instanceSdfIcons: vec4<f32>,
  @location(13) instanceSdfIconHaloColors: vec4<f32>,`],[/@location\(4\) pickingColor: vec3<f32>,/,`$&
  @location(5) @interpolate(flat) sdfParams: vec4<f32>,
  @location(6) @interpolate(flat) haloColor: vec4<f32>,`],[/var outp: Varyings;/,`$&
  let sdfIcon = inp.instanceSdfIcons;
  let scale = max(sdfIcon.y, 1e-6);
  let edgeGamma = 0.105 / max(project.devicePixelRatio, 1e-6);
  let haloEdge = (6.0 - sdfIcon.z / scale) / 8.0;
  let haloBlur = sdfIcon.w * 1.19 / 8.0;
  outp.sdfParams = vec4<f32>(sdfIcon.x, edgeGamma / scale, haloEdge, (haloBlur + edgeGamma) / scale);
  outp.haloColor = inp.instanceSdfIconHaloColors;`],[/let rgb = mix\(texColor.rgb, inp.vColor.rgb, inp.vColorMode\);\s+let a = texColor.a \* layer.opacity \* inp.vColor.a;/,`var rgb = mix(texColor.rgb, inp.vColor.rgb, inp.vColorMode);
  var a = texColor.a * layer.opacity * inp.vColor.a;
  if (inp.sdfParams.x > 0.5) {
    let edge = ${vq};
    let gamma = inp.sdfParams.y;
    let fill = inp.vColor.a * smoothstep(edge - gamma, edge + gamma, texColor.a);
    let haloEdge = inp.sdfParams.z;
    let haloGamma = inp.sdfParams.w;
    let inside = smoothstep(edge, edge + 2.0 * haloGamma, texColor.a);
    let outside = smoothstep(haloEdge - haloGamma, haloEdge + haloGamma, texColor.a);
    let halo = (1.0 - fill) * inp.haloColor.a * min(outside, 1.0 - inside);
    let alpha = fill + halo;
    if (alpha > 0.0) {
      rgb = (fill * inp.vColor.rgb + halo * inp.haloColor.rgb) / alpha;
    }
    a = alpha * layer.opacity;
  }`]],vY=class extends lS.A{static extensionName="SdfIconExtension";static defaultProps={getSdfIcon:{type:"accessor",value:[0,1,0,0]},getSdfIconHaloColor:{type:"accessor",value:[0,0,0,0]}};getShaders(){return"webgpu"===this.context.device.type?{}:{modules:[vZ],inject:vK}}initializeState(){this.getAttributeManager()?.addInstanced({instanceSdfIcons:{size:4,accessor:"getSdfIcon",defaultValue:[0,1,0,0]},instanceSdfIconHaloColors:{size:4,type:"unorm8",accessor:"getSdfIconHaloColor",defaultValue:[0,0,0,0]}})}},vX=dc({name:"globeHorizon",dependencies:[lO.A],inject:{"vs:#decl":`
bool tangramBillboardOccluded(vec3 commonPosition) {
  vec3 wRow = vec3(project.viewProjectionMatrix[0][3],
    project.viewProjectionMatrix[1][3], project.viewProjectionMatrix[2][3]);
  return dot(wRow, wRow) > 0.0 && project_globe_is_occluded(commonPosition);
}
// The native test is perspective-only; the hook below tests parallel rays instead.
#define project_globe_is_occluded tangramBillboardOccluded
`,"vs:DECKGL_FILTER_GL_POSITION":{order:1,injection:`
  if (project.projectionMode == PROJECTION_MODE_GLOBE) {
    vec3 globeHorizon_normal = normalize(geometry.position.xyz);
    mat4 globeHorizon_m = project.viewProjectionMatrix;
    vec3 globeHorizon_wRow = vec3(globeHorizon_m[0][3], globeHorizon_m[1][3], globeHorizon_m[2][3]);
    bool globeHorizon_hidden = dot(globeHorizon_wRow, globeHorizon_wRow) == 0.0
      ? dot(globeHorizon_normal, vec3(globeHorizon_m[0][2], globeHorizon_m[1][2], globeHorizon_m[2][2])) > 0.0
      : dot(globeHorizon_normal, project.cameraPosition) < GLOBE_RADIUS;
    if (globeHorizon_hidden) {
      // Every vertex of the quad lands beyond the far plane, so it is clipped. In the collision
      // pass this keeps a hidden label out of the collision map.
      position = vec4(0.0, 0.0, 2.0, 1.0);
    }
  }
`}}}),vQ=class extends lS.A{static extensionName="GlobeHorizonExtension";getShaders(){return"webgpu"===this.context.device.type?{}:{plugins:[vX]}}};function v0(t){let r="project_globe_is_occluded(anchorCommon)";if(!t.includes(r))throw Error("The WGSL billboard horizon test has changed");return t.replace(r,"label_isOccluded(anchorCommon)")+`
fn label_isOccluded(anchor: vec3<f32>) -> bool {
  let m = project.viewProjectionMatrix;
  let w = vec3<f32>(m[0][3], m[1][3], m[2][3]);
  if (project.projectionMode == PROJECTION_MODE_GLOBE && dot(w, w) == 0.0) {
    let depth = vec3<f32>(m[0][2], m[1][2], m[2][2]);
    return dot(anchor, depth) > 0.0;
  }
  return project_globe_is_occluded(anchor);
}
`}function v1(t,r){return r.reduce((t,[r,i])=>{if(!r.test(t))throw Error(`LabelIconLayer: the IconLayer shader no longer matches ${r}`);return t.replace(r,i)},t)}var v2=class extends pt.A{static layerName="LabelIconLayer";getShaders(){let t=super.getShaders();if("webgpu"!==this.context.device.type)return t;let r=v0(t.source);return this.props.extensions.some(t=>t instanceof vY)&&(r=v1(r,vJ)),{...t,source:r}}},v3=class extends u7.A{static layerName="LabelBackgroundLayer";getShaders(){let t=super.getShaders();return"webgpu"===this.context.device.type?{...t,source:v0(t.source)}:t}},v4={minFilter:"linear",mipmapFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"},v5=new WeakMap,v6=class{constructor(t,{maxMipLevels:r}={}){this.device=t,this.options={maxMipLevels:r},this.optionsKey=function({maxMipLevels:t}){return void 0===t?"mip:all":`mip:${t}`}(this.options)}device;images=new Set;options;optionsKey;getTextures(){let t=v5.get(this.device);t||(t=new Map,v5.set(this.device,t));let r=t.get(this.optionsKey);return r||(r=new Map,t.set(this.optionsKey,r)),r}get(t){let r=this.getTextures(),i=r.get(t);return i||(i={texture:function(t,r,{maxMipLevels:i}){let n=r.constructor&&"Object"!==r.constructor.name?{data:r}:r,a=n.width??n.data.width??1,o=n.height??n.data.height??1,s=t.createTexture({...n,sampler:v4,mipLevels:Math.max(1,Math.min(i??1/0,t.getMipLevelCount(a,o)))});return"webgl"===t.type?s.generateMipmapsWebGL():"webgpu"===t.type&&t.generateMipmapsWebGPU(s),s}(this.device,t,this.options),users:0},r.set(t,i)),!this.images.has(t)&&(this.images.add(t),i.users++),i.texture}retainOnly(t){let r=new Set(t);for(let t of this.images)r.has(t)||this.release(t)}releaseAll(){for(let t of this.images)this.release(t)}release(t){this.images.delete(t);let r=this.getTextures(),i=r.get(t);i&&--i.users<=0&&(i.texture.destroy(),r.delete(t))}},v8=`pixelOffset = rotate_by_angle(pixelOffset, instanceAngles) * instanceScale;
pixelOffset += instancePixelOffset;`,v9="vTextureCoords = mix(",v7={start:0,middle:.5,end:1},be={left:0,center:.5,right:1},bt={getLetterSpacing:{type:"accessor",value:0},getTextJustify:{type:"accessor",value:"auto"},getLineGlyphs:{type:"function",value:null,optional:!0},getLineGlyphKey:{type:"function",value:null,optional:!0},atlasMipLevels:{type:"number",value:2},edgeGammaCapped:{type:"boolean",value:!0},_getFontRenderer:{type:"function",value:function(t){var r,i;let n,{fontSize:a,buffer:o,radius:s,cutoff:l,fontFamily:u}=t,{fontStyle:p,fontWeight:c}=(r=t.fontWeight,(n=/^(italic|oblique)\s+(.*)$/.exec(String(r)))?{fontStyle:n[1],fontWeight:n[2]}:{fontStyle:"normal",fontWeight:String(r)}),f=new pr.A({fontSize:a,buffer:o,radius:s,cutoff:l,fontFamily:u,fontWeight:c,fontStyle:p}),d={pixels:0};i=f.ctx,f.ctx=new Proxy(i,{get(t,r){if("measureText"===r)return r=>{let i=t.measureText(r),n=i.actualBoundingBoxLeft>0?Math.ceil(i.actualBoundingBoxLeft):0;return d.pixels=n,{width:i.width,actualBoundingBoxAscent:i.actualBoundingBoxAscent,actualBoundingBoxDescent:i.actualBoundingBoxDescent,actualBoundingBoxLeft:i.actualBoundingBoxLeft-n,actualBoundingBoxRight:i.actualBoundingBoxRight+n,fontBoundingBoxAscent:i.fontBoundingBoxAscent,fontBoundingBoxDescent:i.fontBoundingBoxDescent}};if("fillText"===r)return(r,i,n)=>t.fillText(r,i+d.pixels,n);let i=Reflect.get(t,r,t);return"function"==typeof i?i.bind(t):i},set:(t,r,i)=>Reflect.set(t,r,i,t)});let h=document.createElement("canvas").getContext("2d");return h.font=`${p} ${c} ${a}px ${u}`,{measure(t){if(void 0===t){let t=h.measureText("A");return t.fontBoundingBoxAscent?{advance:0,width:0,ascent:Math.ceil(t.fontBoundingBoxAscent),descent:Math.ceil(t.fontBoundingBoxDescent)}:{advance:0,width:0,ascent:.9*a,descent:.3*a}}let r=h.measureText(t);if(!r.actualBoundingBoxAscent)return{advance:r.width,width:r.width,ascent:.9*a,descent:.3*a};let{actualBoundingBoxLeft:i,actualBoundingBoxRight:n}=r,o=i>0?Math.max(Math.ceil(n+i),Math.ceil(n-i+Math.ceil(i))):Math.ceil(n-i);return{advance:r.width,width:o,ascent:Math.ceil(r.actualBoundingBoxAscent),descent:Math.ceil(r.actualBoundingBoxDescent)}},draw(t){let r=f.draw(t),i=Math.min(d.pixels,Math.max(0,r.width-1)),n=Math.max(1,r.width-i),a=new ImageData(n,Math.max(1,r.height));for(let t=0;t<r.height;t++)for(let o=0;o<n;o++)a.data[4*(t*n+o)+3]=r.data[t*r.width+o+i];return{data:a,left:o+d.pixels-(r.glyphLeft||0)-i,top:o}}}}}};function br(t,r,i){return"function"==typeof t?t(r,i):t}var bi=new WeakMap,bn=new WeakMap,ba=new WeakMap;function bo(t,r){let i=t.get(r);return i||(i=new WeakMap,t.set(r,i)),i}var bs={name:"labelEdge",source:`
struct LabelEdgeUniforms {
  distancePerAtlasPixel: f32,
  foreshortening: f32,
  capped: f32,
  blur: f32,
  blurCapped: f32,
};
@group(0) @binding(auto) var<uniform> labelEdge: LabelEdgeUniforms;
`,fs:`layout(std140) uniform labelEdgeUniforms {
  float distancePerAtlasPixel;
  float foreshortening;
  float capped;
  float blur;
  float blurCapped;
} labelEdge;
`,uniformTypes:{distancePerAtlasPixel:"f32",foreshortening:"f32",capped:"f32",blur:"f32",blurCapped:"f32"}},bl=Math.cos(89*Math.PI/180),bu=/if \(sdf\.enabled\) \{\s*float distance = alpha;\s*alpha = smoothstep\(sdf\.buffer - sdf\.gamma, sdf\.buffer \+ sdf\.gamma, distance\);\s*if \(sdf\.outlineBuffer > 0\.0\) \{\s*float inFill = alpha;\s*float inBorder = smoothstep\(sdf\.outlineBuffer - sdf\.gamma, sdf\.outlineBuffer \+ sdf\.gamma, distance\);\s*color = mix\(sdf\.outlineColor, vColor, inFill\);\s*alpha = inBorder;\s*\}\s*\}/,bp=`if (sdf.enabled) {
      float distance = alpha;
      vec2 atlasPixel = vTextureCoords * vec2(textureSize(iconsTexture, 0));
      // Along y, as MapLibre's gamma_scale: x, which pitch does not shorten, over the pitch's
      // cosine. At pitch 0, and for billboards, both directions are the same.
      float atlasPixelsPerDevicePixel = length(dFdx(atlasPixel)) / labelEdge.foreshortening;
      float labelEdgeGamma =
        0.84 * atlasPixelsPerDevicePixel * labelEdge.distancePerAtlasPixel;
      // TextLayer's smoothing caps the glyph edge as it would be on an unpitched map, before the
      // 1 / cos(pitch) widening: compared after it, the cap would undo the widening on the glyphs
      // that perspective draws small, toward the horizon.
      float unpitchedEdgeGamma = labelEdgeGamma * labelEdge.foreshortening;
      float labelFillGamma = (labelEdge.capped > 0.5 ? min(sdf.gamma, unpitchedEdgeGamma) : unpitchedEdgeGamma) /
        labelEdge.foreshortening;
      alpha = smoothstep(sdf.buffer - labelFillGamma, sdf.buffer + labelFillGamma, distance);
      if (sdf.outlineBuffer > 0.0 && sdf.outlineBuffer < sdf.buffer) {
        // Capped, as TextHaloBlurExtension caps its blur, so that the halo fades out before the
        // distance field ends, at the edge of the glyph's quad, or no later than with sdf.gamma.
        float labelHaloGamma = min(labelEdgeGamma, max(sdf.gamma, sdf.outlineBuffer - 4.0 / 255.0));
        float inBorder = smoothstep(
          sdf.outlineBuffer - labelHaloGamma, sdf.outlineBuffer + labelHaloGamma, distance
        );
        color = sdf.outlineColor;
        float haloGamma = labelHaloGamma;
        alpha = inBorder;
        // The ring's inner edge, inside the glyph, fading over the halo's own width.
        alpha = min(alpha, 1.0 - smoothstep(sdf.buffer, sdf.buffer + 2.0 * haloGamma, distance));
      }
    }`,bc=/if \(sdf.enabled != 0\) \{[\s\S]*?\}(?= else if \(inp.vColorMode)/,bf=`
if (sdf.enabled != 0) {
    let distance = alpha;
    let atlasPixel = inp.vTextureCoords * vec2<f32>(textureDimensions(iconsTexture));
    let unpitched = 0.84 * length(dpdx(atlasPixel)) * labelEdge.distancePerAtlasPixel;
    let fillGamma = select(unpitched, min(sdf.gamma, unpitched), labelEdge.capped > 0.5) / labelEdge.foreshortening;
    alpha = smoothstep(sdf.buffer - fillGamma, sdf.buffer + fillGamma, distance);
    if (sdf.outlineBuffer > 0.0 && sdf.outlineBuffer < sdf.buffer) {
      let limit = sdf.outlineBuffer - 4.0 / 255.0;
      let edge = min(unpitched / labelEdge.foreshortening, max(sdf.gamma, limit));
      var gamma = edge + labelEdge.blur / labelEdge.foreshortening;
      if (labelEdge.blurCapped > 0.5) {
        gamma = max(edge, min(gamma, limit));
      }
      color = sdf.outlineColor;
      let outer = smoothstep(sdf.outlineBuffer - gamma, sdf.outlineBuffer + gamma, distance);
      alpha = min(outer, 1.0 - smoothstep(sdf.buffer, sdf.buffer + 2.0 * gamma, distance));
    }
  }`,bd=class extends u8.A{static layerName="LabelCharactersLayer";static defaultProps={sdfRadius:{type:"number",value:12},sdfEdgeCapped:{type:"boolean",value:!0}};getShaders(){let t=super.getShaders();if("webgpu"===this.context.device.type){let{source:r}=t,i="@location(11) instanceClipRect: vec4<f32>,",n=`pixelOffset = rotate_by_angle(pixelOffset, inp.instanceAngles) * instanceScale;
  pixelOffset = pixelOffset + inp.instancePixelOffset;`,a="outp.position = pos;";if(![i,n,a].every(t=>r.includes(t)))throw Error("LabelCharactersLayer: the WGSL text vertex shader has changed");if(!bc.test(t.source))throw Error(`${this.id}: MultiIconLayer WGSL distance field edges not found`);return{...t,modules:[...t.modules,bs],source:v0(r).replace(i,`${i}
  @location(13) instanceLineGlyphs: vec4<f32>,
  @location(14) instanceGlyphCentres: f32,`).replace(n,`if (inp.instanceLineGlyphs.w > 0.5) {
    pixelOffset.x -= inp.instanceGlyphCentres;
    pixelOffset = rotate_by_angle(pixelOffset, inp.instanceLineGlyphs.z) * instanceScale +
      inp.instanceLineGlyphs.xy;
  } else {
    ${n}
  }`).replace(a,"outp.position = select(pos, vec4<f32>(0.0, 0.0, 2.0, 1.0), inp.instanceLineGlyphs.w < -0.5);").replace(bc,bf)}}if(!bu.test(t.fs))throw Error(`${this.id}: MultiIconLayer's signed distance field edges not found`);let r={...t,modules:[...t.modules,bs],fs:t.fs.replace(bu,bp)},{vs:i}=r;if(!i.includes(v8)||!i.includes(v9))throw Error("LabelCharactersLayer: the text vertex shader has changed");return{...r,vs:i.replace("in vec4 instanceClipRect;","in vec4 instanceClipRect;\nin vec4 instanceLineGlyphs;\nin float instanceGlyphCentres;").replace(v8,`if (instanceLineGlyphs.w > 0.5) {
  // A glyph along a line: turned about its advance centre, placed on the line.
  pixelOffset.x -= instanceGlyphCentres;
  pixelOffset = rotate_by_angle(pixelOffset, instanceLineGlyphs.z) * instanceScale + instanceLineGlyphs.xy;
} else {
${v8}
}`).replace(v9,`if (instanceLineGlyphs.w < -0.5) {
  gl_Position = vec4(0.0);
}
${v9}`)}}initializeState(){super.initializeState(),this.getAttributeManager().addInstanced({instanceLineGlyphs:{size:4,accessor:"getLineGlyphs",update:this.calculateInstanceLineGlyphs},instanceGlyphCentres:{size:1,accessor:["getIcon","getIconOffsets","getLineGlyphs"],update:this.calculateInstanceGlyphCentres}})}updateState(t){super.updateState(t);let{props:r,oldProps:i}=t,n=this.getAttributeManager();n&&(r.iconMapping!==i.iconMapping&&n.invalidate("instanceGlyphCentres"),!!r.getLineGlyphs!=!!i.getLineGlyphs&&n.invalidate("instanceGlyphCentres"))}draw(t){var r;let i=Number(this.props.sdfRadius)||12,n=(r=this.context.viewport,!this.props.billboard&&r instanceof A.A?Math.max(Math.cos(r.pitch*Math.PI/180),bl):1),a=+(!1!==this.props.sdfEdgeCapped);this.setShaderModuleProps({labelEdge:{distancePerAtlasPixel:1/i,foreshortening:n,capped:a,blur:this.props.textHaloBlurGamma??0,blurCapped:+(!1!==this.props.textHaloBlurCapped)}});let{getLineGlyphs:o,getLineGlyphKey:s}=this.props,l=this.getAttributeManager()?.attributes.instanceLineGlyphs;if(o&&s&&l&&!l.isConstant&&l.value){let{viewport:t}=this.context,r=bg(t),i=s(t),n=this.state.lineGlyphView,a=null;if(n&&n.id!==r)a=this.getViewLineGlyphs(l,r,i).buffer;else{let t=this.getLineGlyphVisibility();if(n&&n.key===i){if(null!==n.placements&&n.placements!==t?.placements){n.placements=t?.placements??null;let r=this.state.lineGlyphSkipped,i=t&&r?this.fillLineGlyphs(l,0,1/0,void 0,t.values,r,!0):this.fillLineGlyphs(l,0,1/0);t||(this.state.lineGlyphSkipped=null),i&&(l.updateSubBuffer({startOffset:0,endOffset:l.value.length}),bh.refreshes++)}}else{let n=t?new Uint8Array(this.getNumLineGlyphRows()):null;this.state.lineGlyphView={id:r,key:i,placements:t?.placements??null},this.state.lineGlyphSkipped=n,this.fillLineGlyphs(l,0,1/0,void 0,t?.values,n),l.updateSubBuffer({startOffset:0,endOffset:l.value.length}),bh.refreshes++}a=l.getBuffer()}if(this.state.lineGlyphViews?.size&&a)for(let t of this.getModels())t.setAttributes({instanceLineGlyphs:a})}this.state.fillModel?.setInstanceCount(this.state.model.instanceCount),super.draw(t)}getLineGlyphVisibility(){let{labelPlacement:t,placementPart:r}=this.props;return t&&!r&&this.context.viewport?t.getVisibility(this.context.viewport):null}getViewLineGlyphs(t,r,i){this.state.lineGlyphViews||(this.state.lineGlyphViews=new Map);let n=this.state.lineGlyphViews,a=this.state.lineGlyphRevision??0,o=t.value.length,s=n.get(r);if(s&&n.delete(r),!s||s.key!==i||s.revision!==a){if(!s||s.values.length!==o){s?.buffer.destroy();let t=new Float32Array(o),n=this.context.device.createBuffer({id:`${this.id}-line-glyphs-${r}`,usage:lx.h.VERTEX|lx.h.COPY_DST,byteLength:t.byteLength});s={key:i,revision:a,values:t,buffer:n}}s.key=i,s.revision=a,this.fillLineGlyphs(t,0,1/0,s.values),s.buffer.write(s.values),bh.refreshes++}for(let[t,i]of(n.set(r,s),n)){if(n.size<=3)break;i.buffer.destroy(),n.delete(t)}return s}finalizeState(t){super.finalizeState(t),this.forgetViewLineGlyphs()}forgetViewLineGlyphs(){for(let t of this.state.lineGlyphViews?.values()??[])t.buffer.destroy();this.state.lineGlyphViews?.clear()}calculateInstanceLineGlyphs(t,{startRow:r,endRow:i}){let{getLineGlyphs:n,getLineGlyphKey:a}=this.props;if(!n){this.forgetViewLineGlyphs(),bm(t);return}this.state.lineGlyphRevision=(this.state.lineGlyphRevision??0)+1;let{viewport:o}=this.context,s=bg(o),l=a?.(o)??null,u=this.state.lineGlyphView,p=r<=0&&!Number.isFinite(i),c=u?.id===s&&u.key===l&&null===u.placements;this.state.lineGlyphView={id:s,key:p||c?l:null,placements:null},this.state.lineGlyphSkipped=null,this.fillLineGlyphs(t,r,i)}fillLineGlyphs(t,r,i,n=t.value,a,o,s=!1){let{data:l,getIcon:u,getLineGlyphs:p,getPlacementSlot:c}=this.props,f=a&&"function"==typeof c?c:null,{viewport:d}=this.context,{iterable:h,objectInfo:g}=(0,u6.X)(l,r,i),m=0;for(let r of h){g.index++;let i=g.index;if(s&&!o?.[i])continue;let l=t.getVertexOffset(i),c=t.getVertexOffset(i+1);if(c<=l||!u(r,g))continue;if(f){let t=f(r,g);if(t>=0&&!a[4*t]){o&&i<o.length&&(o[i]=1);continue}}o&&i<o.length&&(o[i]=0),m++;let h=p(r,d);h&&h.length===c-l?n.set(h,l):n.fill(0,l,c),bh.fills++,bh.bytes+=(c-l)*4}return m}getNumLineGlyphRows(){let{data:t}=this.props;if(Array.isArray(t))return t.length;let r=0;for(let i of(0,u6.X)(t).iterable)r++;return r}calculateInstanceGlyphCentres(t,{startRow:r,endRow:i}){let{data:n,getIcon:a,getIconOffsets:o,getLineGlyphs:s,iconMapping:l}=this.props;if(!s)return void bm(t);let u=t.value,{iterable:p,objectInfo:c}=(0,u6.X)(n,r,i);for(let r of p){c.index++;let i=a(r,c);if(!i)continue;let n=o(r,c),s=t.getVertexOffset(c.index),p=0;for(let t of Array.from(i)){let r=l?.[t];u[s++]=r?n[2*p]-(r.anchorX??0)+(r.advance??0)/2:n[2*p],p++}}}calculateInstanceIconDefs(t,{startRow:r,endRow:i}){let{data:n,getIcon:a,getIconOffsets:o,iconAtlas:s,iconMapping:l}=this.props,u=t.size,p=t.value,c=t.getVertexOffset(r);this.state.iconDefs||=new WeakMap;let f=this.state.iconDefs,{iterable:d,objectInfo:h}=(0,u6.X)(n,r,i);for(let t of d){h.index++;let r=a(t,h),i=o(t,h);if(!r)continue;let n=t&&"object"==typeof t,d=n&&l&&"object"==typeof l?bi.get(t):void 0,g=d?bo(ba,l):f,m=d||t,y=d?void 0:s,v=n?g.get(m):void 0;if(!v||v.text!==r||v.iconAtlas!==y||v.iconMapping!==l||!function(t,r){if(t.length!==r.length)return!1;for(let i=0;i<t.length;i++)if(t[i]!==r[i])return!1;return!0}(v.offsets,i)){let t=Array.from(r),a=new Float32Array(t.length*u);t.forEach((t,r)=>{let n=this.getInstanceIconDef(t);n[0]=i[2*r],n[1]+=i[2*r+1],n[6]=1,a.set(n,r*u)}),v={text:r,offsets:i.slice(),iconAtlas:y,iconMapping:l,defs:a},n&&g.set(m,v)}p.set(v.defs,c),c+=v.defs.length}}},bh={fills:0,bytes:0,refreshes:0};function bg(t){return String(t?.id??"")}function bm(t){t.constant=!0,t.value=new Float32Array(t.size)}var by=class extends u9.A{static layerName="LabelTextLayer";static defaultProps=bt;initializeState(){super.initializeState();let t=this.state.fontAtlasManager,r=t._getKey.bind(t);t._getKey=()=>`${r()} label-glyph-overhang`,t._generateFontAtlas=(r,i)=>{let n=[...Object.keys(i?.mapping??{}),...r].sort(),a={...t.props,characterSet:n,buffer:function({sdf:t,buffer:r,radius:i,cutoff:n,fontSize:a}){return t?Math.max(r,Math.min(Math.ceil(i*(1-n)),Math.floor((pe.h4-a)/5))):r}(t.props)},{pages:o,...s}=(0,pe.hd)({settings:a,renderSettings:{mode:a.sdf?"sdf":"bitmap",threshold:a.cutoff,smoothing:a.smoothing},createRenderer:()=>t._getFontRenderer(a)}),l=o[0],u=document.createElement("canvas");return u.width=l.width,u.height=l.height,u.getContext("2d").drawImage(l,0,0),{...s,data:u}}}renderLayers(){let{atlas:t}=this.state.fontAtlasManager,{device:r}=this.context;if(t&&r){let{atlasTextures:i}=this.state,n=this.props.atlasMipLevels??2;i?.options.maxMipLevels!==n&&(i?.releaseAll(),i=new v6(r,{maxMipLevels:n}),this.state.atlasTextures=i),this.state.atlasTexture=i.get(t),i.retainOnly([t])}return super.renderLayers()}getSubLayerClass(t,r){return"background"===t&&r===u7.A?super.getSubLayerClass(t,v3):"characters"===t&&r===u8.A?super.getSubLayerClass(t,bd):super.getSubLayerClass(t,r)}getSubLayerProps(t={}){let r=ps(super.getSubLayerProps(t),this);"characters"===t.id&&(this.state.atlasTexture&&(r.iconAtlas=this.state.atlasTexture),r.sdfRadius=this.props.fontSettings?.radius||12,r.sdfEdgeCapped=!1!==this.props.edgeGammaCapped);let{getPlacementSlot:i,getLineGlyphs:n,getLineGlyphKey:a,updateTriggers:o}=this.props;return"function"==typeof i&&(r.getPlacementSlot=i),"characters"===t.id&&(r.getLineGlyphs=n||null,r.getLineGlyphKey=a||null,r.updateTriggers={...r.updateTriggers,getLineGlyphs:o?.getLineGlyphs}),"background"===t.id&&"function"==typeof n&&(r.pickable=!1),r}filterSubLayer({layer:t,renderPass:r,isPicking:i}){return!("screen"===r&&!i&&t.id===`${this.id}-background`&&this.hasInvisibleBackground())}hasInvisibleBackground(){let{getBackgroundColor:t,getBorderWidth:r,transitions:i,autoHighlight:n,highlightedObjectIndex:a}=this.props;return!n&&!("number"==typeof a&&a>=0)&&Array.isArray(t)&&0===t[3]&&0===r&&!i?.getBackgroundColor&&!i?.getBorderWidth}finalizeState(t){super.finalizeState(t),this.state.atlasTextures?.releaseAll()}},bv=u9.A.prototype.transformParagraph;function bb(t,r){return void 0!==t&&t.length===r.length&&t.every((t,i)=>t===r[i])}Object.defineProperty(by.prototype,"transformParagraph",{configurable:!0,writable:!0,value(t,r){let{getLetterSpacing:i,getTextJustify:n,getTextAnchor:a,lineHeight:o,wordBreak:s,maxWidth:l}=this.props,u=this.state.getText(t,r)||"",p=Number(br(i,t,r))||0,c=br(n,t,r),f=br(a,t,r),{atlas:d}=this.state.fontAtlasManager,h=t&&"object"==typeof t?t:void 0,g=h&&d&&bi.get(h),m=g&&d?bo(bn,d):this.state.layouts,y=h?m?.get(g||h):void 0;if(y&&y.text===u&&y.letterSpacing===p&&y.justify===c&&y.anchor===f&&y.atlas===d&&y.lineHeight===o&&y.wordBreak===s&&y.maxWidth===l)return y.layout;let v=bv.call(this,t,r);if(p||"auto"!==c&&v.x.length){let t=v7[f]??.5,{fontSize:r}=this.state.fontAtlasManager.props;v=function(t,r,i,n,a){let o=n-a;if(!i&&!o)return t;let s=Array.from(r),l=t.x.slice(),u=t.rowWidth.slice(),p=0,c=0;for(let r=0;r<=s.length;r++)if(!(r<s.length)||"\n"===s[r]){if(r>c){let n=t.rowWidth[c]+(r-c-1)*i;for(let t=c;t<r;t++)l[t]+=(t-c)*i,u[t]=n;p=Math.max(p,n)}c=r+1}if(o)for(let t=0;t<s.length;t++)"\n"!==s[t]&&(l[t]+=o*(p-u[t]));return{x:l,y:t.y,rowWidth:u,size:[p,t.size[1]]}}(v,u,p*r,be[c]??t,t)}return h&&(m||(this.state.layouts=new WeakMap)).set(g||h,{text:u,letterSpacing:p,justify:c,anchor:f,atlas:d,lineHeight:o,wordBreak:s,maxWidth:l,layout:v}),v}});var bx=[[/(\nin vec2 instancePixelOffset;)/,"$1\nin vec2 instanceIconStretch;"],[/(vec2 pixelOffset = positions \/ 2\.0 \* iconSize)( \+ instanceOffsets;)/,"$1 * instanceIconStretch$2"]],bw=[[/(@location\(9\) instancePixelOffset: vec2<f32>,)/,"$1\n  @location(11) instanceIconStretch: vec2<f32>,"],[/(var pixelOffset = \w+(?:\.\w+)? \/ 2\.0 \* iconSize)( \+ inp\.instanceOffsets;)/,"$1 * inp.instanceIconStretch$2"]],b_={getIconStretch:{type:"accessor",value:[1,1]}},bS=class extends v2{static layerName="StretchIconLayer";static defaultProps=b_;getShaders(){let t=super.getShaders();return{...t,vs:v1(t.vs,bx),...t.source?{source:v1(t.source,bw)}:{}}}initializeState(){super.initializeState(),this.getAttributeManager().addInstanced({instanceIconStretch:{size:2,accessor:"getIconStretch",defaultValue:[1,1]}})}},bP=(t,r,i=!1)=>dc({name:`${i?"mercator":"globe"}LineAngle${t?"Upright":""}${r?`_${r}`:""}`,dependencies:[lm.A],inject:{"vs:#decl":`
float globeLineAngle_angle;
vec2 globeLineAngle_pixelOffset;
`,"vs:#main-start":`
  globeLineAngle_angle = radians(instanceAngles);
  // As the layer adds it to the billboard's offset, y down.
  globeLineAngle_pixelOffset = ${r?`vec2(${r}.x, -${r}.y)`:"vec2(0.0)"};
`,"vs:DECKGL_FILTER_SIZE":`
  if (${i?"true":"project.projectionMode == PROJECTION_MODE_GLOBE"}) {
    ${i?`
    vec3 globeLineAngle_tangent = vec3(cos(globeLineAngle_angle), sin(globeLineAngle_angle), 0.0);
    vec4 globeLineAngle_clip = project_common_position_to_clipspace(geometry.position);
    `:`
    float globeLineAngle_lambda = radians(geometry.worldPosition.x);
    float globeLineAngle_phi = radians(geometry.worldPosition.y);
    vec3 globeLineAngle_east = vec3(cos(globeLineAngle_lambda), sin(globeLineAngle_lambda), 0.0);
    vec3 globeLineAngle_north = vec3(
      -sin(globeLineAngle_lambda) * sin(globeLineAngle_phi),
      cos(globeLineAngle_lambda) * sin(globeLineAngle_phi),
      cos(globeLineAngle_phi)
    );
    vec3 globeLineAngle_tangent = cos(globeLineAngle_angle) * globeLineAngle_east +
      sin(globeLineAngle_angle) * globeLineAngle_north;
    vec4 globeLineAngle_clip = project_common_position_to_clipspace(
      vec4(project_position(geometry.worldPosition), 1.0)
    );
    `}
    vec4 globeLineAngle_clipTangent = project.viewProjectionMatrix * vec4(globeLineAngle_tangent, 0.0);
    // The derivative of the anchor's normalized device coordinates, times w squared, in pixels.
    vec2 globeLineAngle_screen = (globeLineAngle_clipTangent.xy * globeLineAngle_clip.w -
      globeLineAngle_clip.xy * globeLineAngle_clipTangent.w) * project.viewportSize;
    float globeLineAngle_turn =
      atan(globeLineAngle_screen.y, globeLineAngle_screen.x) - globeLineAngle_angle;
    float globeLineAngle_cos = cos(globeLineAngle_turn);
    float globeLineAngle_sin = sin(globeLineAngle_turn);
    mat2 globeLineAngle_rotation =
      mat2(globeLineAngle_cos, globeLineAngle_sin, -globeLineAngle_sin, globeLineAngle_cos);
${t?`    if (globeLineAngle_screen.x < 0.0) {
      // Turned around, but for the pixel offset: -(size - offset) + offset.
      size.xy = 2.0 * globeLineAngle_pixelOffset - size.xy;
    }
`:""}    size.xy = globeLineAngle_rotation * size.xy;
  }
`}}),bL={free:bP(!1),upright:bP(!0),instancePixelOffset:bP(!0,"instancePixelOffset"),instancePixelOffsets:bP(!0,"instancePixelOffsets")};function bT(t,r,i=!0){let n="instancePixelOffsets"===t?"attributes":"inp";return{name:`lineAngle${r?"Upright":""}_${t}_${i}`,injections:[{stage:"vertex",target:"#decl",wgsl:`
var<private> lineAngle: f32;
var<private> linePixelOffset: vec2<f32>;
`},{stage:"vertex",target:"#main-start",wgsl:`
lineAngle = radians(${n}.instanceAngles);
${r&&i?`linePixelOffset = vec2<f32>(${n}.${t}.x, -${n}.${t}.y);`:""}
`},{stage:"vertex",target:"DECKGL_FILTER_SIZE",wgsl:`
  {
    let angle = lineAngle;
    let direction = vec2<f32>(cos(angle), sin(angle));
    var axis = vec3<f32>(direction, 0.0);
    var anchor = geometry.position;
    if (project.projectionMode == PROJECTION_MODE_GLOBE) {
      let lng = radians(geometry.worldPosition.x);
      let lat = radians(geometry.worldPosition.y);
      let east = vec3<f32>(cos(lng), sin(lng), 0.0);
      let north = vec3<f32>(-sin(lng) * sin(lat), cos(lng) * sin(lat), cos(lat));
      axis = direction.x * east + direction.y * north;
      anchor = vec4<f32>(project_position_vec3_f64(geometry.worldPosition, vec3<f32>(0.0)), 1.0);
    }
    let clip = project_common_position_to_clipspace(anchor);
    let tangent = project.viewProjectionMatrix * vec4<f32>(axis, 0.0);
    let screen = (tangent.xy * clip.w - clip.xy * tangent.w) * project.viewportSize;
    let turn = atan2(screen.y, screen.x) - angle;
    var offset = (*size).xy;
    ${r?`
    if (screen.x < 0.0) {
      offset = 2.0 * linePixelOffset - offset;
    }
    `:""}
    let rotation = mat2x2<f32>(cos(turn), sin(turn), -sin(turn), cos(turn));
    *size = vec3<f32>(rotation * offset, (*size).z);
  }
`}]}}var bM={free:bP(!1,void 0,!0),instancePixelOffset:bP(!0,"instancePixelOffset",!0),instancePixelOffsets:bP(!0,"instancePixelOffsets",!0)},bA={uprightIcon:bT("instancePixelOffset",!0,!1),instancePixelOffset:{free:bT("instancePixelOffset",!1),upright:bT("instancePixelOffset",!0)},instancePixelOffsets:{free:bT("instancePixelOffsets",!1),upright:bT("instancePixelOffsets",!0)}},bz=class extends lS.A{static extensionName="GlobeLineAngleExtension";constructor(t){super(t)}getShaders(t){let{keepUpright:r,keepOffsetSide:i,mercator:n}=t.opts,a=(this.getAttributeManager()?.attributes||{}).instancePixelOffsets?"instancePixelOffsets":"instancePixelOffset";return"webgpu"===this.context.device.type?{plugins:[n||!r||i?bA[a][r?"upright":"free"]:bA.uprightIcon]}:n?{plugins:[bM[r?a:"free"]]}:r?i?{plugins:[bL[a]]}:{plugins:[bL.upright]}:{plugins:[bL.free]}}};function bC(t){let{cameraPosition:r,viewMatrixInverse:i,projectionMatrix:n}=t,a=r[2]/i[10],o=n[14]/(n[10]+1),s=Number.isFinite(o)&&o>0;return Number.isFinite(a)&&a>0?s?Math.min(a,o):a:s?o:0}var bk={referenceDepth:"f32"},bO=dc({name:"firstPersonLabelSize",dependencies:[lm.A],vs:`
layout(std140) uniform firstPersonLabelSizeUniforms {
  float referenceDepth;
} firstPersonLabelSize;
`,uniformTypes:bk,inject:{"vs:DECKGL_FILTER_SIZE":{order:1,injection:`
  float referenceDepth = firstPersonLabelSize.referenceDepth;
  if (referenceDepth > 0.0) {
    float anchorDepth = project_common_position_to_clipspace(geometry.position).w;
    float perspective = anchorDepth > 0.0 ? min(4.0, 0.5 + 0.5 * referenceDepth / anchorDepth) : 1.0;
    size.xy *= perspective * max(0.0, anchorDepth) / project.focalDistance;
  }
`}}}),bE={name:"firstPersonLabelSize",module:{name:"firstPersonLabelSize",source:`
struct FirstPersonLabelSizeUniforms {
  referenceDepth: f32,
};
@group(1) @binding(auto) var<uniform> firstPersonLabelSize: FirstPersonLabelSizeUniforms;
`,uniformTypes:bk},injections:[{stage:"vertex",target:"DECKGL_FILTER_SIZE",order:1,wgsl:`
  let referenceDepth = firstPersonLabelSize.referenceDepth;
  if (referenceDepth > 0.0) {
    let anchorDepth = project_common_position_to_clipspace(geometry.position).w;
    var perspective = 1.0;
    if (anchorDepth > 0.0) {
      perspective = min(4.0, 0.5 + 0.5 * referenceDepth / anchorDepth);
    }
    let firstPersonLabelScale = perspective * max(0.0, anchorDepth) / project.focalDistance;
    *size = vec3<f32>((*size).xy * firstPersonLabelScale, (*size).z);
  }
`}]},bI=class extends lS.A{static extensionName="FirstPersonLabelSizeExtension";getShaders(){return{plugins:["webgpu"===this.context.device.type?bE:bO]}}draw(){let{viewport:t}=this.context;this.setShaderModuleProps({firstPersonLabelSize:{referenceDepth:pv(t)?bC(t):0}})}},bF=["Open Sans Regular","Arial Unicode MS Regular"],bR=new Map([["thin",100],["hairline",100],["extralight",200],["ultralight",200],["light",300],["regular",400],["normal",400],["book",400],["roman",400],["medium",500],["semibold",600],["demibold",600],["bold",700],["extrabold",800],["ultrabold",800],["black",900],["heavy",900]]),bD=new Set(["semi","demi","extra","ultra"]),bj=["italic","oblique"];function b$(t){let r=t.trim().split(/\s+/).filter(Boolean),i=400,n=!1,a=r.at(-1)?.toLowerCase()||"",o=bj.find(t=>a.endsWith(t)),s=o?a.slice(0,-o.length):"";if(o&&r.length>1&&(!s||bR.has(s))&&(n=!0,r.pop(),s))return{family:r.join(" "),fontWeight:bR.get(s),italic:n};let l=r.at(-1)?.toLowerCase()||"";if(r.length>1&&bR.has(l)){i=bR.get(l),r.pop();let t=r.at(-1)?.toLowerCase()||"";r.length>1&&bD.has(t)&&bR.has(t+l)&&(i=bR.get(t+l),r.pop())}return{family:r.join(" "),fontWeight:i,italic:n}}function bN(t){return`"${t.replace(/["\\]/g,"\\$&")}"`}function bB(t){return"italic"===t.fontStyle?`italic ${t.fontWeight}`:t.fontWeight}var bG={name:"textHaloBlur",fs:`layout(std140) uniform textHaloBlurUniforms {
  float gamma;
  float capped;
} textHaloBlur;
`,uniformTypes:{gamma:"f32",capped:"f32"}},bW={"alpha = inBorder;":`
      if (textHaloBlur.gamma > 0.0) {
        // Fades the halo over the wider edge. The blur widens by 1 / cos(pitch) on a pitched map,
        // as the edge's own antialiasing does: MapLibre divides both by its u_gamma_scale. With
        // 'capped', capped so that the halo is transparent where the distance field ends, at the
        // edge of the glyph's quad: the font atlas stores a few 1/255 steps of distance there.
        // Uncapped, as MapLibre draws its glyphs, the faintest part of a wide fade is cut there.
        haloGamma = labelHaloGamma + textHaloBlur.gamma / labelEdge.foreshortening;
        if (textHaloBlur.capped > 0.5) {
          haloGamma = max(labelHaloGamma, min(haloGamma, sdf.outlineBuffer - 4.0 / 255.0));
        }
        alpha = smoothstep(sdf.outlineBuffer - haloGamma, sdf.outlineBuffer + haloGamma, distance);
      }
`},bU=class extends lS.A{static extensionName="TextHaloBlurExtension";static defaultProps={textHaloBlurGamma:0,textHaloBlurCapped:!0};getShaders(){return"webgpu"===this.context.device.type?{}:{modules:[bG],inject:bW}}draw(){"webgpu"!==this.context.device.type&&this.setShaderModuleProps({textHaloBlur:{gamma:this.props.textHaloBlurGamma??0,capped:+(!1!==this.props.textHaloBlurCapped)}})}},bH=class{constructor(t){this.bytes=t}bytes;position=0;readVarint(){let t=0,r=0;for(;;){if(this.position>=this.bytes.length)throw Error("Truncated glyph range");let i=this.bytes[this.position++];if(t+=(127&i)*2**r,i<128)return t;if((r+=7)>49)throw Error("Invalid varint in glyph range")}}readSVarint(){let t=this.readVarint();return t%2==1?-(t+1)/2:t/2}readBytes(){let t=this.readVarint(),r=this.position+t;if(r>this.bytes.length)throw Error("Truncated glyph range");let i=this.bytes.subarray(this.position,r);return this.position=r,i}skip(t){if(0===t)this.readVarint();else if(1===t)this.position+=8;else if(2===t)this.readBytes();else if(5===t)this.position+=4;else throw Error(`Unsupported wire type ${t} in glyph range`)}readFields(t){for(;this.position<this.bytes.length;){let r=this.readVarint();t(Math.floor(r/8),r%8)}}};function bV(t){return RegExp("\\p{Ideo}|\\p{sc=Hang}|\\p{sc=Hira}|\\p{sc=Kana}","u").test(String.fromCodePoint(t))}var bZ=0,bq=new WeakMap,bK=new WeakMap;function bJ(t,r){if(void 0!==r){let i=bq.get(t);if(i)return i.get(r)?.metricVersion}return bK.get(t)}var bY=class{id=++bZ;url;failed=!1;fetch;fetchOptions;onError;stacks=new Map;retained=new Map;retainCounts=new Map;freedListeners=new Map;constructor({url:t,baseUrl:r,fetch:i,fetchOptions:n,transformRequest:a,onError:o}){bq.set(this,this.stacks),this.url=function(t,r){if(!r||/^[a-z][a-z\d+.-]*:/i.test(t))return t;try{return new URL(t.replace(/[{}]/g,t=>"{"===t?"%7B":"%7D"),r).href.replace(/%7B/gi,"{").replace(/%7D/gi,"}")}catch{return t}}(t,r),this.fetch=cg("Glyphs","arrayBuffer",{fetch:i,transformRequest:a}),this.fetchOptions=n,this.onError=o}getGlyph(t,r){let i=this.getStack(t,!1)?.ranges.get(bX(r));return i?i.get(r)??null:void 0}hasGlyphs(t,r){let i=this.getStack(t,!1),n=-1;for(let t of r){let r=t.codePointAt(0);if(r>65535)continue;let a=bX(r);if(a!==n){if(i?.ranges.has(a))n=a;else if(!bV(r))return!1}}return!0}load(t,r){let i=this.getStack(t,!0),n=new Set;for(let a of r)for(let r of a){let a=r.codePointAt(0);if(a>65535||bV(a))continue;let o=bX(a);if(i.ranges.has(o))continue;let s=i.requests.get(o);s||(s=this.loadRange(t,o).then(t=>{i.ranges.set(o,t),i.metricVersion={},bK.set(this,i.metricVersion),i.requests.delete(o)}),i.requests.set(o,s)),n.add(s)}return n.size?Promise.all(n).then(()=>{}):null}retain(t,r){let i=this.retained.get(t);if(i?.has(r))return!0;let n=this.retainCounts.get(r)||0;return!((i?.size??0)>=128)&&(!!n||!(this.retainCounts.size>=256))&&(i||(i=new Set,this.retained.set(t,i)),i.add(r),this.retainCounts.set(r,n+1),!0)}retainOnly(t,r){let i=this.retained.get(t);if(!i)return;let n=!1;for(let t of i)r.has(t)||(i.delete(t),this.unretain(t),n=!0);if(i.size||this.retained.delete(t),this.evict(),n){this.generation++;let t=[...this.freedListeners.values()];for(let r of(this.freedListeners.clear(),t))r()}}release(t){this.freedListeners.delete(t),this.retainOnly(t,new Set)}generation=0;onRetainedFreed(t,r){r?this.freedListeners.set(t,r):this.freedListeners.delete(t)}getRangeUrl(t,r){let i=256*r,n=t.split(",").map(t=>/^\.+$/.test(t)?t.replace(/\./g,"%2E"):encodeURIComponent(t)).join(",");return this.url.replace(/\{(fontstack|range)\}/g,(t,r)=>"range"===r?`${i}-${i+256-1}`:n)}async loadRange(t,r){let i=new Map;try{var n;let a,o,s=this.getRangeUrl(t,r),l=await this.fetch(s,this.fetchOptions);if(!l.ok)throw new p5(`HTTP ${l.status}`,s,l.status);for(let t of(n=await l.arrayBuffer(),a=[],(o=new bH(n instanceof Uint8Array?n:new Uint8Array(n))).readFields((t,r)=>{if(1!==t||2!==r)return void o.skip(r);let i=new bH(o.readBytes());i.readFields((t,r)=>{if(3===t&&2===r){let t=function(t){let r=new bH(t),i={};r.readFields((t,n)=>{1===t&&0===n?i.id=r.readVarint():2===t&&2===n?i.bitmap=r.readBytes():3===t&&0===n?i.width=r.readVarint():4===t&&0===n?i.height=r.readVarint():5===t&&0===n?i.left=r.readSVarint():6===t&&0===n?i.top=r.readSVarint():7===t&&0===n?i.advance=r.readVarint():r.skip(n)});let{id:n,width:a=0,height:o=0,left:s=0,top:l=0,advance:u=0}=i;if(void 0===n)return null;let p=a>0&&o>0;return(i.bitmap?i.bitmap.length!==(a+6)*(o+6):p)?null:{id:n,bitmap:p?i.bitmap:new Uint8Array(0),width:a,height:o,left:s,top:l,advance:u}}(i.readBytes());t&&a.push(t)}else i.skip(r)})}),a))bX(t.id)===r&&i.set(t.id,t)}catch(i){this.failed=!0,this.onError?this.onError(p6("glyphs",i,{url:this.getRangeUrl(t,r)})):console.warn(`Failed to load glyphs ${this.getRangeUrl(t,r)}`,i)}return i}getStack(t,r){let i=this.stacks.get(t);return i?(this.stacks.delete(t),this.stacks.set(t,i)):r&&(i={ranges:new Map,requests:new Map},this.stacks.set(t,i),this.evict(t)),i}evict(t){for(let r of this.stacks.keys()){if(this.stacks.size<=64)return;r===t||this.isRetained(r)||(this.stacks.delete(r),bK.set(this,{}))}}isRetained(t){return this.retainCounts.has(t)}unretain(t){let r=this.retainCounts.get(t)-1;r?this.retainCounts.set(t,r):this.retainCounts.delete(t)}};function bX(t){return Math.floor(t/256)}var bQ={sdf:!0,fontSize:24,buffer:3,radius:8,cutoff:.25,smoothing:.1},b0=new Map;function b1(t,r,i){let n=i.codePointAt(0);return void 0===n?null:bV(n)?function(t,r){if("u"<typeof document&&"u"<typeof OffscreenCanvas)return null;let i=/bold/i.test(t)?"900":/medium/i.test(t)?"500":/light/i.test(t)?"200":"400",n=b0.get(i);n||(n=new pr.A({fontSize:24,buffer:3,radius:bQ.radius,cutoff:bQ.cutoff,fontFamily:"sans-serif",fontWeight:i}),b0.set(i,n));let a=n.draw(String.fromCodePoint(r)),o=a.glyphWidth,s=a.glyphHeight;return{id:r,bitmap:o&&s?a.data:new Uint8Array(0),width:o&&s?o:0,height:o&&s?s:0,left:a.glyphLeft+.5,top:a.glyphTop-27.5,advance:a.glyphAdvance}}(r,n):t.getGlyph(r,n)??null}function b2(t,r,i,n){let a=i*n/Math.hypot(t,r);return[-r*a,t*a]}function b3(t,r){let{offsets:i,flip:n,scale:a}=r,o=r.lineOffsetX||0,s=r.lineOffsetY||0,l=i.length,{segment:u}=t;if(!l||!(a>0)||!(u>=0)||2*u+3>=t.points.length||!(t.t>=0&&t.t<=1))return null;let p=function(t,r){let{points:i,segment:n,t:a}=t,o=i[2*n]+(i[2*n+2]-i[2*n])*a,s=i[2*n+1]+(i[2*n+3]-i[2*n+1])*a;return{vertex:t=>[(i[2*t]-o)*r,(i[2*t+1]-s)*r],count:i.length/2}}(t,a),c=new Map,f=t=>(function(t,r,i,n,a,o,s){let l,u,p=o?i-n:i+n,c=p>0?1:-1,f=0;o&&(c*=-1,f=Math.PI),c<0&&(f+=Math.PI);let d=c>0?r:r+1,h=[0,0],g=h,m=h,y=0,v=0,b=Math.abs(p),x=[],w=0,_=0;for(;y+v<=b;){if((d+=c)<0||d>=t.count)return null;if(y+=v,m=g,u=l,g=t.vertex(d),0===a)x.push(m[0],m[1]),w=g[0]-m[0],_=g[1]-m[1];else{let r,i=g[0]-m[0],n=g[1]-m[1];if(0===i&&0===n){let i=t.vertex(d+c);r=b2(i[0]-g[0],i[1]-g[1],a,c)}else r=b2(i,n,a,c);u||=[m[0]+r[0],m[1]+r[1]],l=function(t,r,i,n,a,o,s,l){let u=l.get(r);if(u)return u;let p=[n[0]+i[0],n[1]+i[1]],c=p,f=r+s;if(f>=0&&f<t.count){let r=t.vertex(f),i=b2(r[0]-n[0],r[1]-n[1],o,s);c=function(t,r,i,n){let a=r[0]-t[0],o=r[1]-t[1],s=n[0]-i[0],l=n[1]-i[1],u=l*a-s*o;if(0===u)return null;let p=(s*(t[1]-i[1])-l*(t[0]-i[0]))/u;return[t[0]+p*a,t[1]+p*o]}(a,p,[n[0]+i[0],n[1]+i[1]],[r[0]+i[0],r[1]+i[1]])||c}return l.set(r,c),c}(t,d,r,g,u,a,c,s),x.push(u[0],u[1]),w=l[0]-u[0],_=l[1]-u[1]}v=Math.hypot(w,_)}let S=(b-y)/v,P=u||m,L=P[0]+w*S,T=P[1]+_*S;return x.push(L,T),{x:L,y:T,angle:f+Math.atan2(g[1]-m[1],g[0]-m[0]),path:x}})(p,u,t,o,s,n,c),d=f(i[0]),h=l>1?f(i[l-1]):d;if(!d||!h)return null;let g=new Float32Array(3*l),m=(t,r)=>{g[3*t]=r.x,g[3*t+1]=r.y,g[3*t+2]=-(180*r.angle)/Math.PI};m(0,d);for(let t=1;t<l-1;t++){let r=f(i[t]);if(!r)return null;m(t,r)}m(l-1,h);let y=[];for(let t=d.path.length-2;t>=2;t-=2)y.push(d.path[t],d.path[t+1]);for(let t=2;t<h.path.length;t+=2)y.push(h.path[t],h.path[t+1]);return{glyphs:g,path:y}}var b4=null;function b5(){return b4||=function(t){var r,i,n,a,o={R:"13k,1a,2,3,3,2+1j,ch+16,a+1,5+2,2+n,5,a,4,6+16,4+3,h+1b,4mo,179q,2+9,2+11,2i9+7y,2+68,4,3+4,5+13,4+3,2+4k,3+29,8+cf,1t+7z,w+17,3+3m,1t+3z,16o1+5r,8+30,8+mc,29+1r,29+4v,75+73",EN:"1c+9,3d+1,6,187+9,513,4+5,7+9,sf+j,175h+9,qw+q,161f+1d,4xt+a,25i+9",ES:"17,2,6dp+1,f+1,av,16vr,mx+1,4o,2",ET:"z+2,3h+3,b+1,ym,3e+1,2o,p4+1,8,6u,7c,g6,1wc,1n9+4,30+1b,2n,6d,qhx+1,h0m,a+1,49+2,63+1,4+1,6bb+3,12jj",AN:"16o+5,2j+9,2+1,35,ed,1ff2+9,87+u",CS:"18,2+1,b,2u,12k,55v,l,17v0,2,3,53,2+1,b",B:"a,3,f+2,2v,690",S:"9,2,k",WS:"c,k,4f4,1vk+a,u,1j,335",ON:"x+1,4+4,h+5,r+5,r+3,z,5+3,2+1,2+1,5,2+2,3+4,o,w,ci+1,8+d,3+d,6+8,2+g,39+1,9,6+1,2,33,b8,3+1,3c+1,7+1,5r,b,7h+3,sa+5,2,3i+6,jg+3,ur+9,2v,ij+1,9g+9,7+a,8m,4+1,49+x,14u,2+2,c+2,e+2,e+2,e+1,i+n,e+e,2+p,u+2,e+2,36+1,2+3,2+1,b,2+2,6+5,2,2,2,h+1,5+4,6+3,3+f,16+2,5+3l,3+81,1y+p,2+40,q+a,m+13,2r+ch,2+9e,75+hf,3+v,2+2w,6e+5,f+6,75+2a,1a+p,2+2g,d+5x,r+b,6+3,4+o,g,6+1,6+2,2k+1,4,2j,5h+z,1m+1,1e+f,t+2,1f+e,d+3,4o+3,2s+1,w,535+1r,h3l+1i,93+2,2s,b+1,3l+x,2v,4g+3,21+3,kz+1,g5v+1,5a,j+9,n+v,2,3,2+8,2+1,3+2,2,3,46+1,4+4,h+5,r+5,r+a,3h+2,4+6,b+4,78,1r+24,4+c,4,1hb,ey+6,103+j,16j+c,1ux+7,5+g,fsh,jdq+1t,4,57+2e,p1,1m,1m,1m,1m,4kt+1,7j+17,5+2r,d+e,3+e,2+e,2+10,m+4,w,1n+5,1q,4z+5,4b+rb,9+c,4+c,4+37,d+2g,8+b,l+b,5+1j,9+9,7+13,9+t,3+1,27+3c,2+29,2+3q,d+d,3+4,4+2,6+6,a+o,8+6,a+2,e+6,16+42,2+1i",BN:"0+8,6+d,2s+5,2+p,e,4m9,1kt+2,2b+5,5+5,17q9+v,7k,6p+8,6+1,119d+3,440+7,96s+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+1,1ekf+75,6p+2rz,1ben+1,1ekf+1,1ekf+1",NSM:"lc+33,7o+6,7c+18,2,2+1,2+1,2,21+a,1d+k,h,2u+6,3+5,3+1,2+3,10,v+q,2k+a,1n+8,a,p+3,2+8,2+2,2+4,18+2,3c+e,2+v,1k,2,5+7,5,4+6,b+1,u,1n,5+3,9,l+1,r,3+1,1m,5+1,5+1,3+2,4,v+1,4,c+1,1m,5+4,2+1,5,l+1,n+5,2,1n,3,2+3,9,8+1,c+1,v,1q,d,1f,4,1m+2,6+2,2+3,8+1,c+1,u,1n,g+1,l+1,t+1,1m+1,5+3,9,l+1,u,21,8+2,2,2j,3+6,d+7,2r,3+8,c+5,23+1,s,2,2,1k+d,2+4,2+1,6+a,2+z,a,2v+3,2+5,2+1,3+1,q+1,5+2,h+3,e,3+1,7,g,jk+2,qb+2,u+2,u+1,v+1,1t+1,2+6,9,3+a,a,1a+2,3c+1,z,3b+2,5+1,a,7+2,64+1,3,1n,2+6,2,2,3+7,7+9,3,1d+g,1s+3,1d,2+4,2,6,15+8,d+1,x+3,3+1,2+2,1l,2+1,4,2+2,1n+7,3+1,49+2,2+c,2+6,5,7,4+1,5j+1l,2+4,k1+w,2db+2,3y,2p+v,ff+3,30+1,n9x+3,2+9,x+1,29+1,7l,4,5,q+1,6,48+1,r+h,e,13+7,q+a,1b+2,1d,3+3,3+1,14,1w+5,3+1,3+1,d,9,1c,1g,2+2,3+1,6+1,2,17+1,9,6n,3,5,fn5,ki+f,h+f,r2,6b,46+4,1af+2,2+1,6+3,15+2,5,4m+1,fy+3,as+1,4a+a,4x,1j+e,1l+2,1e+3,3+1,1y+2,11+4,2+7,1r,d+1,1h+8,b+3,3,2o+2,3,2+1,7,4h,4+7,m+1,1m+1,4,12+6,4+4,5g+7,3+2,2,o,2d+5,2,5+1,2+1,6n+3,7+1,2+1,s+1,2e+7,3,2+1,2z,2,3+5,2,2u+2,3+3,2+4,78+8,2+1,75+1,2,5,41+3,3+1,5,x+5,3+1,15+5,3+3,9,a+5,3+2,1b+c,2+1,bb+6,2+5,2d+l,3+6,2+1,2+1,3f+5,4,2+1,2+6,2,21+1,4,2,9o+1,f0c+4,1o+6,t5,1s+3,2a,f5l+1,43t+2,i+7,3+6,v+3,45+2,1j0+1i,5+1d,9,f,n+4,2+e,11t+6,2+g,3+6,2+1,2+4,7a+6,c6+3,15t+6,32+6,gzhy+6n",AL:"16w,3,2,e+1b,z+2,2+2s,g+1,8+1,b+m,2+t,s+2i,c+e,4h+f,1d+1e,1bwe+dp,3+3z,x+c,2+1,35+3y,2rm+z,5+7,b+5,dt+l,c+u,17nl+27,1t+27,4x+6n,3+d",LRO:"6ct",RLO:"6cu",LRE:"6cq",RLE:"6cr",PDF:"6cs",LRI:"6ee",RLI:"6ef",FSI:"6eg",PDI:"6eh"},s={},l={};s.L=1,l[1]="L",Object.keys(o).forEach(function(t,r){s[t]=1<<r+1,l[s[t]]=t}),Object.freeze(s);var u=s.LRI|s.RLI|s.FSI,p=s.L|s.R|s.AL,c=s.B|s.S|s.WS|s.ON|s.FSI|s.LRI|s.RLI|s.PDI,f=s.BN|s.RLE|s.LRE|s.RLO|s.LRO|s.PDF,d=s.S|s.WS|s.B|u|s.PDI|f,h=null;function g(t){return!function(){if(!h){h=new Map;var t=0;for(var r in o)if(o.hasOwnProperty(r))for(var i=o[r],n="",a=void 0,l=!1,u=0,p=0;p<=i.length+1;p+=1){var c=i[p];if(","!==c&&p!==i.length)"+"===c?(l=!0,u=t=u+parseInt(n,36),n=""):n+=c;else{l?a=t+parseInt(n,36):(u=t=u+parseInt(n,36),a=t),l=!1,n="",u=a;for(var f=t;f<a+1;f+=1)h.set(f,s[r])}}}}(),h.get(t.codePointAt(0))||s.L}function m(t,r){var i,n=0,a=new Map,o=r&&new Map;return t.split(",").forEach(function t(s){if(-1!==s.indexOf("+"))for(var l=+s;l--;)t(i);else{i=s;var u=s.split(">"),p=u[0],c=u[1];p=String.fromCodePoint(n+=parseInt(p,36)),c=String.fromCodePoint(n+=parseInt(c,36)),a.set(p,c),r&&o.set(c,p)}}),{map:a,reverseMap:o}}function y(){if(!r){var t=m("14>1,1e>2,u>2,2wt>1,1>1,1ge>1,1wp>1,1j>1,f>1,hm>1,1>1,u>1,u6>1,1>1,+5,28>1,w>1,1>1,+3,b8>1,1>1,+3,1>3,-1>-1,3>1,1>1,+2,1s>1,1>1,x>1,th>1,1>1,+2,db>1,1>1,+3,3>1,1>1,+2,14qm>1,1>1,+1,4q>1,1e>2,u>2,2>1,+1",!0),a=t.map,o=t.reverseMap;r=a,i=o,n=m("6f1>-6dx,6dy>-6dx,6ec>-6ed,6ee>-6ed,6ww>2jj,-2ji>2jj,14r4>-1e7l,1e7m>-1e7l,1e7m>-1e5c,1e5d>-1e5b,1e5c>-14qx,14qy>-14qx,14vn>-1ecg,1ech>-1ecg,1edu>-1ecg,1eci>-1ecg,1eda>-1ecg,1eci>-1ecg,1eci>-168q,168r>-168q,168s>-14ye,14yf>-14ye",!1).map}}function v(t){return y(),r.get(t)||null}function b(t){return y(),i.get(t)||null}function x(t){return y(),n.get(t)||null}var w=s.L,_=s.R,S=s.EN,P=s.ES,L=s.ET,T=s.AN,M=s.CS,A=s.B,z=s.S,C=s.ON,k=s.BN,O=s.NSM,E=s.AL,I=s.LRO,F=s.RLO,R=s.LRE,D=s.RLE,j=s.PDF,$=s.LRI,N=s.RLI,B=s.FSI,G=s.PDI;function W(t){if(!a){var r=m("14>1,j>2,t>2,u>2,1a>g,2v3>1,1>1,1ge>1,1wd>1,b>1,1j>1,f>1,ai>3,-2>3,+1,8>1k0,-1jq>1y7,-1y6>1hf,-1he>1h6,-1h5>1ha,-1h8>1qi,-1pu>1,6>3u,-3s>7,6>1,1>1,f>1,1>1,+2,3>1,1>1,+13,4>1,1>1,6>1eo,-1ee>1,3>1mg,-1me>1mk,-1mj>1mi,-1mg>1mi,-1md>1,1>1,+2,1>10k,-103>1,1>1,4>1,5>1,1>1,+10,3>1,1>8,-7>8,+1,-6>7,+1,a>1,1>1,u>1,u6>1,1>1,+5,26>1,1>1,2>1,2>2,8>1,7>1,4>1,1>1,+5,b8>1,1>1,+3,1>3,-2>1,2>1,1>1,+2,c>1,3>1,1>1,+2,h>1,3>1,a>1,1>1,2>1,3>1,1>1,d>1,f>1,3>1,1a>1,1>1,6>1,7>1,13>1,k>1,1>1,+19,4>1,1>1,+2,2>1,1>1,+18,m>1,a>1,1>1,lk>1,1>1,4>1,2>1,f>1,3>1,1>1,+3,db>1,1>1,+3,3>1,1>1,+2,14qm>1,1>1,+1,6>1,4j>1,j>2,t>2,u>2,2>1,+1",!0),i=r.map;r.reverseMap.forEach(function(t,r){i.set(r,t)}),a=i}return a.get(t)||null}function U(t,r,i,n){var a=t.length;i=Math.max(0,null==i?0:+i),n=Math.min(a-1,null==n?a-1:+n);var o=[];return r.paragraphs.forEach(function(a){var s=Math.max(i,a.start),l=Math.min(n,a.end);if(s<l){for(var u=r.levels.slice(s,l+1),p=l;p>=s&&g(t[p])&d;p--)u[p]=a.level;for(var c=a.level,f=1/0,h=0;h<u.length;h++){var m=u[h];m>c&&(c=m),m<f&&(f=1|m)}for(var y=c;y>=f;y--)for(var v=0;v<u.length;v++)if(u[v]>=y){for(var b=v;v+1<u.length&&u[v+1]>=y;)v++;v>b&&o.push([b+s,v+s])}}}),o}function H(t,r,i,n){for(var a=U(t,r,i,n),o=[],s=0;s<t.length;s++)o[s]=s;return a.forEach(function(t){for(var r=t[0],i=t[1],n=o.slice(r,i+1),a=n.length;a--;)o[i-a]=n[a]}),o}return t.closingToOpeningBracket=b,t.getBidiCharType=g,t.getBidiCharTypeName=function(t){return l[g(t)]},t.getCanonicalBracket=x,t.getEmbeddingLevels=function(t,r){for(var i=new Uint32Array(t.length),n=0;n<t.length;n++)i[n]=g(t[n]);var a=new Map;function o(t,r){var n=i[t];i[t]=r,a.set(n,a.get(n)-1),n&c&&a.set(c,a.get(c)-1),a.set(r,(a.get(r)||0)+1),r&c&&a.set(c,(a.get(c)||0)+1)}for(var s=new Uint8Array(t.length),l=new Map,h=[],m=null,y=0;y<t.length;y++)m||h.push(m={start:y,end:t.length-1,level:"rtl"===r?1:"ltr"===r?0:tk(y,!1)}),i[y]&A&&(m.end=y,m=null);for(var W=D|R|F|I|u|G|j|A,U=function(t){return t+(1&t?1:2)},H=function(t){return t+(1&t?2:1)},V=0;V<h.length;V++){var Z=[{_level:(m=h[V]).level,_override:0,_isolate:0}],q=void 0,K=0,J=0,Y=0;a.clear();for(var X=m.start;X<=m.end;X++){var Q=i[X];if(q=Z[Z.length-1],a.set(Q,(a.get(Q)||0)+1),Q&c&&a.set(c,(a.get(c)||0)+1),Q&W)if(Q&(D|R)){s[X]=q._level;var ee=(Q===D?H:U)(q._level);!(ee<=125)||K||J?!K&&J++:Z.push({_level:ee,_override:0,_isolate:0})}else if(Q&(F|I)){s[X]=q._level;var et=(Q===F?H:U)(q._level);!(et<=125)||K||J?!K&&J++:Z.push({_level:et,_override:Q&F?_:w,_isolate:0})}else if(Q&u){Q&B&&(Q=1===tk(X+1,!0)?N:$),s[X]=q._level,q._override&&o(X,q._override);var er=(Q===N?H:U)(q._level);er<=125&&0===K&&0===J?(Y++,Z.push({_level:er,_override:0,_isolate:1,_isolInitIndex:X})):K++}else if(Q&G){if(K>0)K--;else if(Y>0){for(J=0;!Z[Z.length-1]._isolate;)Z.pop();var ei=Z[Z.length-1]._isolInitIndex;null!=ei&&(l.set(ei,X),l.set(X,ei)),Z.pop(),Y--}q=Z[Z.length-1],s[X]=q._level,q._override&&o(X,q._override)}else Q&j?(0===K&&(J>0?J--:!q._isolate&&Z.length>1&&(Z.pop(),q=Z[Z.length-1])),s[X]=q._level):Q&A&&(s[X]=m.level);else s[X]=q._level,q._override&&Q!==k&&o(X,q._override)}for(var en=[],ea=null,eo=m.start;eo<=m.end;eo++){var es=i[eo];if(!(es&f)){var el=s[eo],eu=es&u,ep=es===G;ea&&el===ea._level?(ea._end=eo,ea._endsWithIsolInit=eu):en.push(ea={_start:eo,_end:eo,_level:el,_startsWithPDI:ep,_endsWithIsolInit:eu})}}for(var ec=[],ef=0;ef<en.length;ef++){var ed=en[ef];if(!ed._startsWithPDI||ed._startsWithPDI&&!l.has(ed._start)){for(var eh=[ea=ed],eg=void 0;ea&&ea._endsWithIsolInit&&null!=(eg=l.get(ea._end));)for(var em=ef+1;em<en.length;em++)if(en[em]._start===eg){eh.push(ea=en[em]);break}for(var ey=[],ev=0;ev<eh.length;ev++)for(var eb=eh[ev],ex=eb._start;ex<=eb._end;ex++)ey.push(ex);for(var ew=s[ey[0]],e_=m.level,eS=ey[0]-1;eS>=0;eS--)if(!(i[eS]&f)){e_=s[eS];break}var eP=ey[ey.length-1],eL=s[eP],eT=m.level;if(!(i[eP]&u)){for(var eM=eP+1;eM<=m.end;eM++)if(!(i[eM]&f)){eT=s[eM];break}}ec.push({_seqIndices:ey,_sosType:Math.max(e_,ew)%2?_:w,_eosType:Math.max(eT,eL)%2?_:w})}}for(var eA=0;eA<ec.length;eA++){var ez=ec[eA],eC=ez._seqIndices,ek=ez._sosType,eO=ez._eosType,eE=1&s[eC[0]]?_:w;if(a.get(O))for(var eI=0;eI<eC.length;eI++){var eF=eC[eI];if(i[eF]&O){for(var eR=ek,eD=eI-1;eD>=0;eD--)if(!(i[eC[eD]]&f)){eR=i[eC[eD]];break}o(eF,eR&(u|G)?C:eR)}}if(a.get(S))for(var ej=0;ej<eC.length;ej++){var e$=eC[ej];if(i[e$]&S)for(var eN=ej-1;eN>=-1;eN--){var eB=-1===eN?ek:i[eC[eN]];if(eB&p){eB===E&&o(e$,T);break}}}if(a.get(E))for(var eG=0;eG<eC.length;eG++){var eW=eC[eG];i[eW]&E&&o(eW,_)}if(a.get(P)||a.get(M))for(var eU=1;eU<eC.length-1;eU++){var eH=eC[eU];if(i[eH]&(P|M)){for(var eV=0,eZ=0,eq=eU-1;eq>=0&&(eV=i[eC[eq]])&f;eq--);for(var eK=eU+1;eK<eC.length&&(eZ=i[eC[eK]])&f;eK++);eV===eZ&&(i[eH]===P?eV===S:eV&(S|T))&&o(eH,eV)}}if(a.get(S)){for(var eJ=0;eJ<eC.length;eJ++)if(i[eC[eJ]]&S){for(var eY=eJ-1;eY>=0&&i[eC[eY]]&(L|f);eY--)o(eC[eY],S);for(eJ++;eJ<eC.length&&i[eC[eJ]]&(L|f|S);eJ++)i[eC[eJ]]!==S&&o(eC[eJ],S)}}if(a.get(L)||a.get(P)||a.get(M))for(var eX=0;eX<eC.length;eX++){var eQ=eC[eX];if(i[eQ]&(L|P|M)){o(eQ,C);for(var e0=eX-1;e0>=0&&i[eC[e0]]&f;e0--)o(eC[e0],C);for(var e1=eX+1;e1<eC.length&&i[eC[e1]]&f;e1++)o(eC[e1],C)}}if(a.get(S))for(var e2=0,e3=ek;e2<eC.length;e2++){var e4=eC[e2],e5=i[e4];e5&S?e3===w&&o(e4,w):e5&p&&(e3=e5)}if(a.get(c)){for(var e6=_|S|T,e8=e6|w,e9=[],e7=[],te=0;te<eC.length;te++)if(i[eC[te]]&c){var tt=t[eC[te]],tr=void 0;if(null!==v(tt))if(e7.length<63)e7.push({char:tt,seqIndex:te});else break;else if(null!==(tr=b(tt)))for(var ti=e7.length-1;ti>=0;ti--){var tn=e7[ti].char;if(tn===tr||tn===b(x(tt))||v(x(tn))===tt){e9.push([e7[ti].seqIndex,te]),e7.length=ti;break}}}e9.sort(function(t,r){return t[0]-r[0]});for(var ta=0;ta<e9.length;ta++){for(var to=e9[ta],ts=to[0],tl=to[1],tu=!1,tp=0,tc=ts+1;tc<tl;tc++){var tf=eC[tc];if(i[tf]&e8){tu=!0;var td=i[tf]&e6?_:w;if(td===eE){tp=td;break}}}if(tu&&!tp){tp=ek;for(var th=ts-1;th>=0;th--){var tg=eC[th];if(i[tg]&e8){var tm=i[tg]&e6?_:w;tp=tm!==eE?tm:eE;break}}}if(tp){if(i[eC[ts]]=i[eC[tl]]=tp,tp!==eE){for(var ty=ts+1;ty<eC.length;ty++)if(!(i[eC[ty]]&f)){g(t[eC[ty]])&O&&(i[eC[ty]]=tp);break}}if(tp!==eE){for(var tv=tl+1;tv<eC.length;tv++)if(!(i[eC[tv]]&f)){g(t[eC[tv]])&O&&(i[eC[tv]]=tp);break}}}}for(var tb=0;tb<eC.length;tb++)if(i[eC[tb]]&c){for(var tx=tb,tw=tb,t_=ek,tS=tb-1;tS>=0;tS--)if(i[eC[tS]]&f)tx=tS;else{t_=i[eC[tS]]&e6?_:w;break}for(var tP=eO,tL=tb+1;tL<eC.length;tL++)if(i[eC[tL]]&(c|f))tw=tL;else{tP=i[eC[tL]]&e6?_:w;break}for(var tT=tx;tT<=tw;tT++)i[eC[tT]]=t_===tP?t_:eE;tb=tw}}}for(var tM=m.start;tM<=m.end;tM++){var tA=s[tM],tz=i[tM];if(1&tA?tz&(w|S|T)&&s[tM]++:tz&_?s[tM]++:tz&(T|S)&&(s[tM]+=2),tz&f&&(s[tM]=0===tM?m.level:s[tM-1]),tM===m.end||g(t[tM])&(z|A))for(var tC=tM;tC>=0&&g(t[tC])&d;tC--)s[tC]=m.level}}return{levels:s,paragraphs:h};function tk(r,n){for(var a=r;a<t.length;a++){var o=i[a];if(o&(_|E))return 1;if(o&(A|w)||n&&o===G)break;if(o&u){var s=function(r){for(var n=1,a=r+1;a<t.length;a++){var o=i[a];if(o&A)break;if(o&G){if(0==--n)return a}else o&u&&n++}return -1}(a);a=-1===s?t.length:s}}return 0}},t.getMirroredCharacter=W,t.getMirroredCharactersMap=function(t,r,i,n){var a=t.length;i=Math.max(0,null==i?0:+i),n=Math.min(a-1,null==n?a-1:+n);for(var o=new Map,s=i;s<=n;s++)if(1&r[s]){var l=W(t[s]);null!==l&&o.set(s,l)}return o},t.getReorderSegments=U,t.getReorderedIndices=H,t.getReorderedString=function(t,r,i,n){var a=H(t,r,i,n),o=[].concat(t);return a.forEach(function(i,n){o[n]=(1&r.levels[i]?W(t[i]):null)||t[i]}),o.join("")},t.openingToClosingBracket=v,Object.defineProperty(t,"__esModule",{value:!0}),t}({})}var b6=/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/,b8=new Set(["WS","FSI","LRI","RLI","PDI"]),b9=new Set(["S","B"]),b7=new Set(["R","AL","RLE","RLO","RLI"]),xe={C:"18g,1;g2,3;4nb,1",D:"17k,1;5,1;1,1;1,5;4,d;1,7;1,2;z,2;8,g;i,12;1,2;9,1;1,1;1,2;14,3;2,1;28,9;3,f;2,4;1,1;2,3;2,6;7a,1;2,5;1,1;g,a;5,2;2,6;1,f",R:"17m,4;1,1;1,1;5,4;l,1;14,3;1,3;g,i;12,1;2,9;1,1;1,1;2,2;1,1;o,2;2x,3;f,2;4,1;1,2;3,2;6u,j;b,1;r,3;1,1;2,2;6,1",T:"174,b;1,1;1a,l;g,1;2t,7;2,6;2,2;1,4;bt,9;16,o;1,t;1clb,1"},xt={1569:[65152,0,0,0],1570:[65153,65154,0,0],1571:[65155,65156,0,0],1572:[65157,65158,0,0],1573:[65159,65160,0,0],1574:[65161,65162,65163,65164],1575:[65165,65166,0,0],1576:[65167,65168,65169,65170],1577:[65171,65172,0,0],1578:[65173,65174,65175,65176],1579:[65177,65178,65179,65180],1580:[65181,65182,65183,65184],1581:[65185,65186,65187,65188],1582:[65189,65190,65191,65192],1583:[65193,65194,0,0],1584:[65195,65196,0,0],1585:[65197,65198,0,0],1586:[65199,65200,0,0],1587:[65201,65202,65203,65204],1588:[65205,65206,65207,65208],1589:[65209,65210,65211,65212],1590:[65213,65214,65215,65216],1591:[65217,65218,65219,65220],1592:[65221,65222,65223,65224],1593:[65225,65226,65227,65228],1594:[65229,65230,65231,65232],1601:[65233,65234,65235,65236],1602:[65237,65238,65239,65240],1603:[65241,65242,65243,65244],1604:[65245,65246,65247,65248],1605:[65249,65250,65251,65252],1606:[65253,65254,65255,65256],1607:[65257,65258,65259,65260],1608:[65261,65262,0,0],1609:[65263,65264,64488,64489],1610:[65265,65266,65267,65268],1611:[65136,0,0,65137],1612:[65138,0,0,0],1613:[65140,0,0,0],1614:[65142,0,0,65143],1615:[65144,0,0,65145],1616:[65146,0,0,65147],1617:[65148,0,0,65149],1618:[65150,0,0,65151],1649:[64336,64337,0,0],1655:[64477,0,0,0],1657:[64358,64359,64360,64361],1658:[64350,64351,64352,64353],1659:[64338,64339,64340,64341],1662:[64342,64343,64344,64345],1663:[64354,64355,64356,64357],1664:[64346,64347,64348,64349],1667:[64374,64375,64376,64377],1668:[64370,64371,64372,64373],1670:[64378,64379,64380,64381],1671:[64382,64383,64384,64385],1672:[64392,64393,0,0],1676:[64388,64389,0,0],1677:[64386,64387,0,0],1678:[64390,64391,0,0],1681:[64396,64397,0,0],1688:[64394,64395,0,0],1700:[64362,64363,64364,64365],1702:[64366,64367,64368,64369],1705:[64398,64399,64400,64401],1709:[64467,64468,64469,64470],1711:[64402,64403,64404,64405],1713:[64410,64411,64412,64413],1715:[64406,64407,64408,64409],1722:[64414,64415,0,0],1723:[64416,64417,64418,64419],1726:[64426,64427,64428,64429],1728:[64420,64421,0,0],1729:[64422,64423,64424,64425],1733:[64480,64481,0,0],1734:[64473,64474,0,0],1735:[64471,64472,0,0],1736:[64475,64476,0,0],1737:[64482,64483,0,0],1739:[64478,64479,0,0],1740:[64508,64509,64510,64511],1744:[64484,64485,64486,64487],1746:[64430,64431,0,0],1747:[64432,64433,0,0]},xr={\u0644\u0622:[65269,65270],\u0644\u0623:[65271,65272],\u0644\u0625:[65273,65274],\u0644\u0627:[65275,65276]},xi=/[\u0600-\u06ff\u0750-\u077f\u0870-\u089f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/,xn=null,xa=new Set([9,10,11,12,13,32]),xo=new Set([10,32,38,41,43,45,47,173,183,8203,8208,8211,8231]),xs=new Set([40]);function xl(t){return RegExp(t.map(t=>{try{return RegExp(`\\p{sc=${t}}`,"u").source}catch{return null}}).filter(Boolean).join("|"),"u")}var xu=xl(["Bopo","Hani","Hira","Kana","Kits","Nshu","Tang","Yiii"]),xp=xl(["Arab","Dupl","Mong","Ougr","Syrc"]);function xc(t){return!(t<11904)&&(t>=65072&&t<=65103||t>=13056&&t<=13311||t>=12736&&t<=12783||t>=12288&&t<=12351||t>=12800&&t<=13055||t>=65280&&t<=65519||t>=12272&&t<=12287||t>=65040&&t<=65055||xu.test(String.fromCodePoint(t)))}function xf(t,r,i,n){let a=Math.pow(t-r,2);return n?t<r?a/2:2*a:a+Math.abs(i)*i}function xd(t,r,i,n,a,o){let s=null,l=xf(r,i,a,o);for(let t of n){let n=xf(r-t.x,i,a,o)+t.badness;n<=l&&(s=t,l=n)}return{index:t,x:r,priorBreak:s,badness:l}}function xh(t){let r=0,i=t.length;for(;r<i&&xa.has(t[r].codePointAt(0));)r++;for(;i>r&&xa.has(t[i-1].codePointAt(0));)i--;return t.slice(r,i).join("")}function xg(t,r){let i=function(t){if(!/[^\u0000-\u024f]/.test(t))return!1;let r=b5();for(let i of t)if(b7.has(r.getBidiCharTypeName(i)))return!0;return!1}(t);if(!r&&!i)return t;let n=Array.from(t);if(i){let i=[];if(r){let t=0,a=0;for(let o of r){for(;a<o;a++)t+=n[a].length;i.push(t)}}return({order:"visual",lines:(function(t,r){let{levels:i,paragraphs:n}=b5().getEmbeddingLevels(t),a=[...new Set([0,...r.concat(n.map(t=>t.start)).filter(r=>r>0&&r<t.length),t.length])].sort((t,r)=>t-r),o=[],s=0;for(let r=0;r+1<a.length;r++){let l=a[r];for(;s<n.length&&n[s].end<l;)s++;let u=s<n.length&&n[s].start<=l?n[s].level:0;o.push(function(t,r,i,n,a){let o=b5(),s=[],l=n;for(let i of function(t){if(void 0===x){let t=Intl?.Segmenter;x=t?new t(void 0,{granularity:"grapheme"}):null}return x?Array.from(x.segment(t),({segment:t})=>t):Array.from(t)}(t.slice(n,a)))s.push({text:i,level:r[l]}),l+=i.length;let u=b5(),p=!0;for(let t=s.length-1;t>=0;t--){let r=u.getBidiCharTypeName(s[t].text[0]);b9.has(r)?(s[t].level=i,p=!0):p&&b8.has(r)?s[t].level=i:p=!1}let c="";for(let t of function(t,r){let i=r,n=1/0;for(let{level:r}of t)r>i&&(i=r),(1|r)<n&&(n=1|r);let a=t.slice();for(let t=i;t>=n;t--)for(let r=0;r<a.length;r++){if(a[r].level<t)continue;let i=r;for(;i+1<a.length&&a[i+1].level>=t;)i++;for(let t=r,n=i;t<n;t++,n--)[a[t],a[n]]=[a[n],a[t]];r=i}return a}(s,i))b6.test(t.text)||(c+=t.level%2?o.getMirroredCharacter(t.text)??t.text:t.text);return c}(t,i,u,l,a[r+1]))}return o})({order:"logical",text:t}.text,i)}).lines.map(t=>xh(Array.from(t))).join("\n")}let a=[],o=0;for(let t of r)a.push(xh(n.slice(o,t))),o=t;return a.join("\n")}var xm=new Map,xy=new WeakMap,xv=new WeakSet,xb=new Set,xx=new Map;function xw(t,r){let i=`${t} 64px ${r}`,n=xm.get(i);if(n)return n;let a="u">typeof OffscreenCanvas?new OffscreenCanvas(1,1).getContext("2d"):"u">typeof document?document.createElement("canvas").getContext("2d"):null;a&&(a.font=i);let o=new Map,s=t=>{let r=o.get(t);return void 0===r&&(r=a?a.measureText(t).width/64:.5,o.size>=4096&&(o.clear(),xv.add(s)),o.set(t,r)),r};return xy.set(s,o),xb.has(i)?xv.add(s):(xb.size>=4096&&xb.clear(),xb.add(i)),xm.size>=32&&xm.clear(),xm.set(i,s),s}function x_(t,r){return Math.hypot(r[0]-t[0],r[1]-t[1])}function xS(t,r){return Math.atan2(t[1]-r[1],r[0]-t[0])}function xP(t){let r=0;for(let i=0;i<t.length-1;i++)r+=x_(t[i],t[i+1]);return r}function xL(t,r,i,n,a,o){let s=r.point,l=r.segment+1,u=0;for(;u>-i/2;){if(--l<0||--o.steps<0)return!1;u-=x_(t[l],s),s=t[l]}if(!t[l+1])return!1;u+=x_(t[l],t[l+1]),l++;let p=[],c=0,f=0;for(;u<i/2;){let r=t[l-1],i=t[l],s=t[l+1];if(!s||--o.steps<0)return!1;let d=xS(r,i)-xS(i,s);for(d=Math.abs((d+3*Math.PI)%(2*Math.PI)-Math.PI),p.push({distance:u,angleDelta:d}),f+=d;u-p[c].distance>n;)f-=p[c++].angleDelta;if(f>a)return!1;l++,u+=x_(i,s)}return!0}function xT(t,r,i){return[t[0]+(r[0]-t[0])*i,t[1]+(r[1]-t[1])*i]}function xM(t){return!1===t.hasText?0:3*t.textSize/5}function xA(t,r,i){if(!i)return t;let n=((t+r+180)%360+360)%360-180;return n>90||n<=-90?t+180:t}function xz(t){return Array.isArray(t)&&Number.isFinite(t[0])&&Number.isFinite(t[1])}function xC(t,r,[i,n,a,o]){return 0===r||1===r?t[0]=0===r?i:a:(2===r||3===r)&&(t[1]=2===r?n:o),t}function xk(t,r){if(t===r)return!0;if(!t||!r||t.length!==r.length)return!1;for(let i=0;i<t.length;i++)if(!Object.is(t[i],r[i]))return!1;return!0}var xO=new WeakMap,xE=new WeakMap,xI=[0,0,1,1];function xF(t,r,i){return`${t},${r},${i}`}var xR={depthCompare:"always",depthWriteEnabled:!1,depthBias:0,cullMode:"none"},xD=new vQ,xj=new vV,x$=new gd;function xN(t,r){return"always"===t||"never"===t||"cooperative"===t?t:r?"always":"never"}function xB(t,r,i){if(!r&&!i)return t;let n=r*Math.PI/180,a=Math.cos(n),o=Math.sin(n),[s,l,u,p]=i||[1,0,0,1],[c,f,d,h]=[1/0,1/0,-1/0,-1/0];for(let[r,i]of[[t[0],t[1]],[t[2],t[1]],[t[0],t[3]],[t[2],t[3]]]){let t=r*a+i*o,n=-r*o+i*a,g=t*s+n*u,m=t*l+n*p;c=Math.min(c,g),f=Math.min(f,m),d=Math.max(d,g),h=Math.max(h,m)}return[c,f,d,h]}function xG(t,r,i,n){let[a,o]=r,s=Math.max(Math.cos(o*Math.PI/180),1e-6),[l,u]=t.project([a,o]),[p,c]=t.project([a+1e-4*Math.cos(i)/s,o+1e-4*Math.sin(i)]),f=p-l,d=Math.atan2(u-c,f);return n&&f<0?d+Math.PI:d}function xW(t,r,i){let[n,a,o,s]=t,l=n*Math.cos(r)-o*Math.sin(r),u=Math.atan2(-(a*Math.cos(r)-s*Math.sin(r)),l);return i&&l<0?u+Math.PI:u}function xU(t,r,[i,n],a){let o,[s,l,u=0]=r,p=t.scale||1;if(a){let t=Math.hypot(s,l,u)||1,a=[s/t,l/t,u/t],c=Math.hypot(a[0],a[1]),f=c>0?[-a[1]/c,a[0]/c,0]:[1,0,0],d=[a[1]*f[2]-a[2]*f[1],a[2]*f[0]-a[0]*f[2],a[0]*f[1]-a[1]*f[0]];o=[0,1,2].map(t=>r[t]+(f[t]*i-d[t]*n)/p)}else o=[s+i/p,l-n/p,u];let c=t.pixelProjectionMatrix,f=([t,r,i])=>{let n=c[3]*t+c[7]*r+c[11]*i+c[15];return[(c[0]*t+c[4]*r+c[8]*i+c[12])/n,(c[1]*t+c[5]*r+c[9]*i+c[13])/n]},[d,h]=f([s,l,u]),[g,m]=f(o);return[g-d,m-h]}var xH={upright:new bz({keepUpright:!0}),free:new bz({keepUpright:!1}),uprightText:new bz({keepUpright:!0,keepOffsetSide:!0})},xV={free:new bz({keepUpright:!1,mercator:!0}),upright:new bz({keepUpright:!0,keepOffsetSide:!0,mercator:!0})},xZ=new bI,xq={center:[0,0],left:[-.5,0],right:[.5,0],top:[0,-.5],bottom:[0,.5],"top-left":[-.5,-.5],"top-right":[.5,-.5],"bottom-left":[-.5,.5],"bottom-right":[.5,.5]};function xK(t){let[r,i]=xq[String(t)]||xq.center;return{textAnchor:r<0?"start":r>0?"end":"middle",alignmentBaseline:i<0?"top":i>0?"bottom":"center"}}var xJ=7/24;function xY(t,r,i){let n,a,[o,s]=xq[t]||xq.center;if(i){let t=Math.max(0,Number(r[0])||0),i=o&&s?t/Math.SQRT2:t;n=o?i:0,a=s?i:0}else n=o?Math.abs(Number(r[0])||0):0,a=s?Math.abs(Number(r[1])||0):0;return[o<0?n:o>0?-n:0,s<0?a-xJ:s>0?-a+xJ:0]}var xX={sdf:!0,fontSize:64,buffer:18,radius:24,cutoff:.24,smoothing:.1},xQ=new WeakMap,x0=new bU,x1=new vY,x2={rows:0,cacheHits:0,placementPaths:0},x3=[[4352,4447],[11904,42191],[44032,55203],[63744,64255],[65072,65103],[65280,65376],[65504,65510],[131072,262141]];function x4(t){let r=0;for(let i of t){let t=i.codePointAt(0);r+=x3.some(([r,i])=>t>=r&&t<=i)?1:.6}return r}function x5([t,r],i){if(!i)return[t,r];let n=i*Math.PI/180,[a,o]=[Math.cos(n),Math.sin(n)];return[a*t+o*r,a*r-o*t]}function x6(t,r){return r?(i,n)=>x5(t(i,n),r(i)):t}function x8(t,r){return"map"===t||(t??"auto")==="auto"&&wc(r)}var x9={...L.A.defaultProps};delete x9.data;var x7=new WeakMap,we=0;function wt(t,r){return"string"!=typeof t?null:t.replace(/\{([^}]+)\}/g,(t,i)=>{let n=r?.[i];return null==n?"":String(n)})}function wr(t){return Array.isArray(t)&&0!==t.length&&(t[Math.floor(t.length/2)]||t[0])||null}var wi=16/8192;function wn(t,r,i,n,a){let o=r?wi/2**Math.max(0,Math.floor(i)):wi,s=[];for(let i of t){if(!Array.isArray(i)||0===i.length)continue;let t=r?i.map(t=>t.map(wo)):i,l={segmentTests:Math.min(5e6,n.segmentTests)},u=l.segmentTests,p=function(t,r,i={segmentTests:5e6}){let n=t[0];if(!n||0===n.length)return null;let a=function(t){let r=0;for(let i of t){for(let t of i)if(!Number.isFinite(t[0])||!Number.isFinite(t[1]))return -1;r+=i.length}return r}(t);if(a<0)return null;let o=function(t){let r=1/0,i=1/0,n=-1/0,a=-1/0;for(let o of t)r=Math.min(r,o[0]),n=Math.max(n,o[0]),i=Math.min(i,o[1]),a=Math.max(a,o[1]);return{left:r,bottom:i,right:n,top:a}}(n),s=o.right-o.left,l=o.top-o.bottom;if(0===s||0===l)return null;let u=Math.max(s,l),p=1e-6*u,c=Math.max(Number.isFinite(r)&&r>0?r:0,p),f=new pi(t,a,i),[d,h]=function(t){let r=0,i=0,n=0,a=t[t.length-1];for(let o of t){let t=a[0]*o[1]-o[0]*a[1];r+=t,i+=(a[0]+o[0])*t,n+=(a[1]+o[1])*t,a=o}return 0===r?[t[0][0],t[0][1]]:[i/(3*r),n/(3*r)]}(t[0]);if(!f.score(d,h,0))return null;if(!f.score(o.left+s/2,o.bottom+l/2,0))return f.bestPoint();let g=Math.max(Math.min(s,l),u/64),m=Math.ceil(s/g),y=Math.ceil(l/g);for(let t=0;t<m;t++)for(let r=0;r<y;r++){let i=o.left+(t+.5)*g,n=o.bottom+(r+.5)*g;if(!f.score(i,n,g/2))return f.bestPoint()}return f.refine(c,p),f.bestPoint()}(t,o,l);if(n.segmentTests-=u-l.segmentTests,!p)continue;let c=r?ws(p):p;(!a||wa(c,a))&&s.push(c)}return s}function wa([t,r],[i,n,a,o]){return t>=i&&t<a&&r>=n&&r<o}function wo([t,r]){return[(t+180)/360,.5-Math.log(Math.tan(Math.PI/4+Math.max(-85.051129,Math.min(85.051129,r))*Math.PI/360))/(2*Math.PI)]}function ws([t,r]){return[360*t-180,360/Math.PI*Math.atan(Math.exp((.5-r)*2*Math.PI))-90]}function wl(t,r,i=1){if(1!==i||!(t instanceof A.A)||pl(t)||pu(t)||pv(t))return null;let n=wu.get(t);n||(n=new Map,wu.set(t,n));let a=n.get(r);return void 0===a&&(a=function(t,r){let{width:i,height:n}=t,a=t.pixelProjectionMatrix,o=[1/0,1/0,-1/0,-1/0];for(let s of[[-r,-r],[i+r,-r],[-r,n+r],[i+r,n+r]]){let r=t.unproject(s),[i,n,l]=t.projectPosition(r);if(!(a[3]*i+a[7]*n+a[11]*(l||0)+a[15]>0))return null;let[u,p]=wo(r);o[0]=Math.min(o[0],u),o[1]=Math.min(o[1],p),o[2]=Math.max(o[2],u),o[3]=Math.max(o[3],p)}return o.every(Number.isFinite)&&o[0]>=0&&o[2]<=1?o:null}(t,r),n.set(r,a)),a}var wu=new WeakMap;function wp(t,r){return t[0]<=r[0]&&t[1]<=r[1]&&t[2]>=r[2]&&t[3]>=r[3]}function wc(t){return"line"===t||"line-center"===t}function wf(t,r,i){return t?(n,a)=>t[a.index]?r(n,a):i:r}var wd=class extends S.A{static layerName="MVTLabelLayer";static defaultProps={...x9,billboard:!0,renderGeometry:!1,labelSizeUnits:"pixels",fontFamily:null,glyphs:null};state=void 0;get isLoaded(){return super.isLoaded&&!this.state?.glyphLoads}placingTile=null;getTileProps(){return this.placingTile??this.props}getPickingInfo(t){let r=t.info?.object,i=super.getPickingInfo(t);return r?.__tile&&(i.tile=r.__tile),i}getIconImageName(t){let r=this.getStyleProperty("icon-image");if(!r)return"";let i=r.evaluate(de(this.props.zoom||0),t,mQ(this.props.spriteAtlases)),n=Array.isArray(this.props.styleLayer?.layout?.["icon-image"]);return null==i?"":n||r.isFeatureDependent?String(i):wt(String(i),t.properties)||""}getIcon(t){let r=this.getIconImageName(t);if(!r)return null;let i=m0(this.props.spriteAtlases||void 0,r);return!i&&(m3.has(r)||(m3.add(r),Q.A.warn(`[BasemapLayer] icon-image "${r}" is not in the style's sprite; skipped`)())),i}getIconSize(t){let r=this.getIcon(t);if(!r)return 0;let i=Number(this.evaluateStyleProperty("icon-size",t)??1);return r.entry.height/r.entry.pixelRatio*i}getIconColor(t){let r=Number(this.evaluateStyleProperty("icon-opacity",t)??1),i=this.getIcon(t);return dl(i?.entry.mask?this.evaluateStyleProperty("icon-color",t)||[0,0,0,1]:[255,255,255,1],r)}getSdfIcon(t){return this.getIcon(t)?.entry.mask?[1,Number(this.evaluateStyleProperty("icon-size",t)??1),Math.max(Number(this.evaluateStyleProperty("icon-halo-width",t)??0),0)||0,Math.max(Number(this.evaluateStyleProperty("icon-halo-blur",t)??0),0)||0]:[0,1,0,0]}getIconHaloColor(t){let[r,,i]=this.getSdfIcon(t);return r&&i>0?dl(this.evaluateStyleProperty("icon-halo-color",t),Number(this.evaluateStyleProperty("icon-opacity",t)??1)):[0,0,0,0]}getIconPixelOffset(t){let r=this.getIcon(t);if(!r)return[0,0];let i=Number(this.evaluateStyleProperty("icon-size",t)??1),n=r.entry.width/r.entry.pixelRatio*i,a=r.entry.height/r.entry.pixelRatio*i,[o,s]=xq[String(this.evaluateStyleProperty("icon-anchor",t)??"center")]||xq.center,l=this.evaluateStyleProperty("icon-offset",t)||[0,0];return[-o*n+l[0]*i,-s*a+l[1]*i]}getLabelPixelOffset(t){if(this.getStyleProperty("text-variable-anchor-offset")||this.getStyleProperty("text-variable-anchor"))return[0,0];let r=this.getLabelSize(t),i=Number(this.evaluateStyleProperty("text-radial-offset",t))||0;if(i){let[n,a]=xY(String(this.evaluateStyleProperty("text-anchor",t)??"center"),[i],!0);return[n*r,a*r]}let n=this.evaluateStyleProperty("text-offset",t);return n?[n[0]*r,n[1]*r]:[0,0]}getTextAnchors(t,r){if(!this.getStyleProperty("text-variable-anchor-offset")&&!this.getStyleProperty("text-variable-anchor")||wc(r??this.getSymbolPlacement()))return null;let i=this.evaluateStyleProperty("text-variable-anchor-offset",t);if(Array.isArray(i)&&i.length>=2){let t=[];for(let r=0;r+1<i.length;r+=2){let n=String(i[r]),[a=0,o=0]=i[r+1]||[],s=n.startsWith("top")?-xJ:n.startsWith("bottom")?xJ:0;t.push({anchor:n,offset:[Number(a)||0,(Number(o)||0)+s]})}return t}let n=this.evaluateStyleProperty("text-variable-anchor",t);if(!Array.isArray(n)||!n.length)return null;let a=!!this.getStyleProperty("text-radial-offset"),o=a?[Number(this.evaluateStyleProperty("text-radial-offset",t))||0]:this.evaluateStyleProperty("text-offset",t)??[0,0];return n.map(t=>({anchor:String(t),offset:xY(String(t),o,a)}))}getRowTextAnchor(t){let r=this.getTextAnchors(t.__source?.object??t);return r?r[Math.min(t.textAnchorIndex??0,r.length-1)]:null}getRowAnchor(t){let r=this.getRowTextAnchor(t);return r?r.anchor:String(this.evaluateStyleProperty("text-anchor",t.__source?.object??t))}getRowPixelOffset(t){let r=t.__source?.object??t,i=this.getRowTextAnchor(t);if(!i)return this.getLabelPixelOffset(r);let n=this.getLabelSize(r),[a,o]=xq[i.anchor]||xq.center,s=2*this.getTextPadding();return[i.offset[0]*n-a*s,i.offset[1]*n-o*s]}getTextPadding(){let t=de(this.props.zoom||0);return Math.max(0,Number(this.getStyleProperty("text-padding")?.evaluate(t)??ft("text-padding")))||0}getStyleUpdateTrigger(...t){let{styleLayer:r}=this.props,i=t.map(t=>{let i=r?.layout?.[t]??r?.paint?.[t];return void 0===i?"":JSON.stringify(i)}),n=t.map(t=>this.getStyleProperty(t)),a=n.some(t=>t?.isZoomDependent),o=n.some(t=>t?.isGlobalStateDependent)?`global-${c4(r)}|`:"";return`${o}${a?de(this.props.zoom||0):""}|${i.join("|")}`}getIconUpdateTriggers(){let t=(...t)=>this.getStyleUpdateTrigger(...t),r=`${this.state?.bearingStep}|${t("icon-rotate","icon-keep-upright","icon-rotation-alignment")}`;return{getIcon:t("icon-image"),getSize:t("icon-image","icon-size"),getColor:t("icon-image","icon-color","icon-opacity"),getSdfIcon:t("icon-image","icon-size","icon-halo-width","icon-halo-blur"),getSdfIconHaloColor:t("icon-image","icon-halo-color","icon-halo-width","icon-opacity"),getPixelOffset:`${r}|${t("icon-image","icon-size","icon-anchor","icon-offset")}`,getAngle:r}}getPointTextConstants(){let t=this.getRows()[0]?.__source?.object;return!t||!this.props.tiles||"point"!==this.getSymbolPlacement()||!this.getStyleProperty("icon-image")||this.getStyleProperty("text-rotate")||this.getStyleProperty("text-variable-anchor")||this.getStyleProperty("text-variable-anchor-offset")||["text-size","text-offset","text-anchor","text-radial-offset"].some(t=>this.getStyleProperty(t)?.isFeatureDependent)?{}:{getSize:this.getLabelSize(t),getPixelOffset:this.getLabelPixelOffset(t)}}getIconData(t,r,i){let n=this.getRows(),{rowTiles:a,tileRows:o,iconData:s}=this.state;if(!a||!o||!n.length)return n;if(s?.rows===n&&s.trigger===r&&s.atlas===t)return s.data;let l=[],u=0;for(let r=a.length-1;r>=0;r--){let{x:i,y:s,z:p}=a[r].index,c=o.get(xF(i,s,p)),f=c?.labelBlock;if(!c||!f||f.atlas!==t||c.rows.length!==f.anchors.length)return n;l.push({block:f,source:c.rows}),u+=f.anchors.length}let p=u!==n.length;if(p&&"point"!==this.getSymbolPlacement())return n;let c=new Float32Array(u=n.length),f=new Float32Array(u),d=new Float32Array(2*u),h=0;for(let{block:t,source:a}of l){let o=t.anchors.length;if(t.columns?.trigger!==r){let n={trigger:r,sizes:new Float32Array(o),angles:new Float32Array(o),offsets:new Float32Array(2*o)};for(let t=0;t<o;t++){let r=a[o-t-1],s=r.__source.object,l=i?.(r)??0;n.sizes[t]=this.getIconSize(s),n.angles[t]=l;let u=this.getIconPixelOffset(s);n.offsets.set(i?x5(u,l):u,2*t)}t.columns=n}if(p){let r=t.columns;for(let t=0;t<o;t++)a[o-t-1]===n[h]&&(c[h]=r.sizes[t],f[h]=r.angles[t],d[2*h]=r.offsets[2*t],d[2*h+1]=r.offsets[2*t+1],h++);continue}c.set(t.columns.sizes,h),f.set(t.columns.angles,h),d.set(t.columns.offsets,2*h),h+=o}if(h!==u)return n;let g=Object.assign(n.slice(),{attributes:{getSize:{value:c,size:1},getAngle:{value:f,size:1},getPixelOffset:{value:d,size:2}}});return this.state.iconData={rows:n,trigger:r,atlas:t,data:g},g}renderIconLayers(t=this.getRowIcons()){let{iconLoadOptions:r,billboard:i,labelSizeUnits:n,spriteAtlases:a}=this.props,o=this.getRows(),s=new Set;for(let r of t)r&&s.add(r.atlas);if(this.retainIconAtlases(s),!s.size)return[];let l=this.getSymbolPartGroups("icon",()=>this.getRowsWithText()),{props:u,getAngle:p,extensions:c}=this.getIconAngleProps(),f="pixels"===n&&(u.billboard??i)&&pv(this.context?.viewport),d=this.getStyleProperty("text-field")?this.getIconTextFit():"none",h="none"===d?null:this.getFittedIconParts(t,d),g=this.getSymbolTranslateProps("icon"),m=new Set,y=t=>{let r=t;for(let i=2;m.has(r)||m.has(`${r}-overlap`);i++)r=`${t}-${i}`;return m.add(r).add(`${r}-overlap`),r};return l.flatMap(({idSuffix:n,rows:l})=>[...s].flatMap(s=>{let d=r=>t[r]?.atlas===s&&(!l||l[r]),m=t.some((t,r)=>t?.entry.mask&&d(r)),v=(t,r)=>{let i=this.getSubLayerAccessor(t);return(t,n)=>d(n.index)?i(t,n):r},b={data:o,iconAtlas:this.getIconAtlas(s),loadOptions:r||void 0,billboard:i,...u,...p?{getAngle:p}:{},sizeUnits:"pixels",parameters:xR,extensions:[...this.props.extensions||[],xj,xD,...c,...f?[xZ]:[],...g.extensions,...m?[x1]:[]],...g.props,...this.getPlacementProps(1),getPosition:t=>t.position,getColor:v(t=>this.getIconColor(t),[0,0,0,0]),...m?{getSdfIcon:v(t=>this.getSdfIcon(t),[0,1,0,0]),getSdfIconHaloColor:v(t=>this.getIconHaloColor(t),[0,0,0,0])}:{}},x=this.getIconUpdateTriggers(),w={...x,getPlacementSlot:this.state.placementSlotBase,all:[s,a,l?this.getLabelUpdateTriggers().getText:null]},_=v(t=>this.getIconSize(t),0),S=v(t=>this.getIconPixelOffset(t),[0,0]);if(!h)return[new v2({...this.getSubLayerProps({id:y(`icons-${s.id}${n}`)}),...b,data:l?o:this.getIconData(s,JSON.stringify(x),p),iconMapping:s.mapping,getIcon:(r,{index:i})=>d(i)?t[i].name:null,getSize:_,getPixelOffset:x6(S,p),updateTriggers:w})];let{parts:P,revision:L}=h,T=y(`icons-fit-${s.id}${n}`),M=this.getFittedIconPieces(T,P,t,l,s),A=t=>null===t.part?null:P[t.rowIndex][t.part],z=t=>(r,i)=>t(r.row,{...i,index:r.rowIndex}),C=this.getPlacementSlotAccessor();return[new bS({...this.getSubLayerProps({id:T}),...b,data:M,getColor:z(b.getColor),...b.getSdfIcon?{getSdfIcon:z(b.getSdfIcon),getSdfIconHaloColor:z(b.getSdfIconHaloColor)}:{},getPlacementSlot:"function"==typeof C?t=>C(t.row):C,iconMapping:function(t){let r=m2.get(t);if(!r){for(let[i,n]of(r={...t.mapping},Object.entries(t.mapping)))m1(n)&&mH(n,{left:0,top:0,right:1,bottom:1}).forEach(({image:t},a)=>{r[`${i}\0${a}`]={...n,x:n.x+t.x,y:n.y+t.y,width:t.width,height:t.height}});m2.set(t,r)}return r}(s),getIcon:r=>A(r)?.name??t[r.rowIndex].name,getSize:(t,r)=>A(t)?.size??z(_)(t,r),getIconStretch:t=>A(t)?.stretch??[1,1],getPixelOffset:x6((t,r)=>A(t)?.offset??z(S)(t,r),p),updateTriggers:{...w,getIcon:`${x.getIcon}|${L}`,getSize:`${x.getSize}|${L}`,getIconStretch:L,getPixelOffset:`${x.getPixelOffset}|${L}`}})]}))}getFittedIconPieces(t,r,i,n,a){let o=this.getRows(),s=[o,r,n,a];this.state.fittedIconPieces||=new Map;let l=this.state.fittedIconPieces.get(t);if(l&&l.key.every((t,r)=>t===s[r]))return l.pieces;let u=[],p=(t,r,i)=>u.push(Object.assign(Object.create(t),{row:t,rowIndex:r,part:i}));return o.forEach((t,o)=>{if(i[o]?.atlas!==a||n&&!n[o])return;let s=r[o];if(!s)return void p(t,o,null);for(let r=0;r<s.length;r++)p(t,o,r)}),this.state.fittedIconPieces.set(t,{key:s,pieces:u}),u}getRows(){let{labelData:t,textRows:r}=this.state;return t?(r?.source!==t&&(this.state.textRows={source:t,rows:[...t].reverse()}),this.state.textRows.rows):[]}getRowsWithText(){let t=this.getRows(),r=this.state.labelText;if(r?.rowsWithText)return r.rowsWithText;let i=t.map(t=>void 0!==this.getLabel(t.__source?.object??t));return r&&(r.rowsWithText=i),i}getIconAtlas(t){let{device:r}=this.context;return"string"!=typeof t.image&&r?(this.state.iconTextures||(this.state.iconTextures=new v6(r)),this.state.iconTextures.get(t.image)):t.image}retainIconAtlases(t){this.state.iconTextures?.retainOnly([...t].map(t=>t.image))}getRowIcons(){let t=this.getRows();return this.props.spriteAtlases?.length&&this.getStyleProperty("icon-image")?t.map(t=>t.textAnchorIndex?null:this.getIcon(t.__source?.object??t)):t.map(()=>null)}getSymbolPartGroups(t,r){return[{idSuffix:"",rows:null}]}getStyleProperty(t){let{styleLayer:r}=this.props;return r?fs(r,t):null}evaluateStyleProperty(t,r){let i=this.getStyleProperty(t);if(!i)return;let n=de(this.props.zoom||0);if(!this.state||!r||"object"!=typeof r)return i.evaluate(n,r);this.state.styleValues||=new WeakMap;let a=this.state.styleValues.get(i);if(a&&a.zoom===n||(a={zoom:n,values:new WeakMap},this.state.styleValues.set(i,a)),a.values.has(r))return a.values.get(r);let o=i.evaluate(n,r);return a.values.set(r,o),o}getFont(){let t=this.getStyleProperty("text-font"),r=this.state?.fontRow??this.state?.labelData?.[0],i=t?.evaluate(de(this.props.zoom||0),r?.__source?.object);return function(t,r){let i,n,a,o,s=(o=(a=[...new Set((n=t.map(b$)).map(t=>t.family))]).length?(i=a[0].toLowerCase().split(" ")).includes("mono")||i.includes("monospace")?"monospace":i.includes("serif")&&!i.includes("sans")?"serif":"sans-serif":"sans-serif",{fontFamily:[...a.map(bN),o].join(", "),fontWeight:n[0]?.fontWeight??400,fontStyle:n[0]?.italic?"italic":"normal"}),l="function"==typeof r?r(t):r;if("string"==typeof l)return{...s,fontFamily:l};if(!l)return s;let u=Object.entries(l).filter(([,t])=>null!=t);return{...s,...Object.fromEntries(u)}}(Array.isArray(i)&&i.length?i.map(String):bF,this.props.fontFamily)}getFontStack(t){let r=this.getStyleProperty("text-font"),i=this.state?.fontRow??this.state?.labelData?.[0],n=r?.evaluate(de(this.props.zoom||0),t||i?.__source?.object);return(Array.isArray(n)&&n.length?n.map(String):bF).join(",")}getFontSettings(){return this.props.glyphs?bQ:xX}getCharacterMeasurer(){let{glyphs:t}=this.props;if(t){var r;let i;return r=this.getFontStack(),i=new Map,n=>{let a=i.get(n);if(void 0===a){let o=b1(t,r,n);a=(o?.advance??0)/24,(o||t.hasGlyphs(r,n))&&i.set(n,a)}return a}}let i=this.getFont();return xw(bB(i),i.fontFamily)}getFontProps(t=this.getFont()){let{glyphs:r}=this.props;if(r){let t,i,n=this.getFontStack();return{atlasMipLevels:1,edgeGammaCapped:!1,fontSettings:bQ,fontFamily:`glyphs ${r.id} ${r.url} ${n}`,fontWeight:400,_getFontRenderer:((t=xQ.get(r))||(t=new Map,xQ.set(r,t)),(i=t.get(n))||(i=()=>({measure(t){if(void 0===t)return{advance:0,width:0,ascent:0,descent:34};let i=b1(r,n,t);return i?{advance:i.advance,width:i.width,ascent:i.top,descent:i.height-i.top}:{advance:0,width:0,ascent:0,descent:0}},draw(t){let i=b1(r,n,t);if(!i||!i.bitmap.length)return{data:new ImageData(1,1),left:0,top:0};let a=new ImageData(i.width+6,i.height+6);for(let t=0;t<i.bitmap.length;t++)a.data[4*t+3]=i.bitmap[t];return{data:a,left:3-i.left,top:3}}}),t.set(n,i)),i)}}return{fontSettings:xX,fontFamily:t.fontFamily,fontWeight:bB(t)}}getFontKey(){let{glyphs:t}=this.props;return t?`${t.id}|${t.url}|${this.getFontStack()}`:JSON.stringify(this.getFont())}getGlyphKey(){let{glyphs:t}=this.props;return t?`${t.id}|${t.url}|${this.getStyleUpdateTrigger("text-field","text-transform","text-font")}`:""}withoutRefusedLabels(t,r){return r.size?t.filter(t=>!this.getUnwrappedLabelText(t)||!r.has(this.getFontStack(t))):t}hasLabelGlyphs(t,r,i=new Set){let{glyphs:n}=this.props;if(!n||!this.getStyleProperty("text-field"))return!0;let a=new Map;for(let o of t){let t=this.getUnwrappedLabelText(o);if(t){let s=this.getFontStack(o);if(!n.retain(this.state,s)){i.add(s);continue}r.add(s),n.hasGlyphs(s,t)||a.set(s,[...a.get(s)||[],t])}}if(!a.size)return!0;let o=[];for(let[t,r]of a){let i=n.load(t,r);i&&o.push(i)}let s=this.state;return o.length&&!(s.glyphLoads&&s.glyphLoadStore===n)&&(s.glyphLoads=1,s.glyphLoadStore=n,Promise.all(o).then(()=>{s.glyphLoadStore===n&&(s.glyphLoads=0,s.glyphLoadStore=void 0,this.state===s&&this.setNeedsUpdate())})),!1}getLabel(t){if(this.getLabelSize(t)>0)return this.getLabelText(t)}getLabelText(t){let r=this.getUnwrappedLabelText(t);if(r){let n=this.state?.labelText?.labels,a=n?.get(t);if(void 0!==a)return a;if("point"===this.getSymbolPlacement()){let n=Number(this.evaluateStyleProperty("text-max-width",t)??ft("text-max-width")),a=this.getLetterSpacing(t,r),o=this.state?.labelText,{tiles:s,glyphs:l}=this.props,u=s&&l&&o?bJ(l):void 0,p=u&&xE.get(t);if(p&&o&&p.version===u&&p.font===o.key[2]&&p.text===r&&p.maxWidth===n&&p.spacing===a&&p.steps<=o.budget.steps)o.budget.steps-=p.steps,r=p.wrapped;else{var i;let s,l=o?.budget.steps,p=xg(i=r,function(t,r,i,n){if(t.length>256)return null;let a=Array.from(t),o=0;for(let t of a){let r=t.codePointAt(0);(xo.has(r)||xs.has(r)||xc(r))&&o++}if(!o)return null;if(n){let t=a.length+o*(o+1)/2;if(t>n.steps)return null;n.steps-=t}return function(t,r,i){let n=[],a=function(t,r,i){let n=0;for(let r of t)n+=i(r);let a=Math.max(1,Math.ceil(n/r));return n/a}(t,r,i),o=t.includes("\u200B"),s=0;for(let r=0;r<t.length;r++){let l=t[r].codePointAt(0);if(xa.has(l)||(s+=i(t[r])),r<t.length-1){let i=t[r+1].codePointAt(0),u=xc(l);(xo.has(l)||u||r!==t.length-2&&xs.has(i))&&n.push(xd(r+1,s,a,n,function(t,r,i){let n=0;return 10===t&&(n-=1e4),i&&(n+=150),(40===t||65288===t)&&(n+=50),(41===r||65289===r)&&(n+=50),n}(l,i,u&&o),!1))}}var l=xd(t.length,s,a,n,0,!0);let u=[];for(let t=l;t;t=t.priorBreak)u.push(t.index);return u.reverse()}(a,r,i)}(i,n,t=>(s??=this.getCharacterMeasurer())(t)+a,o?.budget));u&&o&&void 0!==l&&l>o.budget.steps&&xE.set(t,{version:u,font:o.key[2],text:r,maxWidth:n,spacing:a,steps:l-o.budget.steps,wrapped:p}),r=p}}else r=xg(r,null);n?.set(t,r)}return r||void 0}getUnwrappedLabelText(t){let r=this.getStyleProperty("text-field");if(!r)return;let i=this.evaluateStyleProperty("text-field",t),n=null==i?"":String(i),a=Array.isArray(this.props.styleLayer?.layout?.["text-field"])||r.isFeatureDependent?n.trim():wt(n,t.properties)?.trim();return a?function(t,r){"uppercase"===r?t=t.toLocaleUpperCase():"lowercase"===r&&(t=t.toLocaleLowerCase());var i=t;if(!xi.test(i))return i;let n=Array.from(i,t=>{let r=t.codePointAt(0);return{codePoint:r,type:function(t){if(!xn)for(let[t,r]of(xn=new Map,Object.entries(xe)))!function(t,r,i){let n=0;for(let a of t.split(";")){let[t,o]=a.split(",").map(t=>parseInt(t,36)),s=n+t;for(let t=s;t<s+o;t++)i.set(t,r);n=s+o}}(r,t,xn);return xn.get(t)??"U"}(r),form:null}});!function(t){let r=t.filter(t=>"T"!==t.type);for(let t=0;t<r.length;t++){var i,n,a,o,s;let l=t>0&&("D"===(i=r[t-1].type)||"L"===i||"C"===i),u=t+1<r.length&&("D"===(n=r[t+1].type)||"R"===n||"C"===n);r[t].form=(a=r[t].type,o=l,s=u,"D"===a?o&&s?3:o?1:2*!!s:"R"===a?+!!o:"L"===a?2*!!s:null)}}(n);let a=!1;for(let t of n)"T"===t.type?t.form=3*!!a:a=2===t.form||3===t.form;return(function(t){let r=[];for(let i=0;i<t.length;i++){let n=t[i];if(1604!==n.codePoint){r.push(n);continue}let a=i+1;for(;a<t.length&&"T"===t[a].type;)a++;let o=t[a],s=o&&xr[String.fromCodePoint(1604,o.codePoint)];if(!s){r.push(n);continue}let l=3===n.form||1===n.form;r.push({codePoint:s[+!!l],type:"R",form:0});for(let n=i+1;n<a;n++)r.push(t[n]);i=a}return r})(n).map(t=>String.fromCodePoint(function(t){if(null===t.form)return t.codePoint;let r=xt[t.codePoint];return r&&(r[t.form]||r[0])||t.codePoint}(t))).join("")}(a,this.evaluateStyleProperty("text-transform",t)):void 0}getLetterSpacing(t,r){let i=Number(this.evaluateStyleProperty("text-letter-spacing",t)??ft("text-letter-spacing"));return Number.isFinite(i)&&i&&!xp.test(r)?i:0}getTextJustify(t){if(wc(this.getSymbolPlacement()))return"center";let r=this.evaluateStyleProperty("text-justify",t);return"auto"===r||"left"===r||"right"===r?r:"center"}getLabelSize(t){return Number(this.evaluateStyleProperty("text-size",t)??ft("text-size"))}getCollisionLabelSize(t){let r=this.getStyleProperty("text-size");return r?.isZoomDependent?Number(r.evaluate(Math.floor(this.props.zoom||0)+1,t)??ft("text-size")):this.getLabelSize(t)}getLabelColor(t){let r=this.evaluateStyleProperty("text-color",t),i=this.evaluateStyleProperty("text-opacity",t);if(r)return dl(r,i??1);let n=this.props.textColor||[0,0,0,255];return void 0===i?n:dl(n,i)}getLabelHalo(t){let r=Number(this.evaluateStyleProperty("text-halo-width",t)??0),i=this.getLabelSize(t);if(!(r>0)||!(i>0))return null;let n=Math.max(.25,.25*Math.round(r/.25)),a=dl(this.evaluateStyleProperty("text-halo-color",t),this.evaluateStyleProperty("text-opacity",t)??1).map(Math.round);if(!(a[3]>0))return null;let o=Number(this.evaluateStyleProperty("text-halo-blur",t)??0);return{outlineColor:a,outlineWidth:function(t,r,i=xX.fontSize){return Math.round(Math.min(t,r/4)*i/r/.75*100)/100}(n,i,this.getFontSettings().fontSize),outlineBlur:function(t,r,{fontSize:i,radius:n}){return t>0&&r>0?Math.round(1.19*t*i/r/n*1e3)/1e3:0}(.25*Math.round(o/.25),i,this.getFontSettings())}}getLabelHalos(t){let r=new Map,i=t.map((t,i)=>{let n=this.getLabelHalo(t.__source?.object??t),a=n?`${n.outlineColor.join(",")}|${n.outlineWidth}|${n.outlineBlur}`:"",o=r.get(a);return o?o.count++:r.set(a,{halo:n,count:1,first:i}),a}),n=[...r].filter(([t])=>t).sort(([,t],[,r])=>r.count-t.count),a=n.slice(0,8),o=r.get("");o&&a.push(["",o]),a.sort(([,t],[,r])=>t.first-r.first);let s=new Map(a.map(([t],r)=>[t,r])),l=n.length?s.get(n[0][0]):0;return{halos:a.map(([,t])=>t.halo),rowHalos:i.map(t=>s.get(t)??l)}}getLabelSizeTextTrigger(){let t=this.getStyleProperty("text-size");if(!t?.isZoomDependent||t.isFeatureDependent)return this.getStyleUpdateTrigger("text-size");let r=Number(t.evaluate(de(this.props.zoom||0))??ft("text-size"))>0;return`${JSON.stringify(this.props.styleLayer?.layout?.["text-size"])}|${r}`}getLabelUpdateTriggers(){let t,r=(...t)=>this.getStyleUpdateTrigger(...t),{fontFamily:i}=this.props,n="function"==typeof i?`fn${void 0===(t=x7.get(i))&&(t=++we,x7.set(i,t)),t}`:JSON.stringify(i??null);return{getText:`${r("text-field","text-transform","text-max-width","text-letter-spacing","symbol-placement","text-font")}|${this.getLabelSizeTextTrigger()}|${n}`,getSize:r("text-size"),getColor:r("text-color","text-opacity"),getPlacementSlot:String(this.state?.placementSlotBase??-1),getPixelOffset:r("text-offset","text-radial-offset","text-anchor","text-variable-anchor","text-variable-anchor-offset","text-padding","text-size","text-rotation-alignment","text-rotate","symbol-placement"),getAngle:`${this.state?.bearingStep}|${r("text-keep-upright","text-rotation-alignment","text-pitch-alignment","text-rotate","symbol-placement")}`,getTextAnchor:r("text-anchor","text-variable-anchor","text-variable-anchor-offset","text-justify","symbol-placement"),getAlignmentBaseline:r("text-anchor","text-variable-anchor","text-variable-anchor-offset","symbol-placement")}}getSymbolPlacement(){let t=this.getStyleProperty("symbol-placement")?.evaluate(de(this.props.zoom||0));return"string"==typeof t?t:"point"}getLineHeight(){return Number(this.getStyleProperty("text-line-height")?.evaluate(de(this.props.zoom||0))??ft("text-line-height"))}measureLabel(t,r,i){let n=this.getLabel(t)||"",a=this.getLabelSize(t),o=this.getLetterSpacing(t,n),s=n.split("\n"),l=0;for(let t of s){let i=Array.from(t),n=0;for(let t of i)n+=r(t);n+=Math.max(0,i.length-1)*o,l=Math.max(l,n)}return[l*a,s.length*i*a]}getIconTextFit(){let t=this.getStyleProperty("icon-text-fit")?.evaluate(de(this.props.zoom||0));return"width"===t||"height"===t||"both"===t?t:"none"}getFittedIcon(t,r,i,n,a){let o=t.__source?.object??t,s=this.getLabelSize(o),[l,u]=this.measureLabel(o,n,a),[p,c]=xq[this.getRowAnchor(t)]||xq.center,[f,d]=this.getRowPixelOffset(t),h=wc(this.getSymbolPlacement())||!(s>0)?1:this.getCollisionLabelSize(o)/s,g=(-(p+.5)*l+f)*h,m=(-(c+.5)*u+d)*h,y=(this.getStyleProperty("icon-text-fit-padding")?.evaluate(de(this.props.zoom||0))??ft("icon-text-fit-padding")).map(t=>Number(t)||0),v=this.evaluateStyleProperty("icon-offset",o)||[0,0];return function(t,r,i,n,a){let o,s,l,u,p=t.width/t.pixelRatio,c=t.height/t.pixelRatio,[f,d,h,g]=n,[m,y]=a;"width"===i||"both"===i?(o=m+r.left-g,s=m+r.right+d):s=(o=m+(r.left+r.right-p)/2)+p,"height"===i||"both"===i?(l=y+r.top-f,u=y+r.bottom+h):u=(l=y+(r.top+r.bottom-c)/2)+c;let{content:v,pixelRatio:b}=t;return{left:o,top:l,right:s,bottom:u,collisionPadding:v?[v[0]/b,v[1]/b,p-v[2]/b,c-v[3]/b]:void 0}}(r.entry,{left:g,top:m,right:g+l*h,bottom:m+u*h},i,y,v)}getFittedIconParts(t,r){let{spriteAtlases:i,styleLayer:n,fontFamily:a}=this.props,o=this.getRows(),s=de(this.props.zoom||0),l=[o,this.state.labelText,i,n,a,this.getFontKey(),this.getLineGlyphWidthsRevision()(),s,...n?.layout?Object.entries(n.layout).flat():[]],u=this.state.fittedIconParts;if(u&&bb(u.key,l))return u;let p=this.getRowsWithText(),c=this.getCharacterMeasurer(),f=this.getLineHeight(),d={key:l,parts:o.map((i,n)=>{let a=t[n];if(!a||!p[n])return null;let o=i.__source?.object??i,s=Number(this.evaluateStyleProperty("icon-size",o)??1),l=this.getFittedIcon(i,a,r,c,f),u=mH(a.entry,l),d=m1(a.entry);return u.map((t,r)=>{var i;let n,o,l=(n=Math.max(t.minScale[0],s),o=Math.max(t.minScale[1],s),{left:t.em.left*n+t.px.left,top:t.em.top*o+t.px.top,right:t.em.right*n+t.px.right,bottom:t.em.bottom*o+t.px.bottom}),u=l.right-l.left,p=l.bottom-l.top,c=t.image.width/t.image.height;return{name:d?(i=a.name,`${i}\0${r}`):a.name,size:Math.max(0,p),stretch:[p>0?Math.max(0,u)/p/c:1,1],offset:[(l.left+l.right)/2,(l.top+l.bottom)/2]}})}),revision:(u?.revision??0)+1};return this.state.fittedIconParts=d,d}getTileBounds(t){if(!t)return[0,0,1,1];let r=this.getTileProps().tileBoundingBox;return r&&Number.isFinite(r.west)?[r.west,r.south,r.east,r.north]:null}getLabelAnchors(t,r=pp(this.context?.viewport),i=this.getSymbolPlacement(),n={segmentTests:2e7}){let{type:a,coordinates:o}=t.geometry,s=this.props.zoom||0;switch(a){case"Point":return[o];case"MultiPoint":return o;case"LineString":{let t=wr(o);return t?[t]:[]}case"MultiLineString":{let t=wr(o[0]);return t?[t]:[]}case"Polygon":return"point"===i?wn([o],r,s,n,this.getTileBounds(r)):[];case"MultiPolygon":return"point"===i?wn(o,r,s,n,this.getTileBounds(r)):[];default:return[]}}getLinePlacementScale(){let t=Math.floor(this.props.zoom||0),r=this.getTileProps(),i=r.tileSize||512,n=r.tileZoom??t+Math.log2(512/i),a=n-Math.log2(512/i),{tileMaxZoom:o}=r,s=null==o||!Number.isFinite(o)||n>=o?Math.max(a,t):a;return{zoom:s,tileZoom:n,tileSize:i*2**(s-a)}}getLineTextMeasurer(){if(!this.props.glyphs&&(!("u">typeof OffscreenCanvas||"u">typeof document)||this.isLineTextFontLoading()))return x4;let t=this.getCharacterMeasurer();return r=>{let i=0;for(let n of r)i+=t(n);return i}}isLineTextFontLoading(t=this.getFont()){let r="u">typeof document?document.fonts:void 0,i=bB(t),n=`${i} 16px ${t.fontFamily}`;return!(!r||r.check(n))&&(this.state&&this.state.loadingFont!==n&&(this.state.loadingFont=n,r.load(n).then(()=>{!function(t,r){let i=`${t} 64px ${r}`,n=xm.get(i);xm.delete(i),xb.delete(i);let a=n&&!xv.has(n)&&xy.get(n);if(a){let i=xw(t,r),n=!1;for(let[t,r]of a)if(i(t)!==r){n=!0;break}if(!n)return}xx.set(i,(xx.get(i)??0)+1)}(i,t.fontFamily),this.state?.loadingFont===n&&this.setNeedsUpdate()},()=>{})),!0)}getLineLabelPlacements(t,r,i,n={steps:1e6},a=this.getLinePlacementContext()){let{type:o,coordinates:s}=t.geometry,l="LineString"===o?[s]:"MultiLineString"===o?s:[];if(!l.length||!(n.steps>0))return[];let{zoom:u,tileZoom:p,tileSize:c}=this.getLinePlacementScale(),f=(r,i=u)=>Number(this.getStyleProperty(r)?.evaluate(i,t)??ft(r)),d=f("text-size",18),h=d>0?d:f("text-size"),g=this.getLabelText(t),m=this.props.spriteAtlases?.length?this.getIcon(t):null,y={steps:Math.min(1e5,n.steps)},v=y.steps;y.steps-=g?.length||0;let b=g&&!xp.test(g)?f("text-letter-spacing"):0,x=g&&y.steps>0?(a.measureText(g)+(Array.from(g).length-1)*(Number.isFinite(b)?b:0))*h:0,w=m?m.entry.width/m.entry.pixelRatio*f("icon-size"):0,_=f("symbol-spacing"),S={placement:"line-center"===i?"line-center":"line",spacing:_,maxAngle:f("text-max-angle"),textSize:h,hasText:!!g,labelLength:Math.max(x,w)},P=r?c*2**p:c,L=this.getTileBounds(r),T="line"===S.placement?L:null,M="line"===S.placement&&g?_/2:0,A=l.flatMap(t=>!Array.isArray(t)||t.length<2||y.steps<=0?[]:(T?function(t,r){let[i,n,a,o]=r,s=[],l=null;for(let u=0;u<t.length-1;u++){let[p,c]=t[u],[f,d]=t[u+1],h=f-p,g=d-c,m=0,y=1,v=!0,b=-1,x=-1;if([[-h,p-i],[h,a-p],[-g,c-n],[g,o-c]].forEach(([t,r],i)=>{0===t?v=v&&r>=0:t<0&&r/t>m?(m=r/t,b=i):t>0&&r/t<y&&(y=r/t,x=i)}),!v||m>y){l=null;continue}let w=xC([p+h*m,c+g*m],b,r),_=xC([p+h*y,c+g*y],x,r);(!l||m>0)&&(l=[w],s.push(l)),l.push(_),y<1&&(l=null)}return s.filter(t=>t.length>1)}(t,T):[t]).flatMap(t=>{if(y.steps<=0)return[];let i=t.map(t=>{let[i,n]=r?wo(t):t;return[i*P,n*P]}),n=!!L&&!function([t,r],[i,n,a,o]){return t>i&&t<a&&r>n&&r<o}(t[0],L),o=null;return(function(t,r){let{labelLength:i,textSize:n}=r;if(!Array.isArray(t)||t.length<2||!t.every(xz)||![r.spacing,r.maxAngle,i,n].every(Number.isFinite)||!(i>0))return[];let a=r.budget||{steps:1e5};if("line-center"===r.placement){let n=xP(t)/2,o=xM(r),s=0;for(let l=0;l<t.length-1;l++){let u=x_(t[l],t[l+1]);if(--a.steps<0)break;if(s+u>n){let p=(n-s)/u,c={point:xT(t[l],t[l+1],p),segment:l},f=r.maxAngle*Math.PI/180;return!o||xL(t,c,i,o,f,a)?[{segment:l,t:p,angle:180*xS(t[l],t[l+1])/Math.PI}]:[]}s+=u}return[]}let o=Math.max(1,r.spacing);return o-i<o/4&&(o=i+o/4),o=Math.max(o,i+16),function t(r,i,n,a,o,s){let{labelLength:l,isContinued:u}=a,p=xM(a),c=a.maxAngle*Math.PI/180,f=xP(r),d=[],h=0,g=i-n;for(let t=0;t<r.length-1;t++){let i=r[t],a=r[t+1],o=x_(i,a);if(--s.steps<0)return d;for(;o>0&&g+n<h+o;){if(--s.steps<0)return d;let u=((g+=n)-h)/o;g-l/2>=0&&g+l/2<=f&&(!p||xL(r,{point:xT(i,a,u),segment:t},l,p,c,s))&&d.push({segment:t,t:u,angle:180*xS(i,a)/Math.PI})}h+=o}return o||0!==d.length||u?d:t(r,h/2,n,a,!0,s)}(t,r.isContinued?o/2%o:(i/2+2*n)%o,o,r,!1,a)})(i,{...S,isContinued:n,budget:y}).map(({segment:t,t:n,angle:a})=>{let[s,l]=[i[t],i[t+1]],p=[s[0]+(l[0]-s[0])*n,s[1]+(l[1]-s[1])*n];return{position:r?ws([p[0]/P,p[1]/P]):[p[0]/P,p[1]/P],angle:a,pixel:p,line:{points:o||=Float64Array.from(i.flat()),segment:t,t:n,zoom:u}}}).filter(({position:t})=>!L||wa(t,L)).filter(({pixel:t})=>!M||!function(t,r,[i,n],a){if(!(a>0)||!Number.isFinite(i/a)||!Number.isFinite(n/a))return!1;let o=Math.floor(i/a),s=Math.floor(n/a);for(let l=-1;l<=1;l++)for(let u=-1;u<=1;u++)for(let[p,c]of t.get(`${o+l},${s+u},${r}`)||[])if(Math.hypot(p-i,c-n)<a)return!0;let l=`${o},${s},${r}`,u=t.get(l);return u?u.push([i,n]):t.set(l,[[i,n]]),!1}(a.placed,g,t,M)).map(({position:t,angle:r,line:i})=>({position:t,angle:r,line:i}))}));return n.steps-=v-Math.max(0,y.steps),A}getLinePlacementContext(){return{measureText:this.getLineTextMeasurer(),placed:new Map}}getMergedLines(t){let r=t.map(t=>{let{type:r,coordinates:i}=t.geometry||{},n="LineString"===r?i:"MultiLineString"===r?i?.[0]:null;return n?{text:this.getLabelText(t),line:n}:{text:null,line:[]}});return(function(t){let r=[],i=t.map(({line:t})=>t),n=new Map,a=new Map,o=(t,[r,i])=>`${r},${i},${t}`;for(let s of(t.forEach(({text:t,line:s},l)=>{if(!t||!Array.isArray(s)||0===s.length)return;let u=o(t,s[0]),p=o(t,s[s.length-1]),c={line:s,next:null},f=a.get(u),d=n.get(p);if(void 0!==f&&void 0!==d&&f!==d){var h;let s=r[f],g=r[d];s.last.next=c,c.next=g.first,s.last=g.last,a.delete(u),n.delete(p),a.set(o(t,(h=g.last.line)[h.length-1]),f),r[d]=null,i[l]=null,i[g.owner]=null}else if(void 0!==f){let t=r[f];t.last.next=c,t.last=c,a.delete(u),a.set(p,f),i[l]=null}else if(void 0!==d){let t=r[d];c.next=t.first,t.first=c,n.delete(p),n.set(u,d),i[l]=null}else{let t=r.push({first:c,last:c,owner:l})-1;n.set(u,t),a.set(p,t)}}),r))if(s&&s.first.next){let t=s.first.line.slice();for(let r=s.first.next;r;r=r.next)for(let i=1;i<r.line.length;i++)t.push(r.line[i]);i[s.owner]=t}return i})(r).map((i,n)=>{if(null===i)return null;let a=t[n];if(i===r[n].line)return;let{type:o,coordinates:s}=a.geometry;return{...a,geometry:{...a.geometry,coordinates:"MultiLineString"===o?[i,...s.slice(1)]:i}}})}getLabelData(t,r){let i=this.getSymbolPlacement(),n={segmentTests:2e7},a={steps:1e6},o=wc(i)?this.getLinePlacementContext():void 0,s="line"===i?this.getMergedLines(t):null,l=t.flatMap((t,l)=>{let u;return wc(i)&&("LineString"===(u=t.geometry?.type)||"MultiLineString"===u)?s?.[l]===null?[]:this.getLineLabelPlacements(s?.[l]||t,r,i,a,o).map(r=>this.getSubLayerRow(r,t,l)):this.getLabelAnchors(t,r,i,n).flatMap(r=>{let n=this.getTextAnchors(t,i)?.length??0;return n<2?[this.getSubLayerRow({position:r},t,l)]:Array.from({length:n},(i,a)=>this.getSubLayerRow({position:r,textAnchorIndex:a,textAnchorCount:n},t,l))})}),u=this.context?.viewport;return pu(u)?l.filter(t=>(function(t,r){try{let i=t.unprojectPosition(t.projectPosition([r[0],r[1],0])),n=Math.abs(i[0]-r[0])%360;return 1e-5>=Math.min(n,360-n)&&1e-5>=Math.abs(i[1]-r[1])}catch{return!1}})(u,t.position)):l}getAnchorKey(t){let r=this.getSymbolPlacement();return JSON.stringify([r,t,t&&"point"===r?Math.floor(this.props.zoom||0):null,pu(this.context?.viewport)?this.context.viewport.crs?.signature:null,this.getTileBounds(t),wc(r)?null:this.getStyleUpdateTrigger("text-variable-anchor","text-variable-anchor-offset"),wc(r)?[this.getLinePlacementScale(),this.getStyleUpdateTrigger("text-field","text-transform","icon-image"),(this.props.spriteAtlases||[]).map(t=>t.id),this.getStyleUpdateTrigger("text-size","icon-size","symbol-spacing","text-max-angle","text-letter-spacing"),...this.getStyleProperty("text-field")?this.props.glyphs?[this.getFontKey()]:[this.getFont(),this.isLineTextFontLoading()]:[]]:null])}getBearingStep(t=this.context?.viewport){return!t||pl(t)?0:5*Math.round((t.bearing||0)/5)}shouldUpdateState(t){return super.shouldUpdateState(t)||t.changeFlags.viewportChanged&&(pv(t.context.viewport)!==!!this.state.firstPersonText||this.turnsWithLines()&&this.getBearingStep(t.context.viewport)!==this.state.bearingStep||this.needsRowArea(t.context.viewport))}getNextRowArea(){let t=this.context?.viewport,r=this.getViewCount(),i=wl(t,800,r),n=this.state.rowArea;if(!i||!n)return i;let a=wl(t,480,r),o=wl(t,1600,r);if(!a||!o||wp(n,a))return i;let s=i[0]+i[2]-n[0]-n[2],l=i[1]+i[3]-n[1]-n[3],u=[...i];return s>0&&(u[2]=o[2]),s<0&&(u[0]=o[0]),l>0&&(u[3]=o[3]),l<0&&(u[1]=o[1]),u}hasPixelSizedLabels(){return(this.props.labelSizeUnits??"pixels")==="pixels"}getViewCount(){return this.context?.deck?.getViewports().length??1}needsRowArea(t=this.context?.viewport){if(!this.props.tiles||!this.props.visible||void 0===this.state.rowArea)return!1;let r=this.state.rowArea,i=this.getViewCount(),n=this.hasPixelSizedLabels()&&!!wl(t,800,i);if(!r||!n)return!!r!==n;let a=wl(t,480,i),o=wl(t,1600,i);return!a||!wp(r,a)||!!(o&&(r[2]-r[0]>o[2]-o[0]||r[3]-r[1]>o[3]-o[1]))}turnsWithLines(){let t=this.getSymbolPlacement();if(!wc(t))return!1;let r=de(this.props.zoom||0),i=i=>x8(this.getStyleProperty(i)?.evaluate(r),t);return!!this.getStyleProperty("text-field")&&i("text-rotation-alignment")||!!this.getStyleProperty("icon-image")&&!!this.props.spriteAtlases?.length&&i("icon-rotation-alignment")}usesMercatorLineBillboard(t=this.context?.viewport){return!1!==this.props.billboard&&pv(t)&&this.getStyleProperty("text-pitch-alignment")?.evaluate(de(this.props.zoom||0))==="viewport"}getLineLabelProps(){let t=this.getSymbolPlacement(),r=de(this.props.zoom||0),i=this.getStyleProperty("text-rotation-alignment")?.evaluate(r);if(!wc(t)||!x8(i,t))return{};let n=this.getBearingStep();this.state.bearingStep=n;let a=(this.getStyleProperty("text-keep-upright")?.evaluate(de(this.props.zoom||0))??ft("text-keep-upright"))!==!1,o=this.context?.viewport,s=pl(o),l=pu(o)?t=>py(o,t.position,t.angle??0):t=>t.angle??0;return{billboard:s?this.props.billboard:this.usesMercatorLineBillboard(o),getAngle:t=>xA(l(t),n,a)}}getPointTextAlignment(t=this.context?.viewport){var r,i;let n,a=this.getSymbolPlacement();if(wc(a)||!this.props.billboard)return"billboard";let o=de(this.props.zoom||0),{rotation:s,pitch:l}=(r=this.getStyleProperty("text-rotation-alignment")?.evaluate(o),i=this.getStyleProperty("text-pitch-alignment")?.evaluate(o),{rotation:n=x8(r,a)?"map":"viewport",pitch:"map"===i||"viewport"===i?i:n});return"map"!==s?"billboard":"map"!==l||pl(t)?"turned-billboard":"map-plane"}getPointTextAlignmentProps(){switch(this.getPointTextAlignment()){case"map-plane":return{props:{billboard:!1},extensions:[]};case"turned-billboard":return{props:{billboard:!0,getAngle:0},extensions:[pl(this.context?.viewport)?xH.free:xV.free]};default:return{props:{},extensions:[]}}}curvesLineText(t=this.context?.viewport){if(!t||pp(t)||this.usesMercatorLineBillboard(t)||"pixels"!==this.props.labelSizeUnits||!this.getStyleProperty("text-field"))return!1;let r=this.getSymbolPlacement(),i=this.getStyleProperty("text-rotation-alignment")?.evaluate(de(this.props.zoom||0));return wc(r)&&x8(i,r)}getGlyphZoom(t=this.context?.viewport){return Math.floor(128*(t?.zoom||0))/128}getLineGlyphStyleKey(){return`${this.getLineGlyphStyleTrigger()}|${this.getLineGlyphWidthsRevision()()}`}getLineGlyphStyleTrigger(){let t=this.getLabelUpdateTriggers();return`${t.getText}|${t.getSize}|${t.getPixelOffset}|${t.getTextAnchor}|${this.getStyleUpdateTrigger("text-keep-upright")}`}getLineGlyphWidthsRevision(){if(this.props.glyphs)return()=>0;let t=this.getFont(),r=bB(t);return()=>{var i;return i=t.fontFamily,xx.get(`${r} 64px ${i}`)??0}}getLineGlyphProps(){if(!this.curvesLineText())return{getLineGlyphs:null,getLineGlyphKey:null,trigger:"straight"};let t=this.getLineGlyphStyleTrigger(),r=this.getLineGlyphWidthsRevision();return{getLineGlyphs:(i,n)=>this.getLineGlyphs(i,n,this.getBearingStep(n),`${t}|${r()}`)?.glyphs??null,getLineGlyphKey:t=>`${this.getGlyphZoom(t)}|${this.getBearingStep(t)}|${r()}`,trigger:t}}getLineGlyphs(t,r,i,n){let{line:a}=t;if(!a)return null;let o=this.getGlyphZoom(r),s=`${o}|${n}`;this.state.lineGlyphs||(this.state.lineGlyphs=new Map);let l=this.state.lineGlyphs,u=String(r?.id??""),p=l.get(u);!p&&(p=new WeakMap,l.set(u,p),l.size>4&&l.delete(l.keys().next().value));let c=p.get(t);if(c&&c.key===s)x2.cacheHits++;else{x2.rows++;let r=t.__source?.object??t,i=this.getLabel(r);c={key:s,placements:i&&!i.includes("\n")?this.placeRowGlyphs(t,a,r,i,o):null},p.set(t,c)}let{placements:f}=c;return f?f.unturned.path&&f.turned&&(f.count>1?function(t,r){let{glyphs:i}=t,n=i.length/3,a=i[(n-1)*3]-i[0],o=i[(n-1)*3+1]-i[1],s=r*Math.PI/180;return a*Math.cos(s)+o*Math.sin(s)<0}(f.layout,i):xA(t.angle??0,i,!0)!==(t.angle??0))?f.turned:f.unturned:null}placeRowGlyphs(t,r,i,n,a){let o=Array.from(n),s=o.length,l=this.getLabelSize(i),u=this.getLetterSpacing(i,n)*l,p=this.getCharacterMeasurer(),c=o.map(t=>p(t)*l),f=c.reduce((t,r)=>t+r,0)+Math.max(0,s-1)*u,[d]=xq[String(this.evaluateStyleProperty("text-anchor",i))]||xq.center,h=new Float64Array(s),g=-(d+.5)*f;for(let t=0;t<s;t++)h[t]=g+c[t]/2,g+=c[t]+u;let[m,y]=this.getLabelPixelOffset(i),v={offsets:h,lineOffsetX:m,lineOffsetY:y,scale:2**(a-r.zoom)},b={glyphs:new Float32Array(4*s),path:null};for(let t=0;t<s;t++)b.glyphs[4*t+3]=-1;let x=b3(r,{...v,flip:!1});if(!x)return{count:s,layout:null,unturned:b,turned:null};let w=(this.getStyleProperty("text-keep-upright")?.evaluate(de(this.props.zoom||0))??ft("text-keep-upright"))!==!1,_=w?b3(r,{...v,flip:!0}):null,S=t=>{if(!t)return{glyphs:b.glyphs,path:x.path};let r=new Float32Array(4*s);for(let i=0;i<s;i++)r[4*i]=t.glyphs[3*i],r[4*i+1]=t.glyphs[3*i+1],r[4*i+2]=t.glyphs[3*i+2],r[4*i+3]=1;return{glyphs:r,path:x.path}};return{count:s,layout:x,unturned:S(x),turned:w?S(_):null}}getLineAngleExtensions(t,r,i=!0){let n=pl(this.context?.viewport)&&this.props.billboard,a="text-keep-upright"===r&&this.usesMercatorLineBillboard();if(!t||!(n||a))return[];let o=(this.getStyleProperty(r)?.evaluate(de(this.props.zoom||0))??ft(r))===!0;return a?[o?xV.upright:xV.free]:o&&i?["text-keep-upright"===r?xH.uprightText:xH.upright]:[xH.free]}getIconAngleProps(){let t=this.getSymbolPlacement(),r=de(this.props.zoom||0),i=x8(this.getStyleProperty("icon-rotation-alignment")?.evaluate(r),t),n=wc(t)&&i,a=this.getStyleProperty("icon-rotate"),o=pl(this.context?.viewport),s=i?{billboard:!!o&&this.props.billboard}:{},l=this.getLineAngleExtensions(n,"icon-keep-upright",!a);if(!n&&!a)return{props:s,getAngle:null,extensions:l};let u=this.getBearingStep();n&&(this.state.bearingStep=u);let p=(this.getStyleProperty("icon-keep-upright")?.evaluate(r)??ft("icon-keep-upright"))===!0,c=this.context?.viewport,f=pu(c)?t=>py(c,t.position,t.angle??0):t=>t.angle??0,d=t=>a?Number(this.evaluateStyleProperty("icon-rotate",t.__source?.object??t)??0):0;return{props:s,getAngle:t=>(n?xA(f(t),u,p):0)-d(t),extensions:l}}getTextRotateAngle(){return!this.getStyleProperty("text-rotate")||wc(this.getSymbolPlacement())?null:t=>-(Number(this.evaluateStyleProperty("text-rotate",t.__source?.object??t)??0)||0)}finalizeState(t){super.finalizeState(t),this.state&&(this.state.loadingFont=void 0,this.state.iconTextures?.releaseAll(),this.props.glyphs?.release(this.state),this.state.placementHandle&&this.state.placement?.unregister(this.state.placementHandle),v$(this.state.sharedPlacementKey),this.state.sharedPlacementKey=null,this.state.sharedPlacement=null)}updateState({oldProps:t,changeFlags:r}){t?.glyphs&&t.glyphs!==this.props.glyphs&&t.glyphs.release(this.state);let{data:i,tiles:n}=this.props;if(!i&&!n)return;let a=pp(this.context?.viewport),o=this.getLabelUpdateTriggers().getText;o!==this.state.labelText?.key[0]&&this.setState({labelText:void 0}),n?this.updateTileRows(n,a):i&&this.updateDataRows(i,a,!!r.dataChanged);let s=[this.state.labelData,this.getStyleUpdateTrigger("text-halo-color","text-halo-width","text-halo-blur","text-opacity","text-size")];(s[0]!==this.state.haloKey?.[0]||s[1]!==this.state.haloKey?.[1])&&this.setState({halos:this.getLabelHalos(this.state.labelData||[]),haloKey:s}),this.turnsWithLines()&&(this.state.bearingStep=this.getBearingStep());let l=this.getFontKey(),u=[o,this.state.labelData,l],[p,c,f]=this.state.labelText?.key||[];if(u[0]!==p||u[1]!==c||u[2]!==f){let t=n?Math.max(n.length,1):1,r=n&&u[0]===p&&u[2]===f&&this.state.labelText?this.state.labelText.labels:new WeakMap;this.setState({labelText:{key:u,budget:{steps:2e6*t},labels:r}})}this.updatePlacement()}updateDataRows(t,r,i){let n=this.getAnchorKey(r),a=this.getGlyphKey(),{refusedGeneration:o}=this.state,s=i||n!==this.state.anchorKey||void 0!==o&&o!==this.props.glyphs?.generation;if(s||a!==this.state.glyphKey){let i=Array.isArray(t)?t:t.features||[],l=new Set,u=new Set,p=this.hasLabelGlyphs(i,l,u);if(this.state.refusedGeneration=u.size?this.props.glyphs?.generation:void 0,this.retainGlyphs(l,u.size>0),!p)return void this.setState({labelData:[],anchorKey:void 0,glyphKey:void 0});if(s||u.size||void 0!==o){let t=this.getLabelData(this.withoutRefusedLabels(i,u),r);this.setState({labelData:t,anchorKey:n,glyphKey:a})}else this.setState({glyphKey:a})}}updateTileRows(t,r){let i=this.state.tileRows||new Map,n=this.needsRowArea(),a=t!==this.state.rowTiles||n,o=new Map,s=new Set,l=!1,u=this.props.glyphs?.generation,p=this.getSymbolPlacement(),c=this.props.spriteAtlases?.length===1&&this.getStyleProperty("icon-image")&&(wc(p)&&!this.getStyleProperty("text-field")||"point"===p&&!this.getStyleProperty("text-variable-anchor")&&!this.getStyleProperty("text-variable-anchor-offset")&&"none"===this.getIconTextFit())?this.props.spriteAtlases[0]:void 0,f=this.context?.viewport,d=wc(p)&&!this.getStyleProperty("icon-image")&&!!this.getStyleProperty("text-field")&&!this.getStyleProperty("text-font")?.isFeatureDependent&&this.props.styleLayer?.layout?.["text-field"]?.[0]!=="format"&&!pl(f)&&!pv(f),h=d?this.getLineGlyphWidthsRevision()():0,g=d&&this.props.glyphs?bJ(this.props.glyphs,this.getFontStack()):void 0,m=t.map(t=>{let{x:n,y:f,z:m}=t.index,y=xF(n,f,m);this.placingTile=t;try{var v,b,x,w;let _=this.getAnchorKey(r),S=d?JSON.stringify([_,h]):_,P=this.getGlyphKey(),L=i.get(y);if(L&&L.features===t.features&&L.labelBlock?.atlas===c&&L.labelBlock?.metricVersion===g&&(!L.labelBlock||L.glyphKey===P)&&L.anchorKey===S&&L.tile===t.tile&&(void 0===L.refusedGeneration||L.refusedGeneration===u)){if(l||=void 0!==L.refusedGeneration,L.glyphKey===P)return o.set(y,L),L.rows;a=!0;let r=new Set,i=new Set;if(!this.hasLabelGlyphs(t.features,r,i))return r.forEach(t=>s.add(t)),o.set(y,L),[];if(!i.size&&void 0===L.refusedGeneration){let t={...L,glyphKey:P,fontStacks:r,refusedGeneration:void 0};return o.set(y,t),t.rows}}a=!0;let T=new Set,M=new Set;if(!this.hasLabelGlyphs(t.features,T,M)){if(T.forEach(t=>s.add(t)),L)return o.set(y,L),L.glyphKey===P&&L.labelBlock?.metricVersion===g?L.rows:[];return[]}let A=(c||d)&&!M.size,z=A?JSON.stringify([y,S,P]):"",C=A?xO.get(t.features):void 0,k=C?.get(this.id);C&&k&&(C.delete(this.id),C.set(this.id,k));let O=k?.[0]?.metricVersion===g&&k||[],E=O.findIndex(t=>t.key===z&&t.atlas===c),I=O[E];E>0&&(O.splice(E,1),O.unshift(I));let F=I?I.anchors.map(({row:r,index:i})=>this.getSubLayerRow({...r},t.features[i],i)):this.getLabelData(this.withoutRefusedLabels(t.features,M),r);if(!I&&!r){let t=2**m;F=F.filter(t=>wa(t.position,xI)).map(r=>{let i=[(n+r.position[0])/t,(f+r.position[1])/t];return{...r,position:ws(i),world:i}})}if(A&&!I){let r=F.map(({__source:t,...r})=>({row:r,index:t.index}));I={key:z,atlas:c,anchors:r,metricVersion:g};let i=C||new Map;if(i.set(this.id,[I,...O.slice(0,(d?5:4)-1)]),i.size>16){let t=i.keys().next();t.done||i.delete(t.value)}C||xO.set(t.features,i)}if(L&&L.placement===p&&L.features===t.features&&L.tile===t.tile&&L.glyphKey===P&&L.labelBlock?.metricVersion===g&&L.labelBlock?.atlas===c&&void 0===L.refusedGeneration&&!M.size&&(v=L.rows,b=F,v.length===b.length&&b.every((t,r)=>{let i=v[r];return i.__source?.object===t.__source?.object&&i.__source?.index===t.__source?.index&&i.textAnchorIndex===t.textAnchorIndex&&i.textAnchorCount===t.textAnchorCount&&Object.is(i.angle,t.angle)&&xk(i.position,t.position)&&xk(i.world,t.world)&&xk(i.pixel,t.pixel)&&i.line?.zoom===t.line?.zoom&&i.line?.segment===t.line?.segment&&Object.is(i.line?.t,t.line?.t)&&xk(i.line?.points,t.line?.points)}))&&(F=L.rows),I&&(d||"point"===p))for(let t=0;t<F.length;t++)x=F[t],w=I.anchors[t],bi.set(x,w);if(t.tile)for(let r of F)r.__tile=t.tile;let R={labelBlock:I,features:t.features,anchorKey:S,placement:p,glyphKey:P,tile:t.tile,rows:F,fontStacks:T,refusedGeneration:M.size?u:void 0};return l||=M.size>0,o.set(y,R),F}finally{this.placingTile=null}}),y=0;for(let[r,n]of i){if(y>=t.length)break;!o.has(r)&&(o.set(r,n),y++)}for(let t of o.values())t.fontStacks.forEach(t=>s.add(t));if(this.retainGlyphs(s,l),a){var v;let i,a,s,l,u,p=(i=new Set(t.map(({index:{x:t,y:r,z:i}})=>xF(t,r,i))),a=Math.max(...t.map(t=>t.index.z)),s=[],t.forEach((t,r)=>{let n=m[r],{z:o}=t.index;if(o>=a)return void s.push(...n);for(let t of n){let[r,n]=t.world??wo(t.position),l=!1;for(let t=o+1;t<=a&&!l;t++){let a=2**t;l=i.has(xF(Math.floor(r*a),Math.floor(n*a),t))}l||s.push(t)}}),s);r&&pu(this.context?.viewport)&&(v=p,l=new Set(t.map(({index:{x:t,y:r,z:i}})=>xF(t,r,i))),u=[...new Set(t.map(t=>t.index.z))],p=v.filter(t=>{let[r,i]=wo(t.position);return u.some(t=>{let n=2**t,a=Math.floor(r*n);return l.has(xF((a%n+n)%n,Math.floor(i*n),t))})}));let c=p[0],f=r||!this.hasPixelSizedLabels()?null:n||void 0===this.state.rowArea?this.getNextRowArea():this.state.rowArea;f&&(p=p.filter(t=>{let[r,i]=t.world??wo(t.position);return r>=f[0]&&r<=f[2]&&i>=f[1]&&i<=f[3]}));let d=this.state.labelData,h=bb(d,p)?d:p;this.setState({labelData:h,tileRows:o,rowTiles:t,rowArea:f,fontRow:c,anchorKey:void 0})}}retainGlyphs(t,r){let{glyphs:i}=this.props;if(!i)return;let n=this.state;i.onRetainedFreed(n,r?()=>{Promise.resolve().then(()=>{this.state===n&&this.props.glyphs===i&&this.setNeedsUpdate()})}:null),i.retainOnly(n,t)}getLabelPlacement(){if(this.props.labelPlacement)return v$(this.state.sharedPlacementKey),this.state.sharedPlacementKey=null,this.state.sharedPlacement=null,this.props.labelPlacement;if(!this.state.sharedPlacementKey){let t=vN(this);this.state.sharedPlacementKey=t,this.state.sharedPlacement=vj(t)}return this.state.sharedPlacement}updatePlacement(){let t=this.getLabelPlacement(),r=this.state.placementHandle;r||(r={layer:this,getPlacementOrder:()=>r.layer.getPlacementOrder(),getPlacementRevision:()=>r.layer.getPlacementRevision(),getPlacementSlotRevision:()=>r.layer.getPlacementSlotRevision(),getPlacementSlotCount:()=>r.layer.getPlacementSlotCount(),isDrawnIn:t=>r.layer.isDrawnIn(t),getPlacementSymbols:(t,i,n)=>r.layer.getPlacementSymbols(t,i,n),setNeedsRedraw:()=>r.layer.setNeedsRedraw(),getPlacementRoot:()=>r.layer.getPlacementRoot()},this.state.placementHandle=r),r.layer=this,this.state.placement&&this.state.placement!==t&&this.state.placement.unregister(r),this.state.placement=t,this.state.placementSlotBase=t.register(r),this.state.placementRevision=(this.state.placementRevision||0)+1,this.state.labelData!==this.state.placementSlotRows&&(this.state.placementSlotRows=this.state.labelData,this.state.placementSlotRevision=(this.state.placementSlotRevision||0)+1)}getPlacementProps(t){return{labelPlacement:this.state.placement||null,placementPart:t,getPlacementSlot:this.getPlacementSlotAccessor()}}getSymbolTranslate(t){let r=this.getStyleProperty(`${t}-translate`);if(!r)return null;let i=de(this.props.zoom||0),n=`${t}-translate-anchor`,a=r.evaluate(i),o=this.getStyleProperty(n)?.evaluate(i);return{fillTranslate:[Number(a?.[0])||0,Number(a?.[1])||0],fillTranslateAnchor:(o??ft(n))==="viewport"?"viewport":"map"}}getSymbolTranslateProps(t){let r=this.getSymbolTranslate(t);return r?{extensions:[x$],props:r}:{extensions:[],props:{}}}getPlacementSlotAccessor(){let t=this.state.placementSlotBase??-1;if(t<0)return -1;let r=this.getRows(),i=this.state.placementSlots;if(i?.rows!==r||i.base!==t){let i=new Map;r.forEach((r,n)=>i.set(r,t+n)),this.state.placementSlots={rows:r,base:t,accessor:t=>i.get(t)??-1}}return this.state.placementSlots.accessor}getPlacementOrder(){return this.props.collisionPriorityRange?.[0]??0}getPlacementRevision(){return this.state.placementRevision||0}getPlacementSlotRevision(){return this.state.placementSlotRevision||0}getPlacementSlotCount(){return this.getRows().length}isDrawnIn(t){if(!this.props.visible)return!1;let r={layer:this,viewport:t,isPicking:!1,renderPass:"screen"};for(let t=this.parent;t;t=t.parent){if(!t.props.visible||!t.filterSubLayer(r))return!1;r.layer=t}let i=this.context?.deck?.props?.layerFilter;return"function"!=typeof i||!!i(r)}getPlacementRoot(){let t=this.context?.layerManager;if(!t?.getLayers)return null;let r=this;for(;r.parent;)r=r.parent;return{root:r,layers:t.getLayers()}}getPlacementGeometry(){let{config:t,spriteAtlases:r,styleLayer:i,fontFamily:n}=this.props,a=this.state.labelData;if(!t.labels||!a?.length)return null;let o=de(this.props.zoom||0),s=this.getLineGlyphWidthsRevision()(),l=this.getFontKey(),u=i?.layout?Object.entries(i.layout).flat():[],p=[r,i,n,l,s,o,...u],c=[a,this.state.labelText,...p],f=this.state.placementGeometry;if(f&&bb(f.key,c))return f;let d=[this.state.labelText?.key[0],this.state.labelText?.key[2],...p],h=this.state.placementRowBoxes;h&&bb(h.key,d)||(h={key:d,boxes:new WeakMap},this.state.placementRowBoxes=h);let g=t=>this.getStyleProperty(t)?.evaluate(o)??ft(t),m=!!this.getStyleProperty("text-field"),y=!!this.getStyleProperty("icon-image")&&(null===r||!!r?.length),v={textOverlap:xN(g("text-overlap"),g("text-allow-overlap")),iconOverlap:xN(g("icon-overlap"),g("icon-allow-overlap")),textIgnorePlacement:!!g("text-ignore-placement"),iconIgnorePlacement:!!g("icon-ignore-placement"),textOptional:!!g("text-optional"),iconOptional:!!g("icon-optional"),hasTextData:m,hasIconData:y},b=a.length,x=m?this.getRowsWithText():null,w=y?this.getRowIcons():null,_=this.getCharacterMeasurer(),S=this.getLineHeight(),P=wc(this.getSymbolPlacement()),L=y&&m?this.getIconTextFit():"none",T=new Float64Array(4*b).fill(NaN),M=new Float64Array(2*b),A=new Float64Array(4*b).fill(NaN),z=w&&"none"===L&&!["icon-size","icon-padding","icon-anchor","icon-offset"].some(t=>this.getStyleProperty(t)?.isFeatureDependent)?new Map:null,C=this.getStyleProperty("symbol-sort-key")?new Float64Array(b):null,k=this.getTextPadding(),O=this.getTextRotateAngle();for(let t=0;t<b;t++){let r=a[t],i=b-1-t,n=r.__source?.object??r;C&&(C[t]=Number(this.evaluateStyleProperty("symbol-sort-key",n))||0);let o=h.boxes.get(r);if(o){T.set(o.subarray(0,4),4*t),A.set(o.subarray(4,8),4*t),M.set(o.subarray(8,10),2*t);continue}if(x?.[i]){let i=this.getLabelSize(n),[a,o]=this.measureLabel(n,_,S),[s,l]=xq[this.getRowAnchor(r)]||xq.center,[u,p]=this.getRowPixelOffset(r),c=P||!(i>0)?1:this.getCollisionLabelSize(n)/i,f=this.getRowTextAnchor(r)?2*k:0,d=[(-(s+.5)*a+u+s*f)*c-s*f,(-(l+.5)*o+p+l*f)*c-l*f,a*c,o*c],h=O?O(r):0;if(h){let[t,r,i,n]=xB([d[0]-k,d[1]-k,d[0]+d[2]+k,d[1]+d[3]+k],h);d.splice(0,4,t+k,r+k,i-t-2*k,n-r-2*k)}T.set(d,4*t),M.set([u,p],2*t)}let s=w?.[i],l=s?z?.get(s.entry):void 0;if(void 0!==l)A.copyWithin(4*t,4*l,4*l+4);else if(s){z?.set(s.entry,t);let a=Number(this.evaluateStyleProperty("icon-size",n)??1),o=(this.evaluateStyleProperty("icon-padding",n)??ft("icon-padding")).map(t=>Math.max(0,Number(t))||0),l="none"!==L&&x?.[i]?this.getFittedIcon(r,s,L,_,S):null;if(l)A.set(function(t,r,i,n){let a=mG(t)?mB(t,r):r,[o,s,l,u]=n,[p,c,f,d]=r.collisionPadding||[0,0,0,0];return[a.left*i-u-p*i,a.top*i-o-c*i,a.right*i+s+f*i,a.bottom*i+l+d*i]}(s.entry,l,a,o),4*t);else{let r=s.entry.width/s.entry.pixelRatio*a,i=s.entry.height/s.entry.pixelRatio*a,[l,u]=this.getIconPixelOffset(n),[p,c,f,d]=o;A.set([l-r/2-d,u-i/2-p,l+r/2+c,u+i/2+f],4*t)}}let u=new Float64Array(10);u.set(T.subarray(4*t,4*t+4),0),u.set(A.subarray(4*t,4*t+4),4),u.set(M.subarray(2*t,2*t+2),8),h.boxes.set(r,u)}let E=[];for(let t=0;t<b;t++)a[t].textAnchorIndex||E.push(t);let I=a.map(t=>t.__tile);E.sort((t,r)=>{var i,n;let a,o;return(C?C[t]-C[r]:0)||(i=I[t],n=I[r],a=i?.index,o=n?.index,a&&o?o.z-a.z||a.x-o.x||a.y-o.y:0)||t-r});let F={key:c,rules:v,order:E,textBoxes:T,textOffsets:M,iconBoxes:A,textPadding:k};return this.state.placementGeometry=F,F}getPlacementSymbols(t,r,i){let n=this.getPlacementGeometry();if(!n)return null;let a=this.state.labelData,{rules:o,order:s,textBoxes:l,textOffsets:u,iconBoxes:p,textPadding:c}=n,f=a.length,d=wc(this.getSymbolPlacement()),h=d?this.getLineLabelProps():{},g=o.hasIconData?this.getIconAngleProps():null,m=g?.getAngle,{width:y,height:v}=t,b=pl(t),x=pv(t),w=!b&&!!h.getAngle&&!1===h.billboard,_=d?"billboard":this.getPointTextAlignment(t),S=!b&&"billboard"!==_,P=!b&&g?.props.billboard===!1,L=x&&"pixels"===this.props.labelSizeUnits,T=L&&"map-plane"!==_&&(h.billboard??this.props.billboard),M=L&&g&&(g.props.billboard??this.props.billboard),A=(T||M)&&x?bC(t):0,z=[1,0,0,1],C=w&&this.curvesLineText(t),k=C?this.getBearingStep(t):0,O=C?this.getLineGlyphStyleKey():"",E=o.hasIconData&&null===this.props.spriteAtlases,I=this.getLineAngleExtensions(!!h.getAngle,"text-keep-upright")[0],F=r=>{let i=this.getSymbolTranslate(r),n=i&&gu(i.fillTranslate,i.fillTranslateAnchor,t.bearing||0);return n&&(n[0]||n[1])?n:null},R=o.hasTextData?F("text"):null,D=o.hasIconData?F("icon"):null,j=b?g?.extensions[0]:void 0,$=this.props.tiles?this.getPlacementCommons(t,n):null,N=t.pixelProjectionMatrix,B=b?this.getHorizonTest(t):null,G=0,W=null,U=(t,r,i,n)=>{let a=l[4*t],o=l[4*t+1],[s,u,p,f]=xB([a*n-c,o*n-c,(a+l[4*t+2])*n+c,(o+l[4*t+3])*n+c],G,W);return{box:[r+s,i+u,r+p,i+f]}};for(let n of s){let o,s,d,g=a[n],L=!1,F=null,V=0;if($||x){let[r,i,a]=F=$?[$[3*n],$[3*n+1],$[3*n+2]]:this.projectPosition(g.position,{viewport:t,autoOffset:!1}),l=N[3]*r+N[7]*i+N[11]*a+N[15];V=l,o=(N[0]*r+N[4]*i+N[8]*a+N[12])/l,s=(N[1]*r+N[5]*i+N[9]*a+N[13])/l,L=x&&l<=0||!!B?.(r,i,a)}else[o,s]=this.project(g.position),L=b&&this.isBeyondHorizon(t,g.position);if(!Number.isFinite(o)||!Number.isFinite(s))continue;let Z=o+100,q=s+100;if(Z<-y||q<-v||Z>3*y+200||q>3*v+200)continue;let K=4*n;((w||I?.opts.mercator||S)&&!Number.isNaN(l[K+2])||P&&!Number.isNaN(p[K]))&&(F||=t.projectPosition(t.unproject([o,s])),function(t,r,i,n,a){let o=t.pixelProjectionMatrix,s=1/(t.scale||1),l=(t,r,s,l)=>{let u=o[3]*t+o[7]*r+o[11]*s+o[15];a[l]=(o[0]*t+o[4]*r+o[8]*s+o[12])/u-i,a[l+1]=(o[1]*t+o[5]*r+o[9]*s+o[13])/u-n};l(r[0]+s,r[1],r[2],0),l(r[0],r[1]-s,r[2],2)}(t,F,o,s,z)),(R||D)&&(F||=this.projectPosition(g.position,{viewport:t,autoOffset:!1})),"map-plane"===_?W=z:"turned-billboard"===_&&(G=180*(b?xG(t,g.position,0,!1):xW(z,0,!1))/Math.PI);let J=(H=V,A>0&&H>0?Math.min(4,.5+.5*A/H):1),Y=T?J:1,X=null,Q=l[K+2];if(!Number.isNaN(Q)){let i=l[K],o=l[K+1],s=l[K+3],p=C?this.getLineGlyphs(g,t,k,O):null;if(p&&F){let[r,i,n,a]=z,o=(s/2+c)*Math.sqrt(Math.abs(r*a-i*n)),{path:l}=p;if(l){let r=1/(t.scale||1),i=[];for(let t=0;t<l.length;t+=2){let n=F[0]+l[t]*r,a=F[1]-l[t+1]*r,o=F[2],s=N[3]*n+N[7]*a+N[11]*o+N[15];i.push((N[0]*n+N[4]*a+N[8]*o+N[12])/s+100,(N[1]*n+N[5]*a+N[9]*o+N[13])/s+100)}x2.placementPaths++,X={circles:function(t,r){let i=t.length/2;if(!i)return[];let n=[0];for(let r=1;r<i;r++)n[r]=n[r-1]+Math.hypot(t[2*r]-t[2*r-2],t[2*r+1]-t[2*r-1]);let a=n[i-1],o=Math.min(.25*r,.5*a),s=a-2*o,l=!(r>0)||a<=.5*r?1:Math.ceil(s/(2.5*r))+1,u=[];for(let a=0;a<l;a++){let p=1!==l||r>0?a/Math.max(l-1,1):.5;if(1===i){u.push(t[0],t[1],r);continue}let c=p*s+o,f=1;for(;n[f]<c&&f<i-1;)f++;let d=n[f]-n[f-1],h=d>0?(c-n[f-1])/d:0;u.push(t[2*f-2]*(1-h)+t[2*f]*h,t[2*f-1]*(1-h)+t[2*f+1]*h,r)}return u}(i,o)}}else X={circles:[]}}else if(h.getAngle){let r=h.getAngle(g)*Math.PI/180,a=(r,i)=>I?.opts.mercator?xW(z,r,i):xG(t,g.position,r,i);I&&(r=a(r,I.opts.keepUpright));let l=Math.cos(r),p=-Math.sin(r),f=s/2*Y+c,d=Q*Y,m=u[2*n],y=u[2*n+1],[v,b]=x5([m*Y,y*Y],I?180*a((g.angle??0)*Math.PI/180,!1)/Math.PI:g.angle??0),x=(i+Q/2-m)*Y,_=(o+s/2-y)*Y,S=f>0?Math.max(1,Math.ceil(Math.max(0,d-2*f)/(2.5*f))+1):1,[P,L,T,M]=w?z:[1,0,0,1],A=f*Math.sqrt(Math.abs(P*M-L*T)),C=[];for(let t=0;t<S;t++){let r=x+(1===S?0:-d/2+f+(d-2*f)*t/(S-1)),i=r*l-_*p+v,n=r*p+_*l+b;C.push(Z+i*P+n*T,q+i*L+n*M,A)}X={circles:C}}else{X=U(n,Z,q,Y);let t=g.textAnchorCount??0;if(t>1){let i=[X],o=[r+f-1-n];for(let s=1;s<t;s++){let t=n+s;if(a[t]?.textAnchorIndex!==s||Number.isNaN(l[4*t+2]))break;i.push(U(t,Z,q,Y)),o.push(r+f-1-t)}d={shapes:i,slots:o,key:g}}}}if(X&&R&&F){let[r,i]=xU(t,F,R,b);for(let t of d?.shapes??[X]){var H;if(t.box)t.box[0]+=r,t.box[1]+=i,t.box[2]+=r,t.box[3]+=i;else for(let n=0;n<t.circles.length;n+=3)t.circles[n]+=r,t.circles[n+1]+=i}}let ee=null;if(!Number.isNaN(p[K])){let r=M?J:1,i=m?m(g):0;j&&(i=180*xG(t,g.position,i*Math.PI/180,j.opts.keepUpright)/Math.PI);let[n,a,o,s]=xB([p[K]*r,p[K+1]*r,p[K+2]*r,p[K+3]*r],i,P?z:null),[l,u]=D&&F?xU(t,F,D,b):[0,0];ee={box:[Z+n+l,q+a+u,Z+o+l,q+s+u]}}let et=E&&!!this.getIconImageName(g.__source?.object??g);(X||ee||et)&&i.push({slot:r+f-1-n,text:X,icon:ee,occluded:L,iconPending:et,...d&&{textAnchors:d}})}return o}getPlacementCommons(t,r){let i=pl(t)?"globe":pu(t)?`projected:${t.crs?.signature}`:"map";if(r.commons?.kind===i)return r.commons.positions;let n=this.state.labelData,a=this.state.placementCommons;a?.kind!==i&&(a={kind:i,positions:new WeakMap},this.state.placementCommons=a);let o=new Float64Array(3*n.length);return n.forEach((r,i)=>{let n=a.positions.get(r);n||(n=t.projectPosition([r.position[0],r.position[1],0]),a.positions.set(r,n)),o[3*i]=n[0],o[3*i+1]=n[1],o[3*i+2]=n[2]}),r.commons={kind:i,positions:o},o}getHorizonTest(t){let r=t.viewProjectionMatrix;if(0===r[3]&&0===r[7]&&0===r[11])return(t,i,n)=>t*r[2]+i*r[6]+n*r[10]>0;let[i,n,a]=t.cameraPosition;return(t,r,o)=>t*i+r*n+o*a<t*t+r*r+o*o}isBeyondHorizon(t,r){let i=t.projectPosition([r[0],r[1],0]),n=Math.hypot(i[0],i[1],i[2]),a=t.viewProjectionMatrix;if(!n||!a)return!1;let o=[i[0]/n,i[1]/n,i[2]/n];if(0===a[3]&&0===a[7]&&0===a[11])return o[0]*a[2]+o[1]*a[6]+o[2]*a[10]>0;let s=t.cameraPosition;return o[0]*s[0]+o[1]*s[1]+o[2]*s[2]<n}getSubLayerProps(t){return ps(super.getSubLayerProps(t),this)}renderLayers(){let{config:t,labelSizeUnits:r,billboard:i,renderGeometry:n}=this.props,a=[],o=pv(this.context?.viewport);if(this.state.firstPersonText=o,n&&a.push(new L.A({...this.props,...this.getSubLayerProps({id:"geojson"}),data:this.props.data})),t.labels||this.retainIconAtlases(new Set),t.labels){let t=this.getRowIcons();if(a.push(...this.renderIconLayers(t)),this.props.tiles&&this.getStyleProperty("icon-image")&&!this.getStyleProperty("text-field"))return a;let n=this.getFont(),s=null===this.props.spriteAtlases,l=this.getSymbolPartGroups("text",()=>s?t.map(()=>!0):t.map(Boolean)),{halos:u=[null],rowHalos:p=[]}=this.state.halos||{},c=p.length;for(let{idSuffix:t,rows:s}of l){let l=(t,r)=>wf(s,this.getSubLayerAccessor(t),r),f=this.getLabelUpdateTriggers(),d=l(t=>this.getLabel(t),void 0),h=s?[this.getStyleUpdateTrigger("icon-image"),this.props.spriteAtlases]:null,g=[f.getText,...h||[]],m=this.getLineLabelProps(),y=this.getPointTextAlignmentProps(),v=this.getTextRotateAngle(),b=this.getLineGlyphProps();f.getLineGlyphs=b.trigger;let x=this.getSymbolTranslateProps("text"),w={data:this.getRows(),extensions:[...this.props.extensions||[],xj,xD,x0,...this.getLineAngleExtensions("getAngle"in m,"text-keep-upright"),...y.extensions,...o&&"pixels"===r&&(m.billboard??y.props.billboard??i)?[xZ]:[],...x.extensions],...x.props,...this.getPlacementProps(0),parameters:xR,billboard:i,...m,...y.props,...v?{getAngle:v}:{},characterSet:"auto",...this.getFontProps(n),sizeUnits:r,lineHeight:this.getLineHeight(),background:!0,getBackgroundColor:[0,0,0,0],getPosition:t=>t.position,getSize:l(t=>this.getLabelSize(t),0),getColor:l(t=>this.getLabelColor(t),[0,0,0,0]),getPixelOffset:x6(function(t,r){return r?(r,i)=>x5(t(r,i),r.angle??0):t}(wf(s,t=>this.getRowPixelOffset(t),[0,0]),!!m.getAngle),v),getLineGlyphs:b.getLineGlyphs,getLineGlyphKey:b.getLineGlyphKey,getTextAnchor:wf(s,t=>xK(this.getRowAnchor(t)).textAnchor,"middle"),getAlignmentBaseline:wf(s,t=>xK(this.getRowAnchor(t)).alignmentBaseline,"center"),getLetterSpacing:this.getStyleProperty("text-letter-spacing")?l(t=>this.getLetterSpacing(t,this.getLabelText(t)||""),0):0,getTextJustify:this.getStyleProperty("text-justify")?l(t=>this.getTextJustify(t),"center"):"center"};if(u.length<=1){let r=u[0];a.push(new by({...this.getSubLayerProps({id:`text${t}`}),...w,...!s&&this.getPointTextConstants(),outlineWidth:r?.outlineWidth??0,outlineColor:r?.outlineColor??[0,0,0,0],textHaloBlurGamma:r?.outlineBlur??0,textHaloBlurCapped:!this.props.glyphs,getText:d,updateTriggers:{...f,getText:g,all:h}}))}else a.push(new by({...this.getSubLayerProps({id:`text${t}`}),...w,outlineWidth:0,getColor:[0,0,0,0],getText:d,updateTriggers:{...f,getText:g,all:h}}),...u.map((r,i)=>new by({...this.getSubLayerProps({id:`text${t}-${i+1}`}),...w,outlineWidth:r?.outlineWidth??0,outlineColor:r?.outlineColor??[0,0,0,0],textHaloBlurGamma:r?.outlineBlur??0,textHaloBlurCapped:!this.props.glyphs,background:!1,getText:(t,r)=>p[c-1-r.index]===i?d(t,r):void 0,updateTriggers:{...f,getText:[...g,this.state.haloKey?.[1]],all:h}})))}}return a}},wh={brightnessMin:0,brightnessMax:1,saturation:0,contrast:0,hueRotate:0};function wg(t){return Object.keys(wh).some(r=>t[r]!==wh[r])}var wm={name:"rasterColor",fs:`layout(std140) uniform rasterColorUniforms {
  float brightnessLow;
  float brightnessHigh;
  float saturationFactor;
  float contrastFactor;
  vec3 spinWeights;
} rasterColor;

// MapLibre GL JS's raster fragment shader, applied to an unpremultiplied color.
vec3 rasterColor_adjust(vec3 color) {
  vec3 rgb = vec3(
    dot(color, rasterColor.spinWeights.xyz),
    dot(color, rasterColor.spinWeights.zxy),
    dot(color, rasterColor.spinWeights.yzx)
  );
  float average = (color.r + color.g + color.b) / 3.0;
  rgb += (average - rgb) * rasterColor.saturationFactor;
  rgb = (rgb - 0.5) * rasterColor.contrastFactor + 0.5;
  return mix(vec3(rasterColor.brightnessLow), vec3(rasterColor.brightnessHigh), rgb);
}
`,source:`struct RasterColorUniforms {
  brightnessLow: f32,
  brightnessHigh: f32,
  saturationFactor: f32,
  contrastFactor: f32,
  spinWeights: vec3<f32>,
};

@group(0) @binding(auto) var<uniform> rasterColor: RasterColorUniforms;

// The GLSL function above, in WGSL.
fn rasterColor_adjust(color: vec3<f32>) -> vec3<f32> {
  var rgb = vec3<f32>(
    dot(color, rasterColor.spinWeights.xyz),
    dot(color, rasterColor.spinWeights.zxy),
    dot(color, rasterColor.spinWeights.yzx)
  );
  let average = (color.r + color.g + color.b) / 3.0;
  rgb += (average - rgb) * rasterColor.saturationFactor;
  rgb = (rgb - 0.5) * rasterColor.contrastFactor + 0.5;
  return mix(vec3<f32>(rasterColor.brightnessLow), vec3<f32>(rasterColor.brightnessHigh), rgb);
}
`,uniformTypes:{brightnessLow:"f32",brightnessHigh:"f32",saturationFactor:"f32",contrastFactor:"f32",spinWeights:"vec3<f32>"}},wy={"fs:DECKGL_FILTER_COLOR":`
  color.rgb = rasterColor_adjust(color.rgb) * color.a;
`},wv={"fs:DECKGL_FILTER_COLOR":`
  *color = vec4<f32>(rasterColor_adjust((*color).rgb), (*color).a);
`},wb={blendColorOperation:"add",blendColorSrcFactor:"one",blendColorDstFactor:"one-minus-src-alpha",blendAlphaOperation:"add",blendAlphaSrcFactor:"one",blendAlphaDstFactor:"one-minus-src-alpha"},wx=class extends lS.A{static extensionName="RasterColorExtension";static defaultProps={rasterColorAdjustments:{type:"object",value:wh,compare:1}};getShaders(){return{modules:[wm],inject:"webgpu"===this.context.device.type?wv:wy}}getSubLayerProps(t){return{...lS.A.prototype.getSubLayerProps.call(this,t),rasterColorBlendParameters:wb}}draw(){var t,r,i;let n,a,o,s=this.props.rasterColorAdjustments??wh;this.setShaderModuleProps({rasterColor:{brightnessLow:(t=s).brightnessMin,brightnessHigh:t.brightnessMax,saturationFactor:(r=t.saturation)>0?1-1/(1.001-r):-r,contrastFactor:(i=t.contrast)>0?1/(1-i):1+i,spinWeights:(a=Math.sin(n=t.hueRotate*Math.PI/180),[(2*(o=Math.cos(n))+1)/3,(-Math.sqrt(3)*a-o+1)/3,(Math.sqrt(3)*a-o+1)/3])}})}},ww=async(t,r,i)=>{var n,a;let o=JSON.parse("string"==typeof t?t:new TextDecoder().decode(t)),s={...r?.mapStyle,baseUrl:r?.mapStyle?.baseUrl||i?.url||i?.baseUrl,fetch:r?.mapStyle?.fetch||i?.fetch},l=await cZ(o,s);return n=cw.parse(l),a=s.baseUrl,cH.set(n,a),n},w_=Object.freeze({anchor:"viewport",position:Object.freeze([1.15,210,30]),color:Object.freeze([1,1,1]),intensity:.5}),wS=`layout(std140) uniform fillExtrusionLightingUniforms {
  vec4 lightDirectionIntensity;
  vec4 lightColorGradient;
} fillExtrusionLighting;
`,wP=`vec3 fillExtrusionLighting_shade(vec3 color, vec3 normal, bool isWall, float t, float base, float height) {
  vec3 lightDirection = fillExtrusionLighting.lightDirectionIntensity.xyz;
  float intensity = fillExtrusionLighting.lightDirectionIntensity.w;
  vec3 lightColor = fillExtrusionLighting.lightColorGradient.rgb;
  float verticalGradient = fillExtrusionLighting.lightColorGradient.a;

#ifdef FILL_EXTRUSION_PATTERN
  vec3 pattern = color;
  color = vec3(1.0);
  float colorValue = 0.5;
#else
  float colorValue = color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
  color += vec3(0.03);
#endif
  float directional = clamp(dot(normal, lightDirection), 0.0, 1.0);
  directional = mix(1.0 - intensity, max(1.0 - colorValue + intensity, 1.0), directional);
  if (isWall) {
    float gradient = clamp(
      (t + max(0.0, base)) * pow(max(0.0, height) / 150.0, 0.5),
      mix(0.7, 0.98, 1.0 - intensity),
      1.0
    );
    directional *= (1.0 - verticalGradient) + verticalGradient * gradient;
  }
  vec3 light = clamp(color * directional * lightColor, mix(vec3(0.0), vec3(0.3), 1.0 - lightColor), vec3(1.0));
#ifdef FILL_EXTRUSION_PATTERN
  return pattern * light;
#else
  return light;
#endif
}
`,wL=dc({name:"fillExtrusionLighting",inject:{"vs:#decl":`${wS}${wP}
bool fillExtrusionLighting_isWall;
float fillExtrusionLighting_t;
float fillExtrusionLighting_base;
float fillExtrusionLighting_height;
`,"vs:#main-start":`
#ifdef IS_SIDE_VERTEX
  fillExtrusionLighting_isWall = true;
  fillExtrusionLighting_t = positions.y;
#else
  fillExtrusionLighting_isWall = false;
  fillExtrusionLighting_t = 1.0;
#endif
  // Polygons are raised to fill-extrusion-base, and extruded from there by the rest of the height.
  fillExtrusionLighting_base = vertexPositions.z;
  fillExtrusionLighting_height = vertexPositions.z + elevations;
`,"vs:DECKGL_FILTER_COLOR":`
  // The light is placed relative to the ground under the building: east, north and up. On a
  // globe, deck.gl turns a roof's normal into globe space (project_normal), but leaves the walls
  // of longitude/latitude polygons in east and north (project_offset_normal). A roof faces up.
  vec3 fillExtrusionLighting_normal = geometry.normal;
  if (project.projectionMode == PROJECTION_MODE_GLOBE && !fillExtrusionLighting_isWall) {
    fillExtrusionLighting_normal = vec3(0.0, 0.0, 1.0);
  }
  color.rgb = fillExtrusionLighting_shade(
    color.rgb,
    fillExtrusionLighting_normal,
    fillExtrusionLighting_isWall,
    fillExtrusionLighting_t,
    fillExtrusionLighting_base,
    fillExtrusionLighting_height
  );
`},uniformTypes:{lightDirectionIntensity:"vec4<f32>",lightColorGradient:"vec4<f32>"}}),wT={name:"fillExtrusionLighting",module:{name:"fillExtrusionLighting",source:`struct FillExtrusionLightingUniforms {
  lightDirectionIntensity: vec4<f32>,
  lightColorGradient: vec4<f32>,
};

@group(0) @binding(auto) var<uniform> fillExtrusionLighting: FillExtrusionLightingUniforms;

var<private> fillExtrusionLighting_isWall: bool;
var<private> fillExtrusionLighting_base: f32;
var<private> fillExtrusionLighting_height: f32;

// The vertical gradient factor of the GLSL shade function, at a height t up the wall.
fn fillExtrusionLighting_gradient(t: f32) -> f32 {
  let intensity = fillExtrusionLighting.lightDirectionIntensity.w;
  let verticalGradient = fillExtrusionLighting.lightColorGradient.a;
  let gradient = clamp(
    (t + max(0.0, fillExtrusionLighting_base)) * pow(max(0.0, fillExtrusionLighting_height) / 150.0, 0.5),
    mix(0.7, 0.98, 1.0 - intensity),
    1.0
  );
  return (1.0 - verticalGradient) + verticalGradient * gradient;
}

// The GLSL shade function, for the light's angle to the face and a gradient factor.
fn fillExtrusionLighting_shade(color: vec3<f32>, directionalAngle: f32, gradient: f32) -> vec3<f32> {
  let intensity = fillExtrusionLighting.lightDirectionIntensity.w;
  let lightColor = fillExtrusionLighting.lightColorGradient.rgb;
#ifdef FILL_EXTRUSION_PATTERN
  let colorValue = 0.5;
  let surface = vec3<f32>(1.0);
#else
  let colorValue = color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
  let surface = color + vec3<f32>(0.03);
#endif
  var directional = mix(1.0 - intensity, max(1.0 - colorValue + intensity, 1.0), directionalAngle);
  directional *= gradient;
  let light = clamp(
    surface * directional * lightColor,
    mix(vec3<f32>(0.0), vec3<f32>(0.3), 1.0 - lightColor),
    vec3<f32>(1.0)
  );
#ifdef FILL_EXTRUSION_PATTERN
  return color * light;
#else
  return light;
#endif
}
`,uniformTypes:{lightDirectionIntensity:"vec4<f32>",lightColorGradient:"vec4<f32>"}},interStageVariables:{fillExtrusionLighting_directional:{type:"f32"},fillExtrusionLighting_gradients:{type:"vec3<f32>"}},injections:[{stage:"vertex",target:"#main-start",wgsl:`
#ifdef NON_INSTANCED_MODEL
  fillExtrusionLighting_isWall = false;
  fillExtrusionLighting_gradients = vec3<f32>(1.0, 1.0, 1.0);
#else
  fillExtrusionLighting_isWall = true;
  fillExtrusionLighting_gradients.z = attributes.positions.y;
#endif
  // Polygons are raised to fill-extrusion-base, and extruded from there by the rest of the height.
  fillExtrusionLighting_base = attributes.vertexPositions.z;
  fillExtrusionLighting_height = attributes.vertexPositions.z + attributes.elevations;
`},{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",wgsl:`
  // As in the GLSL injection: on a globe, a roof faces up.
  var fillExtrusionLighting_normal = geometry.normal;
  if (project.projectionMode == PROJECTION_MODE_GLOBE && !fillExtrusionLighting_isWall) {
    fillExtrusionLighting_normal = vec3<f32>(0.0, 0.0, 1.0);
  }
  fillExtrusionLighting_directional = clamp(
    dot(fillExtrusionLighting_normal, fillExtrusionLighting.lightDirectionIntensity.xyz),
    0.0,
    1.0
  );
  if (fillExtrusionLighting_isWall) {
    fillExtrusionLighting_gradients.x = fillExtrusionLighting_gradient(0.0);
    fillExtrusionLighting_gradients.y = fillExtrusionLighting_gradient(1.0);
  }
`},{stage:"fragment",target:"DECKGL_FILTER_COLOR",wgsl:`
  *color = vec4<f32>(
    mix(
      fillExtrusionLighting_shade((*color).rgb, fillExtrusionLighting_directional, fillExtrusionLighting_gradients.x),
      fillExtrusionLighting_shade((*color).rgb, fillExtrusionLighting_directional, fillExtrusionLighting_gradients.y),
      fillExtrusionLighting_gradients.z
    ),
    (*color).a
  );
`}]},wM={unlit:!0},wA=class extends lS.A{static extensionName="FillExtrusionLightingExtension";static defaultProps={fillExtrusionLight:{type:"object",value:w_},fillExtrusionVerticalGradient:!0};isEnabled(t){let r;return!!((r=t.state)&&"polygonTesselator"in r&&t.props.extruded)}getShaders(t){return t.isEnabled(this)?{plugins:["webgpu"===this.context.device.type?wT:wL]}:null}draw(t,r){if(!r.isEnabled(this))return;let i=this.props.fillExtrusionLight||w_,[n,a,o]=function(t,r){let[i,n,a]=t.position,o=(n+90)*Math.PI/180,s=a*Math.PI/180,l=i*Math.cos(o)*Math.sin(s),u=i*Math.sin(o)*Math.sin(s),p=i*Math.cos(s);if("viewport"===t.anchor){let t=r*Math.PI/180,i=Math.cos(t),n=Math.sin(t);[l,u]=[i*l-n*u,n*l+i*u]}return[-l,u,p]}(i,this.context.viewport.bearing||0),s={lightDirectionIntensity:[n,a,o,i.intensity],lightColorGradient:[...i.color,+!!this.props.fillExtrusionVerticalGradient]};this.setShaderModuleProps({fillExtrusionLighting:s,phongMaterial:wM,gouraudMaterial:wM})}};function wz(t){let{polygonTesselator:r}=this.state;t.startIndices=r.vertexStarts,t.value=function(t,r,i,n=Math.floor(t.length/3)){let a=new Float32Array(2*n),o=0,s=n>0?i(t,0):null;for(let u=0;u<n;u++){var l;a[2*u]=o;let p=u+1<n?i(t,u+1):null;r[u]&&s&&p?o+=Math.hypot((l=p[0]-s[0])-512*Math.round(l/512),p[1]-s[1]):o=0,a[2*u+1]=r[u]?o:a[2*u],s=p}return a}(r.get("positions"),r.get("vertexValid"),function(t){let{viewport:r}=t.context,{preproject:i,packedCrs:n}=t.state,a=[0,0,0],o=(o,s)=>(a[0]=o[3*s],a[1]=o[3*s+1],a[2]=o[3*s+2],i?r.projectPosition(a,{sourceCrs:n}):t.projectPosition(a,{viewport:r,autoOffset:!1}));return pl(r)?(t,i)=>{let[n,a]=r.unprojectPosition(o(t,i));return[(n+180)/360*512,(Math.PI+Math.log(Math.tan(Math.PI/4+a*Math.PI/180/2)))/(2*Math.PI)*512]}:o}(this),r.instanceCount)}var wC=`vec2(fillExtrusionPattern_distance, -fillExtrusionPattern_height * ${(1/65536).toExponential()})`,wk={name:"fillExtrusionPattern",module:{name:"fillExtrusionPattern",vs:`in vec2 fillExtrusionPatternDistances;
bool fillExtrusionPattern_isWall;
float fillExtrusionPattern_along;
float fillExtrusionPattern_distance;
float fillExtrusionPattern_height;
`},injections:[{stage:"vertex",target:"#main-start",glsl:`
#ifdef IS_SIDE_VERTEX
  fillExtrusionPattern_isWall = true;
  // The vertex's place between the start (0) and the end (1) of the wall from vertex to vertex.
#if RING_WINDING_ORDER_CW == 1
  fillExtrusionPattern_along = positions.x;
#else
  fillExtrusionPattern_along = 1.0 - positions.x;
#endif
  fillExtrusionPattern_height = vertexPositions.z + elevations * positions.y;
#else
  fillExtrusionPattern_isWall = false;
#endif
`},{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:2,glsl:`
  if (fill.patternEnabled && fillExtrusionPattern_isWall) {
    fillExtrusionPattern_distance = mix(
      fillExtrusionPatternDistances.x,
      fillExtrusionPatternDistances.y,
      fillExtrusionPattern_along
    );
    vec2 fillExtrusionPattern_frame = fill.patternUnitScale * fillPatternScales * fillPatternFrames.zw;
    fill_uv = ${wC} / fillExtrusionPattern_frame + fillPatternOffsets;
  }
`},{stage:"fragment",target:"DECKGL_FILTER_COLOR",order:-1,glsl:`
  vec3 fillExtrusionPattern_light = color.rgb;
`},{stage:"fragment",target:"DECKGL_FILTER_COLOR",order:1,glsl:`
  color.rgb *= fillExtrusionPattern_light;
`}]},wO={name:"fillExtrusionPattern",module:{name:"fillExtrusionPattern",source:`var<private> fillExtrusionPattern_isWall: bool;
var<private> fillExtrusionPattern_along: f32;
var<private> fillExtrusionPattern_height: f32;
`},vertexInputs:{fillExtrusionPatternDistances:"vec2<f32>"},injections:[{stage:"vertex",target:"#main-start",wgsl:`
#ifdef NON_INSTANCED_MODEL
  fillExtrusionPattern_isWall = false;
#else
  fillExtrusionPattern_isWall = true;
  fillExtrusionPattern_along = select(
    1.0 - attributes.positions.x,
    attributes.positions.x,
    RING_WINDING_ORDER_CW
  );
  fillExtrusionPattern_height =
    attributes.vertexPositions.z + attributes.elevations * attributes.positions.y;
#endif
`},{stage:"vertex",target:"DECKGL_FILTER_GL_POSITION",order:2,wgsl:`
  if (fill.patternEnabled != 0 && fillExtrusionPattern_isWall) {
    let fillExtrusionPattern_distance = mix(
      fillExtrusionPatternDistances.x,
      fillExtrusionPatternDistances.y,
      fillExtrusionPattern_along
    );
    let fillExtrusionPattern_frame = fill.patternUnitScale * fillPatternScales * fillPatternFrames.zw;
    fill_uv = ${wC.replace("vec2(","vec2<f32>(")} / fillExtrusionPattern_frame + fillPatternOffsets;
  }
`}]},wE="fill-extrusion-pattern",wI=["fillPatternFrames","fillPatternScales","fillPatternOffsets","fillPatternBackgroundColors"],wF=class extends lS.A{static extensionName="FillExtrusionPatternExtension";isEnabled(t){let r;return!!((r=t.state)&&"polygonTesselator"in r&&t.props.extruded)}getShaders(t){return t.isEnabled(this)?{plugins:["webgpu"===this.context.device.type?wO:wk],defines:{FILL_EXTRUSION_PATTERN:1}}:null}initializeState(t,r){if(!r.isEnabled(this))return;let i=this.getAttributeManager(),n="webgpu"===this.context.device.type;if(i.add({fillExtrusionPatternDistances:{size:2,stepMode:"dynamic",accessor:"getPolygon",update:wz,...n?{bufferGroup:wE}:{}}}),n){let t=i.attributes.fillPatternFrames?.settings.transform;t&&(i.remove(wI),i.add({fillPatternFrames:{size:4,stepMode:"dynamic",accessor:"getFillPattern",transform:t,bufferGroup:wE},fillPatternScales:{size:1,stepMode:"dynamic",accessor:"getFillPatternScale",defaultValue:1,bufferGroup:wE},fillPatternOffsets:{size:2,stepMode:"dynamic",accessor:"getFillPatternOffset",bufferGroup:wE},fillPatternBackgroundColors:{size:4,type:"unorm8",semanticType:"color",stepMode:"dynamic",accessor:"getFillPatternBackgroundColor",defaultValue:[0,0,0,255],bufferGroup:wE}}))}}},wR=class{constructor(t){this.options=t}options;ancestors=new Map;getTileData=async t=>{let r=t.index,i=await this.loadTile(r,t.signal);if(i)return i;let n=this.options.minZoom??0;for(let i=1;r.z-i>=n;i++){let n=await this.loadAncestor(function(t,r){let i=2**r;return{x:Math.floor(t.x/i),y:Math.floor(t.y/i),z:t.z-r}}(r,i)).catch(()=>null);if(t.signal?.aborted)break;if(n){let t=function(t,r,i,n){let a=2**r,o=Math.max(1,Math.floor(i/a)),s=Math.max(1,Math.floor(n/a));return{x:Math.floor(t.x%a*i/a),y:Math.floor(t.y%a*n/a),width:o,height:s}}(r,i,n.width,n.height);return(this.options.cropImage||function(t,r){return createImageBitmap(t,r.x,r.y,r.width,r.height,{premultiplyAlpha:"none"})})(n,t)}}return null};async loadTile(t,r){let{tiles:i,sourceId:n,rejectTile:a,loadOptions:o,decodeImage:s}=this.options,l=(0,M.g8)(i,{index:t,id:`${t.x}-${t.y}-${t.z}`});if(!l)return null;let u=cg("Tile","image",o||void 0),p=await u(l,{...o?.fetchOptions,signal:r});if(!p.ok)throw new p5(`Failed to load raster tile: ${l} (${p.status})`,l,p.status);let c=await p.arrayBuffer();return 0===c.byteLength||await a({url:l,sourceId:n,index:t,arrayBuffer:c})?null:s?s(c):(0,iT.q)(c,o||void 0)}loadAncestor(t){let r=`${t.z}/${t.x}/${t.y}`,i=this.ancestors.get(r);if(this.ancestors.delete(r),i||(i=this.loadTile(t)).catch(()=>{this.ancestors.get(r)===i&&this.ancestors.delete(r)}),this.ancestors.set(r,i),this.ancestors.size>32){let[t]=this.ancestors.keys();this.ancestors.delete(t)}return i}},wD=new WeakMap;function wj(t,r){if(!r||!t)return t;if(Array.isArray(t))return t.map(t=>wj(t,r));let{id:i,data:n,extensions:a,updateTriggers:o,...s}=r,l=t.props;return t.clone({...s,...a?.length?{extensions:[...l.extensions||[],...a]}:{},...o?{updateTriggers:{...l.updateTriggers,...o}}:{}})}function w$(t,r){1>Q.A.getLevel()||Q.A.probe(1,`[BasemapLayer] ${t}`,r??"")()}function wN(t,r,i){Q.A.error(`[BasemapLayer] ${t}`,i||"",r)()}function wB(t,r,i,{source:n,sourceId:a,message:o,details:s,missingIsEmpty:l}){if(!t)return void wN(o,r,s);let u=i?.index,p=u&&n.tiles?(0,M.g8)(n.tiles,{index:u,id:`${u.x}-${u.y}-${u.z}`}):null,c=p6("tile",r,{sourceId:a,...p?{url:p}:{},...u?{tile:{x:u.x,y:u.y,z:u.z}}:{}});l&&404===c.status||t(c)}function wG(t){return"globe"===t?{depthWriteEnabled:!0,depthCompare:"less-equal",cullMode:"back"}:{depthCompare:"always",depthWriteEnabled:!1,cullMode:"none",depthBias:0}}function wW(t,r=!1){return"globe"!==t||r?{depthWriteEnabled:!1,depthCompare:"less-equal",cullMode:"globe"===t?"back":"none",..."map"===t&&!r&&{depthBias:-100}}:{depthCompare:"always",depthWriteEnabled:!1,cullMode:"back"}}var wU=[[[-180,90],[0,90],[180,90],[180,-90],[0,-90],[-180,-90]]];function wH(t,r){let i=[];for(let n=t;n<r;n+=10){let t=Math.min(n+10,r);for(let r=-180;r<180;r+=10)i.push([[r,t],[r+10,t],[r+10,n],[r,n]])}return i}var wV=wH(-90,90),wZ=[10,24,46,255],wq=wH(85,90),wK=new Set(["background","circle","fill","fill-extrusion","line","symbol","raster","hillshade","heatmap","color-relief"]),wJ={atmosphere:!1,basemap:!0,labels:!0},wY=[0,0,0,1],wX=[0,0,0,1],wQ=[0,0,0,0],w0=new lU({dash:!0,dashMode:"path"}),w1={value:[0,0]},w2=new y5({offset:!0}),w3=new y5({dash:!0,dashMode:"path",offset:!0}),w4=new yF,w5=new y2,w6=new yT,w8=new yT({perFeature:!0}),w9=new yW,w7=new yK,_e=new Set,_t={"polygons-stroke":{type:yb},linestrings:{type:yb}},_r={"polygons-fill":{type:class extends Y.A{static layerName="ZoomPaintPolygonLayer";getShaders(t){let r=super.getShaders(t);return"top"===t&&(r.source=r.source.replace("outp.pickingColor = geometry.pickingColor;","DECKGL_FILTER_COLOR(&outp.vColor, geometry);\n  outp.pickingColor = geometry.pickingColor;")),r}}}},_i={..._t,..._r},_n=new gw,_a=new gw({crossfade:!1}),_o=new gp,_s=new wx,_l=new h$,_u={magFilter:"nearest"},_p={depthWriteEnabled:!0,depthCompare:"less-equal",cullMode:"none"},_c={..._p,cullMode:"back",frontFace:"ccw"},_f={..._c,frontFace:"cw"},_d={..._c,colorMask:0},_h={..._f,colorMask:0},_g=new WeakMap;function _m(t,r){var i;let n,a=de(r),o=_g.get(t);if(o&&o.zoomBucket===a&&o.input===t.paint)return o.paint;let s=Object.fromEntries((i={zoom:a},n=[],function(t,r,i){function n(t,r){let n=t[r];n&&Object.keys(n).forEach(a=>{i({layer:t,path:[t.id,r,a],key:a,value:n[a],reference:c5(a),set(t){n[a]=t}})})}r.paint&&n(t,"paint"),r.layout&&n(t,"layout")}(t,{paint:!0},t=>{var r,a;let o;n.push((r=t,a=i,o=fs(r.layer,r.key),{[r.key]:o?.evaluateWithGlobals({...a,zoom:a.zoom??0})}))}),n).map(t=>[Object.keys(t)[0],Object.values(t)[0]]));return _g.set(t,{zoomBucket:a,input:t.paint,paint:s}),s}function _y(t){return t.flatMap(t=>[t.minzoom,t.maxzoom])}function _v(t,r){if(t.layout?.visibility==="none")return!1;let{minzoom:i,maxzoom:n}=t;return(void 0===i||r>=i)&&(void 0===n||r<n)}function _b(t){return Array.isArray(t)||dQ(t)?t:t&&"object"==typeof t&&Array.isArray(t.features)?t.features:[]}var _x="styleLayerIndex",_w="styleLayerIds",__="styleLayerParts",_S=new WeakMap,_P="styleAutoHighlight";function _L(t,r){return`${t}-${JSON.stringify(r)}`}var _T="zoomPaintContext",_M="webgpuDevice",_A=new dD,_z={type:yb,extensions:[fM],getPathTile:[0,0,0,1]},_C={..._z,extensions:[fM,_A]},_k=new dD({composite:!0}),_O=new dD({composite:!0,packedPath:!0}),_E=["fill-color","fill-opacity","fill-pattern","fill-outline-color","fill-antialias","line-color","line-opacity","line-width"];function _I(t,r,i){let n=i.every(t=>t&&i[0]&&t.every((t,r)=>t===i[0]?.[r]));i.forEach((i,a)=>{if(i){let s=df(r,a);for(let r=0;r<4;r++){var o;t[s+r]=(n?i[r]:(o=i[r],_F[0]=o,_F[0]))/255}}})}var _F=new Uint8ClampedArray(1),_R=class{zoomPaints=new Map;style;unused=new Set;setStyle(t){if(t!==this.style){for(let r of(this.style=t,this.unused))this.zoomPaints.get(r)?.zoomPaint.destroy(),this.zoomPaints.delete(r);this.unused=new Set(this.zoomPaints.keys())}}get(t,r){let i=`${r} ${JSON.stringify(t.map(t=>t.id))}`;this.unused.delete(i);let n=this.zoomPaints.get(i);if(n&&n.styleLayers.length===t.length&&n.styleLayers.every((r,i)=>r===t[i]))return n.zoomPaint;n?.zoomPaint.destroy();let a=[],o=[],s=!1,l=null,u=new dd((i,n)=>{var u;let p,c,f;return((()=>{let r=0,i=!1;for(let n of t)for(let t of _E){let o=n.paint?.[t];a[r]!==o&&(a[r]=o,i=!0),r++}return i})()||!l)&&(s=(o=t.map(t=>(function(t,r){let{lineWidth:i,lineColor:n,fillColor:a}=Sp(t,r),o=fs(t,"fill-antialias");return{width:i?dn(t,i):null,lineColor:dn(t,n),fillColor:dn(t,a),outline:i=>Sc(t,r,o?.evaluate(i)),antialiasChangesWithZoom:o?.isZoomDependent}})(t,r))).some(t=>t.width?.isZoomDependent||t.lineColor.isZoomDependent||t.fillColor.isZoomDependent||t.antialiasChangesWithZoom),l=null),(!l||s&&(l.zoom!==i||l.bucket!==n))&&(l={zoom:i,bucket:n,values:(u=o,p=function(){let t=new Float32Array(1024);for(let r=0;r<64;r++)t[df(0,r)]=1,t[df(1,r)+3]=-1,t[df(2,r)+3]=-1;return t}(),c=[],f=[],u.forEach(({width:t,lineColor:r,fillColor:a,outline:o},s)=>{p[df(0,s)]=t?t.evaluate(i)??1:Number(o(n)),c.push(r.evaluate(i)),f.push(a.evaluate(i));let l=df(3,s),u=n+.25;p[l]=fo(t?.interpolation??null,i,n,u),p[l+1]=fo(r.interpolation,i,n,u),p[l+2]=fo(a.interpolation,i,n,u)}),_I(p,1,c),_I(p,2,f),p)}),l.values},t.length);return this.zoomPaints.set(i,{styleLayers:[...t],zoomPaint:u}),u}destroy(){for(let{zoomPaint:t}of this.zoomPaints.values())t.destroy();this.zoomPaints.clear()}};function _D(t){let{pickable:r,visible:i,opacity:n,modelMatrix:a,coordinateSystem:o,coordinateOrigin:s,extensions:l,highlightedObjectIndex:u,highlightColor:p,parameters:c,wrapLongitude:f,[_x]:d}=t;return{[_x]:d,pickable:r,visible:i,opacity:n,modelMatrix:a,coordinateSystem:o,coordinateOrigin:s,extensions:l,highlightedObjectIndex:u,highlightColor:p,parameters:c,wrapLongitude:f,..."deck"===t.extrusionLighting||!1===t.shadowEnabled?{shadowEnabled:!1}:{},...function(t){let r={};for(let i of t.extensions||[])for(let n in i.constructor?.defaultProps)n in t&&(r[n]=t[n]);return r}(t)}}function _j(t){return{...wJ,...t?.config||{}}}function _$(t,r,i,n,a=1){let o=512*2**Math.floor(n)*i/(t.atlas.mapping[r].height*a);return o-Math.floor(o)}function _N(t,r){return t[r]??ft(r)}function _B(t){return{brightnessMin:_N(t,"raster-brightness-min"),brightnessMax:_N(t,"raster-brightness-max"),saturation:_N(t,"raster-saturation"),contrast:_N(t,"raster-contrast"),hueRotate:_N(t,"raster-hue-rotate")}}function _G(t){let r=t.minzoom??0;return{minZoom:r,maxZoom:"geojson"===t.type?mO(t):t.maxzoom??22,extent:r<=0?pY:null}}var _W=new WeakMap,_U={};function _H(t,r){if(!r)return t;let i=_W.get(r);i||(i=new WeakMap,_W.set(r,i));let n=t||_U,a=i.get(n);return a||(a={...t,transformRequest:r},i.set(n,a)),a}function _V(t,r,i){return function(t,r,i={}){let n=vn(t),a=new V({data:pV(t),getTileData:({url:t,signal:i})=>t?vm(t,n,{signal:i,loadOptions:r}):null});return new w.TL({...a._getTilesetOptions(),adapter:p1,...i,tileSize:t.tileSize||512,getTileData:t=>a.getTileData(t)})}(t,cE(t,r),{..._G(t),adapter:p0(i,pq(t))})}var _Z="tileLabelFeatures",_q=[],_K="tileHeatmapPoints";function _J(t){return 1===t||4===t?"web-mercator":t}var _Y=[0,0,1,1],_X=class extends V{updateState(t){let r=this.props.sourceTilesetOwner;r!==this.state.sourceTilesetOwner&&(this.releaseSourceTileset(),r?.consumers.add(this.state),this.state.sourceTilesetOwner=r);let{geographic:i,projectionMode:n,tileset:a}=this.state;this.state.geographic=pl(this.context.viewport),this.state.projectionMode=this.context.viewport.projectionMode;let o=this.state.geographic!==i||_J(this.state.projectionMode)!==_J(n);o&&this.state.tileLayers.clear(),super.updateState(t),(o||this.state.tileset!==a)&&(this.state.keptTileLayers?.clear(),this.state.staleTiles?.clear(),this.state.tileLabelFeatures?.clear(),this.state.tileHeatmapPoints?.clear(),this.state.tileMapFills?.clear(),this.state.mapFillLayers=void 0,this.state.mapPaths=void 0)}isTileShown(t){let r=this.state.tilesetViews;if(!r?.size)return!0;for(let i of r.values())if(i.isTileVisible(t))return!0;return!1}renderLayers(){let{tileset:t,tileLayers:r}=this.state;this.state.keptTileLayers||(this.state.keptTileLayers=new Map,this.state.staleTiles=new Set);let i=this.usesMapFills();!!this.state.tileMapFills!==i&&(this.state.tileMapFills=i?new Map:void 0,this.state.mapFillLayers=void 0,this.state.mapPaths=void 0,r.clear(),this.state.keptTileLayers.clear(),this.state.staleTiles.clear());let n=this.state.keptTileLayers,a=this.state.staleTiles,o=t?.tiles??[];this.forgetRemovedTiles(o);let s=i?new Set:null;for(let t of o)this.isTileShown(t)?(s?.add(t.id),a.delete(t.id)&&r.delete(t.id)):!r.has(t.id)&&n.has(t.id)&&(r.set(t.id,n.get(t.id)),a.add(t.id));let l=super.renderLayers();for(let t of o){let i=r.get(t.id);i&&!a.has(t.id)&&n.set(t.id,i)}if(!Array.isArray(l))return l;let u=[this.collectMapFills(o),...l].flatMap(t=>t||[]).sort((t,r)=>(t.props[_x]??0)-(r.props[_x]??0)),p=i?this.state.mapPaths??=new fV:null,c=p&&s?p.collect(u,t=>s.has(t.id),_7):u;return[...this.detachGeometryLayers(c),...this.renderHeatmapLayers(o),...this.renderLabelLayers(o)]}detachGeometryLayers(t){if(!_4)return t;let r=this.state.geometrySlots,i=new Map,n=[];for(let a of t){if(!(a instanceof _0)||_3.has(a)){n.push(a);continue}let t=r?.get(a.id),o=t===a?_1.get(a):void 0;if(!o){let r=!function(t){let r=t.props,i=r[_5];if(i&&Object.keys(i).length>0)return!0;for(let i of t.props.extensions){if("TerrainExtension"===i.constructor.extensionName)return!0;let t=i.constructor.defaultProps;for(let i in t)if(t[i]?.async&&"image"===t[i].type&&r[i])return!0}return!1}(a)?function(t,r,i){try{return function(t,r,i){let n,a;t.context=r.context,t.parent=r,i&&i!==t?(t.state=i.state,n=i.props,a=function(t,r){let{dataComparator:i,_dataDiff:n}=t;return!!(i?!i(t.data,r.data):t.data!==r.data)&&(n?.(t.data,r.data)||"A new data container was supplied")}(t.props,n)):(t.initializeState(),n={},a="init"),t.updateState({props:t.props,oldProps:n,context:r.context,changeFlags:{dataChanged:a,propsChanged:"detached",updateTriggersChanged:!1,viewportChanged:!1,projectionChanged:!1,stateChanged:!1,extensionsChanged:!1,propsOrDataChanged:!0,somethingChanged:!0}});let o=[t.renderLayers()].flat(1/0).filter(t=>!!t);for(let r of o)r.parent=t;return o}(t,r,i)}catch{return[]}}(a,this,t):[];if(1!==r.length){_3.add(a),_1.delete(a),n.push(a);continue}o=[function(t,r){if(void 0!==r.props._offset)return r;let i=+!Number.isFinite(t.props._offset),n=r.clone({_offset:i});return n.parent=t,n}(a,r[0])],_1.set(a,o),_2.set(o[0],a)}i.set(a.id,a),n.push(...o)}return this.state.geometrySlots=i,n}_postUpdate(t,r){for(let i of(super._postUpdate(t,r),this.getSubLayers())){let t=_2.get(i);t&&(t.context=this.context,t.parent=this,i.parent=t)}}usesMapFills(){let t=this.context.deck?.getViews?.();return t?.length===1&&t[0]instanceof lT.A&&!t[0].props.repeat&&"web-mercator"===_J(this.state.projectionMode)&&(this.state.tilesetViews?.size??0)<=1&&!this.props.autoHighlight&&null==this.props.highlightedFeatureId&&!this.props.extensions?.length}collectMapFills(t){let{tileMapFills:r}=this.state;if(!r)return[];let i=new Map;for(let n of t){let t=r.get(n.id);if(!t)continue;let a=this.isTileShown(n);for(let r of[...t.active,...t.hidden]){let o=a&&!t.hidden.includes(r),s=r.props,l=s.styleLayerIds[0],u=i.get(l);u||(u={sources:[],sample:r},i.set(l,u)),o&&(u.sample=r),u.sources.push({tile:n,data:s.data,color:s.getFillColor,nextColor:s.getNextFillColor,visible:o,version:r})}}let n=this.state.mapFillLayers,a=new Map;for(let[t,{sources:r,sample:o}]of(this.state.mapFillLayers=a,i)){let i=n?.get(t);if(i&&i.props.data.length===r.length&&i.props.data.every((t,i)=>t.version===r[i].version&&t.tile===r[i].tile&&t.visible===r[i].visible)){a.set(t,i);continue}let s=o.props;a.set(t,new dH({id:`${this.id}-fill-range-${JSON.stringify(t)}`,data:r,styleLayerIds:s.styleLayerIds,styleLayerIndex:s.styleLayerIndex,coordinateSystem:"cartesian",pickable:s.pickable&&!s.stroked,visible:s.visible&&r.some(t=>t.visible),opacity:s.opacity,parameters:s.parameters,shadowEnabled:s.shadowEnabled,zoomPaint:s.zoomPaint??void 0,zoomPaintBucket:s.zoomPaintBucket??void 0,zoomPaintGeneration:s.zoomPaintGeneration??void 0}))}return[...a.values()]}renderHeatmapLayers(t){let r=this.props.renderHeatmapLayers;if(!r)return[];let i=this.state.tilesetViews,n=!i||i.size<=1?[[null,t=>this.isTileShown(t)]]:[...i].map(([t,r])=>[t,t=>r.isTileVisible(t)]);this.state.heatmapLayers||=new Map;let a=[];for(let[i,o]of n){let n=t.filter(t=>t.content&&o(t)&&this.state.tileHeatmapPoints?.has(t.id)),s=[],l=new Map;for(let t of function(t){let r=new Set(t.map(({index:t})=>`${t.x}/${t.y}/${t.z}`));return t.filter(({index:t})=>{for(let i=t.z-1;i>=0;i--){let n=2**(t.z-i);if(r.has(`${Math.floor(t.x/n)}/${Math.floor(t.y/n)}/${i}`))return!1}return!0})}(n))for(let[r,i]of this.state.tileHeatmapPoints.get(t.id)){s.push(r,i);let t=l.get(r);t||(t=[],l.set(r,t)),t.push(i)}let u=i??"",p=this.state.heatmapLayers.get(u),c=p&&bb(p.key,s);if(c&&p.props===this.props){a.push(...p.layers);continue}let f=c?p.points:new Map([...l].map(([t,r])=>[t,r.flat()])),d=r(f,t=>this.getSubLayerProps({id:null===i?t:`${t}-view-${i}`}));for(let t of d)_S.set(t,i);this.state.heatmapLayers.set(u,{props:this.props,key:s,points:f,layers:d}),a.push(...d)}return a}renderLabelLayers(t){let r=this.state.tilesetViews;return!r||r.size<=1?this.renderViewLabelLayers(t,null,t=>this.isTileShown(t)):[...r].flatMap(([r,i])=>this.renderViewLabelLayers(t,r,t=>i.isTileVisible(t)))}renderViewLabelLayers(t,r,i){let n=this.props.renderLabelLayers;if(!n)return[];let a=r??"";this.state.labelTiles||=new Map,this.state.labelLayers||=new Map;let o=this.state.labelTiles.get(a)||new Map,s=new Map,l=this.props.tileSize??512,{maxZoom:u}=this.props,p=null!=u&&Number.isFinite(u)?u:null;for(let r of t)for(let[t,n]of(r.content&&i(r)?this.state.tileLabelFeatures?.get(r.id):null)||[]){let i=s.get(t);i||(i={key:[p],tiles:[]},s.set(t,i)),i.key.push(r,n),i.tiles.push({index:r.index,features:n,tileBoundingBox:r.bbox??null,tileZoom:r.index?.z??null,tileMaxZoom:p,tileSize:l,tile:r})}let c=this.props.paintStyle,{tileset:f}=this.state;this.state.labelStyleLayers&&this.state.labelStyle===c&&this.state.labelTileset===f||(this.state.labelStyleLayers=new Map,this.state.labelStyle=c,this.state.labelTileset=f);let d=this.state.labelStyleLayers.get(a)||new Set,h=t.filter(t=>t.content&&i(t)),g=h.map(t=>this.state.tileLabelFeatures?.get(t.id)).filter(t=>!!t),m=h.length?Math.max(...h.map(t=>t.index.z)):null,y=t=>null===m||0===t.tiles.length||1>=Math.abs(Math.max(...t.tiles.map(t=>t.index.z))-m),v=new Set;for(let t of d){let r=s.get(t),i=o.get(t),n=!!r||g.every(r=>r.has(t));i&&n&&y(i)&&(!r||r.tiles.every(t=>0===t.features.length))&&(s.set(t,i),v.add(t))}for(let[t,r]of s){if(v.has(t))continue;if(r.tiles.every(t=>0===t.features.length)){s.delete(t);continue}let i=o.get(t);i&&bb(i.key,r.key)&&s.set(t,i)}this.state.labelTiles.set(a,s),this.state.labelStyleLayers.set(a,new Set(s.keys()));let b=this.state.labelLayers.get(a),x=new Map,w=[];for(let[t,i]of[...s].sort(([t],[r])=>t-r)){let a=v.has(t),o=b?.props===this.props||a?b?.byStyleLayer.get(t):void 0,s=o;if(!o||o.tiles!==i.tiles||o.isHidden!==a){let o=n(new Map([[t,i.tiles]]),t=>this.getSubLayerProps({id:null===r?t:`${t}-view-${r}`}),v);for(let t of o)_S.set(t,r);s={tiles:i.tiles,isHidden:a,layers:o}}x.set(t,s),w.push(...s.layers)}return this.state.labelLayers.set(a,{props:this.props,byStyleLayer:x}),w}filterSubLayer(t){var r;let{layer:i}=t;if(po(t))return!1;if(i.props.tile){if(pu(t.viewport)){let r=this.state.tilesetViews?.get(t.viewport?.id||"default");return!!r?.isTileVisible(i.props.tile)}return super.filterSubLayer(pW(t))}let n=_S.get(i);return null==n||n===(r=t.viewport,r?.id||"default")}getTileData(t){let{data:r,fetch:i,getTileData:n}=this.props;if(n)return Promise.resolve(n(t));let a="string"==typeof r||Array.isArray(r)?(0,M.g8)(r,t):null;if(!a)return Promise.reject(Error("Invalid MVT URL template"));let o=this.getLoadOptions();return Promise.resolve(i(a,{propName:"data",layer:this,signal:t.signal,loadOptions:{...o,mimeType:"application/x-protobuf",mvt:{...o?.mvt,shape:"geojson-table",coordinates:"local",tileIndex:t.index}}})).then(t=>t?.shape==="geojson-table"?t.features:t)}getSubLayerPropsByTile(t,r){let{uniqueIdProperty:i,highlightedFeatureId:n}=this.props,a=this.state,o=null!=n,s=o?n:a.hoveredFeatureId;return{clipBounds:_Y,highlightedObjectIndex:null==s?-1:(Array.isArray(r?.props.data)?r.props.data:d0(t.content)||[]).findIndex(t=>(i?t.properties?.[i]:t.id)===s&&(o||t.properties?.layerName===a.hoveredFeatureLayerName)),highlightColor:a.highlightColor||this.props.highlightColor}}_updateAutoHighlight(t){let r=t.object,{uniqueIdProperty:i}=this.props,n="function"==typeof this.props.highlightColor?this.props.highlightColor(t):this.props.highlightColor;this.setState({hoveredFeatureId:r?i?r.properties?.[i]:r.id:null,hoveredFeatureLayerName:r?.properties?.layerName,highlightColor:n})}getPickingInfo(t){var r;let i,n,a,o=function(t,r){let i=t&&fN.get(t)?.find(t=>t.visible&&r>=t.start&&r<t.end);if(!i?.source)return null;let n=r-i.start;return{layer:i.source,index:n,object:i.source.props.data[n]}}(t.sourceLayer,t.info.index);o&&(t.info.index=o.index,t.info.object=o.object,t={...t,sourceLayer:o.layer});let{sourceLayer:s}=t,l=t.info.index,u=s?.props.coordinateSystem;s&&!s.props.tile?(u=pp(this.context.viewport)?"lnglat":"cartesian",(i=super.getPickingInfo({...t,sourceLayer:{props:{tile:t.info.tile,coordinateSystem:u}}})).sourceTileSubLayer=s):i=super.getPickingInfo(t),i.object&&"cartesian"===u&&(i.object=fT([i.object],i.sourceTile.index,!1)[0]);let p=(r=s?.props,n=r?.[_w]??(r?.styleLayer?[r.styleLayer.id]:void 0),a=r?.[__],n?.[a?a[l]:0]);if(i.object&&void 0!==p){let{styleSourceId:t,styleSource:r}=this.props;i.basemapFeature=function(t,r,i,n){let{layerName:a,...o}=t.properties||{},s=i?.type==="vector",l=s&&"string"==typeof a?a:void 0;return{id:mc(t,i,l),source:r,sourceLayer:l,styleLayerId:n,properties:s?o:t.properties||{}}}(i.object,t??"",r,p)}return i}renderSubLayers(t){if(!this.isTileShown(t.tile))return this.state.staleTiles?.add(t.tile.id),[];this.state.zoomPaintContext||=new _R;let{zoomPaintContext:r}=this.state;r.setStyle(this.props.paintStyle);let i=new Map;this.state.tileLabelFeatures||=new Map,this.state.tileLabelFeatures.set(t.tile.id,i),t[_Z]=i;let n=new Map;this.state.tileHeatmapPoints||=new Map,this.state.tileHeatmapPoints.set(t.tile.id,n),t[_K]=n;let a=this.state.keptTileLayers?.get(t.tile.id),o=this.props.paintStyle,s=this.state.tileMapFills?.get(t.tile.id),l=s&&s.style===o?[...s.active,...s.hidden]:[],u=this.state.tileMapFills?[]:void 0,p={...t,[_T]:r,mapFills:u,[_M]:this.context.device?.type==="webgpu",[_6]:a?new Map([...a,...l].map(t=>[t.id,t])):void 0,[_P]:!!this.props.autoHighlight};if(pu(this.context.viewport))return this.renderProjectedSubLayers(p);let c=t.data?this.renderTileSubLayers(p):null;if(u){let r=new Set(u.map(t=>t.id));this.state.tileMapFills.set(t.tile.id,{style:o,active:u,hidden:l.filter(t=>!r.has(t.id))})}return c}renderTileSubLayers(t){let{x:r,y:i,z:n}=t.tile.index,a=512/2**n,o=pl(this.context.viewport);return super.renderSubLayers({...t,autoHighlight:!1,data:o?fT(d0(t.data)||[],t.tile.index,!1):t.data,modelMatrix:o?new T.k:new T.k().scale([a,-a,1]),coordinateOrigin:o?[0,0,0]:[a*r,512-a*i,0],coordinateSystem:o?"lnglat":"cartesian",extensions:o?t.extensions:[...t.extensions||[],new lg.A]})}renderProjectedSubLayers(t){return t.data?super.renderSubLayers({...t,autoHighlight:!1,data:fT(d0(t.data)||[],t.tile.index),modelMatrix:new T.k,coordinateOrigin:[0,0,0],coordinateSystem:"lnglat"})??[]:[]}_getTilesetOptions(){return{...super._getTilesetOptions(),adapter:p0()}}_onTileLoad(t){this.forgetTile(t),super._onTileLoad(t)}_onTileError(t,r){this.forgetTile(r),super._onTileError(t,r)}_onTileUnload(t){this.state.keptTiles?.delete(t.id),this.forgetTile(t),super._onTileUnload(t)}forgetRemovedTiles(t){let r=new Map(t.map(t=>[t.id,t]));this.state.keptTiles?.forEach((t,i)=>{r.get(i)!==t&&(this.forgetTile(t),this.state.tileLayers.delete(i))}),this.state.keptTiles=r}forgetTile(t){this.state.keptTileLayers?.delete(t.id),this.state.staleTiles?.delete(t.id),this.state.tileLabelFeatures?.delete(t.id),this.state.tileHeatmapPoints?.delete(t.id),this.state.tileMapFills?.delete(t.id)}finalizeState(){super.finalizeState(),this.releaseSourceTileset(),this.state.zoomPaintContext?.destroy()}releaseSourceTileset(){let t=this.state.sourceTilesetOwner;t&&(t.consumers.delete(this.state),t.consumers.size||t.tileset.finalize(),this.state.sourceTilesetOwner=void 0)}getSubLayerProps(t){let r=super.getSubLayerProps(t);return"deck"===this.props.extrusionLighting?{...r,shadowEnabled:!1}:r}static layerName="StyledMVTLayer";static defaultProps={...L.A.defaultProps,...V.defaultProps,loaders:[lh.h],fetch:cl,uniqueIdProperty:"",highlightedFeatureId:null,renderLabelLayers:{type:"function",optional:!0,value:null,compare:!1},renderHeatmapLayers:{type:"function",optional:!0,value:null,compare:!1}}},_Q=t=>fq(t.geometry.coordinates),_0=class extends L.A{static layerName="StyledGeoJsonLayer";get isLoaded(){let t=f$.get(this);if(t)return t.isLoaded;let r=_1.get(this);return r?r.every(t=>t.isLoaded):super.isLoaded}getSubLayers(){return _1.get(this)??super.getSubLayers()}static defaultProps={...L.A.defaultProps,drawsLineStrings:!0};getSubLayerClass(t,r){let i=super.getSubLayerClass(t,r);return i===lV.A?yu:i===Y.A?yp:i}clone(t){if(_9.has(this)){_9.delete(this);let r=this.props;if(Object.keys(t).every(i=>r[i]===t[i]))return this}let r=super.clone(t),i=_8.get(this);return i&&_8.set(r,"tile"in t?i:{...i,...t}),r}filterSubLayer(t){if(this.props.mapFill&&!t.isPicking&&(t.layer instanceof Y.A||this.props.mapFillPickOnly))return!1;let{deferredZoomPaint:r,zoomPaint:i,zoomPaintGeneration:n,zoomPaintBucket:a,filled:o,stroked:s}=this.props;return(!r||!!i?.isVisible(dt(pm(t.viewport),n?.zoom),a??void 0,o,s))&&super.filterSubLayer(t)}updateState(t){super.updateState(t);let r=this.state,{binary:i,layerProps:n}=r;if(i||!n?.polygons)return;let a=!!t.changeFlags.dataChanged;if(a){n.polygons.getPolygon=_Q;let t=n.polygonsOutline;if(this.props.filled&&t?.data){let r=function(t,r){let i=new Set;for(let t of r){let r=t.geometry.coordinates;if(r.length>500){let t=new Set(fq(r));for(let n of r)t.has(n)||i.add(n)}}return i.size>0?t.filter(t=>!i.has(t.geometry.coordinates)):t}(t.data,n.polygons.data);r!==t.data&&(t.data=r,delete t._dataDiff)}r.fillRows=n.polygons.data,r.pathRows={lines:n.lines?.data,polygonsOutline:t?.data}}let o=this.getWorkerTrianglesProjection();!this.props.mapFill&&(a||o!==r.fillProjection)&&(r.fillProjection=o,this.updateFillTriangles(n.polygons,r.fillRows,o));let s=this.getWorkerPathsProjection();if(a||s!==r.pathProjection)for(let t of(r.pathProjection=s,["lines","polygonsOutline"]))n[t]&&function(t,r,i){let n=r&&i?function(t,r){if(0===t.length)return null;let i=[],n=0;for(let a of t){let t=a.geometry?.coordinates,o=t&&"object"==typeof t?dV.get(t):void 0;if(!o||o.paths.projection!==r)return null;let{pathStarts:s}=o.paths,l=s[o.index+1]-s[o.index];if(0===l)return null;n+=l,i.push(o)}let a=new Float64Array(3*n),o=new Uint32Array(t.length+1),s=0;i.forEach(({paths:t,index:r},i)=>{let n=3*t.pathStarts[r],l=3*t.pathStarts[r+1];a.set(t.positions.subarray(n,l),s),s+=l-n,o[i+1]=s/3});let l=t.slice();return l.startIndices=o,l.attributes={getPath:{value:a,size:3}},l}(r,i):null;if(n)t.data=n,t.coordinateSystem=i;else{if(!r||t.data===r)return;t.data=r,delete t.coordinateSystem}delete t._dataDiff}(n[t],r.pathRows?.[t],s)}updateFillTriangles(t,r,i){let n=r&&void 0!==i?f4(r,i):null;if(n)t.data=n,t._normalize=!1,i?t.coordinateSystem=i:delete t.coordinateSystem;else{if(!r||t.data===r)return;t.data=r,delete t._normalize,delete t.coordinateSystem}delete t._dataDiff}getWorkerTrianglesProjection(){let{filled:t,extruded:r,coordinateSystem:i}=this.props;if(t&&!r){if("cartesian"===i)return null;if("lnglat"===i&&this.context.device?.type!=="webgpu")return pT(this.context.viewport)?.crs}}getWorkerPathsProjection(){let{extruded:t,coordinateSystem:r}=this.props;if(!t&&"lnglat"===r&&this.context.device?.type!=="webgpu")return pT(this.context.viewport)?.crs}shouldRenderSubLayer(t,r){let i=this.props.pickable&&this.props.stroked;return!t.startsWith("points-")&&("polygons-fill"!==t||!!this.props.filled&&(!this.props.mapFill||!!i))&&("polygons-stroke"!==t||!!this.props.stroked)&&("linestrings"!==t||!!this.props.drawsLineStrings)&&super.shouldRenderSubLayer(t,r)}},_1=new WeakMap,_2=new WeakMap,_3=new WeakSet,_4=!0,_5=Symbol.for("asyncPropOriginal"),_6="previousTileLayers",_8=new WeakMap,_9=new WeakSet;function _7(t,r,i=3,n=!0){let a=Object.keys(t);if(a.length!==Object.keys(r).length)return!1;for(let o of a){if(!(o in r))return!1;let a=t[o],s=r[o],l=n&&o.startsWith("get")&&"function"==typeof a&&"function"==typeof s;if("data"===o?a!==s:!l&&!function t(r,i,n=3){if(r===i)return!0;if(0===n||!r||!i||"object"!=typeof r||"object"!=typeof i)return!1;if(Array.isArray(r)||ArrayBuffer.isView(r)){if(!(Array.isArray(i)||ArrayBuffer.isView(i))||r.length!==i.length)return!1;for(let a=0;a<r.length;a++)if(!t(r[a],i[a],n-1))return!1;return!0}return Object.getPrototypeOf(r)!==Object.prototype?r.constructor===i.constructor&&"function"==typeof r.equals&&r.equals(i):Object.getPrototypeOf(i)===Object.prototype&&_7(r,i,n-1,!1)}(a,s,i))return!1}return!0}function Se(t,r,i){let n=t[_6]?.get(r.id),a=n&&_8.get(n);if(a&&_7(r,a)){let t=n.props.zoomPaintGeneration;return t&&void 0!==i&&(t.zoom=i),_9.add(n),n}let o=new _0(void 0===i?r:{...r,zoomPaintGeneration:{zoom:i}});return _8.set(o,r),o}function St(t){return"function"!=typeof t.value&&!(t.value[3]>0)}function Sr(t){return Error(`Cannot insert layers before non-existing style layer "${t}"`)}function Si({props:t,styleLayer:r,features:i,config:n,mode:a,zoom:o,opacity:s,paint:l,collisionPriorityRange:u,spriteAtlases:p,loadOptions:c,fontFamily:f,glyphs:d,labelPlacement:h,tiles:g}){return new wd({..._D(t),id:g?t.id:_L(t.id,r.id),...g?{tiles:g}:{data:i},config:n,mode:a,styleLayer:r,collisionPriorityRange:u,spriteAtlases:p,iconLoadOptions:c,fontFamily:f,glyphs:d,labelPlacement:h,tileBoundingBox:t.tile?.bbox??null,tileZoom:t.tile?.index?.z??null,tileMaxZoom:Number.isFinite(t.maxZoom)?t.maxZoom:null,tileSize:t.tileSize??null,zoom:de(o),textColor:dl(l["text-color"]??wY,s),billboard:!0})}function Sn([t,r,i]){let n=r??ft("line-join"),a=Number(i??ft("line-miter-limit")),o="miter"===n&&Number.isFinite(a)?Math.max(0,a-1):0;return{lineCapRounded:(t??ft("line-cap"))==="round",lineCapSquare:"square"===t,lineJointRounded:"round"===n,lineMiterLimit:"bevel"===n?.05:o}}function Sa(t,r){return ds(t,["line-cap","line-join","line-miter-limit"],r,Sn)}var So=new WeakMap;function Ss(t,r,i){let n=_m(t,r),a=`${i}-translate`,o=`${i}-translate-anchor`;return{fillTranslate:n[a]??ft(a),fillTranslateAnchor:n[o]??ft(o)}}function Sl(t){return"fill"===t.type&&t.paint?.["fill-outline-color"]!==void 0}var Su=ft("fill-color");function Sp(t,r){let i="line"===t.type,n=Sl(t);return{lineWidth:i?{names:["line-width"],combine:([t])=>Math.max(0,Number(t??1))}:null,lineColor:{names:i?["line-color","line-opacity"]:[n?"fill-outline-color":"fill-color","fill-opacity"],combine:([t,r])=>dl(t??(i?wX:n?void 0:Su),r??1)},fillColor:{names:["fill-color","fill-opacity"],combine:([t,i])=>{var n;return n=dl(t??Su,i??1),"globe"!==r?n:[n[0],n[1],n[2],255]}}}}function Sc(t,r,i){return"fill"===t.type&&(Sl(t)||t.paint?.["fill-pattern"]===void 0&&"globe"!==r)&&!1!==i}function Sf(t,r,i,n,a){let o=Sp(t,r),s=r=>ds(t,r.names,i,r.combine,a),l="fill"===t.type&&t.paint?.["fill-pattern"]!==void 0?n?s({names:["fill-opacity"],combine:([t])=>dl([255,255,255,1],t??1)}):{value:wQ}:s(o.fillColor),u=fs(t,"fill-antialias")?.evaluate(de(i)),p=Sc(t,r,u);return{fillColor:l,lineColor:s(o.lineColor),lineWidth:o.lineWidth?s(o.lineWidth):{value:+!!p},hasOutline:p}}function Sd({styleLayer:t,features:r,mode:i,zoom:n,depthTested:a,lineShape:o,pattern:s,featureState:l,lineMetrics:u}){var p,c;let f="line"===t.type,d="fill"===t.type,h=Sf(t,i,n,s,l),{fillColor:g,hasOutline:m}=h,y=f&&(t.paint?.["line-offset"]!==void 0||t.paint?.["line-gap-width"]!==void 0),v=f?s:void 0,b=f&&!v?(p=t,c=u,p.paint?.["line-gradient"]===void 0?null:c?function(t){let r=t.paint?.["line-gradient"],i=yD.get(t);if(i&&i.value===r)return i.ramp;let n=void 0===r?null:fs(t,"line-gradient"),a=null;if(n){let t=Array.isArray(r)&&"step"===r[0],i=t?2048:256,o=new Uint8ClampedArray(4*i);for(let t=0;t<i;t++){let r=n.evaluateWithGlobals({zoom:0,lineProgress:t/(i-1)});r&&o.set([r[0],r[1],r[2],Math.round(255*r[3])],4*t)}a={image:"u"<typeof ImageData?{data:o,width:i,height:1}:new ImageData(o,i,1),textureParameters:{minFilter:t?"nearest":"linear",magFilter:t?"nearest":"linear",mipmapFilter:"none"}}}return yD.set(t,{value:r,ramp:a}),a}(p):(_e.has(p.id)||(_e.add(p.id),Q.A.warn(`[BasemapLayer] layer "${p.id}" sets line-gradient, which needs a GeoJSON source with lineMetrics; drawn in line-color`)()),null)):null,x=b||v?ds(t,["line-opacity"],n,([t])=>dl([255,255,255,1],t??1),l):h.lineColor,w=f&&t.paint?.["line-dasharray"]!==void 0&&!v&&!(b&&y),_=f&&t.paint?.["line-blur"]!==void 0?ds(t,["line-blur"],n,([t])=>Math.max(0,Number(t)||0),l):null,S=_&&("function"!=typeof _.value||!(w&&(y||b)||v&&y))?_:null,P=null!==S,L=P&&t.paint?.["line-gap-width"]!==void 0,T=L?ds(t,["line-width","line-gap-width","line-blur"],n,([t,r,i])=>yA(Math.max(0,Number(t??1)),Number(r??0),Math.max(0,Number(i)||0)),l):h.lineWidth,M=w?ds(t,["line-dasharray"],Math.floor(n),([t])=>(function(t){if(!Array.isArray(t))return[0,0];let r=0,i=0,n=Array.from(t,(t,n)=>{let a=Number(t),o=Number.isFinite(a)?Math.max(0,a):0;return n%2==0?r+=o:i+=o,o});if(i<=0||!Number.isFinite(Math.fround(2*(r+i))))return[0,0];let a=function(t){if(Math.ceil(t.length/2)>32)return -1;let r=t.join(","),i=yz.get(r);if(void 0!==i)return i;if(yC.length>=4096)return yO||(yO=!0,Q.A.warn("[BasemapLayer] The dash atlas holds 4096 patterns. New line-dasharray patterns draw as one dash and one gap per period.")()),-1;let n=[],a=0,o=0;for(let[r,i]of t.entries()){let t=a+2*i;r%2==0&&(n.push([a,t]),o+=2*i),a=t}let s=yC.length;return yC.push({intervals:n,period:a,dashLength:o}),yz.set(r,s),s}(n),o=yC[a];return o?[o.period,-(a+1)]:[2*r,2*i]})(t),l):null,A=y?ds(t,["line-offset","line-gap-width","line-width","line-blur"],n,([t,r,i,n])=>[Number(t??0),Math.max(0,Number(r??0)),Math.max(0,Number(i??1)),P?Math.max(0,Number(n)||0):0],l):null,z=L?ds(t,["line-offset"],n,([t])=>Number(t??0),l):null,C=y?ds(t,["line-gap-width"],n,([t])=>Number(t??0),l):null,k=d&&(t.paint?.["fill-pattern"]!==void 0||t.paint?.["fill-translate"]!==void 0),O=f&&t.paint?.["line-translate"]!==void 0,E=d&&!St(g),I=(f||m)&&!St(x)&&0!==T.value;return{styleLayer:t,features:r,zoom:n,isLine:f,isFill:d,drawsFill:E,drawsLines:I,featureState:l,fillColor:g,lineColor:x,lineWidth:T,dashArray:M,lineOffset:A,gapWidth:C,lineBlur:S,gapOffset:z,isBlurredGap:L,hasFillStyle:k,hasLineTranslate:O,lineShape:o,pattern:s,lineGradient:b,linePatternWidth:v?ds(t,["line-width"],Math.floor(n),([t])=>Math.max(0,Number(t??1)),l):null,depthTested:a}}function Sh(t){return _E.some(r=>t.paint?.[r]!==void 0&&fs(t,r)?.isZoomDependent)}function Sg(t,r=!1){if(r&&(t.hasLineTranslate||(t.dashArray||"function"==typeof t.lineWidth.value||"function"==typeof t.lineColor.value||"function"==typeof t.fillColor.value)&&!Sh(t.styleLayer)))return!1;let i=t.styleLayer.paint;return!(t.lineOffset||t.hasFillStyle||i?.["line-blur"]!==void 0||i?.["line-gradient"]!==void 0||i?.["line-pattern"]!==void 0)}function Sm(t,r){if(void 0!==t.deferredPaint)return;t.deferredPaint=null;let i=t.isFill&&!t.drawsFill,n=!t.drawsLines&&(t.isLine||1===t.lineWidth.value);if(!i&&!n)return;let a=i=>Sf(t.styleLayer,r,i,void 0,t.featureState),o=de(t.zoom),s=a(o+.25),l=i&&!St(s.fillColor),u=n&&(0!==t.lineWidth.value||0!==s.lineWidth.value)&&(!St(t.lineColor)||!St(s.lineColor));if(!u&&t.isLine&&0===t.lineWidth.value){let t=a(o-.25);u=0!==t.lineWidth.value&&!St(t.lineColor)}(l||u)&&(t.deferredPaint={fill:l,line:u})}function Sy(t,r=!1){var i;let n=(i=t).isFill?i.drawsLines||i.deferredPaint?.line||i.hasFillStyle?null:"fill":i.lineOffset||i.lineBlur||i.lineGradient||i.pattern||i.hasLineTranslate||!i.lineShape?null:`line-${Sv(i.lineShape)}`;return null!==n&&r&&!Sg(t,!0)?`${n}-attributes`:n}function Sv({lineCapRounded:t,lineCapSquare:r,lineJointRounded:i,lineMiterLimit:n}){return`${r?"square":t}-${i}-${n}`}var Sb=new WeakMap;function Sx(t){let r=Sb.get(t);if(!r||r.length!==t.length){for(let i of(r={polygons:!1,lines:!1,length:t.length},t)){let t=i.geometry?.type;r.polygons||="Polygon"===t||"MultiPolygon"===t||"GeometryCollection"===t,r.lines||="LineString"===t||"MultiLineString"===t||"GeometryCollection"===t}Sb.set(t,r)}return r}var Sw=new WeakMap;function S_(t,r){if(1===t.length)return t[0];let i=t.map(t=>t.value),n=t.map(t=>"function"==typeof t.value?`f:${JSON.stringify(t.updateTrigger??null)}`:`c:${JSON.stringify(t.value)}`);return i.every(t=>"function"!=typeof t)&&n.every(t=>t===n[0])?{value:i[0]}:{value:(t,{index:n})=>{let a=i[r[n]];return"function"==typeof a?a(t):a},updateTrigger:n.join("|")}}function SS({props:t,styles:r,mode:i,idSuffix:n=""}){var a,o;let s,l,u,p,c=t[_T],f=!!(c&&r.length<=64&&(t[_M]?r.every(t=>Sg(t,!0))&&r.some(({styleLayer:t})=>Sh(t)):Sg(r[0])));f&&r.forEach(t=>Sm(t,i));let d=r.filter(t=>t.drawsFill||t.drawsLines||f&&t.deferredPaint);if(0===d.length)return null;let[h]=d,g=d.some(t=>t.drawsFill||f&&t.deferredPaint?.fill),m=d.some(t=>t.drawsLines||f&&t.deferredPaint?.line),y=f&&!d.some(t=>t.drawsFill||t.drawsLines),{isFill:v,lineShape:b,lineOffset:x,gapWidth:w,depthTested:_,lineBlur:S,gapOffset:P,isBlurredGap:L,hasFillStyle:T,hasLineTranslate:M,pattern:A,lineGradient:z,linePatternWidth:C,zoom:k}=h,O=v?void 0:A;if(!g&&!m)return null;let E=_D(t),I=_b(t.data),F=1===d.length?h.styleLayer.id:d.map(t=>t.styleLayer.id),{data:R,partIndices:D}=1===d.length?{data:h.features,partIndices:[]}:function(t,r,i){let n=Sw.get(t);n||(n=new Map,Sw.set(t,n));let a=n.get(r);if(a&&a.parts.length===i.length&&a.parts.every((t,r)=>t===i[r]&&a.lengths[r]===t.length))return a;let o=i.flat(),s=new Uint16Array(o.length),l=0;i.forEach((t,r)=>{s.fill(r,l,l+t.length),l+=t.length});let u={parts:i,lengths:i.map(t=>t.length),data:o,partIndices:s};return n.set(r,u),u}(I,JSON.stringify(F),d.map(t=>t.features)),j=t=>S_(d.map(t),D),$=c&&f?c.get(d.map(t=>t.styleLayer),i):null,N=(t,r)=>$&&"function"!=typeof t.value?{value:r}:t,B=j(t=>N(t.fillColor,wQ)),G=j(t=>N(t.lineColor,wQ)),W=j(t=>N(t.lineWidth,1)),U=$?d.map(t=>(function(t,r){let{styleLayer:i,zoom:n,featureState:a}=t,o=Sp(i,r),s=(t,r)=>{if(!t)return;let o=t.names.map(t=>fs(i,t));if(o.some(t=>t?.isFeatureDependent)&&o.some(t=>t?.isZoomDependent)){let o=de(n),{value:s}=ds(i,t.names,o+.25,t.combine,a,{exactZoom:!0,stepZoom:o});return{value:s,updateTrigger:r.updateTrigger}}};return{lineWidth:s(o.lineWidth,t.lineWidth),lineColor:t.drawsLines||t.deferredPaint?.line?s(o.lineColor,t.lineColor):void 0,fillColor:t.isFill?s(o.fillColor,t.fillColor):void 0}})(t,i)):[],H=U.some(t=>t.lineWidth||t.lineColor||t.fillColor),V=(t,r,i)=>S_(d.map((n,a)=>t(U[a])??N(r(n),i)),D),Z=H?V(t=>t.lineWidth,t=>t.lineWidth,1):void 0,q=H?V(t=>t.lineColor,t=>t.lineColor,wQ):void 0,K=H&&v?V(t=>t.fillColor,t=>t.fillColor,wQ):void 0,J=d.some(t=>t.dashArray)?j(t=>t.dashArray??w1):null,Y=!!(J&&H),X=Y&&Z&&q?(t,r)=>{var i;let n=Z.value,a=q.value;return[D[r.index]??0,"function"==typeof n?n(t,r):n,...(i="function"==typeof a?a(t,r):a,dx.set(i),[256*dx[0]+dx[1],256*dx[2]+dx[3]])]}:void 0,Q=x?.value,ee=w&&("function"==typeof w.value||w.value>0),et=t=>"function"==typeof Q?Q(t):Q,er=t=>r=>{let[i,n,a,o]=et(r);return function(t,r,i,n,a=0){if(!(i>0))return 0;let o=yA(i,r,a),s=r>0?r/2+i-o/2:0;return r>0&&.01>Math.abs(s)&&(s=.01),(t+n*s)/o}(i,n,a,t,o)},ei=t=>r=>{let[,i,n]=et(r);return i>0&&n>0?t*(i/2+n):0},en="function"==typeof Q?x?.updateTrigger:Q,ea=!!(ee&&b?.lineCapRounded&&!J&&!v),eo=t=>P&&"function"!=typeof P.value?{blurGapSide:t,blurGapOffset:P.value}:{},es=J&&L&&x?(s=([t,r],[,i,n,a])=>{let o=yA(n,i,a),s=o>0?n/o:1;return[t*s,r<0?r:r*s]},l=J.value,u=x.value,"function"!=typeof l&&"function"!=typeof u?{value:s(l,u)}:{value:t=>s("function"==typeof l?l(t):l,"function"==typeof u?u(t):u),updateTrigger:[..."function"==typeof l?[J.updateTrigger]:l,..."function"==typeof u?[x.updateTrigger]:u]}):J,el=m&&!v,eu=m&&v,ep=$&&v&&t[_M]?eu?_i:_r:eu?_t:void 0,ec=eu&&t.mapFills&&!t[_M]&&1===d.length&&!T&&!H&&E.extensions?.length===1&&E.extensions[0]instanceof lg.A,ef=!v&&M,ed=el&&b&&(b.lineCapSquare||!x&&!b.lineJointRounded&&b.lineMiterLimit+1<1e3),eh=J||x||el||$||ef?[...E.extensions||[],...J?[x?w3:w0,w4]:[],...!J&&x?[w2]:[],...$?[Y?_O:H?_k:_A]:[],...el?["function"==typeof S?.value?w8:w6]:[],...ed?[w5]:[],...z?[w9]:[],...O?[w7]:[],...ef?[_o]:[]]:null,eg=v&&T?(a=h.styleLayer,o=eh??E.extensions,p=a.paint?.["fill-translate"]!==void 0,A||p?{extensions:[...o||[],...A?[_n]:[],...p?[_o]:[]],...A?yo(A,k):{},...p?Ss(a,k,"fill"):{}}:{}):{},em={...E,id:`${_L(t.id,F)}${n}`,[_w]:d.map(t=>t.styleLayer.id),[__]:1===d.length?null:D,data:R,stroked:m,filled:g,...t.mapFills&&g&&v&&!T&&1===d.length&&(!m||h.styleLayer.paint?.["fill-outline-color"]===void 0)?{mapFill:!0}:{},drawsLineStrings:m,getFillColor:v?B.value:[0,0,0,0],getLineColor:G.value,getLineWidth:W.value,...eh?{extensions:eh}:{},...ep?{_subLayerProps:ec?{...ep,"polygons-stroke":$?_C:_z}:ep}:{},...$?{zoomPaint:$,...y?{deferredZoomPaint:y}:{},...H?{zoomPaintBucket:de(k),getNextLineWidth:Z?.value,getNextLineColor:q?.value,...K?{getNextFillColor:K.value}:{},...X?{getNextDashedPaint:X}:{}}:{},getStylePart:1===d.length?0:(t,{index:r})=>D[r]}:{},lineAntialiasing:el,...el?{getBlur:S?S.value:0}:{},...eo(1),...eg,...z?{lineGradientImage:z.image,textureParameters:z.textureParameters,getLineClip:yj}:{},...O&&C?{...function(t,r){let{image:i,mapping:n}=yt(t);return{linePatternAtlas:i,linePatternMapping:n,linePatternPixelsPerUnit:2**Math.floor(r),textureParameters:m7,getLinePattern:t.getFillPattern}}(O,k),getLinePatternWidth:C.value}:{},...ef?Ss(h.styleLayer,k,"line"):{},...Q?{getOffset:er(1)}:{},...ee?{getGapEdge:ei(1)}:{},...es?{getDashArray:es.value,dashJustified:!1}:{},updateTriggers:{getFillColor:v?B.updateTrigger:void 0,getFillPatternScale:A?Math.floor(k):void 0,getLineColor:G.updateTrigger,getLineWidth:W.updateTrigger,...H?{getNextLineWidth:Z?.updateTrigger,getNextLineColor:q?.updateTrigger,getNextFillColor:K?.updateTrigger,...Y?{getNextDashedPaint:[Z?.updateTrigger,q?.updateTrigger,...d.flatMap(({styleLayer:{paint:t}})=>[t?.["line-width"],t?.["line-color"],t?.["line-opacity"]])]}:{}}:{},getDashArray:es?.updateTrigger,getOffset:en,getGapEdge:ee?en:void 0,getBlur:S?.updateTrigger,getLinePattern:O?Math.floor(k):void 0,getLinePatternWidth:C?.updateTrigger},lineWidthUnits:"pixels",lineWidthMinPixels:0,lineCapRounded:!1,lineJointRounded:!1,...b,...ea?{lineCapRounded:!1}:{},getPointRadius:0,pointRadiusMinPixels:0,parameters:wW(i,_)},ey=Se(t,em,$?k:void 0);if(ey.props.mapFill)return t.mapFills.push(ey),m?ey:null;if(!ee)return ey;let ev=w.value,eb=d[0].lineWidth.value,ex=t=>{let[,r,i]=et(t);return r>0&&i>0?r+2*i:i},ew=ea?[Se(t,{...em,id:`${em.id}-gap-cap`,lineCapRounded:!0,offsetCapRing:!0,getLineWidth:ex,getOffset:t=>{let r=ex(t);return r>0?et(t)[0]/r:0},getGapEdge:t=>Math.max(0,et(t)[1])/2,blurGapSide:0,blurGapOffset:0,updateTriggers:{...em.updateTriggers,getLineWidth:en,getOffset:en,getGapEdge:en}})]:[];return[ey,Se(t,{...em,id:`${em.id}-gap`,getOffset:er(-1),getGapEdge:ei(-1),...eo(-1),..."function"==typeof ev?{getLineWidth:t=>ev(t)>0?"function"==typeof eb?eb(t):eb:0,updateTriggers:{...em.updateTriggers,getLineWidth:["function"==typeof eb?W.updateTrigger:eb,w.updateTrigger]}}:{}}),...ew]}var SP=new WeakMap;function SL(t,r){let i=Math.max(0,Number(t??0)||0);return[Math.min(Math.max(0,Number(r??0)||0),i),i]}function ST({props:t,mode:r,depthTested:i,styleLayer:n,features:a,zoom:o,light:s=w_,featureState:l},u,p=!1){var c;let f=_m(n,o),d=ds(n,["fill-extrusion-color"],o,([t])=>dl([...(t??wX).slice(0,3),1]),l),h=ds(n,["fill-extrusion-height","fill-extrusion-base"],o,([t,r])=>SL(t,r)[0],l),g=ds(n,["fill-extrusion-height","fill-extrusion-base"],o,([t,r])=>{let[i,n]=SL(t,r);return n-i},l),m=_D(t),y=n.paint?.["fill-extrusion-translate"]!==void 0,v=_L(t.id,n.id),b=!!(c=t.modelMatrix)&&c[0]*c[5]-c[1]*c[4]<0,x="deck"===t.extrusionLighting,w=!x||!!u,_=_p;return u&&(_=p?b?_h:_d:b?_f:_c),"map"!==r||i||(_={..._,depthBias:0}),Se(t,{...m,id:u?`${v}-pattern-${u.atlasIndex}${p?"-depth":""}`:v,...p?{[_x]:(m[_x]??0)-.5,pickable:!1}:{},[_w]:[n.id],data:function(t,r,i){let{value:n}=i;if(0===n)return t;let a=[r.paint?.["fill-extrusion-base"],r.paint?.["fill-extrusion-height"],"function"==typeof n?i.updateTrigger:n],o=SP.get(t);o||(o=new WeakMap,SP.set(t,o));let s=o.get(r);if(s&&s.key.every((t,r)=>t===a[r]))return s.features;let l=t.map(t=>{let r;return"Polygon"===(r=t.geometry?.type)||"MultiPolygon"===r?"function"==typeof n?n(t):n:0});if(s&&s.bases.every((t,r)=>t===l[r]))return s.key=a,s.features;let u=!1,p=t.map((t,r)=>{let i=l[r];return 0===i?t:(u=!0,{...t,geometry:{...t.geometry,coordinates:function t(r,i){return"number"==typeof r[0]?[r[0],r[1],i]:r.map(r=>t(r,i))}(t.geometry.coordinates,i)}})}),c=u?p:t;return o.set(r,{key:a,bases:l,features:c}),c}(a,n,h),opacity:(m.opacity??1)*(f["fill-extrusion-opacity"]??1),extruded:!0,filled:!0,stroked:!1,drawsLineStrings:!1,wireframe:!1,getFillColor:u?SA:d.value,getElevation:g.value,updateTriggers:{getFillColor:u?void 0:d.updateTrigger,getElevation:[g.updateTrigger,n.paint?.["fill-extrusion-height"],n.paint?.["fill-extrusion-base"]],...u?{getFillPatternScale:Math.floor(o),getFillPatternOffset:Math.floor(o)}:{}},getPointRadius:0,pointRadiusMinPixels:0,parameters:_,...x?{shadowEnabled:!p}:{},extensions:[...m.extensions||[],...u?[_a]:[],...w?[SM]:[],...u?[Sz]:[],...y?[_o]:[]],...u?{...yo(u,o),getFillPatternOffset:function(t,r){let i=512*2**Math.floor(r),n=(r,n)=>{let a=i*n/t.atlas.mapping[r].height;return[0,a-Math.floor(a)]},{getFillPattern:a,getPixelRatio:o}=t;return"string"==typeof a&&"number"==typeof o?n(a,o):t=>n("string"==typeof a?a:a(t),"number"==typeof o?o:o(t))}(u,o)}:{},...y?Ss(n,o,"fill-extrusion"):{},...w?{fillExtrusionLight:s,fillExtrusionVerticalGradient:f["fill-extrusion-vertical-gradient"]??!0}:{}})}var SM=new wA,SA=[255,255,255,255],Sz=new wF,SC=new WeakMap;function Sk(t,r){let i=t?.light;if(!i||"object"!=typeof i)return w_;let n=de(r),a=SC.get(i);if(a&&a.zoomBucket===n)return a.light;let{anchor:o,position:s,color:l,intensity:u}=function(t,r){let i=t&&"object"==typeof t?t:{},n=fd.get(i);if(!n){for(let t of(n=new Map,ff)){let r=null;if(void 0!==i[t])try{r=iS(i[t],ee.light[t])}catch(r){c1(`light.${t}`,i[t],r)}n.set(t,r)}fd.set(i,n)}let a={};for(let t of ff){let i=n.get(t),o=i?i.evaluate({zoom:r}):ee.light[t].default;a[t]="string"==typeof o&&"color"===t?e3.parse(o):o,a[t]=fr(a[t])}return a}(i,n),p=(t,r)=>Array.isArray(t)&&t.length>=r&&t.slice(0,r).every(t=>Number.isFinite(t)),c={anchor:"map"===o?"map":"viewport",position:p(s,3)?[s[0],s[1],s[2]]:w_.position,color:p(l,3)?[l[0]/255,l[1]/255,l[2]/255]:w_.color,intensity:Number.isFinite(u)?Math.min(Math.max(u,0),1):w_.intensity};return SC.set(i,{zoomBucket:n,light:c}),c}var SO=[-1e3,1e3];function SE(t,r){return"symbol"===t.type?r.labels:"fill"===t.type||"fill-extrusion"===t.type||"line"===t.type||"circle"===t.type||"heatmap"===t.type}function SI(t){return t?.type==="geojson"?t?.type==="geojson"&&!!t.data&&"object"==typeof t.data&&!Array.isArray(t.data):!!t?.tiles&&t?.type==="vector"}function SF(t,r,i,n,a){return"geojson"===t.type?r=>mN(t,r.index,i):n||a?async i=>{let o,s=n?.getPriority&&i.index?()=>n.getPriority(i.index):void 0;if(a?.enabled()&&n?.target()?.projection===null&&h_()){let r=await a.loader.getTileData(i);if(r&&r.shape===hP){let n=await hI(r,a.styleLayers,i.signal,s,{viewZoom:a.zoom?.(),sourceMaxZoom:t.maxzoom});if(!Array.isArray(n))return n;o=n}else o=r}else o=await r.getTileData(i);let l=!n||i.signal?.aborted?null:n.target();if(l){let{projection:t}=l,r=t&&Array.isArray(o)&&i.index?fT(o,i.index):o,a=t&&n.pathSourceLayers?n.pathSourceLayers():void 0;await hS(r,n.sourceLayers(),t,a,i.signal,s)}return o}:t=>r.getTileData(t)}function SR(t,r,i,n=["fill"]){let a=new Set;for(let o of t){if(!n.includes(o.type)||r.sources?.[o.source]!==i)continue;let t=o["source-layer"];if("string"!=typeof t)return null;a.add(t)}return a}function SD(t){let r=new Map;for(let i of t){if("vector"!==i.type)continue;let t=r.has(i.source)?r.get(i.source):new Set;for(let r of i.styleLayers){let i=r["source-layer"];"string"!=typeof i&&(t=null),t?.add(i)}r.set(i.source,t??null)}return new Map([...r].map(([t,r])=>[t,r?[...r].sort():null]))}function Sj(t,r){let i=t?.mvt;return!r||i?.layers?t:{...t,mvt:{...i,layers:r}}}function S$(t,r,i=wJ,n=new Set){let a=[],o=!1,s=new Set,l=new Set([...Object.keys(r.sources||{}),...t.map(t=>t.id)]),u=t=>t.source?r.sources?.[t.source]:void 0,p=new Set(t.filter(t=>"background"===t.type||("raster"===t.type||"hillshade"===t.type||"color-relief"===t.type)&&u(t)?.tiles||"raster"===t.type&&hq(u(t))).map(t=>t.id));for(let r of t){let t=r.source,c=u(r),f=a.length;if(o||=n.has(r),"background"===r.type)a.push({type:"background",id:r.id,styleLayers:[r]});else if("raster"===r.type)c?.tiles||hq(c)?a.push({type:"raster",id:r.id,sourceId:t,source:c,styleLayers:[r]}):c?.type==="image"?Q.A.warn(`[BasemapLayer] Skipping raster layer "${r.id}": image source "${t}" needs a url and four [longitude, latitude] coordinates within the Web Mercator world`)():w$("Skipping style layer without resolved tiles",{layerId:r.id,sourceId:t});else if("hillshade"===r.type||"color-relief"===r.type)c?.tiles&&"raster-dem"===c.type?a.push({type:r.type,id:r.id,sourceId:t,source:c,styleLayers:[r]}):w$(`Skipping ${r.type} layer without a raster-dem source`,{layerId:r.id,sourceId:t});else if(SE(r,i)&&t&&SI(c)){let i=a[a.length-1],n="symbol"!==r.type&&i?.styleLayers.some(t=>"symbol"===t.type),u="heatmap"===r.type||i?.styleLayers.some(t=>"heatmap"===t.type);if(i?.type!=="vector"||i.sourceId!==t||n||u||o){let i=t;if(s.has(t)||p.has(t)){for(i=`${t}-${JSON.stringify(r.id)}`;l.has(i);)i+="-run";l.add(i)}a.push({type:"vector",id:i,sourceId:t,source:c,styleLayers:[r]}),s.add(t)}else i.styleLayers.push(r)}a.length!==f&&(o=!1)}return a}var SN=2*Math.PI*6378137;function SB(t,{west:r,south:i,east:n,north:a}){return t>=10?[(r+n)/2,(a+i)/2]:[0,0]}function SG(t){return Math.log(Math.tan(Math.PI/4+t*Math.PI/360))}function SW(t){let r=Math.max(1,Math.ceil(t/128));return{stride:r,segments:Math.ceil(t/r)}}function SU(t,{west:r,south:i,east:n,north:a},o,s=()=>null,l=[0,0]){let[u,p]=l,{dim:c}=t,f=va(t,s),{stride:d,segments:h}=SW(c),g=h+1,m=g*g,y=m+4*h,v=new Float32Array(3*y),b=new Float32Array(2*y),x=SG(a),w=SG(i),_=1/0,S=-1/0;for(let t=0;t<g;t++){let i=Math.min(t*d,c),a=i/c,s=180*Math.atan(Math.sinh(x+(w-x)*a))/Math.PI-p;for(let l=0;l<g;l++){let p=Math.min(l*d,c),h=p/c,m=(f(p-1,i-1)+f(p,i-1)+f(p-1,i)+f(p,i))/4*o;_=Math.min(_,m),S=Math.max(S,m);let y=t*g+l;v[3*y]=r+(n-r)*h-u,v[3*y+1]=s,v[3*y+2]=m,b[2*y]=h,b[2*y+1]=a}}let P=[];for(let t=0;t<h;t++)P.push(t);for(let t=0;t<h;t++)P.push(h+t*g);for(let t=0;t<h;t++)P.push(m-1-t);for(let t=0;t<h;t++)P.push((h-t)*g);let L=Math.min(_,0)-SN*Math.abs(n-r)/360/5;P.forEach((t,r)=>{let i=m+r;v[3*i]=v[3*t],v[3*i+1]=v[3*t+1],v[3*i+2]=L,b[2*i]=b[2*t],b[2*i+1]=b[2*t+1]});let T=new Uint32Array(h*h*6+6*P.length),M=0;for(let t=0;t<h;t++)for(let r=0;r<h;r++){let i=t*g+r,n=i+1,a=i+g,o=a+1;T.set([i,a,n,n,a,o],M),M+=6}for(let t=0;t<P.length;t++){let r=P[t],i=P[(t+1)%P.length],n=m+t,a=m+(t+1)%P.length;T.set([r,n,i,i,n,a],M),M+=6}return{attributes:{POSITION:{value:v,size:3},TEXCOORD_0:{value:b,size:2}},indices:{value:T,size:1},header:{vertexCount:y,boundingBox:[[r-u,i-p,L],[n-u,a-p,S]]},origin:[u,p,0]}}var SH=new WeakMap,SV=[0],SZ={dim:1,elevations:new Float32Array(1)},Sq={dim:16,elevations:new Float32Array(256)},SK=new WeakMap;function SJ(t){let{origin:r}=t;return{data:SV,mesh:t,_instanced:!1,...r[0]||r[1]?{coordinateSystem:"lnglat-offsets",coordinateOrigin:r}:{coordinateSystem:"lnglat"},getPosition:()=>[0,0,0],getColor:[0,0,0,0],material:{unlit:!0},operation:"terrain",pickable:!1}}var SY=class extends vv{static layerName="TerrainTileLayer";static defaultProps={...vv.defaultProps,exaggeration:{type:"number",value:1},sourceBounds:{type:"array",value:null,optional:!0,compare:!0}};renderLayers(){let t=super.renderLayers();return this.needsFlatSurface()?[this.renderFlatSurface(),t]:t}filterSubLayer(t){let{layer:r,viewport:i,cullRect:n}=t;if(r.id===this.getFlatSurfaceId())return!0;let a=r.props.mesh;if(n&&a&&!pu(i)){let{origin:r,header:o}=a,s=o.boundingBox.map(t=>t.map((t,i)=>t+r[i]));return super.filterSubLayer({...t,cullRect:void 0})&&function(t,r,[[i,n,a],[o,s,l]]){let u=r.x-t.x,p=r.y-t.y,c=[[u,p],[u+r.width,p],[u,p+r.height],[u+r.width,p+r.height]],f=1/0,d=1/0,h=-1/0,g=-1/0,m=function(t){if(pl(t))return()=>!1;let[r,i]=t.cameraPosition,[n,a]=t.center;return(o,s,l)=>{let[u,p]=t.projectPosition([o,s,l]);return(u-r)*(n-r)+(p-i)*(a-i)<0}}(t);for(let r of[a,l])for(let i of c){let[n,a]=t.unproject(i,{targetZ:r});if(!Number.isFinite(n)||!Number.isFinite(a)||m(n,a,r))return!0;f=Math.min(f,n),d=Math.min(d,a),h=Math.max(h,n),g=Math.max(g,a)}return i<h&&o>f&&n<g&&s>d}(i,n,s)}return super.filterSubLayer(t)}getFlatSurfaceId(){return`${this.props.id}-flat`}needsFlatSurface(){let t=this.state.tilesetViews?.get(this.context.viewport?.id||"default"),{sourceBounds:r}=this.props;return!this.isLoaded||!t?.selectedTiles?.length||Array.from(this.state.tilesetViews.values()).some(t=>t.selectedTiles?.some(t=>"failed"===t.contentState))||!!(r&&!function([t,r,i,n]){return t<=-180&&i>=180&&r<=-85.0511&&n>=85.0511}(r))}renderFlatSurface(){return new SX({id:this.getFlatSurfaceId(),tileSize:this.props.tileSize,maxZoom:this.props.maxZoom,minZoom:0,extent:pY})}unprojectOnSurface(t,[r,i]){let{exaggeration:n}=this.props,a=this.getLoadedDemTiles(),o=this.state.tilesetViews?.get(t.id||"default"),s=(this.state.tileset?.tiles||[]).filter(t=>t.contentReady&&t.content&&(!o||o.isTileVisible(t))).sort((t,r)=>r.index.z-t.index.z).map(t=>({tile:t,mesh:this.getTileMesh(t,t.content,a)})),l=1,u=-1;for(let{tile:t}of s){let{min:r,max:i}=function(t){let r=SK.get(t);if(!r){for(let i of(r={min:1/0,max:-1/0},t.elevations))r.min=Math.min(r.min,i),r.max=Math.max(r.max,i);SK.set(t,r)}return r}(t.content);l=Math.max(l,i*n+1),u=Math.min(u,r*n-1)}let p=n=>{let a=t.unproject([r,i],{targetZ:n});return a.every(Number.isFinite)?a:null},c=t=>{let r=p(t);return r&&t-function(t,r,i){for(let{tile:n,mesh:a}of t){let t=n.bbox,{west:o,south:s,east:l,north:u}=t;if(r>=o&&r<=l&&i>=s&&i<=u)return function(t,r,{west:i,south:n,east:a,north:o},s,l){let{stride:u,segments:p}=SW(r),c=p+1,f=SG(o),d=(f-SG(l))/(f-SG(n)),h=t=>{let i=Math.min(Math.max(Math.floor(t/u),0),p-1),n=i*u;return{cell:i,t:(t-n)/(Math.min(n+u,r)-n)}},{cell:g,t:m}=h((s-i)/(a-i)*r),{cell:y,t:v}=h(d*r),b=t.attributes.POSITION.value,x=t=>b[3*t+2],w=x(y*c+g),_=x(y*c+g+1),S=x((y+1)*c+g),P=x((y+1)*c+g+1);return m+v<=1?w+(_-w)*m+(S-w)*v:P+(S-P)*(1-m)+(_-P)*(1-v)}(a,n.content.dim,t,r,i)}return 0}(s,r[0],r[1])},f=128,d=s[0]?.tile;if(d&&(!("pitch"in t)||0!==t.pitch)){let t=p(l),r=p(u);if(t&&r){let[i,n]=pc(t),[a,o]=pc(r);f=Math.min(4096,Math.max(f,Math.ceil(Math.hypot(a-i,o-n)/(512/(2**d.index.z*128)))))}}let h=l;for(let t=1;t<=f;t++){let r=l+(u-l)*t/f,i=c(r);if(null===i)break;if(i<=0){for(let t=0;t<24;t++){let t=(h+r)/2;(c(t)??0)>0?h=t:r=t}return p((h+r)/2)}h=r}return null}getTileMesh(t,r,i=this.getLoadedDemTiles()){let{exaggeration:n}=this.props,{getNeighbor:a,key:o}=this.getDemNeighbors(t,i),s=`${o}:${n}`,l=SH.get(r);if(l?.key!==s){let i=t.bbox,o=SB(t.index.z,i);l={key:s,mesh:SU(r,i,n,a,o)},SH.set(r,l)}return l.mesh}renderSubLayers(t){let r=t.data,i=t.tile,n=i.bbox;if("failed"===i.contentState)return null;let a=r?this.getTileMesh(i,r):SU(SZ,n,0,void 0,SB(i.index.z,n));return new pa.A({...t,...SJ(a),parameters:{depthWriteEnabled:!0,depthCompare:"less-equal",cullMode:"none"}})}},SX=class extends V{static layerName="FlatSurfaceTileLayer";static defaultProps={...V.defaultProps,adapter:{type:"object",value:p1},getTileData:{type:"function",value:()=>null}};renderSubLayers(t){var r,i;let n;return new pa.A({...t,...SJ((r=t.tile.index.z,{...n=SU(Sq,i=t.tile.bbox,0,void 0,SB(r,i)),indices:{value:n.indices.value.subarray(0,1536),size:1}})),parameters:{depthWriteEnabled:!1,depthCompare:"less-equal",cullMode:"back"}})}},SQ=new pn.A,S0={duration:300,delay:0},S1="-transition";function S2(t,r){if(!r)return t.holder;let i=JSON.stringify(r,(t,r)=>"number"!=typeof r||Number.isFinite(r)?r:`number:${r}`);if(t.bound?.key!==i){let n={paint:t.holder.paint};c2(n,r),t.bound={key:i,holder:n}}return t.bound.holder}function S3(t,r,i,n){if(void 0===t.value)return ft(r);let a=fs(S2(t,n),r);if(a&&!a.isFeatureDependent)return a.evaluate(i)??ft(r)}function S4(t){return Array.isArray(t)&&t.every(t=>"number"==typeof t)}function S5(t,r){return{value:r,prior:null,begin:-1/0,end:-1/0,holder:{paint:void 0===r?{}:{[t]:r}}}}var S6=class{layers=new Map;drawnLayers=new WeakMap;applied=null;get isActive(){return this.layers.size>0}update(t,r,i){let n=new Map(t.layers.map(t=>[t.id,t])),a=new Map;for(let t of r.layers){let o=n.get(t.id);if(!o||o.type!==t.type)continue;let s=this.layers.get(t.id),l=new Map(s?.target===o?s.properties:[]);if(o!==t){for(let n of[...new Set([...Object.keys(o.paint||{}),...Object.keys(t.paint||{})])].filter(t=>!t.endsWith(S1))){let a=t.paint?.[n],s=o.paint?.[n];if(s===a||JSON.stringify(s)===JSON.stringify(a))continue;let{duration:u,delay:p}=function(t,r,i){let n={...S0};for(let a of[t,r.paint?.[`${i}${S1}`]])if(a&&"object"==typeof a)for(let t of["duration","delay"]){let r=a[t];"number"==typeof r&&Number.isFinite(r)&&r>=0&&(n[t]=r)}return n}(r.transition,t,n);if(c5(n)?.transition!==!0||!(u+p>0)){l.delete(n);continue}let c=S5(n,a);c.prior=l.get(n)??S5(n,s),c.begin=i+p,c.end=c.begin+u,l.set(n,c)}}l.size&&a.set(t.id,{target:t,properties:l})}this.layers=a}apply(t,r,i,n){let a=!1,o=new Set(t.layers);for(let[t,{target:r}]of this.layers)o.has(r)||this.layers.delete(t);let s=t.layers.map(t=>{let o=this.layers.get(t.id),s=o?.target===t?o:null,l=this.drawnLayers.get(t);if(!s&&!l)return t;if(l||(l={...t},this.drawnLayers.set(t,l)),s){let o={...t.paint};for(let[t,a]of s.properties){let{input:l}=function t(r,i,n,a,o){var s;if(r.prior&&(a>=r.end||void 0!==r.value&&fs(S2(r,o),i)?.isFeatureDependent)&&(r.prior=null),!r.prior)return{input:r.value,evaluated:S3(r,i,n,o)};let l=t(r.prior,i,n,a,o);if(a<r.begin)return l;let u=S3(r,i,n,o),p=(s=(a-r.begin)/(r.end-r.begin))<=0?0:s>=1?1:s<.5?4*s*s*s:1-(-2*s+2)**3/2,c=function(t,r,i,n){let a=c5(t);if(String(a?.["property-type"]).startsWith("cross-faded"))return;let o=a?.type;return"number"===o&&"number"==typeof r&&"number"==typeof i?r+(i-r)*n:("color"===o||"array"===o)&&S4(r)&&S4(i)&&r.length===i.length?r.map((t,r)=>t+(i[r]-t)*n):void 0}(i,l.evaluated,u,p);return void 0===c?l:{input:function(t,r){if(c5(t)?.type==="color"){let[t,i,n,a]=r;return`rgba(${Math.round(t)},${Math.round(i)},${Math.round(n)},${a})`}return r}(i,c),evaluated:c}}(a,t,r,i,n);void 0===l?delete o[t]:o[t]=l,a.prior||s.properties.delete(t)}s.properties.size||this.layers.delete(t.id),l.paint=s.properties.size?o:t.paint,a=!0}return l});if(s.every((r,i)=>r===t.layers[i]))return this.applied=null,t;if(!a&&this.applied?.style===t)return this.applied.drawn;let l={...t,layers:s};return this.applied={style:t,drawn:l},l}};function S8(t,r){Q.A.probe(1,t,r??"")()}var S9=new WeakMap,S7=class extends S.A{static layerName="BasemapLayer";static defaultProps={mode:"auto",featureState:null,globalState:{type:"object",value:null,compare:1},labels:!0,atmosphere:!1,extrusionLighting:"style",globe:null,style:null,loadOptions:null,transformRequest:null,fontFamily:null,rejectRasterTile:null,getStyleLayerProps:null,insertLayers:{type:"object",value:null,compare:!1},labelPlacementInterval:300,separateLabelPlacement:!1,zoomLoadDelay:0,projectedMaxStretch:4,onStyleLoad:{type:"function",optional:!0,value:null},onTileLoad:{type:"function",optional:!0,value:null},onViewportLoad:{type:"function",optional:!0,value:null},onAttributionChange:{type:"function",optional:!0,value:null},sourceData:{type:"object",value:null,compare:1}};state=void 0;getTerrainAt(t,r,i,n){if(16!==n.length||!Array.from(n).every(Number.isFinite)||0!==n[3]||0!==n[7]||0!==n[11]||1!==n[15])throw RangeError("Terrain queries require a finite affine common-to-surface matrix");if(!Number.isFinite(t.x)||!Number.isFinite(t.y)||!function(t,r){let{x:i=0,y:n=0,width:a,height:o}=t;return 2===r.length&&r.every(Number.isFinite)&&[i,n,a,o].every(Number.isFinite)&&a>0&&o>0&&r[0]>=i&&r[1]>=n&&r[0]<i+a&&r[1]<n+o}(t,r))return null;let a=new T.k(Array.from(n));if(!Number.isFinite(a.determinant())||0===a.determinant())throw RangeError("Terrain common-to-surface matrix must be invertible");if(16!==t.viewProjectionMatrix.length||!Array.from(t.viewProjectionMatrix).every(Number.isFinite))return null;let o=new T.k(t.viewProjectionMatrix);if(!Number.isFinite(o.determinant())||0===o.determinant())return null;let s=function(t,r,i,n=[-1,1]){let a=r.x??0,o=r.y??0;if(16!==t.length||!Array.from(t).every(Number.isFinite)||![a,o,r.width,r.height,...i,...n].every(Number.isFinite)||r.width<=0||r.height<=0||2!==i.length||2!==n.length||n[0]===n[1])return null;let s=new T.k(Array.from(t)),l=s.determinant();if(!Number.isFinite(l)||0===l)return null;let u=2*(i[0]-a)/r.width-1,p=1-2*(i[1]-o)/r.height,c=n.map(t=>s.transform([u,p,t,1]));if(c.some(t=>0===t[3]||!t.every(Number.isFinite))||c[0][3]<0!=c[1][3]<0)return null;let f=[c[0][0]/c[0][3],c[0][1]/c[0][3],c[0][2]/c[0][3]],d=[c[1][0]/c[1][3]-f[0],c[1][1]/c[1][3]-f[1],c[1][2]/c[1][3]-f[2]],h=Math.hypot(...d);return f.every(Number.isFinite)&&d.every(Number.isFinite)&&Number.isFinite(h)&&h>0?{origin:f,direction:d}:null}(a.multiplyRight(o.invert()),t,r);return s?i.intersectRay(s,Math.hypot(...s.direction)):null}initializeState(){this.state={labelPlacement:null,sharedLabelPlacementKey:null,resolvedStyle:null,styleInput:null,styleSnapshot:null,loadError:null,loadToken:0,zoomKey:null,tilesets:new Map,tilesetSourceLayers:new Map,fillSourceLayers:new Map,pathSourceLayers:new Map,sourceStyleLayers:new Map,tileTaskEnabled:!1,tileLoadOptions:null,tileMaxStretch:null,tileFetch:null,tileTransformRequest:null,spriteAtlases:null,spriteKey:null,spriteLoad:null,sourceCache:new Map,sourceCacheOptions:void 0,styleLoadOptions:void 0,glyphs:null,zoomLoadGate:new pL,tileCenterPriority:new p_,loadedToken:0,renderedStyle:null,reportedTiles:new WeakMap,viewportTiles:null,attributions:"[]",sourceData:new Map,globalStateCache:{base:null,style:null,values:{},layers:new WeakMap},sourceDataSources:new Map,styleWithSourceData:null,styleLayerProps:null,insertedLayers:new Set,insertionError:null,reportedErrors:new WeakSet,paintTransitions:new S6,styleConfig:null}}get isLoaded(){let t=this.state;if(!t||t.loadedToken!==t.loadToken)return!1;let{resolvedStyle:r,spriteAtlases:i,renderedStyle:n}=t;return(!r||!!i&&n===r)&&!t.paintTransitions.isActive&&super.isLoaded}getStyleLayerPropsMap(t){let{getStyleLayerProps:r}=this.props,i=this.state.styleLayerProps;if(i?.style===t&&i.getStyleLayerProps===r)return i.value;let n=function(t,r){if(!r)return null;let i=new Map;for(let n of t.layers||[]){let t=r(n);t&&i.set(n,t)}return i.size>0?i:null}(t,r??null);return this.state.styleLayerProps={style:t,getStyleLayerProps:r,value:n},n}getStyleConfig(){let{labels:t,atmosphere:r,globe:i}=this.props,n=this.state?.styleConfig;if(n&&n.labels===t&&n.atmosphere===r&&n.globe===i)return n.value;let a={labels:!1!==t,atmosphere:!!r,basemap:!0},o=i?.config;if(o)for(let t of(Q.A.deprecated("BasemapLayer prop `globe.config`","the `labels` and `atmosphere` props, and `visible` for `basemap: false`")(),["labels","atmosphere","basemap"]))void 0!==o[t]&&(a[t]=!!o[t]);let s={config:a};return this.state&&(this.state.styleConfig={labels:t,atmosphere:r,globe:i,value:s}),s}shouldUpdateState(t){if(super.shouldUpdateState(t))return!0;let{resolvedStyle:r,zoomKey:i}=this.state;return!!r&&!!t.changeFlags.viewportChanged&&this.getZoomKey(r,t.context.viewport)!==i}getZoomKey(t,r){var i;let n,a=di(pm(r),(i=t,(n=S9.get(i))||(n=_y(i.layers||[]).filter(t=>void 0!==t&&!Number.isInteger(t)),S9.set(i,n)),n)),o=pu(r)?"projected":pv(r)?"first-person":this.getDrawMode(r);return`${o}:${a}`}getDrawMode(t){let{mode:r="auto"}=this.props;return"map"===r?"map":t?pl(t)?"globe":"map":"globe"===r?"globe":"map"}reportError(t){var r;r=t.cause,r?.name==="AbortError"||this.state.reportedErrors.has(t.cause)||(this.state.reportedErrors.add(t.cause),(this.getCurrentLayer()??this).raiseError(t,""))}updateState({props:t,oldProps:r,changeFlags:i}){this.updateLabelPlacement(),(i.dataChanged||t.style!==r.style||t.loadOptions!==r.loadOptions||t.transformRequest!==r.transformRequest)&&(!i.dataChanged&&t.loadOptions===r.loadOptions&&t.transformRequest===r.transformRequest&&r.style===this.state.styleInput&&this.updateStyleByDiff(t.style)||this.loadStyle(t.style,t.loadOptions,t.transformRequest)),(t.sourceData!==r.sourceData||t.style!==r.style||t.loadOptions!==r.loadOptions||t.transformRequest!==r.transformRequest)&&this.updateSourceData(t)}updateSourceData({sourceData:t,style:r,loadOptions:i,transformRequest:n}){let a=this.state.sourceData,o=new Map,s=Pa(r,(i||{}).baseUrl);for(let[r,l]of Object.entries(t||{})){if(null==l)continue;let t=a.get(r);if(t?.input===l&&("string"!=typeof l||t.context?.baseUrl===s&&t.context?.loadOptions===i&&t.context?.transformRequest===n))o.set(r,t);else if("string"!=typeof l)o.set(r,{input:l,data:l});else{let a={input:l,data:t?.data??null,context:{baseUrl:s,loadOptions:i,transformRequest:n}};o.set(r,a),this.loadSourceData(r,a)}}this.setState({sourceData:o})}loadSourceData(t,r){let{baseUrl:i,loadOptions:n,transformRequest:a}=r.context,o=()=>this.state.sourceData.get(t)===r;cG(r.input,i,_H(n,a)).then(i=>{if(o()){let n=new Map(this.state.sourceData);n.set(t,{...r,data:i}),this.setState({sourceData:n})}}).catch(r=>{var i;o()&&(i=`Failed to load the data of GeoJSON source "${t}"`,Q.A.error(`${i}: ${r.message}`)())})}getStyleWithSourceData(t){let{sourceData:r,sourceDataSources:i,styleWithSourceData:n}=this.state,a=new Map,o=n?.base!==t;for(let[n,{data:s}]of r){let r=t.sources?.[n];if(r?.type!=="geojson"){Q.A.warn(`[BasemapLayer] sourceData "${n}" is not a geojson source of the style`)();continue}if(!s)continue;let l=i.get(n);l&&l.base===r&&l.data===s||(l={base:r,data:s,source:{...r,data:s}},o=!0),a.set(n,l)}if(a.size!==i.size&&(o=!0),this.state.sourceDataSources=a,!a.size)return this.state.styleWithSourceData=null,t;if(o||!n){let r={...t.sources};for(let[t,{source:i}]of a)r[t]=i;this.state.styleWithSourceData={base:t,style:{...t,sources:r}}}return this.state.styleWithSourceData.style}updateStyleByDiff(t){let r,{resolvedStyle:i,styleSnapshot:n}=this.state;if(!i||!n||!Pt(t)||cV(t)||this.state.glyphs?.failed)return!1;let a=JSON.parse(JSON.stringify(t));try{r=function(t,r){if(!t)return[{command:"setStyle",args:[r]}];let i=[];try{if(!ei(t.version,r.version))return[{command:"setStyle",args:[r]}];ei(t.center,r.center)||i.push({command:"setCenter",args:[r.center]}),ei(t.state,r.state)||i.push({command:"setGlobalState",args:[r.state]}),ei(t.centerAltitude,r.centerAltitude)||i.push({command:"setCenterAltitude",args:[r.centerAltitude]}),ei(t.zoom,r.zoom)||i.push({command:"setZoom",args:[r.zoom]}),ei(t.bearing,r.bearing)||i.push({command:"setBearing",args:[r.bearing]}),ei(t.pitch,r.pitch)||i.push({command:"setPitch",args:[r.pitch]}),ei(t.roll,r.roll)||i.push({command:"setRoll",args:[r.roll]}),ei(t.sprite,r.sprite)||i.push({command:"setSprite",args:[r.sprite]}),ei(t.glyphs,r.glyphs)||i.push({command:"setGlyphs",args:[r.glyphs]}),ei(t.transition,r.transition)||i.push({command:"setTransition",args:[r.transition]}),ei(t.light,r.light)||i.push({command:"setLight",args:[r.light]}),ei(t.terrain,r.terrain)||i.push({command:"setTerrain",args:[r.terrain]}),ei(t.sky,r.sky)||i.push({command:"setSky",args:[r.sky]}),ei(t.projection,r.projection)||i.push({command:"setProjection",args:[r.projection]});let n={},a=[];!function(t,r,i,n){let a;for(a in r=r||{},t=t||{})Object.prototype.hasOwnProperty.call(t,a)&&(Object.prototype.hasOwnProperty.call(r,a)||eo(a,i,n));for(a in r)if(Object.prototype.hasOwnProperty.call(r,a))if(Object.prototype.hasOwnProperty.call(t,a)){if(!ei(t[a],r[a]))if("geojson"===t[a].type&&"geojson"===r[a].type&&function(t,r,i){let n;for(n in t[i])if(Object.prototype.hasOwnProperty.call(t[i],n)&&"data"!==n&&!ei(t[i][n],r[i][n]))return!1;for(n in r[i])if(Object.prototype.hasOwnProperty.call(r[i],n)&&"data"!==n&&!ei(t[i][n],r[i][n]))return!1;return!0}(t,r,a))en(i,{command:"setGeoJSONSourceData",args:[a,r[a].data]});else{var o;o=r,eo(a,i,n),ea(a,o,i)}}else ea(a,r,i)}(t.sources,r.sources,a,n);let o=[];t.layers&&t.layers.forEach(t=>{"source"in t&&n[t.source]?i.push({command:"removeLayer",args:[t.id]}):o.push(t)}),i=i.concat(a),function(t,r,i){let n,a,o,s,l;r=r||[];let u=(t=t||[]).map(el),p=r.map(el),c=t.reduce(eu,{}),f=r.reduce(eu,{}),d=u.slice(),h=Object.create(null);for(let t=0,r=0;t<u.length;t++)n=u[t],Object.prototype.hasOwnProperty.call(f,n)?r++:(en(i,{command:"removeLayer",args:[n]}),d.splice(d.indexOf(n,r),1));for(let t=0,r=0;t<p.length;t++)n=p[p.length-1-t],d[d.length-1-t]!==n&&(Object.prototype.hasOwnProperty.call(c,n)?(en(i,{command:"removeLayer",args:[n]}),d.splice(d.lastIndexOf(n,d.length-r),1)):r++,s=d[d.length-t],en(i,{command:"addLayer",args:[f[n],s]}),d.splice(d.length-t,0,n),h[n]=!0);for(let t=0;t<p.length;t++)if(a=c[n=p[t]],o=f[n],!(h[n]||ei(a,o))){if(!ei(a.source,o.source)||!ei(a["source-layer"],o["source-layer"])||!ei(a.type,o.type)){en(i,{command:"removeLayer",args:[n]}),en(i,{command:"addLayer",args:[o,s=d[d.lastIndexOf(n)+1]]});continue}for(l in es(a.layout,o.layout,i,n,null,"setLayoutProperty"),es(a.paint,o.paint,i,n,null,"setPaintProperty"),ei(a.filter,o.filter)||en(i,{command:"setFilter",args:[n,o.filter]}),ei(a.minzoom,o.minzoom)&&ei(a.maxzoom,o.maxzoom)||en(i,{command:"setLayerZoomRange",args:[n,o.minzoom,o.maxzoom]}),a)Object.prototype.hasOwnProperty.call(a,l)&&"layout"!==l&&"paint"!==l&&"filter"!==l&&"metadata"!==l&&"minzoom"!==l&&"maxzoom"!==l&&(0===l.indexOf("paint.")?es(a[l],o[l],i,n,l.slice(6),"setPaintProperty"):ei(a[l],o[l])||en(i,{command:"setLayerProperty",args:[n,l,o[l]]}));for(l in o)!(!Object.prototype.hasOwnProperty.call(o,l)||Object.prototype.hasOwnProperty.call(a,l))&&"layout"!==l&&"paint"!==l&&"filter"!==l&&"metadata"!==l&&"minzoom"!==l&&"maxzoom"!==l&&(0===l.indexOf("paint.")?es(a[l],o[l],i,n,l.slice(6),"setPaintProperty"):ei(a[l],o[l])||en(i,{command:"setLayerProperty",args:[n,l,o[l]]}))}}(o,r.layers,i)}catch(t){console.warn("Unable to compute style diff:",t),i=[{command:"setStyle",args:[r]}]}return i}(n,a)}catch{return!1}if(r.some(({command:t})=>Pe.has(t)))return!1;let o=r.length?function(t,r){let{sources:i,...n}=t,a=cx.safeParse(n);if(!a.success)return null;let o=cw.safeParse({...a.data,sources:{},layers:er([...a.data.layers||[]])});if(!o.success)return null;let s=new Map(r.layers.map(t=>[t.id,t]));return{...o.data,sources:r.sources,layers:o.data.layers.map(t=>{let r=s.get(t.id);return r&&cI(r)===cI(t)?r:t})}}(a,i):i;return!!o&&(S8("Updated basemap style",{commands:r.length}),this.state.paintTransitions.update(i,o,this.getTransitionTime()),this.setState({resolvedStyle:o,styleInput:t,styleSnapshot:a}),!0)}getTransitionTime(){return this.context.timeline?.getTime()??0}hasUniformTransition(){return super.hasUniformTransition()||!!this.state?.paintTransitions.isActive}loadStyle(t,r,i){let n=_H(r||void 0,i);if(!t){let t=this.state.loadToken+1;S8("Clearing basemap style"),this.clearSourceTilesets(),this.setState({resolvedStyle:null,paintTransitions:new S6,styleInput:null,styleSnapshot:null,loadError:null,loadToken:t,loadedToken:t,spriteAtlases:null,glyphs:null});return}let a=this.state.loadToken+1;this.setState({loadToken:a});let o=Pt(t)&&!cV(t)?JSON.stringify(t):null,s=o?JSON.parse(o):null;this.state.styleSnapshot=null,n!==this.state.sourceCacheOptions&&(this.state.sourceCache=new Map,this.state.sourceCacheOptions=n);let{sourceCache:l}=this.state;if(cV(t)){S8("Using resolved basemap style",{loadToken:a}),this.setResolvedStyle(t,t,n,a,null);return}S8("Resolving basemap style",{style:"string"==typeof t?t:"inline-style-object",loadToken:a});let u=t=>{this.state.loadToken===a&&this.reportError(t)};Promise.resolve("string"==typeof t?Pn(t,n,l,u):ww(new TextEncoder().encode(o).buffer,function(t,r,i){let{fetch:n,fetchOptions:a}=t||{};return{...n||a?{fetch:(t,r)=>(n||fetch)(t,{...r,...a})}:{},mapStyle:{...t,sourceCache:r,onError:i}}}(n,l,u))).then(r=>{this.state.loadToken===a&&(S8("Resolved basemap style",{loadToken:a,sources:Object.keys(r.sources||{}),layers:r.layers?.length||0}),this.setResolvedStyle(r,t,n,a,s))}).catch(r=>{this.state.loadToken===a&&(this.clearSourceTilesets(),this.setState({resolvedStyle:null,paintTransitions:new S6,styleInput:null,styleSnapshot:null,loadError:r,loadedToken:a}),n?.fetchOptions?.signal?.aborted||this.reportError(p6("style",r,"string"==typeof t?{url:t}:{})))})}setResolvedStyle(t,r,i,n,a){var o,s;let l=i===this.state.styleLoadOptions;l&&this.state.resolvedStyle&&!cV(r)&&function(t,r){let i=new Map(Object.values(r.sources).map(t=>[cI(t),t]));for(let[r,n]of Object.entries(t.sources))t.sources[r]=i.get(cI(n))??n}(t,this.state.resolvedStyle);let u=function(t,r,i,n){let a=t.glyphs;if("string"!=typeof a||!a)return null;let o=i||{};return new bY({url:a,baseUrl:Pa(r,o.baseUrl),fetch:o.fetch,fetchOptions:o.fetchOptions,onError:n,transformRequest:o.transformRequest})}(t,r,i,t=>{this.state.glyphs===u&&this.reportError(t)}),p=l&&u?.url===this.state.glyphs?.url&&!this.state.glyphs?.failed;this.setState({resolvedStyle:t,styleInput:r,styleSnapshot:(o=a,s=t,Object.entries(o?.sources||{}).some(([t,r])=>{let i=s.sources[t];return"geojson"===r.type?"string"==typeof r.data&&!i?.data:!!r.url&&!i?.url}))?null:a,loadError:null,loadedToken:n,styleLoadOptions:i,glyphs:p?this.state.glyphs:u}),this.loadSprites(t,r,i,n,l);try{this.getCurrentProps().onStyleLoad?.(t)}catch(t){(this.getCurrentLayer()??this).raiseError(t,"onStyleLoad")}}loadSprites(t,r,i,n,a){if(!t.sprite)return void this.setState({spriteAtlases:[],spriteKey:null,spriteLoad:null});let o=i||{},s=Pa(r,o.baseUrl),l="number"==typeof devicePixelRatio?devicePixelRatio:1,u=JSON.stringify([mV(t.sprite,s),l]);if(!a||u!==this.state.spriteKey||!this.state.spriteLoad){let r=mV(t.sprite,s).length,i=mY(t.sprite,{baseUrl:s,fetch:o.fetch,fetchOptions:o.fetchOptions,transformRequest:o.transformRequest,pixelRatio:l,onError:t=>{this.state.spriteLoad===i&&this.reportError(t)}});this.setState({spriteAtlases:null,spriteKey:u,spriteLoad:i}),i.then(t=>{t.length<r&&this.state.spriteLoad===i&&(this.state.spriteKey=null,this.state.styleSnapshot=null)})}this.state.spriteLoad.then(t=>{this.state.loadToken===n&&this.state.spriteAtlases!==t&&(this.setState({spriteAtlases:t}),this.getCurrentLayer()?.checkViewportLoad())})}querySourceFeatures(t,r){let i=this.state?.styleWithSourceData?.style||this.state?.resolvedStyle,n=i?.sources?.[t],a=n&&SI(n)&&this.state.tilesets.get(n);if(!a)return[];let o=r?.filter;if(Array.isArray(o)){let t=[...o];c2(t,fm(i,this.props.globalState)),r={...r,filter:t}}return function(t,r,i,n={}){let a="geojson"===i.type,o=a?void 0:n.sourceLayer;if(!a&&!o)return[];let s=n.filter?fu(n.filter).compiled:null,l=new Map;for(let r of t){let t=r.contentReady?d0(r.content):null;if(!t)continue;let{z:i,y:n}=r.index,a=2**i,o=(r.index.x%a+a)%a,s=`${i}/${o}/${n}`;l.set(s,{index:{x:o,y:n,z:i},features:t})}let u=[...l.values()].sort((t,r)=>t.index.z-r.index.z||t.index.y-r.index.y||t.index.x-r.index.x),p=[];for(let{index:t,features:n}of u){let l={zoom:t.z};for(let u of n){if(!u?.geometry||!a&&u.properties?.layerName!==o)continue;let n={...u.properties};if(a||delete n.layerName,s&&!s(l,{...u,properties:n}))continue;let c={type:"Feature",geometry:function t(r,i){let n=2**i.z,a=t=>{if("number"==typeof t[0]){let[r,a,...o]=t;return[(i.x+r)/n*360-180,360/Math.PI*Math.atan(Math.exp((1-2*(i.y+a)/n)*Math.PI))-90,...o]}return t.map(a)};return"GeometryCollection"===r.type?{...r,geometries:(r.geometries||[]).map(r=>t(r,i))}:{type:r.type,coordinates:a(r.coordinates)}}(u.geometry,t),properties:n,source:r,tile:{...t}},f=a?u.id:function(t,r,i,n){let{promoteId:a}=i,o=t.id;if(a){let t="string"==typeof a?a:a[n];"boolean"==typeof(o="string"==typeof t?r[t]:void 0)&&(o=Number(o))}return"string"==typeof o||"number"==typeof o?o:void 0}(u,n,i,o);null!=f&&(c.id=f),o&&(c.sourceLayer=o),p.push(c)}}return p}(a.visibleTiles,t,n,r||{})}finalizeState(){this.state.loadToken++,this.state.sourceData=new Map,this.clearSourceTilesets(),this.releaseLabelPlacement()}updateLabelPlacement(){let t=!!this.props.separateLabelPlacement,{labelPlacement:r,sharedLabelPlacementKey:i}=this.state;if(!r||!i!==t)if(this.releaseLabelPlacement(),t)this.state.labelPlacement=new vR;else{let t=vN(this);this.state.sharedLabelPlacementKey=t,this.state.labelPlacement=vj(t)}}releaseLabelPlacement(){let{labelPlacement:t,sharedLabelPlacementKey:r}=this.state;r?v$(r):t?.destroy(),this.state.labelPlacement=null,this.state.sharedLabelPlacementKey=null}clearSourceTilesets(){for(let t of this.state.tilesets.values())t.finalize();this.state.tilesets.clear(),this.state.tilesetSourceLayers.clear()}updateSourceTilesets(t){let r,{transformRequest:i=null}=this.props,n=new Set(Object.values(t.sources||{}).filter(t=>SI(t))),a=new Set(Object.values(t.sources||{}).filter(t=>t?.type==="raster-dem"&&t.tiles)),o=this.state.tileLoadOptions!==this.props.loadOptions||this.state.tileFetch!==this.props.fetch||this.state.tileTransformRequest!==i||this.state.tileMaxStretch!==this.props.projectedMaxStretch||this.state.tileTaskEnabled!==this.isTileTaskEnabled(),s=(r=_j(this.getStyleConfig()),SD(S$((t.layers||[]).filter(t=>wK.has(t.type)),t,r))),l=t=>Sj(this.props.loadOptions,s.get(t))?.mvt?.layers,u={clipToMercatorRange:"globe"===this.props.mode||"map"!==this.props.mode&&pl(this.context.viewport)||pu(this.context.viewport)},p=new Map([...[...n].map(t=>[t,JSON.stringify(l(t)??null)+("geojson"===t.type?`:${u.clipToMercatorRange}`:"")]),...[...a].map(t=>[t,`dem:${vn(t)}`])]);for(let[t,r]of this.state.tilesets)(!p.has(t)||o||this.state.tilesetSourceLayers.get(t)!==p.get(t))&&(r.finalize(),this.state.tilesets.delete(t),this.state.tilesetSourceLayers.delete(t));for(let r of(this.state.fillSourceLayers=new Map([...n].map(r=>[r,SR(t.layers||[],t,r)])),this.state.pathSourceLayers=new Map([...n].map(r=>[r,SR(t.layers||[],t,r,["line","fill"])])),this.state.tileLoadOptions=this.props.loadOptions,this.state.tileFetch=this.props.fetch,this.state.tileTransformRequest=i,this.state.tileMaxStretch=this.props.projectedMaxStretch??null,this.state.tileTaskEnabled=this.isTileTaskEnabled(),this.state.sourceStyleLayers=function(t,r){let i=_j(r),n=(t.layers||[]).filter(t=>wK.has(t.type)),a=new Map;for(let r of S$(n,t,i))"vector"===r.type&&a.set(r.source,[...a.get(r.source)||[],...r.styleLayers]);return a}(t,this.getStyleConfig()),n))if(!this.state.tilesets.has(r)){let t=new _X({id:`${this.id}-loader`,data:pV(r),fetch:cm(this.props.fetch,"arrayBuffer",i),loadOptions:cE(r,Sj(_H(this.props.loadOptions,i),s.get(r)))});t.context=this.context;let n="vector"===r.type?new _X({...t.props,loaders:[hC]}):null;n&&(n.context=this.context);let a=this.state.zoomLoadGate,o=this.state.tileCenterPriority,l=SF(r,t,u,{target:()=>{let t=this.getCurrentLayer()??this,r=t.context?.viewport;if(pu(r)){let t=pT(r);return t&&{projection:t}}return"map"!==t.getDrawMode(r)||pv(r)?null:{projection:null}},sourceLayers:()=>this.state.fillSourceLayers.get(r)??null,pathSourceLayers:()=>this.state.pathSourceLayers.get(r)??null,getPriority:t=>o.getPriority(t)},n&&this.state.tileTaskEnabled?{enabled:()=>this.isTileTaskEnabled(),loader:n,styleLayers:()=>this.state.sourceStyleLayers.get(r)??[],zoom:()=>{let t=(this.getCurrentLayer()??this).context?.viewport;return t?pm(t):void 0}}:void 0),c=new w.TL({requestScheduler:function(t,r,i,{maxRequests:n,debounceTime:a}){let o=new _.A({throttleRequests:n>0||a>0,maxConcurrency:n,debounceTimeMs:a});return{async scheduleRequest(n,a){let{tile:s,signal:l}=n,u=r.delay>0&&await r.wait(l,()=>(function(t,r){for(let i=r;i.z>Math.max(0,r.z-3);){let r=t.getParentIndex(i);if(!r)break;i=r;let n=t.getTile(i);if(n?.contentReady&&n.content)return!0}return!1})(t(),s.index));return l.aborted||u&&("loading"!==s.contentState||!t().visibleTiles.includes(s))?null:o.scheduleRequest(n,()=>{var t,r;return t=a(n),r=i.getPriority(s.index),1!==t?t:t+r/(1+r)})}}}(()=>c,a,o,t.props),...t._getTilesetOptions(),adapter:function(t,r,i){return{...i,getTileIndices(n){let a=n.viewState;return t.noteZoom(a.id,a.zoom),r.noteViewport(a),i.getTileIndices(n)}}}(a,o,p0(this.props.projectedMaxStretch,pq(r))),..._G(r),tileSize:r.tileSize||512,zoomOffset:-.5,getTileData:t=>t.signal?.aborted?null:Promise.resolve(l(t)).then(async r=>r&&!await f.wait(t)?null:r)}),f=new pP({getPriority:t=>o.getPriority(t),getVisibleTiles:()=>c.visibleTiles.map(t=>({id:t.id,index:t.index,isLoading:"loading"===t.contentState}))});this.state.tilesets.set(r,c),this.state.tilesetSourceLayers.set(r,p.get(r))}for(let t of a)if(!this.state.tilesets.has(t)){let r=_V(t,_H(this.props.loadOptions,i),this.props.projectedMaxStretch);this.state.tilesets.set(t,r),this.state.tilesetSourceLayers.set(t,p.get(t))}}isTileTaskEnabled(){let{onTileLoad:t,onViewportLoad:r}=this.getCurrentProps();return!t&&!r}getLabelPlacement(){this.updateLabelPlacement();let t=this.state.labelPlacement;return t.interval=Math.max(0,Number(this.props.labelPlacementInterval)||0),t}getCurrentProps(){return(this.getCurrentLayer()??this).props}reportTileLoad(t){let{reportedTiles:r}=this.state;r.has(t)&&r.get(t)===t.content||(r.set(t,t.content),this.getCurrentProps().onTileLoad?.(t))}checkViewportLoad(){let{resolvedStyle:t,renderedStyle:r,spriteAtlases:i,loadedToken:n,loadToken:a}=this.state;if(n!==a||!t||r!==t||!i)return;let o=[];for(let t of this.getSubLayers()){if(this.state.insertedLayers.has(t))continue;let r=function(t){if(t instanceof Z.A){let r=t.state?.tileset;return r?.isLoaded?r.selectedTiles:null}if(t instanceof V){let r=t.state?.tileset,i=Array.from(t.state?.tilesetViews?.values()??[]);return r&&i.length&&i.every(t=>t.isLoaded)?i.flatMap(t=>t.selectedTiles?.map(t=>Pi(r,t))??[]):null}return[]}(t);if(!r)return;o.push(...r)}let s=[...new Set(o)],l=this.state.viewportTiles,u=l?.length===s.length&&l.every((t,r)=>t===s[r]);s.length&&!u&&(this.state.viewportTiles=s,this.getCurrentProps().onViewportLoad?.(s))}updateAttributions(t,r){let i=t?function(t,r,i){let n=new Set((t.layers||[]).filter(t=>{let n;return(n=_j(i)).basemap&&wK.has(t.type)&&("symbol"!==t.type||n.labels)&&t.layout?.visibility!=="none"&&!(void 0!==t.minzoom&&r<t.minzoom)&&!(void 0!==t.maxzoom&&r>=t.maxzoom)}).map(t=>t.source)),a=[];for(let[r,i]of Object.entries(t.sources||{})){let{attribution:t}=i||{};n.has(r)&&"string"==typeof t&&t.trim()&&!a.includes(t)&&a.push(t)}return a.filter(t=>!a.some(r=>r!==t&&r.includes(t)))}(t,r,this.getStyleConfig()):[],n=JSON.stringify(i);n!==this.state.attributions&&(this.state.attributions=n,this.getCurrentProps().onAttributionChange?.(i))}addTileCallbacks(t){return t.map(t=>{if(this.state.insertedLayers.has(t))return t;if(t instanceof V){let{data:r,onTileLoad:i,onViewportLoad:n}=t.props;return r&&"object"==typeof r&&"invalidateTile"in r?t.clone({onTileLoad:t=>{i?.(t),this.reportTileLoad(Pi(r,t))},onViewportLoad:(t,r)=>{n?.(t,r),Promise.resolve().then(()=>this.getCurrentLayer()?.checkViewportLoad())}}):t}if(!(t instanceof Z.A))return t;let{onTileLoad:r,onViewportLoad:i}=t.props;return t.clone({onTileLoad:t=>{r?.(t),this.reportTileLoad(t)},onViewportLoad:t=>{i?.(t),Promise.resolve().then(()=>this.getCurrentLayer()?.checkViewportLoad())}})})}filterSubLayer(t){return!po(t)&&super.filterSubLayer(t)}renderLayers(){let{resolvedStyle:t}=this.state,{viewport:r}=this.context,i=pm(r);if(this.state.renderedStyle=t,!t){this.updateAttributions(null,i);let t=this.props.insertLayers||[];return this.setInsertedLayers(t),t.map(t=>t.layers)}let n=this.getStyleWithSourceData(t),a=fm(n,this.props.globalState),o=function(t,r,i){let n=fm(t,r),a=i.style,o=i.base!==t||!a,s=t.layers.map((t,r)=>{let s=fb(t),l=function(t,r=fb(t)){let i=fx.get(t);if(i&&fv(i.snapshot,r))return i.names;let n=new Set;fy(t.paint,n),fy(t.layout,n),fy(t.filter,n);let a=[...n].sort();return fx.set(t,{snapshot:r,names:a}),a}(t,s);if(!l.length&&!fw(t))return o||=a?.layers[r]!==t,t;let u=[...s,...l.flatMap(t=>{let r=n[t];return null!==r&&"object"==typeof r?["object",JSON.stringify(r)]:[typeof r,r]})],p=i.layers.get(t);return p&&fv(p.key,u)||(p={key:u,layer:function(t,r){let i={...t};if(Array.isArray(t.filter)&&(i.filter=[...t.filter],c2(i.filter,r)),fw(t)){let n=fa("visibility",t.layout.visibility,r)?.evaluate(0);i.layout={...t.layout,visibility:"none"===n?"none":"visible"}}return c2(i,r),i}(t,n)},i.layers.set(t,p)),o||=a?.layers[r]!==p.layer,p.layer});if(o){let r=s.every((r,i)=>r===t.layers[i])?t:{...t,layers:s};Object.assign(i,{base:t,style:r})}return i.values=n,i.style}(this.state.paintTransitions.apply(n,i,this.getTransitionTime(),a),this.props.globalState,this.state.globalStateCache);this.updateAttributions(o,i),this.state.zoomLoadGate.delay=Math.max(0,Number(this.props.zoomLoadDelay)||0),this.updateSourceTilesets(o),this.state.zoomKey=this.getZoomKey(o,r);let s=this.getValidInsertions(n),l=function({idPrefix:t="basemap",mode:r="map",globe:i,styleDefinition:n,zoom:a=0,loadOptions:o,fetch:s,transformRequest:l,rejectRasterTile:u,onError:p,spriteAtlases:c,fontFamily:f,glyphs:d,labelPlacement:h,featureState:g,pickable:m,extrusionLighting:y,tilesets:b,projected:x,firstPerson:_,projectedMaxStretch:S,styleLayerProps:P,insertLayers:L}){let T=_j(i),M=(n.layers||[]).filter(t=>wK.has(t.type)),{insertions:A,topLayers:z}=function(t,r,i){let n=[],a=[];if(!t?.length)return{insertions:n,topLayers:a};let o=r.layers||[],s=new Map(i.map((t,r)=>[t,r]));for(let{beforeId:r,layers:l}of t){if(null==r){a.push(l);continue}let t=o.findIndex(t=>t.id===r);if(t<0)throw Sr(r);let u=i.length;for(let r=t;r<o.length;r++){let t=s.get(o[r]);if(void 0!==t){u=t;break}}n.push({index:u,layers:l})}return n.sort((t,r)=>t.index-r.index),{insertions:n,topLayers:a}}(L,n,M),C=[];w$("Generating basemap layers",{mode:r,styleLayerCount:M.length,sourceCount:Object.keys(n.sources||{}).length});let k=!T.atmosphere||x||_?null:function(t,r,i){let{sky:n}=t;if(!n||"object"!=typeof n)return null;let{anchor:a,position:o}=Sk(t,i);return{sky:n,zoom:i,light:{anchor:a,position:o},globeColor:function(t,r){let i=t.filter(t=>"background"===t.type&&_v(t,r)).pop();if(!i)return wZ;let n=_m(i,r);if(void 0!==n["background-pattern"])return null;let a=dl(n["background-color"]??ft("background-color"),n["background-opacity"]??1);return 255===a[3]?a:null}(r,i)}}(n,M,a),O=t=>"deck"===y?wj(t,{shadowEnabled:!1}):t;return C.push(...(function({idPrefix:t,mode:r,config:i,styleLayers:n,zoom:a,sky:o}){let s=[];o&&s.push(new gt({id:`${t}-root-sky`,pass:"sky",...o}));let l=n.some(t=>"background"===t.type&&_v(t,a));return"globe"!==r||l||s.push(new Y.A({id:`${t}-background-fallback`,data:wV,getPolygon:t=>t,stroked:!1,filled:!0,getFillColor:wZ,parameters:wG(r)})),s})({idPrefix:t,mode:r,config:T,styleLayers:M,zoom:a,sky:k}).map(O)),T.basemap?C.push(...function({idPrefix:t,styleLayers:r,styleDefinition:i,zoom:n,config:a,loadOptions:o,fetch:s,transformRequest:l,rejectRasterTile:u,onError:p,mode:c,spriteAtlases:f,fontFamily:d,glyphs:h,labelPlacement:g,featureState:m,pickable:y,extrusionLighting:b,tilesets:x,projected:_,firstPerson:S,projectedMaxStretch:P,styleLayerProps:L,insertions:T=[]}){let M,A=function(t){let r=t.filter(t=>"symbol"===t.type),[i,n]=SO,a=(n-i)/Math.max(r.length,1);return new Map(r.map((t,r)=>[t,[i+r*a,i+(r+1)*a]]))}(r.filter(t=>SE(t,a))),z=new Set(T.map(t=>r[t.index]).filter(t=>!!t)),C=S$(r,i,a,z),k=C.filter(t=>"raster"===t.type&&t.source?.type!=="image"&&t.styleLayers[0].layout?.visibility!=="none"||t.styleLayers.some(t=>_v(t,n))),O=new Map(r.map((t,r)=>[t,r])),E="globe"===c?r.findIndex(t=>"fill-extrusion"===t.type&&_v(t,n)):-1,I="globe"===c?E>=0?E+1:-1:T.length>0?T[0].index:-1,F=new Set(I>=0?r.slice(I):[]),R=new Map,D=new Map,j=r=>{let T,[z]=r.styleLayers;if("background"===r.type)return function({idPrefix:t,layer:r,zoom:i,mode:n,projected:a,firstPerson:o,spriteAtlases:s}){let l=_m(r,i),u=l["background-opacity"]??1,p="globe"===n?wV:wU,c=void 0!==l["background-pattern"],[f]=c?m9(p,r,i,s,"background-pattern"):[],d=c?f?dl([255,255,255,1],u):wQ:dl(l["background-color"]??ft("background-color"),u),h=`${t}-${r.id}${f?"-pattern":o?"-ground":""}`,g=wG(n);if(f){let t,r,{getFillPatternScale:o,...s}=yo(f,i),l={extensions:[_n],...s,getFillPatternScale:o,getFillPatternOffset:(t=f.getFillPattern,r=f.getPixelRatio,[0,_$(f,t,r,i)]),getFillPatternFadeTransform:function(t,r){let i=t.getPixelRatio,{zoomIn:n,zoomOut:a,scales:o}=t.getFillPatternFade,[s,l]=o;return ys(o,[_$(t,n,i/s,r,2),_$(t,a,i/l,r,.5)])}(f,i),getFillColor:d,parameters:g};return"globe"===n?new lH.A({id:h,data:p,getPolygon:t=>t,stroked:!1,filled:!0,...l}):new px({id:h,geographic:!a,...l})}return a||o?new px({id:h,geographic:o,getFillColor:d,parameters:g}):new Y.A({id:h,data:p,getPolygon:t=>t,stroked:!1,filled:!0,getFillColor:d,parameters:g})}({idPrefix:t,layer:z,zoom:n,mode:c,projected:_,firstPerson:S,spriteAtlases:f});if("raster"===r.type&&r.source?.type==="image")return function({idPrefix:t,layer:r,source:i,zoom:n,mode:a,loadOptions:o,fetch:s,transformRequest:l,depthTested:u,onError:p}){let c=_m(r,n),f=_B(c),d=wg(f),h="nearest"===_N(c,"raster-resampling")||"nearest"===_N(c,"resampling"),g=hZ(i),m=_H(o,l);return new h0({id:`${t}-${r.id}`,image:i.url,corners:g,fetch:cm(s||cs,"image",l,"Image"),...m?{loadOptions:m}:{},opacity:_N(c,"raster-opacity")**2.2,...d?{extensions:[_s],rasterColorAdjustments:f}:{},textureParameters:h?_u:null,onError:t=>{p?p(p6("image",t,{sourceId:r.source,url:i.url})):wN("Image failed to load",t,{layerId:r.id,sourceId:r.source})},parameters:"globe"===a&&function([t,r,i]){let[n,a]=pc(t),[o,s]=pc(r),[l,u]=pc(i);return(o-n)*(u-a)-(s-a)*(l-n)>0}(g)?{...wW(a,u),cullMode:"front"}:wW(a,u)})}({idPrefix:t,layer:z,source:r.source,zoom:n,mode:c,loadOptions:o,fetch:s,transformRequest:l,onError:p,depthTested:F.has(z)});if("raster"===r.type)return function({idPrefix:t,layer:r,source:i,zoom:n,mode:a,loadOptions:o,fetch:s,transformRequest:l,rejectRasterTile:u,onError:p,depthTested:c,projectedMaxStretch:f,hidden:d=!1}){var h;let g,m=_m(r,n),y=_B(m),v=wg(y),b="nearest"===_N(m,"raster-resampling")||"nearest"===_N(m,"resampling"),x=_G(i),w=cE(i,_H(o,l)),_=Math.max(0,Number(_N(m,"raster-fade-duration"))||0);return new hG({id:`${t}-${r.id}`,hidden:d,data:pV(i),...void 0===f?{}:{maxStretch:f},...x,tileBounds:pq(i),fetch:cm(s||cs,"image",l),...w?{loadOptions:w}:{},...u?{getTileData:(h={sourceId:r.source||"",minZoom:x.minZoom,rejectTile:u,loadOptions:w},(!(g=wD.get(i))||g.options.tiles!==pV(i)||g.options.rejectTile!==h.rejectTile||g.options.loadOptions!==h.loadOptions||g.options.sourceId!==h.sourceId||g.options.minZoom!==h.minZoom||g.options.decodeImage!==h.decodeImage||g.options.cropImage!==h.cropImage)&&(g=new wR({...h,tiles:pV(i)}),wD.set(i,g)),g).getTileData}:{},updateTriggers:{getTileData:u||null},tileSize:i.tileSize||512,opacity:_N(m,"raster-opacity")**2.2,...v?{extensions:[_s],rasterColorAdjustments:y}:{},textureParameters:b?_u:null,rasterFadeDuration:_,renderSubLayers:t=>{let{west:r,south:i,east:n,north:o}=t.tile?.bbox||{},s=t.rasterColorBlendParameters;return new hH({...t,id:b?`${t.id}-nearest`:t.id,_imageCoordinateSystem:"cartesian",..._>0?{extensions:[...t.extensions||[],_l]}:{},data:null,image:t.data,bounds:[r,i,n,o],parameters:s?{...wW(a,c),...s}:wW(a,c)})},onTileError:(t,n)=>{wB(p,t,n,{source:i,sourceId:r.source,message:"Raster tile failed to load",details:{layerId:r.id,sourceId:r.source}})},parameters:wW(a,c)})}({idPrefix:t,layer:z,source:r.source,zoom:n,mode:c,loadOptions:o,fetch:s,transformRequest:l,rejectRasterTile:u,onError:p,depthTested:F.has(z),projectedMaxStretch:P,hidden:!_v(z,n)});if("hillshade"===r.type||"color-relief"===r.type){let i,a=x?.get(r.source);return a||((i=D.get(r.source))||(i={tileset:_V(r.source,_H(o,l),P),consumers:new Set},D.set(r.source,i)),a=i.tileset),("hillshade"===r.type?function({idPrefix:t,layer:r,tileset:i,demTilesetOwner:n,source:a,zoom:o,mode:s,depthTested:l,onError:u}){var p;let c,f,d,h,g,m,y=(c=vs((p=_m(r,o))["hillshade-illumination-direction"],335),f=vs(p["hillshade-illumination-altitude"],45),d=vu(p["hillshade-shadow-color"],[0,0,0,1]),g=Math.min((h=vu(p["hillshade-highlight-color"],[1,1,1,1])).length,4),m=Math.max(c.length,f.length,d.length,h.length),c=vp(c,m),f=vp(f,m),d=vp(d,m),h=vp(h,m),{method:vo[p["hillshade-method"]]??0,exaggeration:p["hillshade-exaggeration"]??.5,accent:p["hillshade-accent-color"]?vl(p["hillshade-accent-color"]):[0,0,0,1],viewportAnchored:"map"!==p["hillshade-illumination-anchor"],directions:c.slice(0,g),altitudes:f.slice(0,g),shadows:d.slice(0,g),highlights:h.slice(0,g)}),v="nearest"===_N(_m(r,o),"resampling")?"nearest":"linear";return new vb({id:`${t}-${r.id}`,data:i,demTilesetOwner:n,..._G(a),tileSize:a.tileSize||512,visible:0!==y.exaggeration,hillshadeParameters:y,hillshadeSubLayerProps:{textureParameters:{minFilter:v,magFilter:v,mipmapFilter:"none"},parameters:wW(s,l)},onTileError:(t,i)=>{wB(u,t,i,{source:a,sourceId:r.source,message:"DEM tile failed to load",details:{layerId:r.id,sourceId:r.source}})},parameters:wW(s,l)})}:function({idPrefix:t,layer:r,tileset:i,demTilesetOwner:n,source:a,zoom:o,mode:s,depthTested:l,onError:u}){let p=_m(r,o),c=p["color-relief-opacity"]??1,f=r.paint?.["color-relief-color"],d="nearest"===_N(p,"resampling")?"nearest":"linear";return new vk({id:`${t}-${r.id}`,data:i,demTilesetOwner:n,..._G(a),tileSize:a.tileSize||512,visible:c>0&&v_(f,1/0).colorStops.some(t=>t[3]>0),colorReliefColor:f,colorReliefOpacity:c,colorReliefUnpack:vn(a),colorReliefSubLayerProps:{textureParameters:{minFilter:d,magFilter:d,mipmapFilter:"none"},parameters:wW(s,l)},onTileError:(t,i)=>{wB(u,t,i,{source:a,sourceId:r.source,message:"DEM tile failed to load",details:{layerId:r.id,sourceId:r.source}})},parameters:wW(s,l)})})({idPrefix:t,layer:z,tileset:a,demTilesetOwner:i,source:r.source,zoom:n,mode:c,depthTested:F.has(z),onError:p})}let k=x?.get(r.source);if(!k){if(!(T=R.get(r.source))){M??=SD(C);let t=SR(C.flatMap(t=>t.styleLayers),i,r.source),n=new _X({data:pV(r.source),fetch:cm(cl,"arrayBuffer",l),loadOptions:cE(r.source,Sj(_H(o,l),M.get(r.source)))});T={tileset:new w.TL({...n._getTilesetOptions(),adapter:p0(P,pq(r.source)),..._G(r.source),tileSize:r.source.tileSize||512,zoomOffset:-.5,getTileData:SF(r.source,n,{clipToMercatorRange:"globe"===c||!!_},{target:()=>"map"!==c||_||S?null:{projection:null},sourceLayers:()=>t})}),consumers:new Set},R.set(r.source,T)}k=T.tileset}return function({idPrefix:t,id:r,sourceId:i,source:n,tileset:a,styleLayers:o,zoom:s,config:l,loadOptions:u,mode:p,sourceTilesetOwner:c,depthTestedFrom:f=-1,labelPriorityRanges:d,styleDefinition:h,spriteAtlases:g,fontFamily:m,glyphs:y,labelPlacement:b,styleLayerProps:x,onError:w,featureState:_,pickable:S,extrusionLighting:P}){let L=new d5,T=o.map(t=>(function(t,r,i,n){if(!Object.keys(n.paint||{}).some(t=>fs(n,t)?.isStateDependent))return;let a=function(t,r,i,n){let a=t?.[r];if(a){if(i?.type==="vector"){let t=n["source-layer"];return"string"==typeof t?a[t]:void 0}return a}}(t,r,i,n),o=n["source-layer"];return{get:t=>{if(!a)return;let r=mc(t,i,o);return void 0===r?void 0:a[r]},token:function(t){if(!t)return 0;let r=mf.get(t);return void 0===r&&(r=md++,mf.set(t,r)),r}(a)}})(_,i,n,t));return new _X({id:`${t}-${r}`,data:a||pV(n),...{sourceTilesetOwner:c},...S?{pickable:S}:{},..."deck"===P?{extrusionLighting:P}:{},styleSourceId:i,styleSource:n,..._G(n),paintStyle:h?.layers,tileSize:n.tileSize||512,zoomOffset:-.5,loadOptions:{...u||{},mvt:{...u?.mvt||{},shape:"geojson-table"}},onTileError:(t,r)=>{wB(w,t,r,{source:n,sourceId:i,message:"Vector tile layer failed",details:{sourceId:i},missingIsEmpty:!0})},onTileLoad:t=>{let r=t.content;0===(Array.isArray(r)||dQ(r)?d1(r):0)&&w$("Loaded empty vector tile",{sourceId:i,tileIndex:t.index})},parameters:wW(p,"map"===p&&0===f),updateTriggers:{renderSubLayers:[di(s,_y(o)),f,h,g,m,y,b,x,T.map(t=>t?.token??-1).join(",")]},renderLabelLayers:(t,r,i)=>[...t].flatMap(([t,n])=>{let a=o[t];if(!a)return[];let c=Si({props:{...r(`labels-${JSON.stringify(a.id)}`),...i.has(t)?{visible:!1}:{},[_x]:t},styleLayer:a,features:[],tiles:n,config:l,mode:p,zoom:s,opacity:1,paint:_m(a,s),collisionPriorityRange:d?.get(a),spriteAtlases:g,loadOptions:u,fontFamily:m,glyphs:y,labelPlacement:b});return wj(c,x?.get(a))}),renderHeatmapLayers:(t,r)=>[...t].flatMap(([t,i])=>{let n=o[t],a=n?.type==="heatmap"?function({props:t,styleLayer:r,points:i,zoom:n}){let a=mp(ds(r,["heatmap-radius"],n,([t])=>Math.max(0,Number(t??g1)||0))),o=mp(ds(r,["heatmap-weight"],n,([t])=>Math.max(0,Number(t??g2)||0))),s=ds(r,["heatmap-intensity"],n,([t])=>Math.max(0,Number(t??g3)||0)).value,l=ds(r,["heatmap-opacity"],n,([t])=>Math.min(1,Math.max(0,Number(t??g4)||0))).value;return 0===i.length||0===l?null:new ms({...t,data:i,coordinateSystem:"lnglat",coordinateOrigin:[0,0,0],modelMatrix:null,extensions:[],pickable:!1,opacity:(t.opacity??1)*l,getRadius:a.value,getWeight:o.value,intensity:s,colorRamp:function(t){let r=fs(t,"heatmap-color");r||(v??=fa("heatmap-color",ft("heatmap-color")),r=v);let i=ml.get(r);if(!i){i=new Uint8Array(1024);for(let t=0;t<256;t++){let n=r.evaluateWithGlobals({zoom:0,heatmapDensity:t/255}),a=Math.round((n?.[3]??0)*255);for(let r=0;r<3;r++){let o=a>0?Math.round(n[r]):0;i[4*t+r]=Math.round(o*a/255)}i[4*t+3]=a}ml.set(r,i)}return i}(r),updateTriggers:{getRadius:a.updateTrigger,getWeight:o.updateTrigger}})}({props:{...r(`heatmap-${JSON.stringify(n.id)}`),[_x]:t},styleLayer:n,points:i,zoom:s}):null;return a&&n?[wj(a,x?.get(n))]:[]}),renderSubLayers:r=>{let a=_b(r.data),c=L.forTile(a),v=[],w=r[_Z],_=r[_K],S=!!r[_P]||null!==r.highlightedFeatureId&&void 0!==r.highlightedFeatureId,P=r[_T],M=!!(r[_M]&&P),A=[],z=0,C=()=>{if(A.length>0){let t=1===A.length?x?.get(A[0].styleLayer):void 0;v.push(wj(SS({props:{...r,[_x]:z,mapFills:t?void 0:r.mapFills,[_T]:r[_M]&&t?null:P},styles:A,mode:p}),t)),A=[]}};return o.forEach((o,L)=>{if(!_v(o,s))return;let k=c.filter(o,s);if(d1(a)>0&&0===k.length&&w$("Vector tile rendered no matching features",{sourceId:i,layerId:o.id,sourceLayer:o["source-layer"],tileIndex:r.tile?.index}),0===k.length)return"symbol"===o.type&&w?void w.set(L,_q):void("fill"!==o.type&&"line"!==o.type&&C());let O=f>=0&&L>=f,E="line"===o.type?gS(k,o,"line-sort-key",s):"fill"===o.type?gS(k,o,"fill-sort-key",s):k,I=function(t,r,i,n,a,o){if("fill"===t.type)return t.paint?.["fill-pattern"]!==void 0?null:Sd({styleLayer:t,features:r,mode:i,zoom:n,depthTested:a,featureState:o});if("line"!==t.type||t.paint?.["line-gradient"]!==void 0||t.paint?.["line-pattern"]!==void 0)return null;let s=Sa(t,n);return"function"==typeof s.value?null:Sd({styleLayer:t,features:r,mode:i,zoom:n,depthTested:a,lineShape:s.value,featureState:o})}(o,E,p,s,O,T[L]);if(I){if(P&&!(r[_M]&&x?.has(o))&&Sg(I,r[_M])&&Sm(I,p),I.drawsFill||I.drawsLines||I.deferredPaint){let t="globe"===p||S||x?.has(o)||r.mapFills&&I.isFill&&!I.hasFillStyle?null:Sy(I,M);!function(t,r,i,n=!1){return 0!==t.length&&null!==i&&Sy(t[0],n)===i&&!(r.isLine&&Sx(r.features).polygons&&t.some(t=>Sx(t.features).lines))}(A,I,t,M)&&(C(),z=L),A.push(I),null===t&&C()}return}if("symbol"===o.type&&w)return void w.set(L,k);if("heatmap"===o.type)return void _?.set(L,function(t,r,i){let n=`${r.x}/${r.y}/${r.z}/${i}`,a=mu.get(t);a||(a=new Map,mu.set(t,a));let o=a.get(n);if(!o){o=[];let s=2**r.z,l=(t,n)=>{let a,l,u;if(i){let[t,i]=pc([n[0],n[1]]);a=t/512*s-r.x,l=(1-i/512)*s-r.y,u=[n[0],n[1]]}else[a,l]=n,u=pf([512*(r.x+a)/s,512*(1-(r.y+l)/s)]);a>=0&&a<1&&l>=0&&l<1&&o.push({position:u,feature:t})};for(let r of t){let t=r.geometry;if(t?.type==="Point")l(r,t.coordinates);else if(t?.type==="MultiPoint")for(let i of t.coordinates)l(r,i)}a.set(n,o)}return o}(k,r.tile.index,"lnglat"===r.coordinateSystem));C();let F=x?.get(o),R=function({idPrefix:t,sourceId:r,styleLayer:i,features:n,props:a,zoom:o,config:s,mode:l,depthTested:u,collisionPriorityRange:p,spriteAtlases:c,loadOptions:f,fontFamily:d,glyphs:h,labelPlacement:g,light:m,featureState:y,wrapped:v,lineMetrics:b,styleProps:x}){if(0===n.length)return null;if("symbol"===i.type){let t=_m(i,o);return Si({props:a,styleLayer:i,features:n,config:s,mode:l,zoom:o,opacity:1,paint:t,collisionPriorityRange:p,spriteAtlases:c,loadOptions:f,fontFamily:d,glyphs:h,labelPlacement:g})}if("circle"===i.type)return function({baseProps:t,id:r,styleLayer:i,features:n,globeBounds:a,wrapped:o=!1,zoom:s,featureState:l,styleProps:u,translate:p=null,parameters:c}){let f=function(t){let r=gX.get(t);if(r)return r;let i=t.every(t=>t.geometry?.type==="Point")?t:t.flatMap(t=>t.geometry?.type==="Point"?[t]:t.geometry?.type==="MultiPoint"?t.geometry.coordinates.map(r=>({...t,position:r})):[]);return gX.set(t,i),i}(n),d=a?function(t,r,i){let n=g0.get(t);if(n?.bounds===r&&n.wrapped===i)return n.points;let{west:a,north:o,east:s,south:l}=r,u=180===s&&!i,p=1e-12>=Math.abs(l-gQ),c=t.filter(t=>{let[r,i]=t.position??t.geometry.coordinates;return r>=a-1e-12&&(u?r<=s+1e-12:r<s-1e-12)&&i<=o+1e-12&&(p?i>=l-1e-12:i>l+1e-12)}),f=c.length===t.length?t:c;return g0.set(t,{bounds:r,wrapped:i,points:f}),f}(f,a,o):f;if(0===d.length)return null;let h=gF.some(t=>u?.[t]!=null)?null:function(t,r,i){let n=dn(t,gk),a=dn(t,gO),o=dn(t,gE),s=dn(t,gI),l=[n,a,o,s];if(l.every(t=>!t.isZoomDependent))return null;let u=de(r),p=u+.25,c=t=>t?.map(t=>t/255)??[0,0,0,-1],f=(t,r)=>t.isZoomDependent?t.evaluate(r):void 0,d=null,h=r=>ds(t,r.names,p,r.combine,i,{exactZoom:!0,stepZoom:u});return{evaluate:t=>{let i=dt(t,r);return d?.zoom!==i&&(d={zoom:i,paint:{size:[f(n,i)??-1,f(a,i)??-1],fillColor:c(f(o,i)),lineColor:c(f(s,i)),blend:l.map(t=>fo(t.interpolation,i,u,p))}}),d.paint},widthChangesWithZoom:a.isZoomDependent,size:n.isZoomDependent&&n.isFeatureDependent||a.isZoomDependent&&a.isFeatureDependent?h({names:[...gk.names,...gO.names],combine:([t,r])=>[gk.combine([t]),gO.combine([r])]}):null,fill:o.isZoomDependent&&o.isFeatureDependent?h(gE):null,line:s.isZoomDependent&&s.isFeatureDependent?h(gI):null}}(i,s,l),g=t=>ds(i,t.names,s,t.combine,l),m=g(h?gk:{names:[...gk.names,...gO.names],combine:([t,r])=>gk.combine([t])+gO.combine([r])/2}),y=g(gO),v=g(gE),b=g(gI),x=ds(i,["circle-blur"],s,([t])=>Math.min(1,Math.max(0,Number(t??gC)||0)),l),w=ds(i,["circle-pitch-alignment"],s,([t])=>t),_=ds(i,["circle-pitch-scale"],s,([t])=>t),S="map"!==w.value,P=i.paint?.["circle-blur"]!==void 0;return new gN({...t,id:r,data:gS(d,i,"circle-sort-key",s),getPosition:t=>t.position??t.geometry.coordinates,getRadius:m.value,getLineWidth:y.value,getFillColor:v.value,getLineColor:b.value,circleZoomPaint:h?.evaluate??null,...h?.size?{getNextCircleSize:h.size.value}:{},...h?.fill?{getNextCircleFillColor:h.fill.value}:{},...h?.line?{getNextCircleLineColor:h.line.value}:{},extensions:[...t.extensions||[],...P?[gG]:[],...p?[gH]:[],..."viewport"===_.value?[p?gY:gJ]:[]],...P?{getBlur:x.value}:{},...p,billboard:S,stroked:i.paint?.["circle-stroke-width"]!==void 0&&(0!==y.value||!!h?.widthChangesWithZoom),updateTriggers:{getRadius:m.updateTrigger,getLineWidth:y.updateTrigger,getFillColor:v.updateTrigger,getLineColor:b.updateTrigger,getNextCircleSize:h?.size?.updateTrigger,getNextCircleFillColor:h?.fill?.updateTrigger,getNextCircleLineColor:h?.line?.updateTrigger,getBlur:P?x.updateTrigger:void 0},radiusUnits:"pixels",lineWidthUnits:"pixels",radiusMinPixels:0,lineWidthMinPixels:0,filled:!0,antialiasing:!0,parameters:c})}({baseProps:{..._D(a),[_w]:[i.id]},id:_L(a.id,i.id),styleLayer:i,globeBounds:"globe"===l?a.tile?.bbox:void 0,wrapped:v,features:n,zoom:o,featureState:y,styleProps:x,translate:i.paint?.["circle-translate"]===void 0?null:Ss(i,o,"circle"),parameters:{...wW(l,u),depthCompare:"less-equal",depthWriteEnabled:!1}});if("fill-extrusion"===i.type)return function(t){let{styleLayer:r,features:i,zoom:n,spriteAtlases:a}=t;if(r.paint?.["fill-extrusion-pattern"]===void 0)return ST(t);let o=m9(i,r,n,a,"fill-extrusion-pattern");return[!0,!1].flatMap(r=>o.map(i=>ST({...t,features:i.features},i,r)))}({props:a,mode:l,depthTested:u,styleLayer:i,features:n,zoom:o,light:m,featureState:y,spriteAtlases:c});if("line"===i.type)return function({props:t,styleLayer:r,features:i,mode:n,zoom:a,depthTested:o,featureState:s,lineMetrics:l,spriteAtlases:u}){let p=Sa(r,a),c=(i,u,c)=>{let f=(t,i)=>Sd({styleLayer:r,features:t,mode:n,zoom:a,depthTested:o,lineShape:i,lineMetrics:l,pattern:u,featureState:s});return"function"!=typeof p.value?SS({props:t,styles:[f(i,p.value)],mode:n,idSuffix:c}):(function(t,r,i){let n=[r.layout?.["line-cap"],r.layout?.["line-join"],r.layout?.["line-miter-limit"],i.updateTrigger],a=So.get(t);a||(a=new WeakMap,So.set(t,a));let o=a.get(r);if(o&&o.key.every((t,r)=>t===n[r]))return o.groups;let s=i.value,l=new Map;for(let r of t){let t=s(r),i=Sv(t),n=l.get(i);n||(n={key:i,shape:t,features:[]},l.set(i,n)),n.features.push(r)}let u=[...l.values()];return a.set(r,{key:n,groups:u}),u})(i,r,p).map(r=>SS({props:t,styles:[f(r.features,r.shape)],mode:n,idSuffix:`${c}-${r.key}`}))};if(r.paint?.["line-pattern"]!==void 0){let t=m9(i,r,a,u,"line-pattern"),n=yn(i,t);return n.flatMap(t=>c(t.features,t.group,n.length>1?`-pattern-${t.key}`:""))}return c(i,void 0,"")}({props:a,styleLayer:i,features:n,mode:l,zoom:o,depthTested:u,featureState:y,lineMetrics:b,spriteAtlases:c});if("fill"===i.type&&i.paint?.["fill-pattern"]!==void 0){let t=m9(n,i,o,c);if(t.length>0){let r=yn(n,t),s=Sl(i),p=s?function(t,r){let i=ya.get(r);if(!i){let n=new Set(r.flatMap(t=>t.features));i=n.size===t.length?[]:t.filter(t=>!n.has(t)),ya.set(r,i)}return i}(n,t):[],c=s&&(r.length>1||p.length>0),f=r.map(t=>{let n=Sd({styleLayer:i,features:t.features,mode:l,zoom:o,depthTested:u,pattern:t.group,featureState:y});return SS({props:a,styles:[c?{...n,drawsLines:!1}:n],mode:l,idSuffix:r.length>1?`-pattern-${t.key}`:""})});return c&&f.push(SS({props:a,styles:[Sd({styleLayer:i,features:n,mode:l,zoom:o,depthTested:u,featureState:y})],mode:l,idSuffix:"-outline"})),f}}return SS({props:a,styles:[Sd({styleLayer:i,features:n,mode:l,zoom:o,depthTested:u,featureState:y})],mode:l})}({idPrefix:t,sourceId:i,styleLayer:o,features:E,props:{...r,[_x]:L},zoom:s,config:l,mode:p,depthTested:O,collisionPriorityRange:d?.get(o),spriteAtlases:g,loadOptions:u,fontFamily:m,glyphs:y,labelPlacement:b,light:Sk(h,s),featureState:T[L],wrapped:"geojson"===n.type,lineMetrics:"geojson"===n.type&&!!n.lineMetrics,styleProps:F});v.push(wj(R,F))}),C(),dQ(a)&&a.prepareForZoom(s),v.flat().filter(t=>!!t)}})}({idPrefix:t,id:r.id,sourceId:r.sourceId,source:r.source,tileset:k,sourceTilesetOwner:T,styleLayers:r.styleLayers,depthTestedFrom:r.styleLayers.findIndex(t=>F.has(t)),zoom:n,config:a,loadOptions:o,mode:c,labelPriorityRanges:A,styleDefinition:i,spriteAtlases:f,fontFamily:d,glyphs:h,labelPlacement:g,styleLayerProps:L,onError:p,featureState:m,pickable:y,extrusionLighting:b})},$=[],N=0;for(let t of k){let r=O.get(t.styleLayers[0]);for(;N<T.length&&T[N].index<=r;)$.push(T[N++].layers);$.push(wj(wj(j(t),"vector"!==t.type&&"deck"===b?{shadowEnabled:!1}:void 0),"vector"===t.type?void 0:L?.get(t.styleLayers[0])))}for(let t of T.slice(N))$.push(t.layers);return $}({idPrefix:t,styleLayers:M,styleDefinition:n,zoom:a,config:T,loadOptions:o,fetch:s,transformRequest:l,rejectRasterTile:u,onError:p,mode:r,spriteAtlases:c,fontFamily:f,glyphs:d,labelPlacement:h,featureState:g,pickable:m,extrusionLighting:y,tilesets:b,projected:x,firstPerson:_,projectedMaxStretch:S,styleLayerProps:P,insertions:A})):C.push(...A.map(t=>t.layers)),C.push(...(function({idPrefix:t,mode:r,config:i,styleLayers:n,zoom:a,sky:o}){let s=[];return"globe"===r&&i.basemap&&s.push(new Y.A({id:`${t}-background-north-pole`,data:wq,getPolygon:t=>t,stroked:!1,filled:!0,getFillColor:function(t,r){let i=t.find(t=>"fill"===t.type&&`${t["source-layer"]||""}`.includes("water"));if(!i)return[20,40,68,255];let n=_m(i,r);return dl(n["fill-color"],n["fill-opacity"]??1)}(n,a),parameters:wG(r)})),"globe"===r&&o&&s.push(new gt({id:`${t}-root-atmosphere`,pass:"atmosphere",...o})),s})({idPrefix:t,mode:r,config:T,styleLayers:M,zoom:a,sky:k}).map(O)),C.push(z),C.flat(1/0).filter(t=>!!t)}({insertLayers:s,idPrefix:this.props.id,featureState:this.props.featureState,pickable:this.props.pickable,extrusionLighting:this.props.extrusionLighting,mode:this.getDrawMode(r),globe:this.getStyleConfig(),styleDefinition:o,zoom:i,loadOptions:this.props.loadOptions,fetch:this.props.fetch,transformRequest:this.props.transformRequest,rejectRasterTile:this.props.rejectRasterTile,onError:t=>this.reportError(t),spriteAtlases:this.state.spriteAtlases,fontFamily:this.props.fontFamily,glyphs:this.props.fontFamily?null:this.state.glyphs,labelPlacement:this.getLabelPlacement(),tilesets:this.state.tilesets,projected:pu(r),firstPerson:pv(r),projectedMaxStretch:this.props.projectedMaxStretch,styleLayerProps:function(t,r,i){if(!t||i===r)return t;let n=new Map(t);return r.layers.forEach((r,a)=>{let o=t.get(r);o&&n.set(i.layers[a],o)}),n}(this.getStyleLayerPropsMap(n),n,o)});this.setInsertedLayers(s);let u=this.getTerrainLayer(o),{extensions:p}=this.props;if(0===p.length&&!u)return this.addTileCallbacks(l);let c=l.map(t=>{let r;if(this.state.insertedLayers.has(t))return t;let i=p.length?this.addExtensions(t):t;return u?(r=i.props.extensions||[]).some(t=>t instanceof pn.A)?i:i.clone({extensions:[...r,SQ]}):i});return this.addTileCallbacks(u?[u,...c]:c)}getTerrainLayer(t){let r=pu(this.context.viewport)?null:function(t){let r=t?.terrain;if(!r||"object"!=typeof r||"string"!=typeof r.source)return null;let i=t.sources[r.source];if(i?.type!=="raster-dem"||!i.tiles)return null;let{exaggeration:n}=r;return{sourceId:r.source,source:i,exaggeration:"number"==typeof n&&Number.isFinite(n)&&n>=0?n:1}}(t),i=r&&this.state.tilesets.get(r.source);if(!r||!i)return null;let{source:n,sourceId:a,exaggeration:o}=r;return new SY({id:`${this.props.id}:terrain`,data:i,..._G(n),tileSize:n.tileSize||512,exaggeration:o,sourceBounds:pq(n),onTileError:(t,r)=>{wB(t=>this.reportError(t),t,r,{source:n,sourceId:a,message:"DEM tile failed to load",details:{sourceId:a}})}})}addExtensions(t){let{extensions:r}=this.props,i={extensions:[...t.props.extensions||[],...r],updateTriggers:{...t.props.updateTriggers}};for(let t of r){let{updateTriggers:r,...n}=t.getSubLayerProps.call(this,t);Object.assign(i,n),Object.assign(i.updateTriggers,r)}return t.clone(i)}setInsertedLayers(t){this.state.insertedLayers=new Set([t.map(t=>t.layers)].flat(1/0).filter(t=>!!t))}getValidInsertions(t){let{insertLayers:r}=this.props;if(!r?.length)return[];let i=new Set((t.layers||[]).map(t=>t.id)),n=({beforeId:t})=>null==t||i.has(t),a=r.filter(t=>!n(t)).map(t=>t.beforeId),o=JSON.stringify(a),s=this.state.insertionError;if(a.length&&(s?.style!==t||s.beforeIds!==o))for(let t of a)this.raiseError(Sr(t),"");return this.state.insertionError=a.length?{style:t,beforeIds:o}:null,r.filter(n)}getPickingInfo(t){let r=super.getPickingInfo(t),{sourceLayer:i}=t;if(i&&this.state.insertedLayers.has(i))return r.layer=i,r;let n=this.getSubLayers().find(t=>t instanceof SY);if(n&&r.viewport&&r.coordinate){let{viewport:t,x:i,y:a}=r,o=n.unprojectOnSurface(t,[i-t.x,a-t.y]);o&&(r.coordinate=o)}return r}},Pe=new Set(["setStyle","addSource","removeSource","setGeoJSONSourceData","setSprite","setGlyphs"]);function Pt(t){return!!t&&"object"==typeof t}var Pr=new WeakMap;function Pi(t,r){let i=Pr.get(r);return i||((i=new q.I(r.index)).id=r.id,i.zoom=r.zoom,i.bbox=r.bbox,i.userData=r.userData,Object.defineProperties(i,{content:{get:()=>r.content},data:{get:()=>"loading"===r.contentState?r.whenReady():r.content},isLoaded:{get:()=>r.contentReady},isLoading:{get:()=>"loading"===r.contentState},needsReload:{get:()=>r.needsReload},parent:{get:()=>r.parent&&Pi(t,r.parent)},children:{get:()=>r.children.map(r=>Pi(t,r))}}),i.setNeedsReload=()=>t.invalidateTile(r),i.abort=()=>{"loading"===r.contentState&&t.invalidateTile(r)},Pr.set(r,i)),i}async function Pn(t,r,i,n){let a=r||{};return cZ(await cj(t,a,"Style"),{...a,sourceCache:i,onError:n,baseUrl:a.baseUrl||t})}function Pa(t,r){return"string"==typeof t?t:cV(t)&&cH.get(t)||r}},671916(t,r,i){var n,a;i.d(r,{W:()=>n}),(a=n||(n={}))[a.V1=0]="V1",a[a.V2=1]="V2",a[a.V3=2]="V3",a[a.V4=3]="V4",a[a.V5=4]="V5"},809624(t,r,i){i.d(r,{D:()=>u,S:()=>l});var n=i(671916),a=i(537589);let o=Symbol.for("apache-arrow/Schema"),s=Symbol.for("apache-arrow/Field");class l{static isSchema(t){return(null==t?void 0:t[o])===!0}constructor(t=[],r,i,a=n.W.V5){this.fields=t||[],this.metadata=r||new Map,i||(i=c(this.fields)),this.dictionaries=i,this.metadataVersion=a}get[Symbol.toStringTag](){return"Schema"}get names(){return this.fields.map(t=>t.name)}toString(){return`Schema<{ ${this.fields.map((t,r)=>`${r}: ${t}`).join(", ")} }>`}select(t){let r=new Set(t);return new l(this.fields.filter(t=>r.has(t.name)),this.metadata)}selectAt(t){return new l(t.map(t=>this.fields[t]).filter(Boolean),this.metadata)}assign(...t){let r=t[0]instanceof l?t[0]:new l(Array.isArray(t[0])?t[0]:t),i=[...this.fields],n=p(p(new Map,this.metadata),r.metadata),a=r.fields.filter(t=>{let r=i.findIndex(r=>r.name===t.name);return!~r||(i[r]=t.clone({metadata:p(p(new Map,i[r].metadata),t.metadata)}))&&!1}),o=c(a,new Map);return new l([...i,...a],n,new Map([...this.dictionaries,...o]))}}l.prototype.fields=null,l.prototype.metadata=null,l.prototype.dictionaries=null,l.prototype[o]=!0,Object.defineProperty(l,Symbol.hasInstance,{value:function(t){return Function.prototype[Symbol.hasInstance].call(this,t)||this===l&&l.isSchema(t)}});class u{static isField(t){return(null==t?void 0:t[s])===!0}static new(...t){let[r,i,n,a]=t;return t[0]&&"object"==typeof t[0]&&({name:r}=t[0],void 0===i&&(i=t[0].type),void 0===n&&(n=t[0].nullable),void 0===a&&(a=t[0].metadata)),new u(`${r}`,i,n,a)}constructor(t,r,i=!1,n){this.name=t,this.type=r,this.nullable=i,this.metadata=n||new Map}get typeId(){return this.type.typeId}get[Symbol.toStringTag](){return"Field"}toString(){return`${this.name}: ${this.type}`}clone(...t){let[r,i,n,a]=t;return t[0]&&"object"==typeof t[0]?{name:r=this.name,type:i=this.type,nullable:n=this.nullable,metadata:a=this.metadata}=t[0]:[r=this.name,i=this.type,n=this.nullable,a=this.metadata]=t,u.new(r,i,n,a)}}function p(t,r){return new Map([...t||new Map,...r||new Map])}function c(t,r=new Map){for(let i=-1,n=t.length;++i<n;){let n=t[i].type;if(a.pe.isDictionary(n))if(r.has(n.id)){if(r.get(n.id)!==n.dictionary)throw Error("Cannot create Schema containing two different dictionaries with the same Id")}else r.set(n.id,n.dictionary);n.children&&n.children.length>0&&c(n.children,r)}return r}u.prototype.type=null,u.prototype.name=null,u.prototype.nullable=null,u.prototype.metadata=null,u.prototype[s]=!0,Object.defineProperty(u,Symbol.hasInstance,{value:function(t){return Function.prototype[Symbol.hasInstance].call(this,t)||this===u&&u.isField(t)}})}}]);
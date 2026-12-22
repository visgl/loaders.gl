"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["6009"],{60608(t,e,i){i.d(e,{h:()=>u});var o=i(597506),n=i(953439),r=i(907914),s=i(508994),a=i(257285),l=i(946147),h=i(503962),c=i(631785),f=i(919679),g=i(67645);class u{get length(){return this.prepared?.length??0}getBounds(){return this.prepared?.bounds??null}getPickingObject(t){return this.prepared?.rows.at(t)}get hasRowIndexes(){return!!this.prepared?.columns.rowIndexes}constructor(t,e,i,o=!1,n=!1){this.device=t,this.definitions=e,this.name=i,this.useRowIndexes=o,this.useTable=n,this.version=0,this.conversionRevision=0,this.loading=!1}getBufferLayouts(t=!1){let e={};for(let t of Object.values(this.definitions))e[t.attribute]="color"===t.semantic?"unorm8x4":1===t.size?"float32":`float32x${t.size}`,"position"===t.semantic&&(e[`${t.attribute}64Low`]="float32x3");t&&(e.rowIndexes="uint32");let i=0,o=Object.entries(e).map(([t,e])=>{let o={attribute:t,format:e,byteOffset:i};return i+=(0,h.Ft)(e).byteLength,o});return[{name:`${this.name}-initial`,stepMode:"instance",byteStride:0,attributes:o}]}needsUpdate(t,e){return!this.request||t.data!==this.request.source||t._dataLoadOptions!==e._dataLoadOptions||!(0,r.b)(t.modelMatrix,e.modelMatrix,1)||t.colorFormat!==e.colorFormat||!(0,r.b)(t.coordinateOrigin,e.coordinateOrigin,1)||t.coordinateSystem!==e.coordinateSystem||Object.entries(this.definitions).some(([i,o])=>t[i]!==e[i]||t[o.accessor]!==e[o.accessor])}updateIfNeeded({props:t,oldProps:e,changeFlags:i},{dataLoading:o,changed:n,failed:r,positionOptions:s,prepareFallbacks:a,normalizedColors:l=!1}){if(!o&&(i.dataChanged||i.updateTriggersChanged||i.projectionChanged||this.request?.normalizedColors!==l||this.needsUpdate(t,e)))return this.update(t,n,r,s,a,!i.projectionChanged&&!i.updateTriggersChanged,l)}async update(t,e,o,n={},s,a=!0,l=!1){var h;let u=++this.version;!a&&this.conversionRevision++;let d=this.conversionRevision;this.loading=!0;let p=this.request,m={source:t.data,normalizedColors:l};this.request=m;let L=[];try{let o,v,b,y=this.getRows(t.data,p);if(m.rows=y,u!==this.version)return;if(n.requireRows&&!y.length){this.prepared?.destroy(),this.prepared={columns:{},length:0,source:t.data,rows:y,destroy(){}},this.loading=!1,e();return}let{ArrowConverter:w}=await Promise.all([i.e("40445"),i.e("94070"),i.e("20609")]).then(i.bind(i,671933)),{appendArrowColumn:x}=await Promise.all([i.e("40445"),i.e("94070"),i.e("84165")]).then(i.bind(i,320900)),C=new w(this.device),A=this.prepared,E=A?.revision===d&&(0,r.b)(t.updateTriggers,A.props?.updateTriggers,2)&&a&&"snapshots"!==t._dataLoadOptions&&!n.transform&&!A?.transformed&&A?.fp64===n.fp64&&A?.props&&["modelMatrix","coordinateOrigin","coordinateSystem","colorFormat"].every(e=>(0,r.b)(t[e],A.props[e],1)),S={},P=new Set,T={},_=!0;n={...n,onPosition:t=>{if(!t){_=!1;return}o??(o=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]]);for(let e=0;e<3;e++){let i=t[e]??0;o[0][e]=Math.min(o[0][e],i),o[1][e]=Math.max(o[1][e],i)}}};let R=(0,g.S)(t,this.definitions,this.useTable);for(let[t,e]of Object.entries(this.definitions)){let i=R[t];if(!i)continue;if(i instanceof c.M){let t="color"===e.semantic?"unorm8x4":1===e.size?"float32":"float32x"+e.size;if(i.format!==t&&!(e.allowPackedXY&&"float32x2"===i.format))throw Error("GPU column format must match the shader input");if("position"===e.semantic){if(n.transform)throw Error("GPU positions cannot be CPU-preprojected");_=!1}}let o=i instanceof c.M?{vector:i,residualVector:void 0,destroy(){}}:await x(C,i,{name:t,semantic:"vector"===e.semantic?"numeric":e.semantic,..."position"===e.semantic?{format:"float32x3",transform:n.transform??void 0,fp64:n.fp64}:{}},t=>L.push(t),E?A?.arrow?.[t]:void 0);if(!(i instanceof c.M)){for(let e of(S[t]=o,o.resources))A?.resources?.has(e)&&P.add(e);o.bounds&&(n.onPosition(o.bounds[0]),n.onPosition(o.bounds[1]))}if(u!==this.version){for(let t of L)t.destroy();return}let r=o.vector.data.map(t=>t.length);if(b&&(r.length!==b.length||r.some((t,e)=>t!==b[e])))throw Error("Arrow column chunk structures must match");if(b??(b=r),v??(v=o.vector.length),o.vector.length!==v)throw Error("Arrow column lengths must match");T[e.attribute]=o.vector,"position"===e.semantic&&o.residualVector&&(T[`${e.attribute}64Low`]=o.residualVector)}if(v??(v=y.length),b??(b=[v]),y.length&&y.length!==v)throw Error("data rows must match Arrow column lengths");let M=s?.(y,v,t=>L.push(t));for(let[e,i]of Object.entries(this.definitions))R[e]||(T[i.attribute]=await this.makeAccessorColumn(t,i.accessor,i.size,"color"===i.semantic,v,L,T,n,y,"position"===i.semantic?`${i.attribute}64Low`:void 0,i.defaultValue,M?.[i.accessor],i.attribute,l?i.defaultColor:void 0));for(let e of(this.useRowIndexes&&t.data?.attributes?.rowIndexes&&(T.rowIndexes=await this.makeAccessorColumn(t,"rowIndexes",1,!1,v,L,T,n,y)),Object.values(this.definitions)))"position"===e.semantic&&(T[h=`${e.attribute}64Low`]??(T[h]=new f.z({format:"float32x3",value:new Float32Array(3)})));if("webgpu"===this.device.type){let t=Object.values(T),e=t.filter(t=>t instanceof c.M).length+Number(t.some(t=>t instanceof f.z));if(e>this.device.limits.maxVertexBuffers)throw Error(`${this.name} Arrow columns require ${e} vertex buffers; this device supports ${this.device.limits.maxVertexBuffers}`)}if(u!==this.version){for(let t of L)t.destroy();return}for(let t of P)A?.resources?.delete(t);this.prepared?.destroy();let F=new Set([...L,...P]);this.prepared={columns:T,arrow:S,resources:F,props:t,fp64:n.fp64,transformed:!!n.transform,revision:d,length:v,chunkLengths:b,bounds:v&&_?o:void 0,source:t.data,rows:y,destroy:()=>{for(let t of F)t.destroy();F.clear()}},this.loading=!1,e()}catch(t){for(let t of L)t.destroy();u===this.version&&(this.loading=!1,o(t),e())}}draw(t,e,i,o,n){let r=this.prepared;if(!r?.length)return;let s={},a={},h=[];for(let[t,e]of Object.entries(r.columns)){if(e instanceof f.z){a[t]=e;continue}let i=0,o=(r.chunkLengths??[]).filter(t=>t>0).map(t=>{let o=0,n=e.data.find(t=>i<o+t.length||(o+=t.length,!1)),r=n.byteOffset+(i-o)*n.byteStride;return i+=t,{buffer:n.buffer instanceof l.kL?n.buffer.buffer:n.buffer,byteOffset:r,length:t,format:e.format,byteStride:n.byteStride,rowByteLength:n.rowByteLength}});s[t]={name:t,format:e.format,length:e.length,byteStride:e.byteStride,rowByteLength:e.rowByteLength,data:o},h.push({name:t,stepMode:"instance",byteStride:e.byteStride,attributes:[{attribute:t,format:e.format,byteOffset:0}]})}t.setAttributeVectors({...s,...a},h),t.drawBatches(e,{vectors:s,onBatch:({rowIndexOffset:e,rowCount:o})=>{void 0!==n&&t.setInstanceCount(Math.max(0,Math.min(o,n-e))),i?.(e,o)}},o)}destroy(){this.version++,this.prepared?.destroy(),this.prepared=void 0,this.request=void 0}getRows(t,e){if(t&&Number.isFinite(t.length))return{length:t.length,at:e=>t[e]};if(t&&Number.isFinite(t.numRows)&&"function"==typeof t.get)return{length:t.numRows,at:e=>t.get(e)};let i=t?.[Symbol.iterator]?.();if(!i)return{length:0,at:()=>null};if(i===t){if(e&&e.source===t){if(e.rows)return e.rows;throw Error("Replace a failed row iterator before retrying")}if(this.prepared&&this.prepared.source===t)return this.prepared.rows}let o=Array.from({[Symbol.iterator]:()=>i});return{length:o.length,at:t=>o[t]}}async makeAccessorColumn(t,e,i,r,l,g,u,d,p,m,L=0,v,b,y){let w=!1,x=v??t.data?.attributes?.[e]??(b&&t.data?.attributes?.[b]);if(x){let o=ArrayBuffer.isView(x)?{value:x}:x instanceof s.h?{buffer:x}:x,n=o.value,f=o.size??(r?t.colorFormat?.length:void 0)??i,u=o.type??(n instanceof Float64Array?"float64":n?a.r.getDataType(n):"rowIndexes"===e?"uint32":r?"unorm8":"float32");!o.type&&(o.normalized??r)&&"float64"!==u&&(u=u.replace("int","norm"));let p="float64"===u?null:a.r.getDataTypeInfo(u);if(!o.constant&&f===i&&"float64"!==u&&(!p.integer||"rowIndexes"===e)&&!(m&&(d.transform||n))){let t=1===i?u:`${u}x${i}`,r=(0,h.Ft)(t).byteLength,a=o.buffer??this.device.createBuffer({data:n,usage:s.h.VERTEX|s.h.COPY_SRC|s.h.COPY_DST});if(o.buffer||g.push(a),l&&(o.offset??0)+(l-1)*(o.stride??r)+r>a.byteLength)throw Error("Binary attribute is shorter than the Arrow columns");return m&&d.onPosition?.(null),new c.M({type:"buffer",name:e,buffer:a,ownsBuffer:!1,format:t,length:l,byteOffset:o.offset??0,rowByteLength:r,byteStride:o.stride??r})}let L="float64"===u?Float64Array:a.r.getTypedArrayConstructor(u),v=n??await o.buffer.readAsync(),b=n??new L(v.buffer,v.byteOffset,v.byteLength/L.BYTES_PER_ELEMENT),y=(o.stride??f*b.BYTES_PER_ELEMENT)/b.BYTES_PER_ELEMENT,C=(o.offset??0)/b.BYTES_PER_ELEMENT,A=o.constant?1:l;if(A&&C+(A-1)*y+f>b.length)throw Error("Binary attribute is shorter than the Arrow columns");w=r;let E=t=>{if(!p?.normalized)return t;let e=8*p.byteLength;return p.signed?Math.max(-1,t/(2**(e-1)-1)):t/(2**e-1)},S=t=>1===f?E(b[C+t*y]):Array.from(b.subarray(C+t*y,C+t*y+f),E);t={...t,[e]:o.constant?S(0):(t,{index:e})=>S(e)}}let C=t[e],A="rowIndexes"===e?"uint32":r&&!w?"unorm8x4":1===i?"float32":`float32x${i}`,E=m&&d.fp64?new Float32Array(Math.max(1,l)*i):void 0,S=(e,n,s)=>{if(m&&d.onPosition?.(e),m&&d.transform&&(e=d.transform(e)),1===i){let t=Number.isFinite(e)?e:e?.[0];n[s]=Number.isFinite(t)?t:L;return}if(y&&!w&&Array.isArray(e)&&("function"==typeof C||e!==y)){(0,o.I)(e,n,s,"RGB"===t.colorFormat?3:i),"RGB"===t.colorFormat&&(n[s+3]=255);return}for(let o=0;o<i;o++)n[s+o]=r&&!w&&3===o&&"RGB"===t.colorFormat?255:e?.[o]??(r&&3===o?w?1:255:0),E&&(E[s+o]=(e?.[o]??0)-n[s+o])};if("function"!=typeof C){let t="rowIndexes"===e?new Uint32Array(i):r&&!w?new Uint8ClampedArray(i):new Float32Array(i);return S(C,t,0),E&&(u[m]=new f.z({format:"float32x3",value:E.slice(0,i)})),new f.z({format:A,value:t instanceof Uint8ClampedArray?new Uint8Array(t.buffer):t})}let P="rowIndexes"===e?new Uint32Array(l*i):r&&!w?new Uint8ClampedArray(l*i):new Float32Array(l*i),{objectInfo:T}=(0,n.X)(null);T.data=t.data;for(let t=0;t<l;t++)T.index=t,S(C(p.at(t)??null,T),P,t*i);let _=t=>{let i=this.device.createBuffer({data:t,usage:s.h.VERTEX|s.h.COPY_DST|s.h.COPY_SRC});return g.push(i),new c.M({type:"buffer",name:e,buffer:i,ownsBuffer:!1,format:A,length:l})};return E&&(u[m]=_(E)),_(P)}}},748416(t,e,i){i.d(e,{HF:()=>s,i0:()=>a,qO:()=>r,zv:()=>n});var o=i(73598);let n=4;function r(){return{color:[0,0,0],position:[0,0,0],halfAxisX:[0,0,0],halfAxisY:[0,0,0],normal:[0,0,-1],disk:0}}let s={color:"vec3<f32>",position:"vec3<f32>",halfAxisX:"vec3<f32>",halfAxisY:"vec3<f32>",normal:"vec3<f32>",disk:"i32"};function a(t,e=!1){return Array.from({length:n},(i,n)=>{let s=t[n];if(!s)return r();let a=(0,o.sC)(s.color||(e?[255,255,255]:[1,1,1]),e);return{position:s.position,halfAxisX:s.halfAxisX,halfAxisY:s.halfAxisY,normal:s.normal,disk:+("disk"===s.type),color:a.map(t=>t*(s.intensity??1e3))}})}},825261(t,e,i){i.d(e,{x:()=>a});var o=i(748416);let n=`\
precision highp int;

// #if (defined(SHADER_TYPE_FRAGMENT) && defined(LIGHTING_FRAGMENT)) || (defined(SHADER_TYPE_VERTEX) && defined(LIGHTING_VERTEX))
struct AmbientLight {
  vec3 color;
};

struct PointLight {
  vec3 color;
  vec3 position;
  vec3 attenuation; // 2nd order x:Constant-y:Linear-z:Exponential
};

struct SpotLight {
  vec3 color;
  vec3 position;
  vec3 direction;
  vec3 attenuation;
  vec2 coneCos;
};

struct DirectionalLight {
  vec3 color;
  vec3 direction;
};

struct UniformLight {
  vec3 color;
  vec3 position;
  vec3 direction;
  vec3 attenuation;
  vec2 coneCos;
};

struct AreaLightUniform {
  vec3 color; vec3 position; vec3 halfAxisX; vec3 halfAxisY; vec3 normal; int disk;
};

layout(std140) uniform lightingUniforms {
  int enabled;
  int directionalLightCount;
  int pointLightCount;
  int spotLightCount;
  vec3 ambientColor;
  UniformLight lights[5];
  int areaLightCount;
  AreaLightUniform areaLights[4];
} lighting;

PointLight lighting_getPointLight(int index) {
  UniformLight light = lighting.lights[index];
  return PointLight(light.color, light.position, light.attenuation);
}

SpotLight lighting_getSpotLight(int index) {
  UniformLight light = lighting.lights[lighting.pointLightCount + index];
  return SpotLight(light.color, light.position, light.direction, light.attenuation, light.coneCos);
}

DirectionalLight lighting_getDirectionalLight(int index) {
  UniformLight light =
    lighting.lights[lighting.pointLightCount + lighting.spotLightCount + index];
  return DirectionalLight(light.color, light.direction);
}

float getPointLightAttenuation(PointLight pointLight, float distance) {
  return pointLight.attenuation.x
       + pointLight.attenuation.y * distance
       + pointLight.attenuation.z * distance * distance;
}

float getSpotLightAttenuation(SpotLight spotLight, vec3 positionWorldspace) {
  vec3 light_direction = normalize(positionWorldspace - spotLight.position);
  float coneFactor = smoothstep(
    spotLight.coneCos.y,
    spotLight.coneCos.x,
    dot(normalize(spotLight.direction), light_direction)
  );
  float distanceAttenuation = getPointLightAttenuation(
    PointLight(spotLight.color, spotLight.position, spotLight.attenuation),
    distance(spotLight.position, positionWorldspace)
  );
  return distanceAttenuation / max(coneFactor, 0.0001);
}

// #endif
`,r=`\
// #if (defined(SHADER_TYPE_FRAGMENT) && defined(LIGHTING_FRAGMENT)) || (defined(SHADER_TYPE_VERTEX) && defined(LIGHTING_VERTEX))
const MAX_LIGHTS: i32 = 5;

struct AmbientLight {
  color: vec3<f32>,
};

struct PointLight {
  color: vec3<f32>,
  position: vec3<f32>,
  attenuation: vec3<f32>, // 2nd order x:Constant-y:Linear-z:Exponential
};

struct SpotLight {
  color: vec3<f32>,
  position: vec3<f32>,
  direction: vec3<f32>,
  attenuation: vec3<f32>,
  coneCos: vec2<f32>,
};

struct DirectionalLight {
  color: vec3<f32>,
  direction: vec3<f32>,
};

struct UniformLight {
  color: vec3<f32>,
  position: vec3<f32>,
  direction: vec3<f32>,
  attenuation: vec3<f32>,
  coneCos: vec2<f32>,
};

struct AreaLightUniform {
  color: vec3f, position: vec3f, halfAxisX: vec3f, halfAxisY: vec3f, normal: vec3f, disk: i32,
};

struct lightingUniforms {
  enabled: i32,
  directionalLightCount: i32,
  pointLightCount: i32,
  spotLightCount: i32,
  ambientColor: vec3<f32>,
  lights: array<UniformLight, 5>,
  areaLightCount: i32,
  areaLights: array<AreaLightUniform, 4>,
};

@group(2) @binding(auto) var<uniform> lighting : lightingUniforms;

fn lighting_getPointLight(index: i32) -> PointLight {
  let light = lighting.lights[index];
  return PointLight(light.color, light.position, light.attenuation);
}

fn lighting_getSpotLight(index: i32) -> SpotLight {
  let light = lighting.lights[lighting.pointLightCount + index];
  return SpotLight(light.color, light.position, light.direction, light.attenuation, light.coneCos);
}

fn lighting_getDirectionalLight(index: i32) -> DirectionalLight {
  let light = lighting.lights[lighting.pointLightCount + lighting.spotLightCount + index];
  return DirectionalLight(light.color, light.direction);
}

fn getPointLightAttenuation(pointLight: PointLight, distance: f32) -> f32 {
  return pointLight.attenuation.x
       + pointLight.attenuation.y * distance
       + pointLight.attenuation.z * distance * distance;
}

fn getSpotLightAttenuation(spotLight: SpotLight, positionWorldspace: vec3<f32>) -> f32 {
  let lightDirection = normalize(positionWorldspace - spotLight.position);
  let coneFactor = smoothstep(
    spotLight.coneCos.y,
    spotLight.coneCos.x,
    dot(normalize(spotLight.direction), lightDirection)
  );
  let distanceAttenuation = getPointLightAttenuation(
    PointLight(spotLight.color, spotLight.position, spotLight.attenuation),
    distance(spotLight.position, positionWorldspace)
  );
  return distanceAttenuation / max(coneFactor, 0.0001);
}
`;var s=i(73598);let a={props:{},uniforms:{},name:"lighting",defines:{},uniformTypes:{enabled:"i32",directionalLightCount:"i32",pointLightCount:"i32",spotLightCount:"i32",ambientColor:"vec3<f32>",lights:[{color:"vec3<f32>",position:"vec3<f32>",direction:"vec3<f32>",attenuation:"vec3<f32>",coneCos:"vec2<f32>"},5],areaLightCount:"i32",areaLights:[o.HF,o.zv]},defaultUniforms:h(),bindingLayout:[{name:"lighting",group:2}],firstBindingSlot:0,source:r,vs:n,fs:n,getUniforms:function(t,e={}){t=t?{...t}:t;let i=(t?.lights||[]).filter(t=>"rect"===t.type||"disk"===t.type);if(!t)return h();t.lights&&(t={...t,...function(t){let e={pointLights:[],spotLights:[],directionalLights:[]};for(let i of t||[])switch(i.type){case"ambient":e.ambientLight=i;break;case"directional":e.directionalLights?.push(i);break;case"point":e.pointLights?.push(i);break;case"spot":e.spotLights?.push(i)}return e}(t.lights),lights:void 0});let{useByteColors:n,ambientLight:r,pointLights:a,spotLights:f,directionalLights:g}=t||{};if(!(r||a&&a.length>0||f&&f.length>0||g&&g.length>0)&&0===i.length)return{...h(),enabled:0};let u={...h(),...function({useByteColors:t,ambientLight:e,pointLights:i=[],spotLights:o=[],directionalLights:n=[]}){let r=c(),s=0,a=0,h=0,f=0;for(let e of i){if(s>=5)break;r[s]={...r[s],color:l(e,t),position:e.position,attenuation:e.attenuation||[1,0,0]},s++,a++}for(let e of o){var g;if(s>=5)break;r[s]={...r[s],color:l(e,t),position:e.position,direction:e.direction,attenuation:e.attenuation||[1,0,0],coneCos:[Math.cos((g=e).innerConeAngle??0),Math.cos(g.outerConeAngle??Math.PI/4)]},s++,h++}for(let e of n){if(s>=5)break;r[s]={...r[s],color:l(e,t),direction:e.direction},s++,f++}return i.length+o.length+n.length>5&&console.warn("MAX_LIGHTS exceeded, truncating to 5"),{ambientColor:l(e,t),directionalLightCount:f,pointLightCount:a,spotLightCount:h,lights:r}}({useByteColors:n,ambientLight:r,pointLights:a,spotLights:f,directionalLights:g})};return u.areaLightCount=Math.min(i.length,o.zv),u.areaLights=(0,o.i0)(i,(0,s.eS)(t.useByteColors,!0)),void 0!==t.enabled&&(u.enabled=+!!t.enabled),u}};function l(t={},e){let{color:i=[0,0,0],intensity:o=1}=t;return(0,s.sC)(i,(0,s.eS)(e,!0)).map(t=>t*o)}function h(){return{enabled:1,directionalLightCount:0,pointLightCount:0,spotLightCount:0,ambientColor:[.1,.1,.1],lights:c(),areaLightCount:0,areaLights:(0,o.i0)([])}}function c(){return Array.from({length:5},()=>({color:[1,1,1],position:[1,1,2],direction:[1,1,1],attenuation:[1,0,0],coneCos:[1,0]}))}}}]);
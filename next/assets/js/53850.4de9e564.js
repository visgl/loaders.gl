"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["53850"],{121839(e,t,r){function i(e,t,r){n(e.typedBuffer,t.typedBuffer,r,e.typedBufferStride,t.typedBufferStride)}function n(e,t,r,i=3,o=i){if(e.length/i!==Math.ceil(t.length/o))return e;let a=e.length/i,s=r[0],l=r[1],d=r[2],c=r[4],h=r[5],u=r[6],f=r[8],p=r[9],m=r[10],g=r[12],v=r[13],_=r[14],y=0,x=0;for(let r=0;r<a;r++){let r=t[y],n=t[y+1],a=t[y+2];e[x]=s*r+c*n+f*a+g,e[x+1]=l*r+h*n+p*a+v,e[x+2]=d*r+u*n+m*a+_,y+=o,x+=i}return e}function o(e,t,r){a(e.typedBuffer,t.typedBuffer,r,e.typedBufferStride,t.typedBufferStride)}function a(e,t,r,i=3,n=i){if(e.length/i!==Math.ceil(t.length/n))return;let o=e.length/i,s=r[0],l=r[1],d=r[2],c=r[3],h=r[4],u=r[5],f=r[6],p=r[7],m=r[8],g=0,v=0;for(let r=0;r<o;r++){let r=t[g],o=t[g+1],a=t[g+2];e[v]=s*r+c*o+f*a,e[v+1]=l*r+h*o+p*a,e[v+2]=d*r+u*o+m*a,g+=n,v+=i}}function s(e,t,r,i=3,n=i){let o=Math.min(e.length/i,t.length/n),a=0,l=0;for(let s=0;s<o;s++)e[l]=r*t[a],e[l+1]=r*t[a+1],e[l+2]=r*t[a+2],a+=n,l+=i;return e}function l(e,t,r,i){d(e.typedBuffer,t.typedBuffer,r,i,e.typedBufferStride,t.typedBufferStride)}function d(e,t,r,i,n=3,o=n){let a=Math.min(e.length/n,t.length/o),s=0,l=0,c=1/2.2;for(let d=0;d<a;d++)e[l]=i*(r*t[s])**c,e[l+1]=i*(r*t[s+1])**c,e[l+2]=i*(r*t[s+2])**c,s+=o,l+=n}function c(e,t,r,i=3,n=i){let o=e.length/i;if(o!==Math.ceil(t.length/n))return e;let a=0,s=0;for(let l=0;l<o;l++)e[s]=t[a]+r[0],e[s+1]=t[a+1]+r[1],e[s+2]=t[a+2]+r[2],a+=n,s+=i;return e}function h(e,t){u(e.typedBuffer,t.typedBuffer,e.typedBufferStride,t.typedBufferStride)}function u(e,t,r=3,i=r){let n=Math.min(e.length/r,t.length/i),o=0,a=0;for(let s=0;s<n;s++){let n=t[o],s=t[o+1],l=t[o+2],d=n*n+s*s+l*l;if(d>0){let t=1/Math.sqrt(d);e[a]=t*n,e[a+1]=t*s,e[a+2]=t*l}o+=i,a+=r}}r.d(t,{a:()=>c,b:()=>a,c:()=>o,d:()=>i,e:()=>h,f:()=>d,l:()=>l,n:()=>u,t:()=>n}),r(739831),r(500539),Object.freeze(Object.defineProperty({__proto__:null,linearToSRGB:d,linearToSRGBView:l,normalize:u,normalizeView:h,scale:s,scaleView:function(e,t,r){s(e.typedBuffer,t.typedBuffer,r,e.typedBufferStride,t.typedBufferStride)},shiftRight:function(e,t,r){let i=Math.min(e.count,t.count),n=e.typedBuffer,o=e.typedBufferStride,a=t.typedBuffer,s=t.typedBufferStride,l=0,d=0;for(let e=0;e<i;e++)n[d]=a[l]>>r,n[d+1]=a[l+1]>>r,n[d+2]=a[l+2]>>r,l+=s,d+=o},transformMat3:a,transformMat3View:o,transformMat4:n,transformMat4View:i,translate:c},Symbol.toStringTag,{value:"Module"}))},327841(e,t,r){r.d(t,{O:()=>n});var i=r(986942);function n(e){return e<=i.y9?Array(e):new Int16Array(e)}},846709(e,t,r){r.d(t,{$I:()=>f,Ad:()=>p,Gj:()=>v,QY:()=>u,lL:()=>_,xR:()=>m});var i=r(198918),n=r(998849);r(739831);var o=r(245132),a=r(40845),s=r(701171),l=r(679005),d=r(835387),c=r(154088);let h=["geometry","scale","timeProperties"];function u(e,t){if(null!=t)for(let r of h)t.hasArcadeDependency(r)&&e.add(r);return e}function f(e,t){return g.create(e,t,null,["$feature","$view"])}function p(e,t){return g.create(e,t,null,["$feature","$view"])}function m(e,t,r){return g.create(e,t,r,["$feature","$view","$config"])}class g{static async create(e,t,r,i){let o,{arcade:a,Dictionary:s}=await (0,d.l)();try{o=a.parseScript(e)}catch(t){throw new n.A("arcade-bad-expression","Failed to parse arcade script",{script:e,error:t})}let l=a.scriptUsesGeometryEngine(o);l&&await a.enableGeometrySupport(),await a.loadDependentModules(new Set,o,null,!1,l);let c={vars:i.reduce((e,t)=>({...e,[t]:null}),{}),spatialReference:t,useAsync:!1},h=a.compileScript(o,c),u=null;null!=r&&((u=new s(r)).immutable=!0);let f=new s;return f.immutable=!1,f.setField("scale",0),new g(e,a,o,h,t,f,u,s)}constructor(e,t,r,i,n,o,a,s){this.script=e,this._arcade=t,this._syntaxTree=r,this._compiled=i,this._spatialReference=n,this._viewDict=o,this._configDict=a,this._dictionaryCtor=s,this._dependencies=new Map,this._featureReader=new v,this._dependencies.set("geometry",t.scriptTouchesGeometry(this._syntaxTree)),this._dependencies.set("scale",this._arcade.referencesMember(this._syntaxTree,"scale")),this._dependencies.set("timeProperties",this._arcade.scriptUsesViewProperties(this._syntaxTree,["timeProperties"]))}evaluate(e,t){let r=t.$view?.timeZone;if(t.$view){let e;if(this._viewDict.setField("scale",t.$view.scale),null!=t.$view.timeProperties){let{currentStart:n,currentEnd:o}=t.$view.timeProperties;e=new this._dictionaryCtor({currentStart:null!=n?null!=r?i.lY.epochToArcadeDate(n,r):i.lY.unknownEpochToArcadeDate(n):void 0,currentEnd:null!=o?null!=r?i.lY.epochToArcadeDate(o,r):i.lY.unknownEpochToArcadeDate(o):void 0,startIncluded:!0,endIncluded:!0})}this._viewDict.setField("timeProperties",e)}return this._compiled({vars:{$view:this._viewDict,$config:this._configDict,$feature:e},spatialReference:this._spatialReference,timeZone:r})}repurposeFeature(e,t){return this._featureReader.bind(e,t,this._spatialReference),this._featureReader}references(e){return this._dependencies.get(e)??!1}}class v{constructor(){this._boundTarget=null,this._boundSchema={fields:null,fieldsIndex:null,spatialReference:null,get geometryType(){return null},get objectIdField(){return null}},this.arcadeDeclaredClass="esri.arcade.Feature",this._contextTimeZone=null}bind(e,t,r){let i=t??new l.A(_(e.attributes));this._boundTarget=e,this._boundSchema.fields=i.fields,this._boundSchema.fieldsIndex=i,this._boundSchema.spatialReference=r}_getField(e){return this._boundSchema.fieldsIndex.get(e)}get contextTimeZone(){return this._contextTimeZone}set contextTimeZone(e){this._contextTimeZone=e}readArcadeFeature(){return this}hasField(e){return this._boundSchema.fieldsIndex.has(e)}geometry(){if("fromJSON"in this._boundTarget)return this._boundTarget.geometry;let e=(0,s.rS)(this._boundTarget.geometry);if(e){if(!this._boundSchema.spatialReference)throw Error("InternalError: Expected spatial reference to be defined");e.spatialReference=this._boundSchema.spatialReference}return e}_hasGeometry(){return null!=this._boundTarget.geometry}isUnknownDateTimeField(e){return this._boundSchema.fieldsIndex.getTimeZone(e)===c.L}field(e,t=!0){let r=this._getField(e);if(r){let t=this._boundTarget.attributes[r.name];if(null==t)return null;switch(r.type){case"date-only":case"esriFieldTypeDateOnly":return o.n.fromReader(t);case"time-only":case"esriFieldTypeTimeOnly":return a.k.fromReader(t);case"esriFieldTypeTimestampOffset":case"timestamp-offset":return i.lY.fromReaderAsTimeStampOffset(t);case"date":case"esriFieldTypeDate":return this.isUnknownDateTimeField(e)?i.lY.unknownEpochToArcadeDate(t):i.lY.epochToArcadeDate(t,this.contextTimeZone??"system");default:return t}}if(t)throw Error(`Field ${e} does not exist`);return null}setField(e,t){throw Error("Unable to update feature attribute values, feature is readonly")}keys(){return this._boundSchema.fieldsIndex.fields.map(e=>e.name)}isEmpty(){return this._boundSchema.fields.length<=0&&!this._hasGeometry()}castToText(e=!1){return JSON.stringify(this._boundTarget)}gdbVersion(){return null}fullSchema(){return this._boundSchema}castAsJson(e=null){return{attributes:this._boundTarget.attributes,geometry:!0===e?.keepGeometryType?this.geometry():this.geometry()?.toJSON()??null}}castAsJsonAsync(e=null,t=null){return Promise.resolve(this.castAsJson(t))}}function _(e){let t=[];for(let r in e)t.push({name:r,alias:r,type:"string"==typeof e[r]?"esriFieldTypeString":"esriFieldTypeDouble"});return t}},913298(e,t,r){r.d(t,{R:()=>l});var i=r(586394),n=r(512690),o=r(998849),a=r(740189),s=r(620909);class l{constructor(e){this._streamDataRequester=e}async loadJSON(e,t){return this._load(0,e,t)}async loadBinary(e,t){return(0,s.DB)(e)?((0,a.Te)(t),(0,s.lJ)(e)):this._load(1,e,t)}async loadImage(e,t){return this._load(2,e,t)}async _load(e,t,r){if(null==this._streamDataRequester)return(await (0,i.A)(t,{responseType:d[e]})).data;let s=await (0,n.Ke)(this._streamDataRequester.request(t,e,r));if(!0===s.ok)return s.value;throw(0,a.QP)(s.error),new o.A("glt-loader-request-error",`Request for resource failed: ${s.error}`)}}let d={2:"image",1:"array-buffer",0:"json",3:void 0}},876899(e,t,r){r.d(t,{A:()=>a,J:()=>s});var i=r(959646),n=r(158359),o=r(728152);class a{constructor(e,t="center",r=!1,a=(0,i.vt)(),s=(0,o.fA)(0,0,0,-1),l="world",d=(0,n.vt)(),c=0){this.verticalOffset=e,this.anchor=t,this.hasLabelVerticalOffset=r,this.screenOffset=a,this.centerOffset=s,this.centerOffsetUnits=l,this.translation=d,this.elevationOffset=c}}class s{constructor(e,t="center",r="center",n=null,o=(0,i.vt)(),a=!0){this.placement=e,this.horizontalPlacement=t,this.verticalPlacement=r,this.text=n,this.displaySize=o,this.isFocused=a}}},657089(e,t,r){r.d(t,{Dt:()=>d,Ir:()=>h,QE:()=>l,RH:()=>u,Zd:()=>s,cN:()=>a,fy:()=>c,xU:()=>f});var i=r(160704),n=r(959646),o=r(927999);let a=Object.freeze({left:0,center:.5,right:1}),s=Object.freeze({"bottom-left":(0,n.fA)(0,0),bottom:(0,n.fA)(.5,0),"bottom-right":(0,n.fA)(1,0),left:(0,n.fA)(0,.5),center:(0,n.fA)(.5,.5),right:(0,n.fA)(1,.5),"top-left":(0,n.fA)(0,1),top:(0,n.fA)(.5,1),"top-right":(0,n.fA)(1,1)});function l(e){switch(e){case"left":return 0;case"right":return 2;default:return 1}}function d(e){switch(e){case"bottom-left":case"left":case"top-left":return"left";case"bottom":case"center":case"top":return"center";case"bottom-right":case"right":case"top-right":return"right"}}function c(e){switch(e){case"bottom-left":case"bottom":case"bottom-right":return"bottom";case"left":case"center":case"right":return"center";case"top-left":case"top":case"top-right":return"top"}}function h(e,t){switch(t){case"bottom":return"left"===e?"bottom-left":"right"===e?"bottom-right":"bottom";case"center":return e;case"top":return"left"===e?"top-left":"right"===e?"top-right":"top"}}function u(e){return"middle"===e?"center":e}function f(e,t){switch(e){case"top":return(0,i.hZ)(t,0,o.X);case"bottom":return(0,i.hZ)(t,0,-o.X);default:return(0,i.C)(t,n.uY)}}},181385(e,t,r){r.d(t,{FJ:()=>R,Hh:()=>w});var i=r(586394),n=r(512690),o=r(998849),a=r(500539),s=r(604754),l=r(880912),d=r(740189),c=r(850579),h=r(158359),u=r(304675),f=r(642965),p=r(534528),m=r(970807),g=r(474932),v=r(647548),_=r(368845);let y=()=>a.A.getLogger("esri.views.3d.layers.graphics.objectResourceUtils");class x{constructor(e,t,r){this.resource=e,this.textures=t,this.usedMemory=r}}async function w(e,t){let r=await b(e,t),i=await T(r.textureDefinitions??{},t),n=0;for(let e in i)if(i.hasOwnProperty(e)){let t=i[e];n+=t?.image?t.image.width*t.image.height*4:0}return new x(r,i,n+(0,s.Qh)(r))}async function b(e,t){let r=t?.streamDataRequester;if(r)return C(e,r,t);let o=await (0,n.Ke)((0,i.A)(e,t));if(!0===o.ok)return o.value.data;(0,d.QP)(o.error),S(o.error)}async function C(e,t,r){let i=await (0,n.Ke)(t.request(e,0,r));if(!0===i.ok)return i.value;(0,d.QP)(i.error),S(i.error.details.url)}function S(e){throw new o.A("",`Request for object resource failed: ${e}`)}function R(e,t){var r;let i,n=[],o=[],a=[],s=new l.O,d=e.resource,p=c.R.parse(d.version||"1.0","wosr");D.validate(p);let x=d.model.name,w=d.model.geometries,b=d.materialDefinitions??{},C=e.textures,S=0,R=new Map;for(let e=0;e<w.length;e++){let r=w[e];if(!function(e){let t=e.params,r=t.topology,i=!0;switch(t.vertexAttributes||(y().warn("Geometry must specify vertex attributes"),i=!1),t.topology){case"PerAttributeArray":break;case"Indexed":case null:case void 0:{let e=t.faces;if(e){if(t.vertexAttributes)for(let r in t.vertexAttributes){let t=e[r];t?.values?(null!=t.valueType&&"UInt32"!==t.valueType&&(y().warn(`Unsupported indexed geometry indices type '${t.valueType}', only UInt32 is currently supported`),i=!1),null!=t.valuesPerElement&&1!==t.valuesPerElement&&(y().warn(`Unsupported indexed geometry values per element '${t.valuesPerElement}', only 1 is currently supported`),i=!1)):(y().warn(`Indexed geometry does not specify face indices for '${r}' attribute`),i=!1)}}else y().warn("Indexed geometries must specify faces"),i=!1;break}default:y().warn(`Unsupported topology '${r}'`),i=!1}e.params.material||(y().warn("Geometry requires material"),i=!1);let n=e.params.vertexAttributes;for(let e in n)n[e].values||(y().warn("Geometries with externally defined attributes are not yet supported"),i=!1);return i}(r))continue;let i=function(e){let t=e.params;return{id:1,material:t.material,texture:t.texture,region:t.texture}}(r),l=r.params.vertexAttributes,d=[],c=e=>{if("PerAttributeArray"===r.params.topology)return null;let t=r.params.faces;for(let r in t)if(r===e)return t[r].values;return null},u=l.position,p=u.values.length/u.valuesPerElement;for(let e in l){let t=l[e],r=t.values,i=c(e)??(0,f.tM)(p);d.push([e,new m.n(r,i,t.valuesPerElement,!0)])}let x=i.texture,T=C&&C[x];if(T&&!R.has(x)){let{image:e,parameters:t}=T,r=new v.g(e,t);o.push(r),R.set(x,r)}let D=R.get(x),M=D?D.id:void 0,k=i.material,z=s.get(k,x);if(null==z){let e=b[k.slice(k.lastIndexOf("/")+1)].params;1===e.transparency&&(e.transparency=0);let r=T?P(T.alphaChannelUsage):void 0,i={ambient:(0,h.ci)(e.diffuse),diffuse:(0,h.ci)(e.diffuse),opacity:1-(e.transparency||0),textureAlphaMode:r,textureAlphaCutoff:.33,textureId:M,doubleSided:!0,cullFace:0,colorMixMode:e.externalColorMixMode||"tint",textureAlphaPremultiplied:T?.parameters.preMultiplyAlpha??!1};t?.materialParameters&&Object.assign(i,t.materialParameters),z=new _.$U(i,t),s.set(k,x,z)}a.push(z);let A=new g.V(z,d);S+=d.find(e=>"position"===e[0])?.[1]?.indices.length??0,n.push(A)}return{engineResources:[{name:x,stageResources:{textures:o,materials:a,geometries:n},pivotOffset:d.model.pivotOffset,numberOfVertices:S,lodThreshold:null}],referenceBoundingBox:(r=n,i=(0,u.Ie)(),r.forEach(e=>{let t=e.boundingInfo;null!=t&&((0,u.iT)(i,t.bbMin),(0,u.iT)(i,t.bbMax))}),i)}}async function T(e,t){let r=[];for(let i in e){let n=e[i],o=n.images[0].data;if(!o){y().warn("Externally referenced texture data is not yet supported");continue}let a=n.encoding+";base64,"+o,s="/textureDefinitions/"+i,l="rgba"===n.channels?n.alphaChannelUsage||"transparency":"none",d={noUnpackFlip:!0,wrap:{s:10497,t:10497},preMultiplyAlpha:1!==P(l)},c=t?.disableTextures?Promise.resolve(null):(0,p.D)(a,t);r.push(c.then(e=>({refId:s,image:e,parameters:d,alphaChannelUsage:l})))}let i=await Promise.all(r),n={};for(let e of i)n[e.refId]=e;return n}function P(e){switch(e){case"mask":return 2;case"maskAndTransparency":return 3;case"none":return 1;default:return 0}}let D=new c.R(1,2,"wosr")},779870(e,t,r){r.d(t,{v:()=>o,z:()=>n});var i=r(872196);function n(e){e.code.add((0,i.H)`float normals2FoamIntensity(vec3 n, float waveStrength){
float normalizationFactor =  max(0.015, waveStrength);
return max((n.x + n.y)*0.3303545/normalizationFactor + 0.3303545, 0.0);
}`)}function o(e){e.code.add((0,i.H)`vec3 foamIntensity2FoamColor(float foamIntensityExternal, float foamPixelIntensity, vec3 skyZenitColor, float dayMod){
return foamIntensityExternal * (0.075 * skyZenitColor * pow(foamPixelIntensity, 4.) +  50.* pow(foamPixelIntensity, 23.0)) * dayMod;
}`)}},522455(e,t,r){r.d(t,{n:()=>n});var i=r(872196);function n(e,t){t.spherical?e.vertex.code.add((0,i.H)`vec3 getLocalUp(in vec3 pos, in vec3 origin) {
return normalize(pos + origin);
}`):e.vertex.code.add((0,i.H)`vec3 getLocalUp(in vec3 pos, in vec3 origin) {
return vec3(0.0, 0.0, 1.0);
}`),t.spherical?e.vertex.code.add((0,i.H)`mat3 getTBNMatrix(in vec3 n) {
vec3 t = normalize(cross(vec3(0.0, 0.0, 1.0), n));
vec3 b = normalize(cross(n, t));
return mat3(t, b, n);
}`):e.vertex.code.add((0,i.H)`mat3 getTBNMatrix(in vec3 n) {
vec3 t = vec3(1.0, 0.0, 0.0);
vec3 b = normalize(cross(n, t));
return mat3(t, b, n);
}`)}},236921(e,t,r){r.d(t,{E:()=>m});var i=r(779870),n=r(917680),o=r(79421),a=r(65743),s=r(74767),l=r(817983),d=r(872196),c=r(482088),h=r(896390);function u(e,t){if(!t.screenSpaceReflections)return;let r=e.fragment;r.include(a.E),r.uniforms.add(new s.E("nearFar",e=>e.camera.nearFar),new h.x("depthMap",e=>e.depth?.attachment),new c.F("proj",e=>e.camera.projectionMatrix),new l.U("invResolutionHeight",e=>1/e.camera.height),new c.F("reprojectionMatrix",e=>e.ssr.reprojectionMatrix)).code.add((0,d.H)`
  vec2 reprojectionCoordinate(vec3 projectionCoordinate)
  {
    vec4 zw = proj * vec4(0.0, 0.0, -projectionCoordinate.z, 1.0);
    vec4 reprojectedCoord = reprojectionMatrix * vec4(zw.w * (projectionCoordinate.xy * 2.0 - 1.0), zw.z, zw.w);
    reprojectedCoord.xy /= reprojectedCoord.w;
    return reprojectedCoord.xy * 0.5 + 0.5;
  }

  const int maxSteps = ${t.highStepCount?"150":"75"};

  vec4 applyProjectionMat(mat4 projectionMat, vec3 x)
  {
    vec4 projectedCoord =  projectionMat * vec4(x, 1.0);
    projectedCoord.xy /= projectedCoord.w;
    projectedCoord.xy = projectedCoord.xy*0.5 + 0.5;
    return projectedCoord;
  }

  vec3 screenSpaceIntersection(vec3 dir, vec3 startPosition, vec3 viewDir, vec3 normal)
  {
    vec3 viewPos = startPosition;
    vec3 viewPosEnd = startPosition;

    // Project the start position to the screen
    vec4 projectedCoordStart = applyProjectionMat(proj, viewPos);
    vec3  Q0 = viewPos / projectedCoordStart.w; // homogeneous camera space
    float k0 = 1.0/ projectedCoordStart.w;

    // advance the position in the direction of the reflection
    viewPos += dir;

    vec4 projectedCoordVanishingPoint = applyProjectionMat(proj, dir);

    // Project the advanced position to the screen
    vec4 projectedCoordEnd = applyProjectionMat(proj, viewPos);
    vec3  Q1 = viewPos / projectedCoordEnd.w; // homogeneous camera space
    float k1 = 1.0/ projectedCoordEnd.w;

    // calculate the reflection direction in the screen space
    vec2 projectedCoordDir = (projectedCoordEnd.xy - projectedCoordStart.xy);
    vec2 projectedCoordDistVanishingPoint = (projectedCoordVanishingPoint.xy - projectedCoordStart.xy);

    float yMod = min(abs(projectedCoordDistVanishingPoint.y), 1.0);

    float projectedCoordDirLength = length(projectedCoordDir);
    float maxSt = float(maxSteps);

    // normalize the projection direction depending on maximum steps
    // this determines how blocky the reflection looks
    vec2 dP = yMod * (projectedCoordDir)/(maxSt * projectedCoordDirLength);

    // Normalize the homogeneous camera space coordinates
    vec3  dQ = yMod * (Q1 - Q0)/(maxSt * projectedCoordDirLength);
    float dk = yMod * (k1 - k0)/(maxSt * projectedCoordDirLength);

    // initialize the variables for ray marching
    vec2 P = projectedCoordStart.xy;
    vec3 Q = Q0;
    float k = k0;
    float rayStartZ = -startPosition.z; // estimated ray start depth value
    float rayEndZ = -startPosition.z;   // estimated ray end depth value
    float prevEstimateZ = -startPosition.z;
    float rayDiffZ = 0.0;
    float dDepth;
    float depth;
    float rayDiffZOld = 0.0;

    // early outs
    if (dot(normal, dir) < 0.0 || dot(-viewDir, normal) < 0.0)
      return vec3(P, 0.0);
    float dDepthBefore = 0.0;

    for(int i = 0; i < maxSteps-1; i++)
    {
      depth = -linearDepthFromTexture(depthMap, P); // get linear depth from the depth buffer

      // estimate depth of the marching ray
      rayStartZ = prevEstimateZ;
      dDepth = -rayStartZ - depth;
      rayEndZ = (dQ.z * 0.5 + Q.z)/ ((dk * 0.5 + k));
      rayDiffZ = rayEndZ- rayStartZ;
      prevEstimateZ = rayEndZ;

      if(-rayEndZ > nearFar[1] || -rayEndZ < nearFar[0] || P.y < 0.0  || P.y > 1.0 )
      {
        return vec3(P, 0.);
      }

      // If we detect a hit - return the intersection point, two conditions:
      //  - dDepth > 0.0 - sampled point depth is in front of estimated depth
      //  - if difference between dDepth and rayDiffZOld is not too large
      //  - if difference between dDepth and 0.025/abs(k) is not too large
      //  - if the sampled depth is not behind far plane or in front of near plane

      if((dDepth) < 0.025/abs(k) + abs(rayDiffZ) && dDepth > 0.0 && depth > nearFar[0] && depth < nearFar[1] && abs(P.y - projectedCoordStart.y) > invResolutionHeight)
      {
        float weight = dDepth / (dDepth - dDepthBefore);
        vec2 Pf = mix(P - dP, P, 1.0 - weight);
        if (abs(Pf.y - projectedCoordStart.y) > invResolutionHeight) {
          return vec3(Pf, depth);
        }
        else {
          return vec3(P, depth);
        }
      }

      // continue with ray marching
      P = clamp(P + dP, vec2(0.0), vec2(0.999));
      Q.z += dQ.z;
      k += dk;
      rayDiffZOld = rayDiffZ;
      dDepthBefore = dDepth;
    }
    return vec3(P, 0.0);
  }
  `)}var f=r(123790),p=r(185856);function m(e,t){let r=e.fragment;r.include(o.f,t),r.include(n.C),r.include(i.v),t.cloudReflections&&e.include(f.g),e.include(u,t),r.include(p.b,t),r.constants.add("fresnelSky","vec3",[.02,1,15]),r.constants.add("fresnelMaterial","vec2",[.02,.1]),r.constants.add("roughness","float",.015),r.constants.add("foamIntensityExternal","float",1.7),r.constants.add("ssrIntensity","float",.65),r.constants.add("ssrHeightFadeStart","float",3e5),r.constants.add("ssrHeightFadeEnd","float",5e5),r.constants.add("waterDiffusion","float",.92),r.constants.add("waterSeaColorMod","float",.8),r.constants.add("correctionViewingPowerFactor","float",.4),r.constants.add("skyZenitColor","vec3",[.52,.68,.9]),r.constants.add("skyColor","vec3",[.67,.79,.9]),r.constants.add("cloudFresnelModifier","vec2",[1.2,.01]),r.code.add((0,d.H)`PBRShadingWater shadingInfo;
vec3 getSkyGradientColor(in float cosTheta, in vec3 horizon, in vec3 zenit) {
float exponent = pow((1.0 - cosTheta), fresnelSky[2]);
return mix(zenit, horizon, exponent);
}`),r.uniforms.add(new l.U("lightingSpecularStrength",e=>e.lighting.mainLight.specularStrength),new l.U("lightingEnvironmentStrength",e=>e.lighting.mainLight.environmentStrength)),r.code.add((0,d.H)`vec3 getSeaColor(in vec3 n, in vec3 v, in vec3 l, vec3 color, in vec3 lightIntensity, in vec3 localUp, in float shadow, float foamIntensity, vec3 viewPosition, vec3 position) {
float reflectionHit = 0.0;
float reflectionHitDiffused = 0.0;
vec3 seaWaterColor = linearizeGamma(color);
vec3 h = normalize(l + v);
shadingInfo.NdotV = clamp(dot(n, v), 0.001, 1.0);
shadingInfo.VdotN = clamp(dot(v, n), 0.001, 1.0);
shadingInfo.NdotH = clamp(dot(n, h), 0.0, 1.0);
shadingInfo.VdotH = clamp(dot(v, h), 0.0, 1.0);
shadingInfo.LdotH = clamp(dot(l, h), 0.0, 1.0);
float upDotV = max(dot(localUp,v), 0.0);
vec3 skyHorizon = linearizeGamma(skyColor);
vec3 skyZenit = linearizeGamma(skyZenitColor);
vec3 skyColor = getSkyGradientColor(upDotV, skyHorizon, skyZenit );
float upDotL = max(dot(localUp,l),0.0);
float daytimeMod = 0.1 + upDotL * 0.9;
skyColor *= daytimeMod;
float shadowModifier = clamp(shadow, 0.8, 1.0);
vec3 fresnelModifier = fresnelReflection(shadingInfo.VdotN, vec3(fresnelSky[0]), fresnelSky[1]);
vec3 reflSky = lightingEnvironmentStrength * fresnelModifier * skyColor * shadowModifier;
vec3 reflSea = seaWaterColor * mix(skyColor, upDotL * lightIntensity * LIGHT_NORMALIZATION, 2.0 / 3.0) * shadowModifier;
vec3 specular = vec3(0.0);
if(upDotV > 0.0 && upDotL > 0.0) {
vec3 specularSun = brdfSpecularWater(shadingInfo, roughness, vec3(fresnelMaterial[0]), fresnelMaterial[1]);
vec3 incidentLight = lightIntensity * LIGHT_NORMALIZATION * shadow;
float NdotL = clamp(dot(n, l), 0.0, 1.0);
specular = lightingSpecularStrength * NdotL * incidentLight * specularSun;
}
vec3 foam = vec3(0.0);
if(upDotV > 0.0) {
foam = foamIntensity2FoamColor(foamIntensityExternal, foamIntensity, skyZenitColor, daytimeMod);
}
float correctionViewingFactor = pow(max(dot(v, localUp), 0.0), correctionViewingPowerFactor);
vec3 normalCorrectedClouds = mix(localUp, n, correctionViewingFactor);
vec3 reflectedWorld = normalize(reflect(-v, normalCorrectedClouds));`),t.cloudReflections&&r.uniforms.add(new l.U("cloudsOpacity",e=>e.clouds.opacity)).code.add((0,d.H)`vec4 cloudsColor = renderClouds(reflectedWorld, position);
cloudsColor.a = 1.0 - cloudsColor.a;
cloudsColor = pow(cloudsColor, vec4(GAMMA));
cloudsColor *= clamp(fresnelModifier.y * cloudFresnelModifier[0] - cloudFresnelModifier[1], 0.0, 1.0) * cloudsOpacity;`),t.screenSpaceReflections?r.uniforms.add(new c.F("view",e=>e.camera.viewMatrix),new h.x("lastFrameColorTexture",e=>e.ssr.lastFrameColor?.getTexture()),new l.U("fadeFactorSSR",e=>e.ssr.fadeFactor)).code.add((0,d.H)`vec3 viewDir = normalize(viewPosition);
vec4 viewNormalVectorCoordinate = view * vec4(n, 0.0);
vec3 viewNormal = normalize(viewNormalVectorCoordinate.xyz);
vec4 viewUp = view * vec4(localUp, 0.0);
vec3 viewNormalCorrectedSSR = mix(viewUp.xyz, viewNormal, correctionViewingFactor);
vec3 reflected = normalize(reflect(viewDir, viewNormalCorrectedSSR));
vec3 hitCoordinate = screenSpaceIntersection(reflected, viewPosition, viewDir, viewUp.xyz);
vec3 reflectedColor = vec3(0.0);
if (hitCoordinate.z > 0.0)
{
vec2 reprojectedCoordinate = reprojectionCoordinate(hitCoordinate);
vec2 dCoords = smoothstep(0.3, 0.6, abs(vec2(0.5, 0.5) - hitCoordinate.xy));
float heightMod = smoothstep(ssrHeightFadeEnd, ssrHeightFadeStart, -viewPosition.z);
reflectionHit = clamp(1.0 - (1.3 * dCoords.y), 0.0, 1.0) * heightMod * fadeFactorSSR;
reflectionHitDiffused = waterDiffusion * reflectionHit;
reflectedColor = linearizeGamma(texture(lastFrameColorTexture, reprojectedCoordinate).xyz) *
reflectionHitDiffused * fresnelModifier.y * ssrIntensity;
}
float seaColorMod =  mix(waterSeaColorMod, waterSeaColorMod * 0.5, reflectionHitDiffused);
vec3 waterRenderedColor = tonemapACES((1.0 - reflectionHitDiffused) * reflSky + reflectedColor +
reflSea * seaColorMod + specular + foam);`):r.code.add((0,d.H)`vec3 waterRenderedColor = tonemapACES(reflSky + reflSea * waterSeaColorMod + specular + foam);`),t.cloudReflections?t.screenSpaceReflections?r.code.add((0,d.H)`return waterRenderedColor * (1.0 - (1.0 - reflectionHit) * cloudsColor.a) + (1.0 - reflectionHit) * cloudsColor.xyz;
}`):r.code.add((0,d.H)`return waterRenderedColor * (1.0 - cloudsColor.a) + cloudsColor.xyz;
}`):r.code.add((0,d.H)`return waterRenderedColor;
}`)}},123790(e,t,r){r.d(t,{g:()=>m});var i=r(158359),n=r(799817),o=r(264594),a=r(900696),s=r(817983),l=r(872196);function d(e){e.fragment.uniforms.add(new s.U("cloudAbsorption",e=>e.clouds.absorption),new s.U("cloudCoverage",e=>e.clouds.coverage)).code.add((0,l.H)`vec4 lookupCloudsFromTextureArray(sampler2DArray cubeMap, vec3 rayDir) {
int faceIndex;
vec2 uv;
if(rayDir.z <= 0.0) {
float hazeFactor = smoothstep(-0.01, mix(0.0, 0.075, cloudCoverage), abs(dot(rayDir, vec3(0, 0, 1))));
float shading = clamp(1.0 - cloudAbsorption, 0.6, 1.0) * (1.0 - hazeFactor);
float totalTransmittance = hazeFactor;
return vec4(shading, totalTransmittance, shading, totalTransmittance);
}
if (abs(rayDir.x) >= abs(rayDir.y) && abs(rayDir.x) >= abs(rayDir.z)) {
if(rayDir.x > 0.0) {
faceIndex = 0;
uv = rayDir.yz / rayDir.x;
uv = vec2(-uv.x, uv.y);
} else {
faceIndex = 1;
uv = rayDir.yz / rayDir.x;
uv = vec2(-uv.x, -uv.y);
}
} else if (abs(rayDir.y) >= abs(rayDir.x) && abs(rayDir.y) >= abs(rayDir.z)) {
if(rayDir.y > 0.0) {
faceIndex = 2;
uv = rayDir.xz / rayDir.y;
} else {
faceIndex = 3;
uv = rayDir.xz / rayDir.y;
uv = vec2(uv.x, -uv.y);
}
} else {
if(rayDir.y < 0.0) {
faceIndex = 4;
uv = rayDir.xy / rayDir.z;
uv = vec2(uv.x, -uv.y);
} else {
faceIndex = 5;
uv = rayDir.xy / rayDir.z;
uv = vec2(uv.x, -uv.y);
}
}
uv = 0.5 * (uv + 1.0);
if(faceIndex != 5) {
uv.y = uv.y - 0.5;
}
uv.y = uv.y * 2.0;
vec4 s = texture(cubeMap, vec3(uv, float(faceIndex)));
return s;
}`)}var c=r(310561),h=r(381598),u=r(482088),f=r(99120);class p extends f.n{constructor(e,t){super(e,"sampler2DArray",0,(r,i)=>r.bindTexture(e,t(i)))}}function m(e){let t=e.fragment;t.constants.add("radiusCloudsSquared","float",g).code.add((0,l.H)`vec3 intersectWithCloudLayer(vec3 dir, vec3 cameraPosition, vec3 spherePos) {
float B = 2.0 * dot(cameraPosition, dir);
float C = dot(cameraPosition, cameraPosition) - radiusCloudsSquared;
float det = B * B - 4.0 * C;
float pointIntDist = max(0.0, 0.5 *(-B + sqrt(det)));
return (cameraPosition + dir * pointIntDist) - spherePos;
}`),t.uniforms.add(new s.U("radiusCurvatureCorrection",({clouds:e})=>e.parallax.radiusCurvatureCorrection)).code.add((0,l.H)`vec3 correctForPlanetCurvature(vec3 dir) {
dir.z = dir.z * (1.0 - radiusCurvatureCorrection) + radiusCurvatureCorrection;
return dir;
}`),t.code.add((0,l.H)`vec3 rotateDirectionToAnchorPoint(mat4 rotMat, vec3 inVec) {
return (rotMat * vec4(inVec, 0.0)).xyz;
}`),(0,a.Gc)(t),(0,a.O4)(t);let r=(0,i.fA)(.28,.175,.035);t.constants.add("RIM_COLOR","vec3",r),t.code.add((0,l.H)`
    vec3 calculateCloudColor(vec3 cameraPosition, vec3 worldSpaceRay, vec4 clouds) {
      float upDotLight = dot(cameraPosition, mainLightDirection);
      float dirDotLight = max(dot(worldSpaceRay, mainLightDirection), 0.0);
      float sunsetTransition = clamp(pow(max(upDotLight, 0.0), ${l.H.float(.3)}), 0.0, 1.0);

      // Base color of the clouds that depends on lighting of the sun and sky
      vec3 ambientLight = calculateAmbientIrradiance(cameraPosition,  0.0);
      vec3 combinedLight = clamp((mainLightIntensity + ambientLight )/PI, vec3(0.0), vec3(1.0));
      vec3 baseCloudColor = pow(combinedLight * pow(clouds.xyz, vec3(GAMMA)), vec3(INV_GAMMA));

      // Rim light around the edge of the clouds simulating scattering of the direct lun light
      float scatteringMod = max(clouds.a < 0.5 ? clouds.a / 0.5 : - clouds.a / 0.5 + 2.0, 0.0);
      float rimLightIntensity = 0.5 + 0.5 * pow(max(upDotLight, 0.0), 0.35);
      vec3 directSunScattering = RIM_COLOR * rimLightIntensity * (pow(dirDotLight, ${l.H.float(140)})) * scatteringMod;

      // Brighten the clouds around the sun at the sunsets
      float additionalLight = ${l.H.float(.2)} * pow(dirDotLight, ${l.H.float(10)}) * (1. - pow(sunsetTransition, ${l.H.float(.3)})) ;

      return vec3(baseCloudColor * (1.0 + additionalLight) + directSunScattering);
    }
  `),e.include(d),t.uniforms.add(new c.o("readChannelsRG",e=>0===e.clouds.readChannels),new p("cubeMap",e=>e.clouds.data?.cubeMap?.colorTexture)).code.add((0,l.H)`vec4 sampleCloud(vec3 rayDir, bool readOtherChannel) {
vec4 s = lookupCloudsFromTextureArray(cubeMap, rayDir);
bool readRG = readChannelsRG ^^ readOtherChannel;
s = readRG ? vec4(vec3(s.r), s.g) : vec4(vec3(s.b), s.a);
return length(s) == 0.0 ? vec4(s.rgb, 1.0) : s;
}`),t.uniforms.add(new h.d("anchorPoint",e=>e.clouds.parallax.anchorPoint),new h.d("anchorPointNew",e=>e.clouds.parallaxNew.anchorPoint),new u.F("rotationClouds",e=>e.clouds.parallax.transform),new u.F("rotationCloudsNew",e=>e.clouds.parallaxNew.transform),new s.U("cloudsOpacity",e=>e.clouds.opacity),new s.U("fadeFactor",e=>e.clouds.fadeFactor),new c.o("crossFade",e=>3===e.clouds.fadeState)).code.add((0,l.H)`vec4 renderClouds(vec3 worldRay, vec3 cameraPosition) {
vec3 intersectionPoint = intersectWithCloudLayer(worldRay, cameraPosition, anchorPoint);
vec3 worldRayRotated = rotateDirectionToAnchorPoint(rotationClouds, normalize(intersectionPoint));
vec3 worldRayRotatedCorrected = correctForPlanetCurvature(worldRayRotated);
vec4 cloudData = sampleCloud(worldRayRotatedCorrected, crossFade);
vec3 cameraPositionN = normalize(cameraPosition);
vec4 cloudColor = vec4(calculateCloudColor(cameraPositionN, worldRay, cloudData), cloudData.a);
if(crossFade) {
intersectionPoint = intersectWithCloudLayer(worldRay, cameraPosition, anchorPointNew);
worldRayRotated = rotateDirectionToAnchorPoint(rotationCloudsNew, normalize(intersectionPoint));
worldRayRotatedCorrected = correctForPlanetCurvature(worldRayRotated);
cloudData = sampleCloud(worldRayRotatedCorrected, false);
vec4 cloudColorNew = vec4(calculateCloudColor(cameraPositionN, worldRay, cloudData), cloudData.a);
cloudColor = mix(cloudColor, cloudColorNew, fadeFactor);
}
float totalTransmittance = length(cloudColor.rgb) == 0.0 ?
1.0 :
clamp(cloudColor.a * cloudsOpacity + (1.0 - cloudsOpacity), 0.0 , 1.0);
return vec4(cloudColor.rgb, totalTransmittance);
}`)}let g=(n.$O.radius+o.k9)**2},757649(e,t,r){r.d(t,{z:()=>n});var i=r(899428);function n(e){let{size:t}=e.definition,r=e.fontString(t),n=o.get(r);if(!n){let d=(0,i.y)(s,0,0).getContext("2d");e.setFontProperties(d,t);let c=d.measureText(l);n=new a(c.actualBoundingBoxAscent,c.actualBoundingBoxDescent),o.set(r,n)}return n}let o=new Map;class a{get maxHeight(){return this.maxAscent+this.maxDescent}constructor(e,t){this.maxAscent=e,this.maxDescent=t}}let s={canvas:null},l=(()=>{let e="";for(let t=32;t<127;t++)e+=String.fromCharCode(t);return e})()},172136(e,t,r){r.d(t,{c:()=>i});class i{constructor(e,t){this._material=e,this._repository=t,this._map=new Map}dispose(){this._map.forEach((e,t)=>{null!=e&&this._repository.release(this._material,t)})}load(e,t,r){let i=this._material.produces.get(t);if(!i?.(r))return null;this._map.has(r)||this._map.set(r,this._repository.acquire(this._material,t,r));let n=this._map.get(r);if(n){if(2===n.ensureResources(e))return n;this._repository.requestRender()}return null}}},45455(e,t,r){r.d(t,{Tz:()=>c,_l:()=>d,aT:()=>s,fA:()=>l});var i=r(492504),n=r(724121),o=r(158359);r(950961);var a=r(327841);function s(e,t,r,i,n,o=2){let a=1/(Math.abs(r)+Math.abs(i)+Math.abs(n)),l=r*a,d=i*a,c=n<=0?(l>=0?1:-1)*(1-Math.abs(d)):l,u=n<=0?(d>=0?1:-1)*(1-Math.abs(l)):d,f=t*o;e[f]=h(c),e[f+1]=h(u)}function l(e){let t=e.length/3,r=(0,a.O)(2*t),i=0;for(let n=0;n<t;++n)s(r,n,e[i++],e[i++],e[i++]);return r}function d(e,t){let r=e.length/3,i=new Int16Array(2*r),a=0,l=(0,o.vt)();for(let o=0;o<r;++o)l[0]=e[a++],l[1]=e[a++],l[2]=e[a++],(0,n.o)(l,l,t),s(i,o,l[0],l[1],l[2]);return i}function c(e,t,r,i=2){let o=r*i,a=u(t[o]),s=u(t[o+1]),l=1-Math.abs(a)-Math.abs(s);return e[2]=l,l<0?(e[0]=(a>=0?1:-1)*(1-Math.abs(s)),e[1]=(s>=0?1:-1)*(1-Math.abs(a))):(e[0]=a,e[1]=s),(0,n.n)(e,e)}function h(e){return(0,i.qE)(Math.round(32767*e),-32767,32767)}function u(e){return(0,i.qE)(e/32767,-1,1)}},899428(e,t,r){r.d(t,{y:()=>i});function i(e,t,r){return e.canvas||(e.canvas=document.createElement("canvas")),e.canvas.width=t,e.canvas.height=r,e.canvas}},61960(e,t,r){r.d(t,{G:()=>l});var i=r(996220),n=r(172777),o=r(500539),a=r(889882),s=r(728152);class l{constructor(e){var t;this.definition=e,this.key=JSON.stringify(e),this.haloSize=Math.round(e.halo.size),this.textStyle=d(e.color),this.haloStyle=(t=e.halo.color,`rgb(${t.slice(0,3).map(e=>Math.floor(255*e)).toString()})`),this.backgroundStyle=0!==e.background.color[3]?d(e.background.color):null}fontString(e){let t=this.definition.font;return`${t.style} ${t.weight} ${e}px ${t.family}, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol, Noto Color Emoji`}setFontProperties(e,t){e.font=this.fontString(t),e.textAlign="left",e.textBaseline="alphabetic"}static async fromSymbol(e,t){let r=e?.material?.color,d=i.A.toUnitRGBA(r)??s.uY,h=null!=e.size?(0,a.Lz)(e.size):12,u=e.lineHeight,f=null!=e.background?i.A.toUnitRGBA(e.background.color):s.uY,p={family:e.font?.family??"sans-serif",decoration:e.font?.decoration??"none",weight:e.font?.weight??"normal",style:e.font?.style??"normal"},m=e.halo,g=null!=m?.color&&m.size>0?{size:(0,a.Lz)(m.size),color:i.A.toUnitRGBA(m.color)}:{size:0,color:s.uY},v=new l({color:d,size:h,background:{color:f,padding:null!=e.background?[.65*h,.5*h]:[0,0],borderRadius:null!=e.background?6/16*h:0},lineSpacingFactor:u,font:p,halo:g,pixelRatio:t});if(e.font){let t=!1,r=v.fontString(h);try{t=(await document.fonts.load(r)).some(e=>!(0,n.NZ)(e))}catch(e){o.A.getLogger("esri.views.3d.webgl-engine.lib.TextRenderParameters").warnOnce(`Failed to preload font '${r}'. Some text symbology may be rendered using the default browser font.`)}if(!t&&!c.has(e.font.family))try{await (0,n.Al)(e.font)}catch(e){}}return v}}function d(e){return`rgba(${e.slice(0,3).map(e=>Math.floor(255*e)).toString()},${e[3]})`}let c=new Set(["Arial","Times New Roman","Courier New","serif","sans-serif","monospace","cursive","fantasy","system-ui","ui-serif","ui-sans-serif","ui-monospace","ui-rounded","math","emoji","fangsong"])},927999(e,t,r){r.d(t,{J:()=>l,X:()=>s});var i=r(492504),n=r(319620),o=r(757649),a=r(899428);let s=1;class l{constructor(e,t,r,i){this.text=e,this._alignment=t,this._parameters=r,this._maxSize=i,this._textWidths=[],this._lineWidths=[],this._renderPixelRatio=null,this._metricsCached=null,this.key=`${e}--${this._parameters.key}-${this._alignment}`,this._lines=e.replaceAll(" ","\xa0").split(/\r?\n/)}get displayWidth(){return Math.ceil(this._displayWidth+2*this._horizontalPadding)}get displayHeight(){let e=this._metrics.firstLineAscent;for(let t=0;t<this._lines.length-1;t++)e+=this._lineSpacing;return Math.ceil((e+=this._metrics.lastLineDescent)+2*this._haloSize+2*this._verticalPadding)}get renderedWidth(){return this._toRoundedRenderUnit(this.displayWidth)}get renderedHeight(){return this._toRoundedRenderUnit(this.displayHeight)}get firstRenderedBaselinePosition(){return this._toRenderUnit(this._firstLineYOffset+this._metrics.firstLineAscent)}get _firstLineYOffset(){return this._verticalPadding+this._haloSize}get _metrics(){if(null==this._metricsCached){let e=(0,a.y)(c,u,u).getContext("2d"),t=this._parameters.definition.pixelRatio,r=this._fontSize*t;this._parameters.setFontProperties(e,r);let i=2*this._haloSize,n=this._parameters.definition.font;"italic"!==n.style&&"oblique"!==n.style&&"bold"!==n.weight&&"bolder"!==n.weight||(i+=.3*e.measureText("A").width),this._textWidths.length=0,this._lineWidths.length=0;let s=0,l=0,d=0,h=0,f=0;this._lines.forEach((r,n)=>{let o=e.measureText(r),a=o.width/t,c=a+i;this._textWidths.push(a),this._lineWidths.push(c),s=Math.max(s,c),h=Math.max(h,o.actualBoundingBoxAscent/t),f=Math.max(f,o.actualBoundingBoxDescent/t),0===n&&(l=o.actualBoundingBoxAscent/t),n===this._lines.length-1&&(d=o.actualBoundingBoxDescent/t)});let m=(0,o.z)(this._parameters),g=Math.max(h,m.maxAscent),v=Math.max(f,m.maxDescent),_=l,y="underline"===this._parameters.definition.font.decoration?v:d,x=s;this._metricsCached=new p(_,y,g,v,x)}return this._metricsCached}get _lineSpacing(){return(this._midLineHeight+this._linePadding)*this._parameters.definition.lineSpacingFactor}get _midLineHeight(){return this._metrics.midLineHeight}get _linePadding(){return this._midLineHeight*h}get _midLineAscent(){return this._metrics.maxLineAscent}get _renderedFontSize(){return this._toRenderUnit(this._fontSize)}get _fontSize(){return this._parameters.definition.size}get _renderedHaloSize(){return this._toRenderUnit(this._haloSize)}get _haloSize(){return this._parameters.haloSize}get _horizontalPadding(){return this._hasBackground?this._parameters.definition.background.padding[0]:0}get _verticalPadding(){return Math.max(this._hasBackground?this._parameters.definition.background.padding[1]:0,s)}get _hasBackground(){return!!this._parameters.backgroundStyle}get renderPixelRatio(){if(null==this._renderPixelRatio){let e=this._parameters.definition.pixelRatio;this._renderPixelRatio=Math.min(e,Math.min(this._maxSize[0]/this.displayWidth,this._maxSize[1]/this.displayHeight))}return this._renderPixelRatio}_getLineXOffset(e){switch(this._alignment){case 0:return this._horizontalPadding;case 1:return(this.displayWidth-this._lineWidths[e])/2;case 2:return this.displayWidth-this._horizontalPadding-this._lineWidths[e]}}render(e,t,r){e.save();let i=t/=this.renderPixelRatio,o=r/=this.renderPixelRatio,a=this._haloSize,s=this._firstLineYOffset+this._metrics.firstLineAscent;t+=a,r+=s;let l=this._haloSize>0;l&&this._renderHalo(e,i,o,a,s),this._parameters.setFontProperties(e,this._renderedFontSize);for(let i=0;i<this._lines.length;++i){let n=this._lines[i],o=this._getLineXOffset(i);l&&(e.globalCompositeOperation="destination-out",e.fillStyle="rgb(0, 0, 0)",this._fillText(e,n,t+o,r),this._renderLineDecoration(e,t+o,r,this._textWidths[i])),e.globalCompositeOperation="source-over",e.fillStyle=this._parameters.textStyle,this._fillText(e,n,t+this._getLineXOffset(i),r),this._renderLineDecoration(e,t+o,r,this._textWidths[i]),r+=this._lineSpacing}if(n.b.TEXT_SHOW_BASELINE){e.strokeStyle=f,e.setLineDash([2,2]),e.lineWidth=1;let t=o+s;for(let r=0;r<this._lines.length;++r)this._drawLine(e,[i,t],[i+this.displayWidth,t]),t+=this._lineSpacing}if(n.b.TEXT_SHOW_BORDER&&(e.strokeStyle=f,e.setLineDash([]),e.lineWidth=1,this._drawBox(e,[i,o],[this.displayWidth,this.displayHeight])),this._hasBackground){let t=this._parameters.definition.background.borderRadius*this.renderPixelRatio;this._roundedRect(e,i,o,t),e.globalCompositeOperation="destination-over",e.fillStyle=this._parameters.backgroundStyle,e.fill()}e.restore()}_renderLineDecoration(e,t,r,i,n=!1){if("none"===this._parameters.definition.font.decoration||0===i)return;let o=Math.max(this._parameters.definition.size/16,1);switch(this._parameters.definition.font.decoration){case"underline":r+=2*o;break;case"line-through":r-=.33*this._midLineAscent}let a=n?this._haloSize:0;e.strokeStyle=n?this._parameters.haloStyle:this._parameters.textStyle,e.lineWidth=this._toRenderUnit(o+2*a),e.beginPath(),e.moveTo(this._toRenderUnit(t-a),this._toRenderUnit(r)),e.lineTo(this._toRenderUnit(t+i+a),this._toRenderUnit(r)),e.stroke()}_roundedRect(e,t,r,n){t=this._toRenderUnit(t),r=this._toRenderUnit(r);let o=this.renderedWidth,a=this.renderedHeight;0!==n?(n=(0,i.qE)(n,0,Math.floor(a/2)),e.beginPath(),e.moveTo(t,r+n),e.arcTo(t,r,t+n,r,n),e.lineTo(t+o-n,r),e.arcTo(t+o,r,t+o,r+n,n),e.lineTo(t+o,r+a-n),e.arcTo(t+o,r+a,t+o-n,r+a,n),e.lineTo(t+n,r+a),e.arcTo(t,r+a,t,r+a-n,n),e.closePath()):e.rect(t,r,o,a)}_renderHalo(e,t,r,i,n){let o=this.renderedWidth,s=this.renderedHeight,l=(0,a.y)(c,Math.max(o,u),Math.max(s,u)),d=l.getContext("2d");d.clearRect(0,0,o,s),this._parameters.setFontProperties(d,this._renderedFontSize),d.fillStyle=this._parameters.haloStyle,d.strokeStyle=this._parameters.haloStyle;let h=this._renderedHaloSize<3;d.lineJoin=h?"miter":"round",h?this._renderHaloEmulated(d,i,n):this._renderHaloNative(d,i,n);let f=n;for(let e=0;e<this._lines.length;++e){let t=this._getLineXOffset(e);this._renderLineDecoration(d,i+t,f,this._textWidths[e],!0),f+=this._lineSpacing}e.globalAlpha=this._parameters.definition.halo.color[3],e.drawImage(l,0,0,o,s,this._toRenderUnit(t),this._toRenderUnit(r),o,s),e.globalAlpha=1}_renderHaloEmulated(e,t,r){for(let i=0;i<this._lines.length;++i){let n=this._lines[i],o=this._getLineXOffset(i);for(let[i,a]of d)this._fillText(e,n,t+o+this._haloSize*i,r+this._haloSize*a);r+=this._lineSpacing}}_renderHaloNative(e,t,r){let i=2*this._haloSize;for(let n=0;n<this._lines.length;++n){let o=this._lines[n],a=this._getLineXOffset(n);for(let n=0;n<5;n++){let s=.6+.1*n;e.lineWidth=this._toRenderUnit(s*i),this._strokeText(e,o,t+a,r)}r+=this._lineSpacing}}get _displayWidth(){return this._metrics.displayWidth}_toRenderUnit(e){return e*this.renderPixelRatio}_toRoundedRenderUnit(e){return Math.round(e*this.renderPixelRatio)}_fillText(e,t,r,i){e.fillText(t,this._toRenderUnit(r),this._toRenderUnit(i))}_strokeText(e,t,r,i){e.strokeText(t,this._toRenderUnit(r),this._toRenderUnit(i))}_drawLine(e,t,r){e.beginPath(),e.moveTo(this._toRoundedRenderUnit(t[0])+.5,this._toRoundedRenderUnit(t[1])+.5),e.lineTo(this._toRoundedRenderUnit(r[0])+.5,this._toRoundedRenderUnit(r[1])+.5),e.stroke()}_drawBox(e,t,r){let i=this._toRenderUnit(t[0]),n=this._toRenderUnit(t[1]),o=this._toRenderUnit(r[0]),a=this._toRenderUnit(r[1]),s=Math.floor(i)+.5,l=Math.ceil(i+o)-.5,d=Math.floor(n)+.5,c=Math.ceil(n+a)-.5;e.beginPath(),e.moveTo(s,d),e.lineTo(l,d),e.lineTo(l,c),e.lineTo(s,c),e.lineTo(s,d),e.stroke()}}let d=[];for(let e=0;e<360;e+=22.5)d.push([Math.cos(Math.PI*e/180),Math.sin(Math.PI*e/180)]);let c={canvas:null},h=.2,u=512,f="rgb(255, 0, 255, 0.5)";class p{get firstLineHeight(){return this.firstLineAscent+this.maxLineDescent}get midLineHeight(){return this.maxLineAscent+this.maxLineDescent}get lastLineHeight(){return this.maxLineAscent+this.lastLineDescent}constructor(e,t,r,i,n){this.firstLineAscent=e,this.lastLineDescent=t,this.maxLineAscent=r,this.maxLineDescent=i,this.displayWidth=n}}},210606(e,t,r){r.d(t,{C:()=>_});var i=r(134629),n=r(502148),o=r(917306);r(739831);var a=r(406267),s=r(365061),l=r(921564);r(500539),r(309272);var d=r(729559),c=r(402662),h=r(728152),u=r(253834),f=r(884147),p=r(22167),m=r(975199),g=r(8595),v=r(845758);let _=class extends n.A{constructor(e){super(e),this.id=(0,s.c)(),this.events=new o.bk,this._glTexture=null,this._atlas=new b(256,256),this._needsRepack=!1,this._canRepack=!0,this._elementsToRender=new Map,this._elements=new Map,this._uvCallbacks=new Map,this.updating=!1}initialize(){this._canvas=document.createElement("canvas"),this._canvas.setAttribute("id","textAtlasCanvas"),this._canvas.setAttribute("style","display:none"),this._ctx=this._canvas.getContext("2d"),this._stage=this.view.stage,this._stage.addTexture(this),this._updateCanvasElementSize(this._atlas),this._reset()}unload(){this._glTexture=(0,a.WD)(this._glTexture),this._frameWorker=(0,a.xt)(this._frameWorker),this.updating=!1,this.events.emit("unloaded")}get loaded(){return null!=this._glTexture}get glTexture(){return this._glTexture}static get maxSize(){return S=u.G.stableRendering?y:0,[4096-y-S,4096-y-S-x]}load(e){if(this._glTexture)return this._glTexture;let t=new v.R;return t.wrapMode=33071,t.samplingMode=9987,t.hasMipmap=!0,t.preMultiplyAlpha=!0,t.maxAnisotropy=e.parameters.maxMaxAnisotropy,this._glTexture=new g.g(e,t,this._canvas),this._frameWorker=this.view.resourceController.scheduler.registerTask(p.W6.TEXT_TEXTURE_ATLAS,this),this.setDirty(),this._glTexture}dispose(){this._elements.clear(),this._elementsToRender.clear(),this._frameWorker=(0,a.xt)(this._frameWorker),this._glTexture&&(this._stage.removeTexture(this),this._glTexture=(0,a.WD)(this._glTexture)),this._canvas.width=0,this._canvas.height=0,this._canvas=null,this._ctx=null}_updateCanvasElementSize(e){this._canvas.width=e.width,this._canvas.height=e.height}_resizeAtlas(e,t){let{width:r,height:i}=this._atlas;r===e&&i===t||(this._atlas.width=e,this._atlas.height=t,this._glTexture?.resize(e,t),this._glTexture?.updateData(0,0,0,r,i,this._canvas),this._updateCanvasElementSize(this._atlas),this._elements.forEach(e=>this._uvCallbacks.get(e.textRenderer.key)?.forEach(t=>t(e.uv))),this._reset())}_reset(){this._elementsToRender.clear(),this._atlas.reset(),this._needsRepack=!0,this.setDirty()}_addAtlasElement(e,t,r,i){let n=this._atlas;if(n.width<r||n.height<i)return!1;let o=n.cursors.get(i);if(!o){if(n.height<n.nextY+i)return!1;o=[new C(n.nextY)],n.cursors.set(i,o),n.nextY+=i}let a=o.find(e=>n.width>=e.x+r);if(null==a){if(n.height<n.nextY+i)return!1;a=new C(n.nextY),n.nextY+=i,o.push(a)}return e.setNewPosition(a),this._elements.set(t,e),this._elementsToRender.set(t,e),a.x+=r,!0}_ensureCallbacks(e){let t=this._uvCallbacks.get(e);if(t)return t;let r=new Set;return this._uvCallbacks.set(e,r),r}_addCallback(e,t){this._ensureCallbacks(e).add(t)}_removeCallback(e,t){let r=this._uvCallbacks.get(e);return!(!r?.delete(t)||0!==r.size)&&(this._uvCallbacks.delete(e),!0)}_processAddition(e){let t=e.textRenderer.key;if(this._needsRepack)return void this._elements.set(t,e);let r=this._atlas,i=e.textRenderer.renderedWidth,n=e.textRenderer.renderedHeight,o=i+y,a=n+y+x;if(!this._addAtlasElement(e,t,o,a)){if(this._canRepack)this._reset();else if(r.width<o){let e=(0,f.FC)(Math.max(o,1.5*r.width),4096);this._resizeAtlas(e,r.height)}else{let e=r.nextY+a,t=(0,f.FC)(Math.max(e,1.5*r.height),4096);if(t>r.height)this._resizeAtlas(r.width,t);else if(r.width<4096){let e=(0,f.FC)(1.5*r.width,4096);this._resizeAtlas(e,r.height)}}this._elements.set(t,e)}}_renderElement(e){let t=e.commitNewPosition(),r=e.textRenderer;this._ctx.clearRect(t[0]-y,t[1]-y,r.renderedWidth+2*y,r.renderedHeight+2*y),r.render(this._ctx,t[0],t[1]),this._uvCallbacks.get(r.key)?.forEach(t=>t(e.uv))}get readyToRun(){return this.updating}runTask(e){if(null==this._glTexture)return m.G;for(;this._needsRepack&&(this._canRepack||this._atlas.height<4096&&this._atlas.height<4096);){this._canRepack=this._needsRepack=!1;let t=this._elements;this._elements=new Map,t.forEach(e=>this._processAddition(e)),e.madeProgress()}if(this._elementsToRender.size>0){for(let[t,r]of this._elementsToRender){if(e.done)break;this._renderElement(r),this._elementsToRender.delete(t),e.madeProgress()}this._glTexture.setData(this._canvas)}this.updating=this._elementsToRender.size>0}addText(e,t){let r=e.key;this._addCallback(r,t);let i=this._elements.get(r);return i?(0,c.a)(i.uv,h.uY)||t(i.uv):(i=new w(e),this._processAddition(i),this.setDirty()),{remove:()=>this._removeText(e,t)}}_removeText(e,t){let r=e.key;this._elements.get(r)&&this._removeCallback(r,t)&&(this._elements.delete(r),this._elementsToRender.delete(r),this._canRepack=!0)}setDirty(){this._glTexture&&(this.updating=!0)}get test(){}get usedMemory(){return(this._glTexture?.usedMemory??0)+(this._canvas?.width??0)*(this._canvas?.height??0)*4}};(0,i.__decorate)([(0,l.MZ)({constructOnly:!0})],_.prototype,"view",void 0),(0,i.__decorate)([(0,l.MZ)({type:Boolean})],_.prototype,"updating",void 0),_=(0,i.__decorate)([(0,d.$)("esri.views.3d.webgl-engine.lib.TextTextureAtlas")],_);let y=2,x=2;class w{constructor(e){this.textRenderer=e,this._uv=(0,h.vt)(),this._newPosition=[0,0]}get uv(){if(null==this._xOffset||null==this._yOffset)return h.uY;let{renderedWidth:e,renderedHeight:t}=this.textRenderer;return(0,c.s)(this._uv,this._xOffset,this._yOffset+t,this._xOffset+e,this._yOffset)}setNewPosition(e){this._newPosition[0]=e.x,this._newPosition[1]=e.y}commitNewPosition(){return this._xOffset=this._newPosition[0],this._yOffset=this._newPosition[1],this._newPosition}get xOffset(){return this._xOffset}get yOffset(){return this._yOffset}}class b{constructor(e,t){this.width=e,this.height=t,this.cursors=new Map,this.nextY=0}reset(){this.cursors.clear(),this.nextY=S}}class C{constructor(e){this.y=e,this.x=S}}let S=0}}]);
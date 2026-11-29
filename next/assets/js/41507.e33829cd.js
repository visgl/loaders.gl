"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["41507"],{62517(e,t,i){i.d(t,{A:()=>r});var a=i(97564);class r extends a.A{constructor(){super(...arguments),this._terrainAltitude=void 0,this._terrainAltitudeTarget=void 0,this._pickFrameId=null,this._lastPickTime=0}setProps(e){if(super.setProps({rotationPivot:"3d",...e}),null===this._pickFrameId){let e=()=>{let t=Date.now();if(t-this._lastPickTime>500&&!this.isDragging()&&(this._lastPickTime=t,this._pickTerrainCenterAltitude(),void 0===this._terrainAltitude&&void 0!==this._terrainAltitudeTarget)){this._terrainAltitude=this._terrainAltitudeTarget;let e=new this.ControllerState({makeViewport:this.makeViewport,...this.props,...this.state}),t=this._rebaseViewport(this._terrainAltitudeTarget,e);if(t){let e=new this.ControllerState({makeViewport:this.makeViewport,...this.props,...this.state,...t});super.updateViewport(e)}}this._pickFrameId=requestAnimationFrame(e)};this._pickFrameId=requestAnimationFrame(e)}}finalize(){null!==this._pickFrameId&&(cancelAnimationFrame(this._pickFrameId),this._pickFrameId=null),super.finalize()}updateViewport(e,t=null,i={}){if(void 0===this._terrainAltitude)return void super.updateViewport(e,t,i);this._terrainAltitude+=(this._terrainAltitudeTarget-this._terrainAltitude)*.05;let a=e.getViewportProps().position||[0,0,0];t={...t,position:[a[0],a[1],this._terrainAltitude]},super.updateViewport(e,t,i)}_pickTerrainCenterAltitude(){if(!this.pickPosition)return;let{x:e,y:t,width:i,height:a}=this.props,r=this.pickPosition(e+i/2,t+a/2);r?.coordinate&&r.coordinate.length>=3&&(this._terrainAltitudeTarget=r.coordinate[2])}_rebaseViewport(e,t){let i=t.getViewportProps(),a=this.makeViewport({...i,position:[0,0,0]}),r=a.cameraPosition,o=e*a.distanceScales.unitsPerMeter[2],n=r[2],s=n-o;if(s<=0)return null;let l=Math.log2(n/s),c=i.zoom+l,d=this.makeViewport({...i,zoom:c,position:[0,0,e]}),{width:h,height:p}=i,u=[h/2,p/2],m=a.unproject(u,{targetZ:e});return m&&"panByPosition3D"in d&&"function"==typeof d.panByPosition3D?{position:[0,0,e],zoom:c,...d.panByPosition3D(m,u)}:null}}},27950(e,t,i){i.r(t),i.d(t,{_applyStyles:()=>e4.Z,Widget:()=>e8.x,_CustomProjectionController:()=>tc,_pathShaderWGSL:()=>tg.TX,TerrainController:()=>eV.A,_ComponentState:()=>e7.A,OPERATION:()=>s.qR,_flatten:()=>eY.B,log:()=>eZ.A,_memoize:()=>e1.A,LightingEffect:()=>l.A,createIterable:()=>eH.X,fp64LowPart:()=>eJ.qk,MapView:()=>eD.A,OrbitView:()=>eI.A,FirstPersonController:()=>eB.A,GlobeViewport:()=>ex.Ay,Tesselator:()=>eX.A,_LayersPass:()=>et.A,_SunLight:()=>w,_mergeShaders:()=>e2.n,picking:()=>eC.Ay,color:()=>eP.A,GlobeView:()=>eA.A,MapController:()=>eT.A,GlobeController:()=>eR.A,AttributeManager:()=>ep.A,Attribute:()=>eh.A,FirstPersonView:()=>ez.A,OrthographicView:()=>ej.A,project:()=>ei.A,_fillArray:()=>eY.R,PostProcessEffect:()=>es.A,TRANSITION_EVENTS:()=>eW.w,TransitionInterpolator:()=>eO.A,_GlobeViewport:()=>ex.Ay,_LayerColumns:()=>tm.h,_PickLayersPass:()=>el.A,ShadowMapEffect:()=>er,_CameraLight:()=>u,assert:()=>e$.A,_GlobeController:()=>eR.A,_count:()=>eQ.U,_GlobeView:()=>eA.A,OrbitController:()=>eN.A,FirstPersonViewport:()=>eb.A,_removeStyles:()=>e4.h,UNIT:()=>s.p5,CompositeLayer:()=>em.A,LinearInterpolator:()=>eq.A,DirectionalLight:()=>d.Z,_compareProps:()=>e3.Me,_packNormalizedColor:()=>eK.I,Deck:()=>ec.A,Viewport:()=>eg.A,Layer:()=>eu.A,_GPUVectorModel:()=>e6.A,_pathShaderPlugin:()=>tg.Cq,getShaderAssembler:()=>n.cN,pickingPlugin:()=>eC.lT,shadowPlugin:()=>ek.a,_Component:()=>e9.A,_makePathShaderWGSL:()=>tg.AH,FlyToInterpolator:()=>eG.A,_isArrowVector:()=>tx.r,LayerExtension:()=>eE.A,_pathUniforms:()=>tw.B,project32:()=>ey.A,Controller:()=>eF.A,OrthographicViewport:()=>ev.A,PointLight:()=>h.H,_CustomProjectionView:()=>tu,OrthographicController:()=>eU.A,AmbientLight:()=>c.$,OrbitViewport:()=>eS.A,_getMaxBoundsRect:()=>e5.CI,gouraudMaterial:()=>eM.J,shadow:()=>ek.A,phongMaterial:()=>e_.w,_CustomProjectionViewport:()=>to,DeckRenderer:()=>ef.A,_resolveColumns:()=>tf.S,_deepEqual:()=>e0.b,WebMercatorViewport:()=>ew.A,LayerManager:()=>ed.A,View:()=>eL.A,VERSION:()=>o.x});var a,r,o=i(45970),n=i(88976),s=i(9350),l=i(58816),c=i(53302),d=i(37906),h=i(12348),p=i(74334);class u extends h.H{getProjectedLight({layer:e}){let{projectedLight:t}=this,i=e.context.viewport,{coordinateSystem:a,coordinateOrigin:r,modelMatrix:o}=e.props,{cameraPosition:n}=(0,p.aY)({viewport:i,modelMatrix:o,coordinateSystem:a,coordinateOrigin:r});return t.color=this.color,t.intensity=this.intensity,t.position=n,t}}let m=Math.PI/180,f=23.4397*m;function g(e,t,i){var a,r,o,n,s,l,c;let d,h,p,u,{azimuth:g,altitude:w}=(d=m*t,p=function(e){var t;let i,a=(t=m*(357.5291+.98560028*e),i=m*(1.9148*Math.sin(t)+.02*Math.sin(2*t)+3e-4*Math.sin(3*t)),t+i+102.9372*m+Math.PI);return{declination:Math.asin(0*Math.cos(f)+Math.sin(f)*Math.sin(a)),rightAscension:Math.atan2(Math.sin(a)*Math.cos(f)-Math.tan(0)*Math.sin(f),Math.cos(a))}}(h=function(e){return("number"==typeof e?e:e.getTime())/864e5-.5+2440588-2451545}(e)),{azimuth:Math.atan2(Math.sin(o=u=(a=h,r=-(m*i),m*(280.147+360.9856235*a)-r-p.rightAscension)),Math.cos(o)*Math.sin(n=d)-Math.tan(p.declination)*Math.cos(n)),altitude:(s=u,Math.asin(Math.sin(l=d)*Math.sin(c=p.declination)+Math.cos(l)*Math.cos(c)*Math.cos(s)))});return[Math.sin(g)*Math.cos(w),Math.cos(g)*Math.cos(w),-Math.sin(w)]}class w extends d.Z{constructor(e){super(e),this.timestamp=e.timestamp}getProjectedLight({layer:e}){let{viewport:t}=e.context;if(t.crs?.coordinateFrame==="geocentric"){let[e,t,i]=g(this.timestamp,0,0);this.direction=[e,-i,t]}else{let{latitude:e,longitude:i}=t;this.direction=g(this.timestamp,e,i)}return this}}var x=i(55861),S=i(31886),v=i(54901);let b=Object.freeze({low:Object.freeze({cascadeCount:3,directionalMapSize:1024,spotMapSize:512,pointMapSize:256,blockerSampleCount:8,filterSampleCount:12,contactScale:.5,contactStepCount:12}),balanced:Object.freeze({cascadeCount:4,directionalMapSize:1536,spotMapSize:1024,pointMapSize:512,blockerSampleCount:16,filterSampleCount:24,contactScale:.75,contactStepCount:24}),cinematic:Object.freeze({cascadeCount:4,directionalMapSize:2048,spotMapSize:2048,pointMapSize:1024,blockerSampleCount:24,filterSampleCount:48,contactScale:1,contactStepCount:40})}),P=[1,0,0,0,0,1,0,0,0,0,.5,0,0,0,.5,1],C=[1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],y={name:"shadow-map",target:"shadowDepth",pass:{clearDepth:1},prepare:(e,{view:t,prepareShadowCasters:i})=>{i?.(t)},draw:(e,{view:t,drawShadowCasters:i})=>{i({...t,renderPass:e})}},M=[{face:"+X",direction:[1,0,0],up:[0,-1,0]},{face:"-X",direction:[-1,0,0],up:[0,-1,0]},{face:"+Y",direction:[0,1,0],up:[0,0,1]},{face:"-Y",direction:[0,-1,0],up:[0,0,-1]},{face:"+Z",direction:[0,0,1],up:[0,-1,0]},{face:"-Z",direction:[0,0,-1],up:[0,-1,0]}],_=0;class k{device;props;inputProps;resources;destroyed=!1;constructor(e,t={}){if("webgpu"!==e.type&&"webgl"!==e.type)throw Error("ShadowMapRenderer requires a WebGPU or WebGL2 device.");this.device=e,this.inputProps={...t},this.props=L(e,this.inputProps),this.resources=D(e,this.props)}setProps(e){var t,i;this.assertNotDestroyed();let a={...this.inputProps,...e},r=L(this.device,a),o=(t=this.props,i=r,t.cascadeCount!==i.cascadeCount||t.directionalLightCapacity!==i.directionalLightCapacity||t.spotLightCapacity!==i.spotLightCapacity||t.pointLightCapacity!==i.pointLightCapacity||t.directionalMapSize!==i.directionalMapSize||t.spotMapSize!==i.spotMapSize||t.pointMapSize!==i.pointMapSize);if(this.inputProps=a,this.props=r,!o)return;let n=this.resources;this.resources=D(this.device,r),j(n)}render(e){this.assertNotDestroyed(),function(e){if(!(e.near>0&&e.far>e.near))throw Error("ShadowCamera requires 0 < near < far.")}(e.camera);let t=e.directionalLights||[],i=e.spotLights||[],a=e.pointLights||[];B("directional",t.length,this.props.directionalLightCapacity),B("spot",i.length,this.props.spotLightCapacity),B("point",a.length,this.props.pointLightCapacity);let r=[],o=t.map(t=>{var i,a;let r;return i=t,a=e.camera,r=X(i.shadowDistance??a.far,a.near,a.far),{direction:q(i.direction),shadowDistance:r,casterDistance:i.casterDistance??r,sourceAngularRadius:i.sourceAngularRadius??.00465,cascadeSplitLambda:i.cascadeSplitLambda??.5,cascadeBlendFraction:i.cascadeBlendFraction??.1,farFadeFraction:i.farFadeFraction??.1,normalBias:i.normalBias??.04,depthBias:i.depthBias??2,depthBiasSlopeScale:i.depthBiasSlopeScale??2,strength:X(i.strength??1,0,1)}}),n=o.map((t,i)=>{let a=U(function(e,t,i,a=.5){if(!(e>0&&t>e))throw Error("Cascade split range requires 0 < near < far.");if(!Number.isInteger(i)||i<1||i>4)throw Error("Cascade count must be an integer from 1 to 4.");let r=X(a,0,1),o=[];for(let a=1;a<=i;a++){let n=a/i,s=e*Math.pow(t/e,n),l=e+(t-e)*n;o.push(l*(1-r)+s*r)}return o}(e.camera.near,t.shadowDistance,this.props.cascadeCount,t.cascadeSplitLambda),t.shadowDistance),o=function(e,t,i,a,r){let o=new S.k(e.projectionMatrix).multiplyRight(e.viewMatrix).invert(),n=W(o,"zero-to-one"===e.clipDepth?0:-1),s=W(o,1),l=q(t.direction),c=[],d=e.near;for(let o=0;o<a;o++){let a=i[o],u=(d-e.near)/(e.far-e.near),m=(a-e.near)/(e.far-e.near),f=[];for(let e=0;e<4;e++)f.push(J(n[e],s[e],u)),f.push(J(n[e],s[e],m));let g=function(e){let t=[0,0,0];for(let i of e)t[0]+=i[0],t[1]+=i[1],t[2]+=i[2];return Z(t,1/e.length)}(f),w=0;for(let e of f){var h,p;w=Math.max(w,(h=g,p=e,Math.hypot(h[0]-p[0],h[1]-p[1],h[2]-p[2])))}let x=2*(w=Math.ceil(16*w)/16)/r,v=Z(l,-1),b=Math.abs(v[1])>.99?[0,0,1]:[0,1,0],C=q(H(v,b)),y=q(H(C,v)),M=$(g,C),_=$(g,y),k=G(g,G(Z(C,Math.round(M/x)*x-M),Z(y,Math.round(_/x)*x-_))),L=G(k,Z(l,w+t.casterDistance)),D=new S.k().lookAt({eye:L,center:k,up:y}),z=new S.k(P).multiplyRight(new S.k().ortho({left:-w,right:w,bottom:-w,top:w,near:.01,far:2*w+t.casterDistance}));c.push({camera:{viewMatrix:D,projectionMatrix:z,near:.01,far:2*w+t.casterDistance,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(z).multiplyRight(D)}),d=a}return c}(e.camera,t,a,this.props.cascadeCount,this.props.directionalMapSize);return r.push(...o),o.forEach((a,r)=>{this.renderView({framebuffer:this.resources.directionalFramebuffers[i*this.props.cascadeCount+r],view:a,type:"directional",lightIndex:i,cascadeIndex:r,mapSize:this.props.directionalMapSize,light:t,drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters})}),a}),s=i.map(e=>{var t;let i,a,r,o;return a=Math.abs((i=q((t=A(e)).direction))[1])>.99?[0,0,1]:[0,1,0],r=new S.k().lookAt({eye:t.position,center:G(t.position,i),up:a}),{camera:{viewMatrix:r,projectionMatrix:o=new S.k(P).multiplyRight(new S.k().perspective({fovy:2*t.outerConeAngle,aspect:1,near:t.nearPlane,far:t.range})),near:t.nearPlane,far:t.range,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(o).multiplyRight(r)}});s.forEach((t,a)=>{this.renderView({framebuffer:this.resources.spotFramebuffers[a],view:t,type:"spot",lightIndex:a,mapSize:this.props.spotMapSize,light:A(i[a]),drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters})});let l=a.flatMap(e=>(function(e,t=!1){let i=new S.k(P).multiplyRight(new S.k().perspective({fovy:(0,v.F2)(90),aspect:1,near:e.nearPlane,far:e.range}));return t&&i.multiplyLeft(new S.k().scale([1,-1,1])),M.map(t=>{let a=new S.k().lookAt({eye:e.position,center:G(e.position,t.direction),up:t.up});return{camera:{viewMatrix:a,projectionMatrix:i,near:e.nearPlane,far:e.range,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(i).multiplyRight(a)}})})(F(e),"webgpu"===this.device.type));return a.forEach((t,i)=>{let a=F(t);for(let t=0;t<6;t++){let r=6*i+t;this.renderView({framebuffer:this.resources.pointFramebuffers[r],view:l[r],type:"point",lightIndex:i,pointFace:M[t].face,mapSize:this.props.pointMapSize,light:a,drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters})}}),{quality:this.props.quality,cascadeCount:this.props.cascadeCount,cascadeSplits:n[0]??U([],e.camera.far),directionalCascadeSplits:n,blockerSampleCount:this.props.blockerSampleCount,filterSampleCount:this.props.filterSampleCount,directionalLights:o,spotLights:i.map(A),pointLights:a.map(F),directionalViewProjectionMatrices:E(r.map(e=>e.viewProjectionMatrix),16),spotViewProjectionMatrices:E(s.map(e=>e.viewProjectionMatrix),4),pointViewProjectionMatrices:E(l.map(e=>e.viewProjectionMatrix),24),directionalShadowTexture:this.resources.directionalTexture,spotShadowTexture:this.resources.spotTexture,pointShadowTexture:this.resources.pointTexture,comparisonSampler:this.resources.comparisonSampler,nonFilteringSampler:this.resources.nonFilteringSampler}}destroy(){this.destroyed||(this.destroyed=!0,j(this.resources))}renderView(e){let t=Object.freeze({depthWriteEnabled:!0,depthCompare:"less-equal",depthBias:e.light.depthBias,depthBiasSlopeScale:e.light.depthBiasSlopeScale,cullMode:"back",frontFace:"point"===e.type&&"webgpu"===this.device.type?"cw":"ccw"}),i={framebuffer:e.framebuffer,type:e.type,lightIndex:e.lightIndex,cascadeIndex:e.cascadeIndex,pointFace:e.pointFace,camera:e.view.camera,viewProjectionMatrix:e.view.viewProjectionMatrix,mapSize:e.mapSize,rasterParameters:t};!function(e,t){let{commandEncoder:i,frame:a}=t;e.prepare?.(i,a);let r=i.beginRenderPass({...e.pass,...e.getPassProps?.(a),id:t.id??e.name,framebuffer:t.framebuffers[e.target]});try{return e.draw(r,a)}finally{r.end()}}(y,{commandEncoder:this.device.commandEncoder,id:Y(e.type+"-shadow-pass"),framebuffers:{shadowDepth:e.framebuffer},frame:{view:i,drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters}})}assertNotDestroyed(){if(this.destroyed)throw Error("ShadowMapRenderer has been destroyed.")}}function L(e,t){let i=t.quality||"balanced",a=b[i];if(!a)throw Error(`Unknown shadow quality: ${String(i)}.`);let r={quality:i,directionalLightCapacity:t.directionalLightCapacity??1,spotLightCapacity:t.spotLightCapacity??1,pointLightCapacity:t.pointLightCapacity??1,directionalMapSize:t.directionalMapSize??a.directionalMapSize,spotMapSize:t.spotMapSize??a.spotMapSize,pointMapSize:t.pointMapSize??a.pointMapSize,cascadeCount:a.cascadeCount,blockerSampleCount:a.blockerSampleCount,filterSampleCount:a.filterSampleCount};V("directionalLightCapacity",r.directionalLightCapacity,4),V("spotLightCapacity",r.spotLightCapacity,4),V("pointLightCapacity",r.pointLightCapacity,4),R(e,"directionalMapSize",r.directionalMapSize),R(e,"spotMapSize",r.spotMapSize),R(e,"pointMapSize",r.pointMapSize);let o=Math.max(6,6*r.pointLightCapacity);if(o>e.limits.maxTextureArrayLayers)throw Error(`pointLightCapacity requires ${o} array layers, exceeding the device limit ${e.limits.maxTextureArrayLayers}.`);return r}function D(e,t){let i=Math.max(1,t.directionalLightCapacity*t.cascadeCount),a=Math.max(1,t.spotLightCapacity),r=Math.max(6,6*t.pointLightCapacity),o=e.createSampler({id:Y("shadow-comparison-sampler"),type:"comparison-sampler",compare:"less-equal",minFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge"}),n=e.createSampler({id:Y("shadow-depth-sampler"),minFilter:"nearest",magFilter:"nearest",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge"}),s=z(e,"directional-shadow-map","2d-array",t.directionalMapSize,i,n),l=z(e,"spot-shadow-map","2d-array",t.spotMapSize,a,n),c=z(e,"point-shadow-map","webgpu"===e.type?"cube-array":"2d-array",t.pointMapSize,r,n),d=[],h=I(e,s,t.directionalMapSize,i,d),p=I(e,l,t.spotMapSize,a,d),u=I(e,c,t.pointMapSize,r,d);return{directionalTexture:s,spotTexture:l,pointTexture:c,comparisonSampler:o,nonFilteringSampler:n,directionalFramebuffers:h,spotFramebuffers:p,pointFramebuffers:u,attachmentViews:d}}function z(e,t,i,a,r,o){return e.createTexture({id:Y(t),dimension:i,format:"depth32float",width:a,height:a,depth:r,sampler:o,usage:x.g.SAMPLE|x.g.RENDER})}function I(e,t,i,a,r){return Array.from({length:a},(a,o)=>{let n=t.createView({id:Y("shadow-layer-view"),format:t.format,dimension:"2d",baseMipLevel:0,mipLevelCount:1,baseArrayLayer:o,arrayLayerCount:1});return r.push(n),e.createFramebuffer({id:Y("shadow-layer-framebuffer"),width:i,height:i,colorAttachments:[],depthStencilAttachment:n})})}function j(e){for(let t of[...e.directionalFramebuffers,...e.spotFramebuffers,...e.pointFramebuffers])t.destroy();for(let t of e.attachmentViews)t.destroy();e.directionalTexture.destroy(),e.spotTexture.destroy(),e.pointTexture.destroy(),e.comparisonSampler.destroy(),e.nonFilteringSampler.destroy()}function A(e){if(N("Spot shadow",e.range),!(e.outerConeAngle>0&&e.outerConeAngle<Math.PI/2))throw Error("Spot shadow outerConeAngle must be between 0 and PI / 2 radians.");return{position:[...e.position],direction:q(e.direction),range:e.range,outerConeAngle:e.outerConeAngle,nearPlane:T(e.nearPlane,e.range),sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,depthBias:e.depthBias??2,depthBiasSlopeScale:e.depthBiasSlopeScale??2,strength:X(e.strength??1,0,1)}}function F(e){return N("Point shadow",e.range),{position:[...e.position],range:e.range,nearPlane:T(e.nearPlane,e.range),sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,depthBias:e.depthBias??2,depthBiasSlopeScale:e.depthBiasSlopeScale??2,strength:X(e.strength??1,0,1)}}function T(e,t){let i=e??Math.max(.1,t/1e3);if(!(i>0&&i<t))throw Error("Shadow nearPlane must be greater than zero and less than range.");return i}function V(e,t,i){if(!Number.isInteger(t)||t<0||t>i)throw Error(`${e} must be an integer from 0 to ${i}.`)}function R(e,t,i){if(!Number.isInteger(i)||i<1||i>e.limits.maxTextureDimension2D)throw Error(`${t} must be a positive integer no greater than ${e.limits.maxTextureDimension2D}.`)}function B(e,t,i){if(t>i)throw Error(`${e} shadow light count ${t} exceeds configured capacity ${i}.`)}function N(e,t){if(!(t>0&&Number.isFinite(t)))throw Error(`${e} range must be a finite positive number.`)}function U(e,t){let i=e.slice(0,4);for(;i.length<4;)i.push(i[i.length-1]??t);return i}function E(e,t){let i=e.slice(0,t);for(;i.length<t;)i.push(C);return i}function W(e,t){return[O(e,[-1,-1,t]),O(e,[1,-1,t]),O(e,[1,1,t]),O(e,[-1,1,t])]}function O(e,t){let i=t[0],a=t[1],r=t[2],o=e[3]*i+e[7]*a+e[11]*r+e[15];return[(e[0]*i+e[4]*a+e[8]*r+e[12])/o,(e[1]*i+e[5]*a+e[9]*r+e[13])/o,(e[2]*i+e[6]*a+e[10]*r+e[14])/o]}function q(e){let t=Math.hypot(e[0],e[1],e[2]);if(!(t>0))throw Error("Shadow light direction must be non-zero.");return[e[0]/t,e[1]/t,e[2]/t]}function G(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function Z(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function $(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function H(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function J(e,t,i){return[e[0]+(t[0]-e[0])*i,e[1]+(t[1]-e[1])*i,e[2]+(t[2]-e[2])*i]}function X(e,t,i){return Math.max(t,Math.min(i,e))}function Y(e){return _+=1,`${e}-${_}`}let K=`
precision highp sampler2DArray;
struct DirectionalShadowLightUniform {
  vec3 direction;
  float strength;
  float normalBias;
  float sourceAngularRadius;
  float cascadeBlendFraction;
  float farFadeFraction;
  float shadowDistance;
};
struct SpotShadowLightUniform {
  vec3 position;
  float range;
  vec3 direction;
  float outerConeCos;
  float sourceRadius;
  float normalBias;
  float strength;
  float nearPlane;
};
struct PointShadowLightUniform {
  vec3 position;
  float range;
  float sourceRadius;
  float normalBias;
  float strength;
  float nearPlane;
};
layout(std140) uniform shadowUniforms {
  int directionalLightCount;
  int spotLightCount;
  int pointLightCount;
  int cascadeCount;
  int blockerSampleCount;
  int filterSampleCount;
  vec4 directionalCascadeSplits[4];
  mat4 directionalViewProjectionMatrices[16];
  mat4 spotViewProjectionMatrices[4];
  mat4 pointViewProjectionMatrices[24];
  DirectionalShadowLightUniform directionalLights[4];
  SpotShadowLightUniform spotLights[4];
  PointShadowLightUniform pointLights[4];
} shadow;
uniform sampler2DArray directionalShadowTexture;
uniform sampler2DArray spotShadowTexture;
uniform sampler2DArray pointShadowTexture;
const float SHADOW_PI = 3.141592653589793;
float shadow_hash(vec3 position) {
  return fract(sin(dot(position, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}
vec2 shadow_diskSample(int index, int count, float rotation) {
  float fraction = (float(index) + 0.5) / max(float(count), 1.0);
  float angle = float(index) * 2.39996323 + rotation;
  return sqrt(fraction) * vec2(cos(angle), sin(angle));
}
vec3 shadow_project(mat4 matrix, vec3 worldPosition) {
  vec4 clip = matrix * vec4(worldPosition, 1.0);
  vec3 projected = clip.xyz / max(abs(clip.w), 0.00001);
  // Shared matrices retain [0,1] depth; WebGL texture rows start at the bottom.
  return vec3(projected.xy * 0.5 + 0.5, projected.z);
}
bool shadow_validProjection(vec3 projected) {
  return all(greaterThanEqual(projected, vec3(0.0))) && all(lessThanEqual(projected, vec3(1.0)));
}
// Bilinear interpolation of four depth comparisons matches a hardware 2x2 PCF lookup.
float shadow_compare(sampler2DArray shadowMap, vec2 coordinate, int layer, float reference) {
  ivec2 dimensions = textureSize(shadowMap, 0).xy;
  vec2 position = coordinate * vec2(dimensions) - 0.5;
  ivec2 base = ivec2(floor(position));
  vec2 fraction = fract(position);
  ivec2 maximum = dimensions - 1;
  float lowerLeft = step(reference, texelFetch(shadowMap, ivec3(clamp(base, ivec2(0), maximum), layer), 0).r);
  float lowerRight = step(reference, texelFetch(shadowMap, ivec3(clamp(base + ivec2(1,0), ivec2(0), maximum), layer), 0).r);
  float upperLeft = step(reference, texelFetch(shadowMap, ivec3(clamp(base + ivec2(0,1), ivec2(0), maximum), layer), 0).r);
  float upperRight = step(reference, texelFetch(shadowMap, ivec3(clamp(base + ivec2(1,1), ivec2(0), maximum), layer), 0).r);
  return mix(mix(lowerLeft, lowerRight, fraction.x), mix(upperLeft, upperRight, fraction.x), fraction.y);
}
float shadow_arrayPCSS(sampler2DArray shadowMap, int layer, vec3 projected, float searchRadius, float rotation, float penumbraScale) {
  if (!shadow_validProjection(projected)) return 1.0;
  float texel = 1.0 / float(textureSize(shadowMap, 0).x);
  searchRadius = max(texel, searchRadius);
  float blockerDepth = 0.0;
  float blockerCount = 0.0;
  for (int index = 0; index < 24; index++) {
    if (index >= shadow.blockerSampleCount) break;
    vec2 coordinate = clamp(projected.xy + shadow_diskSample(index, shadow.blockerSampleCount, rotation) * searchRadius, vec2(0.0), vec2(1.0));
    float depth = textureLod(shadowMap, vec3(coordinate, float(layer)), 0.0).r;
    if (depth < projected.z) { blockerDepth += depth; blockerCount += 1.0; }
  }
  if (blockerCount == 0.0) return 1.0;
  float averageBlocker = blockerDepth / blockerCount;
  float penumbra = clamp((projected.z - averageBlocker) / max(abs(averageBlocker), 0.001), 0.0, 1.0);
  float radius = max(texel, searchRadius * (1.0 + penumbra * penumbraScale));
  float visibility = 0.0;
  for (int index = 0; index < 48; index++) {
    if (index >= shadow.filterSampleCount) break;
    vec2 coordinate = clamp(projected.xy + shadow_diskSample(index, shadow.filterSampleCount, rotation) * radius, vec2(0.0), vec2(1.0));
    visibility += shadow_compare(shadowMap, coordinate, layer, projected.z);
  }
  return visibility / max(float(shadow.filterSampleCount), 1.0);
}
int shadow_directionalCascadeIndex(int lightIndex, float viewDepth) {
  int cascadeIndex = 0;
  for (int index = 0; index < 4; index++) {
    if (index >= shadow.cascadeCount) break;
    cascadeIndex = index;
    if (viewDepth <= shadow.directionalCascadeSplits[lightIndex][index]) break;
  }
  return cascadeIndex;
}
int shadow_getDirectionalCascadeIndex(float viewDepth) {
  return shadow.directionalLightCount == 0 ? -1 : shadow_directionalCascadeIndex(0, viewDepth);
}
float shadow_directionalPCSS(int lightIndex, int cascadeIndex, vec3 worldPosition, float viewDepth) {
  DirectionalShadowLightUniform light = shadow.directionalLights[lightIndex];
  int layerIndex = lightIndex * shadow.cascadeCount + cascadeIndex;
  return shadow_arrayPCSS(directionalShadowTexture, layerIndex,
    shadow_project(shadow.directionalViewProjectionMatrices[layerIndex], worldPosition),
    light.sourceAngularRadius * viewDepth / max(light.shadowDistance, 0.001),
    shadow_hash(worldPosition) * 2.0 * SHADOW_PI, 18.0);
}
float shadow_getDirectionalLightFactor(int lightIndex, vec3 worldPosition, vec3 worldNormal, float viewDepth) {
  if (lightIndex < 0 || lightIndex >= shadow.directionalLightCount || viewDepth <= 0.0) return 1.0;
  DirectionalShadowLightUniform light = shadow.directionalLights[lightIndex];
  if (viewDepth >= light.shadowDistance) return 1.0;
  vec3 position = worldPosition + normalize(worldNormal) * light.normalBias;
  int cascadeIndex = shadow_directionalCascadeIndex(lightIndex, viewDepth);
  float visibility = shadow_directionalPCSS(lightIndex, cascadeIndex, position, viewDepth);
  if (cascadeIndex + 1 < shadow.cascadeCount) {
    float cascadeStart = cascadeIndex > 0 ? shadow.directionalCascadeSplits[lightIndex][cascadeIndex - 1] : 0.0;
    float cascadeEnd = shadow.directionalCascadeSplits[lightIndex][cascadeIndex];
    float blendWidth = max((cascadeEnd - cascadeStart) * light.cascadeBlendFraction, 0.0001);
    float blend = smoothstep(cascadeEnd - blendWidth, cascadeEnd, viewDepth);
    if (blend > 0.0) visibility = mix(visibility, shadow_directionalPCSS(lightIndex, cascadeIndex + 1, position, viewDepth), blend);
  }
  float fadeWidth = max(light.shadowDistance * light.farFadeFraction, 0.0001);
  visibility = mix(visibility, 1.0, smoothstep(light.shadowDistance - fadeWidth, light.shadowDistance, viewDepth));
  return mix(1.0, visibility, light.strength);
}
// Preserve the first-light helper used by existing shader consumers.
float shadow_getDirectionalFactor(vec3 worldPosition, vec3 worldNormal, float viewDepth) {
  return shadow_getDirectionalLightFactor(0, worldPosition, worldNormal, viewDepth);
}
float shadow_getSpotFactor(int lightIndex, vec3 worldPosition, vec3 worldNormal) {
  if (lightIndex < 0 || lightIndex >= shadow.spotLightCount) return 1.0;
  SpotShadowLightUniform light = shadow.spotLights[lightIndex];
  vec3 fromLight = worldPosition - light.position;
  float distanceToLight = length(fromLight);
  if (distanceToLight >= light.range || dot(normalize(fromLight), normalize(light.direction)) < light.outerConeCos) return 1.0;
  vec3 position = worldPosition + normalize(worldNormal) * light.normalBias;
  float visibility = shadow_arrayPCSS(spotShadowTexture, lightIndex,
    shadow_project(shadow.spotViewProjectionMatrices[lightIndex], position),
    light.sourceRadius / max(distanceToLight, 0.001) * 0.5,
    shadow_hash(worldPosition) * 2.0 * SHADOW_PI, 16.0);
  return mix(1.0, visibility, light.strength);
}
float shadow_pointReferenceDepth(float majorDistance, float nearPlane, float farPlane) {
  return farPlane / (farPlane - nearPlane) - (farPlane * nearPlane) / ((farPlane - nearPlane) * majorDistance);
}
vec3 shadow_pointCoordinate(int lightIndex, vec3 direction) {
  vec3 magnitude = abs(direction);
  int face = magnitude.x >= magnitude.y && magnitude.x >= magnitude.z ? (direction.x >= 0.0 ? 0 : 1)
    : magnitude.y >= magnitude.z ? (direction.y >= 0.0 ? 2 : 3) : (direction.z >= 0.0 ? 4 : 5);
  PointShadowLightUniform light = shadow.pointLights[lightIndex];
  vec3 projected = shadow_project(shadow.pointViewProjectionMatrices[lightIndex * 6 + face], light.position + direction * light.range * 0.5);
  return vec3(projected.xy, float(lightIndex * 6 + face));
}
float shadow_getPointFactor(int lightIndex, vec3 worldPosition, vec3 worldNormal) {
  if (lightIndex < 0 || lightIndex >= shadow.pointLightCount) return 1.0;
  PointShadowLightUniform light = shadow.pointLights[lightIndex];
  vec3 fromLight = worldPosition + normalize(worldNormal) * light.normalBias - light.position;
  float distanceToLight = length(fromLight);
  if (distanceToLight >= light.range || distanceToLight <= light.nearPlane) return 1.0;
  vec3 direction = normalize(fromLight);
  float referenceDepth = shadow_pointReferenceDepth(max(max(abs(fromLight.x), abs(fromLight.y)), abs(fromLight.z)), light.nearPlane, light.range);
  vec3 reference = abs(direction.y) > 0.99 ? vec3(0,0,1) : vec3(0,1,0);
  vec3 tangent = normalize(cross(direction, reference));
  vec3 bitangent = normalize(cross(direction, tangent));
  float searchRadius = light.sourceRadius / max(distanceToLight, 0.001);
  float rotation = shadow_hash(worldPosition) * 2.0 * SHADOW_PI;
  float blockerDepth = 0.0;
  float blockerCount = 0.0;
  for (int index = 0; index < 24; index++) {
    if (index >= shadow.blockerSampleCount) break;
    vec2 disk = shadow_diskSample(index, shadow.blockerSampleCount, rotation) * searchRadius;
    vec3 coordinate = shadow_pointCoordinate(lightIndex, normalize(direction + tangent * disk.x + bitangent * disk.y));
    float depth = textureLod(pointShadowTexture, coordinate, 0.0).r;
    if (depth < referenceDepth) { blockerDepth += depth; blockerCount += 1.0; }
  }
  if (blockerCount == 0.0) return 1.0;
  float averageBlocker = blockerDepth / blockerCount;
  float penumbra = clamp((referenceDepth - averageBlocker) / max(abs(averageBlocker), 0.001), 0.0, 1.0);
  float radius = searchRadius * (1.0 + penumbra * 12.0);
  float visibility = 0.0;
  for (int index = 0; index < 48; index++) {
    if (index >= shadow.filterSampleCount) break;
    vec2 disk = shadow_diskSample(index, shadow.filterSampleCount, rotation) * radius;
    vec3 coordinate = shadow_pointCoordinate(lightIndex, normalize(direction + tangent * disk.x + bitangent * disk.y));
    visibility += shadow_compare(pointShadowTexture, coordinate.xy, int(coordinate.z), referenceDepth);
  }
  return mix(1.0, visibility / max(float(shadow.filterSampleCount), 1.0), light.strength);
}
`,Q=`\
const SHADOW_PI: f32 = 3.141592653589793;

struct DirectionalShadowLightUniform {
  direction: vec3f,
  strength: f32,
  normalBias: f32,
  sourceAngularRadius: f32,
  cascadeBlendFraction: f32,
  farFadeFraction: f32,
  shadowDistance: f32,
};

struct SpotShadowLightUniform {
  position: vec3f,
  range: f32,
  direction: vec3f,
  outerConeCos: f32,
  sourceRadius: f32,
  normalBias: f32,
  strength: f32,
  nearPlane: f32,
};

struct PointShadowLightUniform {
  position: vec3f,
  range: f32,
  sourceRadius: f32,
  normalBias: f32,
  strength: f32,
  nearPlane: f32,
};

struct ShadowUniforms {
  directionalLightCount: i32,
  spotLightCount: i32,
  pointLightCount: i32,
  cascadeCount: i32,
  blockerSampleCount: i32,
  filterSampleCount: i32,
  directionalCascadeSplits: array<vec4f, 4>,
  directionalViewProjectionMatrices: array<mat4x4f, 16>,
  spotViewProjectionMatrices: array<mat4x4f, 4>,
  pointViewProjectionMatrices: array<mat4x4f, 24>,
  directionalLights: array<DirectionalShadowLightUniform, 4>,
  spotLights: array<SpotShadowLightUniform, 4>,
  pointLights: array<PointShadowLightUniform, 4>,
};

@group(2) @binding(auto) var<uniform> shadow: ShadowUniforms;
@group(2) @binding(auto) var directionalShadowTexture: texture_depth_2d_array;
@group(2) @binding(auto) var spotShadowTexture: texture_depth_2d_array;
@group(2) @binding(auto) var pointShadowTexture: texture_depth_cube_array;
@group(2) @binding(auto) var directionalShadowTextureSampler: sampler;
@group(2) @binding(auto) var shadowComparisonSampler: sampler_comparison;

fn shadow_hash(position: vec3f) -> f32 {
  return fract(sin(dot(position, vec3f(12.9898, 78.233, 37.719))) * 43758.5453);
}

fn shadow_diskSample(index: i32, count: i32, rotation: f32) -> vec2f {
  let fraction = (f32(index) + 0.5) / max(f32(count), 1.0);
  let angle = f32(index) * 2.39996323 + rotation;
  return sqrt(fraction) * vec2f(cos(angle), sin(angle));
}

fn shadow_project(matrix: mat4x4f, worldPosition: vec3f) -> vec3f {
  let clip = matrix * vec4f(worldPosition, 1.0);
  let ndc = clip.xyz / max(abs(clip.w), 0.00001);
  return vec3f(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5, ndc.z);
}

fn shadow_validProjection(projected: vec3f) -> bool {
  return all(projected.xy >= vec2f(0.0)) && all(projected.xy <= vec2f(1.0)) &&
    projected.z >= 0.0 && projected.z <= 1.0;
}

fn shadow_directionalCascadeIndex(lightIndex: i32, viewDepth: f32) -> i32 {
  var cascadeIndex = 0;
  for (var index: i32 = 0; index < 4; index++) {
    if (index >= shadow.cascadeCount) { break; }
    cascadeIndex = index;
    if (viewDepth <= shadow.directionalCascadeSplits[lightIndex][index]) { break; }
  }
  return cascadeIndex;
}

fn shadow_getDirectionalCascadeIndex(viewDepth: f32) -> i32 {
  if (shadow.directionalLightCount == 0) { return -1; }
  return shadow_directionalCascadeIndex(0, viewDepth);
}

fn shadow_directionalPCSS(lightIndex: i32, cascadeIndex: i32, worldPosition: vec3f, viewDepth: f32) -> f32 {
  let layerIndex = lightIndex * shadow.cascadeCount + cascadeIndex;
  let projected = shadow_project(shadow.directionalViewProjectionMatrices[layerIndex], worldPosition);
  if (!shadow_validProjection(projected)) { return 1.0; }
  let dimensions = vec2f(textureDimensions(directionalShadowTexture));
  let texel = 1.0 / dimensions;
  let light = shadow.directionalLights[lightIndex];
  let rotation = shadow_hash(worldPosition) * 2.0 * SHADOW_PI;
  let searchRadius = max(texel.x, light.sourceAngularRadius * viewDepth / max(light.shadowDistance, 0.001));
  var blockerDepth = 0.0;
  var blockerCount = 0.0;
  for (var index: i32 = 0; index < 24; index++) {
    if (index >= shadow.blockerSampleCount) { break; }
    let offset = shadow_diskSample(index, shadow.blockerSampleCount, rotation) * searchRadius;
    let sampleDepth = textureSampleLevel(
      directionalShadowTexture,
      directionalShadowTextureSampler,
      clamp(projected.xy + offset, vec2f(0.0), vec2f(1.0)),
      layerIndex,
      0
    );
    if (sampleDepth < projected.z) {
      blockerDepth += sampleDepth;
      blockerCount += 1.0;
    }
  }
  if (blockerCount == 0.0) { return 1.0; }
  let averageBlocker = blockerDepth / blockerCount;
  let penumbra = clamp((projected.z - averageBlocker) / max(abs(averageBlocker), 0.001), 0.0, 1.0);
  let filterRadius = max(texel.x, searchRadius * (1.0 + penumbra * 18.0));
  var visibility = 0.0;
  for (var index: i32 = 0; index < 48; index++) {
    if (index >= shadow.filterSampleCount) { break; }
    let offset = shadow_diskSample(index, shadow.filterSampleCount, rotation) * filterRadius;
    visibility += textureSampleCompareLevel(
      directionalShadowTexture,
      shadowComparisonSampler,
      clamp(projected.xy + offset, vec2f(0.0), vec2f(1.0)),
      layerIndex,
      projected.z
    );
  }
  return visibility / max(f32(shadow.filterSampleCount), 1.0);
}

fn shadow_getDirectionalLightFactor(lightIndex: i32, worldPosition: vec3f, worldNormal: vec3f, viewDepth: f32) -> f32 {
  if (lightIndex < 0 || lightIndex >= shadow.directionalLightCount || viewDepth <= 0.0) { return 1.0; }
  let light = shadow.directionalLights[lightIndex];
  if (viewDepth >= light.shadowDistance) { return 1.0; }
  let biasedPosition = worldPosition + normalize(worldNormal) * light.normalBias;
  let cascadeIndex = shadow_directionalCascadeIndex(lightIndex, viewDepth);
  var visibility = shadow_directionalPCSS(lightIndex, cascadeIndex, biasedPosition, viewDepth);
  if (cascadeIndex + 1 < shadow.cascadeCount) {
    var cascadeStart = 0.0;
    if (cascadeIndex > 0) { cascadeStart = shadow.directionalCascadeSplits[lightIndex][cascadeIndex - 1]; }
    let cascadeEnd = shadow.directionalCascadeSplits[lightIndex][cascadeIndex];
    let blendWidth = max((cascadeEnd - cascadeStart) * light.cascadeBlendFraction, 0.0001);
    let blend = smoothstep(cascadeEnd - blendWidth, cascadeEnd, viewDepth);
    if (blend > 0.0) {
      visibility = mix(
        visibility,
        shadow_directionalPCSS(lightIndex, cascadeIndex + 1, biasedPosition, viewDepth),
        blend
      );
    }
  }
  let fadeWidth = max(light.shadowDistance * light.farFadeFraction, 0.0001);
  let farFade = smoothstep(light.shadowDistance - fadeWidth, light.shadowDistance, viewDepth);
  visibility = mix(visibility, 1.0, farFade);
  return mix(1.0, visibility, light.strength);
}

// Preserve the first-light helper used by existing shader consumers.
fn shadow_getDirectionalFactor(worldPosition: vec3f, worldNormal: vec3f, viewDepth: f32) -> f32 {
  return shadow_getDirectionalLightFactor(0, worldPosition, worldNormal, viewDepth);
}

fn shadow_spotPCSS(lightIndex: i32, worldPosition: vec3f) -> f32 {
  let projected = shadow_project(shadow.spotViewProjectionMatrices[lightIndex], worldPosition);
  if (!shadow_validProjection(projected)) { return 1.0; }
  let light = shadow.spotLights[lightIndex];
  let dimensions = vec2f(textureDimensions(spotShadowTexture));
  let texel = 1.0 / dimensions;
  let distanceToLight = length(worldPosition - light.position);
  let searchRadius = max(texel.x, light.sourceRadius / max(distanceToLight, 0.001) * 0.5);
  let rotation = shadow_hash(worldPosition) * 2.0 * SHADOW_PI;
  var blockerDepth = 0.0;
  var blockerCount = 0.0;
  for (var index: i32 = 0; index < 24; index++) {
    if (index >= shadow.blockerSampleCount) { break; }
    let offset = shadow_diskSample(index, shadow.blockerSampleCount, rotation) * searchRadius;
    let sampleDepth = textureSampleLevel(
      spotShadowTexture,
      directionalShadowTextureSampler,
      clamp(projected.xy + offset, vec2f(0.0), vec2f(1.0)),
      lightIndex,
      0
    );
    if (sampleDepth < projected.z) { blockerDepth += sampleDepth; blockerCount += 1.0; }
  }
  if (blockerCount == 0.0) { return 1.0; }
  let averageBlocker = blockerDepth / blockerCount;
  let penumbra = clamp((projected.z - averageBlocker) / max(abs(averageBlocker), 0.001), 0.0, 1.0);
  let filterRadius = max(texel.x, searchRadius * (1.0 + penumbra * 16.0));
  var visibility = 0.0;
  for (var index: i32 = 0; index < 48; index++) {
    if (index >= shadow.filterSampleCount) { break; }
    let offset = shadow_diskSample(index, shadow.filterSampleCount, rotation) * filterRadius;
    visibility += textureSampleCompareLevel(
      spotShadowTexture,
      shadowComparisonSampler,
      clamp(projected.xy + offset, vec2f(0.0), vec2f(1.0)),
      lightIndex,
      projected.z
    );
  }
  return visibility / max(f32(shadow.filterSampleCount), 1.0);
}

fn shadow_getSpotFactor(lightIndex: i32, worldPosition: vec3f, worldNormal: vec3f) -> f32 {
  if (lightIndex < 0 || lightIndex >= shadow.spotLightCount) { return 1.0; }
  let light = shadow.spotLights[lightIndex];
  let fromLight = worldPosition - light.position;
  let distanceToLight = length(fromLight);
  let coneCos = dot(normalize(fromLight), normalize(light.direction));
  if (distanceToLight >= light.range || coneCos < light.outerConeCos) { return 1.0; }
  let biasedPosition = worldPosition + normalize(worldNormal) * light.normalBias;
  return mix(1.0, shadow_spotPCSS(lightIndex, biasedPosition), light.strength);
}

fn shadow_pointReferenceDepth(majorDistance: f32, nearPlane: f32, farPlane: f32) -> f32 {
  // Match the cube-face projection and stored WebGPU depth in [0, 1].
  return farPlane / (farPlane - nearPlane) -
    (farPlane * nearPlane) / ((farPlane - nearPlane) * majorDistance);
}

fn shadow_pointBasis(direction: vec3f) -> mat2x3f {
  let reference = select(vec3f(0.0, 1.0, 0.0), vec3f(0.0, 0.0, 1.0), abs(direction.y) > 0.99);
  let tangent = normalize(cross(direction, reference));
  return mat2x3f(tangent, normalize(cross(direction, tangent)));
}

fn shadow_getPointFactor(lightIndex: i32, worldPosition: vec3f, worldNormal: vec3f) -> f32 {
  if (lightIndex < 0 || lightIndex >= shadow.pointLightCount) { return 1.0; }
  let light = shadow.pointLights[lightIndex];
  let biasedPosition = worldPosition + normalize(worldNormal) * light.normalBias;
  let fromLight = biasedPosition - light.position;
  let distanceToLight = length(fromLight);
  if (distanceToLight >= light.range || distanceToLight <= light.nearPlane) { return 1.0; }
  let direction = normalize(fromLight);
  let majorDistance = max(max(abs(fromLight.x), abs(fromLight.y)), abs(fromLight.z));
  let referenceDepth = shadow_pointReferenceDepth(majorDistance, light.nearPlane, light.range);
  let searchRadius = light.sourceRadius / max(distanceToLight, 0.001);
  let rotation = shadow_hash(worldPosition) * 2.0 * SHADOW_PI;
  let basis = shadow_pointBasis(direction);
  var blockerDepth = 0.0;
  var blockerCount = 0.0;
  for (var index: i32 = 0; index < 24; index++) {
    if (index >= shadow.blockerSampleCount) { break; }
    let disk = shadow_diskSample(index, shadow.blockerSampleCount, rotation) * searchRadius;
    let sampleDirection = normalize(direction + basis[0] * disk.x + basis[1] * disk.y);
    let sampleDepth = textureSampleLevel(
      pointShadowTexture,
      directionalShadowTextureSampler,
      sampleDirection,
      lightIndex,
      0
    );
    if (sampleDepth < referenceDepth) { blockerDepth += sampleDepth; blockerCount += 1.0; }
  }
  if (blockerCount == 0.0) { return 1.0; }
  let averageBlocker = blockerDepth / blockerCount;
  let penumbra = clamp((referenceDepth - averageBlocker) / max(abs(averageBlocker), 0.001), 0.0, 1.0);
  let filterRadius = searchRadius * (1.0 + penumbra * 12.0);
  var visibility = 0.0;
  for (var index: i32 = 0; index < 48; index++) {
    if (index >= shadow.filterSampleCount) { break; }
    let disk = shadow_diskSample(index, shadow.filterSampleCount, rotation) * filterRadius;
    let sampleDirection = normalize(direction + basis[0] * disk.x + basis[1] * disk.y);
    visibility += textureSampleCompareLevel(
      pointShadowTexture,
      shadowComparisonSampler,
      sampleDirection,
      lightIndex,
      referenceDepth
    );
  }
  visibility /= max(f32(shadow.filterSampleCount), 1.0);
  return mix(1.0, visibility, light.strength);
}
`;function ee(e,t,i){let a=e.slice(0,t);for(;a.length<t;)a.push(i);return a}var et=i(40920),ei=i(52948);let ea={name:"deckShadowMap",module:{name:"deckShadowMap",source:`
struct DeckShadowMapUniforms {
  caster: i32,
  matrix: mat4x4f,
  viewMatrix: mat4x4f,
  color: vec4f,
  commonOrigin: vec3f,
  unitsPerMeter: f32,
};
@group(0) @binding(auto) var<uniform> deckShadowMap: DeckShadowMapUniforms;
`,dependencies:[ei.A,{name:"shadow",source:Q,fs:K,props:{},uniforms:{},bindings:{},uniformTypes:{directionalLightCount:"i32",spotLightCount:"i32",pointLightCount:"i32",cascadeCount:"i32",blockerSampleCount:"i32",filterSampleCount:"i32",directionalCascadeSplits:["vec4<f32>",4],directionalViewProjectionMatrices:["mat4x4<f32>",16],spotViewProjectionMatrices:["mat4x4<f32>",4],pointViewProjectionMatrices:["mat4x4<f32>",24],directionalLights:[{direction:"vec3<f32>",strength:"f32",normalBias:"f32",sourceAngularRadius:"f32",cascadeBlendFraction:"f32",farFadeFraction:"f32",shadowDistance:"f32"},4],spotLights:[{position:"vec3<f32>",range:"f32",direction:"vec3<f32>",outerConeCos:"f32",sourceRadius:"f32",normalBias:"f32",strength:"f32",nearPlane:"f32"},4],pointLights:[{position:"vec3<f32>",range:"f32",sourceRadius:"f32",normalBias:"f32",strength:"f32",nearPlane:"f32"},4]},bindingLayout:[{name:"shadow",group:2},{name:"directionalShadowTexture",group:2},{name:"spotShadowTexture",group:2},{name:"pointShadowTexture",group:2},{name:"shadowComparisonSampler",group:2}],getUniforms:e=>e.directionalLights&&e.spotLights&&e.pointLights&&e.cascadeSplits&&e.directionalViewProjectionMatrices&&e.spotViewProjectionMatrices&&e.pointViewProjectionMatrices&&e.directionalShadowTexture&&e.spotShadowTexture&&e.pointShadowTexture&&e.nonFilteringSampler&&e.comparisonSampler?{directionalLightCount:e.directionalLights.length,spotLightCount:e.spotLights.length,pointLightCount:e.pointLights.length,cascadeCount:e.cascadeCount,blockerSampleCount:e.blockerSampleCount,filterSampleCount:e.filterSampleCount,directionalCascadeSplits:ee(e.directionalCascadeSplits??[e.cascadeSplits],4,[0,0,0,0]),directionalViewProjectionMatrices:e.directionalViewProjectionMatrices,spotViewProjectionMatrices:e.spotViewProjectionMatrices,pointViewProjectionMatrices:e.pointViewProjectionMatrices,directionalLights:ee(e.directionalLights.map(e=>({direction:e.direction,strength:e.strength??1,normalBias:e.normalBias??.04,sourceAngularRadius:e.sourceAngularRadius??.00465,cascadeBlendFraction:e.cascadeBlendFraction??.1,farFadeFraction:e.farFadeFraction??.1,shadowDistance:e.shadowDistance??1})),4,{direction:[0,1,0],strength:0,normalBias:0,sourceAngularRadius:0,cascadeBlendFraction:0,farFadeFraction:0,shadowDistance:1}),spotLights:ee(e.spotLights.map(e=>({position:e.position,range:e.range,direction:e.direction,outerConeCos:Math.cos(e.outerConeAngle),sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,strength:e.strength??1,nearPlane:e.nearPlane??.1})),4,{position:[0,0,0],range:1,direction:[0,-1,0],outerConeCos:1,sourceRadius:0,normalBias:0,strength:0,nearPlane:.1}),pointLights:ee(e.pointLights.map(e=>({position:e.position,range:e.range,sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,strength:e.strength??1,nearPlane:e.nearPlane??.1})),4,{position:[0,0,0],range:1,sourceRadius:0,normalBias:0,strength:0,nearPlane:.1}),directionalShadowTexture:e.directionalShadowTexture,spotShadowTexture:e.spotShadowTexture,pointShadowTexture:e.pointShadowTexture,..."webgpu"===e.directionalShadowTexture.device.type?{shadowComparisonSampler:e.comparisonSampler}:{}}:{}}],uniformTypes:{caster:"i32",matrix:"mat4x4<f32>",viewMatrix:"mat4x4<f32>",color:"vec4<f32>",commonOrigin:"vec3<f32>",unitsPerMeter:"f32"}},interStageVariables:{deckShadowMap_position:{type:"vec4<f32>"},deckShadowMap_normal:{type:"vec3<f32>"}},injections:{"wgsl:vs:DECKGL_FILTER_GL_POSITION":`
if (geometry.position.w != 0.0 && deckShadowMap.unitsPerMeter > 0.0) {
  let centeredPosition = geometry.position.xyz + (project.commonOrigin - deckShadowMap.commonOrigin);
  deckShadowMap_position = vec4f(centeredPosition / deckShadowMap.unitsPerMeter, 1.0);
  deckShadowMap_normal = geometry.normal;
}
if (deckShadowMap.caster != 0) {
  // Vertices without a common-space position must not cast in camera clip space.
  if (deckShadowMap_position.w > 0.0) {
    *position = deckShadowMap.matrix * deckShadowMap_position;
  } else {
    *position = vec4f(0.0, 0.0, 2.0, 1.0);
  }
}
`,"wgsl:fs:DECKGL_FILTER_COLOR":`
if (deckShadowMap.caster == 0 && deckShadowMap_position.w > 0.0 && shadow.directionalLightCount > 0) {
  let position = deckShadowMap_position;
  let viewDepth = -(deckShadowMap.viewMatrix * position).z;
  let normal = select(vec3f(0.0, 0.0, 1.0), deckShadowMap_normal,
    dot(deckShadowMap_normal, deckShadowMap_normal) > 0.0);
  let visibility = shadow_getDirectionalFactor(position.xyz, normal, viewDepth);
  (*color) = vec4f(mix((*color).rgb, deckShadowMap.color.rgb,
    (1.0 - visibility) * deckShadowMap.color.a), (*color).a);
}
`}};class er{constructor(e){this.props=e,this.id="deck-shadow-map",this.useInPicking=!0}setup({device:e,deck:t}){if("webgpu"!==e.type)throw Error("ShadowMapEffect requires WebGPU");this.renderer=new k(e,{quality:this.props.quality,spotLightCapacity:0,pointLightCapacity:0,spotMapSize:1,pointMapSize:1}),this.fallbackRenderer=new k(e,{directionalMapSize:1,directionalLightCapacity:0,spotLightCapacity:0,pointLightCapacity:0,spotMapSize:1,pointMapSize:1}),this.emptyShadowProps=this.fallbackRenderer.render({camera:{viewMatrix:new S.k,projectionMatrix:new S.k,near:.1,far:1},drawShadowCasters:()=>{}}),this.casterPass=new eo(e),t._addDefaultShaderPlugin(ea)}setProps(e){this.props=e,this.frame=void 0,this.renderer?.setProps({quality:e.quality})}preRender(e){let t=e.viewports[0];if(e.isPicking||!this.renderer||(this.frame=void 0,!t||1!==e.viewports.length||t.subViewports?.length))return;let i=function(e){let{viewMatrix:t,projectionMatrix:i}=e,{unitsPerMeter:a,commonOrigin:r}=en(e),o=a*Math.hypot(t[8],t[9],t[10]),n=i[10],s=i[14],l=0!==i[11],c=(l?s/(n-1):(s+1)/n)/o,d=(l?s/(n+1):(s-1)/n)/o;return c>0&&d>c&&Number.isFinite(d)?{viewMatrix:new S.k().scale(1/o).multiplyRight(t).translate(r).scale(a),projectionMatrix:new S.k(i).scale(o),near:c,far:d}:null}(t);if(!i)return;let[a,r,o]=this.props.direction,{device:n}=this.renderer,s=this.renderer.render({camera:i,directionalLights:[{direction:[-a,-r,-o]}],drawShadowCasters:i=>{this.casterPass.draw(i,t,e,this.emptyShadowProps),i.renderPass.end(),n.submit()}});this.frame={shadow:s,camera:i,viewport:t}}getShaderModuleProps(e,t,i="screen"){let a="screen"===i?this.frame:void 0;return{shadow:a?.shadow??this.emptyShadowProps,deckShadowMap:{caster:0,viewMatrix:a?.camera.viewMatrix,color:this.props.shadowColor??[0,0,0,.6],...en(a?.viewport)}}}cleanup({deck:e}){this.renderer?.destroy(),this.fallbackRenderer?.destroy(),this.renderer=this.fallbackRenderer=void 0,this.casterPass=void 0,this.emptyShadowProps=void 0,this.frame=void 0,e._removeDefaultShaderPlugin(ea)}}class eo extends et.A{constructor(){super(...arguments),this.rasterParameters={}}draw(e,t,i,a){this.rasterParameters=e.rasterParameters,this._drawIntoPass(e.renderPass,t,{...i,pass:"shadow",target:e.framebuffer,effects:void 0,shaderModuleProps:{shadow:a,deckShadowMap:{caster:1,matrix:e.viewProjectionMatrix,...en(t)}}})}shouldDrawLayer(e){return!1!==e.props.shadowEnabled&&e.props.operation.includes("draw")}getLayerParameters(e){return{...e.props.parameters,...this.rasterParameters,blend:!1,cullMode:"none"}}}function en(e){return{commonOrigin:e?.center??[0,0,0],unitsPerMeter:e?.getDistanceScales().unitsPerMeter[2]??1}}var es=i(57904),el=i(92189),ec=i(57716),ed=i(45186),eh=i(35204),ep=i(6903),eu=i(66260),em=i(59452),ef=i(43360),eg=i(47345),ew=i(65591),ex=i(28193),eS=i(21378),ev=i(95896),eb=i(82678),eP=i(46487),eC=i(19754),ey=i(84175),eM=i(87238),e_=i(78168),ek=i(58373),eL=i(12041),eD=i(45800),ez=i(4856),eI=i(75842),ej=i(53374),eA=i(23221),eF=i(94717),eT=i(97564),eV=i(62517),eR=i(88329),eB=i(74866),eN=i(27698),eU=i(54024),eE=i(18742),eW=i(35560),eO=i(78715),eq=i(70053),eG=i(39536),eZ=i(3459),e$=i(24067),eH=i(53439),eJ=i(25667),eX=i(44941),eY=i(38055),eK=i(97506),eQ=i(10062),e0=i(7914),e1=i(82417),e2=i(66540),e3=i(12294),e4=i(65640),e5=i(58532),e8=i(66347),e6=i(88599),e9=i(63908),e7=i(1339),te=i(73499),tt=i(42979),ti=i(60275);let ta=512/40075016.6855;class tr extends eg.A{constructor(e){let t,{crs:i,center:a=[0,0,0],pitch:r=0,bearing:o=0,zoom:n=0}=e,s=[i.xUnit,i.yUnit,i.zUnit].map(e=>e.metersPerUnit);if(!s.every(e=>"number"==typeof e&&Number.isFinite(e)&&e>0))throw Error("CustomProjectionViewport requires linear CRS axes");let l=s.map(e=>e*ta),c=i.converter.WGS84,d=[a[0],a[1],0],h=tn(i,[(t=c.from(c.normalize(d)))[0],t[1],t[2]??0],l)||[ta,ta,ta],p=e.height||1,u=e.width||1,m=(0,tt.Os)(1.5),{top:f=0,bottom:g=0}=e.padding||{},w=[0,Math.max(0,Math.min(p,(f+p-g)/2))-p/2];super({...e,crs:i,width:u,height:p,modelMatrix:null,position:d,distanceScales:{unitsPerWorldUnit:l,unitsPerMeter:h},zoom:n,fovy:m,viewMatrix:(0,tt.rY)({height:p,pitch:r,bearing:o,scale:2**n,altitude:1.5}),...(0,tt.om)({width:u,height:p,pitch:r,scale:2**n,fovy:m,offset:w,nearZMultiplier:.1,farZMultiplier:1.01})}),this.crs=i,this.pitch=r,this.bearing=o,this.isGeospatial=!0,this.signature=JSON.stringify([i.signature,this.resolution]),this.sizeScaleSignature=JSON.stringify([i.signature,i.renderingBounds]);let[[x,S],[v,b]]=i.renderingBounds,P=[x,S,v,b].every(Number.isFinite)&&v>x&&b>S,C=512/(v-x),y=512/(b-S);this.sizeScaleTransform=P?[C,y,-x*C,-S*y]:[0,0,-1,-1]}get projectionSignature(){return this.signature}get projectionMode(){return ti.K.CUSTOM_GEOSPATIAL}getSizeScaleData(e=64){let[[t,i],[a,r]]=this.crs.renderingBounds,o=new Float32Array(e*e*4);if(![t,i,a,r].every(Number.isFinite))return o;for(let n=0;n<e;n++)for(let s=0;s<e;s++){let l=[t+(s+.5)/e*(a-t),i+(n+.5)/e*(r-i),0],c=tn(this.crs,l,this.distanceScales.unitsPerWorldUnit);if(!c)continue;let d=Math.fround(c[2]/this.distanceScales.unitsPerWorldUnit[0]),h=c[2]/this.distanceScales.unitsPerWorldUnit[2];o.set([d,0,0,h],(n*e+s)*4)}let n=512/e,s=(t,i)=>t>=0&&t<e&&i>=0&&i<e?o[(i*e+t)*4]:0,l=(e,t,i,a)=>{let r=s(e,t),o=s(e-i,t-a),l=s(e+i,t+a);if(o>0&&l>0)return(l-o)/(2*n);if(l>0){let o=s(e+2*i,t+2*a);return o>0?(-3*r+4*l-o)/(2*n):(l-r)/n}if(o>0){let l=s(e-2*i,t-2*a);return l>0?(3*r-4*o+l)/(2*n):(r-o)/n}return 0};for(let t=0;t<e;t++)for(let i=0;i<e;i++){let a=(t*e+i)*4;o[a]>0&&(o[a+1]=l(i,t,1,0),o[a+2]=l(i,t,0,1))}let c=o.slice();for(let t=0;t<e;t++)for(let i=0;i<e;i++){let a=(t*e+i)*4;if(o[a]>0)continue;let r=1/0;for(let l=-1;l<=1;l++)for(let d=-1;d<=1;d++){let h=d*d+l*l;if(h>=r||0>=s(i+d,t+l))continue;let p=((t+l)*e+i+d)*4,u=Math.fround(o[p]-n*(d*o[p+1]+l*o[p+2]));u>0&&Number.isFinite(u)&&(r=h,c.set([u,o[p+1],o[p+2],o[p+3]*u/o[p]],a))}}return c}projectFlat(e){return[e[0]*this.distanceScales.unitsPerWorldUnit[0],e[1]*this.distanceScales.unitsPerWorldUnit[1]]}unprojectFlat(e){return[e[0]/this.distanceScales.unitsPerWorldUnit[0],e[1]/this.distanceScales.unitsPerWorldUnit[1]]}unproject(e,t={}){let{targetZ:i}=t,a=super.unproject(e,{...t,targetZ:void 0===i?void 0:i/this.crs.zUnit.metersPerUnit});return!Number.isFinite(e[2])&&Number.isFinite(i)&&(a[2]=i),a}projectPosition(e,t={}){if(t.sourceCrs)return this._projectPositionFromCRS(e,t.sourceCrs);let i=this.crs.converter.WGS84,a=i.from(i.normalize(e)),r=this.distanceScales.unitsPerWorldUnit;return[a[0]*r[0],a[1]*r[1],(a[2]??0)*r[2]]}unprojectPosition(e){try{let t=this.crs.converter.WGS84.to(e.slice(0,3).map((e,t)=>e/this.distanceScales.unitsPerWorldUnit[t])),i=[t[0],t[1],t[2]??0];return i.every(Number.isFinite)?i:[NaN,NaN,NaN]}catch{return[NaN,NaN,NaN]}}getDistanceScales(e){if(!e)return this.distanceScales;let t=tn(this.crs,e,this.distanceScales.unitsPerWorldUnit);return t?{...this.distanceScales,unitsPerMeter:t,metersPerUnit:t.map(e=>1/e)}:this.distanceScales}panByPosition(e,t){let i=(0,tt.xJ)(t,this.pixelUnprojectionMatrix,0),a=this.projectPosition(e),r=this.unprojectPosition([this.center[0]+a[0]-i[0],this.center[1]+a[1]-i[1],0]),o=r.every(Number.isFinite)?r:this.position;return{center:[o[0],o[1],0]}}}tr.displayName="CustomProjectionViewport";let to=tr;function tn(e,t,i){let a=e.getRenderingScale(t);return a?a.map((e,t)=>i[t]/e):null}var ts=i(60676);class tl extends ts.A{constructor(e){let{width:t,height:i,pitch:a=0,bearing:r=0,center:o=[0,0,0],zoom:n=0,minPitch:s=0,maxPitch:l=85,minZoom:c=-1/0,maxZoom:d=1/0,maxBounds:h=null,maxBoundsPadding:p=null,startPanPosition:u,startRotatePos:m,startPitch:f,startBearing:g,startZoomPosition:w,startZoom:x}=e;super({width:t,height:i,pitch:a,bearing:r,center:o,zoom:n,minPitch:s,maxPitch:l,minZoom:c,maxZoom:d,maxBounds:h,maxBoundsPadding:p},{startPanPosition:u,startRotatePos:m,startPitch:f,startBearing:g,startZoomPosition:w,startZoom:x},e.makeViewport)}panStart({pos:e}){return this._getUpdatedState({startPanPosition:this._unproject(e)})}pan({pos:e,startPos:t}){let i=this.getState().startPanPosition||this._unproject(t);if(!i)return this;let a=this.makeViewport(this.getViewportProps()),r=this._panByPosition(a,i,e);return this._getUpdatedState(r)}panEnd(){return this._getUpdatedState({startPanPosition:void 0})}rotateStart({pos:e}){return this._getUpdatedState({startRotatePos:e,startPitch:this.getViewportProps().pitch,startBearing:this.getViewportProps().bearing})}rotate({pos:e,deltaAngleX:t=0,deltaAngleY:i=0}){let a,{startRotatePos:r,startPitch:o,startBearing:n}=this.getState();return r&&void 0!==o&&void 0!==n?(a=e?this._getNewRotation(e,r,o,n):{pitch:o+i,bearing:n+t},this._getUpdatedState(a)):this}rotateEnd(){return this._getUpdatedState({startRotatePos:void 0,startPitch:void 0,startBearing:void 0})}shortestPathFrom(e){let t=e.getViewportProps(),i={...this.getViewportProps()},{bearing:a}=i;return Math.abs(a-t.bearing)>180&&(i.bearing=a<0?a+360:a-360),i}zoomStart({pos:e}){return this._getUpdatedState({startZoomPosition:this._unproject(e),startZoom:this.getViewportProps().zoom})}zoom({pos:e,startPos:t,scale:i}){let{startZoom:a,startZoomPosition:r}=this.getState();if(r||(a=this.getViewportProps().zoom,r=this._unproject(t||e)),!r)return this;let o=this._calculateNewZoom({scale:i,startZoom:a}),n=this.makeViewport({...this.getViewportProps(),zoom:o});return this._getUpdatedState({zoom:o,...this._panByPosition(n,r,e)})}zoomEnd(){return this._getUpdatedState({startZoomPosition:void 0,startZoom:void 0})}zoomIn(e=2){return this._getUpdatedState({zoom:this._calculateNewZoom({scale:e})})}zoomOut(e=2){return this._getUpdatedState({zoom:this._calculateNewZoom({scale:1/e})})}moveLeft(e=100){return this._panFromCenter([e,0])}moveRight(e=100){return this._panFromCenter([-e,0])}moveUp(e=100){return this._panFromCenter([0,e])}moveDown(e=100){return this._panFromCenter([0,-e])}rotateLeft(e=15){return this._getUpdatedState({bearing:this.getViewportProps().bearing-e})}rotateRight(e=15){return this._getUpdatedState({bearing:this.getViewportProps().bearing+e})}rotateUp(e=10){return this._getUpdatedState({pitch:this.getViewportProps().pitch+e})}rotateDown(e=10){return this._getUpdatedState({pitch:this.getViewportProps().pitch-e})}_unproject(e){if(!e)return;let t=this.makeViewport(this.getViewportProps()),i=(0,tt.xJ)(e,t.pixelUnprojectionMatrix,0);return i.every(Number.isFinite)?i:void 0}_panByPosition(e,t,i){let a=(0,tt.xJ)(i,e.pixelUnprojectionMatrix,0),r=e.unprojectPosition([e.center[0]+t[0]-a[0],e.center[1]+t[1]-a[1],0]);return{center:r.every(Number.isFinite)?[r[0],r[1],0]:this.getViewportProps().center}}_calculateNewZoom({scale:e,startZoom:t}){void 0===t&&(t=this.getViewportProps().zoom);let i=t+Math.log2(e);return this._constrainZoom(i)}_panFromCenter(e){let{width:t,height:i}=this.getViewportProps();return this.pan({startPos:[t/2,i/2],pos:[t/2+e[0],i/2+e[1]]})}_getUpdatedState(e){return new tl({makeViewport:this.makeViewport,...this.getViewportProps(),...this.getState(),...e})}applyConstraints(e){e.minPitch=(0,v.qE)(e.minPitch,0,85),e.maxPitch=(0,v.qE)(e.maxPitch,e.minPitch,85),e.pitch=(0,v.qE)(e.pitch,e.minPitch,e.maxPitch),e.bearing=(0,eJ.zi)(e.bearing+180,360)-180;let t=this._projectMaxBounds(e);if(e.zoom=this._constrainZoom(e.zoom,e,t),e.center=[e.center[0],e.center[1],0],t){let i=(0,e5.CI)(e.width,e.height,e.maxBoundsPadding),a=this.makeViewport({...e,pitch:0,bearing:0}),r=a.center.slice(),[o,n]=(0,tt.VJ)(r,a.pixelProjectionMatrix),s={left:o-i.x,right:i.x+i.width-o,top:n-i.y,bottom:i.y+i.height-n},l=2**e.zoom;if(i.width>=0&&(r[0]=(0,v.qE)(r[0],t[0][0]+s.left/l,t[1][0]-s.right/l)),i.height>=0&&(r[1]=(0,v.qE)(r[1],t[0][1]+s.bottom/l,t[1][1]-s.top/l)),r[0]!==a.center[0]||r[1]!==a.center[1]){let t=a.unprojectPosition(r);t.every(Number.isFinite)&&(e.center=[t[0],t[1],0])}}return e}_constrainZoom(e,t=this.getViewportProps(),i=this._projectMaxBounds(t)){let{maxZoom:a}=t,{minZoom:r}=t;if(i&&t.width>0&&t.height>0){let e=(0,e5.CI)(t.width,t.height,t.maxBoundsPadding),o=i[1][0]-i[0][0],n=i[1][1]-i[0][1];e.width>0&&Number.isFinite(o)&&o>0&&(r=Math.max(r,Math.log2(e.width/o))),e.height>0&&Number.isFinite(n)&&n>0&&(r=Math.max(r,Math.log2(e.height/n))),r=Math.min(r,a)}return(0,v.qE)(e,r,a)}_projectMaxBounds(e){if(!e.maxBounds)return null;let t=this.makeViewport(e),[[i,a],[r,o]]=e.maxBounds,n=[[1/0,1/0],[-1/0,-1/0]];for(let e=0;e<=32;e++){let s=i+(r-i)*e/32,l=a+(o-a)*e/32;for(let e of[[s,a,0],[s,o,0],[i,l,0],[r,l,0]]){let i=t.projectPosition(e);if(Number.isFinite(i[0])&&Number.isFinite(i[1]))for(let e=0;e<2;e++)n[0][e]=Math.min(n[0][e],i[e]),n[1][e]=Math.max(n[1][e],i[e])}}return Number.isFinite(n[0][0])?n:null}_getNewRotation(e,t,i,a){let r=e[0]-t[0],o=e[1]-t[1],n=e[1],s=t[1],{width:l,height:c}=this.getViewportProps(),d=0;o>0?Math.abs(c-s)>5&&(d=o/(s-c)*1.2):o<0&&s>5&&(d=1-n/s),d=(0,v.qE)(d,-1,1);let{minPitch:h,maxPitch:p}=this.getViewportProps(),u=i;return d>0?u=i+d*(p-i):d<0&&(u=i-d*(h-i)),{pitch:u,bearing:a+r/l*180}}}class tc extends eF.A{constructor(){super(...arguments),this.ControllerState=tl,this.transition={transitionDuration:300,transitionInterpolator:new eq.A(["center","zoom","pitch","bearing"])},this.dragMode="pan"}}var td=function(e,t,i,a){if("a"===i&&!a)throw TypeError("Private accessor was defined without a getter");if("function"==typeof t?e!==t||!a:!t.has(e))throw TypeError("Cannot read private member from an object whose class did not declare it");return"m"===i?a:"a"===i?a.call(e):a?a.value:t.get(e)},th=function(e,t,i,a,r){if("m"===a)throw TypeError("Private method is not writable");if("a"===a&&!r)throw TypeError("Private accessor was defined without a setter");if("function"==typeof t?e!==t||!r:!t.has(e))throw TypeError("Cannot write private member to an object whose class did not declare it");return"a"===a?r.call(e,i):r?r.value=i:t.set(e,i),i};class tp extends eL.A{constructor(e){super(e),a.set(this,void 0),r.set(this,void 0)}equals(e){if(this===e)return!0;if(this.constructor!==e.constructor)return!1;let{crs:t,...i}={...this.props,id:this.id},{crs:a,...r}={...e.props,id:e.id};return(0,e0.b)(t,a,-1)&&(0,e0.b)(i,r,2)}initialize(){if(td(this,a,"f"))return;if(td(this,r,"f"))return td(this,r,"f");let e=(0,te.rs)(this.props.crs),t=e=>{if(!e||"projected"!==e.coordinateFrame)throw Error("CustomProjectionView requires a projected CRS");th(this,a,e,"f")};if(e instanceof Promise)return th(this,r,e.then(t),"f"),td(this,r,"f");t(e)}getViewportType(){return to}get ControllerType(){return tc}makeViewport(e){let t=this.filterViewState(e.viewState),i=this.getDimensions(e);if(!i.width||!i.height||!td(this,a,"f"))return null;let{crs:r,...o}=this.props;return new to({...t,...o,id:this.id,...i,crs:td(this,a,"f"),padding:i.padding})}}a=new WeakMap,r=new WeakMap,tp.displayName="CustomProjectionView";let tu=tp;var tm=i(60608),tf=i(67645),tg=i(3984),tw=i(91349),tx=i(77516)},18742(e,t,i){i.d(t,{A:()=>o});var a=i(7914);class r{static get componentName(){return Object.prototype.hasOwnProperty.call(this,"extensionName")?this.extensionName:""}constructor(e){e&&(this.opts=e)}equals(e){return this===e||this.constructor===e.constructor&&(0,a.b)(this.opts,e.opts,1)}getShaders(e){return null}getAggregationShaderProps(e,t){}getSubLayerProps(e){let{defaultProps:t}=e.constructor,i={updateTriggers:{}};for(let e in t)if(e in this.props){let a=t[e],r=this.props[e];i[e]=r,a&&"accessor"===a.type&&(i.updateTriggers[e]=this.props.updateTriggers[e],"function"==typeof r&&(i[e]=this.getSubLayerAccessor(r)))}return i}initializeState(e,t){}updateState(e,t){}onNeedsRedraw(e){}getNeedsPickingBuffer(e){return!1}draw(e,t){}finalizeState(e,t){}}r.defaultProps={},r.extensionName="LayerExtension";let o=r},39536(e,t,i){i.d(t,{A:()=>u});var a=i(78715),r=i(54901),o=i(69669),n=i(42979),s=i(83588);let l=["longitude","latitude","zoom"],c={curve:1.414,speed:1.2};function d(e,t,i){let a=(i=Object.assign({},c,i)).curve,r=e.zoom,o=[e.longitude,e.latitude],l=(0,n.XM)(r),d=t.zoom,h=[t.longitude,t.latitude],p=(0,n.XM)(d-r),u=(0,n.Gw)(o),m=(0,n.Gw)(h),f=s.jb([],m,u),g=Math.max(e.width,e.height),w=g/p,x=s.Bw(f)*l,S=Math.max(x,.01),v=a*a,b=(w*w-g*g+v*v*S*S)/(2*g*v*S),P=(w*w-g*g-v*v*S*S)/(2*w*v*S),C=Math.log(Math.sqrt(b*b+1)-b),y=Math.log(Math.sqrt(P*P+1)-P);return{startZoom:r,startCenterXY:u,uDelta:f,w0:g,u1:x,S:(y-C)/a,rho:a,rho2:v,r0:C,r1:y}}let h={bearing:0,pitch:0,position:[0,0,0]},p={speed:1.2,curve:1.414};class u extends a.A{constructor(e={}){super({compare:["longitude","latitude","zoom","bearing","pitch","position"],extract:["width","height","longitude","latitude","zoom","bearing","pitch","position"],required:["width","height","latitude","longitude","zoom"]}),this.opts={...p,...e}}interpolateProps(e,t,i){let a=function(e,t,i,a){let{startZoom:r,startCenterXY:c,uDelta:h,w0:p,u1:u,S:m,rho:f,rho2:g,r0:w}=d(e,t,a);if(u<.01){let a={longitude:0,latitude:0,zoom:0};for(let r of l){let n=e[r],s=t[r];a[r]=(0,o.Cc)(n,s,i)}return a}let x=i*m,S=Math.cosh(w)/Math.cosh(w+f*x),v=p*((Math.cosh(w)*Math.tanh(w+f*x)-Math.sinh(w))/g)/u,b=r+(0,n.J9)(1/S),P=s.hs([],h,v);s.WQ(P,P,c);let C=(0,n.iV)(P);return{longitude:C[0],latitude:C[1],zoom:b}}(e,t,i,this.opts);for(let o in h)a[o]=(0,r.Cc)(e[o]||h[o],t[o]||h[o],i);return a}getDuration(e,t){let{transitionDuration:i}=t;return"auto"===i&&(i=function(e,t,i){let a,r={...c,...i},{screenSpeed:o,speed:n,maxDuration:s}=r,{S:l,rho:h}=d(e,t,r),p=1e3*l;return a=Number.isFinite(o)?p/(o/h):p/n,Number.isFinite(s)&&a>s?0:a}(e,t,this.opts)),i}}},78168(e,t,i){i.d(t,{w:()=>s});var a=i(89907),r=i(25261),o=i(96489),n=i(63484);let s={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[r.x,a.$n],source:o.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:e=>({...s.defaultUniforms,...e})}}}]);
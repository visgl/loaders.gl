"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["4414"],{654024(e,t,i){i.d(t,{A:()=>d});var r=i(331609),o=i(794717),a=i(460676),n=i(558532),s=i(570053);function l({zoom:e=0,zoomX:t,zoomY:i}){return{zoomX:t=t??(Array.isArray(e)?e[0]:e),zoomY:i=i??(Array.isArray(e)?e[1]:e)}}class c extends a.A{constructor(e){let{width:t,height:i,target:r=[0,0,0],zoom:o=0,zoomAxis:n="all",minZoom:s=-1/0,maxZoom:c=1/0,minZoomX:d=s,maxZoomX:h=c,minZoomY:p=s,maxZoomY:u=c,maxBounds:m=null,maxBoundsPadding:f=null,rubberBand:g=!1,startPanPosition:w,startZoomPosition:x,startZoom:S}=e,{[a.y]:v}=e,{zoomX:P,zoomY:b}=l(e);super({width:t,height:i,target:r,zoom:o,zoomX:P,zoomY:b,zoomAxis:n,minZoomX:d,maxZoomX:h,minZoomY:p,maxZoomY:u,maxBounds:m,maxBoundsPadding:f,rubberBand:g,...{[a.y]:v}},{startPanPosition:w,startZoomPosition:x,startZoom:S},e.makeViewport,e.constraintContext)}panStart({pos:e},t){return this._getUpdatedState({startPanPosition:this._unproject(e)},t)}pan({pos:e,startPosition:t},i){let r=this.getState().startPanPosition||t;if(!r)return this;let o=this.makeViewport(this.getViewportProps()).panByPosition(r,e);return this._getUpdatedState(o,i)}panEnd(e){return this._getUpdatedState({startPanPosition:null},e)}rotateStart(){return this}rotate(){return this}rotateEnd(){return this}shortestPathFrom(e){return e.getViewportProps(),{...this.getViewportProps()}}zoomStart({pos:e},t){let{zoomX:i,zoomY:r}=this.getViewportProps();return this._getUpdatedState({startZoomPosition:this._unproject(e),startZoom:[i,r]},t)}zoom({pos:e,startPos:t,scale:i},r){let{startZoom:o,startZoomPosition:n}=this.getState();if(!n){let{zoomX:i,zoomY:r}=this.getViewportProps();o=[i,r],n=this._unproject(t||e)}if(!n)return this;let s=this._calculateNewZoom({scale:i,startZoom:o});return this._getUpdatedState({...s,[a.y]:{position:n,screenPosition:e}},r)}zoomEnd(e){return this._getUpdatedState({startZoomPosition:null,startZoom:null},e)}zoomIn(e=2,t){return this._getUpdatedState(this._calculateNewZoom({scale:e}),t)}zoomOut(e=2,t){return this._getUpdatedState(this._calculateNewZoom({scale:1/e}),t)}moveLeft(e=50,t){return this._panFromCenter([-e,0],t)}moveRight(e=50,t){return this._panFromCenter([e,0],t)}moveUp(e=50,t){return this._panFromCenter([0,-e],t)}moveDown(e=50,t){return this._panFromCenter([0,e],t)}rotateLeft(e=15){return this}rotateRight(e=15){return this}rotateUp(e=10){return this}rotateDown(e=10){return this}_project(e){return this.makeViewport(this.getViewportProps()).project(e)}_unproject(e){let[t,i]=this.makeViewport(this.getViewportProps()).unproject(e);return[t,i]}_calculateNewZoom({scale:e,startZoom:t}){let{zoomX:i,zoomY:r,zoomAxis:o}=this.getViewportProps();void 0===t&&(t=[i,r]);let a=Math.log2(e),[n,s]=t;switch(o){case"X":n+=a;break;case"Y":s+=a;break;default:n+=a,s+=a}return{zoomX:n,zoomY:s}}_panFromCenter(e,t){let{target:i}=this.getViewportProps(),r=this._project(i);return this.pan({startPosition:i,pos:[r[0]+e[0],r[1]+e[1]]},t)}_getUpdatedState(e,t){return new this.constructor({makeViewport:this.makeViewport,...this.getViewportProps(),...this.getState(),...e,constraintContext:t})}applyConstraints(e,t){let i=e[a.y];delete e[a.y];let o=l(e),s=this._constrainZoom(o,e),c=e.rubberBand&&t?.mode==="elastic",{zoomX:d,zoomY:h}=t?.mode==="preserve"?o:c?{zoomX:(0,n.GT)(o.zoomX,s.zoomX,1),zoomY:(0,n.GT)(o.zoomY,s.zoomY,1)}:s;if(e.zoomX=d,e.zoomY=h,i){let t=this.makeViewport({...e,zoomX:d,zoomY:h});Object.assign(e,t.panByPosition(i.position,i.screenPosition))}e.zoom=Array.isArray(e.zoom)||e.zoomX!==e.zoomY?[e.zoomX,e.zoomY]:e.zoomX;let{maxBounds:p,rubberBand:u,target:m}=e;if(p){let i=(0,n.CI)(e.width,e.height,e.maxBoundsPadding),o=this.makeViewport(e),a=(0,n.jo)(o,m,i),s=o.project(m),l=[0,1].map(e=>{let t=m.slice();t[e]+=1;let i=o.project(t)[e]-s[e];return Number.isFinite(i)?i:2**(0===e?d:h)*(0===e?1:-1)}),f=l.map((e,t)=>{let i=0===t?a.left:a.top,r=0===t?a.right:a.bottom,o=Math.abs(e);return e>=0?[i/o,r/o]:[r/o,i/o]}),g=m.slice(),w=[i.width,i.height];for(let[e,[o,a]]of f.entries()){if(w[e]<0)continue;let{minimum:s,maximum:d,midpoint:h,settledTarget:f}=function(e,t,i,o,a){let n=e[0][t]+i,s=e[1][t]-o,l=(n+s)/2;return{minimum:n,maximum:s,midpoint:l,settledTarget:Number.isFinite(i)&&Number.isFinite(o)&&n<=s?(0,r.qE)(a,n,s):l}}(p,e,o,a,m[e]);if(t?.mode!=="preserve"&&u&&(!Number.isFinite(o)||!Number.isFinite(a))){g[e]=h;continue}let x=u?f:(0,r.qE)(m[e],s,d);g[e]=t?.mode==="preserve"?m[e]:c?(0,n.GT)(m[e],x,(0===e?i.width:i.height)/2/Math.abs(l[e])):x}(g[0]!==m[0]||g[1]!==m[1])&&(e.target=g)}return e}_constrainZoom({zoomX:e,zoomY:t},i){i||(i=this.getViewportProps());let{zoomAxis:o,maxZoomX:a,maxZoomY:s,maxBounds:l}=i,{minZoomX:c,minZoomY:d}=i;if(null!==l&&i.width>0&&i.height>0){let e=(0,n.CI)(i.width,i.height,i.maxBoundsPadding),t=l[0],r=l[1],o=r[0]-t[0],h=r[1]-t[1];e.width>0&&Number.isFinite(o)&&o>0&&(c=Math.max(c,Math.log2(e.width/o)))>a&&(c=a),e.height>0&&Number.isFinite(h)&&h>0&&(d=Math.max(d,Math.log2(e.height/h)))>s&&(d=s)}switch(o){case"X":e=(0,r.qE)(e,c,a);break;case"Y":t=(0,r.qE)(t,d,s);break;default:let h=Math.min(a-e,s-t,0);0===h&&(h=Math.max(c-e,d-t,0)),0!==h&&(e+=h,t+=h)}return{zoomX:e,zoomY:t}}}class d extends o.A{constructor(){super(...arguments),this.ControllerState=c,this.transition={transitionDuration:300,transitionInterpolator:new s.A(["target","zoomX","zoomY"])},this.dragMode="pan"}setProps(e){Object.assign(e,l(e)),super.setProps(e)}_onMultiPanStart(e){return"pan"===this.multiTouchDrag&&super._onMultiPanStart(e)}_onPanRotate(){return!1}}},462517(e,t,i){i.d(t,{A:()=>o});var r=i(297564);class o extends r.A{constructor(){super(...arguments),this._terrainAltitude=void 0,this._terrainAltitudeTarget=void 0,this._pickFrameId=null,this._lastPickTime=0}setProps(e){if(super.setProps({rotationPivot:"3d",...e}),null===this._pickFrameId){let e=()=>{let t=Date.now();if(t-this._lastPickTime>500&&!this.isDragging()&&(this._lastPickTime=t,this._pickTerrainCenterAltitude(),void 0===this._terrainAltitude&&void 0!==this._terrainAltitudeTarget)){this._terrainAltitude=this._terrainAltitudeTarget;let e=new this.ControllerState({makeViewport:this.makeViewport,...this.props,...this.state}),t=this._rebaseViewport(this._terrainAltitudeTarget,e);if(t){let e=new this.ControllerState({makeViewport:this.makeViewport,...this.props,...this.state,...t});super.updateViewport(e)}}this._pickFrameId=requestAnimationFrame(e)};this._pickFrameId=requestAnimationFrame(e)}}finalize(){null!==this._pickFrameId&&(cancelAnimationFrame(this._pickFrameId),this._pickFrameId=null),super.finalize()}updateViewport(e,t=null,i={}){if(void 0===this._terrainAltitude)return void super.updateViewport(e,t,i);this._terrainAltitude+=(this._terrainAltitudeTarget-this._terrainAltitude)*.05;let r=e.getViewportProps().position||[0,0,0];t={...t,position:[r[0],r[1],this._terrainAltitude]},super.updateViewport(e,t,i)}_pickTerrainCenterAltitude(){if(!this.pickPosition)return;let{x:e,y:t,width:i,height:r}=this.props,o=this.pickPosition(e+i/2,t+r/2);o?.coordinate&&o.coordinate.length>=3&&(this._terrainAltitudeTarget=o.coordinate[2])}_rebaseViewport(e,t){let i=t.getViewportProps(),r=this.makeViewport({...i,position:[0,0,0]}),o=r.cameraPosition,a=e*r.distanceScales.unitsPerMeter[2],n=o[2],s=n-a;if(s<=0)return null;let l=Math.log2(n/s),c=i.zoom+l,d=this.makeViewport({...i,zoom:c,position:[0,0,e]}),{width:h,height:p}=i,u=[h/2,p/2],m=r.unproject(u,{targetZ:e});return m&&"panByPosition3D"in d&&"function"==typeof d.panByPosition3D?{position:[0,0,e],zoom:c,...d.panByPosition3D(m,u)}:null}}},970445(e,t,i){i.r(t),i.d(t,{_applyStyles:()=>e5.Z,Widget:()=>e6.x,_CustomProjectionController:()=>th,_pathShaderWGSL:()=>tx.TX,TerrainController:()=>eB.A,_ComponentState:()=>te.A,OPERATION:()=>s.qR,_flatten:()=>eK.B,log:()=>eX.A,_memoize:()=>e2.A,LightingEffect:()=>l.A,createIterable:()=>e$.X,fp64LowPart:()=>eH.qk,MapView:()=>eD.A,OrbitView:()=>eA.A,FirstPersonController:()=>eN.A,GlobeViewport:()=>eS.Ay,Tesselator:()=>eJ.A,_LayersPass:()=>ei.A,_SunLight:()=>w,_mergeShaders:()=>e3.n,picking:()=>eC.Ay,color:()=>ey.A,GlobeView:()=>eF.A,MapController:()=>eT.A,GlobeController:()=>eR.A,AttributeManager:()=>eu.A,Attribute:()=>ep.A,FirstPersonView:()=>ej.A,OrthographicView:()=>eI.A,project:()=>er.A,_fillArray:()=>eK.R,PostProcessEffect:()=>el.A,TRANSITION_EVENTS:()=>eO.w,TransitionInterpolator:()=>eq.A,_GlobeViewport:()=>eS.Ay,_LayerColumns:()=>tg.h,_PickLayersPass:()=>ec.A,ShadowMapEffect:()=>ea,_CameraLight:()=>u,assert:()=>eY.A,_GlobeController:()=>eR.A,_count:()=>e0.U,_GlobeView:()=>eF.A,OrbitController:()=>eU.A,FirstPersonViewport:()=>eb.A,_removeStyles:()=>e5.h,UNIT:()=>s.p5,CompositeLayer:()=>ef.A,LinearInterpolator:()=>eG.A,DirectionalLight:()=>d.Z,_compareProps:()=>e4.Me,_packNormalizedColor:()=>eQ.I,Deck:()=>ed.A,Viewport:()=>ew.A,Layer:()=>em.A,_GPUVectorModel:()=>e9.A,_pathShaderPlugin:()=>tx.Cq,getShaderAssembler:()=>n.cN,pickingPlugin:()=>eC.lT,shadowPlugin:()=>eL.a,_Component:()=>e7.A,_makePathShaderWGSL:()=>tx.AH,FlyToInterpolator:()=>eZ.A,_isArrowVector:()=>tv.r,LayerExtension:()=>eW.A,_pathUniforms:()=>tS.B,project32:()=>eM.A,Controller:()=>eV.A,OrthographicViewport:()=>eP.A,PointLight:()=>h.H,_CustomProjectionView:()=>tf,OrthographicController:()=>eE.A,AmbientLight:()=>c.$,OrbitViewport:()=>ev.A,_getMaxBoundsRect:()=>e8.CI,gouraudMaterial:()=>e_.J,shadow:()=>eL.A,phongMaterial:()=>ek.w,_CustomProjectionViewport:()=>tn,DeckRenderer:()=>eg.A,_resolveColumns:()=>tw.S,_deepEqual:()=>e1.b,WebMercatorViewport:()=>ex.A,LayerManager:()=>eh.A,View:()=>ez.A,VERSION:()=>a.x});var r,o,a=i(145970),n=i(888976),s=i(609350),l=i(858816),c=i(53302),d=i(137906),h=i(512348),p=i(974334);class u extends h.H{getProjectedLight({layer:e}){let{projectedLight:t}=this,i=e.context.viewport,{coordinateSystem:r,coordinateOrigin:o,modelMatrix:a}=e.props,{cameraPosition:n}=(0,p.aY)({viewport:i,modelMatrix:a,coordinateSystem:r,coordinateOrigin:o});return t.color=this.color,t.intensity=this.intensity,t.position=n,t}}let m=Math.PI/180,f=23.4397*m;function g(e,t,i){var r,o,a,n,s,l,c;let d,h,p,u,{azimuth:g,altitude:w}=(d=m*t,p=function(e){var t;let i,r=(t=m*(357.5291+.98560028*e),i=m*(1.9148*Math.sin(t)+.02*Math.sin(2*t)+3e-4*Math.sin(3*t)),t+i+102.9372*m+Math.PI);return{declination:Math.asin(0*Math.cos(f)+Math.sin(f)*Math.sin(r)),rightAscension:Math.atan2(Math.sin(r)*Math.cos(f)-Math.tan(0)*Math.sin(f),Math.cos(r))}}(h=function(e){return("number"==typeof e?e:e.getTime())/864e5-.5+2440588-2451545}(e)),{azimuth:Math.atan2(Math.sin(a=u=(r=h,o=-(m*i),m*(280.147+360.9856235*r)-o-p.rightAscension)),Math.cos(a)*Math.sin(n=d)-Math.tan(p.declination)*Math.cos(n)),altitude:(s=u,Math.asin(Math.sin(l=d)*Math.sin(c=p.declination)+Math.cos(l)*Math.cos(c)*Math.cos(s)))});return[Math.sin(g)*Math.cos(w),Math.cos(g)*Math.cos(w),-Math.sin(w)]}class w extends d.Z{constructor(e){super(e),this.timestamp=e.timestamp}getProjectedLight({layer:e}){let{viewport:t}=e.context;if(t.crs?.coordinateFrame==="geocentric"){let[e,t,i]=g(this.timestamp,0,0);this.direction=[e,-i,t]}else{let{latitude:e,longitude:i}=t;this.direction=g(this.timestamp,e,i)}return this}}var x=i(755861),S=i(749747),v=i(807578);let P=Object.freeze({low:Object.freeze({cascadeCount:3,directionalMapSize:1024,spotMapSize:512,pointMapSize:256,blockerSampleCount:8,filterSampleCount:12,contactScale:.5,contactStepCount:12}),balanced:Object.freeze({cascadeCount:4,directionalMapSize:1536,spotMapSize:1024,pointMapSize:512,blockerSampleCount:16,filterSampleCount:24,contactScale:.75,contactStepCount:24}),cinematic:Object.freeze({cascadeCount:4,directionalMapSize:2048,spotMapSize:2048,pointMapSize:1024,blockerSampleCount:24,filterSampleCount:48,contactScale:1,contactStepCount:40})}),b=[1,0,0,0,0,1,0,0,0,0,.5,0,0,0,.5,1],y=[1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],C={name:"shadow-map",target:"shadowDepth",pass:{clearDepth:1},prepare:(e,{view:t,prepareShadowCasters:i})=>{i?.(t)},draw:(e,{view:t,drawShadowCasters:i})=>{i({...t,renderPass:e})}},M=[{face:"+X",direction:[1,0,0],up:[0,-1,0]},{face:"-X",direction:[-1,0,0],up:[0,-1,0]},{face:"+Y",direction:[0,1,0],up:[0,0,1]},{face:"-Y",direction:[0,-1,0],up:[0,0,-1]},{face:"+Z",direction:[0,0,1],up:[0,-1,0]},{face:"-Z",direction:[0,0,-1],up:[0,-1,0]}],_=0;class k{device;props;inputProps;resources;destroyed=!1;constructor(e,t={}){if("webgpu"!==e.type&&"webgl"!==e.type)throw Error("ShadowMapRenderer requires a WebGPU or WebGL2 device.");this.device=e,this.inputProps={...t},this.props=L(e,this.inputProps),this.resources=z(e,this.props)}setProps(e){var t,i;this.assertNotDestroyed();let r={...this.inputProps,...e},o=L(this.device,r),a=(t=this.props,i=o,t.cascadeCount!==i.cascadeCount||t.directionalLightCapacity!==i.directionalLightCapacity||t.spotLightCapacity!==i.spotLightCapacity||t.pointLightCapacity!==i.pointLightCapacity||t.directionalMapSize!==i.directionalMapSize||t.spotMapSize!==i.spotMapSize||t.pointMapSize!==i.pointMapSize);if(this.inputProps=r,this.props=o,!a)return;let n=this.resources;this.resources=z(this.device,o),A(n)}render(e){this.assertNotDestroyed(),function(e){if(!(e.near>0&&e.far>e.near))throw Error("ShadowCamera requires 0 < near < far.")}(e.camera);let t=e.directionalLights||[],i=e.spotLights||[],r=e.pointLights||[];R("directional",t.length,this.props.directionalLightCapacity),R("spot",i.length,this.props.spotLightCapacity),R("point",r.length,this.props.pointLightCapacity);let o=[],a=t.map(t=>{var i,r;let o;return i=t,r=e.camera,o=H(i.shadowDistance??r.far,r.near,r.far),{direction:q(i.direction),shadowDistance:o,casterDistance:i.casterDistance??o,sourceAngularRadius:i.sourceAngularRadius??.00465,cascadeSplitLambda:i.cascadeSplitLambda??.5,cascadeBlendFraction:i.cascadeBlendFraction??.1,farFadeFraction:i.farFadeFraction??.1,normalBias:i.normalBias??.04,depthBias:i.depthBias??2,depthBiasSlopeScale:i.depthBiasSlopeScale??2,strength:H(i.strength??1,0,1)}}),n=a.map((t,i)=>{let r=U(function(e,t,i,r=.5){if(!(e>0&&t>e))throw Error("Cascade split range requires 0 < near < far.");if(!Number.isInteger(i)||i<1||i>4)throw Error("Cascade count must be an integer from 1 to 4.");let o=H(r,0,1),a=[];for(let r=1;r<=i;r++){let n=r/i,s=e*Math.pow(t/e,n),l=e+(t-e)*n;a.push(l*(1-o)+s*o)}return a}(e.camera.near,t.shadowDistance,this.props.cascadeCount,t.cascadeSplitLambda),t.shadowDistance),a=function(e,t,i,r,o){let a=new S.k(e.projectionMatrix).multiplyRight(e.viewMatrix).invert(),n=W(a,"zero-to-one"===e.clipDepth?0:-1),s=W(a,1),l=q(t.direction),c=[],d=e.near;for(let a=0;a<r;a++){let r=i[a],u=(d-e.near)/(e.far-e.near),m=(r-e.near)/(e.far-e.near),f=[];for(let e=0;e<4;e++)f.push($(n[e],s[e],u)),f.push($(n[e],s[e],m));let g=function(e){let t=[0,0,0];for(let i of e)t[0]+=i[0],t[1]+=i[1],t[2]+=i[2];return Z(t,1/e.length)}(f),w=0;for(let e of f){var h,p;w=Math.max(w,(h=g,p=e,Math.hypot(h[0]-p[0],h[1]-p[1],h[2]-p[2])))}let x=2*(w=Math.ceil(16*w)/16)/o,v=Z(l,-1),P=Math.abs(v[1])>.99?[0,0,1]:[0,1,0],y=q(Y(v,P)),C=q(Y(y,v)),M=X(g,y),_=X(g,C),k=G(g,G(Z(y,Math.round(M/x)*x-M),Z(C,Math.round(_/x)*x-_))),L=G(k,Z(l,w+t.casterDistance)),z=new S.k().lookAt({eye:L,center:k,up:C}),D=new S.k(b).multiplyRight(new S.k().ortho({left:-w,right:w,bottom:-w,top:w,near:.01,far:2*w+t.casterDistance}));c.push({camera:{viewMatrix:z,projectionMatrix:D,near:.01,far:2*w+t.casterDistance,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(D).multiplyRight(z)}),d=r}return c}(e.camera,t,r,this.props.cascadeCount,this.props.directionalMapSize);return o.push(...a),a.forEach((r,o)=>{this.renderView({framebuffer:this.resources.directionalFramebuffers[i*this.props.cascadeCount+o],view:r,type:"directional",lightIndex:i,cascadeIndex:o,mapSize:this.props.directionalMapSize,light:t,drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters})}),r}),s=i.map(e=>{var t;let i,r,o,a;return r=Math.abs((i=q((t=I(e)).direction))[1])>.99?[0,0,1]:[0,1,0],o=new S.k().lookAt({eye:t.position,center:G(t.position,i),up:r}),{camera:{viewMatrix:o,projectionMatrix:a=new S.k(b).multiplyRight(new S.k().perspective({fovy:2*t.outerConeAngle,aspect:1,near:t.nearPlane,far:t.range})),near:t.nearPlane,far:t.range,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(a).multiplyRight(o)}});s.forEach((t,r)=>{this.renderView({framebuffer:this.resources.spotFramebuffers[r],view:t,type:"spot",lightIndex:r,mapSize:this.props.spotMapSize,light:I(i[r]),drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters})});let l=r.flatMap(e=>(function(e,t=!1){let i=new S.k(b).multiplyRight(new S.k().perspective({fovy:(0,v.F2)(90),aspect:1,near:e.nearPlane,far:e.range}));return t&&i.multiplyLeft(new S.k().scale([1,-1,1])),M.map(t=>{let r=new S.k().lookAt({eye:e.position,center:G(e.position,t.direction),up:t.up});return{camera:{viewMatrix:r,projectionMatrix:i,near:e.nearPlane,far:e.range,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(i).multiplyRight(r)}})})(F(e),"webgpu"===this.device.type));return r.forEach((t,i)=>{let r=F(t);for(let t=0;t<6;t++){let o=6*i+t;this.renderView({framebuffer:this.resources.pointFramebuffers[o],view:l[o],type:"point",lightIndex:i,pointFace:M[t].face,mapSize:this.props.pointMapSize,light:r,drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters})}}),{quality:this.props.quality,cascadeCount:this.props.cascadeCount,cascadeSplits:n[0]??U([],e.camera.far),directionalCascadeSplits:n,blockerSampleCount:this.props.blockerSampleCount,filterSampleCount:this.props.filterSampleCount,directionalLights:a,spotLights:i.map(I),pointLights:r.map(F),directionalViewProjectionMatrices:E(o.map(e=>e.viewProjectionMatrix),16),spotViewProjectionMatrices:E(s.map(e=>e.viewProjectionMatrix),4),pointViewProjectionMatrices:E(l.map(e=>e.viewProjectionMatrix),24),directionalShadowTexture:this.resources.directionalTexture,spotShadowTexture:this.resources.spotTexture,pointShadowTexture:this.resources.pointTexture,comparisonSampler:this.resources.comparisonSampler,nonFilteringSampler:this.resources.nonFilteringSampler}}destroy(){this.destroyed||(this.destroyed=!0,A(this.resources))}renderView(e){let t=Object.freeze({depthWriteEnabled:!0,depthCompare:"less-equal",depthBias:e.light.depthBias,depthBiasSlopeScale:e.light.depthBiasSlopeScale,cullMode:"back",frontFace:"point"===e.type&&"webgpu"===this.device.type?"cw":"ccw"}),i={framebuffer:e.framebuffer,type:e.type,lightIndex:e.lightIndex,cascadeIndex:e.cascadeIndex,pointFace:e.pointFace,camera:e.view.camera,viewProjectionMatrix:e.view.viewProjectionMatrix,mapSize:e.mapSize,rasterParameters:t};!function(e,t){let{commandEncoder:i,frame:r}=t;e.prepare?.(i,r);let o=i.beginRenderPass({...e.pass,...e.getPassProps?.(r),id:t.id??e.name,framebuffer:t.framebuffers[e.target]});try{return e.draw(o,r)}finally{o.end()}}(C,{commandEncoder:this.device.commandEncoder,id:J(e.type+"-shadow-pass"),framebuffers:{shadowDepth:e.framebuffer},frame:{view:i,drawShadowCasters:e.drawShadowCasters,prepareShadowCasters:e.prepareShadowCasters}})}assertNotDestroyed(){if(this.destroyed)throw Error("ShadowMapRenderer has been destroyed.")}}function L(e,t){let i=t.quality||"balanced",r=P[i];if(!r)throw Error(`Unknown shadow quality: ${String(i)}.`);let o={quality:i,directionalLightCapacity:t.directionalLightCapacity??1,spotLightCapacity:t.spotLightCapacity??1,pointLightCapacity:t.pointLightCapacity??1,directionalMapSize:t.directionalMapSize??r.directionalMapSize,spotMapSize:t.spotMapSize??r.spotMapSize,pointMapSize:t.pointMapSize??r.pointMapSize,cascadeCount:r.cascadeCount,blockerSampleCount:r.blockerSampleCount,filterSampleCount:r.filterSampleCount};T("directionalLightCapacity",o.directionalLightCapacity,4),T("spotLightCapacity",o.spotLightCapacity,4),T("pointLightCapacity",o.pointLightCapacity,4),B(e,"directionalMapSize",o.directionalMapSize),B(e,"spotMapSize",o.spotMapSize),B(e,"pointMapSize",o.pointMapSize);let a=Math.max(6,6*o.pointLightCapacity);if(a>e.limits.maxTextureArrayLayers)throw Error(`pointLightCapacity requires ${a} array layers, exceeding the device limit ${e.limits.maxTextureArrayLayers}.`);return o}function z(e,t){let i=Math.max(1,t.directionalLightCapacity*t.cascadeCount),r=Math.max(1,t.spotLightCapacity),o=Math.max(6,6*t.pointLightCapacity),a=e.createSampler({id:J("shadow-comparison-sampler"),type:"comparison-sampler",compare:"less-equal",minFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge"}),n=e.createSampler({id:J("shadow-depth-sampler"),minFilter:"nearest",magFilter:"nearest",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge"}),s=D(e,"directional-shadow-map","2d-array",t.directionalMapSize,i,n),l=D(e,"spot-shadow-map","2d-array",t.spotMapSize,r,n),c=D(e,"point-shadow-map","webgpu"===e.type?"cube-array":"2d-array",t.pointMapSize,o,n),d=[],h=j(e,s,t.directionalMapSize,i,d),p=j(e,l,t.spotMapSize,r,d),u=j(e,c,t.pointMapSize,o,d);return{directionalTexture:s,spotTexture:l,pointTexture:c,comparisonSampler:a,nonFilteringSampler:n,directionalFramebuffers:h,spotFramebuffers:p,pointFramebuffers:u,attachmentViews:d}}function D(e,t,i,r,o,a){return e.createTexture({id:J(t),dimension:i,format:"depth32float",width:r,height:r,depth:o,sampler:a,usage:x.g.SAMPLE|x.g.RENDER})}function j(e,t,i,r,o){return Array.from({length:r},(r,a)=>{let n=t.createView({id:J("shadow-layer-view"),format:t.format,dimension:"2d",baseMipLevel:0,mipLevelCount:1,baseArrayLayer:a,arrayLayerCount:1});return o.push(n),e.createFramebuffer({id:J("shadow-layer-framebuffer"),width:i,height:i,colorAttachments:[],depthStencilAttachment:n})})}function A(e){for(let t of[...e.directionalFramebuffers,...e.spotFramebuffers,...e.pointFramebuffers])t.destroy();for(let t of e.attachmentViews)t.destroy();e.directionalTexture.destroy(),e.spotTexture.destroy(),e.pointTexture.destroy(),e.comparisonSampler.destroy(),e.nonFilteringSampler.destroy()}function I(e){if(N("Spot shadow",e.range),!(e.outerConeAngle>0&&e.outerConeAngle<Math.PI/2))throw Error("Spot shadow outerConeAngle must be between 0 and PI / 2 radians.");return{position:[...e.position],direction:q(e.direction),range:e.range,outerConeAngle:e.outerConeAngle,nearPlane:V(e.nearPlane,e.range),sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,depthBias:e.depthBias??2,depthBiasSlopeScale:e.depthBiasSlopeScale??2,strength:H(e.strength??1,0,1)}}function F(e){return N("Point shadow",e.range),{position:[...e.position],range:e.range,nearPlane:V(e.nearPlane,e.range),sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,depthBias:e.depthBias??2,depthBiasSlopeScale:e.depthBiasSlopeScale??2,strength:H(e.strength??1,0,1)}}function V(e,t){let i=e??Math.max(.1,t/1e3);if(!(i>0&&i<t))throw Error("Shadow nearPlane must be greater than zero and less than range.");return i}function T(e,t,i){if(!Number.isInteger(t)||t<0||t>i)throw Error(`${e} must be an integer from 0 to ${i}.`)}function B(e,t,i){if(!Number.isInteger(i)||i<1||i>e.limits.maxTextureDimension2D)throw Error(`${t} must be a positive integer no greater than ${e.limits.maxTextureDimension2D}.`)}function R(e,t,i){if(t>i)throw Error(`${e} shadow light count ${t} exceeds configured capacity ${i}.`)}function N(e,t){if(!(t>0&&Number.isFinite(t)))throw Error(`${e} range must be a finite positive number.`)}function U(e,t){let i=e.slice(0,4);for(;i.length<4;)i.push(i[i.length-1]??t);return i}function E(e,t){let i=e.slice(0,t);for(;i.length<t;)i.push(y);return i}function W(e,t){return[O(e,[-1,-1,t]),O(e,[1,-1,t]),O(e,[1,1,t]),O(e,[-1,1,t])]}function O(e,t){let i=t[0],r=t[1],o=t[2],a=e[3]*i+e[7]*r+e[11]*o+e[15];return[(e[0]*i+e[4]*r+e[8]*o+e[12])/a,(e[1]*i+e[5]*r+e[9]*o+e[13])/a,(e[2]*i+e[6]*r+e[10]*o+e[14])/a]}function q(e){let t=Math.hypot(e[0],e[1],e[2]);if(!(t>0))throw Error("Shadow light direction must be non-zero.");return[e[0]/t,e[1]/t,e[2]/t]}function G(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function Z(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function X(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function Y(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function $(e,t,i){return[e[0]+(t[0]-e[0])*i,e[1]+(t[1]-e[1])*i,e[2]+(t[2]-e[2])*i]}function H(e,t,i){return Math.max(t,Math.min(i,e))}function J(e){return _+=1,`${e}-${_}`}let K=`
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
`;function ee(e,t,i){let r=e.slice(0,t);for(;r.length<t;)r.push(i);return r}var et=i(441534),ei=i(940920),er=i(452948);let eo={name:"deckShadowMap",module:{name:"deckShadowMap",source:`
struct DeckShadowMapUniforms {
  caster: i32,
  matrix: mat4x4f,
  viewMatrix: mat4x4f,
  color: vec4f,
  commonOrigin: vec3f,
  unitsPerMeter: f32,
};
@group(0) @binding(auto) var<uniform> deckShadowMap: DeckShadowMapUniforms;
`,dependencies:[er.A,{name:"shadow",source:Q,fs:K,props:{},uniforms:{},bindings:{},uniformTypes:{directionalLightCount:"i32",spotLightCount:"i32",pointLightCount:"i32",cascadeCount:"i32",blockerSampleCount:"i32",filterSampleCount:"i32",directionalCascadeSplits:["vec4<f32>",4],directionalViewProjectionMatrices:["mat4x4<f32>",16],spotViewProjectionMatrices:["mat4x4<f32>",4],pointViewProjectionMatrices:["mat4x4<f32>",24],directionalLights:[{direction:"vec3<f32>",strength:"f32",normalBias:"f32",sourceAngularRadius:"f32",cascadeBlendFraction:"f32",farFadeFraction:"f32",shadowDistance:"f32"},4],spotLights:[{position:"vec3<f32>",range:"f32",direction:"vec3<f32>",outerConeCos:"f32",sourceRadius:"f32",normalBias:"f32",strength:"f32",nearPlane:"f32"},4],pointLights:[{position:"vec3<f32>",range:"f32",sourceRadius:"f32",normalBias:"f32",strength:"f32",nearPlane:"f32"},4]},bindingLayout:[{name:"shadow",group:2},{name:"directionalShadowTexture",group:2},{name:"spotShadowTexture",group:2},{name:"pointShadowTexture",group:2},{name:"shadowComparisonSampler",group:2}],getUniforms:e=>e.directionalLights&&e.spotLights&&e.pointLights&&e.cascadeSplits&&e.directionalViewProjectionMatrices&&e.spotViewProjectionMatrices&&e.pointViewProjectionMatrices&&e.directionalShadowTexture&&e.spotShadowTexture&&e.pointShadowTexture&&e.nonFilteringSampler&&e.comparisonSampler?{directionalLightCount:e.directionalLights.length,spotLightCount:e.spotLights.length,pointLightCount:e.pointLights.length,cascadeCount:e.cascadeCount,blockerSampleCount:e.blockerSampleCount,filterSampleCount:e.filterSampleCount,directionalCascadeSplits:ee(e.directionalCascadeSplits??[e.cascadeSplits],4,[0,0,0,0]),directionalViewProjectionMatrices:e.directionalViewProjectionMatrices,spotViewProjectionMatrices:e.spotViewProjectionMatrices,pointViewProjectionMatrices:e.pointViewProjectionMatrices,directionalLights:ee(e.directionalLights.map(e=>({direction:e.direction,strength:e.strength??1,normalBias:e.normalBias??.04,sourceAngularRadius:e.sourceAngularRadius??.00465,cascadeBlendFraction:e.cascadeBlendFraction??.1,farFadeFraction:e.farFadeFraction??.1,shadowDistance:e.shadowDistance??1})),4,{direction:[0,1,0],strength:0,normalBias:0,sourceAngularRadius:0,cascadeBlendFraction:0,farFadeFraction:0,shadowDistance:1}),spotLights:ee(e.spotLights.map(e=>({position:e.position,range:e.range,direction:e.direction,outerConeCos:Math.cos(e.outerConeAngle),sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,strength:e.strength??1,nearPlane:e.nearPlane??.1})),4,{position:[0,0,0],range:1,direction:[0,-1,0],outerConeCos:1,sourceRadius:0,normalBias:0,strength:0,nearPlane:.1}),pointLights:ee(e.pointLights.map(e=>({position:e.position,range:e.range,sourceRadius:e.sourceRadius??.2,normalBias:e.normalBias??.025,strength:e.strength??1,nearPlane:e.nearPlane??.1})),4,{position:[0,0,0],range:1,sourceRadius:0,normalBias:0,strength:0,nearPlane:.1}),directionalShadowTexture:e.directionalShadowTexture,spotShadowTexture:e.spotShadowTexture,pointShadowTexture:e.pointShadowTexture,..."webgpu"===e.directionalShadowTexture.device.type?{shadowComparisonSampler:e.comparisonSampler}:{}}:{}}],uniformTypes:{caster:"i32",matrix:"mat4x4<f32>",viewMatrix:"mat4x4<f32>",color:"vec4<f32>",commonOrigin:"vec3<f32>",unitsPerMeter:"f32"}},interStageVariables:{deckShadowMap_position:{type:"vec4<f32>"},deckShadowMap_normal:{type:"vec3<f32>"}},injections:{"wgsl:vs:DECKGL_FILTER_GL_POSITION":`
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
`}};class ea{constructor(e){this.props=e,this.id="deck-shadow-map",this.useInPicking=!0}setup({device:e,deck:t}){if("webgpu"!==e.type)throw Error("ShadowMapEffect requires WebGPU");this.renderer=new k(e,{quality:this.props.quality,spotLightCapacity:0,pointLightCapacity:0,spotMapSize:1,pointMapSize:1}),this.fallbackRenderer=new k(e,{directionalMapSize:1,directionalLightCapacity:0,spotLightCapacity:0,pointLightCapacity:0,spotMapSize:1,pointMapSize:1}),this.emptyShadowProps=this.fallbackRenderer.render({camera:{viewMatrix:new et.k,projectionMatrix:new et.k,near:.1,far:1},drawShadowCasters:()=>{}}),this.casterPass=new en(e),t._addDefaultShaderPlugin(eo)}setProps(e){this.props=e,this.frame=void 0,this.renderer?.setProps({quality:e.quality})}preRender(e){let t=e.viewports[0];if(e.isPicking||!this.renderer||(this.frame=void 0,!t||1!==e.viewports.length||t.subViewports?.length))return;let i=function(e){let{viewMatrix:t,projectionMatrix:i}=e,{unitsPerMeter:r,commonOrigin:o}=es(e),a=r*Math.hypot(t[8],t[9],t[10]),n=i[10],s=i[14],l=0!==i[11],c=(l?s/(n-1):(s+1)/n)/a,d=(l?s/(n+1):(s-1)/n)/a;return c>0&&d>c&&Number.isFinite(d)?{viewMatrix:new et.k().scale(1/a).multiplyRight(t).translate(o).scale(r),projectionMatrix:new et.k(i).scale(a),near:c,far:d}:null}(t);if(!i)return;let[r,o,a]=this.props.direction,{device:n}=this.renderer,s=this.renderer.render({camera:i,directionalLights:[{direction:[-r,-o,-a]}],drawShadowCasters:i=>{this.casterPass.draw(i,t,e,this.emptyShadowProps),i.renderPass.end(),n.submit()}});this.frame={shadow:s,camera:i,viewport:t}}getShaderModuleProps(e,t,i="screen"){let r="screen"===i?this.frame:void 0;return{shadow:r?.shadow??this.emptyShadowProps,deckShadowMap:{caster:0,viewMatrix:r?.camera.viewMatrix,color:this.props.shadowColor??[0,0,0,.6],...es(r?.viewport)}}}cleanup({deck:e}){this.renderer?.destroy(),this.fallbackRenderer?.destroy(),this.renderer=this.fallbackRenderer=void 0,this.casterPass=void 0,this.emptyShadowProps=void 0,this.frame=void 0,e._removeDefaultShaderPlugin(eo)}}class en extends ei.A{constructor(){super(...arguments),this.rasterParameters={}}draw(e,t,i,r){this.rasterParameters=e.rasterParameters,this._drawIntoPass(e.renderPass,t,{...i,pass:"shadow",target:e.framebuffer,effects:void 0,shaderModuleProps:{shadow:r,deckShadowMap:{caster:1,matrix:e.viewProjectionMatrix,...es(t)}}})}shouldDrawLayer(e){return!1!==e.props.shadowEnabled&&e.props.operation.includes("draw")}getLayerParameters(e){return{...e.props.parameters,...this.rasterParameters,blend:!1,cullMode:"none"}}}function es(e){return{commonOrigin:e?.center??[0,0,0],unitsPerMeter:e?.getDistanceScales().unitsPerMeter[2]??1}}var el=i(157904),ec=i(892189),ed=i(557716),eh=i(645186),ep=i(435204),eu=i(306903),em=i(666260),ef=i(259452),eg=i(143360),ew=i(347345),ex=i(155837),eS=i(928193),ev=i(221378),eP=i(895896),eb=i(782678),ey=i(846487),eC=i(119754),eM=i(284175),e_=i(487238),ek=i(378168),eL=i(158373),ez=i(512041),eD=i(445800),ej=i(104856),eA=i(975842),eI=i(453374),eF=i(723221),eV=i(794717),eT=i(297564),eB=i(462517),eR=i(888329),eN=i(674866),eU=i(627698),eE=i(654024),eW=i(518742),eO=i(835560),eq=i(278715),eG=i(570053),eZ=i(549822),eX=i(603459),eY=i(824067),e$=i(953439),eH=i(25667),eJ=i(544941),eK=i(338055),eQ=i(597506),e0=i(410062),e1=i(907914),e2=i(982417),e3=i(466540),e4=i(512294),e5=i(465640),e8=i(558532),e6=i(266347),e9=i(188599),e7=i(763908),te=i(701339),tt=i(868767),ti=i(113623),tr=i(960275);let to=512/40075016.6855;class ta extends ew.A{constructor(e){let t,{crs:i,center:r=[0,0,0],pitch:o=0,bearing:a=0,zoom:n=0}=e,s=[i.xUnit,i.yUnit,i.zUnit].map(e=>e.metersPerUnit);if(!s.every(e=>"number"==typeof e&&Number.isFinite(e)&&e>0))throw Error("CustomProjectionViewport requires linear CRS axes");let l=s.map(e=>e*to),c=i.converter.WGS84,d=[r[0],r[1],0],h=ts(i,[(t=c.from(c.normalize(d)))[0],t[1],t[2]??0],l)||[to,to,to],p=e.height||1,u=e.width||1,m=(0,ti.Os)(1.5),{top:f=0,bottom:g=0}=e.padding||{},w=[0,Math.max(0,Math.min(p,(f+p-g)/2))-p/2];super({...e,crs:i,width:u,height:p,modelMatrix:null,position:d,distanceScales:{unitsPerWorldUnit:l,unitsPerMeter:h},zoom:n,fovy:m,viewMatrix:(0,ti.rY)({height:p,pitch:o,bearing:a,scale:2**n,altitude:1.5}),...(0,ti.om)({width:u,height:p,pitch:o,scale:2**n,fovy:m,offset:w,nearZMultiplier:.1,farZMultiplier:1.01})}),this.crs=i,this.pitch=o,this.bearing=a,this.isGeospatial=!0,this.signature=JSON.stringify([i.signature,this.resolution]),this.sizeScaleSignature=JSON.stringify([i.signature,i.renderingBounds]);let[[x,S],[v,P]]=i.renderingBounds,b=[x,S,v,P].every(Number.isFinite)&&v>x&&P>S,y=512/(v-x),C=512/(P-S);this.sizeScaleTransform=b?[y,C,-x*y,-S*C]:[0,0,-1,-1]}get projectionSignature(){return this.signature}get projectionMode(){return tr.K.CUSTOM_GEOSPATIAL}getSizeScaleData(e=64){let[[t,i],[r,o]]=this.crs.renderingBounds,a=new Float32Array(e*e*4);if(![t,i,r,o].every(Number.isFinite))return a;for(let n=0;n<e;n++)for(let s=0;s<e;s++){let l=[t+(s+.5)/e*(r-t),i+(n+.5)/e*(o-i),0],c=ts(this.crs,l,this.distanceScales.unitsPerWorldUnit);if(!c)continue;let d=Math.fround(c[2]/this.distanceScales.unitsPerWorldUnit[0]),h=c[2]/this.distanceScales.unitsPerWorldUnit[2];a.set([d,0,0,h],(n*e+s)*4)}let n=512/e,s=(t,i)=>t>=0&&t<e&&i>=0&&i<e?a[(i*e+t)*4]:0,l=(e,t,i,r)=>{let o=s(e,t),a=s(e-i,t-r),l=s(e+i,t+r);if(a>0&&l>0)return(l-a)/(2*n);if(l>0){let a=s(e+2*i,t+2*r);return a>0?(-3*o+4*l-a)/(2*n):(l-o)/n}if(a>0){let l=s(e-2*i,t-2*r);return l>0?(3*o-4*a+l)/(2*n):(o-a)/n}return 0};for(let t=0;t<e;t++)for(let i=0;i<e;i++){let r=(t*e+i)*4;a[r]>0&&(a[r+1]=l(i,t,1,0),a[r+2]=l(i,t,0,1))}let c=a.slice();for(let t=0;t<e;t++)for(let i=0;i<e;i++){let r=(t*e+i)*4;if(a[r]>0)continue;let o=1/0;for(let l=-1;l<=1;l++)for(let d=-1;d<=1;d++){let h=d*d+l*l;if(h>=o||0>=s(i+d,t+l))continue;let p=((t+l)*e+i+d)*4,u=Math.fround(a[p]-n*(d*a[p+1]+l*a[p+2]));u>0&&Number.isFinite(u)&&(o=h,c.set([u,a[p+1],a[p+2],a[p+3]*u/a[p]],r))}}return c}projectFlat(e){return[e[0]*this.distanceScales.unitsPerWorldUnit[0],e[1]*this.distanceScales.unitsPerWorldUnit[1]]}unprojectFlat(e){return[e[0]/this.distanceScales.unitsPerWorldUnit[0],e[1]/this.distanceScales.unitsPerWorldUnit[1]]}unproject(e,t={}){let{targetZ:i}=t,r=super.unproject(e,{...t,targetZ:void 0===i?void 0:i/this.crs.zUnit.metersPerUnit});return!Number.isFinite(e[2])&&Number.isFinite(i)&&(r[2]=i),r}projectPosition(e,t={}){if(t.sourceCrs)return this._projectPositionFromCRS(e,t.sourceCrs);let i=this.crs.converter.WGS84,r=i.from(i.normalize(e)),o=this.distanceScales.unitsPerWorldUnit;return[r[0]*o[0],r[1]*o[1],(r[2]??0)*o[2]]}unprojectPosition(e){try{let t=this.crs.converter.WGS84.to(e.slice(0,3).map((e,t)=>e/this.distanceScales.unitsPerWorldUnit[t])),i=[t[0],t[1],t[2]??0];return i.every(Number.isFinite)?i:[NaN,NaN,NaN]}catch{return[NaN,NaN,NaN]}}getDistanceScales(e){if(!e)return this.distanceScales;let t=ts(this.crs,e,this.distanceScales.unitsPerWorldUnit);return t?{...this.distanceScales,unitsPerMeter:t,metersPerUnit:t.map(e=>1/e)}:this.distanceScales}panByPosition(e,t){let i=(0,ti.xJ)(t,this.pixelUnprojectionMatrix,0),r=this.projectPosition(e),o=this.unprojectPosition([this.center[0]+r[0]-i[0],this.center[1]+r[1]-i[1],0]),a=o.every(Number.isFinite)?o:this.position;return{center:[a[0],a[1],0]}}}ta.displayName="CustomProjectionViewport";let tn=ta;function ts(e,t,i){let r=e.getRenderingScale(t);return r?r.map((e,t)=>i[t]/e):null}var tl=i(331609),tc=i(460676);class td extends tc.A{constructor(e){let{width:t,height:i,pitch:r=0,bearing:o=0,center:a=[0,0,0],zoom:n=0,minPitch:s=0,maxPitch:l=85,minZoom:c=-1/0,maxZoom:d=1/0,maxBounds:h=null,maxBoundsPadding:p=null,startPanPosition:u,startRotatePos:m,startPitch:f,startBearing:g,startZoomPosition:w,startZoom:x}=e;super({width:t,height:i,pitch:r,bearing:o,center:a,zoom:n,minPitch:s,maxPitch:l,minZoom:c,maxZoom:d,maxBounds:h,maxBoundsPadding:p},{startPanPosition:u,startRotatePos:m,startPitch:f,startBearing:g,startZoomPosition:w,startZoom:x},e.makeViewport)}panStart({pos:e}){return this._getUpdatedState({startPanPosition:this._unproject(e)})}pan({pos:e,startPos:t}){let i=this.getState().startPanPosition||this._unproject(t);if(!i)return this;let r=this.makeViewport(this.getViewportProps()),o=this._panByPosition(r,i,e);return this._getUpdatedState(o)}panEnd(){return this._getUpdatedState({startPanPosition:void 0})}rotateStart({pos:e}){return this._getUpdatedState({startRotatePos:e,startPitch:this.getViewportProps().pitch,startBearing:this.getViewportProps().bearing})}rotate({pos:e,deltaAngleX:t=0,deltaAngleY:i=0}){let r,{startRotatePos:o,startPitch:a,startBearing:n}=this.getState();return o&&void 0!==a&&void 0!==n?(r=e?this._getNewRotation(e,o,a,n):{pitch:a+i,bearing:n+t},this._getUpdatedState(r)):this}rotateEnd(){return this._getUpdatedState({startRotatePos:void 0,startPitch:void 0,startBearing:void 0})}shortestPathFrom(e){let t=e.getViewportProps(),i={...this.getViewportProps()},{bearing:r}=i;return Math.abs(r-t.bearing)>180&&(i.bearing=r<0?r+360:r-360),i}zoomStart({pos:e}){return this._getUpdatedState({startZoomPosition:this._unproject(e),startZoom:this.getViewportProps().zoom})}zoom({pos:e,startPos:t,scale:i}){let{startZoom:r,startZoomPosition:o}=this.getState();if(o||(r=this.getViewportProps().zoom,o=this._unproject(t||e)),!o)return this;let a=this._calculateNewZoom({scale:i,startZoom:r}),n=this.makeViewport({...this.getViewportProps(),zoom:a});return this._getUpdatedState({zoom:a,...this._panByPosition(n,o,e)})}zoomEnd(){return this._getUpdatedState({startZoomPosition:void 0,startZoom:void 0})}zoomIn(e=2){return this._getUpdatedState({zoom:this._calculateNewZoom({scale:e})})}zoomOut(e=2){return this._getUpdatedState({zoom:this._calculateNewZoom({scale:1/e})})}moveLeft(e=100){return this._panFromCenter([e,0])}moveRight(e=100){return this._panFromCenter([-e,0])}moveUp(e=100){return this._panFromCenter([0,e])}moveDown(e=100){return this._panFromCenter([0,-e])}rotateLeft(e=15){return this._getUpdatedState({bearing:this.getViewportProps().bearing-e})}rotateRight(e=15){return this._getUpdatedState({bearing:this.getViewportProps().bearing+e})}rotateUp(e=10){return this._getUpdatedState({pitch:this.getViewportProps().pitch+e})}rotateDown(e=10){return this._getUpdatedState({pitch:this.getViewportProps().pitch-e})}_unproject(e){if(!e)return;let t=this.makeViewport(this.getViewportProps()),i=(0,ti.xJ)(e,t.pixelUnprojectionMatrix,0);return i.every(Number.isFinite)?i:void 0}_panByPosition(e,t,i){let r=(0,ti.xJ)(i,e.pixelUnprojectionMatrix,0),o=e.unprojectPosition([e.center[0]+t[0]-r[0],e.center[1]+t[1]-r[1],0]);return{center:o.every(Number.isFinite)?[o[0],o[1],0]:this.getViewportProps().center}}_calculateNewZoom({scale:e,startZoom:t}){void 0===t&&(t=this.getViewportProps().zoom);let i=t+Math.log2(e);return this._constrainZoom(i)}_panFromCenter(e){let{width:t,height:i}=this.getViewportProps();return this.pan({startPos:[t/2,i/2],pos:[t/2+e[0],i/2+e[1]]})}_getUpdatedState(e){return new td({makeViewport:this.makeViewport,...this.getViewportProps(),...this.getState(),...e})}applyConstraints(e){e.minPitch=(0,tl.qE)(e.minPitch,0,85),e.maxPitch=(0,tl.qE)(e.maxPitch,e.minPitch,85),e.pitch=(0,tl.qE)(e.pitch,e.minPitch,e.maxPitch),e.bearing=(0,eH.zi)(e.bearing+180,360)-180;let t=this._projectMaxBounds(e);if(e.zoom=this._constrainZoom(e.zoom,e,t),e.center=[e.center[0],e.center[1],0],t){let i=(0,e8.CI)(e.width,e.height,e.maxBoundsPadding),r=this.makeViewport({...e,pitch:0,bearing:0}),o=r.center.slice(),[a,n]=(0,ti.VJ)(o,r.pixelProjectionMatrix),s={left:a-i.x,right:i.x+i.width-a,top:n-i.y,bottom:i.y+i.height-n},l=2**e.zoom;if(i.width>=0&&(o[0]=(0,tl.qE)(o[0],t[0][0]+s.left/l,t[1][0]-s.right/l)),i.height>=0&&(o[1]=(0,tl.qE)(o[1],t[0][1]+s.bottom/l,t[1][1]-s.top/l)),o[0]!==r.center[0]||o[1]!==r.center[1]){let t=r.unprojectPosition(o);t.every(Number.isFinite)&&(e.center=[t[0],t[1],0])}}return e}_constrainZoom(e,t=this.getViewportProps(),i=this._projectMaxBounds(t)){let{maxZoom:r}=t,{minZoom:o}=t;if(i&&t.width>0&&t.height>0){let e=(0,e8.CI)(t.width,t.height,t.maxBoundsPadding),a=i[1][0]-i[0][0],n=i[1][1]-i[0][1];e.width>0&&Number.isFinite(a)&&a>0&&(o=Math.max(o,Math.log2(e.width/a))),e.height>0&&Number.isFinite(n)&&n>0&&(o=Math.max(o,Math.log2(e.height/n))),o=Math.min(o,r)}return(0,tl.qE)(e,o,r)}_projectMaxBounds(e){if(!e.maxBounds)return null;let t=this.makeViewport(e),[[i,r],[o,a]]=e.maxBounds,n=[[1/0,1/0],[-1/0,-1/0]];for(let e=0;e<=32;e++){let s=i+(o-i)*e/32,l=r+(a-r)*e/32;for(let e of[[s,r,0],[s,a,0],[i,l,0],[o,l,0]]){let i=t.projectPosition(e);if(Number.isFinite(i[0])&&Number.isFinite(i[1]))for(let e=0;e<2;e++)n[0][e]=Math.min(n[0][e],i[e]),n[1][e]=Math.max(n[1][e],i[e])}}return Number.isFinite(n[0][0])?n:null}_getNewRotation(e,t,i,r){let o=e[0]-t[0],a=e[1]-t[1],n=e[1],s=t[1],{width:l,height:c}=this.getViewportProps(),d=0;a>0?Math.abs(c-s)>5&&(d=a/(s-c)*1.2):a<0&&s>5&&(d=1-n/s),d=(0,tl.qE)(d,-1,1);let{minPitch:h,maxPitch:p}=this.getViewportProps(),u=i;return d>0?u=i+d*(p-i):d<0&&(u=i-d*(h-i)),{pitch:u,bearing:r+o/l*180}}}class th extends eV.A{constructor(){super(...arguments),this.ControllerState=td,this.transition={transitionDuration:300,transitionInterpolator:new eG.A(["center","zoom","pitch","bearing"])},this.dragMode="pan"}}var tp=function(e,t,i,r){if("a"===i&&!r)throw TypeError("Private accessor was defined without a getter");if("function"==typeof t?e!==t||!r:!t.has(e))throw TypeError("Cannot read private member from an object whose class did not declare it");return"m"===i?r:"a"===i?r.call(e):r?r.value:t.get(e)},tu=function(e,t,i,r,o){if("m"===r)throw TypeError("Private method is not writable");if("a"===r&&!o)throw TypeError("Private accessor was defined without a setter");if("function"==typeof t?e!==t||!o:!t.has(e))throw TypeError("Cannot write private member to an object whose class did not declare it");return"a"===r?o.call(e,i):o?o.value=i:t.set(e,i),i};class tm extends ez.A{constructor(e){super(e),r.set(this,void 0),o.set(this,void 0)}equals(e){if(this===e)return!0;if(this.constructor!==e.constructor)return!1;let{crs:t,...i}={...this.props,id:this.id},{crs:r,...o}={...e.props,id:e.id};return(0,e1.b)(t,r,-1)&&(0,e1.b)(i,o,2)}initialize(){if(tp(this,r,"f"))return;if(tp(this,o,"f"))return tp(this,o,"f");let e=(0,tt.rs)(this.props.crs),t=e=>{if(!e||"projected"!==e.coordinateFrame)throw Error("CustomProjectionView requires a projected CRS");tu(this,r,e,"f")};if(e instanceof Promise)return tu(this,o,e.then(t),"f"),tp(this,o,"f");t(e)}getViewportType(){return tn}get ControllerType(){return th}makeViewport(e){let t=this.filterViewState(e.viewState),i=this.getDimensions(e);if(!i.width||!i.height||!tp(this,r,"f"))return null;let{crs:o,...a}=this.props;return new tn({...t,...a,id:this.id,...i,crs:tp(this,r,"f"),padding:i.padding})}}r=new WeakMap,o=new WeakMap,tm.displayName="CustomProjectionView";let tf=tm;var tg=i(60608),tw=i(67645),tx=i(503984),tS=i(991349),tv=i(877516)},518742(e,t,i){i.d(t,{A:()=>a});var r=i(907914);class o{static get componentName(){return Object.prototype.hasOwnProperty.call(this,"extensionName")?this.extensionName:""}constructor(e){e&&(this.opts=e)}equals(e){return this===e||this.constructor===e.constructor&&(0,r.b)(this.opts,e.opts,1)}getShaders(e){return null}getAggregationShaderProps(e,t){}getSubLayerProps(e){let{defaultProps:t}=e.constructor,i={updateTriggers:{}};for(let e in t)if(e in this.props){let r=t[e],o=this.props[e];i[e]=o,r&&"accessor"===r.type&&(i.updateTriggers[e]=this.props.updateTriggers[e],"function"==typeof o&&(i[e]=this.getSubLayerAccessor(o)))}return i}initializeState(e,t){}updateState(e,t){}onNeedsRedraw(e){}getNeedsPickingBuffer(e){return!1}draw(e,t){}finalizeState(e,t){}}o.defaultProps={},o.extensionName="LayerExtension";let a=o},549822(e,t,i){i.d(t,{A:()=>u});var r=i(278715),o=i(331609),a=i(357201),n=i(113623),s=i(339808);let l=["longitude","latitude","zoom"],c={curve:1.414,speed:1.2};function d(e,t,i){let r=(i=Object.assign({},c,i)).curve,o=e.zoom,a=[e.longitude,e.latitude],l=(0,n.XM)(o),d=t.zoom,h=[t.longitude,t.latitude],p=(0,n.XM)(d-o),u=(0,n.Gw)(a),m=(0,n.Gw)(h),f=s.jb([],m,u),g=Math.max(e.width,e.height),w=g/p,x=s.Bw(f)*l,S=Math.max(x,.01),v=r*r,P=(w*w-g*g+v*v*S*S)/(2*g*v*S),b=(w*w-g*g-v*v*S*S)/(2*w*v*S),y=Math.log(Math.sqrt(P*P+1)-P),C=Math.log(Math.sqrt(b*b+1)-b);return{startZoom:o,startCenterXY:u,uDelta:f,w0:g,u1:x,S:(C-y)/r,rho:r,rho2:v,r0:y,r1:C}}let h={bearing:0,pitch:0,position:[0,0,0]},p={speed:1.2,curve:1.414};class u extends r.A{constructor(e={}){super({compare:["longitude","latitude","zoom","bearing","pitch","position"],extract:["width","height","longitude","latitude","zoom","bearing","pitch","position"],required:["width","height","latitude","longitude","zoom"]}),this.opts={...p,...e}}interpolateProps(e,t,i){let r=function(e,t,i,r){let{startZoom:o,startCenterXY:c,uDelta:h,w0:p,u1:u,S:m,rho:f,rho2:g,r0:w}=d(e,t,r);if(u<.01){let r={longitude:0,latitude:0,zoom:0};for(let o of l){let n=e[o],s=t[o];r[o]=(0,a.Cc)(n,s,i)}return r}let x=i*m,S=Math.cosh(w)/Math.cosh(w+f*x),v=p*((Math.cosh(w)*Math.tanh(w+f*x)-Math.sinh(w))/g)/u,P=o+(0,n.J9)(1/S),b=s.hs([],h,v);s.WQ(b,b,c);let y=(0,n.iV)(b);return{longitude:y[0],latitude:y[1],zoom:P}}(e,t,i,this.opts);for(let a in h)r[a]=(0,o.Cc)(e[a]||h[a],t[a]||h[a],i);return r}getDuration(e,t){let{transitionDuration:i}=t;return"auto"===i&&(i=function(e,t,i){let r,o={...c,...i},{screenSpeed:a,speed:n,maxDuration:s}=o,{S:l,rho:h}=d(e,t,o),p=1e3*l;return r=Number.isFinite(a)?p/(a/h):p/n,Number.isFinite(s)&&r>s?0:r}(e,t,this.opts)),i}}},895896(e,t,i){i.d(t,{A:()=>d});var r=i(347345),o=i(441534),a=i(331609),n=i(339808),s=i(113623);let l=new o.k().lookAt({eye:[0,0,1]});class c extends r.A{constructor(e){let t,{width:i,height:r,near:n=.1,far:s=1e3,zoom:c=0,target:d=[0,0,0],padding:h=null,flipY:p=!0}=e,u=e.zoomX??(Array.isArray(c)?c[0]:c),m=e.zoomY??(Array.isArray(c)?c[1]:c),f=Number.isFinite(e.zoom)?e.zoom:Math.min(u,m),g=Math.pow(2,f);(u!==f||m!==f)&&(t={unitsPerWorldUnit:[Math.pow(2,u)/g,Math.pow(2,m)/g,1]}),super({...e,position:d,viewMatrix:l.clone().scale([g,g*(p?-1:1),g]),projectionMatrix:function({width:e,height:t,near:i,far:r,padding:n}){let s=-e/2,l=e/2,c=-t/2,d=t/2;if(n){let{left:i=0,right:r=0,top:o=0,bottom:h=0}=n,p=(0,a.qE)((i+e-r)/2,0,e)-e/2,u=(0,a.qE)((o+t-h)/2,0,t)-t/2;s-=p,l-=p,c+=u,d+=u}return new o.k().ortho({left:s,right:l,bottom:c,top:d,near:i,far:r})}({width:i||1,height:r||1,padding:h,near:n,far:s}),zoom:f,distanceScales:t}),this.target=d,this.zoomX=u,this.zoomY=m,this.flipY=p}projectFlat([e,t]){let{unitsPerWorldUnit:i}=this.distanceScales;return[e*i[0],t*i[1]]}unprojectFlat([e,t]){let{unitsPerWorldUnit:i}=this.distanceScales;return[e/i[0],t/i[1]]}panByPosition(e,t,i){let r=(0,s.xJ)(t,this.pixelUnprojectionMatrix),o=this.projectFlat(e),a=n.WQ([],o,n.ze([],r)),l=n.WQ([],this.center,a);return{target:this.unprojectFlat(l)}}}c.displayName="OrthographicViewport";let d=c},453374(e,t,i){i.d(t,{A:()=>s});var r=i(512041),o=i(895896),a=i(654024);class n extends r.A{constructor(e={}){super(e)}getViewportType(){return o.A}get ControllerType(){return a.A}}n.displayName="OrthographicView";let s=n},378168(e,t,i){i.d(t,{w:()=>s});var r=i(289907),o=i(825261),a=i(996489),n=i(263484);let s={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[o.x,r.$n],source:a.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:e=>({...s.defaultUniforms,...e})}}}]);
"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["84281"],{654024(t,e,i){i.d(e,{A:()=>h});var r=i(331609),a=i(794717),o=i(460676),n=i(558532),s=i(570053);function l({zoom:t=0,zoomX:e,zoomY:i}){return{zoomX:e=e??(Array.isArray(t)?t[0]:t),zoomY:i=i??(Array.isArray(t)?t[1]:t)}}class d extends o.A{constructor(t){let{width:e,height:i,target:r=[0,0,0],zoom:a=0,zoomAxis:n="all",minZoom:s=-1/0,maxZoom:d=1/0,minZoomX:h=s,maxZoomX:c=d,minZoomY:p=s,maxZoomY:u=d,maxBounds:m=null,maxBoundsPadding:g=null,rubberBand:f=!1,startPanPosition:w,startZoomPosition:x,startZoom:S}=t,{[o.y]:P}=t,{zoomX:b,zoomY:v}=l(t);super({width:e,height:i,target:r,zoom:a,zoomX:b,zoomY:v,zoomAxis:n,minZoomX:h,maxZoomX:c,minZoomY:p,maxZoomY:u,maxBounds:m,maxBoundsPadding:g,rubberBand:f,...{[o.y]:P}},{startPanPosition:w,startZoomPosition:x,startZoom:S},t.makeViewport,t.constraintContext)}panStart({pos:t},e){return this._getUpdatedState({startPanPosition:this._unproject(t)},e)}pan({pos:t,startPosition:e},i){let r=this.getState().startPanPosition||e;if(!r)return this;let a=this.makeViewport(this.getViewportProps()).panByPosition(r,t);return this._getUpdatedState(a,i)}panEnd(t){return this._getUpdatedState({startPanPosition:null},t)}rotateStart(){return this}rotate(){return this}rotateEnd(){return this}shortestPathFrom(t){return t.getViewportProps(),{...this.getViewportProps()}}zoomStart({pos:t},e){let{zoomX:i,zoomY:r}=this.getViewportProps();return this._getUpdatedState({startZoomPosition:this._unproject(t),startZoom:[i,r]},e)}zoom({pos:t,startPos:e,scale:i},r){let{startZoom:a,startZoomPosition:n}=this.getState();if(!n){let{zoomX:i,zoomY:r}=this.getViewportProps();a=[i,r],n=this._unproject(e||t)}if(!n)return this;let s=this._calculateNewZoom({scale:i,startZoom:a});return this._getUpdatedState({...s,[o.y]:{position:n,screenPosition:t}},r)}zoomEnd(t){return this._getUpdatedState({startZoomPosition:null,startZoom:null},t)}zoomIn(t=2,e){return this._getUpdatedState(this._calculateNewZoom({scale:t}),e)}zoomOut(t=2,e){return this._getUpdatedState(this._calculateNewZoom({scale:1/t}),e)}moveLeft(t=50,e){return this._panFromCenter([-t,0],e)}moveRight(t=50,e){return this._panFromCenter([t,0],e)}moveUp(t=50,e){return this._panFromCenter([0,-t],e)}moveDown(t=50,e){return this._panFromCenter([0,t],e)}rotateLeft(t=15){return this}rotateRight(t=15){return this}rotateUp(t=10){return this}rotateDown(t=10){return this}_project(t){return this.makeViewport(this.getViewportProps()).project(t)}_unproject(t){let[e,i]=this.makeViewport(this.getViewportProps()).unproject(t);return[e,i]}_calculateNewZoom({scale:t,startZoom:e}){let{zoomX:i,zoomY:r,zoomAxis:a}=this.getViewportProps();void 0===e&&(e=[i,r]);let o=Math.log2(t),[n,s]=e;switch(a){case"X":n+=o;break;case"Y":s+=o;break;default:n+=o,s+=o}return{zoomX:n,zoomY:s}}_panFromCenter(t,e){let{target:i}=this.getViewportProps(),r=this._project(i);return this.pan({startPosition:i,pos:[r[0]+t[0],r[1]+t[1]]},e)}_getUpdatedState(t,e){return new this.constructor({makeViewport:this.makeViewport,...this.getViewportProps(),...this.getState(),...t,constraintContext:e})}applyConstraints(t,e){let i=t[o.y];delete t[o.y];let a=l(t),s=this._constrainZoom(a,t),d=t.rubberBand&&e?.mode==="elastic",{zoomX:h,zoomY:c}=e?.mode==="preserve"?a:d?{zoomX:(0,n.GT)(a.zoomX,s.zoomX,1),zoomY:(0,n.GT)(a.zoomY,s.zoomY,1)}:s;if(t.zoomX=h,t.zoomY=c,i){let e=this.makeViewport({...t,zoomX:h,zoomY:c});Object.assign(t,e.panByPosition(i.position,i.screenPosition))}t.zoom=Array.isArray(t.zoom)||t.zoomX!==t.zoomY?[t.zoomX,t.zoomY]:t.zoomX;let{maxBounds:p,rubberBand:u,target:m}=t;if(p){let i=(0,n.CI)(t.width,t.height,t.maxBoundsPadding),a=this.makeViewport(t),o=(0,n.jo)(a,m,i),s=a.project(m),l=[0,1].map(t=>{let e=m.slice();e[t]+=1;let i=a.project(e)[t]-s[t];return Number.isFinite(i)?i:2**(0===t?h:c)*(0===t?1:-1)}),g=l.map((t,e)=>{let i=0===e?o.left:o.top,r=0===e?o.right:o.bottom,a=Math.abs(t);return t>=0?[i/a,r/a]:[r/a,i/a]}),f=m.slice(),w=[i.width,i.height];for(let[t,[a,o]]of g.entries()){if(w[t]<0)continue;let{minimum:s,maximum:h,midpoint:c,settledTarget:g}=function(t,e,i,a,o){let n=t[0][e]+i,s=t[1][e]-a,l=(n+s)/2;return{minimum:n,maximum:s,midpoint:l,settledTarget:Number.isFinite(i)&&Number.isFinite(a)&&n<=s?(0,r.qE)(o,n,s):l}}(p,t,a,o,m[t]);if(e?.mode!=="preserve"&&u&&(!Number.isFinite(a)||!Number.isFinite(o))){f[t]=c;continue}let x=u?g:(0,r.qE)(m[t],s,h);f[t]=e?.mode==="preserve"?m[t]:d?(0,n.GT)(m[t],x,(0===t?i.width:i.height)/2/Math.abs(l[t])):x}(f[0]!==m[0]||f[1]!==m[1])&&(t.target=f)}return t}_constrainZoom({zoomX:t,zoomY:e},i){i||(i=this.getViewportProps());let{zoomAxis:a,maxZoomX:o,maxZoomY:s,maxBounds:l}=i,{minZoomX:d,minZoomY:h}=i;if(null!==l&&i.width>0&&i.height>0){let t=(0,n.CI)(i.width,i.height,i.maxBoundsPadding),e=l[0],r=l[1],a=r[0]-e[0],c=r[1]-e[1];t.width>0&&Number.isFinite(a)&&a>0&&(d=Math.max(d,Math.log2(t.width/a)))>o&&(d=o),t.height>0&&Number.isFinite(c)&&c>0&&(h=Math.max(h,Math.log2(t.height/c)))>s&&(h=s)}switch(a){case"X":t=(0,r.qE)(t,d,o);break;case"Y":e=(0,r.qE)(e,h,s);break;default:let c=Math.min(o-t,s-e,0);0===c&&(c=Math.max(d-t,h-e,0)),0!==c&&(t+=c,e+=c)}return{zoomX:t,zoomY:e}}}class h extends a.A{constructor(){super(...arguments),this.ControllerState=d,this.transition={transitionDuration:300,transitionInterpolator:new s.A(["target","zoomX","zoomY"])},this.dragMode="pan"}setProps(t){Object.assign(t,l(t)),super.setProps(t)}_onMultiPanStart(t){return"pan"===this.multiTouchDrag&&super._onMultiPanStart(t)}_onPanRotate(){return!1}}},462517(t,e,i){i.d(e,{A:()=>a});var r=i(297564);class a extends r.A{constructor(){super(...arguments),this._terrainAltitude=void 0,this._terrainAltitudeTarget=void 0,this._pickFrameId=null,this._lastPickTime=0}setProps(t){if(super.setProps({rotationPivot:"3d",...t}),null===this._pickFrameId){let t=()=>{let e=Date.now();if(e-this._lastPickTime>500&&!this.isDragging()&&(this._lastPickTime=e,this._pickTerrainCenterAltitude(),void 0===this._terrainAltitude&&void 0!==this._terrainAltitudeTarget)){this._terrainAltitude=this._terrainAltitudeTarget;let t=new this.ControllerState({makeViewport:this.makeViewport,...this.props,...this.state}),e=this._rebaseViewport(this._terrainAltitudeTarget,t);if(e){let t=new this.ControllerState({makeViewport:this.makeViewport,...this.props,...this.state,...e});super.updateViewport(t)}}this._pickFrameId=requestAnimationFrame(t)};this._pickFrameId=requestAnimationFrame(t)}}finalize(){null!==this._pickFrameId&&(cancelAnimationFrame(this._pickFrameId),this._pickFrameId=null),super.finalize()}updateViewport(t,e=null,i={}){if(void 0===this._terrainAltitude)return void super.updateViewport(t,e,i);this._terrainAltitude+=(this._terrainAltitudeTarget-this._terrainAltitude)*.05;let r=t.getViewportProps().position||[0,0,0];e={...e,position:[r[0],r[1],this._terrainAltitude]},super.updateViewport(t,e,i)}_pickTerrainCenterAltitude(){if(!this.pickPosition)return;let{x:t,y:e,width:i,height:r}=this.props,a=this.pickPosition(t+i/2,e+r/2);a?.coordinate&&a.coordinate.length>=3&&(this._terrainAltitudeTarget=a.coordinate[2])}_rebaseViewport(t,e){let i=e.getViewportProps(),r=this.makeViewport({...i,position:[0,0,0]}),a=r.cameraPosition,o=t*r.distanceScales.unitsPerMeter[2],n=a[2],s=n-o;if(s<=0)return null;let l=Math.log2(n/s),d=i.zoom+l,h=this.makeViewport({...i,zoom:d,position:[0,0,t]}),{width:c,height:p}=i,u=[c/2,p/2],m=r.unproject(u,{targetZ:t});return m&&"panByPosition3D"in h&&"function"==typeof h.panByPosition3D?{position:[0,0,t],zoom:d,...h.panByPosition3D(m,u)}:null}}},732864(t,e,i){i.r(e),i.d(e,{_applyStyles:()=>es.Z,Widget:()=>el.x,_CustomProjectionController:()=>eS,_pathShaderWGSL:()=>e_.TX,TerrainController:()=>tK.A,_ComponentState:()=>ec.A,OPERATION:()=>s.qR,_flatten:()=>et.B,log:()=>t8.A,_memoize:()=>ea.A,LightingEffect:()=>l.A,createIterable:()=>t9.X,fp64LowPart:()=>tN.qk,MapView:()=>tD.A,OrbitView:()=>tA.A,FirstPersonController:()=>tQ.A,GlobeViewport:()=>tS.Ay,Tesselator:()=>t7.A,_LayersPass:()=>ti.A,_SunLight:()=>w,_mergeShaders:()=>eo.n,picking:()=>ty.Ay,color:()=>tM.A,GlobeView:()=>tJ,MapController:()=>tB.A,GlobeController:()=>tX,AttributeManager:()=>tu.A,Attribute:()=>tp.A,FirstPersonView:()=>tj.A,OrthographicView:()=>tI.A,project:()=>tr.A,_fillArray:()=>et.R,PostProcessEffect:()=>tl.A,TRANSITION_EVENTS:()=>t3.w,TransitionInterpolator:()=>t4.A,_GlobeViewport:()=>tS.Ay,_LayerColumns:()=>ey.h,_PickLayersPass:()=>td.A,ShadowMapEffect:()=>to,_CameraLight:()=>u,assert:()=>t6.A,_GlobeController:()=>tX,_count:()=>ei.U,_GlobeView:()=>tJ,OrbitController:()=>t0.A,FirstPersonViewport:()=>tv.A,_removeStyles:()=>es.h,UNIT:()=>s.p5,CompositeLayer:()=>tg.A,LinearInterpolator:()=>tE.A,DirectionalLight:()=>h.Z,_compareProps:()=>en.Me,_packNormalizedColor:()=>ee.I,Deck:()=>th.A,Viewport:()=>tw.A,Layer:()=>tm.A,_GPUVectorModel:()=>ed.A,_pathShaderPlugin:()=>e_.Cq,getShaderAssembler:()=>n.cN,pickingPlugin:()=>ty.lT,shadowPlugin:()=>tL.a,_Component:()=>eh.A,_makePathShaderWGSL:()=>e_.AH,FlyToInterpolator:()=>t5.A,_isArrowVector:()=>eL.r,LayerExtension:()=>t2.A,_pathUniforms:()=>ek.B,project32:()=>tC.A,Controller:()=>tV.A,OrthographicViewport:()=>tb.A,PointLight:()=>c.H,_CustomProjectionView:()=>eM,OrthographicController:()=>t1.A,AmbientLight:()=>d.$,OrbitViewport:()=>tP.A,_getMaxBoundsRect:()=>tT.CI,gouraudMaterial:()=>t_.J,shadow:()=>tL.A,phongMaterial:()=>tk.w,_CustomProjectionViewport:()=>ef,DeckRenderer:()=>tf.A,_resolveColumns:()=>eC.S,_deepEqual:()=>er.b,WebMercatorViewport:()=>tx.A,LayerManager:()=>tc.A,View:()=>tz.A,VERSION:()=>o.x});var r,a,o=i(145970),n=i(888976),s=i(609350),l=i(858816),d=i(53302),h=i(137906),c=i(512348),p=i(974334);class u extends c.H{getProjectedLight({layer:t}){let{projectedLight:e}=this,i=t.context.viewport,{coordinateSystem:r,coordinateOrigin:a,modelMatrix:o}=t.props,{cameraPosition:n}=(0,p.aY)({viewport:i,modelMatrix:o,coordinateSystem:r,coordinateOrigin:a});return e.color=this.color,e.intensity=this.intensity,e.position=n,e}}let m=Math.PI/180,g=23.4397*m;function f(t,e,i){var r,a,o,n,s,l,d;let h,c,p,u,{azimuth:f,altitude:w}=(h=m*e,p=function(t){var e;let i,r=(e=m*(357.5291+.98560028*t),i=m*(1.9148*Math.sin(e)+.02*Math.sin(2*e)+3e-4*Math.sin(3*e)),e+i+102.9372*m+Math.PI);return{declination:Math.asin(0*Math.cos(g)+Math.sin(g)*Math.sin(r)),rightAscension:Math.atan2(Math.sin(r)*Math.cos(g)-Math.tan(0)*Math.sin(g),Math.cos(r))}}(c=function(t){return("number"==typeof t?t:t.getTime())/864e5-.5+2440588-2451545}(t)),{azimuth:Math.atan2(Math.sin(o=u=(r=c,a=-(m*i),m*(280.147+360.9856235*r)-a-p.rightAscension)),Math.cos(o)*Math.sin(n=h)-Math.tan(p.declination)*Math.cos(n)),altitude:(s=u,Math.asin(Math.sin(l=h)*Math.sin(d=p.declination)+Math.cos(l)*Math.cos(d)*Math.cos(s)))});return[Math.sin(f)*Math.cos(w),Math.cos(f)*Math.cos(w),-Math.sin(w)]}class w extends h.Z{constructor(t){super(t),this.timestamp=t.timestamp}getProjectedLight({layer:t}){let{viewport:e}=t.context;if(e.crs?.coordinateFrame==="geocentric"){let[t,e,i]=f(this.timestamp,0,0);this.direction=[t,-i,e]}else{let{latitude:t,longitude:i}=e;this.direction=f(this.timestamp,t,i)}return this}}var x=i(755861),S=i(749747),P=i(807578);let b=Object.freeze({low:Object.freeze({cascadeCount:3,directionalMapSize:1024,spotMapSize:512,pointMapSize:256,blockerSampleCount:8,filterSampleCount:12,contactScale:.5,contactStepCount:12}),balanced:Object.freeze({cascadeCount:4,directionalMapSize:1536,spotMapSize:1024,pointMapSize:512,blockerSampleCount:16,filterSampleCount:24,contactScale:.75,contactStepCount:24}),cinematic:Object.freeze({cascadeCount:4,directionalMapSize:2048,spotMapSize:2048,pointMapSize:1024,blockerSampleCount:24,filterSampleCount:48,contactScale:1,contactStepCount:40})}),v=[1,0,0,0,0,1,0,0,0,0,.5,0,0,0,.5,1],M=[1,0,0,0,0,1,0,0,0,1,0,0,0,0,0,1],y={name:"shadow-map",target:"shadowDepth",pass:{clearDepth:1},prepare:(t,{view:e,prepareShadowCasters:i})=>{i?.(e)},draw:(t,{view:e,drawShadowCasters:i})=>{i({...e,renderPass:t})}},C=[{face:"+X",direction:[1,0,0],up:[0,-1,0]},{face:"-X",direction:[-1,0,0],up:[0,-1,0]},{face:"+Y",direction:[0,1,0],up:[0,0,1]},{face:"-Y",direction:[0,-1,0],up:[0,0,-1]},{face:"+Z",direction:[0,0,1],up:[0,-1,0]},{face:"-Z",direction:[0,0,-1],up:[0,-1,0]}],_=0;class k{device;props;inputProps;resources;destroyed=!1;constructor(t,e={}){if("webgpu"!==t.type&&"webgl"!==t.type)throw Error("ShadowMapRenderer requires a WebGPU or WebGL2 device.");this.device=t,this.inputProps={...e},this.props=L(t,this.inputProps),this.resources=z(t,this.props)}setProps(t){var e,i;this.assertNotDestroyed();let r={...this.inputProps,...t},a=L(this.device,r),o=(e=this.props,i=a,e.cascadeCount!==i.cascadeCount||e.directionalLightCapacity!==i.directionalLightCapacity||e.spotLightCapacity!==i.spotLightCapacity||e.pointLightCapacity!==i.pointLightCapacity||e.directionalMapSize!==i.directionalMapSize||e.spotMapSize!==i.spotMapSize||e.pointMapSize!==i.pointMapSize);if(this.inputProps=r,this.props=a,!o)return;let n=this.resources;this.resources=z(this.device,a),A(n)}render(t){this.assertNotDestroyed(),function(t){if(!(t.near>0&&t.far>t.near))throw Error("ShadowCamera requires 0 < near < far.")}(t.camera);let e=t.directionalLights||[],i=t.spotLights||[],r=t.pointLights||[];R("directional",e.length,this.props.directionalLightCapacity),R("spot",i.length,this.props.spotLightCapacity),R("point",r.length,this.props.pointLightCapacity);let a=[],o=e.map(e=>{var i,r;let a;return i=e,r=t.camera,a=$(i.shadowDistance??r.far,r.near,r.far),{direction:W(i.direction),shadowDistance:a,casterDistance:i.casterDistance??a,sourceAngularRadius:i.sourceAngularRadius??.00465,cascadeSplitLambda:i.cascadeSplitLambda??.5,cascadeBlendFraction:i.cascadeBlendFraction??.1,farFadeFraction:i.farFadeFraction??.1,normalBias:i.normalBias??.04,depthBias:i.depthBias??2,depthBiasSlopeScale:i.depthBiasSlopeScale??2,strength:$(i.strength??1,0,1)}}),n=o.map((e,i)=>{let r=E(function(t,e,i,r=.5){if(!(t>0&&e>t))throw Error("Cascade split range requires 0 < near < far.");if(!Number.isInteger(i)||i<1||i>4)throw Error("Cascade count must be an integer from 1 to 4.");let a=$(r,0,1),o=[];for(let r=1;r<=i;r++){let n=r/i,s=t*Math.pow(e/t,n),l=t+(e-t)*n;o.push(l*(1-a)+s*a)}return o}(t.camera.near,e.shadowDistance,this.props.cascadeCount,e.cascadeSplitLambda),e.shadowDistance),o=function(t,e,i,r,a){let o=new S.k(t.projectionMatrix).multiplyRight(t.viewMatrix).invert(),n=q(o,"zero-to-one"===t.clipDepth?0:-1),s=q(o,1),l=W(e.direction),d=[],h=t.near;for(let o=0;o<r;o++){let r=i[o],u=(h-t.near)/(t.far-t.near),m=(r-t.near)/(t.far-t.near),g=[];for(let t=0;t<4;t++)g.push(Y(n[t],s[t],u)),g.push(Y(n[t],s[t],m));let f=function(t){let e=[0,0,0];for(let i of t)e[0]+=i[0],e[1]+=i[1],e[2]+=i[2];return G(e,1/t.length)}(g),w=0;for(let t of g){var c,p;w=Math.max(w,(c=f,p=t,Math.hypot(c[0]-p[0],c[1]-p[1],c[2]-p[2])))}let x=2*(w=Math.ceil(16*w)/16)/a,P=G(l,-1),b=Math.abs(P[1])>.99?[0,0,1]:[0,1,0],M=W(X(P,b)),y=W(X(M,P)),C=H(f,M),_=H(f,y),k=Z(f,Z(G(M,Math.round(C/x)*x-C),G(y,Math.round(_/x)*x-_))),L=Z(k,G(l,w+e.casterDistance)),z=new S.k().lookAt({eye:L,center:k,up:y}),D=new S.k(v).multiplyRight(new S.k().ortho({left:-w,right:w,bottom:-w,top:w,near:.01,far:2*w+e.casterDistance}));d.push({camera:{viewMatrix:z,projectionMatrix:D,near:.01,far:2*w+e.casterDistance,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(D).multiplyRight(z)}),h=r}return d}(t.camera,e,r,this.props.cascadeCount,this.props.directionalMapSize);return a.push(...o),o.forEach((r,a)=>{this.renderView({framebuffer:this.resources.directionalFramebuffers[i*this.props.cascadeCount+a],view:r,type:"directional",lightIndex:i,cascadeIndex:a,mapSize:this.props.directionalMapSize,light:e,drawShadowCasters:t.drawShadowCasters,prepareShadowCasters:t.prepareShadowCasters})}),r}),s=i.map(t=>{var e;let i,r,a,o;return r=Math.abs((i=W((e=I(t)).direction))[1])>.99?[0,0,1]:[0,1,0],a=new S.k().lookAt({eye:e.position,center:Z(e.position,i),up:r}),{camera:{viewMatrix:a,projectionMatrix:o=new S.k(v).multiplyRight(new S.k().perspective({fovy:2*e.outerConeAngle,aspect:1,near:e.nearPlane,far:e.range})),near:e.nearPlane,far:e.range,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(o).multiplyRight(a)}});s.forEach((e,r)=>{this.renderView({framebuffer:this.resources.spotFramebuffers[r],view:e,type:"spot",lightIndex:r,mapSize:this.props.spotMapSize,light:I(i[r]),drawShadowCasters:t.drawShadowCasters,prepareShadowCasters:t.prepareShadowCasters})});let l=r.flatMap(t=>(function(t,e=!1){let i=new S.k(v).multiplyRight(new S.k().perspective({fovy:(0,P.F2)(90),aspect:1,near:t.nearPlane,far:t.range}));return e&&i.multiplyLeft(new S.k().scale([1,-1,1])),C.map(e=>{let r=new S.k().lookAt({eye:t.position,center:Z(t.position,e.direction),up:e.up});return{camera:{viewMatrix:r,projectionMatrix:i,near:t.nearPlane,far:t.range,clipDepth:"zero-to-one"},viewProjectionMatrix:new S.k(i).multiplyRight(r)}})})(F(t),"webgpu"===this.device.type));return r.forEach((e,i)=>{let r=F(e);for(let e=0;e<6;e++){let a=6*i+e;this.renderView({framebuffer:this.resources.pointFramebuffers[a],view:l[a],type:"point",lightIndex:i,pointFace:C[e].face,mapSize:this.props.pointMapSize,light:r,drawShadowCasters:t.drawShadowCasters,prepareShadowCasters:t.prepareShadowCasters})}}),{quality:this.props.quality,cascadeCount:this.props.cascadeCount,cascadeSplits:n[0]??E([],t.camera.far),directionalCascadeSplits:n,blockerSampleCount:this.props.blockerSampleCount,filterSampleCount:this.props.filterSampleCount,directionalLights:o,spotLights:i.map(I),pointLights:r.map(F),directionalViewProjectionMatrices:U(a.map(t=>t.viewProjectionMatrix),16),spotViewProjectionMatrices:U(s.map(t=>t.viewProjectionMatrix),4),pointViewProjectionMatrices:U(l.map(t=>t.viewProjectionMatrix),24),directionalShadowTexture:this.resources.directionalTexture,spotShadowTexture:this.resources.spotTexture,pointShadowTexture:this.resources.pointTexture,comparisonSampler:this.resources.comparisonSampler,nonFilteringSampler:this.resources.nonFilteringSampler}}destroy(){this.destroyed||(this.destroyed=!0,A(this.resources))}renderView(t){let e=Object.freeze({depthWriteEnabled:!0,depthCompare:"less-equal",depthBias:t.light.depthBias,depthBiasSlopeScale:t.light.depthBiasSlopeScale,cullMode:"back",frontFace:"point"===t.type&&"webgpu"===this.device.type?"cw":"ccw"}),i={framebuffer:t.framebuffer,type:t.type,lightIndex:t.lightIndex,cascadeIndex:t.cascadeIndex,pointFace:t.pointFace,camera:t.view.camera,viewProjectionMatrix:t.view.viewProjectionMatrix,mapSize:t.mapSize,rasterParameters:e};!function(t,e){let{commandEncoder:i,frame:r}=e;t.prepare?.(i,r);let a=i.beginRenderPass({...t.pass,...t.getPassProps?.(r),id:e.id??t.name,framebuffer:e.framebuffers[t.target]});try{return t.draw(a,r)}finally{a.end()}}(y,{commandEncoder:this.device.commandEncoder,id:J(t.type+"-shadow-pass"),framebuffers:{shadowDepth:t.framebuffer},frame:{view:i,drawShadowCasters:t.drawShadowCasters,prepareShadowCasters:t.prepareShadowCasters}})}assertNotDestroyed(){if(this.destroyed)throw Error("ShadowMapRenderer has been destroyed.")}}function L(t,e){let i=e.quality||"balanced",r=b[i];if(!r)throw Error(`Unknown shadow quality: ${String(i)}.`);let a={quality:i,directionalLightCapacity:e.directionalLightCapacity??1,spotLightCapacity:e.spotLightCapacity??1,pointLightCapacity:e.pointLightCapacity??1,directionalMapSize:e.directionalMapSize??r.directionalMapSize,spotMapSize:e.spotMapSize??r.spotMapSize,pointMapSize:e.pointMapSize??r.pointMapSize,cascadeCount:r.cascadeCount,blockerSampleCount:r.blockerSampleCount,filterSampleCount:r.filterSampleCount};T("directionalLightCapacity",a.directionalLightCapacity,4),T("spotLightCapacity",a.spotLightCapacity,4),T("pointLightCapacity",a.pointLightCapacity,4),B(t,"directionalMapSize",a.directionalMapSize),B(t,"spotMapSize",a.spotMapSize),B(t,"pointMapSize",a.pointMapSize);let o=Math.max(6,6*a.pointLightCapacity);if(o>t.limits.maxTextureArrayLayers)throw Error(`pointLightCapacity requires ${o} array layers, exceeding the device limit ${t.limits.maxTextureArrayLayers}.`);return a}function z(t,e){let i=Math.max(1,e.directionalLightCapacity*e.cascadeCount),r=Math.max(1,e.spotLightCapacity),a=Math.max(6,6*e.pointLightCapacity),o=t.createSampler({id:J("shadow-comparison-sampler"),type:"comparison-sampler",compare:"less-equal",minFilter:"linear",magFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge"}),n=t.createSampler({id:J("shadow-depth-sampler"),minFilter:"nearest",magFilter:"nearest",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge"}),s=D(t,"directional-shadow-map","2d-array",e.directionalMapSize,i,n),l=D(t,"spot-shadow-map","2d-array",e.spotMapSize,r,n),d=D(t,"point-shadow-map","webgpu"===t.type?"cube-array":"2d-array",e.pointMapSize,a,n),h=[],c=j(t,s,e.directionalMapSize,i,h),p=j(t,l,e.spotMapSize,r,h),u=j(t,d,e.pointMapSize,a,h);return{directionalTexture:s,spotTexture:l,pointTexture:d,comparisonSampler:o,nonFilteringSampler:n,directionalFramebuffers:c,spotFramebuffers:p,pointFramebuffers:u,attachmentViews:h}}function D(t,e,i,r,a,o){return t.createTexture({id:J(e),dimension:i,format:"depth32float",width:r,height:r,depth:a,sampler:o,usage:x.g.SAMPLE|x.g.RENDER})}function j(t,e,i,r,a){return Array.from({length:r},(r,o)=>{let n=e.createView({id:J("shadow-layer-view"),format:e.format,dimension:"2d",baseMipLevel:0,mipLevelCount:1,baseArrayLayer:o,arrayLayerCount:1});return a.push(n),t.createFramebuffer({id:J("shadow-layer-framebuffer"),width:i,height:i,colorAttachments:[],depthStencilAttachment:n})})}function A(t){for(let e of[...t.directionalFramebuffers,...t.spotFramebuffers,...t.pointFramebuffers])e.destroy();for(let e of t.attachmentViews)e.destroy();t.directionalTexture.destroy(),t.spotTexture.destroy(),t.pointTexture.destroy(),t.comparisonSampler.destroy(),t.nonFilteringSampler.destroy()}function I(t){if(N("Spot shadow",t.range),!(t.outerConeAngle>0&&t.outerConeAngle<Math.PI/2))throw Error("Spot shadow outerConeAngle must be between 0 and PI / 2 radians.");return{position:[...t.position],direction:W(t.direction),range:t.range,outerConeAngle:t.outerConeAngle,nearPlane:V(t.nearPlane,t.range),sourceRadius:t.sourceRadius??.2,normalBias:t.normalBias??.025,depthBias:t.depthBias??2,depthBiasSlopeScale:t.depthBiasSlopeScale??2,strength:$(t.strength??1,0,1)}}function F(t){return N("Point shadow",t.range),{position:[...t.position],range:t.range,nearPlane:V(t.nearPlane,t.range),sourceRadius:t.sourceRadius??.2,normalBias:t.normalBias??.025,depthBias:t.depthBias??2,depthBiasSlopeScale:t.depthBiasSlopeScale??2,strength:$(t.strength??1,0,1)}}function V(t,e){let i=t??Math.max(.1,e/1e3);if(!(i>0&&i<e))throw Error("Shadow nearPlane must be greater than zero and less than range.");return i}function T(t,e,i){if(!Number.isInteger(e)||e<0||e>i)throw Error(`${t} must be an integer from 0 to ${i}.`)}function B(t,e,i){if(!Number.isInteger(i)||i<1||i>t.limits.maxTextureDimension2D)throw Error(`${e} must be a positive integer no greater than ${t.limits.maxTextureDimension2D}.`)}function R(t,e,i){if(e>i)throw Error(`${t} shadow light count ${e} exceeds configured capacity ${i}.`)}function N(t,e){if(!(e>0&&Number.isFinite(e)))throw Error(`${t} range must be a finite positive number.`)}function E(t,e){let i=t.slice(0,4);for(;i.length<4;)i.push(i[i.length-1]??e);return i}function U(t,e){let i=t.slice(0,e);for(;i.length<e;)i.push(M);return i}function q(t,e){return[O(t,[-1,-1,e]),O(t,[1,-1,e]),O(t,[1,1,e]),O(t,[-1,1,e])]}function O(t,e){let i=e[0],r=e[1],a=e[2],o=t[3]*i+t[7]*r+t[11]*a+t[15];return[(t[0]*i+t[4]*r+t[8]*a+t[12])/o,(t[1]*i+t[5]*r+t[9]*a+t[13])/o,(t[2]*i+t[6]*r+t[10]*a+t[14])/o]}function W(t){let e=Math.hypot(t[0],t[1],t[2]);if(!(e>0))throw Error("Shadow light direction must be non-zero.");return[t[0]/e,t[1]/e,t[2]/e]}function Z(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function G(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function H(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function X(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Y(t,e,i){return[t[0]+(e[0]-t[0])*i,t[1]+(e[1]-t[1])*i,t[2]+(e[2]-t[2])*i]}function $(t,e,i){return Math.max(e,Math.min(i,t))}function J(t){return _+=1,`${t}-${_}`}let K=`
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
`;function tt(t,e,i){let r=t.slice(0,e);for(;r.length<e;)r.push(i);return r}var te=i(441534),ti=i(940920),tr=i(452948);let ta={name:"deckShadowMap",module:{name:"deckShadowMap",source:`
struct DeckShadowMapUniforms {
  caster: i32,
  matrix: mat4x4f,
  viewMatrix: mat4x4f,
  color: vec4f,
  commonOrigin: vec3f,
  unitsPerMeter: f32,
};
@group(0) @binding(auto) var<uniform> deckShadowMap: DeckShadowMapUniforms;
`,dependencies:[tr.A,{name:"shadow",source:Q,fs:K,props:{},uniforms:{},bindings:{},uniformTypes:{directionalLightCount:"i32",spotLightCount:"i32",pointLightCount:"i32",cascadeCount:"i32",blockerSampleCount:"i32",filterSampleCount:"i32",directionalCascadeSplits:["vec4<f32>",4],directionalViewProjectionMatrices:["mat4x4<f32>",16],spotViewProjectionMatrices:["mat4x4<f32>",4],pointViewProjectionMatrices:["mat4x4<f32>",24],directionalLights:[{direction:"vec3<f32>",strength:"f32",normalBias:"f32",sourceAngularRadius:"f32",cascadeBlendFraction:"f32",farFadeFraction:"f32",shadowDistance:"f32"},4],spotLights:[{position:"vec3<f32>",range:"f32",direction:"vec3<f32>",outerConeCos:"f32",sourceRadius:"f32",normalBias:"f32",strength:"f32",nearPlane:"f32"},4],pointLights:[{position:"vec3<f32>",range:"f32",sourceRadius:"f32",normalBias:"f32",strength:"f32",nearPlane:"f32"},4]},bindingLayout:[{name:"shadow",group:2},{name:"directionalShadowTexture",group:2},{name:"spotShadowTexture",group:2},{name:"pointShadowTexture",group:2},{name:"shadowComparisonSampler",group:2}],getUniforms:t=>t.directionalLights&&t.spotLights&&t.pointLights&&t.cascadeSplits&&t.directionalViewProjectionMatrices&&t.spotViewProjectionMatrices&&t.pointViewProjectionMatrices&&t.directionalShadowTexture&&t.spotShadowTexture&&t.pointShadowTexture&&t.nonFilteringSampler&&t.comparisonSampler?{directionalLightCount:t.directionalLights.length,spotLightCount:t.spotLights.length,pointLightCount:t.pointLights.length,cascadeCount:t.cascadeCount,blockerSampleCount:t.blockerSampleCount,filterSampleCount:t.filterSampleCount,directionalCascadeSplits:tt(t.directionalCascadeSplits??[t.cascadeSplits],4,[0,0,0,0]),directionalViewProjectionMatrices:t.directionalViewProjectionMatrices,spotViewProjectionMatrices:t.spotViewProjectionMatrices,pointViewProjectionMatrices:t.pointViewProjectionMatrices,directionalLights:tt(t.directionalLights.map(t=>({direction:t.direction,strength:t.strength??1,normalBias:t.normalBias??.04,sourceAngularRadius:t.sourceAngularRadius??.00465,cascadeBlendFraction:t.cascadeBlendFraction??.1,farFadeFraction:t.farFadeFraction??.1,shadowDistance:t.shadowDistance??1})),4,{direction:[0,1,0],strength:0,normalBias:0,sourceAngularRadius:0,cascadeBlendFraction:0,farFadeFraction:0,shadowDistance:1}),spotLights:tt(t.spotLights.map(t=>({position:t.position,range:t.range,direction:t.direction,outerConeCos:Math.cos(t.outerConeAngle),sourceRadius:t.sourceRadius??.2,normalBias:t.normalBias??.025,strength:t.strength??1,nearPlane:t.nearPlane??.1})),4,{position:[0,0,0],range:1,direction:[0,-1,0],outerConeCos:1,sourceRadius:0,normalBias:0,strength:0,nearPlane:.1}),pointLights:tt(t.pointLights.map(t=>({position:t.position,range:t.range,sourceRadius:t.sourceRadius??.2,normalBias:t.normalBias??.025,strength:t.strength??1,nearPlane:t.nearPlane??.1})),4,{position:[0,0,0],range:1,sourceRadius:0,normalBias:0,strength:0,nearPlane:.1}),directionalShadowTexture:t.directionalShadowTexture,spotShadowTexture:t.spotShadowTexture,pointShadowTexture:t.pointShadowTexture,..."webgpu"===t.directionalShadowTexture.device.type?{shadowComparisonSampler:t.comparisonSampler}:{}}:{}}],uniformTypes:{caster:"i32",matrix:"mat4x4<f32>",viewMatrix:"mat4x4<f32>",color:"vec4<f32>",commonOrigin:"vec3<f32>",unitsPerMeter:"f32"}},interStageVariables:{deckShadowMap_position:{type:"vec4<f32>"},deckShadowMap_normal:{type:"vec3<f32>"}},injections:{"wgsl:vs:DECKGL_FILTER_GL_POSITION":`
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
`}};class to{constructor(t){this.props=t,this.id="deck-shadow-map",this.useInPicking=!0}setup({device:t,deck:e}){if("webgpu"!==t.type)throw Error("ShadowMapEffect requires WebGPU");this.renderer=new k(t,{quality:this.props.quality,spotLightCapacity:0,pointLightCapacity:0,spotMapSize:1,pointMapSize:1}),this.fallbackRenderer=new k(t,{directionalMapSize:1,directionalLightCapacity:0,spotLightCapacity:0,pointLightCapacity:0,spotMapSize:1,pointMapSize:1}),this.emptyShadowProps=this.fallbackRenderer.render({camera:{viewMatrix:new te.k,projectionMatrix:new te.k,near:.1,far:1},drawShadowCasters:()=>{}}),this.casterPass=new tn(t),e._addDefaultShaderPlugin(ta)}setProps(t){this.props=t,this.frame=void 0,this.renderer?.setProps({quality:t.quality})}preRender(t){let e=t.viewports[0];if(t.isPicking||!this.renderer||(this.frame=void 0,!e||1!==t.viewports.length||e.subViewports?.length))return;let i=function(t){let{viewMatrix:e,projectionMatrix:i}=t,{unitsPerMeter:r,commonOrigin:a}=ts(t),o=r*Math.hypot(e[8],e[9],e[10]),n=i[10],s=i[14],l=0!==i[11],d=(l?s/(n-1):(s+1)/n)/o,h=(l?s/(n+1):(s-1)/n)/o;return d>0&&h>d&&Number.isFinite(h)?{viewMatrix:new te.k().scale(1/o).multiplyRight(e).translate(a).scale(r),projectionMatrix:new te.k(i).scale(o),near:d,far:h}:null}(e);if(!i)return;let[r,a,o]=this.props.direction,{device:n}=this.renderer,s=this.renderer.render({camera:i,directionalLights:[{direction:[-r,-a,-o]}],drawShadowCasters:i=>{this.casterPass.draw(i,e,t,this.emptyShadowProps),i.renderPass.end(),n.submit()}});this.frame={shadow:s,camera:i,viewport:e}}getShaderModuleProps(t,e,i="screen"){let r="screen"===i?this.frame:void 0;return{shadow:r?.shadow??this.emptyShadowProps,deckShadowMap:{caster:0,viewMatrix:r?.camera.viewMatrix,color:this.props.shadowColor??[0,0,0,.6],...ts(r?.viewport)}}}cleanup({deck:t}){this.renderer?.destroy(),this.fallbackRenderer?.destroy(),this.renderer=this.fallbackRenderer=void 0,this.casterPass=void 0,this.emptyShadowProps=void 0,this.frame=void 0,t._removeDefaultShaderPlugin(ta)}}class tn extends ti.A{constructor(){super(...arguments),this.rasterParameters={}}draw(t,e,i,r){this.rasterParameters=t.rasterParameters,this._drawIntoPass(t.renderPass,e,{...i,pass:"shadow",target:t.framebuffer,effects:void 0,shaderModuleProps:{shadow:r,deckShadowMap:{caster:1,matrix:t.viewProjectionMatrix,...ts(e)}}})}shouldDrawLayer(t){return!1!==t.props.shadowEnabled&&t.props.operation.includes("draw")}getLayerParameters(t){return{...t.props.parameters,...this.rasterParameters,blend:!1,cullMode:"none"}}}function ts(t){return{commonOrigin:t?.center??[0,0,0],unitsPerMeter:t?.getDistanceScales().unitsPerMeter[2]??1}}var tl=i(157904),td=i(892189),th=i(557716),tc=i(645186),tp=i(435204),tu=i(306903),tm=i(666260),tg=i(259452),tf=i(143360),tw=i(347345),tx=i(155837),tS=i(928193),tP=i(221378),tb=i(895896),tv=i(782678),tM=i(846487),ty=i(119754),tC=i(284175),t_=i(487238),tk=i(378168),tL=i(158373),tz=i(512041),tD=i(445800),tj=i(104856),tA=i(975842),tI=i(453374),tF=i(331609),tV=i(794717),tT=i(558532),tB=i(297564),tR=i(460676),tN=i(25667),tE=i(570053),tU=i(232042),tq=i(113623);let tO=Math.PI/180,tW=180/Math.PI;function tZ(t,e=0){let i=Math.min(180,t)*tO;return 2*tS.rf*Math.sin(i/2)*Math.pow(2,e)}function tG(t,e=0){return 2*Math.asin(Math.min(1,t/Math.pow(2,e)/tS.rf/2))*tW}class tH extends tB.y{constructor(t){let{startPanPos:e,startPanCameraFrame:i,startPanAngularRate:r,startPanLockBearing:a,...o}=t;o.normalize=!1,super(o);let n=this._state;void 0!==e&&(n.startPanPos=e),void 0!==i&&(n.startPanCameraFrame=i),void 0!==r&&(n.startPanAngularRate=r),void 0!==a&&(n.startPanLockBearing=a)}panStart({pos:t}){let{latitude:e,longitude:i,zoom:r,bearing:a=0}=this.getViewportProps(),o=tU.qz.cameraFrame(i,e,a),n=1>Math.abs(a);n&&(o.axisHorizontal=[0,0,1]);let s=Math.pow(2,r-(0,tU.bl)(e,!0));return this._getUpdatedState({startPanPos:t,startPanCameraFrame:o,startPanAngularRate:.25/s*tO,startPanLockBearing:n,startZoom:r})}pan({pos:t,startPos:e}){let i=this.getState(),r=i.startPanPos||e;if(!r)return this;let a=i.startPanCameraFrame,o=i.startPanAngularRate,n=i.startZoom??this.getViewportProps().zoom;if(!a||!o)return this;let s=r[0]-t[0],l=r[1]-t[1],d=s*o,h=-l*o,c=i.startPanLockBearing;if(c){d=s*o/Math.max(Math.cos(a.latitude*tO),.25);let t=(tq.aH-a.latitude)*tO,e=-(tq.aH+a.latitude)*tO;h=(0,tF.qE)(h,e,t)}let p=tU.qz.rotateFrame(a,d,h,c),u=n+(0,tU.bl)(p.latitude,!0)-(0,tU.bl)(a.latitude,!0);return this._getUpdatedState({longitude:p.longitude,latitude:p.latitude,bearing:p.bearing,zoom:u})}panEnd(){return this._getUpdatedState({startPanPos:null,startPanCameraFrame:null,startPanAngularRate:null,startPanLockBearing:null,startZoom:null})}_panFromCenter(t){let{width:e,height:i}=this.getViewportProps(),r=[e/2,i/2];return this.panStart({pos:r}).pan({pos:[r[0]+t[0],r[1]+t[1]]}).panEnd()}applyConstraints(t){let e=t[tR.y];delete t[tR.y];let{latitude:i,maxBounds:r}=t;if(t.zoom=this._constrainZoom(t.zoom,t),e){let i=this.makeViewport(t);Object.assign(t,i.panByPosition(e.position,e.screenPosition))}(t.longitude<-180||t.longitude>180)&&(t.longitude=(0,tN.zi)(t.longitude+180,360)-180),t.latitude=(0,tF.qE)(t.latitude,-90,90),(t.bearing<-180||t.bearing>180)&&(t.bearing=(0,tN.zi)(t.bearing+180,360)-180),t.pitch=(0,tF.qE)(t.pitch,t.minPitch,t.maxPitch);let a=r?(0,tT.CI)(t.width,t.height,t.maxBoundsPadding):null;if(r&&a&&(a.width>=0&&(t.longitude=(0,tF.qE)(t.longitude,r[0][0],r[1][0])),a.height>=0&&(t.latitude=(0,tF.qE)(t.latitude,r[0][1],r[1][1]))),r&&a){let e=this.makeViewport({...t,bearing:0,pitch:0}),o=(0,tT.jo)(e,[t.longitude,t.latitude],a),n=t.zoom-(0,tU.bl)(i),s=r[1][0]-r[0][0],l=r[1][1]-r[0][1];if(a.height>=0&&l>0&&l<180){let e=Math.min(tG(a.height,n),l),i=a.height?e*o.bottom/a.height:tG(o.bottom,n),s=a.height?e*o.top/a.height:tG(o.top,n);t.latitude=(0,tF.qE)(t.latitude,r[0][1]+i,r[1][1]-s)}if(a.width>=0&&s>0&&s<360){let e=Math.min(tG(a.width/Math.cos(t.latitude*tO),n),s),i=a.width?e*o.left/a.width:tG(o.left/Math.cos(t.latitude*tO),n),l=a.width?e*o.right/a.width:tG(o.right/Math.cos(t.latitude*tO),n);t.longitude=(0,tF.qE)(t.longitude,r[0][0]+i,r[1][0]-l)}}return t.latitude!==i&&(t.zoom+=(0,tU.bl)(t.latitude,!0)-(0,tU.bl)(i,!0)),t}_constrainZoom(t,e){e||(e=this.getViewportProps());let{maxZoom:i,maxBounds:r}=e,{minZoom:a}=e;if(null!==r&&e.width>0&&e.height>0){let t=(0,tT.CI)(e.width,e.height,e.maxBoundsPadding),o=r[0][1],n=r[1][1],s=Math.sign(o)===Math.sign(n)?Math.min(Math.abs(o),Math.abs(n)):0,l=(0,tU.bl)(0),d=tZ(r[1][0]-r[0][0])*Math.cos(s*tO),h=tZ(r[1][1]-r[0][1]);t.width>0&&d>0&&(a=Math.max(a,Math.log2(t.width/d)+l)),t.height>0&&h>0&&(a=Math.max(a,Math.log2(t.height/h)+l)),a>i&&(a=i)}let o=(0,tU.bl)(e.latitude,!0)-(0,tU.bl)(0,!0);return(0,tF.qE)(t,a+o,i+o)}}class tX extends tV.A{constructor(){super(...arguments),this.ControllerState=tH,this.transition={transitionDuration:300,transitionInterpolator:new tE.A({transitionProps:{compare:["longitude","latitude","zoom","bearing","pitch"],required:["longitude","latitude","zoom"]}})},this.dragMode="pan",this._panHistory=[]}getZoomPosition(t){let e=super.getZoomPosition(t),i=this.makeViewport(this.controllerState.getViewportProps());return!(i instanceof tS.Ay)||i.getZoomAnchorStrength(e)>0?e:i.project([i.longitude,i.latitude])}_onPanStart(t){return this._panHistory=[],super._onPanStart(t)}_onMultiPanStart(t){return this._panHistory=[],super._onMultiPanStart(t)}_onPanMove(t){if(!this.dragPan)return!1;let e=this.getCenter(t),i=this.controllerState.pan({pos:e});this.updateViewport(i,{transitionDuration:0},{isDragging:!0,isPanning:!0});let{longitude:r,latitude:a}=i.getViewportProps();return this._panHistory.push({longitude:r,latitude:a,timestamp:Date.now()}),this._panHistory.length>5&&this._panHistory.shift(),!0}_onPanMoveEnd(t){let{inertia:e}=this;if(this.dragPan&&e&&this._panHistory.length>=2){let t=this._panHistory[0],i=this._panHistory[this._panHistory.length-1],r=i.timestamp-t.timestamp;if(r>0){let a=this.controllerState.getViewportProps(),o=this.controllerState.getState(),n=tU.qz.angularDistance(t,i)/r;if(n>1e-6){let s,l,d,h=n*e/2;if(o.startPanLockBearing){let o=i.longitude-t.longitude;o>180?o-=360:o<-180&&(o+=360);let n=i.latitude-t.latitude,h=o/r;l=a.longitude+h*e/2,d=(0,tF.qE)(a.latitude+n/r*e/2,-90,90),s=new tU.NY({targetLongitude:l})}else{let e=tU.qz.greatCircleAxis(t,i),r=tU.qz.cameraFrame(a.longitude,a.latitude,a.bearing||0),o=tU.qz.rotateFrame({...r,axisHorizontal:e},h,0);l=o.longitude,d=(0,tF.qE)(o.latitude,-90,90),s=new tU.NY({axis:e,totalAngle:h})}let c=this.controllerState.panEnd();return this.updateViewport(c,{transitionInterpolator:s,transitionDuration:e,transitionEasing:tU.bn,longitude:l,latitude:d},{isDragging:!1,isPanning:!0}),this._panHistory=[],!0}}}this._panHistory=[];let i=this.controllerState.panEnd();return this.updateViewport(i,null,{isDragging:!1,isPanning:!1}),!0}}let tY={cullMode:"back"};class t$ extends tz.A{constructor(t={}){super({...t,parameters:{...tY,...t.parameters}})}getViewportType(t){return t.zoom>12?tx.A:tS.Ay}get ControllerType(){return tX}}t$.displayName="GlobeView";let tJ=t$;var tK=i(462517),tQ=i(674866),t0=i(627698),t1=i(654024),t2=i(518742),t3=i(835560),t4=i(278715),t5=i(549822),t8=i(603459),t6=i(824067),t9=i(953439),t7=i(544941),et=i(338055),ee=i(597506),ei=i(410062),er=i(907914),ea=i(982417),eo=i(466540),en=i(512294),es=i(465640),el=i(266347),ed=i(188599),eh=i(763908),ec=i(701339),ep=i(868767),eu=i(960275);let em=512/40075016.6855;class eg extends tw.A{constructor(t){let e,{crs:i,center:r=[0,0,0],pitch:a=0,bearing:o=0,zoom:n=0}=t,s=[i.xUnit,i.yUnit,i.zUnit].map(t=>t.metersPerUnit);if(!s.every(t=>"number"==typeof t&&Number.isFinite(t)&&t>0))throw Error("CustomProjectionViewport requires linear CRS axes");let l=s.map(t=>t*em),d=i.converter.WGS84,h=[r[0],r[1],0],c=ew(i,[(e=d.from(d.normalize(h)))[0],e[1],e[2]??0],l)||[em,em,em],p=t.height||1,u=t.width||1,m=(0,tq.Os)(1.5),{top:g=0,bottom:f=0}=t.padding||{},w=[0,Math.max(0,Math.min(p,(g+p-f)/2))-p/2];super({...t,crs:i,width:u,height:p,modelMatrix:null,position:h,distanceScales:{unitsPerWorldUnit:l,unitsPerMeter:c},zoom:n,fovy:m,viewMatrix:(0,tq.rY)({height:p,pitch:a,bearing:o,scale:2**n,altitude:1.5}),...(0,tq.om)({width:u,height:p,pitch:a,scale:2**n,fovy:m,offset:w,nearZMultiplier:.1,farZMultiplier:1.01})}),this.crs=i,this.pitch=a,this.bearing=o,this.isGeospatial=!0,this.signature=JSON.stringify([i.signature,this.resolution]),this.sizeScaleSignature=JSON.stringify([i.signature,i.renderingBounds]);let[[x,S],[P,b]]=i.renderingBounds,v=[x,S,P,b].every(Number.isFinite)&&P>x&&b>S,M=512/(P-x),y=512/(b-S);this.sizeScaleTransform=v?[M,y,-x*M,-S*y]:[0,0,-1,-1]}get projectionSignature(){return this.signature}get projectionMode(){return eu.K.CUSTOM_GEOSPATIAL}getSizeScaleData(t=64){let[[e,i],[r,a]]=this.crs.renderingBounds,o=new Float32Array(t*t*4);if(![e,i,r,a].every(Number.isFinite))return o;for(let n=0;n<t;n++)for(let s=0;s<t;s++){let l=[e+(s+.5)/t*(r-e),i+(n+.5)/t*(a-i),0],d=ew(this.crs,l,this.distanceScales.unitsPerWorldUnit);if(!d)continue;let h=Math.fround(d[2]/this.distanceScales.unitsPerWorldUnit[0]),c=d[2]/this.distanceScales.unitsPerWorldUnit[2];o.set([h,0,0,c],(n*t+s)*4)}let n=512/t,s=(e,i)=>e>=0&&e<t&&i>=0&&i<t?o[(i*t+e)*4]:0,l=(t,e,i,r)=>{let a=s(t,e),o=s(t-i,e-r),l=s(t+i,e+r);if(o>0&&l>0)return(l-o)/(2*n);if(l>0){let o=s(t+2*i,e+2*r);return o>0?(-3*a+4*l-o)/(2*n):(l-a)/n}if(o>0){let l=s(t-2*i,e-2*r);return l>0?(3*a-4*o+l)/(2*n):(a-o)/n}return 0};for(let e=0;e<t;e++)for(let i=0;i<t;i++){let r=(e*t+i)*4;o[r]>0&&(o[r+1]=l(i,e,1,0),o[r+2]=l(i,e,0,1))}let d=o.slice();for(let e=0;e<t;e++)for(let i=0;i<t;i++){let r=(e*t+i)*4;if(o[r]>0)continue;let a=1/0;for(let l=-1;l<=1;l++)for(let h=-1;h<=1;h++){let c=h*h+l*l;if(c>=a||0>=s(i+h,e+l))continue;let p=((e+l)*t+i+h)*4,u=Math.fround(o[p]-n*(h*o[p+1]+l*o[p+2]));u>0&&Number.isFinite(u)&&(a=c,d.set([u,o[p+1],o[p+2],o[p+3]*u/o[p]],r))}}return d}projectFlat(t){return[t[0]*this.distanceScales.unitsPerWorldUnit[0],t[1]*this.distanceScales.unitsPerWorldUnit[1]]}unprojectFlat(t){return[t[0]/this.distanceScales.unitsPerWorldUnit[0],t[1]/this.distanceScales.unitsPerWorldUnit[1]]}unproject(t,e={}){let{targetZ:i}=e,r=super.unproject(t,{...e,targetZ:void 0===i?void 0:i/this.crs.zUnit.metersPerUnit});return!Number.isFinite(t[2])&&Number.isFinite(i)&&(r[2]=i),r}projectPosition(t,e={}){if(e.sourceCrs)return this._projectPositionFromCRS(t,e.sourceCrs);let i=this.crs.converter.WGS84,r=i.from(i.normalize(t)),a=this.distanceScales.unitsPerWorldUnit;return[r[0]*a[0],r[1]*a[1],(r[2]??0)*a[2]]}unprojectPosition(t){try{let e=this.crs.converter.WGS84.to(t.slice(0,3).map((t,e)=>t/this.distanceScales.unitsPerWorldUnit[e])),i=[e[0],e[1],e[2]??0];return i.every(Number.isFinite)?i:[NaN,NaN,NaN]}catch{return[NaN,NaN,NaN]}}getDistanceScales(t){if(!t)return this.distanceScales;let e=ew(this.crs,t,this.distanceScales.unitsPerWorldUnit);return e?{...this.distanceScales,unitsPerMeter:e,metersPerUnit:e.map(t=>1/t)}:this.distanceScales}panByPosition(t,e){let i=(0,tq.xJ)(e,this.pixelUnprojectionMatrix,0),r=this.projectPosition(t),a=this.unprojectPosition([this.center[0]+r[0]-i[0],this.center[1]+r[1]-i[1],0]),o=a.every(Number.isFinite)?a:this.position;return{center:[o[0],o[1],0]}}}eg.displayName="CustomProjectionViewport";let ef=eg;function ew(t,e,i){let r=t.getRenderingScale(e);return r?r.map((t,e)=>i[e]/t):null}class ex extends tR.A{constructor(t){let{width:e,height:i,pitch:r=0,bearing:a=0,center:o=[0,0,0],zoom:n=0,minPitch:s=0,maxPitch:l=85,minZoom:d=-1/0,maxZoom:h=1/0,maxBounds:c=null,maxBoundsPadding:p=null,startPanPosition:u,startRotatePos:m,startPitch:g,startBearing:f,startZoomPosition:w,startZoom:x}=t;super({width:e,height:i,pitch:r,bearing:a,center:o,zoom:n,minPitch:s,maxPitch:l,minZoom:d,maxZoom:h,maxBounds:c,maxBoundsPadding:p},{startPanPosition:u,startRotatePos:m,startPitch:g,startBearing:f,startZoomPosition:w,startZoom:x},t.makeViewport)}panStart({pos:t}){return this._getUpdatedState({startPanPosition:this._unproject(t)})}pan({pos:t,startPos:e}){let i=this.getState().startPanPosition||this._unproject(e);if(!i)return this;let r=this.makeViewport(this.getViewportProps()),a=this._panByPosition(r,i,t);return this._getUpdatedState(a)}panEnd(){return this._getUpdatedState({startPanPosition:void 0})}rotateStart({pos:t}){return this._getUpdatedState({startRotatePos:t,startPitch:this.getViewportProps().pitch,startBearing:this.getViewportProps().bearing})}rotate({pos:t,deltaAngleX:e=0,deltaAngleY:i=0}){let r,{startRotatePos:a,startPitch:o,startBearing:n}=this.getState();return a&&void 0!==o&&void 0!==n?(r=t?this._getNewRotation(t,a,o,n):{pitch:o+i,bearing:n+e},this._getUpdatedState(r)):this}rotateEnd(){return this._getUpdatedState({startRotatePos:void 0,startPitch:void 0,startBearing:void 0})}shortestPathFrom(t){let e=t.getViewportProps(),i={...this.getViewportProps()},{bearing:r}=i;return Math.abs(r-e.bearing)>180&&(i.bearing=r<0?r+360:r-360),i}zoomStart({pos:t}){return this._getUpdatedState({startZoomPosition:this._unproject(t),startZoom:this.getViewportProps().zoom})}zoom({pos:t,startPos:e,scale:i}){let{startZoom:r,startZoomPosition:a}=this.getState();if(a||(r=this.getViewportProps().zoom,a=this._unproject(e||t)),!a)return this;let o=this._calculateNewZoom({scale:i,startZoom:r}),n=this.makeViewport({...this.getViewportProps(),zoom:o});return this._getUpdatedState({zoom:o,...this._panByPosition(n,a,t)})}zoomEnd(){return this._getUpdatedState({startZoomPosition:void 0,startZoom:void 0})}zoomIn(t=2){return this._getUpdatedState({zoom:this._calculateNewZoom({scale:t})})}zoomOut(t=2){return this._getUpdatedState({zoom:this._calculateNewZoom({scale:1/t})})}moveLeft(t=100){return this._panFromCenter([t,0])}moveRight(t=100){return this._panFromCenter([-t,0])}moveUp(t=100){return this._panFromCenter([0,t])}moveDown(t=100){return this._panFromCenter([0,-t])}rotateLeft(t=15){return this._getUpdatedState({bearing:this.getViewportProps().bearing-t})}rotateRight(t=15){return this._getUpdatedState({bearing:this.getViewportProps().bearing+t})}rotateUp(t=10){return this._getUpdatedState({pitch:this.getViewportProps().pitch+t})}rotateDown(t=10){return this._getUpdatedState({pitch:this.getViewportProps().pitch-t})}_unproject(t){if(!t)return;let e=this.makeViewport(this.getViewportProps()),i=(0,tq.xJ)(t,e.pixelUnprojectionMatrix,0);return i.every(Number.isFinite)?i:void 0}_panByPosition(t,e,i){let r=(0,tq.xJ)(i,t.pixelUnprojectionMatrix,0),a=t.unprojectPosition([t.center[0]+e[0]-r[0],t.center[1]+e[1]-r[1],0]);return{center:a.every(Number.isFinite)?[a[0],a[1],0]:this.getViewportProps().center}}_calculateNewZoom({scale:t,startZoom:e}){void 0===e&&(e=this.getViewportProps().zoom);let i=e+Math.log2(t);return this._constrainZoom(i)}_panFromCenter(t){let{width:e,height:i}=this.getViewportProps();return this.pan({startPos:[e/2,i/2],pos:[e/2+t[0],i/2+t[1]]})}_getUpdatedState(t){return new ex({makeViewport:this.makeViewport,...this.getViewportProps(),...this.getState(),...t})}applyConstraints(t){t.minPitch=(0,tF.qE)(t.minPitch,0,85),t.maxPitch=(0,tF.qE)(t.maxPitch,t.minPitch,85),t.pitch=(0,tF.qE)(t.pitch,t.minPitch,t.maxPitch),t.bearing=(0,tN.zi)(t.bearing+180,360)-180;let e=this._projectMaxBounds(t);if(t.zoom=this._constrainZoom(t.zoom,t,e),t.center=[t.center[0],t.center[1],0],e){let i=(0,tT.CI)(t.width,t.height,t.maxBoundsPadding),r=this.makeViewport({...t,pitch:0,bearing:0}),a=r.center.slice(),[o,n]=(0,tq.VJ)(a,r.pixelProjectionMatrix),s={left:o-i.x,right:i.x+i.width-o,top:n-i.y,bottom:i.y+i.height-n},l=2**t.zoom;if(i.width>=0&&(a[0]=(0,tF.qE)(a[0],e[0][0]+s.left/l,e[1][0]-s.right/l)),i.height>=0&&(a[1]=(0,tF.qE)(a[1],e[0][1]+s.bottom/l,e[1][1]-s.top/l)),a[0]!==r.center[0]||a[1]!==r.center[1]){let e=r.unprojectPosition(a);e.every(Number.isFinite)&&(t.center=[e[0],e[1],0])}}return t}_constrainZoom(t,e=this.getViewportProps(),i=this._projectMaxBounds(e)){let{maxZoom:r}=e,{minZoom:a}=e;if(i&&e.width>0&&e.height>0){let t=(0,tT.CI)(e.width,e.height,e.maxBoundsPadding),o=i[1][0]-i[0][0],n=i[1][1]-i[0][1];t.width>0&&Number.isFinite(o)&&o>0&&(a=Math.max(a,Math.log2(t.width/o))),t.height>0&&Number.isFinite(n)&&n>0&&(a=Math.max(a,Math.log2(t.height/n))),a=Math.min(a,r)}return(0,tF.qE)(t,a,r)}_projectMaxBounds(t){if(!t.maxBounds)return null;let e=this.makeViewport(t),[[i,r],[a,o]]=t.maxBounds,n=[[1/0,1/0],[-1/0,-1/0]];for(let t=0;t<=32;t++){let s=i+(a-i)*t/32,l=r+(o-r)*t/32;for(let t of[[s,r,0],[s,o,0],[i,l,0],[a,l,0]]){let i=e.projectPosition(t);if(Number.isFinite(i[0])&&Number.isFinite(i[1]))for(let t=0;t<2;t++)n[0][t]=Math.min(n[0][t],i[t]),n[1][t]=Math.max(n[1][t],i[t])}}return Number.isFinite(n[0][0])?n:null}_getNewRotation(t,e,i,r){let a=t[0]-e[0],o=t[1]-e[1],n=t[1],s=e[1],{width:l,height:d}=this.getViewportProps(),h=0;o>0?Math.abs(d-s)>5&&(h=o/(s-d)*1.2):o<0&&s>5&&(h=1-n/s),h=(0,tF.qE)(h,-1,1);let{minPitch:c,maxPitch:p}=this.getViewportProps(),u=i;return h>0?u=i+h*(p-i):h<0&&(u=i-h*(c-i)),{pitch:u,bearing:r+a/l*180}}}class eS extends tV.A{constructor(){super(...arguments),this.ControllerState=ex,this.transition={transitionDuration:300,transitionInterpolator:new tE.A(["center","zoom","pitch","bearing"])},this.dragMode="pan"}}var eP=function(t,e,i,r){if("a"===i&&!r)throw TypeError("Private accessor was defined without a getter");if("function"==typeof e?t!==e||!r:!e.has(t))throw TypeError("Cannot read private member from an object whose class did not declare it");return"m"===i?r:"a"===i?r.call(t):r?r.value:e.get(t)},eb=function(t,e,i,r,a){if("m"===r)throw TypeError("Private method is not writable");if("a"===r&&!a)throw TypeError("Private accessor was defined without a setter");if("function"==typeof e?t!==e||!a:!e.has(t))throw TypeError("Cannot write private member to an object whose class did not declare it");return"a"===r?a.call(t,i):a?a.value=i:e.set(t,i),i};class ev extends tz.A{constructor(t){super(t),r.set(this,void 0),a.set(this,void 0)}equals(t){if(this===t)return!0;if(this.constructor!==t.constructor)return!1;let{crs:e,...i}={...this.props,id:this.id},{crs:r,...a}={...t.props,id:t.id};return(0,er.b)(e,r,-1)&&(0,er.b)(i,a,2)}initialize(){if(eP(this,r,"f"))return;if(eP(this,a,"f"))return eP(this,a,"f");let t=(0,ep.rs)(this.props.crs),e=t=>{if(!t||"projected"!==t.coordinateFrame)throw Error("CustomProjectionView requires a projected CRS");eb(this,r,t,"f")};if(t instanceof Promise)return eb(this,a,t.then(e),"f"),eP(this,a,"f");e(t)}getViewportType(){return ef}get ControllerType(){return eS}makeViewport(t){let e=this.filterViewState(t.viewState),i=this.getDimensions(t);if(!i.width||!i.height||!eP(this,r,"f"))return null;let{crs:a,...o}=this.props;return new ef({...e,...o,id:this.id,...i,crs:eP(this,r,"f"),padding:i.padding})}}r=new WeakMap,a=new WeakMap,ev.displayName="CustomProjectionView";let eM=ev;var ey=i(60608),eC=i(67645),e_=i(503984),ek=i(991349),eL=i(877516)},518742(t,e,i){i.d(e,{A:()=>o});var r=i(907914);class a{static get componentName(){return Object.prototype.hasOwnProperty.call(this,"extensionName")?this.extensionName:""}constructor(t){t&&(this.opts=t)}equals(t){return this===t||this.constructor===t.constructor&&(0,r.b)(this.opts,t.opts,1)}getShaders(t){return null}getAggregationShaderProps(t,e){}getSubLayerProps(t){let{defaultProps:e}=t.constructor,i={updateTriggers:{}};for(let t in e)if(t in this.props){let r=e[t],a=this.props[t];i[t]=a,r&&"accessor"===r.type&&(i.updateTriggers[t]=this.props.updateTriggers[t],"function"==typeof a&&(i[t]=this.getSubLayerAccessor(a)))}return i}initializeState(t,e){}updateState(t,e){}onNeedsRedraw(t){}getNeedsPickingBuffer(t){return!1}draw(t,e){}finalizeState(t,e){}}a.defaultProps={},a.extensionName="LayerExtension";let o=a},549822(t,e,i){i.d(e,{A:()=>u});var r=i(278715),a=i(331609),o=i(357201),n=i(113623),s=i(339808);let l=["longitude","latitude","zoom"],d={curve:1.414,speed:1.2};function h(t,e,i){let r=(i=Object.assign({},d,i)).curve,a=t.zoom,o=[t.longitude,t.latitude],l=(0,n.XM)(a),h=e.zoom,c=[e.longitude,e.latitude],p=(0,n.XM)(h-a),u=(0,n.Gw)(o),m=(0,n.Gw)(c),g=s.jb([],m,u),f=Math.max(t.width,t.height),w=f/p,x=s.Bw(g)*l,S=Math.max(x,.01),P=r*r,b=(w*w-f*f+P*P*S*S)/(2*f*P*S),v=(w*w-f*f-P*P*S*S)/(2*w*P*S),M=Math.log(Math.sqrt(b*b+1)-b),y=Math.log(Math.sqrt(v*v+1)-v);return{startZoom:a,startCenterXY:u,uDelta:g,w0:f,u1:x,S:(y-M)/r,rho:r,rho2:P,r0:M,r1:y}}let c={bearing:0,pitch:0,position:[0,0,0]},p={speed:1.2,curve:1.414};class u extends r.A{constructor(t={}){super({compare:["longitude","latitude","zoom","bearing","pitch","position"],extract:["width","height","longitude","latitude","zoom","bearing","pitch","position"],required:["width","height","latitude","longitude","zoom"]}),this.opts={...p,...t}}interpolateProps(t,e,i){let r=function(t,e,i,r){let{startZoom:a,startCenterXY:d,uDelta:c,w0:p,u1:u,S:m,rho:g,rho2:f,r0:w}=h(t,e,r);if(u<.01){let r={longitude:0,latitude:0,zoom:0};for(let a of l){let n=t[a],s=e[a];r[a]=(0,o.Cc)(n,s,i)}return r}let x=i*m,S=Math.cosh(w)/Math.cosh(w+g*x),P=p*((Math.cosh(w)*Math.tanh(w+g*x)-Math.sinh(w))/f)/u,b=a+(0,n.J9)(1/S),v=s.hs([],c,P);s.WQ(v,v,d);let M=(0,n.iV)(v);return{longitude:M[0],latitude:M[1],zoom:b}}(t,e,i,this.opts);for(let o in c)r[o]=(0,a.Cc)(t[o]||c[o],e[o]||c[o],i);return r}getDuration(t,e){let{transitionDuration:i}=e;return"auto"===i&&(i=function(t,e,i){let r,a={...d,...i},{screenSpeed:o,speed:n,maxDuration:s}=a,{S:l,rho:c}=h(t,e,a),p=1e3*l;return r=Number.isFinite(o)?p/(o/c):p/n,Number.isFinite(s)&&r>s?0:r}(t,e,this.opts)),i}}},928193(t,e,i){i.d(e,{Ay:()=>f,rf:()=>m});var r=i(441534),a=i(522581),o=i(929527),n=i(470998),s=i(113623),l=i(347345),d=i(960275),h=i(25667),c=i(232042);let p=Math.PI/180,u=180/Math.PI,m=256;class g extends l.A{constructor(t={}){var e;let i,a,o,n,l,d,h,u,{longitude:g=0,bearing:f=0,pitch:w=0,zoom:x=0,nearZMultiplier:S=.5,farZMultiplier:P=1}=t,{latitude:b=0,height:v,altitude:M=1.5,fovy:y}=t;b=Math.max(Math.min(b,90),-90),v=v||1,y?M=(0,s.wZ)(y):y=(0,s.Os)(M);let C=Math.max(Math.min(b,s.aH),-s.aH),_=Math.pow(2,x-(0,c.bl)(C)),k=w*p,L=t.nearZ??S,z=t.farZ??(M+2*m*_/v/Math.max(Math.cos(k),.1))*P,D=new r.k().lookAt({eye:[0,-M,0],up:[0,0,1]}).rotateX(-k).rotateY(-f*p).rotateX(b*p).rotateZ(-g*p).scale(_/v);super({...t,crs:c.hx,height:v,viewMatrix:D,longitude:g,latitude:b,zoom:x,modelMatrix:t.position?(e=b,i=g*p,a=e*p,o=Math.sin(i),n=Math.cos(i),l=Math.sin(a),d=Math.cos(a),new r.k([n,o,0,0,-o*l,n*l,d,0,o*d,-n*d,l,0,0,0,0,1])):null,distanceScales:(h=m/c.C6,{unitsPerMeter:[h,h,h],unitsPerWorldUnit:[u=Math.PI/180*m,u,h]}),fovy:y,focalDistance:M,near:L,far:z}),this.scale=_,this.latitude=b,this.longitude=g,this.bearing=f,this.pitch=w,this.fovy=y}_getCenter(t,e){return new a.P(e).scale(this.distanceScales.unitsPerMeter).add(this.projectPosition([t.longitude??0,t.latitude??0,0]))}get projectionMode(){return d.K.GLOBE}getDistanceScales(){return this.distanceScales}getBounds(t={}){let e={targetZ:t.z||0},i=this.unproject([0,this.height/2],e),r=this.unproject([this.width/2,0],e),a=this.unproject([this.width,this.height/2],e),o=this.unproject([this.width/2,this.height],e);return a[0]<this.longitude&&(a[0]+=360),i[0]>this.longitude&&(i[0]-=360),[Math.min(i[0],a[0],r[0],o[0]),Math.min(i[1],a[1],r[1],o[1]),Math.max(i[0],a[0],r[0],o[0]),Math.max(i[1],a[1],r[1],o[1])]}_getRayToGlobe(t,{topLeft:e=!0,targetZ:i}={}){let[r,a]=t,n=e?a:this.height-a,{pixelUnprojectionMatrix:s}=this,l=w(s,[r,n,-1,1]),d=w(s,[r,n,1,1]),h=((i||0)/c.C6+1)*m,p=o.uE(o.jb([],l,d)),u=o.uE(l),g=o.uE(d),f=(4*u*g-(p-u-g)**2)/16*4/p;return{rayStartPosition:l,rayEndPosition:d,radius:h,rayLengthSquared:p,rayStartDistanceSquared:u,distanceToCenterSquared:f}}_getRayDistanceToGlobeCenterRatio(t,e){let{distanceToCenterSquared:i,radius:r}=this._getRayToGlobe(t,e);return Math.sqrt(Math.max(0,i))/r}getZoomAnchorStrength(t){let e=this._getRayDistanceToGlobeCenterRatio(t);return e>1.15?0:1-.65*Math.max(0,Math.min(1,(e-.75)/.25))}unproject(t,{topLeft:e=!0,targetZ:i}={}){let r,[a,n,s]=t,l=e?n:this.height-n,{pixelUnprojectionMatrix:d}=this;if(Number.isFinite(s))r=w(d,[a,l,s,1]);else{let{rayStartPosition:a,rayEndPosition:n,radius:s,rayLengthSquared:l,rayStartDistanceSquared:d,distanceToCenterSquared:h}=this._getRayToGlobe(t,{topLeft:e,targetZ:i}),c=(Math.sqrt(d-h)-Math.sqrt(Math.max(0,s*s-h)))/Math.sqrt(l);r=o.Cc([],a,n,c)}let[h,c,p]=this.unprojectPosition(r);return Number.isFinite(s)?[h,c,p]:Number.isFinite(i)?[h,c,i]:[h,c]}projectPosition(t,e={}){if(e.sourceCrs)return this._projectPositionFromCRS(t,e.sourceCrs);let[i,r,a=0]=t,o=i*p,n=r*p,s=Math.cos(n),l=(a/c.C6+1)*m;return[Math.sin(o)*s*l,-Math.cos(o)*s*l,Math.sin(n)*l]}unprojectPosition(t){let[e,i,r]=t,a=o.Il(t);return[Math.atan2(e,-i)*u,Math.asin(r/a)*u,(a/m-1)*c.C6]}projectFlat(t){return t}unprojectFlat(t){return t}panByPosition(t,e,i){if(!i){let i=this.getZoomAnchorStrength(e);if(0===i)return{longitude:this.longitude,latitude:this.latitude};let r=this.unproject(e),a=(0,h.zi)(t[0]-r[0]+180,360)-180;return{longitude:this.longitude+a*i,latitude:Math.max(Math.min(this.latitude+(t[1]-r[1])*i,90),-90)}}let[r,a,o]=t,n=.25/Math.pow(2,this.zoom-(0,c.bl)(this.latitude)),s=r+n*(i[0]-e[0]),l=a-n*(i[1]-e[1]),d={longitude:s,latitude:l=Math.max(Math.min(l,90),-90),zoom:o-(0,c.bl)(a)};return d.zoom+=(0,c.bl)(d.latitude),d}}g.displayName="GlobeViewport";let f=g;function w(t,e){let i=n.Z0([],e,t);return n.hs(i,i,1/i[3]),i}},895896(t,e,i){i.d(e,{A:()=>h});var r=i(347345),a=i(441534),o=i(331609),n=i(339808),s=i(113623);let l=new a.k().lookAt({eye:[0,0,1]});class d extends r.A{constructor(t){let e,{width:i,height:r,near:n=.1,far:s=1e3,zoom:d=0,target:h=[0,0,0],padding:c=null,flipY:p=!0}=t,u=t.zoomX??(Array.isArray(d)?d[0]:d),m=t.zoomY??(Array.isArray(d)?d[1]:d),g=Number.isFinite(t.zoom)?t.zoom:Math.min(u,m),f=Math.pow(2,g);(u!==g||m!==g)&&(e={unitsPerWorldUnit:[Math.pow(2,u)/f,Math.pow(2,m)/f,1]}),super({...t,position:h,viewMatrix:l.clone().scale([f,f*(p?-1:1),f]),projectionMatrix:function({width:t,height:e,near:i,far:r,padding:n}){let s=-t/2,l=t/2,d=-e/2,h=e/2;if(n){let{left:i=0,right:r=0,top:a=0,bottom:c=0}=n,p=(0,o.qE)((i+t-r)/2,0,t)-t/2,u=(0,o.qE)((a+e-c)/2,0,e)-e/2;s-=p,l-=p,d+=u,h+=u}return new a.k().ortho({left:s,right:l,bottom:d,top:h,near:i,far:r})}({width:i||1,height:r||1,padding:c,near:n,far:s}),zoom:g,distanceScales:e}),this.target=h,this.zoomX=u,this.zoomY=m,this.flipY=p}projectFlat([t,e]){let{unitsPerWorldUnit:i}=this.distanceScales;return[t*i[0],e*i[1]]}unprojectFlat([t,e]){let{unitsPerWorldUnit:i}=this.distanceScales;return[t/i[0],e/i[1]]}panByPosition(t,e,i){let r=(0,s.xJ)(e,this.pixelUnprojectionMatrix),a=this.projectFlat(t),o=n.WQ([],a,n.ze([],r)),l=n.WQ([],this.center,o);return{target:this.unprojectFlat(l)}}}d.displayName="OrthographicViewport";let h=d},453374(t,e,i){i.d(e,{A:()=>s});var r=i(512041),a=i(895896),o=i(654024);class n extends r.A{constructor(t={}){super(t)}getViewportType(){return a.A}get ControllerType(){return o.A}}n.displayName="OrthographicView";let s=n},378168(t,e,i){i.d(e,{w:()=>s});var r=i(289907),a=i(825261),o=i(996489),n=i(263484);let s={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[a.x,r.$n],source:o.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:t=>({...s.defaultUniforms,...t})}}}]);
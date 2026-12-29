"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["74798"],{7700(e,t,i){i.d(t,{L:()=>z,b:()=>y});var r=i(850980),a=i(601110),s=i(856289),o=i(181097),n=i(802119),c=i(923233),l=i(89002),p=i(277046),d=i(571788),h=i(74767),v=i(145393),u=i(101411),m=i(817983),f=i(872196),g=i(482088),S=i(479856),P=i(19274),_=i(296028);function y(e){let t=new _.N5,{space:i,anchor:y,hasTip:z,hasScreenSizePerspective:w}=e,x=2===i,b=1===i;t.include(s.s,e),t.include(n.r,e),t.include(c.Z,e);let{vertex:W,fragment:T,varyings:k}=t;(0,d.NB)(W,e),t.attributes.add("position","vec3"),t.attributes.add("previousDelta","vec4"),t.attributes.add("uv0","vec2"),k.add("vColor","vec4"),k.add("vpos","vec3",{invariant:!0}),k.add("vUV","vec2"),k.add("vSize","float"),z&&k.add("vLineWidth","float"),W.uniforms.add(new h.E("nearFar",({camera:e})=>e.nearFar),new v.I("viewport",({camera:e})=>e.fullViewport)).code.add((0,f.H)`vec4 projectAndScale(vec4 pos) {
vec4 posNdc = proj * pos;
posNdc.xy *= viewport.zw / posNdc.w;
return posNdc;
}`),W.code.add((0,f.H)`void clip(vec4 pos, inout vec4 prev) {
float vnp = nearFar[0] * 0.99;
if (prev.z > -nearFar[0]) {
float interpolation = (-vnp - pos.z) / (prev.z - pos.z);
prev = mix(pos, prev, interpolation);
}
}`),x?(t.attributes.add("normal","vec3"),(0,d.S7)(W),W.constants.add("tiltThreshold","float",.7),W.code.add((0,f.H)`vec3 perpendicular(vec3 v) {
vec3 n = (viewNormal * vec4(normal.xyz, 1.0)).xyz;
vec3 n2 = cross(v, n);
vec3 forward = vec3(0.0, 0.0, 1.0);
float tiltDot = dot(forward, n);
return abs(tiltDot) < tiltThreshold ? n : n2;
}`)):W.code.add((0,f.H)`vec2 perpendicular(vec2 v) {
return vec2(v.y, -v.x);
}`);let V=x?"vec3":"vec2";return W.code.add((0,f.H)`
      ${V} normalizedSegment(${V} pos, ${V} prev) {
        ${V} segment = pos - prev;
        float segmentLen = length(segment);

        // normalize or zero if too short
        return (segmentLen > 0.001) ? segment / segmentLen : ${x?"vec3(0.0, 0.0, 0.0)":"vec2(0.0, 0.0)"};
      }

      ${V} displace(${V} pos, ${V} prev, float displacementLen) {
        ${V} segment = normalizedSegment(pos, prev);

        ${V} displacementDirU = perpendicular(segment);
        ${V} displacementDirV = segment;

        ${1===y?"pos -= 0.5 * displacementLen * displacementDirV;":""}

        return pos + displacementLen * (uv0.x * displacementDirU + uv0.y * displacementDirV);
      }
    `),b&&(W.uniforms.add(new g.F("inverseProjectionMatrix",({camera:e})=>e.inverseProjectionMatrix)),W.code.add((0,f.H)`vec3 inverseProject(vec4 posScreen) {
posScreen.xy = (posScreen.xy / viewport.zw) * posScreen.w;
return (inverseProjectionMatrix * posScreen).xyz;
}`),W.code.add((0,f.H)`bool rayIntersectPlane(vec3 rayDir, vec3 planeOrigin, vec3 planeNormal, out vec3 intersection) {
float cos = dot(rayDir, planeNormal);
float t = dot(planeOrigin, planeNormal) / cos;
intersection = t * rayDir;
return abs(cos) > 0.001 && t > 0.0;
}`),W.uniforms.add(new m.U("perScreenPixelRatio",({camera:e})=>e.perScreenPixelRatio)),W.code.add((0,f.H)`
      vec4 toFront(vec4 displacedPosScreen, vec3 posLeft, vec3 posRight, vec3 prev, float lineWidth) {
        // Project displaced position back to camera space
        vec3 displacedPos = inverseProject(displacedPosScreen);

        // Calculate the plane that we want the marker to lie in. Note that this will always be an approximation since ribbon lines are generally
        // not planar and we do not know the actual position of the displaced prev vertices (they are offset in screen space, too).
        vec3 planeNormal = normalize(cross(posLeft - posRight, posLeft - prev));
        vec3 planeOrigin = posLeft;

        ${(0,f.If)(e.hasCap,"if(prev.z > posLeft.z) {\n                vec2 diff = posLeft.xy - posRight.xy;\n                planeOrigin.xy += perpendicular(diff) / 2.0;\n             }")};

        // Move the plane towards the camera by a margin dependent on the line width (approximated in world space). This tolerance corrects for the
        // non-planarity in most cases, but sharp joins can place the prev vertices at arbitrary positions so markers can still clip.
        float offset = lineWidth * perScreenPixelRatio;
        planeOrigin *= (1.0 - offset);

        // Intersect camera ray with the plane and make sure it is within clip space
        vec3 rayDir = normalize(displacedPos);
        vec3 intersection;
        if (rayIntersectPlane(rayDir, planeOrigin, planeNormal, intersection) && intersection.z < -nearFar[0] && intersection.z > -nearFar[1]) {
          return vec4(intersection.xyz, 1.0);
        }

        // Fallback: use depth of pos or prev, whichever is closer to the camera
        float minDepth = planeOrigin.z > prev.z ? length(planeOrigin) : length(prev);
        displacedPos *= minDepth / length(displacedPos);
        return vec4(displacedPos.xyz, 1.0);
      }
  `)),(0,d.Nz)(W),t.include(p.F),W.main.add((0,f.H)`
    // Check for special value of uv0.y which is used by the Renderer when graphics
    // are removed before the VBO is recompacted. If this is the case, then we just
    // project outside of clip space.
    if (uv0.y == 0.0) {
      // Project out of clip space
      gl_Position = vec4(1e038, 1e038, 1e038, 1.0);
    }
    else {
      vec4 pos  = view * vec4(position, 1.0);
      vec4 prev = view * vec4(position + previousDelta.xyz * previousDelta.w, 1.0);

      float lineWidth = getLineWidth(${(0,f.If)(w,"pos.xyz")});
      float screenMarkerSize = getScreenMarkerSize(lineWidth);

      clip(pos, prev);

      ${x?(0,f.H)`${(0,f.If)(e.hideOnShortSegments,(0,f.H)`
                if (areWorldMarkersHidden(pos.xyz, prev.xyz)) {
                  // Project out of clip space
                  gl_Position = vec4(1e038, 1e038, 1e038, 1.0);
                  return;
                }`)}
            pos.xyz = displace(pos.xyz, prev.xyz, getWorldMarkerSize(pos.xyz));
            vec4 displacedPosScreen = projectAndScale(pos);`:(0,f.H)`
            vec4 posScreen = projectAndScale(pos);
            vec4 prevScreen = projectAndScale(prev);
            vec4 displacedPosScreen = posScreen;

            displacedPosScreen.xy = displace(posScreen.xy, prevScreen.xy, screenMarkerSize);
            ${(0,f.If)(b,(0,f.H)`
                vec2 displacementDirU = perpendicular(normalizedSegment(posScreen.xy, prevScreen.xy));

                // We need three points of the ribbon line in camera space to calculate the plane it lies in
                // Note that we approximate the third point, since we have no information about the join around prev
                vec3 lineRight = inverseProject(posScreen + lineWidth * vec4(displacementDirU.xy, 0.0, 0.0));
                vec3 lineLeft = pos.xyz + (pos.xyz - lineRight);

                pos = toFront(displacedPosScreen, lineLeft, lineRight, prev.xyz, lineWidth);
                displacedPosScreen = projectAndScale(pos);`)}`}
      forwardViewPosDepth(pos.xyz);
      // Convert back into NDC
      displacedPosScreen.xy = (displacedPosScreen.xy / viewport.zw) * displacedPosScreen.w;

      // Convert texture coordinate into [0,1]
      vUV = (uv0 + 1.0) / 2.0;
      ${(0,f.If)(!x,"vUV = noPerspectiveWrite(vUV, displacedPosScreen.w);")}
      ${(0,f.If)(z,"vLineWidth = noPerspectiveWrite(lineWidth, displacedPosScreen.w);")}

      vSize = screenMarkerSize;
      vColor = getColor();

      // Use camera space for slicing
      vpos = pos.xyz;

      gl_Position = displacedPosScreen;
    }`),T.include(a.HQ,e),t.include(P.z,e),T.include(l.a),T.uniforms.add(new u.E("intrinsicColor",({color:e})=>e),new S.N("tex",({markerTexture:e})=>e)).constants.add("texelSize","float",1/r.vO).code.add((0,f.H)`float markerAlpha(vec2 samplePos) {
samplePos += vec2(0.5, -0.5) * texelSize;
float sdf = texture(tex, samplePos).r;
float pixelDistance = sdf * vSize;
pixelDistance -= 0.5;
return clamp(0.5 - pixelDistance, 0.0, 1.0);
}`),z&&(t.include(p.m),T.constants.add("relativeMarkerSize","float",r.Cz/r.vO).constants.add("relativeTipLineWidth","float",r.DZ).code.add((0,f.H)`
    float tipAlpha(vec2 samplePos) {
      // Convert coordinates s.t. they are in pixels and relative to the tip of an arrow marker
      samplePos -= vec2(0.5, 0.5 + 0.5 * relativeMarkerSize);
      samplePos *= vSize;

      float halfMarkerSize = 0.5 * relativeMarkerSize * vSize;
      float halfTipLineWidth = 0.5 * max(1.0, relativeTipLineWidth * noPerspectiveRead(vLineWidth));

      ${(0,f.If)(x,"halfTipLineWidth *= fwidth(samplePos.y);")}

      float distance = max(abs(samplePos.x) - halfMarkerSize, abs(samplePos.y) - halfTipLineWidth);
      return clamp(0.5 - distance, 0.0, 1.0);
    }
  `)),t.include(o.Q,e),t.include(p.m),T.main.add((0,f.H)`
    discardBySlice(vpos);
    discardByTerrainDepth();

    vec4 finalColor = intrinsicColor * vColor;

    // Cancel out perspective correct interpolation if in screen space or draped
    vec2 samplePos = ${(0,f.If)(!x,"noPerspectiveRead(vUV)","vUV")};
    finalColor.a *= ${z?"max(markerAlpha(samplePos), tipAlpha(samplePos))":"markerAlpha(samplePos)"};
    outputColorHighlightOID(finalColor, vpos, finalColor.rgb);`),t}let z=Object.freeze(Object.defineProperty({__proto__:null,build:y},Symbol.toStringTag,{value:"Module"}))},627776(e,t,i){i.d(t,{Ci:()=>a,KL:()=>n,dB:()=>o,l5:()=>s,wB:()=>c});var r=i(411110);let a=(0,r.BP)().vec3f("position").freeze(),s=(0,r.BP)().vec3f("position").vec2f16("uv0").freeze(),o=(0,r.BP)().vec3f("position").vec4u8("color").freeze(),n=(0,r.BP)().vec3f("position").vec2f("uv0").freeze(),c=(0,r.BP)().vec3f("position").vec2f("uv0").vec4u8("olidColor").freeze()},729898(e,t,i){i.d(t,{i:()=>b});var r=i(724121),a=i(158359),s=i(11449),o=i(555274),n=i(667341),c=i(445722),l=i(817745),p=i(181500),d=i(411110),h=i(947705),v=i(567319),u=i(501931),m=i(98546),f=i(7700),g=i(102449);class S extends v.w{constructor(e,t){super(e,t,new h.$(f.L,()=>i.e("41145").then(i.bind(i,746240))),P(t).locations)}_makePipelineState(e,t){let{output:i,oitPass:r,space:a,hasOccludees:s}=e;return(0,g.Ey)({blending:(0,o.RN)(i)?(0,u.Yf)(r):null,depthTest:0===a?null:{func:(0,u.K_)(r)},depthWrite:(0,u.z5)(e),drawBuffers:(0,v.L)(i,(0,u.m6)(r,i)),colorWrite:g.kn,stencilWrite:s?m.v0:null,stencilTest:s?t?m.a9:m.qh:null,polygonOffset:{factor:0,units:-10}})}initializePipeline(e){return e.occluder?(this._occluderPipelineTransparent=(0,g.Ey)({blending:g.T8,depthTest:m.sf,depthWrite:null,colorWrite:g.kn,stencilWrite:null,stencilTest:m.mK}),this._occluderPipelineOpaque=(0,g.Ey)({blending:g.T8,depthTest:m.sf,depthWrite:null,colorWrite:g.kn,stencilWrite:m.r8,stencilTest:m.I$}),this._occluderPipelineMaskWrite=(0,g.Ey)({blending:null,depthTest:m.m,depthWrite:null,colorWrite:null,stencilWrite:m.v0,stencilTest:m.a9})):this._occluderPipelineTransparent=this._occluderPipelineOpaque=this._occluderPipelineMaskWrite=null,this._occludeePipelineState=this._makePipelineState(e,!0),this._makePipelineState(e,!1)}getPipeline(e,t){return e?this._occludeePipelineState:11===t?this._occluderPipelineTransparent??super.getPipeline():10===t?this._occluderPipelineOpaque??super.getPipeline():this._occluderPipelineMaskWrite??super.getPipeline()}}function P(e){let t=(0,d.BP)().vec3f("position").vec4f16("previousDelta").vec2f16("uv0");return e.hasVVColor?t.f32("colorFeatureAttribute"):t.vec4u8("color",{glNormalized:!0}),e.hasVVOpacity&&t.f32("opacityFeatureAttribute"),e.hasVVSize?t.f32("sizeFeatureAttribute"):t.f16("size"),e.worldSpace&&t.vec3f16("normal"),t.freeze()}var _=i(134629),y=i(146640),z=i(9319);class w extends z.E{constructor(e){super(),this.spherical=e,this.space=1,this.anchor=0,this.occluder=!1,this.writeDepth=!1,this.hideOnShortSegments=!1,this.hasCap=!1,this.hasTip=!1,this.hasVVSize=!1,this.hasVVColor=!1,this.hasVVOpacity=!1,this.hasOccludees=!1,this.terrainDepthTest=!1,this.cullAboveTerrain=!1,this.hasScreenSizePerspective=!1,this.textureCoordinateType=0,this.emissionSource=0,this.discardInvisibleFragments=!0,this.occlusionPass=!1,this.hasVVInstancing=!1,this.hasSliceTranslatedView=!0,this.olidColorInstanced=!1,this.overlayEnabled=!1,this.snowCover=!1}get draped(){return 0===this.space}get worldSpace(){return 2===this.space}}(0,_.__decorate)([(0,y.W)({count:3})],w.prototype,"space",void 0),(0,_.__decorate)([(0,y.W)({count:2})],w.prototype,"anchor",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"occluder",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"writeDepth",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hideOnShortSegments",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasCap",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasTip",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasVVSize",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasVVColor",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasVVOpacity",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasOccludees",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"terrainDepthTest",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"cullAboveTerrain",void 0),(0,_.__decorate)([(0,y.W)()],w.prototype,"hasScreenSizePerspective",void 0);var x=i(163199);class b extends c.i{constructor(e,t){super(e,T),this.produces=new Map([[2,e=>9===e||(0,o.RN)(e)&&8===this.parameters.renderOccluded],[3,e=>(0,o.eh)(e)],[10,e=>(0,o.T2)(e)&&8===this.parameters.renderOccluded],[11,e=>(0,o.T2)(e)&&8===this.parameters.renderOccluded],[4,e=>(0,o.RN)(e)&&this.parameters.writeDepth],[8,e=>(0,o.RN)(e)&&!this.parameters.writeDepth],[18,e=>(0,o.RN)(e)||9===e]]),this.intersectDraped=void 0,this._configuration=new w(t)}getConfiguration(e,t){return super.getConfiguration(e,t,this._configuration),this._configuration.space=18===t.slot?0:this.parameters.worldSpace?2:1,this._configuration.hideOnShortSegments=this.parameters.hideOnShortSegments,this._configuration.hasCap=0!==this.parameters.cap,this._configuration.anchor=this.parameters.anchor,this._configuration.hasTip=this.parameters.hasTip,this._configuration.hasSlicePlane=this.parameters.hasSlicePlane,this._configuration.hasOccludees=t.hasOccludees,this._configuration.writeDepth=this.parameters.writeDepth,this._configuration.hasVVSize=this.parameters.hasVVSize,this._configuration.hasVVColor=this.parameters.hasVVColor,this._configuration.hasVVOpacity=this.parameters.hasVVOpacity,this._configuration.occluder=8===this.parameters.renderOccluded,this._configuration.oitPass=t.oitPass,this._configuration.terrainDepthTest=t.terrainDepthTest&&(0,o.RN)(e),this._configuration.cullAboveTerrain=t.cullAboveTerrain,this._configuration.hasScreenSizePerspective=null!=this.parameters.screenSizePerspective,this._configuration}get visible(){return this.parameters.color[3]>=x.Q}intersect(){}createBufferWriter(){return new k(P(this.parameters),this.parameters)}createGLMaterial(e){return new W(e)}}class W extends n.A{dispose(){super.dispose(),this._markerTextures?.release(this._markerPrimitive),this._markerPrimitive=null}beginSlot(e){let t=this._material.parameters.markerPrimitive;return t!==this._markerPrimitive&&(this._material.setParameters({markerTexture:this._markerTextures.swap(t,this._markerPrimitive)}),this._markerPrimitive=t),this.getTechnique(S,e)}}class T extends l.S{constructor(){super(...arguments),this.width=0,this.color=[1,1,1,1],this.markerPrimitive="arrow",this.placement="end",this.cap=0,this.anchor=0,this.hasTip=!1,this.worldSpace=!1,this.hideOnShortSegments=!1,this.writeDepth=!0,this.hasSlicePlane=!1,this.vvFastUpdate=!1,this.stipplePattern=null,this.markerTexture=null}}class k{constructor(e,t){this.layout=e,this._parameters=t}elementCount(){return"begin-end"===this._parameters.placement?12:6}write(e,t,i,a,o,n){let c=i.get("position").data,l=c.length/3,d=[1,0,0],h=i.get("normal");this._parameters.worldSpace&&null!=h&&(d=h.data);let v=1,u=0;this._parameters.vvSize?u=i.get("sizeFeatureAttribute").data[0]:i.has("size")&&(v=i.get("size").data[0]);let m=[1,1,1,1],f=0;this._parameters.vvColor?f=i.get("colorFeatureAttribute").data[0]:i.has("color")&&(m=i.get("color").data);let g=0;this._parameters.vvOpacity&&(g=i.get("opacityFeatureAttribute").data[0]);let S=new Float32Array(o.buffer),P=(0,s.Bg)(o.buffer),_=new Uint8Array(o.buffer),y=n*(this.layout.stride/4),z=S.BYTES_PER_ELEMENT/P.BYTES_PER_ELEMENT,w=4/z,x=(e,t,i,r)=>{S[y++]=e[0],S[y++]=e[1],S[y++]=e[2],(0,p.Wu)(t,e,P,y*z);let a=(y+=w)*z;if(P[a++]=i[0],P[a++]=i[1],y=Math.ceil(a/z),this._parameters.vvColor)S[y++]=f;else{let e=Math.min(4*r,m.length-4),t=4*y++;_[t]=255*m[e],_[t+1]=255*m[e+1],_[t+2]=255*m[e+2],_[t+3]=255*m[e+3]}this._parameters.vvOpacity&&(S[y++]=g),a=y*z,this._parameters.vvSize?(S[y++]=u,a+=2):P[a++]=v,this._parameters.worldSpace&&(P[a++]=d[0],P[a++]=d[1],P[a++]=d[2]),y=Math.ceil(a/z)},b=(t,i)=>{let a=(0,r.j)(V,c[3*t],c[3*t+1],c[3*t+2]),s=t+i;do(0,r.j)(D,c[3*s],c[3*s+1],c[3*s+2]),s+=i;while((0,r.G)(a,D)&&s>=0&&s<l)e&&((0,r.t)(a,a,e),(0,r.t)(D,D,e)),x(a,D,[-1,-1],t),x(a,D,[1,-1],t),x(a,D,[1,1],t),x(a,D,[-1,-1],t),x(a,D,[1,1],t),x(a,D,[-1,1],t)},W=this._parameters.placement;return"begin"!==W&&"begin-end"!==W||b(0,1),"end"!==W&&"begin-end"!==W||b(l-1,-1),null}}let V=(0,a.vt)(),D=(0,a.vt)()},352873(e,t,i){i.d(t,{W:()=>s});var r=i(445722),a=i(306833);class s extends r.i{intersect(e,t,i,r,s,o){return(0,a.Uy)(e,i,r,s,void 0,o)}intersectDraped(e,t,i,r){return(0,a.gz)(i[0],i[1],e,r)}}}}]);
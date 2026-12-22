"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["43555"],{518742(t,e,o){o.d(e,{A:()=>r});var i=o(907914);class n{static get componentName(){return Object.prototype.hasOwnProperty.call(this,"extensionName")?this.extensionName:""}constructor(t){t&&(this.opts=t)}equals(t){return this===t||this.constructor===t.constructor&&(0,i.b)(this.opts,t.opts,1)}getShaders(t){return null}getAggregationShaderProps(t,e){}getSubLayerProps(t){let{defaultProps:e}=t.constructor,o={updateTriggers:{}};for(let t in e)if(t in this.props){let i=e[t],n=this.props[t];o[t]=n,i&&"accessor"===i.type&&(o.updateTriggers[t]=this.props.updateTriggers[t],"function"==typeof n&&(o[t]=this.getSubLayerAccessor(n)))}return o}initializeState(t,e){}updateState(t,e){}onNeedsRedraw(t){}getNeedsPickingBuffer(t){return!1}draw(t,e){}finalizeState(t,e){}}n.defaultProps={},n.extensionName="LayerExtension";let r=n},798190(t,e,o){o.d(e,{A:()=>m});var i=o(452948);let n=`
layout(std140) uniform clipUniforms {
  vec4 bounds;
  vec4 polygon[32];
  float worldWidth;
  float polygonSize;
} clip;

vec2 clip_getPolygonVertex(int index) {
  vec4 vertices = clip.polygon[index / 2];
  return index % 2 == 0 ? vertices.xy : vertices.zw;
}

// Crossing number test. As for the rectangle, the edges at the minimum are inside
// and the edges at the maximum are outside.
bool clip_isInPolygon(vec2 position) {
  bool inside = false;
  int count = int(clip.polygonSize);
  vec2 previous = clip_getPolygonVertex(count - 1);
  for (int i = 0; i < 64; i++) {
    if (i >= count) {
      break;
    }
    vec2 current = clip_getPolygonVertex(i);
    if ((current.y > position.y) != (previous.y > position.y)) {
      float x = current.x + (position.y - current.y) * (previous.x - current.x) / (previous.y - current.y);
      if (position.x < x) {
        inside = !inside;
      }
    }
    previous = current;
  }
  return inside;
}

bool clip_isInBounds(vec2 position) {
  if (clip.polygonSize < 0.0) {
    return true;
  }
  if (clip.polygonSize > 0.0) {
    return clip_isInPolygon(position);
  }
  return position.x >= clip.bounds[0] && position.y >= clip.bounds[1] && position.x < clip.bounds[2] && position.y < clip.bounds[3];
}

// Geometry mode: move a flat position to the world copy nearest the bounds centre before the test,
// so bounds that cross the antimeridian (right edge unwrapped past one world width) clip correctly
bool clip_isGeometryInBounds(vec2 position) {
  if (clip.worldWidth > 0.0) {
    float centerX = 0.5 * (clip.bounds[0] + clip.bounds[2]);
    position.x -= clip.worldWidth * floor((position.x - centerX) / clip.worldWidth + 0.5);
  }
  return clip_isInBounds(position);
}
`,r=`\
struct ClipUniforms {
  bounds: vec4<f32>,
  polygon: array<vec4<f32>, 32>,
  worldWidth: f32,
  polygonSize: f32,
};

@group(2) @binding(auto) var<uniform> clip: ClipUniforms;

fn clip_getPolygonVertex(index: i32) -> vec2<f32> {
  let vertices = clip.polygon[index / 2];
  return select(vertices.zw, vertices.xy, index % 2 == 0);
}

// Crossing number test. As for the rectangle, the edges at the minimum are inside
// and the edges at the maximum are outside.
fn clip_isInPolygon(position: vec2<f32>) -> bool {
  var inside = false;
  let count = i32(clip.polygonSize);
  var previous = clip_getPolygonVertex(count - 1);
  for (var i = 0; i < 64; i++) {
    if (i >= count) {
      break;
    }
    let current = clip_getPolygonVertex(i);
    if ((current.y > position.y) != (previous.y > position.y)) {
      let x = current.x + (position.y - current.y) * (previous.x - current.x) / (previous.y - current.y);
      if (position.x < x) {
        inside = !inside;
      }
    }
    previous = current;
  }
  return inside;
}

fn clip_isInBounds(coordinates: vec2<f32>) -> bool {
  if (clip.polygonSize < 0.0) {
    return true;
  }
  if (clip.polygonSize > 0.0) {
    return clip_isInPolygon(coordinates);
  }
  return coordinates.x >= clip.bounds.x &&
    coordinates.y >= clip.bounds.y &&
    coordinates.x < clip.bounds.z &&
    coordinates.y < clip.bounds.w;
}

// Geometry-mode coordinates: flat (Mercator / cartesian) common space, matching the bounds set by
// ClipExtension.draw() in every projection mode including globe. Continuous within each triangle
// (the globe seam is moved opposite the camera); the fragment hook wraps about the bounds centre.
fn clip_getCoordinates(commonPosition: vec4<f32>) -> vec2<f32> {
  return project_common_position_to_flat_continuous(
    commonPosition.xyz, project_common_position_to_flat(project.cameraPosition).x
  );
}

// Move a flat position to the world copy nearest the bounds centre, so bounds that cross the
// antimeridian (right edge unwrapped past one world width) clip correctly
fn clip_isGeometryInBounds(coordinates: vec2<f32>) -> bool {
  var position = coordinates;
  if (clip.worldWidth > 0.0) {
    let centerX = 0.5 * (clip.bounds.x + clip.bounds.z);
    position.x -= clip.worldWidth * floor((position.x - centerX) / clip.worldWidth + 0.5);
  }
  return clip_isInBounds(position);
}

`,s={name:"clip",dependencies:[i.A],vs:n,fs:n,source:r,uniformTypes:{bounds:"vec4<f32>",polygon:["vec4<f32>",32],worldWidth:"f32",polygonSize:"f32"}},a={name:"clip-instance",module:s,interStageVariables:{clip_isVisible:{type:"f32"}},injections:{"glsl:vs:DECKGL_FILTER_GL_POSITION":"clip_isVisible = float(clip_isInBounds(geometry.worldPosition.xy));","glsl:fs:DECKGL_FILTER_COLOR":"if (clip_isVisible < 0.5) discard;","wgsl:vs:DECKGL_FILTER_GL_POSITION":"clip_isVisible = select(0.0, 1.0, clip_isInBounds(geometry.worldPosition.xy));","wgsl:fs:DECKGL_FILTER_COLOR":"if (clip_isVisible < 0.5) { discard; }"}},c={name:"clip-geometry",module:s,interStageVariables:{clip_commonPosition:{type:"vec2<f32>"}},injections:{"glsl:vs:DECKGL_FILTER_GL_POSITION":`
clip_commonPosition = project_common_position_to_flat_continuous(
  geometry.position, project_common_position_to_flat(project.cameraPosition).x
);`,"glsl:fs:DECKGL_FILTER_COLOR":"if (!clip_isGeometryInBounds(clip_commonPosition)) discard;","wgsl:vs:DECKGL_FILTER_GL_POSITION":`
// Billboard offsets are applied in clip space after geometry.position is set.
// Recover their common-space displacement before interpolating clipping coordinates.
let matrix = project.viewProjectionMatrix;
let rowX = vec3<f32>(matrix[0].x, matrix[1].x, matrix[2].x);
let rowY = vec3<f32>(matrix[0].y, matrix[1].y, matrix[2].y);
let rowZ = vec3<f32>(matrix[0].z, matrix[1].z, matrix[2].z);
// Perspective billboards preserve homogeneous w; orthographic billboards preserve z.
let rowW = vec3<f32>(matrix[0].w, matrix[1].w, matrix[2].w);
let depthRow = select(rowZ, rowW, dot(rowW, rowW) > 0.0);
let projected = project_common_position_to_clipspace(geometry.position);
let delta = (*position).xy - projected.xy;
// Some layers also offset geometry.position. Match the drawn depth rather than
// preserving the depth of that already-offset common position.
let depthDelta = select(2.0 * ((*position).z - projected.z), (*position).w - projected.w,
  dot(rowW, rowW) > 0.0);
let determinant = dot(rowX, cross(rowY, depthRow));
var commonPosition = geometry.position;
if (abs(determinant) > 0.0) {
  commonPosition = vec4<f32>(commonPosition.xyz +
    (cross(rowY, depthRow) * delta.x + cross(depthRow, rowX) * delta.y +
      cross(rowX, rowY) * depthDelta) / determinant,
    commonPosition.w);
}
clip_commonPosition = clip_getCoordinates(commonPosition);`,"wgsl:fs:DECKGL_FILTER_COLOR":"if (!clip_isGeometryInBounds(clip_commonPosition)) { discard; }"}};var l=o(518742),p=o(603459),u=o(28533);class d extends l.A{getShaders(){let t="instancePositions"in this.getAttributeManager().attributes;return void 0!==this.props.clipByInstance&&(t=!!this.props.clipByInstance),this.state.clipByInstance=t,{plugins:[t?a:c]}}getAggregationShaderProps(){let{clipBounds:t,modelMatrix:e}=this.props,{viewport:o}=this.context,n={worldWidth:0,polygon:h,polygonSize:0},r=this.state.clipByInstance||"webgpu"!==this.state.aggregatorType?void 0:this.state.aggregatorViewport;if(i.A.isCustomProjection(o)){let e=function(t,e,o,i){var n,r;if((0,u.Pd)(t,e)&&[n=e[1],(n+(r=e[3]))/2,r].some(e=>{let[o,i,n,r]=[-3,-1,1,3].map(o=>(0,u.VO)(t,[180+1e-4*o,e,0])),s=Math.hypot(n[0]-i[0],n[1]-i[1]),a=Math.hypot(i[0]-o[0],i[1]-o[1]),c=Math.hypot(r[0]-n[0],r[1]-n[1]);return Number.isFinite(s)&&s>4*Math.max(a,c)}))return p.A.warn("ClipExtension skips clipping when clipBounds cross the antimeridian of a wrapping CRS")(),[];let s=e=>({position:e,common:i?t.projectPosition(e,{viewport:i}):(0,u.VO)(t,e)}),a=(t,e)=>s(t.position.map((t,o)=>(t+e.position[o])/2)),c=(t,e,o=a(t,e))=>({quarter:a(t,o),midpoint:o,threeQuarter:a(o,e)}),l=(t,e,o)=>Math.max(g(o.quarter.common,t.common,e.common),g(o.midpoint.common,t.common,e.common),g(o.threeQuarter.common,t.common,e.common)),d=(0,u.q)(t,e).map(s),m=d.map((t,e)=>c(t,d[(e+1)%4])),h=m.map((t,e)=>l(d[e],d[(e+1)%4],t));for(;d.length<64;){let t=-1,e=o;for(let o=0;o<d.length;o++)h[o]>e&&(t=o,e=h[o]);if(t<0)break;let i=d[t],n=d[(t+1)%d.length],{quarter:r,midpoint:s,threeQuarter:a}=m[t],p=c(i,s,r),u=c(s,n,a);d.splice(t+1,0,s),m.splice(t,1,p,u),h.splice(t,1,l(i,s,p),l(s,n,u))}return d}(this,t,f/(r??o).scale,r),i=this.usePositionTransforms().transform;y(n,e.map(({position:t,common:e})=>this.state.clipByInstance?i?i.call(this,t):t:e))}else if(this.state.clipByInstance){let e=this.usePositionTransforms().transform;if(e){let o=e.call(this,[t[0],t[1],0]),i=e.call(this,[t[2],t[3],0]);n.bounds=[Math.min(o[0],i[0]),Math.min(o[1],i[1]),Math.max(o[0],i[0]),Math.max(o[1],i[1])]}else n.bounds=t}else!o.isGeospatial&&e&&(e[1]||e[4])?y(n,(0,u.q)(this,t).map(t=>r?this.projectPosition(t,{viewport:r}):(0,u.VO)(this,t))):(n.bounds=(0,u.Yt)(this,t),o.isGeospatial&&(n.worldWidth=u.dn));return{clip:n}}draw(t,e){this.setShaderModuleProps(e.getAggregationShaderProps.call(this))}}d.defaultProps={clipBounds:[0,0,1,1],clipByInstance:void 0},d.extensionName="ClipExtension";let m=d,h=Array.from({length:32},()=>[0,0,0,0]),f=.5;function g(t,e,o){let i=o[0]-e[0],n=o[1]-e[1],r=Math.hypot(i,n);return 0===r?Math.hypot(t[0]-e[0],t[1]-e[1]):Math.abs((t[0]-e[0])*n-(t[1]-e[1])*i)/r}function y(t,e){let o=e.filter(([t,e])=>Number.isFinite(t)&&Number.isFinite(e));if(0===o.length){t.bounds=[0,0,0,0],t.polygonSize=-1;return}let i=o.map(t=>t[0]),n=o.map(t=>t[1]),r=[Math.min(...i),Math.min(...n),Math.max(...i),Math.max(...n)];t.bounds=r,o.length<e.length&&(r[0]===r[2]||r[1]===r[3])?t.polygonSize=-1:o.length>=3&&(t.polygon=h.map((t,e)=>[i[2*e]??0,n[2*e]??0,i[2*e+1]??0,n[2*e+1]??0]),t.polygonSize=o.length)}},28533(t,e,o){o.d(e,{B2:()=>P,G7:()=>M,Pd:()=>g,VO:()=>h,Yt:()=>f,aY:()=>u,dn:()=>c,he:()=>d,or:()=>m,q:()=>x,vw:()=>_,xV:()=>b});var i=o(65591),n=o(928193),r=o(895896),s=o(782859),a=o(639426);let c=512,l=256/6370972,p=new i.A({width:1,height:1,longitude:0,latitude:0,zoom:0});function u(t){let[e,o]=p.projectPosition(t);return[e,o]}function d(t){return t.isGeospatial?p:t}function m(t){return!(t instanceof n.Ay)}function h(t,e,o={}){let i=w(t);return m(i)?t.projectPosition(e,o):"meter-offsets"===v(t,o)?function(t,e,o,i){let n=i.coordinateOrigin??t.props.coordinateOrigin,r=void 0===i.modelMatrix?t.props.modelMatrix:i.modelMatrix,[c,u,d=0]=o;r&&([c,u,d]=a.Z0([],[c,u,d,1],r));let m=e.projectPosition(n),h=s.S8([],m),f=Math.hypot(h[0],h[1]),g=f>0?[-h[1]/f,h[0]/f,0]:[1,0,0],y=s.$A([],h,g),x=[0,1,2].map(t=>m[t]+(g[t]*c+y[t]*u+h[t]*d)*l),w=e.unprojectPosition(x);return p.projectPosition(w)}(t,i,e,o):t.projectPosition(e,{...o,viewport:d(i),autoOffset:!1})}function f(t,e,o){let i=h(t,[e[0],e[1],0],o),n=h(t,[e[2],e[3],0],o);return w(t).isGeospatial&&y(t,e,o)&&(n[0]+=c),[Math.min(i[0],n[0]),Math.min(i[1],n[1]),Math.max(i[0],n[0]),Math.max(i[1],n[1])]}function g(t,e){if("lnglat"!==v(t))return!1;let o=Math.min(e[0],e[2]),i=Math.max(e[0],e[2]),n=180+360*(Math.floor((o-180)/360)+1);return e[0]-e[2]>180||n<i}function y(t,e,o){return e[0]-e[2]>180&&"lnglat"===v(t,o)}function x(t,e,o){let[i,n,r,s]=e;return y(t,e,o)?r+=360:i>r&&([i,r]=[r,i]),n>s&&([n,s]=[s,n]),[[i,n,0],[r,n,0],[r,s,0],[i,s,0]]}function w(t){return t.internalState?.viewport||t.context.viewport}function v(t,e={}){let o=e.coordinateSystem??e.sourceCrs?.signature??t.props.coordinateSystem;switch(o){case"cartesian":case"meter-offsets":case"lnglat-offsets":return o}let i=e.sourceCrs??t.internalState.sourceCrs;return i?.coordinateFrame==="geographic"&&i.axis.startsWith("en")&&1===i.xUnit.degreesPerUnit&&1===i.yUnit.degreesPerUnit?"lnglat":i?.signature??"cartesian"}function b(t,e){return m(e)?[t.commonOrigin[0],t.commonOrigin[1]]:[0,0]}function _(t,e){let o=[1/0,1/0,-1/0,-1/0];for(let i of t){let t=i.getBounds();if(t){let n=i.state.preproject?{viewport:e,autoOffset:!1,sourceCrs:i.state.packedCrs,coordinateOrigin:[0,0,0],modelMatrix:null}:{viewport:e,autoOffset:!1},r=i.projectPosition(t[0],n),s=i.projectPosition(t[1],n);o[0]=Math.min(o[0],r[0]),o[1]=Math.min(o[1],r[1]),o[2]=Math.max(o[2],s[0]),o[3]=Math.max(o[3],s[1])}}return Number.isFinite(o[0])?o:null}function P(t){let{bounds:e,viewport:o,border:n=0}=t,{isGeospatial:s}=o;if(e[2]<=e[0]||e[3]<=e[1])return null;let a=s?p.unprojectPosition([(e[0]+e[2])/2,(e[1]+e[3])/2,0]):o.unprojectPosition([(e[0]+e[2])/2,(e[1]+e[3])/2,0]),{width:c,height:l,zoom:u}=t;if(void 0===u)c-=2*n,l-=2*n,u=Math.min(Math.log2(Math.min(c/(e[2]-e[0]),l/(e[3]-e[1]))),20);else if(!c||!l){let t=2**u;c=Math.round(Math.abs(e[2]-e[0])*t),l=Math.round(Math.abs(e[3]-e[1])*t);let o=2048-2*n;if(c>o||l>o){let t=o/Math.max(c,l);c=Math.round(c*t),l=Math.round(l*t),u+=Math.log2(t)}}return s?new i.A({id:o.id,x:n,y:n,width:c,height:l,longitude:a[0],latitude:a[1],zoom:u,orthographic:!0}):new r.A({id:o.id,x:n,y:n,width:c,height:l,target:a,zoom:u,flipY:!1})}function M(t,e,o){var i;let n,r,s,a;if(!t)return[0,0,1,1];if(!m(e))return t;let c=(n=(i=function(t,e){let o;if(e&&2===e.length){let[i,n]=e,r=t.getBounds({z:i}),s=t.getBounds({z:n});o=[Math.min(r[0],s[0]),Math.min(r[1],s[1]),Math.max(r[2],s[2]),Math.max(r[3],s[3])]}else o=t.getBounds();let i=t.projectPosition(o.slice(0,2)),n=t.projectPosition(o.slice(2,4));return[i[0],i[1],n[0],n[1]]}(e,o))[2]-i[0],r=i[3]-i[1],s=(i[0]+i[2])/2,[s-n,(a=(i[1]+i[3])/2)-r,s+n,a+r]);return t[2]-t[0]<=c[2]-c[0]&&t[3]-t[1]<=c[3]-c[1]?t:[Math.max(t[0],c[0]),Math.max(t[1],c[1]),Math.min(t[2],c[2]),Math.min(t[3],c[3])]}}}]);
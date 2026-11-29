"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["80885"],{563(t,e,i){i.d(e,{x:()=>u});var o=i(96179),s=i(59452),r=i(44771),n=i(53263),a=i(83252);function l(t){return!!(t&&"function"==typeof t[Symbol.asyncIterator])}let c={id:"mesh-arrow-point-cloud-layer",data:{type:"object",compare:!1,value:null},defaultPointColor:{type:"color",value:[200,200,255]},pointCloudLayerProps:{type:"object",compare:!1,value:{}}};class u extends s.A{static layerName="MeshArrowPointCloudLayer";static defaultProps=c;initializeState(){this.setState({arrowTableBatches:[],streamId:0,streamError:null,streamingData:null})}updateState({props:t,oldProps:e,changeFlags:i}){if(i.dataChanged||t.data!==e.data){if(l(t.data)){let e=(this.state.streamId||0)+1;this.setState({arrowTableBatches:[],streamId:e,streamError:null,streamingData:t.data}),this.consumeArrowTableBatches(t.data,e);return}this.setState({arrowTableBatches:[],streamError:null,streamingData:null})}}renderLayers(){if(!this.props.data)return null;if(l(this.props.data)){let{arrowTableBatches:t,streamError:e}=this.state;if(e)throw e;return t.map((t,e)=>this.renderPointCloudLayer(t,`points-${e}`))}let t=this.props.data;return this.renderPointCloudLayer(t,"points")}renderPointCloudLayer(t,e){let i=(0,n.Z)(t),o=this.props.pointCloudLayerProps||{},s=i.attributes.getColor||o.getColor?o.getColor:this.props.defaultPointColor;return new r.A({...this.getSubLayerProps({id:e}),...o,data:i,getColor:s,updateTriggers:o.updateTriggers})}getPickingInfo(t){let e=t.info;if(!e.picked||e.index<0)return e;let i=this.getPickedArrowTable(t.sourceLayer?.id);return!i||e.index>=i.numRows||(e.object={index:e.index,properties:function(t,e){let i={};for(let o of t.schema.fields){let s=t.getChild(o.name);s&&(i[o.name]=function t(e){return ArrayBuffer.isView(e)?e instanceof DataView?Array.from(new Uint8Array(e.buffer,e.byteOffset,e.byteLength)):Array.from(e):Array.isArray(e)?e.map(t):e&&"object"==typeof e&&Symbol.iterator in e?Array.from(e).map(t):e}(s.get(e)))}return i}(i,e.index)}),e}getPickedArrowTable(t){if(!this.props.data)return null;if(l(this.props.data)){let e,i=(e=t?.match(/points-(\d+)$/)?.[1])?Number(e):0;return this.state.arrowTableBatches[i]||null}return this.props.data}async consumeArrowTableBatches(t,e){try{for await(let i of t){let s=this.state;if(s.streamId!==e||s.streamingData!==t)return;if(!(0,a.$x)(i))throw Error("MeshArrowPointCloudLayer async data requires Arrow RecordBatch values.");this.setState({arrowTableBatches:[...s.arrowTableBatches,new o.XI(i.schema,[i])]})}}catch(o){let i=this.state;i.streamId===e&&i.streamingData===t&&this.setState({streamError:o instanceof Error?o:Error(String(o))})}}}},44771(t,e,i){i.d(e,{A:()=>L});var o=i(66260),s=i(84175),r=i(46487),n=i(19754),a=i(9350),l=i(88599),c=i(87238),u=i(25337),d=i(3770),h=i(60167),g=i(67645),p=i(60608);let f=[0,0,0,255],m={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:f,size:4}};function y(t){return Object.keys((0,g.S)(t,m)).length>0}class v extends p.h{constructor(t){super(t,m,"PointCloud")}}let C=`\
layout(std140) uniform pointCloudUniforms {
  float radiusPixels;
  highp int sizeUnits;
  highp uint rowIndexOffset;
} pointCloud;
`,P={name:"pointCloud",source:"",vs:C,fs:C,uniformTypes:{radiusPixels:"f32",sizeUnits:"i32",rowIndexOffset:"u32"}},x=`\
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
`,A=`\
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
`,I=`\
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
`,b=t=>t.position,_=[0,0,1];function w(t){let{header:e,attributes:i}=t;if(e&&i&&(t.length=e.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:t,value:e}=i.COLOR_0;i.instanceColors={size:t,type:"unorm8",value:e}}}class S extends o.A{_getAttributeManager(){return y(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(t){this.state.columns?.destroy(),super.finalizeState(t),this.state.geometry?.destroy()}getShaders(){let{antialiasing:t}=this.props;return super.getShaders({vs:x,fs:A,source:I,defines:t?{ANTIALIASING:1}:{},modules:[s.A,r.A,c.J,n.Ay,P]})}initializeState(){y(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:_},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:f}})}updateState(t){if(y(this.props))return void this.updateColumnState(t);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:e,props:i,oldProps:o}=t;super.updateState(t),(e.extensionsChanged||i.antialiasing!==o.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),e.dataChanged&&w(i.data)}updateColumnState(t){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");t.changeFlags.dataChanged&&w(this.props.data);let e=!this.state.columns;e&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new v(this.context.device)),(e||t.changeFlags.extensionsChanged||t.props.antialiasing!==t.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(t,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:t=>this.raiseError(t,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===b&&!i?.getPosition&&!i?.instancePositions}})}draw({uniforms:t}){let{pointSize:e,sizeUnits:i}=this.props,o=this.state.model,s={sizeUnits:a.p5[i],radiusPixels:e,rowIndexOffset:0};o.shaderInputs.setProps({pointCloud:s}),this.state.columns?this.state.columns.draw(o,this.context.renderPass,t=>{o.setInstanceCount(Math.min(o.instanceCount,Math.max(0,this.getNumInstances()-t))),o.shaderInputs.setProps({pointCloud:{rowIndexOffset:t}})}):o.draw(this.context.renderPass)}_getModel(){let t=[];for(let e=0;e<3;e++){let i=e/3*Math.PI*2;t.push(2*Math.cos(i),2*Math.sin(i),0)}let e=new u.V2({topology:"triangle-list",attributes:{positions:new Float32Array(t)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,d.M)(this.context.device,e),new h.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:e})}}S.layerName="PointCloudLayer",S.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:b},getNormal:{type:"accessor",arrow:!0,value:_},getColor:{type:"accessor",arrow:!0,value:f},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0,radiusPixels:{deprecatedFor:"pointSize"}};let L=S},65925(t,e,i){i.d(e,{i:()=>a});var o=i(87597),s=i(90218);let r=new o.P,n=new o.P;class a{constructor(t=[0,0,0],e=0){this.radius=-0,this.center=new o.P,this.fromCenterRadius(t,e)}fromCenterRadius(t,e){return this.center.from(t),this.radius=e,this}fromCornerPoints(t,e){return e=r.from(e),this.center=new o.P().from(t).add(e).scale(.5),this.radius=this.center.distance(e),this}equals(t){return this===t||!!t&&this.center.equals(t.center)&&this.radius===t.radius}clone(){return new a(this.center,this.radius)}union(t){let e=this.center,i=this.radius,o=t.center,s=t.radius,a=r.copy(o).subtract(e),l=a.magnitude();if(i>=l+s)return this.clone();if(s>=l+i)return t.clone();let c=(i+l+s)*.5;return n.copy(a).scale((-i+c)/l).add(e),this.center.copy(n),this.radius=c,this}expand(t){let e=r.from(t).subtract(this.center).magnitude();return e>this.radius&&(this.radius=e),this}transform(t){this.center.transform(t);let e=(0,s.IL)(r,t);return this.radius=Math.max(e[0],Math.max(e[1],e[2]))*this.radius,this}distanceSquaredTo(t){let e=this.distanceTo(t);return e*e}distanceTo(t){return Math.max(0,r.from(t).subtract(this.center).len()-this.radius)}intersectPlane(t){let e=this.center,i=this.radius,o=t.normal.dot(e)+t.distance;return o<-i?"outside":o<i?"intersecting":"inside"}}},35966(t,e,i){i.d(e,{R:()=>c});var o=i(87597),s=i(4990),r=i(12858);let n=[new o.P([1,0,0]),new o.P([0,1,0]),new o.P([0,0,1])],a=new o.P,l=new o.P;class c{constructor(t=[]){this.planes=t}fromBoundingSphere(t){this.planes.length=2*n.length;let e=t.center,i=t.radius,o=0;for(let t of n){let s=this.planes[o],n=this.planes[o+1];s||(s=this.planes[o]=new r.Z),n||(n=this.planes[o+1]=new r.Z);let c=a.copy(t).scale(-i).add(e);s.fromPointNormal(c,t);let u=a.copy(t).scale(i).add(e),d=l.copy(t).negate();n.fromPointNormal(u,d),o+=2}return this}fromViewProjection(t,e={}){let i=function(t,e={}){if(16!==t.length||Array.from(t).some(t=>!Number.isFinite(t)))throw RangeError("Expected a finite view-projection matrix");let[i,o]=function(t={}){let e=t.depthRange??"negative-one-to-one";if("negative-one-to-one"!==e&&"zero-to-one"!==e)throw RangeError("Unknown depth range");let i="zero-to-one"===e?0:-1;return t.reversedDepth?[1,i]:[i,1]}(e),s=Math.min(i,o),n=Math.max(i,o),a=e=>[t[e],t[e+4],t[e+8],t[e+12]],l=a(0),c=a(1),u=a(2),d=a(3),h=(t,e,i)=>t.map((t,o)=>t+i*e[o]),g=h(u,d,-s),p=d.map((t,e)=>n*t-u[e]),f=[h(d,l,1),h(d,l,-1),h(d,c,1),h(d,c,-1),...e.reversedDepth?[p,g]:[g,p]],m=[];for(let[t,e,i,o]of f){let s=Math.hypot(t,e,i);if(0===s){if(o<0)throw RangeError("Empty clipping volume")}else m.push(new r.Z([t/s,e/s,i/s],o/s))}if(m.length<4)throw RangeError("Degenerate clipping volume");return m}(t,e);return this.planes.splice(0,this.planes.length,...i),this}computeVisibility(t){let e="inside";for(let i of this.planes)switch(t.intersectPlane(i)){case"outside":return"outside";case"intersecting":e="intersecting"}return e}computeVisibilityWithPlaneMask(t,e){if((0,s.v)(Number.isFinite(e),"parentPlaneMask is required."),e===c.MASK_OUTSIDE||e===c.MASK_INSIDE)return e;let i=c.MASK_INSIDE,o=this.planes;for(let s=0;s<this.planes.length;++s){let r=s<31?1<<s:0;if(s<31&&(e&r)==0)continue;let n=o[s],a=t.intersectPlane(n);if("outside"===a)return c.MASK_OUTSIDE;"intersecting"===a&&(i|=r)}return i}}c.MASK_OUTSIDE=0xffffffff,c.MASK_INSIDE=0,c.MASK_INDETERMINATE=0x7fffffff},12858(t,e,i){i.d(e,{Z:()=>l});var o=i(87597),s=i(4990),r=i(54901);let n=new o.P,a=new o.P;class l{constructor(t=[0,0,1],e=0){this.normal=new o.P,this.distance=-0,this.fromNormalDistance(t,e)}fromNormalDistance(t,e){return(0,s.v)(Number.isFinite(e)),this.normal.from(t).normalize(),this.distance=e,this}fromPointNormal(t,e){t=n.from(t),this.normal.from(e).normalize();let i=-this.normal.dot(t);return this.distance=i,this}fromCoefficients(t,e,i,o){return this.normal.set(t,e,i),(0,s.v)((0,r.aI)(this.normal.len(),1)),this.distance=o,this}clone(){return new l(this.normal,this.distance)}equals(t){return(0,r.aI)(this.distance,t.distance)&&(0,r.aI)(this.normal,t.normal)}getPointDistance(t){return this.normal.dot(t)+this.distance}transform(t){let e=a.copy(this.normal).transformAsVector(t).normalize(),i=this.normal.scale(-this.distance).transform(t);return this.fromPointNormal(i,e)}projectPointOntoPlane(t,e=[0,0,0]){let i=n.from(t),o=this.getPointDistance(i),s=a.copy(this.normal).scale(o);return i.subtract(s).to(e)}intersectWithRay(t,e=new o.P){let i=t.origin,s=t.direction,r=this.normal,n=r.dot(s);if(1e-15>Math.abs(n))return;let a=(-this.distance-r.dot(i))/n;if(!(a<0))return e.copy(s).multiplyByScalar(a).add(i)}}}}]);
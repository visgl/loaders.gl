"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["61892"],{895896(t,e,o){o.d(e,{A:()=>m});var s=o(347345),i=o(131886),r=o(954901),n=o(183588),a=o(542979);let l=new i.k().lookAt({eye:[0,0,1]});class c extends s.A{constructor(t){let e,{width:o,height:s,near:n=.1,far:a=1e3,zoom:c=0,target:m=[0,0,0],padding:u=null,flipY:p=!0}=t,h=t.zoomX??(Array.isArray(c)?c[0]:c),d=t.zoomY??(Array.isArray(c)?c[1]:c),g=Number.isFinite(t.zoom)?t.zoom:Math.min(h,d),f=Math.pow(2,g);(h!==g||d!==g)&&(e={unitsPerWorldUnit:[Math.pow(2,h)/f,Math.pow(2,d)/f,1]}),super({...t,position:m,viewMatrix:l.clone().scale([f,f*(p?-1:1),f]),projectionMatrix:function({width:t,height:e,near:o,far:s,padding:n}){let a=-t/2,l=t/2,c=-e/2,m=e/2;if(n){let{left:o=0,right:s=0,top:i=0,bottom:u=0}=n,p=(0,r.qE)((o+t-s)/2,0,t)-t/2,h=(0,r.qE)((i+e-u)/2,0,e)-e/2;a-=p,l-=p,c+=h,m+=h}return new i.k().ortho({left:a,right:l,bottom:c,top:m,near:o,far:s})}({width:o||1,height:s||1,padding:u,near:n,far:a}),zoom:g,distanceScales:e}),this.target=m,this.zoomX=h,this.zoomY=d,this.flipY=p}projectFlat([t,e]){let{unitsPerWorldUnit:o}=this.distanceScales;return[t*o[0],e*o[1]]}unprojectFlat([t,e]){let{unitsPerWorldUnit:o}=this.distanceScales;return[t/o[0],e/o[1]]}panByPosition(t,e,o){let s=(0,a.xJ)(e,this.pixelUnprojectionMatrix),i=this.projectFlat(t),r=n.WQ([],i,n.ze([],s)),l=n.WQ([],this.center,r);return{target:this.unprojectFlat(l)}}}c.displayName="OrthographicViewport";let m=c},775712(t,e,o){o.d(e,{A:()=>z});var s=o(603459),i=o(591222),r=o(284175),n=o(846487),a=o(378168),l=o(119754),c=o(60608),m=o(907914),u=o(188599),p=o(755861),h=o(984506),d=o(843874),g=o(83205),f=o(588867),v=o(159448),y=o(121671);let M=`\
layout(std140) uniform simpleMeshUniforms {
  float sizeScale;
  bool composeModelMatrix;
  bool hasTexture;
  bool flatShading;
  highp uint rowIndexOffset;
} simpleMesh;
`,x={name:"simpleMesh",source:`\
struct SimpleMeshUniforms {
  sizeScale: f32,
  composeModelMatrix: i32,
  hasTexture: i32,
  flatShading: i32,
  rowIndexOffset: u32,
};

@group(0) @binding(auto) var<uniform> simpleMesh: SimpleMeshUniforms;
@group(0) @binding(auto) var simpleMeshTexture: texture_2d<f32>;
@group(0) @binding(auto) var simpleMeshTextureSampler: sampler;
`,vs:M,fs:M,uniformTypes:{sizeScale:"f32",composeModelMatrix:"i32",hasTexture:"i32",flatShading:"i32",rowIndexOffset:"u32"}},C=`#version 300 es
#define SHADER_NAME simple-mesh-layer-vs
in vec3 positions;
in vec3 normals;
in vec3 colors;
in vec2 texCoords;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in vec4 instanceColors;
in vec3 instanceModelMatrixCol0;
in vec3 instanceModelMatrixCol1;
in vec3 instanceModelMatrixCol2;
in vec3 instanceTranslation;
out vec2 vTexCoord;
out vec3 cameraPosition;
out vec3 normals_commonspace;
out vec4 position_commonspace;
out vec4 vColor;
void main(void) {
geometry.worldPosition = instancePositions;
geometry.uv = texCoords;
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + simpleMesh.rowIndexOffset);
vTexCoord = texCoords;
cameraPosition = project.cameraPosition;
vColor = vec4(colors * instanceColors.rgb, instanceColors.a);
mat3 instanceModelMatrix = mat3(instanceModelMatrixCol0, instanceModelMatrixCol1, instanceModelMatrixCol2);
vec3 pos = (instanceModelMatrix * positions) * simpleMesh.sizeScale + instanceTranslation;
if (simpleMesh.composeModelMatrix) {
DECKGL_FILTER_SIZE(pos, geometry);
normals_commonspace = project_normal(normalTransform_direction(instanceModelMatrix, normals));
geometry.worldPosition += pos;
vec3 high = instancePositions + pos;
vec3 low = instancePositions64Low;
if (project.projectionMode == PROJECTION_MODE_IDENTITY) {
bvec3 local = greaterThan(abs(instancePositions), abs(pos));
high = mix(high, instancePositions, local);
low = mix(low, instancePositions64Low + pos, local);
}
gl_Position = project_position_to_clipspace(high, low, vec3(0.0), position_commonspace);
geometry.position = position_commonspace;
}
else {
pos = project_size(pos);
DECKGL_FILTER_SIZE(pos, geometry);
gl_Position = project_position_to_clipspace(instancePositions, instancePositions64Low, pos, position_commonspace);
geometry.position = position_commonspace;
normals_commonspace = project_normal(normalTransform_direction(instanceModelMatrix, normals));
}
geometry.normal = normals_commonspace;
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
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
geometry.uv = vTexCoord;
vec3 normal;
if (simpleMesh.flatShading) {
normal = normalize(cross(dFdx(position_commonspace.xyz), dFdy(position_commonspace.xyz)));
} else {
normal = normals_commonspace;
}
vec4 color = simpleMesh.hasTexture ? texture(sampler, vTexCoord) : vColor;
DECKGL_FILTER_COLOR(color, geometry);
vec3 lightColor = lighting_getLightColor(color.rgb, cameraPosition, position_commonspace.xyz, normal);
fragColor = vec4(lightColor, color.a * layer.opacity);
}
`,_=`\
struct Attributes {
  @builtin(instance_index) instanceIndex: u32,
  @location(0) positions: vec3<f32>,
  @location(1) normals: vec3<f32>,
  @location(2) colors: vec3<f32>,
  @location(3) texCoords: vec2<f32>,
  @location(4) instancePositions: vec3<f32>,
  @location(5) instancePositions64Low: vec3<f32>,
  @location(6) instanceColors: vec4<f32>,
  @location(7) instanceModelMatrixCol0: vec3<f32>,
  @location(8) instanceModelMatrixCol1: vec3<f32>,
  @location(9) instanceModelMatrixCol2: vec3<f32>,
  @location(10) instanceTranslation: vec3<f32>,
};

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) texCoords: vec2<f32>,
  @location(2) normal: vec3<f32>,
  @location(3) positionCommon: vec3<f32>,
  @location(4) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;

  geometry.worldPosition = attributes.instancePositions;
  geometry.uv = attributes.texCoords;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.instanceIndex + simpleMesh.rowIndexOffset);

  let instanceModelMatrix = mat3x3<f32>(
    attributes.instanceModelMatrixCol0,
    attributes.instanceModelMatrixCol1,
    attributes.instanceModelMatrixCol2
  );
  var meshPosition =
    (instanceModelMatrix * attributes.positions) * simpleMesh.sizeScale +
    attributes.instanceTranslation;

  if (simpleMesh.composeModelMatrix != 0) {
    DECKGL_FILTER_SIZE(&meshPosition, geometry);
    geometry.normal = project_normal(normalTransform_direction(instanceModelMatrix, attributes.normals));
    geometry.worldPosition += meshPosition;
    // Preserve local detail until identity projection subtracts the viewport origin.
    var high = attributes.instancePositions + meshPosition;
    var low = attributes.instancePositions64Low;
    if (project.projectionMode == PROJECTION_MODE_IDENTITY) {
      let local = abs(attributes.instancePositions) > abs(meshPosition);
      high = select(high, attributes.instancePositions, local);
      low = select(low, attributes.instancePositions64Low + meshPosition, local);
    }
    let projected = project_position_to_clipspace_and_commonspace(
      high,
      low,
      vec3<f32>(0.0)
    );
    geometry.position = projected.commonPosition;
    varyings.position = projected.clipPosition;
  } else {
    meshPosition = project_size_vec3(meshPosition);
    DECKGL_FILTER_SIZE(&meshPosition, geometry);
    let projected = project_position_to_clipspace_and_commonspace(
      attributes.instancePositions,
      attributes.instancePositions64Low,
      meshPosition
    );
    geometry.position = projected.commonPosition;
    geometry.normal = project_normal(normalTransform_direction(instanceModelMatrix, attributes.normals));
    varyings.position = projected.clipPosition;
  }

  varyings.color = vec4<f32>(
    attributes.colors * attributes.instanceColors.rgb,
    attributes.instanceColors.a
  );
  varyings.texCoords = attributes.texCoords;
  varyings.normal = geometry.normal;
  varyings.positionCommon = geometry.position.xyz;
  varyings.pickingColor = geometry.pickingColor;
  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);
  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = varyings.texCoords;
  fragmentGeometry.uv = geometry.uv;

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    var extensionColor = vec4<f32>(varyings.pickingColor, 1.0);
    DECKGL_FILTER_COLOR(&extensionColor, fragmentGeometry);
    // Color filters may discard, but must not alter the picking payload.
    return vec4<f32>(varyings.pickingColor, 1.0);
  }

  var color = varyings.color;
  if (simpleMesh.hasTexture != 0) {
    color = textureSample(simpleMeshTexture, simpleMeshTextureSampler, varyings.texCoords);
  }

  var normal = varyings.normal;
  if (simpleMesh.flatShading != 0) {
    // WebGPU's screen-space Y axis reverses the derivative orientation used by GLSL flat shading.
    normal = normalize(cross(dpdy(varyings.positionCommon), dpdx(varyings.positionCommon)));
  }

  DECKGL_FILTER_COLOR_BEFORE_LIGHTING(&color, fragmentGeometry);
  color = vec4<f32>(
    lighting_getLightColor2(color.rgb, project.cameraPosition, varyings.positionCommon, normal),
    color.a * layer.opacity
  );

  if (picking.isHighlightActive > 0.5) {
    let highlightedColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedColor))) {
      let blendedAlpha = picking.highlightColor.a + color.a * (1.0 - picking.highlightColor.a);
      if (blendedAlpha > 0.0) {
        color = vec4<f32>(
          mix(color.rgb, picking.highlightColor.rgb, picking.highlightColor.a / blendedAlpha),
          blendedAlpha
        );
      }
    }
  }

  DECKGL_FILTER_COLOR(&color, fragmentGeometry);
  return deckgl_premultiplied_alpha(color);
}
`;var w=o(629581),P=o(434980);function T(t){let e=t.positions||t.POSITION;s.A.assert(e,'no "postions" or "POSITION" attribute in mesh');let o=e.value.length/e.size,i=t.COLOR_0||t.colors;i||(i={size:3,value:new Float32Array(3*o).fill(1)});let r=t.NORMAL||t.normals;r||(r={size:3,value:new Float32Array(3*o).fill(0)});let n=t.TEXCOORD_0||t.texCoords;return n||(n={size:2,value:new Float32Array(2*o).fill(0)}),{positions:e,colors:i,normals:r,texCoords:n}}function A(t){if(t instanceof d.V2)return t.attributes=T(t.attributes),t;if(!t.attributes)return new d.V2({topology:"triangle-list",attributes:T(t)});{let{indices:e}=t,o=e?.value,s=o instanceof Int32Array?{...e,value:new Uint32Array(o.buffer,o.byteOffset,o.length)}:e;return new d.V2({...t,indices:s,topology:"triangle-list",attributes:T(t.attributes)})}}let I=t=>t.position,O=[0,0,0,255];function S(t){return void 0===t.owner&&t.transferOwnershipTo(null),t}function L(t){if(t instanceof g.u)return!!(t.attributes.normals||t.bufferLayout?.some(t=>t.attributes?.some(t=>"normals"===t.attribute)));let e=t.attributes||t;return!!(e.NORMAL||e.normals)}class E extends i.A{getShaders(){return super.getShaders({vs:C,fs:b,source:_,defines:{TERRAIN_COVER_BEFORE_LIGHTING:!0},modules:[r.A,n.A,a.w,l.Ay,h.K,x]})}getBounds(){if(this.props._instanced)return this.state.columns?this.state.columns.getBounds():super.getBounds();let t=this.state.positionBounds;if(t)return t;let{mesh:e}=this.props;if(!e||e instanceof g.u)return null;if(!(t=e.header?.boundingBox)){let{attributes:o}=A(e);o.POSITION=o.POSITION||o.positions,t=(0,P.l)(o)}let o=this.getAttributeManager()?.getAttributes().instanceModelMatrix,s=o?.value;if(t&&s&&s.length>=12&&this.getNumInstances()>0){let e=[[1/0,1/0,1/0],[-1/0,-1/0,-1/0]],i=o.constant?1:Math.min(this.getNumInstances(),Math.floor(s.length/12));for(let o=0;o<i;o++){let i=12*o;for(let o=0;o<8;o++){let r=t[1&o][0],n=t[o>>1&1][1],a=t[o>>2&1][2];for(let t=0;t<3;t++){let o=(s[i+t]*r+s[i+t+3]*n+s[i+t+6]*a)*this.props.sizeScale+s[i+t+9];e[0][t]=Math.min(e[0][t],o),e[1][t]=Math.max(e[1][t],o)}}}t=e}let i=super.getBounds();return t&&i&&(t=t.map((t,e)=>t.map((t,o)=>t+(i[e][o]||0)))),this.state.positionBounds=t,t}initializeState(){this.initializeAccessorAttributes(),this.setState({emptyTexture:this.context.device.createTexture({data:new Uint8Array(4),width:1,height:1})})}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{transition:!0,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),size:3,accessor:"getPosition"},instanceColors:{type:"unorm8",transition:!0,size:this.props.colorFormat.length,accessor:"getColor",semanticType:"color",defaultValue:O},instanceModelMatrix:y.UB})}updateState(t){let{mesh:e}=t.props;if(e instanceof g.u&&e!==t.oldProps.mesh&&function(t){if(t.indices&&t.indices.data.length>1||Object.values(t.attributes).some(t=>t&&"data"in t&&t.data.length>1))throw Error("SimpleMeshLayer GPU mesh attributes and indices must be single-chunk")}(e),Object.keys(this.resolveColumns(w.cc)).length)return void this.updateColumnState(t);let o=this.restoreAccessorState();super.updateState(t);let{props:s,oldProps:i,changeFlags:r}=t;r.propsOrDataChanged&&(this.state.positionBounds=null),(o||s.mesh!==i.mesh||r.extensionsChanged)&&(this.state.positionBounds=null,this.state.model?.destroy(),this.state.model=void 0,s.mesh&&(this.state.model=this.getModel(s.mesh),this.setState({hasNormals:L(s.mesh)})),this.getAttributeManager().invalidateAll()),s.texture!==i.texture&&s.texture instanceof p.g&&this.setTexture(s.texture),this.state.model&&this.state.model.setTopology(this.getMeshTopology())}updateColumnState(t){let{props:e,oldProps:o,changeFlags:s}=t;if(e.extensions.length||Object.keys(e.transitions||{}).length)throw Error("SimpleMesh Arrow columns do not support extensions or transitions");let i=!this.state.columns;i&&(this.state.model?.destroy(),this.state.model=void 0,this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new c.h(this.context.device,{...w.cc,colors:{...w.cc.colors,defaultColor:O}},"SimpleMesh")),(i||e.mesh!==o.mesh)&&this.updateColumnModel(e.mesh);let r=this.state.arrowModel;r&&(r.setTopology(this.getMeshTopology()),r.shaderInputs.setProps({simpleMesh:this.getTextureProps(e.texture)})),this.updateInstanceColumns(t)}getMeshTopology(){let{mesh:t,wireframe:e}=this.props;return e?"line-strip":t instanceof g.u?t.topology:"triangle-list"}updateColumnModel(t){if(this.state.arrowModel?.destroy(),this.state.ownedArrowGeometry?.destroy(),this.state.arrowModel=void 0,this.state.ownedArrowGeometry=void 0,this.state.positionBounds=null,!t)return;let e=t instanceof g.u?S(t):(0,f.M)(this.context.device,A(t));e!==t&&(this.state.ownedArrowGeometry=e),this.state.hasNormals=L(t),this.state.arrowModel=new v.X(this.context.device,{...this.getShaders(),id:this.props.id,geometry:e,bufferLayout:this.state.columns.getBufferLayouts(),isInstanced:!0,inferDrawCount:"instance"})}updateInstanceColumns({props:t,oldProps:e,changeFlags:o}){let s=w.EN.some(o=>{let s=t[o],i=e[o];return("function"!=typeof s||"function"!=typeof i)&&!(0,m.b)(s,i,1)});this.state.columns.updateIfNeeded({props:t,oldProps:e,changeFlags:{...o,dataChanged:o.dataChanged||!!s&&"mesh transforms changed"}},{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:t=>this.raiseError(t,"converting Arrow columns"),prepareFallbacks:(e,o,s)=>(0,w._3)(this.context.device,t,e,o,s),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!t.positions&&t.getPosition===I&&!t.data?.attributes?.getPosition}})}restoreAccessorState(){return!!this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.updateColumnModel(null),this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),!0)}getModels(){return this.state?.arrowModel?[this.state.arrowModel]:super.getModels()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}finalizeState(t){super.finalizeState(t),this.state.columns?.destroy(),this.state.ownedArrowGeometry?.destroy(),this.state.emptyTexture.destroy()}draw(t){let{columns:e}=this.state,o=this.state.arrowModel??this.state.model;if(!o)return;let{viewport:s,renderPass:i}=this.context,{sizeScale:r,coordinateSystem:n,_instanced:a}=this.props,l={sizeScale:r,rowIndexOffset:0,composeModelMatrix:!a||(0,y.wi)(s,this.state.sourceCrs?.signature||n,!!this.state.preproject),flatShading:!this.state.hasNormals};o.shaderInputs.setProps({simpleMesh:l}),e?e.draw(o,i,t=>o.shaderInputs.setProps({simpleMesh:{rowIndexOffset:t}}),this.getModelDrawOptions(o,t),this.getNumInstances()):o.draw(i,this.getModelDrawOptions(o,t))}get isLoaded(){return!!((this.state?.model||this.state?.arrowModel)&&!this.state.columns?.loading&&super.isLoaded)}getModel(t){let e=new u.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:t instanceof g.u?S(t):A(t),isInstanced:!0});return e.shaderInputs.setProps({simpleMesh:this.getTextureProps(this.props.texture)}),e}setTexture(t){let{model:e}=this.state;e&&e.shaderInputs.setProps({simpleMesh:this.getTextureProps(t)})}getTextureProps(t){let e=t||this.state.emptyTexture;return{..."webgpu"===this.context.device.type?{simpleMeshTexture:e}:{sampler:e},hasTexture:!!t}}}E.defaultProps={mesh:{type:"object",value:null,async:!0},texture:{type:"image",value:null,async:!0},positions:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},sizeScale:{type:"number",value:1,min:0},_instanced:!0,wireframe:!1,material:!0,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:I},getColor:{type:"accessor",arrow:!0,value:O},getOrientation:{type:"accessor",arrow:"row",value:[0,0,0]},getScale:{type:"accessor",arrow:"row",value:[1,1,1]},getTranslation:{type:"accessor",arrow:"row",value:[0,0,0]},getTransformMatrix:{type:"accessor",arrow:"row",value:[]},textureParameters:{type:"object",ignore:!0,value:null}},E.layerName="SimpleMeshLayer";let z=E},121671(t,e,o){o.d(e,{L6:()=>c,UB:()=>m,wi:()=>u});var s=o(953439);let i=Math.PI/180,r=new Float32Array(16),n=new Float32Array(12);function a(t,e,o){let s=e[0]*i,r=e[1]*i,n=e[2]*i,a=Math.sin(n),l=Math.sin(s),c=Math.sin(r),m=Math.cos(n),u=Math.cos(s),p=Math.cos(r),h=o[0],d=o[1],g=o[2];t[0]=h*p*u,t[1]=h*c*u,t[2]=-(h*l),t[3]=d*(-c*m+p*l*a),t[4]=d*(p*m+c*l*a),t[5]=d*u*a,t[6]=g*(c*a+p*l*m),t[7]=g*(-p*a+c*l*m),t[8]=g*u*m}function l(t){return t[0]=t[0],t[1]=t[1],t[2]=t[2],t[3]=t[4],t[4]=t[5],t[5]=t[6],t[6]=t[8],t[7]=t[9],t[8]=t[10],t[9]=t[12],t[10]=t[13],t[11]=t[14],t.subarray(0,12)}function c(t,e,o,s){if(t?.length===16)return l(new Float32Array(t));let i=new Float32Array(12);return a(i,e,o),i.set(s,9),i}let m={size:12,accessor:["getOrientation","getScale","getTranslation","getTransformMatrix"],shaderAttributes:{instanceModelMatrixCol0:{size:3,elementOffset:0},instanceModelMatrixCol1:{size:3,elementOffset:3},instanceModelMatrixCol2:{size:3,elementOffset:6},instanceTranslation:{size:3,elementOffset:9}},update(t,{startRow:e,endRow:o}){let{data:i,getOrientation:c,getScale:m,getTranslation:u,getTransformMatrix:p}=this.props,h=Array.isArray(p)&&16===p.length,d=Array.isArray(m),g=Array.isArray(c),f=Array.isArray(u),v="function"==typeof p;t.constant=h||!v&&g&&d&&f;let y=t.value;if(t.constant){let e;h?(r.set(p),e=l(r)):(a(e=n,c,m),e.set(u,9)),t.value=new Float32Array(e)}else{let h=e*t.size,{iterable:M,objectInfo:x}=(0,s.X)(i,e,o);for(let t of M){let e;x.index++;let o=v?p(t,x):null;o?.length===16?(r.set(o),e=l(r)):(a(e=n,g?c:c(t,x),d?m:m(t,x)),e.set(f?u:u(t,x),9)),y[h++]=e[0],y[h++]=e[1],y[h++]=e[2],y[h++]=e[3],y[h++]=e[4],y[h++]=e[5],y[h++]=e[6],y[h++]=e[7],y[h++]=e[8],y[h++]=e[9],y[h++]=e[10],y[h++]=e[11]}}}};function u(t,e,o=!1){return o?"cartesian"===e:e===t.crs?.signature||"cartesian"===e||"meter-offsets"===e||"default"===e&&!t.isGeospatial}},629581(t,e,o){o.d(e,{EN:()=>n,_3:()=>c,cc:()=>l});var s=o(953439),i=o(508994),r=o(121671);let n=["getTransformMatrix","getOrientation","getScale","getTranslation"],a=Object.keys(r.UB.shaderAttributes),l={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",size:4}};for(let t of a)l[t]={attribute:t,accessor:t,semantic:"vector",size:3,prop:!1};function c(t,e,o,l,c){let m=e.data?.attributes?.instanceModelMatrix,u=m instanceof i.h?{buffer:m}:ArrayBuffer.isView(m)?{value:m}:m;if(!u){let t=n.map(t=>e[t]),i="function"!=typeof t[0]&&t[0]?.length===16||t.every(t=>Array.isArray(t)),a=i?1:l,c=new Float32Array(12*a),{objectInfo:m}=(0,s.X)(e.data);for(let e=0;e<a;e++){m.index=e;let s=o.at(e),i="function"==typeof t[0]?t[0](s,m):t[0],[n,a,l]=i?.length===16?[[],[],[]]:t.slice(1).map(t=>"function"==typeof t?t(s,m):t);c.set((0,r.L6)(i,n,a,l),12*e)}u={value:c,constant:i}}if(!u.constant&&!u.buffer&&l){let e=t.createBuffer({data:u.value,usage:i.h.VERTEX|i.h.COPY_DST});c(e),u={...u,buffer:e}}return Object.fromEntries(a.map((t,e)=>[t,{...u,size:3,stride:u.stride??48,offset:(u.offset??0)+12*e}]))}},378168(t,e,o){o.d(e,{w:()=>a});var s=o(289907),i=o(825261),r=o(996489),n=o(263484);let a={name:"phongMaterial",firstBindingSlot:0,bindingLayout:[{name:"phongMaterial",group:3}],dependencies:[i.x,s.$n],source:r.X,vs:n.X,fs:n.l,defines:{LIGHTING_FRAGMENT:!0},uniformTypes:{unlit:"i32",ambient:"f32",diffuse:"f32",shininess:"f32",specularColor:"vec3<f32>"},defaultUniforms:{unlit:!1,ambient:.35,diffuse:.6,shininess:32,specularColor:[38.25,38.25,38.25]},getUniforms:t=>({...a.defaultUniforms,...t})}},984506(t,e,o){o.d(e,{K:()=>s});let s={name:"normalTransform",vs:`
vec3 normalTransform_direction(mat3 transform, vec3 normal) {
  mat3 cofactors = mat3(
    cross(transform[1], transform[2]),
    cross(transform[2], transform[0]),
    cross(transform[0], transform[1])
  );
  vec3 direction = cofactors * normal;
  return dot(transform[0], cofactors[0]) < 0.0 ? -direction : direction;
}
`,source:`
fn normalTransform_direction(transform: mat3x3f, normal: vec3f) -> vec3f {
  let cofactors = mat3x3f(
    cross(transform[1], transform[2]),
    cross(transform[2], transform[0]),
    cross(transform[0], transform[1])
  );
  let direction = cofactors * normal;
  return select(direction, -direction, dot(transform[0], cofactors[0]) < 0.0);
}
`}}}]);
"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["34432"],{500291(t,e,o){o.d(e,{A:()=>G});var i=o(591222),s=o(284175),n=o(846487),r=o(378168),a=o(487238),l=o(119754),c=o(188599),u=o(609350),f=o(159448),d=o(843874),g=o(663010),m=o(588867),p=o(67645),h=o(60608);let v=[0,0,0,255],y={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",allowPackedXY:!0,size:3},elevations:{attribute:"instanceElevations",accessor:"getElevation",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1e3},fillColors:{attribute:"instanceFillColors",accessor:"getFillColor",arrowAccessor:!0,semantic:"color",defaultColor:v,size:4},lineColors:{attribute:"instanceLineColors",accessor:"getLineColor",arrowAccessor:!0,semantic:"color",defaultColor:v,size:4},lineWidths:{attribute:"instanceStrokeWidths",accessor:"getLineWidth",arrowAccessor:!0,semantic:"scalar",size:1,defaultValue:1}};function C(t){return Object.keys((0,p.S)(t,y)).length>0}class x extends h.h{constructor(t){super(t,y,"Column")}}var b=o(603459),_=o(119608);class P extends d.V2{constructor(t){let{indices:e,attributes:o}=function(t){let{radius:e,height:o=1,nradial:i=10}=t,{vertices:s}=t;s&&(b.A.assert(s.length>=i),s=s.flatMap(t=>[t[0],t[1]]),(0,_.UD)(s,"counter-clockwise"));let n=o>0,r=i+1,a=n?3*r+1:i,l=2*Math.PI/i,c=new Uint16Array(n?3*i*2:0),u=new Float32Array(3*a),f=new Float32Array(3*a),d=0;if(n){for(let t=0;t<r;t++){let n=t*l,r=t%i,a=Math.sin(n),c=Math.cos(n);for(let t=0;t<2;t++)u[d+0]=s?s[2*r]:c*e,u[d+1]=s?s[2*r+1]:a*e,u[d+2]=(.5-t)*o,f[d+0]=s?s[2*r]:c,f[d+1]=s?s[2*r+1]:a,d+=3}u[d+0]=u[d-3],u[d+1]=u[d-2],u[d+2]=u[d-1],d+=3}for(let t=+!n;t<r;t++){let n=Math.floor(t/2)*Math.sign(.5-t%2),r=n*l,a=(n+i)%i,c=Math.sin(r),g=Math.cos(r);u[d+0]=s?s[2*a]:g*e,u[d+1]=s?s[2*a+1]:c*e,u[d+2]=o/2,f[d+2]=1,d+=3}if(n){let t=0;for(let e=0;e<i;e++)c[t++]=2*e+0,c[t++]=2*e+2,c[t++]=2*e+0,c[t++]=2*e+1,c[t++]=2*e+1,c[t++]=2*e+3}return{indices:c,attributes:{POSITION:{size:3,value:u},NORMAL:{size:3,value:f}}}}(t);super({...t,topology:"line-list",indices:e,attributes:o})}}let w=`\
layout(std140) uniform columnUniforms {
  float radius;
  float angle;
  vec2 offset;
  bool extruded;
  bool stroked;
  bool isStroke;
  float coverage;
  float elevationScale;
  float edgeDistance;
  float widthScale;
  float widthMinPixels;
  float widthMaxPixels;
  highp int radiusUnits;
  highp int widthUnits;
  highp uint rowIndexOffset;
} column;
`,k={name:"column",source:`\
struct ColumnUniforms {
  radius: f32,
  angle: f32,
  offset: vec2<f32>,
  extruded: i32,
  stroked: i32,
  isStroke: i32,
  coverage: f32,
  elevationScale: f32,
  edgeDistance: f32,
  widthScale: f32,
  widthMinPixels: f32,
  widthMaxPixels: f32,
  radiusUnits: i32,
  widthUnits: i32,
  rowIndexOffset: u32,
};

@group(0) @binding(auto) var<uniform> column: ColumnUniforms;
`,vs:w,fs:w,uniformTypes:{radius:"f32",angle:"f32",offset:"vec2<f32>",extruded:"i32",stroked:"i32",isStroke:"i32",coverage:"f32",elevationScale:"f32",edgeDistance:"f32",widthScale:"f32",widthMinPixels:"f32",widthMaxPixels:"f32",radiusUnits:"i32",widthUnits:"i32",rowIndexOffset:"u32"}},S=`\
struct Attributes {
  @builtin(instance_index) instanceIndex: u32,
  @location(0) positions: vec3<f32>,
  @location(1) normals: vec3<f32>,
  @location(2) instancePositions: vec3<f32>,
  @location(3) instancePositions64Low: vec3<f32>,
  @location(4) instanceElevations: f32,
  @location(5) instanceFillColors: vec4<f32>,
  @location(6) instanceLineColors: vec4<f32>,
  @location(7) instanceStrokeWidths: f32,
};

fn getRotationMatrix(angle: f32) -> mat2x2<f32> {
  let s = sin(angle);
  let c = cos(angle);
  return mat2x2<f32>(
    vec2<f32>(c, s),
    vec2<f32>(-s, c)
  );
}

fn getOffset(
  positions: vec3<f32>,
  strokeOffsetRatio: f32,
  dotRadius: f32,
  rotationMatrix: mat2x2<f32>
) -> vec3<f32> {
  var offset = (rotationMatrix * positions.xy * strokeOffsetRatio + column.offset) * dotRadius;
  if (column.radiusUnits == UNIT_METERS) {
    offset = project_size_vec2(offset);
  } else if (column.radiusUnits == UNIT_PIXELS) {
    offset = project_pixel_size_vec2(offset);
  }
  return vec3<f32>(offset, 0.0);
}
`,M=`\
  // Color filters may discard, but must not alter the picking payload.
  DECKGL_FILTER_COLOR(&fragColor, fragmentGeometry);

  if (picking.isActive > 0.5) {
    if (!picking_isColorValid(varyings.pickingColor)) {
      discard;
    }
    return picking_getFragmentOutput(varyings.pickingColor, varyings.position);
  }

  if (picking.isHighlightActive > 0.5) {
    let highlightedObjectColor = picking_normalizeColor(picking.highlightedObjectColor);
    if (picking_isColorZero(abs(varyings.pickingColor - highlightedObjectColor))) {
      let highlightAlpha = picking.highlightColor.a;
      let blendedAlpha = highlightAlpha + fragColor.a * (1.0 - highlightAlpha);
      if (blendedAlpha > 0.0) {
        let highlightRatio = highlightAlpha / blendedAlpha;
        fragColor = vec4<f32>(
          mix(fragColor.rgb, picking.highlightColor.rgb, highlightRatio),
          blendedAlpha
        );
      } else {
        fragColor = vec4<f32>(fragColor.rgb, 0.0);
      }
    }
  }

  return deckgl_premultiplied_alpha(fragColor);
`,I=`\
${S}

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;

  geometry.worldPosition = attributes.instancePositions;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.instanceIndex + column.rowIndexOffset);
  varyings.pickingColor = geometry.pickingColor;

  let isStroke = column.isStroke != 0;
  let baseColor = select(attributes.instanceFillColors, attributes.instanceLineColors, isStroke);
  let rotationMatrix = getRotationMatrix(column.angle);

  var elevation = 0.0;
  var strokeOffsetRatio = 1.0;

  if (column.extruded != 0) {
    elevation =
      attributes.instanceElevations * (attributes.positions.z + 1.0) / 2.0 * column.elevationScale;
  } else if (column.stroked != 0) {
    let widthPixels = clamp(
      project_unit_size_to_pixel(attributes.instanceStrokeWidths * column.widthScale, column.widthUnits),
      column.widthMinPixels,
      column.widthMaxPixels
    ) / 2.0;
    let halfOffset =
      project_pixel_size_float(widthPixels) /
      project_size_float(column.edgeDistance * column.coverage * column.radius);
    if (isStroke) {
      strokeOffsetRatio -= sign(attributes.positions.z) * halfOffset;
    } else {
      strokeOffsetRatio -= halfOffset;
    }
  }

  let shouldRender = select(0.0, 1.0, baseColor.a > 0.0 && attributes.instanceElevations >= 0.0);
  let dotRadius = column.radius * column.coverage * shouldRender;
  let centroidPosition =
    vec3<f32>(
      attributes.instancePositions.xy,
      attributes.instancePositions.z + elevation
    );
  var offset = getOffset(attributes.positions, strokeOffsetRatio, dotRadius, rotationMatrix);
  DECKGL_FILTER_SIZE(&offset, geometry);
  let projected = project_position_to_clipspace_and_commonspace(
    centroidPosition,
    attributes.instancePositions64Low,
    offset
  );

  geometry.position = projected.commonPosition;
  geometry.normal = project_normal(vec3<f32>(rotationMatrix * attributes.normals.xy, attributes.normals.z));

  let lightColor = lighting_getLightColor2(
    baseColor.rgb,
    project.cameraPosition,
    geometry.position.xyz,
    geometry.normal
  );

  varyings.position = projected.clipPosition;
  varyings.color = vec4<f32>(
    select(baseColor.rgb, lightColor, column.extruded != 0 && !isStroke),
    baseColor.a * layer.opacity
  );

  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);

  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = vec2<f32>(0.0);
  fragmentGeometry.uv = geometry.uv;
  var fragColor = varyings.color;

${M}}
`,O=`\
${S}

struct Varyings {
  @builtin(position) position: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) cameraPosition: vec3<f32>,
  @location(2) positionCommonspace: vec4<f32>,
  @location(3) pickingColor: vec3<f32>,
};

@vertex
fn vertexMain(attributes: Attributes) -> Varyings {
  var varyings: Varyings;

  geometry.worldPosition = attributes.instancePositions;
  geometry.pickingColor = picking_getPickingColorFromIndex(attributes.instanceIndex + column.rowIndexOffset);
  varyings.pickingColor = geometry.pickingColor;

  let isStroke = column.isStroke != 0;
  let baseColor = select(attributes.instanceFillColors, attributes.instanceLineColors, isStroke);
  let rotationMatrix = getRotationMatrix(column.angle);

  var elevation = 0.0;
  var strokeOffsetRatio = 1.0;

  if (column.extruded != 0) {
    elevation =
      attributes.instanceElevations * (attributes.positions.z + 1.0) / 2.0 * column.elevationScale;
  } else if (column.stroked != 0) {
    let widthPixels = clamp(
      project_unit_size_to_pixel(attributes.instanceStrokeWidths * column.widthScale, column.widthUnits),
      column.widthMinPixels,
      column.widthMaxPixels
    ) / 2.0;
    let halfOffset =
      project_pixel_size_float(widthPixels) /
      project_size_float(column.edgeDistance * column.coverage * column.radius);
    if (isStroke) {
      strokeOffsetRatio -= sign(attributes.positions.z) * halfOffset;
    } else {
      strokeOffsetRatio -= halfOffset;
    }
  }

  let shouldRender = select(0.0, 1.0, baseColor.a > 0.0 && attributes.instanceElevations >= 0.0);
  let dotRadius = column.radius * column.coverage * shouldRender;
  let centroidPosition =
    vec3<f32>(
      attributes.instancePositions.xy,
      attributes.instancePositions.z + elevation
    );
  var offset = getOffset(attributes.positions, strokeOffsetRatio, dotRadius, rotationMatrix);
  DECKGL_FILTER_SIZE(&offset, geometry);
  let projected = project_position_to_clipspace_and_commonspace(
    centroidPosition,
    attributes.instancePositions64Low,
    offset
  );

  geometry.position = projected.commonPosition;
  geometry.normal = project_normal(vec3<f32>(rotationMatrix * attributes.normals.xy, attributes.normals.z));

  varyings.position = projected.clipPosition;
  varyings.color = vec4<f32>(baseColor.rgb, baseColor.a * layer.opacity);
  varyings.cameraPosition = project.cameraPosition;
  varyings.positionCommonspace = projected.commonPosition;

  DECKGL_FILTER_GL_POSITION(&varyings.position, geometry);

  return varyings;
}

@fragment
fn fragmentMain(varyings: Varyings) -> @location(0) vec4<f32> {
  geometry.uv = vec2<f32>(0.0);
  fragmentGeometry.uv = geometry.uv;

  var fragColor = varyings.color;
  if (column.extruded != 0 && column.isStroke == 0) {
    // WebGPU's screen-space Y axis reverses the derivative orientation used by GLSL flat shading.
    let normal = normalize(cross(dpdy(varyings.positionCommonspace.xyz), dpdx(varyings.positionCommonspace.xyz)));
    fragColor = vec4<f32>(
      lighting_getLightColor2(
        varyings.color.rgb,
        varyings.cameraPosition,
        varyings.positionCommonspace.xyz,
        normal
      ),
      varyings.color.a
    );
  }

${M}}
`,L=`#version 300 es
#define SHADER_NAME column-layer-vertex-shader
in vec3 positions;
in vec3 normals;
in vec3 instancePositions;
in float instanceElevations;
in vec3 instancePositions64Low;
in vec4 instanceFillColors;
in vec4 instanceLineColors;
in float instanceStrokeWidths;
out vec4 vColor;
#ifdef FLAT_SHADING
out vec3 cameraPosition;
out vec4 position_commonspace;
#endif
void main(void) {
geometry.worldPosition = instancePositions;
vec4 color = column.isStroke ? instanceLineColors : instanceFillColors;
mat2 rotationMatrix = mat2(cos(column.angle), sin(column.angle), -sin(column.angle), cos(column.angle));
float elevation = 0.0;
float strokeOffsetRatio = 1.0;
if (column.extruded) {
elevation = instanceElevations * (positions.z + 1.0) / 2.0 * column.elevationScale;
} else if (column.stroked) {
float widthPixels = clamp(
project_size_to_pixel(instanceStrokeWidths * column.widthScale, column.widthUnits),
column.widthMinPixels, column.widthMaxPixels) / 2.0;
float halfOffset = project_pixel_size(widthPixels) / project_size(column.edgeDistance * column.coverage * column.radius);
if (column.isStroke) {
strokeOffsetRatio -= sign(positions.z) * halfOffset;
} else {
strokeOffsetRatio -= halfOffset;
}
}
float shouldRender = float(color.a > 0.0 && instanceElevations >= 0.0);
float dotRadius = column.radius * column.coverage * shouldRender;
geometry.pickingColor = picking_getPickingColorFromIndex(uint(gl_InstanceID) + column.rowIndexOffset);
vec3 centroidPosition = vec3(instancePositions.xy, instancePositions.z + elevation);
vec3 centroidPosition64Low = instancePositions64Low;
vec2 offset = (rotationMatrix * positions.xy * strokeOffsetRatio + column.offset) * dotRadius;
if (column.radiusUnits == UNIT_METERS) {
offset = project_size(offset);
} else if (column.radiusUnits == UNIT_PIXELS) {
offset = project_pixel_size(offset);
}
vec3 pos = vec3(offset, 0.);
DECKGL_FILTER_SIZE(pos, geometry);
gl_Position = project_position_to_clipspace(centroidPosition, centroidPosition64Low, pos, geometry.position);
geometry.normal = project_normal(vec3(rotationMatrix * normals.xy, normals.z));
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
if (column.extruded && !column.isStroke) {
#ifdef FLAT_SHADING
cameraPosition = project.cameraPosition;
position_commonspace = geometry.position;
vColor = vec4(color.rgb, color.a * layer.opacity);
#else
vec3 lightColor = lighting_getLightColor(color.rgb, project.cameraPosition, geometry.position.xyz, geometry.normal);
vColor = vec4(lightColor, color.a * layer.opacity);
#endif
} else {
vColor = vec4(color.rgb, color.a * layer.opacity);
}
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,A=`#version 300 es
#define SHADER_NAME column-layer-fragment-shader
precision highp float;
out vec4 fragColor;
in vec4 vColor;
#ifdef FLAT_SHADING
in vec3 cameraPosition;
in vec4 position_commonspace;
#endif
void main(void) {
fragColor = vColor;
geometry.uv = vec2(0.);
#ifdef FLAT_SHADING
if (column.extruded && !column.isStroke && !bool(picking.isActive)) {
vec3 normal = normalize(cross(dFdx(position_commonspace.xyz), dFdy(position_commonspace.xyz)));
fragColor.rgb = lighting_getLightColor(vColor.rgb, cameraPosition, position_commonspace.xyz, normal);
}
#endif
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,R=t=>t.position,z={name:"geometry",stepMode:"vertex",byteStride:24,attributes:[{attribute:"positions",format:"float32x3",byteOffset:0},{attribute:"normals",format:"float32x3",byteOffset:12}]},E={positions:{type:"object",value:null,optional:!0},elevations:{type:"object",value:null,optional:!0},fillColors:{type:"object",value:null,optional:!0},lineColors:{type:"object",value:null,optional:!0},lineWidths:{type:"object",value:null,optional:!0},diskResolution:{type:"number",min:4,value:20},vertices:null,radius:{type:"number",min:0,value:1e3},angle:{type:"number",value:0},offset:{type:"array",value:[0,0]},coverage:{type:"number",min:0,max:1,value:1},elevationScale:{type:"number",min:0,value:1},radiusUnits:"meters",lineWidthUnits:"meters",lineWidthScale:1,lineWidthMinPixels:0,lineWidthMaxPixels:Number.MAX_SAFE_INTEGER,extruded:!0,wireframe:!1,filled:!0,stroked:!1,flatShading:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:R},getFillColor:{type:"accessor",arrow:!0,value:v},getLineColor:{type:"accessor",arrow:!0,value:v},getLineWidth:{type:"accessor",arrow:!0,value:1},getElevation:{type:"accessor",arrow:!0,value:1e3},material:!0};class j extends i.A{getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}_getAttributeManager(){return C(this.props)?null:super._getAttributeManager()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(t){super.finalizeState(t),this.state.columns?.destroy(),this.state.geometries?.forEach(t=>t.destroy())}getShaders(){let t={},{flatShading:e}=this.props;return e&&(t.FLAT_SHADING=1),super.getShaders({vs:L,fs:A,source:e?O:I,defines:t,modules:[s.A,n.A,e?r.w:a.J,l.Ay,k]})}initializeState(){if(C(this.props)){if(this.props.extensions.length)throw Error("Column Arrow columns do not support extensions");return}this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceElevations:{size:1,transition:!0,accessor:"getElevation"},instanceFillColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getFillColor",semanticType:"color",defaultValue:v},instanceLineColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getLineColor",semanticType:"color",defaultValue:v},instanceStrokeWidths:{size:1,accessor:"getLineWidth",transition:!0}})}updateState(t){let e=C(this.props),o=!!this.state.columns!==e;e?this.updateColumnState(t):(this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeState()),super.updateState(t));let{props:i,oldProps:s,changeFlags:n}=t,r=o||n.extensionsChanged||i.flatShading!==s.flatShading;r&&(this.state.models?.forEach(t=>t.destroy()),this.state.geometries?.forEach(t=>t.destroy()),this.state.geometries=new Map,this.setState(this._getModels()),this.getAttributeManager()?.invalidateAll());let a=this.getNumInstances();this.state.fillModel.setInstanceCount(a),this.state.strokeModel.setInstanceCount(a),this.state.wireframeModel.setInstanceCount(a),(r||i.diskResolution!==s.diskResolution||i.vertices!==s.vertices||i.extruded!==s.extruded||i.stroked!==s.stroked)&&this._updateGeometry(i)}updateColumnState(t){if(this.props.extensions.length)throw Error("Column Arrow columns do not support extensions");this.state.columns||(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new x(this.context.device)),this.state.columns.updateIfNeeded(t,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:t=>this.raiseError(t,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===R}})}getGeometry(t,e,o){let i=new P({radius:1,height:2*!!o,vertices:e,nradial:t}),s=0;if(e)for(let o=0;o<t;o++){let i=e[o];s+=Math.sqrt(i[0]*i[0]+i[1]*i[1])/t}else s=1;return this.setState({edgeDistance:Math.cos(Math.PI/t)*s}),i}_getModels(){let t=this.getShaders(),e=[...this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),z],o=this.state.columns?f.X:c.A,i=new o(this.context.device,{...t,id:`${this.props.id}-fill`,bufferLayout:e,isInstanced:!0,inferDrawCount:this.state.columns?"instance":"no"}),s=new o(this.context.device,{...t,id:`${this.props.id}-stroke`,bufferLayout:e,isInstanced:!0,inferDrawCount:this.state.columns?"instance":"no"}),n=new o(this.context.device,{...t,id:`${this.props.id}-wireframe`,bufferLayout:e,isInstanced:!0,inferDrawCount:this.state.columns?"instance":"no"});return{fillModel:i,strokeModel:s,wireframeModel:n,models:[n,i,s]}}_updateGeometry({diskResolution:t,vertices:e,extruded:o,stroked:i}){let s=this.getGeometry(t,e,o||i),n=s.attributes.POSITION,r=s.attributes.NORMAL;if(this._setFillGeometry(new d.V2({topology:"triangle-strip",attributes:{POSITION:n,NORMAL:r}})),!o&&i){let e=n.value.length/3;this._setStrokeGeometry(new d.V2({topology:"triangle-strip",vertexCount:e-t-1,attributes:{POSITION:n,NORMAL:r}}))}o&&this._setWireframeGeometry(s)}_setFillGeometry(t){let e=(0,g.C)(t,{attributes:["POSITION","NORMAL"]}),o=this.state.fillModel;this.setModelGeometry(o,e)}_setStrokeGeometry(t){let e=(0,g.C)(t,{attributes:["POSITION","NORMAL"]}),o=this.state.strokeModel;this.setModelGeometry(o,e)}_setWireframeGeometry(t){let e=(0,g.C)(t,{attributes:["POSITION","NORMAL"]}),o=this.state.wireframeModel;this.setModelGeometry(o,e),o.setTopology("line-list")}setModelGeometry(t,e){if(!this.state.columns)return void t.setGeometry(e);let o=(0,m.M)(this.context.device,e);t.setGeometry(o),this.state.geometries.get(t)?.destroy(),this.state.geometries.set(t,o)}drawModel(t,e){let o=e&&this.getModelDrawOptions(t,e);this.state.columns?this.state.columns.draw(t,this.context.renderPass,e=>t.shaderInputs.setProps({column:{rowIndexOffset:e}}),o,this.getNumInstances()):t.draw(this.context.renderPass,o)}draw(t){let{lineWidthUnits:e,lineWidthScale:o,lineWidthMinPixels:i,lineWidthMaxPixels:s,radiusUnits:n,elevationScale:r,extruded:a,filled:l,stroked:c,wireframe:f,offset:d,coverage:g,radius:m,angle:p}=this.props,h=this.state.fillModel,v=this.state.strokeModel,y=this.state.wireframeModel,{edgeDistance:C}=this.state,x={radius:m,angle:p/180*Math.PI,offset:d,extruded:a,stroked:c,coverage:g,elevationScale:r,edgeDistance:C,radiusUnits:u.p5[n],widthUnits:u.p5[e],widthScale:o,widthMinPixels:i,widthMaxPixels:s,rowIndexOffset:0};a&&f&&(y.shaderInputs.setProps({column:{...x,isStroke:!0}}),this.drawModel(y,t)),l&&(h.shaderInputs.setProps({column:{...x,isStroke:!1}}),this.drawModel(h,t)),!a&&c&&(v.shaderInputs.setProps({column:{...x,isStroke:!0}}),this.drawModel(v,t))}}j.layerName="ColumnLayer",j.defaultProps=E;let G=j}}]);
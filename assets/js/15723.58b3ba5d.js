"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["15723"],{800563(e,t,i){i.d(t,{x:()=>d});var s=i(196179),o=i(259452),r=i(544771),n=i(453263),a=i(983252);function l(e){return!!(e&&"function"==typeof e[Symbol.asyncIterator])}let c={id:"mesh-arrow-point-cloud-layer",data:{type:"object",compare:!1,value:null},defaultPointColor:{type:"color",value:[200,200,255]},pointCloudLayerProps:{type:"object",compare:!1,value:{}}};class d extends o.A{static layerName="MeshArrowPointCloudLayer";static defaultProps=c;initializeState(){this.setState({arrowTableBatches:[],streamId:0,streamError:null,streamingData:null})}updateState({props:e,oldProps:t,changeFlags:i}){if(i.dataChanged||e.data!==t.data){if(l(e.data)){let t=(this.state.streamId||0)+1;this.setState({arrowTableBatches:[],streamId:t,streamError:null,streamingData:e.data}),this.consumeArrowTableBatches(e.data,t);return}this.setState({arrowTableBatches:[],streamError:null,streamingData:null})}}renderLayers(){if(!this.props.data)return null;if(l(this.props.data)){let{arrowTableBatches:e,streamError:t}=this.state;if(t)throw t;return e.map((e,t)=>this.renderPointCloudLayer(e,`points-${t}`))}let e=this.props.data;return this.renderPointCloudLayer(e,"points")}renderPointCloudLayer(e,t){let i=(0,n.Z)(e),s=this.props.pointCloudLayerProps||{},o=i.attributes.getColor||s.getColor?s.getColor:this.props.defaultPointColor;return new r.A({...this.getSubLayerProps({id:t}),...s,data:i,getColor:o,updateTriggers:s.updateTriggers})}getPickingInfo(e){let t=e.info;if(!t.picked||t.index<0)return t;let i=this.getPickedArrowTable(e.sourceLayer?.id);return!i||t.index>=i.numRows||(t.object={index:t.index,properties:function(e,t){let i={};for(let s of e.schema.fields){let o=e.getChild(s.name);o&&(i[s.name]=function e(t){return ArrayBuffer.isView(t)?t instanceof DataView?Array.from(new Uint8Array(t.buffer,t.byteOffset,t.byteLength)):Array.from(t):Array.isArray(t)?t.map(e):t&&"object"==typeof t&&Symbol.iterator in t?Array.from(t).map(e):t}(o.get(t)))}return i}(i,t.index)}),t}getPickedArrowTable(e){if(!this.props.data)return null;if(l(this.props.data)){let t,i=(t=e?.match(/points-(\d+)$/)?.[1])?Number(t):0;return this.state.arrowTableBatches[i]||null}return this.props.data}async consumeArrowTableBatches(e,t){try{for await(let i of e){let o=this.state;if(o.streamId!==t||o.streamingData!==e)return;if(!(0,a.$x)(i))throw Error("MeshArrowPointCloudLayer async data requires Arrow RecordBatch values.");this.setState({arrowTableBatches:[...o.arrowTableBatches,new s.XI(i.schema,[i])]})}}catch(s){let i=this.state;i.streamId===t&&i.streamingData===e&&this.setState({streamError:s instanceof Error?s:Error(String(s))})}}}},579216(e,t,i){i.d(t,{v:()=>n});var s=i(381413),o=i(521992),r=i(182717);class n extends r.Z{static defaultProps={...r.Z.defaultProps,id:"column-panels",title:"Panels",theme:"inherit"};getChildPanels(){return this.props.panels}renderContent(){let{panels:e}=this.props;return(0,s.Y)(a,{panels:e})}}function a({panels:e,className:t}){return(0,s.Y)("div",{className:t,style:l,children:e.map((e,t)=>(0,s.FD)("section",{style:{...c,borderTop:t>0?"1px solid var(--menu-border-color, var(--menu-border, rgba(148, 163, 184, 0.25)))":"none",opacity:e.disabled?.55:1},children:[e.title?(0,s.Y)("header",{style:d,children:e.title}):null,(0,s.Y)("div",{style:u,children:(0,s.Y)(o.U,{panel:e,children:e.content})})]},e.id))})}let l={display:"grid",gap:"0"},c={display:"grid",gap:"var(--panel-gap, 10px)",padding:"var(--panel-padding, 12px 0)"},d={fontSize:"var(--panel-font-size, 12px)",fontWeight:700,color:"var(--button-text, currentColor)",padding:"var(--panel-padding, 0 2px)"},u={minWidth:0}},544771(e,t,i){i.d(t,{A:()=>k});var s=i(666260),o=i(284175),r=i(846487),n=i(119754),a=i(609350),l=i(188599),c=i(487238),d=i(25337),u=i(3770),p=i(460167),h=i(67645),g=i(60608);let f=[0,0,0,255],m={positions:{attribute:"instancePositions",accessor:"getPosition",arrowAccessor:!0,semantic:"position",size:3},normals:{attribute:"instanceNormals",accessor:"getNormal",arrowAccessor:!0,semantic:"vector",size:3},colors:{attribute:"instanceColors",accessor:"getColor",arrowAccessor:!0,semantic:"color",defaultColor:f,size:4}};function v(e){return Object.keys((0,h.S)(e,m)).length>0}class y extends g.h{constructor(e){super(e,m,"PointCloud")}}let C=`\
layout(std140) uniform pointCloudUniforms {
  float radiusPixels;
  highp int sizeUnits;
  highp uint rowIndexOffset;
} pointCloud;
`,x={name:"pointCloud",source:"",vs:C,fs:C,uniformTypes:{radiusPixels:"f32",sizeUnits:"i32",rowIndexOffset:"u32"}},b=`\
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
`,P=`\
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
`,_=`\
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
`,w=e=>e.position,A=[0,0,1];function I(e){let{header:t,attributes:i}=e;if(t&&i&&(e.length=t.vertexCount,i.POSITION&&(i.instancePositions=i.POSITION),i.NORMAL&&(i.instanceNormals=i.NORMAL),i.COLOR_0)){let{size:e,value:t}=i.COLOR_0;i.instanceColors={size:e,type:"unorm8",value:t}}}class L extends s.A{_getAttributeManager(){return v(this.props)?null:super._getAttributeManager()}getBounds(){return this.state?.columns?this.state.columns.getBounds():super.getBounds()}getNumInstances(){return this.state?.columns&&!Number.isFinite(this.props.numInstances)?this.state.columns.length:super.getNumInstances()}get isLoaded(){return!this.state?.columns?.loading&&super.isLoaded}finalizeState(e){this.state.columns?.destroy(),super.finalizeState(e),this.state.geometry?.destroy()}getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:b,fs:P,source:_,defines:e?{ANTIALIASING:1}:{},modules:[o.A,r.A,c.J,n.Ay,x]})}initializeState(){v(this.props)||this.initializeAccessorAttributes()}initializeAccessorAttributes(){this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),...this.usePositionTransforms(),transition:!0,accessor:"getPosition"},instanceNormals:{size:3,transition:!0,accessor:"getNormal",defaultValue:A},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",transition:!0,accessor:"getColor",semanticType:"color",defaultValue:f}})}updateState(e){if(v(this.props))return void this.updateColumnState(e);this.state.columns&&(this.state.columns.destroy(),this.state.columns=void 0,this.internalState.attributeManager=super._getAttributeManager(),this.initializeAccessorAttributes(),this.state.model?.destroy(),this.state.model=this._getModel());let{changeFlags:t,props:i,oldProps:s}=e;super.updateState(e),(t.extensionsChanged||i.antialiasing!==s.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll()),t.dataChanged&&I(i.data)}updateColumnState(e){if(this.props.extensions.length)throw Error("PointCloud Arrow columns do not support extensions");e.changeFlags.dataChanged&&I(this.props.data);let t=!this.state.columns;t&&(this.internalState.attributeManager?.finalize(),this.internalState.attributeManager=null,this.state.columns=new y(this.context.device)),(t||e.changeFlags.extensionsChanged||e.props.antialiasing!==e.oldProps.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel());let i=this.props.data?.attributes;this.state.columns.updateIfNeeded(e,{normalizedColors:this.usesNormalizedColors(),dataLoading:this.internalState.isAsyncPropLoading("data"),changed:()=>{this.setState({}),this.setNeedsUpdate()},failed:e=>this.raiseError(e,"converting Arrow columns"),positionOptions:{transform:this.usePositionTransforms().transform?.bind(this),fp64:this.use64bitPositions(),requireRows:!this.props.positions&&this.props.getPosition===w&&!i?.getPosition&&!i?.instancePositions}})}draw({uniforms:e}){let{pointSize:t,sizeUnits:i}=this.props,s=this.state.model,o={sizeUnits:a.p5[i],radiusPixels:t,rowIndexOffset:0};s.shaderInputs.setProps({pointCloud:o}),this.state.columns?this.state.columns.draw(s,this.context.renderPass,e=>{s.setInstanceCount(Math.min(s.instanceCount,Math.max(0,this.getNumInstances()-e))),s.shaderInputs.setProps({pointCloud:{rowIndexOffset:e}})}):s.draw(this.context.renderPass)}_getModel(){let e=[];for(let t=0;t<3;t++){let i=t/3*Math.PI*2;e.push(2*Math.cos(i),2*Math.sin(i),0)}let t=new d.V2({topology:"triangle-list",attributes:{positions:new Float32Array(e)}}),i={...this.getShaders(),id:this.props.id,bufferLayout:this.state.columns?.getBufferLayouts()??this.getAttributeManager().getBufferLayouts(),isInstanced:!0};return(this.state.geometry?.destroy(),this.state.geometry=void 0,this.state.columns)?(this.state.geometry=(0,u.M)(this.context.device,t),new p.X(this.context.device,{...i,geometry:this.state.geometry,inferDrawCount:"instance"})):new l.A(this.context.device,{...i,geometry:t})}}L.layerName="PointCloudLayer",L.defaultProps={sizeUnits:"pixels",pointSize:{type:"number",min:0,value:10},antialiasing:!1,getPosition:{type:"accessor",arrow:!0,constantTypes:["array"],value:w},getNormal:{type:"accessor",arrow:!0,value:A},getColor:{type:"accessor",arrow:!0,value:f},positions:{type:"object",value:null,optional:!0},normals:{type:"object",value:null,optional:!0},colors:{type:"object",value:null,optional:!0},material:!0,radiusPixels:{deprecatedFor:"pointSize"}};let k=L},439299(e,t,i){i.d(t,{e:()=>c});var s=i(381413),o=i(266347),r=i(603459),n=i(660616),a=i(637070);let l="deck-pseudo-fullscreen";class c extends o.x{constructor(e={}){super(e),this.className="deck-widget-fullscreen",this.placement="top-left",this.fullscreen=!1,this.restoreFallback=null,this.fallbackRevision=0,this.handleNativeChange=()=>this.onFullscreenChange(),this.setProps(this.props)}onAdd(){document.addEventListener("fullscreenchange",this.handleNativeChange)}onRemove(){document.removeEventListener("fullscreenchange",this.handleNativeChange),this.fallbackRevision++,this.restoreFallback&&(this.restoreFallback(),this.restoreFallback=null,this.fullscreen=!1)}onRenderHTML(e){let t=this.getFullscreen();(0,n.XX)((0,s.Y)(a.K,{onClick:async()=>{try{await this.handleClick()}catch(e){r.A.error(String(e))()}},label:t?this.props.exitLabel:this.props.enterLabel,tooltip:t?this.props.exitTooltip:this.props.enterTooltip,className:t?"deck-widget-fullscreen-exit":"deck-widget-fullscreen-enter"}),e)}setProps(e){this.restoreFallback&&"container"in e&&e.container!==this.props.container&&this.togglePseudoFullscreen(),this.placement=e.placement??this.placement,this.viewId=e.viewId??this.viewId,super.setProps(e)}getContainer(){return this.props.container||this.deck?.props.parent||this.deck?.getCanvas()?.parentElement}getFullscreen(){return this.fullscreen}onFullscreenChange(){let e=!!this.restoreFallback||document.fullscreenElement===this.getContainer();e!==this.fullscreen&&(this.fullscreen=e,this.props.onFullscreenChange?.(e),this.updateHTML())}async handleClick(){this.getFullscreen()?await this.exitFullscreen():await this.requestFullscreen()}async requestFullscreen(){let e=this.getContainer(),t=this.fallbackRevision;if(e?.requestFullscreen)try{await e.requestFullscreen({navigationUI:"hide"});return}catch{}!e?.isConnected||e!==this.getContainer()||t!==this.fallbackRevision||this.restoreFallback||document.fullscreenElement||this.togglePseudoFullscreen()}async exitFullscreen(){this.restoreFallback?this.togglePseudoFullscreen():document.exitFullscreen&&await document.exitFullscreen()}togglePseudoFullscreen(){if(this.restoreFallback)this.restoreFallback(),this.restoreFallback=null;else{let e=this.getContainer();if(!e)return;this.openFallback(e)}this.onFullscreenChange()}openFallback(e){e.classList.add(l);let t=!1;if("function"==typeof e.showPopover&&!e.hasAttribute("popover")){e.setAttribute("popover","manual");try{e.showPopover(),t=!0}catch{e.removeAttribute("popover")}}this.restoreFallback=()=>{t&&(e.hidePopover(),e.removeAttribute("popover")),e.classList.remove(l)}}}c.defaultProps={...o.x.defaultProps,id:"fullscreen",placement:"top-left",viewId:null,enterLabel:"Enter Fullscreen",exitLabel:"Exit Fullscreen",enterTooltip:void 0,exitTooltip:void 0,container:void 0,onFullscreenChange:()=>{}}},637070(e,t,i){i.d(t,{K:()=>a});var s=i(381413),o=i(843078),r=i(116357);let n=({content:e,placement:t="right",children:i})=>{let n=(0,o.li)(null),a=(0,o.li)(null),[l,c]=(0,o.J0)(!1),d=(0,o.li)(),u=(0,o.hb)(()=>{clearTimeout(d.current),c(!0)},[]),p=(0,o.hb)(()=>{clearTimeout(d.current),c(!1)},[]),h=(0,o.hb)(e=>{"Escape"===e.key&&p()},[p]);(0,o.vJ)(()=>{let e=a.current,i=n.current?.firstElementChild;if(l&&e&&i)return(0,r.ll)(i,e,()=>{(0,r.rD)(i,e,{placement:t,strategy:"fixed",middleware:[(0,r.cY)(8),(0,r.UU)(),(0,r.BN)({padding:4})]}).then(({x:t,y:i})=>{a.current===e&&Object.assign(e.style,{left:`${t}px`,top:`${i}px`,opacity:"1"})})})},[l,t]),(0,o.vJ)(()=>()=>clearTimeout(d.current),[]);let g=(0,o.hb)(t=>{t&&e instanceof HTMLElement&&t.replaceChildren(e.cloneNode(!0))},[e]);return null==e||!1===e||""===e?(0,s.Y)(s.FK,{children:i}):(0,s.FD)("div",{ref:n,className:"deck-widget-tooltip-trigger",onPointerEnter:u,onPointerLeave:p,onFocusCapture:u,onBlurCapture:p,onKeyDown:h,children:[i,l&&(0,s.Y)("div",{ref:a,className:"deck-widget-tooltip",role:"tooltip",style:{position:"fixed",opacity:0,fontSize:"12px",padding:"4px 8px"},children:e instanceof HTMLElement?(0,s.Y)("div",{ref:g}):e})]})},a=e=>{let{className:t="",style:i,color:r,icon:a,label:l,tooltip:c,onClick:d,children:u}=e,p=!1===c?void 0:c??l,h=(0,o.Kr)(()=>{let e=function(e){if(!e)return;let t=`url("${e.replace(/"/g,"'")}")`;return{maskImage:t,WebkitMaskImage:t}}(a);return r?{...e,backgroundColor:r}:e},[r,a]),g=(0,s.Y)("button",{className:`deck-widget-icon-button ${t}`,type:"button",onClick:d,"aria-label":l,children:u||(0,s.Y)("div",{className:"deck-widget-icon",style:h})});return(0,s.Y)("div",{className:"deck-widget-button",style:i,children:p?(0,s.Y)(n,{content:p,children:g}):g})}},654157(e,t,i){i.d(t,{c:()=>h});var s=i(381413),o=i(266347),r=i(229159),n=i(660616),a=i(843078),l=i(637070);let c=e=>`${e.name}: ${e.count}`;function d(e){return e<1e3?`${e.toFixed(2)}ms`:`${(e/1e3).toFixed(2)}s`}function u(e){return`${(e/1e6).toFixed(1)} MB`}let p={count:c,averageTime:e=>`${e.name}: ${d(e.getAverageTime())}`,totalTime:e=>`${e.name}: ${d(e.time)}`,fps:e=>`${e.name}: ${Math.round(e.getHz())}fps`,memory:e=>`${e.name}: ${u(e.count)}`};class h extends o.x{getExpanded(){return this.props.expanded??this._expanded}constructor(e={}){super(e),this.className="deck-widget-stats",this.placement="top-left",this._counter=0,this._expanded=!1,this._toggleExpanded=()=>{let e=!this.getExpanded();this.props.onExpandedChange?.(e),void 0===this.props.expanded&&(this._expanded=e,this.updateHTML())},this._getFps=()=>Math.round(this.deck?.metrics.fps??0),this._formatters={...p},this._resetOnUpdate={...this.props.resetOnUpdate},this._expanded=!!e.initialExpanded,this.setProps(e)}setProps(e){if(this.placement=e.placement??this.placement,this.viewId=e.viewId??this.viewId,e.formatters)for(let t in e.formatters){let i=e.formatters[t];this._formatters[t]="string"==typeof i?p[i]||c:i}e.resetOnUpdate&&(this._resetOnUpdate={...e.resetOnUpdate}),super.setProps(e)}onRemove(){this.rootElement&&(0,n.XX)(null,this.rootElement)}onRenderHTML(e){if(!this.getExpanded())return void(0,n.XX)((0,s.Y)(g,{getFps:this._getFps,onClick:this._toggleExpanded}),e);let t=this._getStats(),i=this.props.title||("id"in t?t.id:null)||"Stats",o=this._getDeviceLabel(),r=[];t&&t.forEach(e=>{let t=this._getLines(e).split("\n");this._resetOnUpdate&&this._resetOnUpdate[e.name]&&e.reset(),t.forEach((t,i)=>{r.push((0,s.Y)("div",{style:{whiteSpace:"pre"},children:t},`${e.name}-${i}`))})}),(0,n.XX)((0,s.FD)("div",{className:"deck-widget-stats-container",style:{cursor:"default"},children:[(0,s.FD)("div",{className:"deck-widget-stats-header",style:{cursor:"pointer",pointerEvents:"auto"},onClick:this._toggleExpanded,children:[(0,s.Y)("b",{children:i}),o&&(0,s.Y)("span",{className:"deck-widget-stats-device",children:o}),(0,s.Y)("button",{className:"deck-widget-dropdown-button",children:(0,s.Y)("span",{className:"deck-widget-dropdown-icon open"})})]}),(0,s.Y)("div",{className:"deck-widget-stats-content",children:r})]}),e)}onRedraw(){if(this.getExpanded()){let e=Math.max(1,this.props.framesPerUpdate||1);this._counter++%e==0&&this.updateHTML()}}_getStats(){switch(this.props.type){case"deck":return Object.entries(this.deck?.metrics??{});case"luma":return Array.from(r.a.stats.stats.values())[0];case"device":let e=this.deck?.device,t=e?.statsManager.stats.values();return t?Array.from(t)[0]:[];case"custom":return this.props.stats;default:throw Error(`Unknown stats type: ${this.props.type}`)}}_getDeviceLabel(){let e=this.deck?.device?.type;if(!e)return null;switch(e){case"webgpu":return"WebGPU";case"webgl":return"WebGL";default:return String(e)}}_getLines(e){if("count"in e)return(this._formatters[e.name]||this._formatters[e.type||""]||c)(e);let[t,i]=e,s=t.endsWith("Memory")?u(i):t.includes("Time")?d(i):`${i.toFixed(2)}`;return`${t}: ${s}`}}function g({getFps:e,onClick:t}){let[i,o]=(0,a.J0)(e());return(0,a.vJ)(()=>{let t=()=>{o(e()),i=requestAnimationFrame(t)},i=requestAnimationFrame(t);return()=>{cancelAnimationFrame(i)}},[e]),(0,s.Y)(l.K,{onClick:t,children:(0,s.FD)("div",{className:"text",children:["FPS",(0,s.Y)("br",{}),i]})})}h.defaultProps={...o.x.defaultProps,type:"deck",placement:"top-left",viewId:null,initialExpanded:!1,stats:void 0,title:"Stats",framesPerUpdate:1,formatters:{},resetOnUpdate:{},id:"stats",expanded:void 0,onExpandedChange:()=>{}}}}]);
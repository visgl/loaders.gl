"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["76551"],{948314(e,t,i){i.d(t,{A:()=>O});var o=i(591222),n=i(503984),r=i(284175),s=i(846487),a=i(119754),l=i(991349),c=i(65591),f=i(452948),p=i(907914),h=i(609350),d=i(188599),u=i(843874),g=i(544941),P=i(790080),m=i(375114);function v(e,t,i,o){let n;if(Array.isArray(e[0])){n=Array(e.length*t);for(let i=0;i<e.length;i++)for(let o=0;o<t;o++)n[i*t+o]=e[i][o]||0}else n=e;return i?(0,P.M)(n,{size:t,gridResolution:i}):o?(0,m.I)(n,{size:t}):n}var y=i(566158);class S extends g.A{constructor(e){super({...e,attributes:{positions:{size:3,padding:18,type:e.fp64?Float64Array:Float32Array},segmentTypes:{size:1,type:e.isWebGPU?Float32Array:Uint8ClampedArray}}})}_rebuildGeometry(e){super._rebuildGeometry(e);let t=3*this.instanceCount;this.attributes.positions?.fill(0,t,t+18)}get(e){return this.attributes[e]}getPathSegmentIndices(e){let t=this.attributes.segmentTypes,i=this.vertexStarts[e],o=Math.min(this.vertexStarts[e+1]??this.instanceCount,this.instanceCount),n=[];for(let e=i;e<o-1;e++)(4&t[e])==0&&n.push(e);return n.length&&(4&t[i])!=0&&n.unshift(n.pop()),n}getGeometryFromBuffer(e){return this.normalize||this.opts.transform||this.opts.isWebGPU?super.getGeometryFromBuffer(e):null}prepareGeometry(e){let t=this.normalize?v(e,this.inputPositionSize,this.opts.resolution,this.opts.wrapLongitude):e,{projectionTolerance:i,projectionToleranceScale:o,transform:n}=this.opts;if(!i)return t;if(!this.normalize||!n)throw Error("Projection refinement requires normalized, preprojected paths");let r=o||[1,1,1],s=e=>(0,y.A)(e,{size:this.inputPositionSize,targetSize:3,transform:e=>n(Array.from(e)).map((e,t)=>e*r[t]),tolerance:i}).sourcePositions;return x(t)?t.map(s):s(t)}normalizeGeometry(e){return this.normalize&&!this.opts.transform?v(e,this.positionSize,this.opts.resolution,this.opts.wrapLongitude):e}getGeometrySize(e){if(x(e)){let t=0;for(let i of e)t+=this.getGeometrySize(i);return t}let t=this.getPathLength(e);return t<2?0:this.isClosed(e)?t<3?0:t+2:t}updateGeometryAttributes(e,t){if(0!==t.geometrySize)if(e&&x(e))for(let i of e){let e=this.getGeometrySize(i);t.geometrySize=e,this.updateGeometryAttributes(i,t),t.vertexStart+=e}else this._updateSegmentTypes(e,t),this._updatePositions(e,t)}_updateSegmentTypes(e,t){let i=this.attributes.segmentTypes,o=!!e&&this.isClosed(e),{vertexStart:n,geometrySize:r}=t;i.fill(0,n,n+r),o?(i[n]=4,i[n+r-2]=4):(i[n]+=1,i[n+r-2]+=2),i[n+r-1]=4}_updatePositions(e,t){let{positions:i}=this.attributes;if(!i||!e)return;let{vertexStart:o,geometrySize:n}=t,r=[,,,];for(let t=o,s=0;s<n;t++,s++)this.getPointOnPath(e,s,r),i[3*t]=r[0],i[3*t+1]=r[1],i[3*t+2]=r[2]}getPathLength(e){return e.length/this.positionSize}getPointOnPath(e,t,i=[]){let{positionSize:o}=this;t*o>=e.length&&(t+=1-e.length/o);let n=t*o;return i[0]=e[n],i[1]=e[n+1],i[2]=3===o&&e[n+2]||0,i}isClosed(e){if(!this.normalize)return!!this.opts.loop;let{positionSize:t}=this,i=e.length-t;return e[0]===e[i]&&e[1]===e[i+1]&&(2===t||e[2]===e[i+2])}}function x(e){return Array.isArray(e[0])}var A=i(206053);let L=`\
#version 300 es
#define SHADER_NAME path-layer-vertex-shader
in vec2 positions;
in float instanceTypes;
in vec3 instanceStartPositions;
in vec3 instanceEndPositions;
in vec3 instanceLeftPositions;
in vec3 instanceRightPositions;
in vec3 instanceLeftPositions64Low;
in vec3 instanceStartPositions64Low;
in vec3 instanceEndPositions64Low;
in vec3 instanceRightPositions64Low;
in float instanceStrokeWidths;
in vec4 instanceColors;
in float rowIndexes;
uniform float opacity;
out vec4 vColor;
out vec2 vCornerOffset;
out float vMiterLength;
out vec2 vPathPosition;
out float vPathLength;
out float vJointType;
#ifdef DASH_ENABLED
out vec2 vDashSegment;
#endif
const float EPSILON = 0.001;
const vec3 ZERO_OFFSET = vec3(0.0);
float flipIfTrue(bool flag) {
return -(float(flag) * 2. - 1.);
}
vec3 getLineJoinOffset(
vec3 prevPoint, vec3 currPoint, vec3 nextPoint,
vec2 width
#ifdef DASH_ENABLED
, float sourcePathLength, vec2 sourcePathRange
#endif
#ifdef ANTIALIASING
, float coverageScale
#endif
) {
bool isEnd = positions.x > 0.0;
float sideOfPath = positions.y;
float isJoint = float(sideOfPath == 0.0);
vec3 deltaA3 = (currPoint - prevPoint);
vec3 deltaB3 = (nextPoint - currPoint);
mat3 rotationMatrix;
bool needsRotation = !path.billboard && project_needs_rotation(currPoint, rotationMatrix);
if (needsRotation) {
deltaA3 = deltaA3 * rotationMatrix;
deltaB3 = deltaB3 * rotationMatrix;
}
vec2 deltaA = deltaA3.xy / width;
vec2 deltaB = deltaB3.xy / width;
float lenA = length(deltaA);
float lenB = length(deltaB);
vec2 dirA = lenA > 0. ? normalize(deltaA) : vec2(0.0, 0.0);
vec2 dirB = lenB > 0. ? normalize(deltaB) : vec2(0.0, 0.0);
vec2 perpA = vec2(-dirA.y, dirA.x);
vec2 perpB = vec2(-dirB.y, dirB.x);
vec2 tangent = dirA + dirB;
tangent = length(tangent) > 0. ? normalize(tangent) : perpA;
vec2 miterVec = vec2(-tangent.y, tangent.x);
vec2 dir = isEnd ? dirA : dirB;
vec2 perp = isEnd ? perpA : perpB;
float L = isEnd ? lenA : lenB;
#ifdef DASH_ENABLED
vec3 currDelta3 = isEnd ? deltaA3 : deltaB3;
float currLength2D = length(currDelta3.xy);
float dashArcLengthRatio = 1.0;
float dashPositionOffset = 0.0;
float dashSegmentLength = L;
if (path.billboard) {
float visiblePathLength = sourcePathLength * (sourcePathRange.y - sourcePathRange.x);
dashArcLengthRatio = L > 0.0 ? visiblePathLength / L : 0.0;
dashPositionOffset = sourcePathLength * sourcePathRange.x;
dashSegmentLength = sourcePathLength;
} else if (currLength2D > 0.0) {
dashArcLengthRatio = length(currDelta3) / currLength2D;
dashSegmentLength = L * dashArcLengthRatio;
}
#endif
float sinHalfA = abs(dot(miterVec, perp));
float cosHalfA = abs(dot(dirA, miterVec));
float turnDirection = flipIfTrue(dirA.x * dirB.y >= dirA.y * dirB.x);
float cornerPosition = sideOfPath * turnDirection;
float miterSize = 1.0 / max(sinHalfA, EPSILON);
miterSize = mix(
min(miterSize, max(lenA, lenB) / max(cosHalfA, EPSILON)),
miterSize,
step(0.0, cornerPosition)
);
vec2 offsetVec = mix(miterVec * miterSize, perp, step(0.5, cornerPosition))
* (sideOfPath + isJoint * turnDirection);
bool isStartCap = lenA == 0.0 || (!isEnd && (instanceTypes == 1.0 || instanceTypes == 3.0));
bool isEndCap = lenB == 0.0 || (isEnd && (instanceTypes == 2.0 || instanceTypes == 3.0));
bool isCap = isStartCap || isEndCap;
if (isCap) {
offsetVec = mix(perp * sideOfPath, dir * path.capType * 4.0 * flipIfTrue(isStartCap), isJoint);
vJointType = path.capType;
} else {
vJointType = path.jointType;
}
#ifdef ANTIALIASING
vec2 renderOffsetVec = offsetVec * coverageScale;
#else
vec2 renderOffsetVec = offsetVec;
#endif
vPathLength = L;
vCornerOffset = renderOffsetVec;
vMiterLength = dot(vCornerOffset, miterVec * turnDirection);
vMiterLength = isCap ? isJoint : vMiterLength;
vec2 offsetFromStartOfPath = renderOffsetVec + deltaA * float(isEnd);
float positionAlongPath = dot(offsetFromStartOfPath, dir);
vPathPosition = vec2(dot(offsetFromStartOfPath, perp), positionAlongPath);
#ifdef DASH_ENABLED
vDashSegment = vec2(
dashPositionOffset + positionAlongPath * dashArcLengthRatio,
dashSegmentLength
);
#endif
geometry.uv = vPathPosition;
float isValid = step(instanceTypes, 3.5);
vec3 offset = vec3(renderOffsetVec * width * isValid, 0.0);
if (needsRotation) {
offset = rotationMatrix * offset;
}
return offset;
}
void clipLine(inout vec4 position, vec4 refPosition) {
if (position.w < EPSILON) {
float r = (EPSILON - refPosition.w) / (position.w - refPosition.w);
position = refPosition + (position - refPosition) * r;
}
}
#ifdef DASH_ENABLED
vec2 getClippedPathRange(float startW, float endW) {
bool startClipped = startW < EPSILON;
bool endClipped = endW < EPSILON;
if (startClipped && endClipped) {
return vec2(0.0);
}
if (startClipped || endClipped) {
float intersection = clamp((EPSILON - startW) / (endW - startW), 0.0, 1.0);
return startClipped ? vec2(intersection, 1.0) : vec2(0.0, intersection);
}
return vec2(0.0, 1.0);
}
#endif
void main() {
geometry.pickingColor = picking_getPickingColorFromIndex(rowIndexes);
vColor = vec4(instanceColors.rgb, instanceColors.a * layer.opacity);
float isEnd = positions.x;
vec3 prevPosition = mix(instanceLeftPositions, instanceStartPositions, isEnd);
vec3 prevPosition64Low = mix(instanceLeftPositions64Low, instanceStartPositions64Low, isEnd);
vec3 currPosition = mix(instanceStartPositions, instanceEndPositions, isEnd);
vec3 currPosition64Low = mix(instanceStartPositions64Low, instanceEndPositions64Low, isEnd);
vec3 nextPosition = mix(instanceEndPositions, instanceRightPositions, isEnd);
vec3 nextPosition64Low = mix(instanceEndPositions64Low, instanceRightPositions64Low, isEnd);
geometry.worldPosition = currPosition;
vec2 widthPixels = vec2(clamp(
project_size_to_pixel(instanceStrokeWidths * path.widthScale, path.widthUnits),
path.widthMinPixels, path.widthMaxPixels) / 2.0);
vec3 width;
if (path.billboard) {
#ifdef DASH_ENABLED
vec4 prevPositionCommon;
vec4 nextPositionCommon;
vec4 prevPositionScreen = project_position_to_clipspace(
prevPosition, prevPosition64Low, ZERO_OFFSET, prevPositionCommon
);
#else
vec4 prevPositionScreen = project_position_to_clipspace(
prevPosition, prevPosition64Low, ZERO_OFFSET
);
#endif
vec4 currPositionScreen = project_position_to_clipspace(currPosition, currPosition64Low, ZERO_OFFSET, geometry.position);
#ifdef DASH_ENABLED
vec4 nextPositionScreen = project_position_to_clipspace(
nextPosition, nextPosition64Low, ZERO_OFFSET, nextPositionCommon
);
#else
vec4 nextPositionScreen = project_position_to_clipspace(
nextPosition, nextPosition64Low, ZERO_OFFSET
);
#endif
#ifdef DASH_ENABLED
vec4 sourcePathStartScreen = mix(currPositionScreen, prevPositionScreen, isEnd);
vec4 sourcePathEndScreen = mix(nextPositionScreen, currPositionScreen, isEnd);
vec2 billboardPathRange = getClippedPathRange(
sourcePathStartScreen.w, sourcePathEndScreen.w
);
#endif
clipLine(prevPositionScreen, currPositionScreen);
clipLine(nextPositionScreen, currPositionScreen);
clipLine(currPositionScreen, mix(nextPositionScreen, prevPositionScreen, isEnd));
width = vec3(widthPixels, 0.0);
DECKGL_FILTER_SIZE(width, geometry);
#ifdef ANTIALIASING
vec2 coveragePadding = vec2(0.5 / project.devicePixelRatio);
float coverageScale = length(width.xy) > 0.0
? length(width.xy + coveragePadding) / length(width.xy)
: 1.0;
#endif
#ifdef DASH_ENABLED
vec3 currentDeltaCommon = isEnd > 0.0
? geometry.position.xyz - prevPositionCommon.xyz
: nextPositionCommon.xyz - geometry.position.xyz;
float billboardPathLength = width.x > 0.0
? length(currentDeltaCommon) * project.scale / (width.x * project.focalDistance)
: 0.0;
#endif
vec3 offset = getLineJoinOffset(
prevPositionScreen.xyz / prevPositionScreen.w,
currPositionScreen.xyz / currPositionScreen.w,
nextPositionScreen.xyz / nextPositionScreen.w,
project_pixel_size_to_clipspace(width.xy)
#ifdef DASH_ENABLED
,
billboardPathLength, billboardPathRange
#endif
#ifdef ANTIALIASING
,
coverageScale
#endif
);
DECKGL_FILTER_GL_POSITION(currPositionScreen, geometry);
gl_Position = vec4(currPositionScreen.xyz + offset * currPositionScreen.w, currPositionScreen.w);
} else {
prevPosition = project_position(prevPosition, prevPosition64Low);
currPosition = project_position(currPosition, currPosition64Low);
nextPosition = project_position(nextPosition, nextPosition64Low);
width = vec3(project_pixel_size(widthPixels), 0.0);
DECKGL_FILTER_SIZE(width, geometry);
#ifdef ANTIALIASING
vec2 coveragePadding = project_pixel_size(vec2(0.5 / project.devicePixelRatio));
float coverageScale = length(width.xy) > 0.0
? length(width.xy + coveragePadding) / length(width.xy)
: 1.0;
#endif
vec3 offset = getLineJoinOffset(
prevPosition, currPosition, nextPosition, width.xy
#ifdef DASH_ENABLED
, 1.0, vec2(0.0, 1.0)
#endif
#ifdef ANTIALIASING
, coverageScale
#endif
);
geometry.position = vec4(currPosition + offset, 1.0);
gl_Position = project_common_position_to_clipspace(geometry.position);
DECKGL_FILTER_GL_POSITION(gl_Position, geometry);
}
DECKGL_FILTER_COLOR(vColor, geometry);
}
`,b=`\
#version 300 es
#define SHADER_NAME path-layer-fragment-shader
precision highp float;
in vec4 vColor;
in vec2 vCornerOffset;
in float vMiterLength;
in vec2 vPathPosition;
in float vPathLength;
in float vJointType;
out vec4 fragColor;
void main(void) {
geometry.uv = vPathPosition;
#ifdef ANTIALIASING
bool isCorner = vPathPosition.y < 0.0 || vPathPosition.y > vPathLength;
bool isRound = vJointType > 0.5;
float bodyCoord = abs(vPathPosition.x);
float cornerCoord = length(vCornerOffset);
float bodyPixels = (1.0 - bodyCoord) / max(fwidth(bodyCoord), 1e-6);
float cornerPixels = (1.0 - cornerCoord) / max(fwidth(cornerCoord), 1e-6);
#ifdef PATH_STYLE_OFFSET
float edgePixels = isRound && isCorner ? min(cornerPixels, bodyPixels) : bodyPixels;
#else
float edgePixels = isRound && isCorner ? cornerPixels : bodyPixels;
#endif
if (edgePixels <= -SMOOTH_EDGE_RADIUS) {
discard;
}
if (isCorner) {
if (!isRound && vMiterLength > path.miterLimit + 1.0) {
discard;
}
}
fragColor = vColor;
fragColor.a *= smoothedge(0.0, edgePixels);
#else
if (vPathPosition.y < 0.0 || vPathPosition.y > vPathLength) {
if (vJointType > 0.5 && length(vCornerOffset) > 1.0) {
discard;
}
if (vJointType < 0.5 && vMiterLength > path.miterLimit + 1.0) {
discard;
}
}
fragColor = vColor;
#endif
DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,w=[0,0,0,255],_={widthUnits:"meters",widthScale:{type:"number",min:0,value:1},widthMinPixels:{type:"number",min:0,value:0},widthMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},jointRounded:!1,capRounded:!1,miterLimit:{type:"number",min:0,value:4},antialiasing:!1,billboard:!1,_pathType:null,_projectionTolerance:{type:"number",value:0,min:0},_projectionNoCut:!1,getPath:{type:"accessor",arrow:"row",value:e=>e.path},getColor:{type:"accessor",arrow:"row-color",value:w},getWidth:{type:"accessor",arrow:"row",value:1}},E={enter:(e,t)=>t.length?t.subarray(t.length-e.length):e};function C(e,t){return e===t||!!(e&&t&&e.length===t.length&&e.every((e,i)=>e===t[i]))}class T extends o.A{getShaders(){let{antialiasing:e}=this.props;return super.getShaders({vs:L,fs:b,source:n.TX,plugins:"webgpu"===this.context.device.type?[n.Cq]:[],defines:e?{ANTIALIASING:1}:{},modules:[r.A,s.A,a.Ay,l.B]})}get wrapLongitude(){return!1}getBounds(){return"webgpu"===this.context.device.type?null:this.getAttributeManager()?.getBounds(["vertexPositions"])}getPathProjectionScale(e){let t=this.props.coordinateSystem;if(!this.getAttributeManager()?.getAttributes().instanceDashOffsets)return null;if(e instanceof c.A&&e.zoom>=12&&"meter-offsets"!==t&&"lnglat-offsets"!==t){let i=f.A.getUniforms({viewport:e,coordinateSystem:t,sourceCrs:this.internalState.sourceCrs,coordinateOrigin:this.props.coordinateOrigin,autoWrapLongitude:this.wrapLongitude});return[e.projectionMode,i.coordinateOrigin[1],i.commonOrigin[1],...i.commonUnitsPerWorldUnit,...i.commonUnitsPerWorldUnit2,i.commonUnitsPerMeter[2]]}let i=function(e){if(e.isGeospatial)return null;let{unitsPerMeter:t}=e.distanceScales;return[t[0],t[1],t[2]]}(e);return i?[e.projectionMode,...i]:[e.projectionMode]}shouldUpdateState(e){let{viewport:t}=this.context;return super.shouldUpdateState(e)||this.state?.subdivisionStep!==this.getSubdivisionStep()||!C(this.state?.pathProjectionScale,this.getPathProjectionScale(t))}initializeState(){let e="webgpu"===this.context.device.type;this.getAttributeManager().addInstanced({...e?{pathPositions:{...this.usePositionTransforms(),size:24,type:"float32",transition:!1,accessor:"getPath",update:this.calculateWebGPUPositions,shaderAttributes:{instanceLeftPositions:{size:3,elementOffset:0},instanceStartPositions:{size:3,elementOffset:3},instanceEndPositions:{size:3,elementOffset:6},instanceRightPositions:{size:3,elementOffset:9},instanceLeftPositions64Low:{size:3,elementOffset:12},instanceStartPositions64Low:{size:3,elementOffset:15},instanceEndPositions64Low:{size:3,elementOffset:18},instanceRightPositions64Low:{size:3,elementOffset:21}},noAlloc:!0}}:{vertexPositions:{...this.usePositionTransforms(),size:3,vertexOffset:1,endPadding:18,type:"float64",fp64:this.use64bitPositions(),transition:E,accessor:"getPath",update:this.calculatePositions,noAlloc:!0,shaderAttributes:{instanceLeftPositions:{vertexOffset:0},instanceStartPositions:{vertexOffset:1},instanceEndPositions:{vertexOffset:2},instanceRightPositions:{vertexOffset:3}}}},instanceTypes:{size:1,type:e?"float32":"uint8",update:this.calculateSegmentTypes,noAlloc:!0},instanceStrokeWidths:{transform:null,size:1,accessor:"getWidth",transition:!e&&E,defaultValue:1,bufferGroup:"path-instance-data"},instanceColors:{transform:null,size:this.props.colorFormat.length,type:"unorm8",accessor:"getColor",semanticType:"color",transition:!e&&E,defaultValue:w,bufferGroup:"path-instance-data"},rowIndexes:{size:1,type:"uint32",accessor:(e,{index:t})=>e&&e.__source?e.__source.index:t,bufferGroup:"path-instance-data"}}),this.setState({pathTesselator:new S({fp64:this.use64bitPositions(),isWebGPU:e}),subdivisionStep:this.getSubdivisionStep(),pathProjectionScale:this.getPathProjectionScale(this.context.viewport)})}updateState(e){super.updateState(e);let{props:t,oldProps:i,changeFlags:o}=e,n=this.getAttributeManager(),r=n.attributes;r.instanceStrokeWidths.settings.transform=t._projectionTolerance?I:null,r.instanceColors.settings.transform=t._projectionTolerance?R:null;let{viewport:s}=this.context,a=this.state.subdivisionStep!==this.getSubdivisionStep(),l=this.getPathProjectionScale(s),c=!C(this.state.pathProjectionScale,l),f=o.updateTriggersChanged&&(o.updateTriggersChanged.all||o.updateTriggersChanged.getPath),h=o.projectionChanged||this.state.preproject&&(!(0,p.b)(t.modelMatrix,i.modelMatrix,1)||!(0,p.b)(t.coordinateOrigin,i.coordinateOrigin,1))||f||t._projectionTolerance!==i._projectionTolerance||t._projectionNoCut!==i._projectionNoCut||t._pathType!==i._pathType||t.positionFormat!==i.positionFormat||t.wrapLongitude!==i.wrapLongitude||a;if(o.dataChanged||h){let{pathTesselator:e}=this.state,i=t.data.attributes||{},r=(0,A.A)(this.state.packedCrs);if(t._projectionTolerance&&(!r||!this.usePositionTransforms().transform||t._pathType||i.getPath&&!ArrayBuffer.isView(i.getPath.value??i.getPath)||Object.keys(i).some(e=>"getPath"!==e)))throw Error("Projection refinement requires linear target units, normalized paths and per-object attributes");e.updateGeometry({data:t.data,geometryBuffer:i.getPath,buffers:i,normalize:!t._pathType,loop:"loop"===t._pathType,getGeometry:t.getPath,transform:this.usePositionTransforms().transform?.bind(this),positionFormat:t.positionFormat,wrapLongitude:t.wrapLongitude&&!this.state.preproject&&this.state.sourceCrs?.signature==="WGS84",resolution:t._projectionNoCut?0:this.getSubdivisionStep(),projectionTolerance:t._projectionTolerance,projectionToleranceScale:r??void 0,dataChanged:h?void 0:o.dataChanged}),this.setState({numInstances:e.instanceCount,startIndices:e.vertexStarts,subdivisionStep:this.getSubdivisionStep(),pathProjectionScale:l}),!o.dataChanged||h?n.invalidateAll():c&&n.invalidate("instanceDashOffsets")}else c&&(this.setState({pathProjectionScale:l}),n.invalidate("instanceDashOffsets"));(o.extensionsChanged||t.antialiasing!==i.antialiasing)&&(this.state.model?.destroy(),this.state.model=this._getModel(),n.invalidateAll())}getPickingInfo(e){let t=super.getPickingInfo(e),{index:i}=t,o=this.props.data;return o[0]&&o[0].__source&&(t.object=o.find(e=>e.__source.index===i)),t}disablePickingIndex(e){let t=this.props.data;if(t[0]&&t[0].__source)for(let i=0;i<t.length;i++)t[i].__source.index===e&&this._disablePickingIndex(i);else super.disablePickingIndex(e)}draw(e){let{jointRounded:t,capRounded:i,billboard:o,miterLimit:n,widthUnits:r,widthScale:s,widthMinPixels:a,widthMaxPixels:l}=this.props,c=this.state.model,f={jointType:Number(t),capType:Number(i),billboard:o,widthUnits:h.p5[r],widthScale:s,miterLimit:n,widthMinPixels:a,widthMaxPixels:l};c.shaderInputs.setProps({path:f}),c.draw(this.context.renderPass,this.getModelDrawOptions(c,e))}_getModel(){return new d.A(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:this.getAttributeManager().getBufferLayouts(),geometry:new u.V2({topology:"triangle-list",attributes:{indices:new Uint16Array([0,1,2,1,4,2,1,3,4,3,5,4]),positions:{value:new Float32Array([0,0,0,-1,0,1,1,-1,1,1,1,0]),size:2}}}),isInstanced:!0})}calculatePositions(e){let{pathTesselator:t}=this.state;e.startIndices=t.vertexStarts,e.value=t.get("positions")}calculateSegmentTypes(e){let{pathTesselator:t}=this.state;e.startIndices=t.vertexStarts,e.value=t.get("segmentTypes")}calculateWebGPUPositions(e){let{pathTesselator:t}=this.state,i=t.get("positions");if(!i){e.value=null;return}let o=t.instanceCount,n=new Float32Array(24*o),r=[-1,0,1,2];for(let e=0;e<o;e++){let t=24*e;for(let s=0;s<4;s++){let a=e+r[s],l=t+3*s;for(let e=0;e<3;e++){let t=a>=0&&a<o?i[3*a+e]:0,r=Math.fround(t);n[l+e]=r,n[l+e+12]=t-r}}}e.startIndices=t.vertexStarts,e.value=n}}T.defaultProps=_,T.layerName="PathLayer";let O=T;function I(e){if(this.props._projectionTolerance&&"number"!=typeof e)throw Error("Projection refinement requires per-object widths");return e}function R(e){if(this.props._projectionTolerance&&("object"==typeof e?.[0]||e?.length>4))throw Error("Projection refinement requires per-object colors");return this.props._projectionTolerance&&"RGB"===this.props.colorFormat&&e?.length===4?e.slice(0,3):e}},206053(e,t,i){function o(e){if(!e||"projected"!==e.coordinateFrame&&"geocentric"!==e.coordinateFrame)return null;let t=e.xUnit.metersPerUnit,i=e.yUnit.metersPerUnit,o=e.zUnit.metersPerUnit;return"number"!=typeof t||!Number.isFinite(t)||t<=0||"number"!=typeof i||!Number.isFinite(i)||i<=0||"number"!=typeof o||!Number.isFinite(o)||o<=0?null:[t,i,o]}function n({data:e,getIndex:t,dataRange:i,replace:o}){let{startRow:r=0,endRow:s=1/0}=i,a=e.length,l=a,c=a;for(let i=0;i<a;i++){let o=t(e[i]);if(l>i&&o>=r&&(l=i),o>=s){c=i;break}}let f=l,p=c-l!==o.length?e.slice(c):void 0;for(let t=0;t<o.length;t++)e[f++]=o[t];if(p){for(let t=0;t<p.length;t++)e[f++]=p[t];e.length=f}return{startRow:l,endRow:l+o.length}}i.d(t,{A:()=>o,J:()=>n})},790080(e,t,i){function o(e,t,i,n,r=[]){let s,a;if(8&i)s=(n[3]-e[1])/(t[1]-e[1]),a=3;else if(4&i)s=(n[1]-e[1])/(t[1]-e[1]),a=1;else if(2&i)s=(n[2]-e[0])/(t[0]-e[0]),a=2;else{if(!(1&i))return null;s=(n[0]-e[0])/(t[0]-e[0]),a=0}for(let i=0;i<e.length;i++)r[i]=(1&a)===i?n[a]:s*(t[i]-e[i])+e[i];return r}function n(e,t){let i=0;return e[0]<t[0]?i|=1:e[0]>t[2]&&(i|=2),e[1]<t[1]?i|=4:e[1]>t[3]&&(i|=8),i}i.d(t,{w:()=>a,M:()=>s});var r=i(384903);function s(e,t){let i,s,{size:a=2,broken:l=!1,gridResolution:f=10,gridOffset:p=[0,0],startIndex:h=0,endIndex:d=e.length}=t||{},u=(d-h)/a,g=[],P=[g],m=(0,r.ah)(e,0,a,h),v=c(m,f,p,[]),y=[];(0,r.VC)(g,m);for(let t=1;t<u;t++){for(s=n(i=(0,r.ah)(e,t,a,h,i),v);s;){var S,x,A;o(m,i,s,v,y);let e=n(y,v);e&&(o(m,y,e,v,y),s=e),(0,r.VC)(g,y),(0,r.C)(m,y),S=v,x=f,8&(A=s)?(S[1]+=x,S[3]+=x):4&A?(S[1]-=x,S[3]-=x):2&A?(S[0]+=x,S[2]+=x):1&A&&(S[0]-=x,S[2]-=x),l&&g.length>a&&(g=[],P.push(g),(0,r.VC)(g,m)),s=n(i,v)}(0,r.VC)(g,i),(0,r.C)(m,i)}return l?P:P[0]}function a(e,t=null,i){if(!e.length)return[];let{size:o=2,gridResolution:r=10,gridOffset:s=[0,0],edgeTypes:p=!1}=i||{},h=[],d=[{pos:e,types:p?Array(e.length/o).fill(1):null,holes:t||[]}],u=[[],[]],g=[];for(;d.length;){let{pos:e,types:t,holes:i}=d.shift();(function(e,t,i,o){let n=1/0,r=-1/0,s=1/0,a=-1/0;for(let o=0;o<i;o+=t){let t=e[o],i=e[o+1];n=t<n?t:n,r=t>r?t:r,s=i<s?i:s,a=i>a?i:a}o[0][0]=n,o[0][1]=s,o[1][0]=r,o[1][1]=a})(e,o,i[0]||e.length,u),function(e,t,i){for(let o=0;o<2;o++)t[o]<e[o]?(e[o+2]=e[o],e[o]-=i):t[o]>=e[o+2]&&(e[o]=e[o+2],e[o+2]+=i)}(g=c(u[0],r,s,g),u[0],r);let a=n(u[1],g);if(a){let n=l(e,t,o,0,i[0]||e.length,g,a),r={pos:n[0].pos,types:n[0].types,holes:[]},s={pos:n[1].pos,types:n[1].types,holes:[]};d.push(r,s);for(let c=0;c<i.length;c++)(n=l(e,t,o,i[c],i[c+1]||e.length,g,a))[0]&&(r.holes.push(r.pos.length),r.pos=f(r.pos,n[0].pos),p&&(r.types=f(r.types,n[0].types))),n[1]&&(s.holes.push(s.pos.length),s.pos=f(s.pos,n[1].pos),p&&(s.types=f(s.types,n[1].types)))}else{let o={positions:e};p&&(o.edgeTypes=t),i.length&&(o.holeIndices=i),h.push(o)}}return h}function l(e,t,i,n,s,a,l){let c,f,p,h=(s-n)/i,d=[],u=[],g=[],P=[],m=[],v=(0,r.ah)(e,h-1,i,n),y=Math.sign(8&l?v[1]-a[3]:v[0]-a[2]),S=t&&t[h-1],x=0,A=0;for(let s=0;s<h;s++)c=(0,r.ah)(e,s,i,n,c),f=Math.sign(8&l?c[1]-a[3]:c[0]-a[2]),p=t&&t[n/i+s],f&&y&&y!==f&&(o(v,c,l,a,m),(0,r.VC)(d,m)&&g.push(S),(0,r.VC)(u,m)&&P.push(S)),f<=0?((0,r.VC)(d,c)&&g.push(p),x-=f):g.length&&(g[g.length-1]=0),f>=0?((0,r.VC)(u,c)&&P.push(p),A+=f):P.length&&(P[P.length-1]=0),(0,r.C)(v,c),y=f,S=p;return[x?{pos:d,types:t&&g}:null,A?{pos:u,types:t&&P}:null]}function c(e,t,i,o){let n=Math.floor((e[0]-i[0])/t)*t+i[0],r=Math.floor((e[1]-i[1])/t)*t+i[1];return o[0]=n,o[1]=r,o[2]=n+t,o[3]=r+t,o}function f(e,t){for(let i=0;i<t.length;i++)e.push(t[i]);return e}},375114(e,t,i){i.d(t,{E:()=>s,I:()=>r});var o=i(790080),n=i(384903);function r(e,t){let{size:i=2,startIndex:n=0,endIndex:r=e.length,normalize:s=!0}=t||{},c=e.slice(n,r);a(c,i,0,r-n);let f=(0,o.M)(c,{size:i,broken:!0,gridResolution:360,gridOffset:[-180,-180]});if(s)for(let e of f)l(e,i);return f}function s(e,t=null,i){let{size:r=2,normalize:c=!0,edgeTypes:f=!1}=i||{};t=t||[];let p=[],h=[],d=0,u=0;for(let o=0;o<=t.length;o++){let s=t[o]||e.length,l=u,c=function(e,t,i,o){let n=-1,r=-1;for(let s=i+1;s<o;s+=t){let t=Math.abs(e[s]);t>n&&(n=t,r=s-1)}return r}(e,r,d,s);for(let t=c;t<s;t++)p[u++]=e[t];for(let t=d;t<c;t++)p[u++]=e[t];a(p,r,l,u),function(e,t,i,o,r=85.051129){let s=e[i],a=e[o-t];if(Math.abs(s-a)>180){let o=(0,n.ah)(e,0,t,i);o[0]+=360*Math.round((a-s)/360),(0,n.VC)(e,o),o[1]=Math.sign(o[1])*r,(0,n.VC)(e,o),o[0]=s,(0,n.VC)(e,o)}}(p,r,l,u,i?.maxLatitude),d=s,h[o]=u}h.pop();let g=(0,o.w)(p,h,{size:r,gridResolution:360,gridOffset:[-180,-180],edgeTypes:f});if(c)for(let e of g)l(e.positions,r);return g}function a(e,t,i,o){let n,r=e[0];for(let s=i;s<o;s+=t){let t=(n=e[s])-r;(t>180||t<-180)&&(n-=360*Math.round(t/360)),e[s]=r=n}}function l(e,t){let i,o=e.length/t;for(let n=0;n<o&&((i=e[n*t])+180)%360==0;n++);let n=-(360*Math.round(i/360));if(0!==n)for(let i=0;i<o;i++)e[i*t]+=n}},566158(e,t,i){i.d(t,{A:()=>o});function o(e,t){let{transform:i,tolerance:o,createEdgeSampler:n,size:r=2,targetSize:s=r,maxSegmentLength:a=1/0,maxDepth:l=16,maxVertices:c=65536}=t;if("function"!=typeof i||void 0!==n&&"function"!=typeof n||!Number.isFinite(o)||o<=0||2!==r&&3!==r||2!==s&&3!==s||!(a>0)||!Number.isFinite(a)&&a!==1/0||!Number.isInteger(l)||l<0||l>30||!Number.isSafeInteger(c)||c<1||c>0xffffffff||!Number.isSafeInteger(e.length)||e.length<0||e.length%r!=0)throw RangeError("Invalid polyline subdivision options or input length");let f=e.length/r;if(f>c)throw RangeError("Polyline exceeds maxVertices");let p=[];for(let t=0;t<e.length;t++){let i=e[t];if(!Number.isFinite(i))throw RangeError("Source positions must be finite");p.push(i)}let h=[],d=[],u=[],g=[];function P(e,t){let o=i(e.slice());if(!o||o.length!==s)throw RangeError("Transform must return a position with targetSize components");let n=Array.from(o);if(!n.every(Number.isFinite))throw RangeError("Transform returned nonfinite coordinates");return{source:e,target:n,fraction:t}}function m(e,t){if(u.length>=c)throw RangeError("Polyline subdivision exceeded maxVertices");for(let t of e.source)h.push(t);for(let t of e.target)d.push(t);u.push(t),g.push(e.fraction)}function v(e,t){let i=e.sample(t);if(!i||i.length!==r)throw RangeError("Invalid source-edge sample size");let o=Array.from(i);if(!o.every(Number.isFinite))throw RangeError("Nonfinite source-edge sample");return o}if(f){let e=P(p.slice(0,r),0);m(e,0);for(let t=1;t<f;t++){let i=P(p.slice(t*r,(t+1)*r),1),s={...e,fraction:0},c=n?.(s.source.slice(),i.source.slice(),t-1);if(n){if(!c||"function"!=typeof c.sample||!Number.isFinite(c.length)||c.length<0)throw RangeError("Invalid source-edge sampler");for(let e of[s,i])if(v(c,e.fraction).some((t,i)=>t!==e.source[i]))throw RangeError("Source-edge sampler endpoints must match input")}!function e(t,i,n,r,s){let c,f=0;for(let e of[.25,.5,.75]){let o=function(e,t,i,o){let n=e.fraction*(1-i)+t.fraction*i;return P(o?v(o,n):e.source.map((e,o)=>e*(1-i)+t.source[o]*i),n)}(t,i,e,s);.5===e&&(c=o),f=Math.max(f,Math.hypot(...o.target.map((o,n)=>o-(t.target[n]*(1-e)+i.target[n]*e))))}let p=s?s.length*(i.fraction-t.fraction):Math.hypot(...t.source.map((e,t)=>e-i.source[t]));if(f<=o&&p<=a)return void m(i,n);if(r>=l)throw RangeError(`Polyline subdivision exceeded maxDepth on input edge ${n}`);e(t,c,n,r+1,s),e(c,i,n,r+1,s)}(s,i,t-1,0,c),e=i}}return{sourcePositions:new Float64Array(h),positions:new Float64Array(d),segmentIndices:new Uint32Array(u),segmentFractions:new Float64Array(g)}}},384903(e,t,i){function o(e,t){let i=t.length,o=e.length;if(o>0){let n=!0;for(let r=0;r<i;r++)if(e[o-i+r]!==t[r]){n=!1;break}if(n)return!1}for(let n=0;n<i;n++)e[o+n]=t[n];return!0}function n(e,t){let i=t.length;for(let o=0;o<i;o++)e[o]=t[o]}function r(e,t,i,o,n=[]){let s=o+t*i;for(let t=0;t<i;t++)n[t]=e[s+t];return n}i.d(t,{C:()=>n,VC:()=>o,ah:()=>r})}}]);
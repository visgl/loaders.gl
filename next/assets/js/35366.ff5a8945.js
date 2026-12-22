"use strict";(self.webpackChunkproject_website=self.webpackChunkproject_website||[]).push([["35366"],{237861(e,t,i){i.d(t,{I:()=>N});var s=i(259452),a=i(591222),r=i(284175),o=i(846487),n=i(119754),l=i(609350),u=i(485032),p=i(843874),c=i(161491),d=i(204458),f=i(196179),h=i(508994),g=i(983252),m=i(936750);function x(e,t,i){let s=S(e,i),a=t?.[0]||1,r=t?.[1]||1,o=0!==s[3]?1/s[3]:0;return[(.5*(s[0]*o)+.5)*a,(.5-.5*(s[1]*o))*r]}function S(e,t){let[i,s,a]=t;return e?[e[0]*i+e[4]*s+e[8]*a+e[12],e[1]*i+e[5]*s+e[9]*a+e[13],e[2]*i+e[6]*s+e[10]*a+e[14],e[3]*i+e[7]*s+e[11]*a+e[15]]:[i,s,a,1]}let y=[255,255,255,255];function v(e,t=y,i=3){let s=e.numRows,a=function(e){let t=e.getChild("POSITION");if(!t)throw Error("SplatLayer requires a POSITION column.");let i=function(e){let t=e.data[0],i=t?.children[0];if(1!==e.data.length||0!==t.offset||!i?.values)return null;let s=i.values;return s instanceof Float32Array&&s.length===3*e.length?s:null}(t);if(i)return i;let s=new Float32Array(3*e.numRows);for(let i=0;i<e.numRows;i++){let e=t.get(i);if(!e||e.length<3)throw Error(`SplatLayer could not read POSITION row ${i}.`);s[3*i+0]=A(e,0),s[3*i+1]=A(e,1),s[3*i+2]=A(e,2)}return s}(e),r=function(e){let t=C(e,"scale_0"),i=C(e,"scale_1"),s=C(e,"scale_2"),a=w(e,"scale_0","loaders_gl.gaussian_splats.encoding")||"log",r=new Float32Array(3*e.numRows);for(let o=0;o<e.numRows;o++)r[3*o+0]=I(t[o],a),r[3*o+1]=I(i[o],a),r[3*o+2]=I(s[o],a);return r}(e),o=function(e){let t=C(e,"rot_0"),i=C(e,"rot_1"),s=C(e,"rot_2"),a=C(e,"rot_3"),r=new Float32Array(4*e.numRows);for(let o=0;o<e.numRows;o++)r[4*o+0]=t[o],r[4*o+1]=i[o],r[4*o+2]=s[o],r[4*o+3]=a[o];return r}(e),n=P(e,t),l=function(e,t,i=P(e,t)){let s=b(e,"f_dc_0"),a=b(e,"f_dc_1"),r=b(e,"f_dc_2"),o=new Uint8Array(4*e.numRows);for(let n=0;n<e.numRows;n++){let e=4*n;s&&a&&r?(o[e+0]=_(.28209479177387814*s[n]+.5),o[e+1]=_(.28209479177387814*a[n]+.5),o[e+2]=_(.28209479177387814*r[n]+.5)):(o[e+0]=t[0]??y[0],o[e+1]=t[1]??y[1],o[e+2]=t[2]??y[2]),o[e+3]=_(i[n])}return o}(e,t,n),u=function(e,t=3){let i=new Float32Array(e.length/3);for(let s=0;s<i.length;s++){let a=e[3*s+0],r=e[3*s+1],o=e[3*s+2];i[s]=Math.cbrt(a*r*o)*t}return i}(r,i);return{length:s,positions:a,scales:r,rotations:o,opacities:n,colors:l,radii:u}}function P(e,t){let i=b(e,"opacity"),s=w(e,"opacity","loaders_gl.gaussian_splats.encoding")||"logit",a=new Float32Array(e.numRows);for(let r=0;r<e.numRows;r++){let e=i?i[r]:(t[3]??y[3])/255;a[r]="linear"===s?e:1/(1+Math.exp(-e))}return a}function C(e,t){let i=b(e,t);if(!i)throw Error(`SplatLayer requires a ${t} column.`);return i}function b(e,t){let i=e.getChild(t);if(!i)return null;let s=new Float32Array(e.numRows);for(let t=0;t<e.numRows;t++)s[t]=Number(i.get(t)??0);return s}function w(e,t,i){return e.schema.fields.find(e=>e.name===t)?.metadata.get(i)}function I(e,t){return"linear"===t?Math.max(e,0):Math.exp(e)}function A(e,t){var i;return Number("get"in(i=e)&&"function"==typeof i.get?e.get(t):e[t])}function _(e){return Math.round(255*Math.min(Math.max(e,0),1))}function M(e,t,i=16){let s=Math.max(Math.floor(i),1),a=Math.max(Math.ceil(Math.max(e,0)/s),1),r=Math.max(Math.ceil(Math.max(t,0)/s),1);return{columns:a,rows:r,tileCount:a*r,tileSizePixels:s}}let E=`\
const WORKGROUP_SIZE: u32 = 256u;
const TILE_SORT_MAX_SPLATS: u32 = 1024u;
const INVALID_KEY: u32 = 4294967295u;

@group(0) @binding(0) var<storage, read> positions: array<f32>;
@group(0) @binding(1) var<storage, read> scales: array<f32>;
@group(0) @binding(2) var<storage, read> rotations: array<f32>;
@group(0) @binding(3) var<storage, read> opacities: array<f32>;
@group(0) @binding(4) var<storage, read_write> keys: array<u32>;
@group(0) @binding(5) var<storage, read_write> indices: array<u32>;
@group(0) @binding(6) var<storage, read_write> projected: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> tileCounts: array<atomic<u32>>;
@group(0) @binding(8) var<storage, read_write> tileOffsets: array<u32>;
@group(0) @binding(9) var<storage, read_write> tileCursors: array<atomic<u32>>;
@group(0) @binding(10) var<storage, read_write> tileIndices: array<u32>;
@group(0) @binding(11) var<storage, read_write> tileKeys: array<u32>;
@group(0) @binding(12) var<storage, read_write> tempTileIndices: array<u32>;
@group(0) @binding(13) var<storage, read_write> tempTileKeys: array<u32>;
@group(0) @binding(14) var<storage, read_write> counts: array<atomic<u32>>;

struct Params {
  viewProjection: mat4x4<f32>,
  viewportAlpha: vec4<f32>,
  radius: vec4<f32>,
  plane0: vec4<f32>,
  plane1: vec4<f32>,
  plane2: vec4<f32>,
  plane3: vec4<f32>,
  plane4: vec4<f32>,
  plane5: vec4<f32>,
  counts0: vec4<u32>,
  counts1: vec4<u32>,
};

@group(0) @binding(15) var<uniform> params: Params;

var<workgroup> localKeys: array<u32, 1024>;
var<workgroup> localIndices: array<u32, 1024>;

fn getMatrixColumn(column: u32) -> vec4<f32> {
  return params.viewProjection[column];
}

fn transformPosition(position: vec3<f32>) -> vec4<f32> {
  return getMatrixColumn(0u) * position.x +
    getMatrixColumn(1u) * position.y +
    getMatrixColumn(2u) * position.z +
    getMatrixColumn(3u);
}

fn projectToScreen(position: vec3<f32>) -> vec2<f32> {
  let clip = transformPosition(position);
  let inverseW = select(0.0, 1.0 / clip.w, abs(clip.w) > 0.000001);
  let normalized = clip.xy * inverseW;
  return vec2<f32>(
    (normalized.x * 0.5 + 0.5) * params.viewportAlpha.x,
    (0.5 - normalized.y * 0.5) * params.viewportAlpha.y
  );
}

fn normalizeQuaternion(quaternion: vec4<f32>) -> vec4<f32> {
  let lengthValue = length(quaternion);
  return select(vec4<f32>(1.0, 0.0, 0.0, 0.0), quaternion / lengthValue, lengthValue > 0.000001);
}

fn getScaledAxis(rotation: vec4<f32>, scale: vec3<f32>, axis: u32) -> vec3<f32> {
  let q = normalizeQuaternion(rotation);
  let w = q.x;
  let x = q.y;
  let y = q.z;
  let z = q.w;
  if (axis == 0u) {
    return vec3<f32>(
      1.0 - 2.0 * (y * y + z * z),
      2.0 * (x * y + w * z),
      2.0 * (x * z - w * y)
    ) * scale.x;
  }
  if (axis == 1u) {
    return vec3<f32>(
      2.0 * (x * y - w * z),
      1.0 - 2.0 * (x * x + z * z),
      2.0 * (y * z + w * x)
    ) * scale.y;
  }
  return vec3<f32>(
    2.0 * (x * z + w * y),
    2.0 * (y * z - w * x),
    1.0 - 2.0 * (x * x + y * y)
  ) * scale.z;
}

fn getCovarianceAxes(covariance00: f32, covariance01: f32, covariance11: f32) -> vec4<f32> {
  let trace = covariance00 + covariance11;
  let difference = covariance00 - covariance11;
  let discriminant = sqrt(max(difference * difference * 0.25 + covariance01 * covariance01, 0.0));
  let lambda0 = max(trace * 0.5 + discriminant, 0.0);
  let lambda1 = max(trace * 0.5 - discriminant, 0.0);
  var eigen = vec2<f32>(covariance01, lambda0 - covariance00);
  if (length(eigen) <= 0.000001) {
    eigen = vec2<f32>(lambda0 - covariance11, covariance01);
  }
  if (length(eigen) <= 0.000001) {
    eigen = vec2<f32>(1.0, 0.0);
  } else {
    eigen = normalize(eigen);
  }
  let axis0 = eigen * max(sqrt(lambda0), 0.001);
  let axis1 = vec2<f32>(-eigen.y, eigen.x) * max(sqrt(lambda1), 0.001);
  return vec4<f32>(axis0, axis1);
}

fn getMaxAxisPixels(axes: vec4<f32>) -> f32 {
  return max(length(axes.xy), length(axes.zw));
}

fn clampAxes(axes: vec4<f32>, maxAxisPixels: f32) -> vec4<f32> {
  let currentMaxAxisPixels = getMaxAxisPixels(axes);
  if (currentMaxAxisPixels <= maxAxisPixels) {
    return axes;
  }
  return axes * (maxAxisPixels / max(currentMaxAxisPixels, 0.000001));
}

fn getTileId(screenPosition: vec2<f32>) -> u32 {
  let tileSize = max(params.counts0.w, 1u);
  let safeX = clamp(screenPosition.x, 0.0, max(params.viewportAlpha.x - 1.0, 0.0));
  let safeY = clamp(screenPosition.y, 0.0, max(params.viewportAlpha.y - 1.0, 0.0));
  let column = min(u32(safeX) / tileSize, params.counts0.y - 1u);
  let row = min(u32(safeY) / tileSize, params.counts0.z - 1u);
  return row * params.counts0.y + column;
}

fn getDepthKey(clip: vec4<f32>, index: u32) -> u32 {
  let inverseW = select(0.0, 1.0 / clip.w, abs(clip.w) > 0.000001);
  let normalizedDepth = clamp(clip.z * inverseW * 0.5 + 0.5, 0.0, 1.0);
  let quantizedDepth = u32(normalizedDepth * 16777215.0);
  let reversedDepth = 16777215u - quantizedDepth;
  return (reversedDepth << 8u) | (index & 255u);
}

fn isInsideFrustum(position: vec3<f32>, radius: f32) -> bool {
  for (var planeIndex = 0u; planeIndex < 6u; planeIndex = planeIndex + 1u) {
    var plane = params.plane0;
    if (planeIndex == 1u) {
      plane = params.plane1;
    } else if (planeIndex == 2u) {
      plane = params.plane2;
    } else if (planeIndex == 3u) {
      plane = params.plane3;
    } else if (planeIndex == 4u) {
      plane = params.plane4;
    } else if (planeIndex == 5u) {
      plane = params.plane5;
    }
    if (dot(plane.xyz, position) + plane.w < -radius) {
      return false;
    }
  }
  return true;
}

@compute @workgroup_size(WORKGROUP_SIZE)
fn clear(@builtin(global_invocation_id) globalId: vec3<u32>) {
  let index = globalId.x;
  if (index == 0u) {
    atomicStore(&counts[0u], 0u);
    atomicStore(&counts[1u], 0u);
  }
  if (index <= params.counts1.x) {
    tileOffsets[index] = 0u;
  }
  if (index < params.counts1.x) {
    atomicStore(&tileCounts[index], 0u);
    atomicStore(&tileCursors[index], 0u);
  }
}

@compute @workgroup_size(WORKGROUP_SIZE)
fn project(@builtin(global_invocation_id) globalId: vec3<u32>) {
  let index = globalId.x;
  if (index >= params.counts0.x) {
    return;
  }

  let positionIndex = index * 3u;
  let rotationIndex = index * 4u;
  let position = vec3<f32>(
    positions[positionIndex + 0u],
    positions[positionIndex + 1u],
    positions[positionIndex + 2u]
  );
  let scale = vec3<f32>(
    scales[positionIndex + 0u],
    scales[positionIndex + 1u],
    scales[positionIndex + 2u]
  );
  let rotation = vec4<f32>(
    rotations[rotationIndex + 0u],
    rotations[rotationIndex + 1u],
    rotations[rotationIndex + 2u],
    rotations[rotationIndex + 3u]
  );
  let center = projectToScreen(position);
  var covariance00 = 0.0;
  var covariance01 = 0.0;
  var covariance11 = 0.0;
  for (var axis = 0u; axis < 3u; axis = axis + 1u) {
    let endpoint = projectToScreen(position + getScaledAxis(rotation, scale, axis));
    let delta = endpoint - center;
    covariance00 = covariance00 + delta.x * delta.x;
    covariance01 = covariance01 + delta.x * delta.y;
    covariance11 = covariance11 + delta.y * delta.y;
  }

  let kernelVariance = params.radius.z * params.radius.z;
  let rawAxes = getCovarianceAxes(covariance00 + kernelVariance, covariance01, covariance11 + kernelVariance);
  let axes = clampAxes(rawAxes, params.radius.w);
  let maxAxisPixels = getMaxAxisPixels(axes);
  let opacity = opacities[index];
  let renderedMaxAxisPixels = maxAxisPixels * params.viewportAlpha.w * params.radius.x;
  let boundingRadius = max(max(scale.x, scale.y), scale.z) * params.radius.x;
  let visible = opacity >= params.viewportAlpha.z &&
    renderedMaxAxisPixels >= params.radius.y &&
    isInsideFrustum(position, boundingRadius);
  let projectedBase = index * 2u;
  projected[projectedBase] = axes;
  projected[projectedBase + 1u] = vec4<f32>(opacity, select(0.0, 1.0, visible), maxAxisPixels, 0.0);

  let clip = transformPosition(position);
  let key = getDepthKey(clip, index);
  keys[index] = key;
  if (visible) {
    let tileId = getTileId(center);
    atomicAdd(&tileCounts[tileId], 1u);
  }
}

@compute @workgroup_size(1)
fn scanTiles() {
  var offset = 0u;
  for (var tile = 0u; tile < params.counts1.x; tile = tile + 1u) {
    let count = atomicLoad(&tileCounts[tile]);
    tileOffsets[tile] = offset;
    atomicStore(&tileCursors[tile], offset);
    offset = offset + count;
  }
  tileOffsets[params.counts1.x] = offset;
  atomicStore(&counts[0u], offset);
}

@compute @workgroup_size(WORKGROUP_SIZE)
fn scatterTiles(@builtin(global_invocation_id) globalId: vec3<u32>) {
  let index = globalId.x;
  if (index >= params.counts0.x) {
    return;
  }
  if (projected[index * 2u + 1u].y == 0.0) {
    return;
  }
  let positionIndex = index * 3u;
  let center = projectToScreen(vec3<f32>(
    positions[positionIndex + 0u],
    positions[positionIndex + 1u],
    positions[positionIndex + 2u]
  ));
  let tileId = getTileId(center);
  let dst = atomicAdd(&tileCursors[tileId], 1u);
  tileIndices[dst] = index;
  tileKeys[dst] = keys[index];
}

@compute @workgroup_size(WORKGROUP_SIZE)
fn tileSort(@builtin(workgroup_id) workgroupId: vec3<u32>, @builtin(local_invocation_id) localId: vec3<u32>) {
  let tile = workgroupId.x;
  if (tile >= params.counts1.x) {
    return;
  }
  let start = tileOffsets[tile];
  let end = tileOffsets[tile + 1u];
  let count = end - start;
  let sortedCount = min(count, TILE_SORT_MAX_SPLATS);

  for (var localIndex = localId.x; localIndex < TILE_SORT_MAX_SPLATS; localIndex = localIndex + WORKGROUP_SIZE) {
    if (localIndex < sortedCount) {
      localKeys[localIndex] = tileKeys[start + localIndex];
      localIndices[localIndex] = tileIndices[start + localIndex];
    } else {
      localKeys[localIndex] = INVALID_KEY;
      localIndices[localIndex] = 0u;
    }
  }
  workgroupBarrier();

  var k = 2u;
  while (k <= TILE_SORT_MAX_SPLATS) {
    var j = k / 2u;
    while (j > 0u) {
      for (var i = localId.x; i < TILE_SORT_MAX_SPLATS; i = i + WORKGROUP_SIZE) {
        let ixj = i ^ j;
        if (ixj > i) {
          let ascending = (i & k) == 0u;
          let keyI = localKeys[i];
          let keyJ = localKeys[ixj];
          if ((ascending && keyI > keyJ) || (!ascending && keyI < keyJ)) {
            localKeys[i] = keyJ;
            localKeys[ixj] = keyI;
            let indexI = localIndices[i];
            localIndices[i] = localIndices[ixj];
            localIndices[ixj] = indexI;
          }
        }
      }
      workgroupBarrier();
      j = j / 2u;
    }
    k = k * 2u;
  }

  for (var localIndex = localId.x; localIndex < sortedCount; localIndex = localIndex + WORKGROUP_SIZE) {
    tileKeys[start + localIndex] = localKeys[localIndex];
    tileIndices[start + localIndex] = localIndices[localIndex];
  }
  if (localId.x == 0u && count > TILE_SORT_MAX_SPLATS) {
    atomicAdd(&counts[1u], count - TILE_SORT_MAX_SPLATS);
  }
}

@compute @workgroup_size(WORKGROUP_SIZE)
fn copySorted(@builtin(global_invocation_id) globalId: vec3<u32>) {
  let index = globalId.x;
  let count = atomicLoad(&counts[0u]);
  if (index >= count) {
    return;
  }
  if (params.counts1.y == 2u) {
    indices[index] = tileIndices[index];
  } else {
    indices[index] = tileIndices[index];
  }
}
`,T={sortMode:"global",alphaCutoff:1/255,screenSizeCutoffPixels:0,gaussianSupportRadius:3,kernel2DSize:.3,maxScreenSpaceSplatSize:1024},R=2*Uint32Array.BYTES_PER_ELEMENT,z={positions:{name:"positions",type:"read-only-storage",group:0,location:0},scales:{name:"scales",type:"read-only-storage",group:0,location:1},rotations:{name:"rotations",type:"read-only-storage",group:0,location:2},opacities:{name:"opacities",type:"read-only-storage",group:0,location:3},keys:{name:"keys",type:"storage",group:0,location:4},indices:{name:"indices",type:"storage",group:0,location:5},projected:{name:"projected",type:"storage",group:0,location:6},tileCounts:{name:"tileCounts",type:"storage",group:0,location:7},tileOffsets:{name:"tileOffsets",type:"storage",group:0,location:8},tileCursors:{name:"tileCursors",type:"storage",group:0,location:9},tileIndices:{name:"tileIndices",type:"storage",group:0,location:10},tileKeys:{name:"tileKeys",type:"storage",group:0,location:11},tempTileIndices:{name:"tempTileIndices",type:"storage",group:0,location:12},tempTileKeys:{name:"tempTileKeys",type:"storage",group:0,location:13},counts:{name:"counts",type:"storage",group:0,location:14},params:{name:"params",type:"uniform",group:0,location:15}},O={clear:["tileCounts","tileOffsets","tileCursors","counts","params"],project:["positions","scales","rotations","opacities","keys","projected","tileCounts","params"],scanTiles:["tileCounts","tileOffsets","tileCursors","counts","params"],scatterTiles:["positions","keys","projected","tileCursors","tileIndices","tileKeys","params"],tileSort:["tileOffsets","tileIndices","tileKeys","counts","params"],copySorted:["indices","tileIndices","counts","params"]};class j{device;props={...T};data=null;buffers=null;sortedIndices=new Uint32Array(0);dataStreamVersion=0;keys=new Uint32Array(0);projectedData=new Float32Array(0);renderSplatCount=0;dataVersion=0;sortedVersion=-1;propsChanged=!0;updateSignature="";computeBuffers=null;computePipelines=null;computeTileGrid=M(1,1);computeBufferSignature="";countReadbackPromise=null;computeUpdateSerial=0;overflowSplatCount=0;constructor(e,t={}){this.device=e,this.setProps(t)}destroy(){this.dataStreamVersion++,this.destroyBuffers(),this.destroyComputeResources()}setProps(e){let t={...this.props,...e};(t.sortMode!==this.props.sortMode||t.alphaCutoff!==this.props.alphaCutoff||t.screenSizeCutoffPixels!==this.props.screenSizeCutoffPixels||t.gaussianSupportRadius!==this.props.gaussianSupportRadius||t.kernel2DSize!==this.props.kernel2DSize||t.maxScreenSpaceSplatSize!==this.props.maxScreenSpaceSplatSize)&&(this.propsChanged=!0),this.props=t}setData(e,t){var i;if(this.dataStreamVersion++,(i=e)&&"function"==typeof i[Symbol.asyncIterator]){let i=this.dataStreamVersion;this.setDataFromBatches(e,t,i).catch(e=>{this.dataStreamVersion===i&&this.props.onDataError?.(e instanceof Error?e:Error(String(e)))});return}this.setArrowTableData(e,t)}async setDataFromBatches(e,t,i){let s=null;for await(let a of e){if(this.dataStreamVersion!==i)return;if(!(0,g.$x)(a))throw Error("SplatEngine async data requires Arrow RecordBatch values.");let e=new f.XI(a.schema,[a]);s=s?s.concat(e):e,this.setArrowTableData(s,t),this.props.onDataUpdate?.()}}setArrowTableData(e,t){let i=v(e,t,this.props.gaussianSupportRadius);this.data=i,this.dataVersion++,this.sortedVersion=-1,this.sortedIndices=function(e){let t=new Uint32Array(e);for(let i=0;i<e;i++)t[i]=i;return t}(i.length),this.renderSplatCount=i.length,this.keys=new Uint32Array(i.length),this.projectedData=new Float32Array(8*Math.max(i.length,1)),this.computeBufferSignature="",this.overflowSplatCount=0,this.countReadbackPromise=null,this.destroyBuffers(),this.destroyComputeBuffers(),this.buffers="webgpu"===this.device.type?this.createBuffers(i):null}update(e={}){var t;let i,s,a;if(!this.data||!this.buffers)return;let r=(i=(t=e).modelViewProjectionMatrix,s=t.viewportSize,a=t.cullingVolume?t.cullingVolume.planes.map(e=>`${e.normal[0]},${e.normal[1]},${e.normal[2]},${e.distance}`).join(";"):"none",`${i?Array.from(i).join(","):"none"}|${s?`${s[0]},${s[1]}`:"none"}|${a}|${t.radiusScale??1}`);(this.propsChanged||this.sortedVersion!==this.dataVersion||this.updateSignature!==r)&&(this.shouldUseComputeTilePath()?this.updateComputeTileBuffers(e):this.updateDepthSortBuffers(e),this.sortedVersion=this.dataVersion,this.propsChanged=!1,this.updateSignature=r)}getRenderBindings(){return this.buffers?{splatPositions:this.buffers.positions,splatColors:this.buffers.colors,splatIndices:this.buffers.indices,splatProjected:this.buffers.projected}:{}}getWebGLAttributes(){let e=this.data;return e?{length:e.length,attributes:{getPosition:{value:e.positions,size:3},getRadius:{value:e.radii,size:1},getColor:{value:e.colors,size:4,type:"unorm8"}}}:{length:0,attributes:{getPosition:{value:new Float32Array(0),size:3},getRadius:{value:new Float32Array(0),size:1},getColor:{value:new Uint8Array(0),size:4,type:"unorm8"}}}}getSplatCount(){return this.data?.length??0}getRenderSplatCount(){return this.renderSplatCount}getSortedIndicesForTesting(){return this.sortedIndices.slice()}getKeysForTesting(){return this.keys.slice()}getProjectedDataForTesting(e){let t=8*e;return{axis0:[this.projectedData[t+0],this.projectedData[t+1]],axis1:[this.projectedData[t+2],this.projectedData[t+3]],opacity:this.projectedData[t+4],visible:this.projectedData[t+5],maxAxisPixels:this.projectedData[t+6]}}getUsesComputeTilePathForTesting(){return this.shouldUseComputeTilePath()}getComputeTileGridForTesting(){return this.computeTileGrid}getOverflowSplatCountForTesting(){return this.overflowSplatCount}createBuffers(e){var t;let i,s={keys:i=Math.max(t=e.length,1)*Uint32Array.BYTES_PER_ELEMENT,indices:i,tempKeys:i,tempIndices:i,projected:8*Math.max(t,1)*Float32Array.BYTES_PER_ELEMENT},a=function(e){let t=new Uint32Array(e.length/4);for(let i=0;i<t.length;i++)t[i]=e[4*i+0]|e[4*i+1]<<8|e[4*i+2]<<16|e[4*i+3]<<24;return t}(e.colors);return{positions:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.VERTEX,data:e.positions}),scales:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,data:e.scales}),rotations:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,data:e.rotations}),opacities:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,data:e.opacities}),colors:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,data:a}),keys:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:s.keys}),indices:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,data:this.sortedIndices}),tempKeys:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:s.tempKeys}),tempIndices:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:s.tempIndices}),projected:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:s.projected})}}shouldUseComputeTilePath(){return("tile"===this.props.sortMode||"none"===this.props.sortMode)&&"function"==typeof this.device.createShader&&"function"==typeof this.device.createComputePipeline&&"function"==typeof this.device.createCommandEncoder}updateComputeTileBuffers(e){let t=this.data,i=this.buffers;if(!t||!i)return;this.ensureComputeResources(e);let s=this.computeBuffers,a=this.computePipelines;if(!s||!a)return;this.writeComputeParams(e);let r=this.getComputeBindings(),o=this.device.createCommandEncoder({id:"splat-compute-command-encoder"}),n=o.beginComputePass({id:"splat-compute-pass"}),l=Math.ceil(Math.max(t.length,1)/256),u=Math.ceil(Math.max(this.computeTileGrid.tileCount+1,2)/256),p=this.props.sortMode;D(n,a.clear,B(r,O.clear),u),D(n,a.project,B(r,O.project),l),D(n,a.scanTiles,B(r,O.scanTiles),1),D(n,a.scatterTiles,B(r,O.scatterTiles),l),"tile"===p&&D(n,a.tileSort,B(r,O.tileSort),this.computeTileGrid.tileCount),D(n,a.copySorted,B(r,O.copySorted),l),n.end();let c=!this.countReadbackPromise;c&&o.copyBufferToBuffer({sourceBuffer:s.counts,destinationBuffer:s.countReadback,size:R}),this.device.submit(o.finish()),c&&this.updateCountReadback()}ensureComputeResources(e){let t=this.data;if(!t)return;this.ensureComputePipelines();let i=e.viewportSize??[1,1],s=M(i[0],i[1]),a=`${t.length}|${s.columns}|${s.rows}|${s.tileSizePixels}`;if(this.computeBuffers&&this.computeBufferSignature===a){this.computeTileGrid=s;return}this.destroyComputeBuffers();let r=function(e,t,i=1,s=0){let a=Math.max(t.tileCount,1),r=Math.max(e,1)*Math.max(Math.floor(i),1),o=Math.max(Math.floor(s),1);return{tileCounts:a*Uint32Array.BYTES_PER_ELEMENT,tileOffsets:(a+1)*Uint32Array.BYTES_PER_ELEMENT,tileIndices:r*Uint32Array.BYTES_PER_ELEMENT,overflowCount:Uint32Array.BYTES_PER_ELEMENT,overflowIndices:o*Uint32Array.BYTES_PER_ELEMENT}}(t.length,s),o=Math.max(t.length,1)*Uint32Array.BYTES_PER_ELEMENT;this.computeBuffers={params:this.device.createBuffer({usage:h.h.UNIFORM|h.h.COPY_DST,byteLength:224}),counts:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_SRC|h.h.COPY_DST,byteLength:R}),countReadback:this.device.createBuffer({usage:h.h.MAP_READ|h.h.COPY_DST,byteLength:R}),tileCounts:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,byteLength:r.tileCounts}),tileOffsets:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,byteLength:r.tileOffsets}),tileCursors:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST,byteLength:r.tileCounts}),tileIndices:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:o}),tileKeys:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:o}),tempTileIndices:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:o}),tempTileKeys:this.device.createBuffer({usage:h.h.STORAGE|h.h.COPY_DST|h.h.COPY_SRC,byteLength:o})},this.computeTileGrid=s,this.computeBufferSignature=a}ensureComputePipelines(){if(this.computePipelines)return;let e=this.device.createShader({id:"splat-compute-shader",source:E,language:"wgsl",stage:"compute"});this.computePipelines={shader:e,clear:this.createComputePipeline(e,"clear"),project:this.createComputePipeline(e,"project"),scanTiles:this.createComputePipeline(e,"scanTiles"),scatterTiles:this.createComputePipeline(e,"scatterTiles"),tileSort:this.createComputePipeline(e,"tileSort"),copySorted:this.createComputePipeline(e,"copySorted")}}createComputePipeline(e,t){return this.device.createComputePipeline({id:`splat-compute-${t}`,shader:e,entryPoint:t,shaderLayout:{bindings:O[t].map(e=>z[e])}})}writeComputeParams(e){let t=this.data,i=this.computeBuffers;if(!t||!i)return;let s=new ArrayBuffer(224),a=new Float32Array(s),r=new Uint32Array(s),o=e.modelViewProjectionMatrix??k;a.set(o.slice(0,16),0),a[16]=e.viewportSize?.[0]??1,a[17]=e.viewportSize?.[1]??1,a[18]=this.props.alphaCutoff,a[19]=Math.max(e.radiusScale??1,0),a[20]=this.props.gaussianSupportRadius,a[21]=this.props.screenSizeCutoffPixels,a[22]=this.props.kernel2DSize,a[23]=this.props.maxScreenSpaceSplatSize,function(e,t){for(let i=0;i<6;i++){let s=24+4*i,a=t?.planes[i];a?(e[s+0]=a.normal[0],e[s+1]=a.normal[1],e[s+2]=a.normal[2],e[s+3]=a.distance):(e[s+0]=0,e[s+1]=0,e[s+2]=0,e[s+3]=1/0)}}(a,e.cullingVolume),r[48]=t.length,r[49]=this.computeTileGrid.columns,r[50]=this.computeTileGrid.rows,r[51]=this.computeTileGrid.tileSizePixels,r[52]=this.computeTileGrid.tileCount,r[53]="tile"===this.props.sortMode?2:+("global"===this.props.sortMode),i.params.write(new Uint8Array(s))}getComputeBindings(){let e=this.buffers,t=this.computeBuffers;return e&&t?{positions:e.positions,scales:e.scales,rotations:e.rotations,opacities:e.opacities,keys:e.keys,indices:e.indices,projected:e.projected,tileCounts:t.tileCounts,tileOffsets:t.tileOffsets,tileCursors:t.tileCursors,tileIndices:t.tileIndices,tileKeys:t.tileKeys,tempTileIndices:t.tempTileIndices,tempTileKeys:t.tempTileKeys,counts:t.counts,params:t.params}:{}}updateCountReadback(){let e=this.computeBuffers;if(!e||this.countReadbackPromise)return;let t=++this.computeUpdateSerial;this.countReadbackPromise=e.countReadback.readAsync(0,R).then(e=>{if(t<this.computeUpdateSerial)return;let i=new Uint32Array(e.buffer,e.byteOffset,2);this.renderSplatCount=Math.min(i[0],this.getSplatCount()),this.overflowSplatCount=i[1]}).catch(()=>{}).finally(()=>{this.countReadbackPromise=null})}updateDepthSortBuffers(e){let t=this.data,i=this.buffers;if(!t||!i)return;let s=new Float32Array(t.length),a=1/0,r=-1/0;for(let i=0;i<t.length;i++){let o=3*i,n=S(e.modelViewProjectionMatrix,[t.positions[o+0],t.positions[o+1],t.positions[o+2]]),l=e.modelViewProjectionMatrix?n[3]:-t.positions[3*i+2];s[i]=l,a=Math.min(a,l),r=Math.max(r,l)}for(let e=0;e<t.length;e++)this.keys[e]=function(e,t={}){let i=t.depthMin??0,s=Math.max((t.depthMax??1)-i,Number.EPSILON),a=Math.round(0xffffff*Math.min(Math.max((e-i)/s,0),1));return(((t.tileId??0)&255)<<24|0xffffff-a)>>>0}(s[e],{depthMin:a,depthMax:r});let o=new Int32Array(t.length),n=new Uint8Array(t.length),l=e.viewportSize?M(e.viewportSize[0],e.viewportSize[1]):M(1,1),u=new Uint32Array(l.tileCount),p=0;for(let i=0;i<t.length;i++){let s=8*i,a=3*i,r=3*i,c=t.opacities[i],d=[t.scales[a+0],t.scales[a+1],t.scales[a+2]],f=[t.positions[r+0],t.positions[r+1],t.positions[r+2]],h=4*i,g=function(e){let{position:t,scale:i,rotation:s}=e,a=x(e.modelViewProjectionMatrix,e.viewportSize,t),r=function(e,t){let[i,s,a,r]=function(e){let t=Math.hypot(e[0],e[1],e[2],e[3]);return!Number.isFinite(t)||t<=Number.EPSILON?[1,0,0,0]:[e[0]/t,e[1]/t,e[2]/t,e[3]/t]}(e),o=s*s,n=a*a,l=r*r,u=s*a,p=s*r,c=a*r,d=i*s,f=i*a,h=i*r;return[[(1-2*(n+l))*t[0],2*(u+h)*t[0],2*(p-f)*t[0]],[2*(u-h)*t[1],(1-2*(o+l))*t[1],2*(c+d)*t[1]],[2*(p+f)*t[2],2*(c-d)*t[2],(1-2*(o+n))*t[2]]]}(s,i),o=0,n=0,l=0;for(let i of r){let s=[t[0]+i[0],t[1]+i[1],t[2]+i[2]],r=x(e.modelViewProjectionMatrix,e.viewportSize,s),u=r[0]-a[0],p=r[1]-a[1];Number.isFinite(u)&&Number.isFinite(p)&&(o+=u*u,n+=u*p,l+=p*p)}let u=Math.max(e.kernel2DSize??0,0),p=u*u;return function(e,t){let i=Math.max(t??1/0,.001);if(e.maxAxisPixels<=i)return e;let s=i/e.maxAxisPixels;return{axis0:[e.axis0[0]*s,e.axis0[1]*s],axis1:[e.axis1[0]*s,e.axis1[1]*s],maxAxisPixels:i}}(function(e,t,i){if(!Number.isFinite(e)||!Number.isFinite(t)||!Number.isFinite(i))return{axis0:[.001,0],axis1:[0,.001],maxAxisPixels:.001};let s=e+i,a=e-i,r=Math.sqrt(Math.max(a*a*.25+t*t,0)),o=Math.max(.5*s+r,0),n=Math.max(.5*s-r,0),l=function(e,t,i,s){let a=t,r=s-e;Math.hypot(a,r)<=Number.EPSILON&&(a=s-i,r=t);let o=Math.hypot(a,r);return!Number.isFinite(o)||o<=Number.EPSILON?[1,0]:[a/o,r/o]}(e,t,i,o),u=[-l[1],l[0]],p=Math.max(Math.sqrt(o),.001),c=Math.max(Math.sqrt(n),.001);return{axis0:[l[0]*p,l[1]*p],axis1:[u[0]*c,u[1]*c],maxAxisPixels:Math.max(p,c)}}(o+p,n,l+p),e.maxScreenSpaceSplatSize)}({position:f,scale:d,rotation:[t.rotations[h+0],t.rotations[h+1],t.rotations[h+2],t.rotations[h+3]],modelViewProjectionMatrix:e.modelViewProjectionMatrix,viewportSize:e.viewportSize,kernel2DSize:this.props.kernel2DSize,maxScreenSpaceSplatSize:this.props.maxScreenSpaceSplatSize}),S=g.maxAxisPixels*this.props.gaussianSupportRadius*Math.max(e.radiusScale??1,0),y=Math.max(d[0],d[1],d[2])*this.props.gaussianSupportRadius,v=c>=this.props.alphaCutoff&&function(e,t,i,s,a){if(!e)return!0;let r=new m.i([t,i,s],Math.max(a,0));return"outside"!==e.computeVisibility(r)}(e.cullingVolume,f[0],f[1],f[2],y)&&S>=this.props.screenSizeCutoffPixels?1:0;if(this.projectedData[s+0]=g.axis0[0],this.projectedData[s+1]=g.axis0[1],this.projectedData[s+2]=g.axis1[0],this.projectedData[s+3]=g.axis1[1],this.projectedData[s+4]=c,this.projectedData[s+5]=v,this.projectedData[s+6]=g.maxAxisPixels,this.projectedData[s+7]=0,v){let t=function(e,t,i){let s=x(e.modelViewProjectionMatrix,e.viewportSize,i),a=Math.min(Math.max(Math.floor(s[0]/t.tileSizePixels),0),t.columns-1);return Math.min(Math.max(Math.floor(s[1]/t.tileSizePixels),0),t.rows-1)*t.columns+a}(e,l,f);o[i]=t,u[t]++,n[i]=1,p++}else o[i]=-1}this.sortedIndices=function(e){let t;if(0===e.visibleCount)return new Uint32Array(0);if("none"===e.sortMode){let t=new Uint32Array(e.visibleCount),i=0;for(let s=0;s<e.visibleFlags.length;s++)e.visibleFlags[s]&&(t[i++]=s);return t}if("tile"===e.sortMode)return function(e){let t=new Uint32Array(e.tileCounts.length+1);for(let i=0;i<e.tileCounts.length;i++)t[i+1]=t[i]+e.tileCounts[i];let i=t.slice(0,-1),s=new Uint32Array(e.visibleCount);for(let t=0;t<e.visibleFlags.length;t++)if(e.visibleFlags[t]){let a=e.tileIds[t];s[i[a]++]=t}for(let i=0;i<e.tileCounts.length;i++){let a=t[i],r=t[i+1];if(r-a>1){let t=Array.from(s.subarray(a,r));t.sort((t,i)=>e.depths[i]-e.depths[t]),s.set(t,a)}}return s}(e);let i=new Float32Array(e.visibleCount),s=new Uint32Array(e.visibleCount),a=0;for(let t=0;t<e.visibleFlags.length;t++)e.visibleFlags[t]&&(i[a]=e.depths[t],s[a]=t,a++);let r=((t=Array.from({length:i.length},(e,t)=>t)).sort((e,t)=>i[t]-i[e]),Uint32Array.from(t)),o=new Uint32Array(e.visibleCount);for(let e=0;e<r.length;e++)o[e]=s[r[e]];return o}({sortMode:this.props.sortMode,depths:s,tileIds:o,tileCounts:u,visibleFlags:n,visibleCount:p}),this.renderSplatCount=this.sortedIndices.length,this.sortedIndices.length>0&&i.indices.write(this.sortedIndices),i.keys.write(this.keys),i.projected.write(this.projectedData)}destroyBuffers(){let e=this.buffers;if(e){for(let t of Object.values(e))t.destroy();this.buffers=null}}destroyComputeBuffers(){let e=this.computeBuffers;if(e){for(let t of Object.values(e))t.destroy();this.computeBuffers=null,this.computeBufferSignature=""}}destroyComputeResources(){this.destroyComputeBuffers();let e=this.computePipelines;e&&(e.clear.destroy(),e.project.destroy(),e.scanTiles.destroy(),e.scatterTiles.destroy(),e.tileSort.destroy(),e.copySorted.destroy(),e.shader.destroy(),this.computePipelines=null)}}let k=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];function D(e,t,i,s){t.setBindings(i),e.setPipeline(t),e.dispatch(Math.max(Math.ceil(s),1))}function B(e,t){let i={};for(let s of t)i[s]=e[s];return i}let L=[255,255,255,255],F={id:"splat-layer",data:{type:"object",compare:!1,value:null},sizeUnits:"meters",radiusScale:{type:"number",min:0,value:1},radiusMinPixels:{type:"number",min:0,value:0},radiusMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},alphaScale:{type:"number",min:0,value:1},getColor:{type:"color",value:L},renderMode:"auto",sortMode:"global",alphaCutoff:{type:"number",min:0,max:1,value:1/255},screenSizeCutoffPixels:{type:"number",min:0,value:0},gaussianSupportRadius:{type:"number",min:0,value:3},kernel2DSize:{type:"number",min:0,value:.3},maxScreenSpaceSplatSize:{type:"number",min:1,value:1024}},U={name:"splat",source:"",vs:`\
layout(std140) uniform splatUniforms {
  highp int sizeUnits;
  float radiusScale;
  float radiusMinPixels;
  float radiusMaxPixels;
  float alphaScale;
  float screenSizeCutoffPixels;
  float gaussianSupportRadius;
} splat;
`,fs:"",uniformTypes:{sizeUnits:"i32",radiusScale:"f32",radiusMinPixels:"f32",radiusMaxPixels:"f32",alphaScale:"f32",screenSizeCutoffPixels:"f32",gaussianSupportRadius:"f32"}},G=`\
struct SplatUniforms {
  sizeUnits: i32,
  radiusScale: f32,
  radiusMinPixels: f32,
  radiusMaxPixels: f32,
  alphaScale: f32,
  screenSizeCutoffPixels: f32,
  gaussianSupportRadius: f32,
};

@group(0) @binding(auto)
var<uniform> splat: SplatUniforms;

@group(0) @binding(auto) var<storage, read> splatPositions: array<f32>;
@group(0) @binding(auto) var<storage, read> splatColors: array<u32>;
@group(0) @binding(auto) var<storage, read> splatIndices: array<u32>;
@group(0) @binding(auto) var<storage, read> splatProjected: array<vec4<f32>>;

struct FragmentInputs {
  @builtin(position) position: vec4<f32>,
  @location(0) gaussianCoord: vec2<f32>,
  @location(1) color: vec4<f32>,
};

@vertex
fn vertexMain(
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32
) -> FragmentInputs {
  let corner = array<vec2<f32>, 4>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(1.0, -1.0),
    vec2<f32>(-1.0, 1.0),
    vec2<f32>(1.0, 1.0)
  )[vertexIndex];
  let splatIndex = splatIndices[instanceIndex];
  let positionIndex = splatIndex * 3u;
  let projectedBase = splatIndex * 2u;
  let projectedAxes = splatProjected[projectedBase];
  let projectedMetadata = splatProjected[projectedBase + 1u];
  let splatPosition = vec3<f32>(
    splatPositions[positionIndex],
    splatPositions[positionIndex + 1u],
    splatPositions[positionIndex + 2u]
  );
  let supportScale = splat.gaussianSupportRadius * splat.radiusScale;
  let rawAxis0 = projectedAxes.xy * supportScale;
  let rawAxis1 = projectedAxes.zw * supportScale;
  let rawMaxAxisPixels = max(length(rawAxis0), length(rawAxis1));
  let clampedMaxAxisPixels = min(
    max(rawMaxAxisPixels, splat.radiusMinPixels),
    splat.radiusMaxPixels
  );
  let axisClampScale = clampedMaxAxisPixels / max(rawMaxAxisPixels, 0.000001);
  let axis0 = rawAxis0 * axisClampScale;
  let axis1 = rawAxis1 * axisClampScale;
  let sizeVisibility = select(
    0.0,
    1.0,
    rawMaxAxisPixels >= splat.screenSizeCutoffPixels
  );
  let visibleAlpha = projectedMetadata.x * layer.opacity * splat.alphaScale * projectedMetadata.y * sizeVisibility;
  let packedColor = splatColors[splatIndex];
  let color = vec4<f32>(
    f32(packedColor & 255u) / 255.0,
    f32((packedColor >> 8u) & 255u) / 255.0,
    f32((packedColor >> 16u) & 255u) / 255.0,
    visibleAlpha
  );
  var outputs: FragmentInputs;
  geometry.worldPosition = splatPosition;
  let gaussianCoord = corner * splat.gaussianSupportRadius;
  geometry.uv = gaussianCoord;

  var clipPosition = project_position_to_clipspace(
    splatPosition,
    vec3<f32>(0.0, 0.0, 0.0),
    vec3<f32>(0.0, 0.0, 0.0)
  );
  let pixelOffset = corner.x * axis0 + corner.y * axis1;
  let clipOffset = project_pixel_size_to_clipspace(pixelOffset);
  clipPosition = vec4<f32>(
    clipPosition.x + clipOffset.x,
    clipPosition.y + clipOffset.y,
    clipPosition.z,
    clipPosition.w
  );

  outputs.position = clipPosition;
  outputs.gaussianCoord = gaussianCoord;
  outputs.color = color;
  return outputs;
}

@fragment
fn fragmentMain(inputs: FragmentInputs) -> @location(0) vec4<f32> {
  let radiusSquared = dot(inputs.gaussianCoord, inputs.gaussianCoord);
  if (radiusSquared > splat.gaussianSupportRadius * splat.gaussianSupportRadius) {
    discard;
  }

  let gaussianAlpha = exp(-0.5 * radiusSquared);
  let color = vec4<f32>(inputs.color.rgb, min(inputs.color.a * gaussianAlpha, 0.18));
  if (color.a <= 0.00392156862) {
    discard;
  }

  return color;
}
`,V=`\
#version 300 es
#define SHADER_NAME splat-layer-vertex-shader

in vec3 positions;
in vec3 instancePositions;
in vec3 instancePositions64Low;
in float instanceRadii;
in vec4 instanceColors;
in vec3 instancePickingColors;

out vec2 unitPosition;
out vec4 vColor;

void main(void) {
  geometry.worldPosition = instancePositions;
  geometry.uv = positions.xy;
  geometry.pickingColor = instancePickingColors;
  unitPosition = positions.xy;

  float radiusPixels = clamp(
    project_size_to_pixel(instanceRadii * splat.radiusScale, splat.sizeUnits),
    splat.radiusMinPixels,
    splat.radiusMaxPixels
  );

  gl_Position = project_position_to_clipspace(
    instancePositions,
    instancePositions64Low,
    vec3(0.0),
    geometry.position
  );
  DECKGL_FILTER_GL_POSITION(gl_Position, geometry);

  vec3 offset = vec3(positions.xy * radiusPixels, 0.0);
  DECKGL_FILTER_SIZE(offset, geometry);
  gl_Position.xy += project_pixel_size_to_clipspace(offset.xy);

  vColor = vec4(instanceColors.rgb, instanceColors.a * layer.opacity * splat.alphaScale);
  DECKGL_FILTER_COLOR(vColor, geometry);
}
`,K=`\
#version 300 es
#define SHADER_NAME splat-layer-fragment-shader

precision highp float;

in vec2 unitPosition;
in vec4 vColor;

out vec4 fragColor;

void main(void) {
  geometry.uv = unitPosition;
  float radiusSquared = dot(unitPosition, unitPosition);
  if (radiusSquared > 1.0) {
    discard;
  }

  float gaussianAlpha = exp(-6.0 * radiusSquared);
  fragColor = vec4(vColor.rgb, vColor.a * gaussianAlpha);
  if (fragColor.a <= 0.00392156862) {
    discard;
  }

  DECKGL_FILTER_COLOR(fragColor, geometry);
}
`,Y=[];class N extends s.A{static layerName="SplatLayer";static defaultProps=F;initializeState(){this.setState({arrowTableBatches:[],streamEngines:[],streamId:0,streamError:null,streamingData:null,engineDataVersion:0})}updateState(e){if(super.updateState(e),$(this.props.data)){let t=this.getOrCreateSplatEngine();if(t.setProps(this.getSplatEngineProps()),e.changeFlags.dataChanged){this.destroyStreamEngines();let e=(this.state.streamId||0)+1;this.setState({arrowTableBatches:[],streamId:e,streamError:null,streamingData:this.props.data}),t.setData(this.props.data,this.props.getColor||L)}return}if(this.destroyStreamEngines(),!this.props.data)return void this.destroySplatEngine();let t=this.props.data,i=this.props.getColor||L,s=this.getOrCreateSplatEngine();s.setProps(this.getSplatEngineProps()),(e.changeFlags.dataChanged||this.state.engineTable!==t||this.state.engineFallbackColor!==i||e.changeFlags.propsChanged)&&(s.setData(t,i),this.setState({engineTable:t,engineFallbackColor:i}))}finalizeState(e){super.finalizeState(e),this.destroySplatEngine(),this.destroyStreamEngines()}renderLayers(){if(!this.props.data)return null;if($(this.props.data)){let{streamError:e,splatEngine:t}=this.state;if(e)throw e;return t&&t.getSplatCount()>0?this.renderSplatPrimitiveLayer(null,"splats",t):null}let e=this.props.data;return this.renderSplatPrimitiveLayer(e,"splats",this.state?.splatEngine||null)}renderSplatPrimitiveLayer(e,t,i){let s=i?"webgpu"===this.context.device.type?{length:i.getSplatCount(),attributes:{}}:i.getWebGLAttributes():function(e,t=L,i=3){let s=v(e,t,i);return{length:s.length,attributes:{getPosition:{value:s.positions,size:3},getRadius:{value:s.radii,size:1},getColor:{value:s.colors,size:4,type:"unorm8"}}}}(e,this.props.getColor,this.props.gaussianSupportRadius);return new q({...this.getSubLayerProps({id:t}),data:s,sizeUnits:this.props.sizeUnits,radiusScale:this.props.radiusScale,radiusMinPixels:this.props.radiusMinPixels,radiusMaxPixels:this.props.radiusMaxPixels,alphaScale:this.props.alphaScale,screenSizeCutoffPixels:this.props.screenSizeCutoffPixels,gaussianSupportRadius:this.props.gaussianSupportRadius,kernel2DSize:this.props.kernel2DSize,maxScreenSpaceSplatSize:this.props.maxScreenSpaceSplatSize,splatEngine:i})}shouldUseGpuEngine(){let e=this.props.renderMode||"auto",t=this.context?.device;if("cpu"===e)return!1;if(t?.type==="webgpu")return!0;if("gpu"===e)throw Error('SplatLayer renderMode "gpu" requires a WebGPU device.');return!1}getOrCreateSplatEngine(){this.shouldUseGpuEngine();let e=this.state.splatEngine;return e||(e=new j(this.context.device,this.getSplatEngineProps()),this.setState({splatEngine:e})),e}getSplatEngineProps(){return{sortMode:this.props.sortMode||"global",alphaCutoff:this.props.alphaCutoff??1/255,screenSizeCutoffPixels:this.props.screenSizeCutoffPixels??0,gaussianSupportRadius:this.props.gaussianSupportRadius??3,kernel2DSize:this.props.kernel2DSize??.3,maxScreenSpaceSplatSize:this.props.maxScreenSpaceSplatSize??1024,onDataUpdate:()=>this.setState({engineDataVersion:(this.state.engineDataVersion||0)+1}),onDataError:e=>this.setState({streamError:e})}}destroySplatEngine(){this.state.splatEngine?.destroy(),this.setState({splatEngine:void 0,engineTable:void 0,engineFallbackColor:void 0})}destroyStreamEngines(){this.destroyStreamEngineResources(),this.setState({arrowTableBatches:[],streamEngines:[],streamEngineFallbackColor:void 0,streamError:null,streamingData:null,engineDataVersion:0})}destroyStreamEngineResources(){for(let e of this.state.streamEngines||[])e?.destroy();this.setState({streamEngines:[],streamEngineFallbackColor:void 0})}}class q extends a.A{static layerName="SplatPrimitiveLayer";static defaultProps={sizeUnits:"meters",radiusScale:{type:"number",min:0,value:1},radiusMinPixels:{type:"number",min:0,value:0},radiusMaxPixels:{type:"number",min:0,value:Number.MAX_SAFE_INTEGER},alphaScale:{type:"number",min:0,value:1},screenSizeCutoffPixels:{type:"number",min:0,value:0},gaussianSupportRadius:{type:"number",min:0,value:3},kernel2DSize:{type:"number",min:0,value:.3},maxScreenSpaceSplatSize:{type:"number",min:1,value:1024},splatEngine:null};state={};getShaders(){return"webgpu"===this.context.device.type?super.getShaders({source:G,modules:[r.A,U]}):super.getShaders({vs:V,fs:K,modules:[r.A,o.A,n.Ay,U]})}initializeState(){"webgpu"!==this.context.device.type&&this.getAttributeManager().addInstanced({instancePositions:{size:3,type:"float64",fp64:this.use64bitPositions(),accessor:"getPosition"},instanceRadii:{size:1,accessor:"getRadius",defaultValue:1},instanceColors:{size:this.props.colorFormat.length,type:"unorm8",accessor:"getColor",defaultValue:L}})}updateState(e){super.updateState(e),(!this.state.model||e.changeFlags.extensionsChanged)&&(this.state.model?.destroy(),this.state.model=this._getModel(),this.getAttributeManager().invalidateAll())}draw(e={}){if("webgpu"===this.context.device.type&&e.shaderModuleProps?.picking?.isActive)return;let{sizeUnits:t,radiusScale:i,radiusMinPixels:s,radiusMaxPixels:a,alphaScale:r,screenSizeCutoffPixels:o,gaussianSupportRadius:n}=this.props,u={sizeUnits:l.p5[t],radiusScale:i,radiusMinPixels:s,radiusMaxPixels:a,alphaScale:r,screenSizeCutoffPixels:o,gaussianSupportRadius:n},p=this.state.model;if(p){var f,h;if(this.props.splatEngine?.update((f=this.context.viewport,h=this.props.radiusScale,f?{modelViewProjectionMatrix:f.viewProjectionMatrix,viewportSize:[f.width||1,f.height||1],cullingVolume:function(e){if("function"!=typeof e.getFrustumPlanes)return;let t=Object.values(e.getFrustumPlanes()).map(({normal:e,distance:t})=>new c.Z(e.clone().negate(),t));return new d.R(t)}(f),radiusScale:h}:{radiusScale:h})),"webgpu"===this.context.device.type){let e=this.props.splatEngine;if(!e)return;p.setBindings(e.getRenderBindings()),p.setInstanceCount(e.getRenderSplatCount()),p.setVertexCount(4)}p.shaderInputs.setProps({splat:u}),p.draw(this.context.renderPass,this.getModelDrawOptions(p,e))}}_setModelAttributes(e,t,i=!1){super._setModelAttributes(e,t,"webgpu"!==this.context.device.type&&i)}_getModel(){let e="webgpu"===this.context.device.type?Y:this.getAttributeManager().getBufferLayouts();return new u.K(this.context.device,{...this.getShaders(),id:this.props.id,bufferLayout:e,geometry:"webgpu"===this.context.device.type?null:new p.V2({topology:"triangle-strip",attributes:{positions:{size:3,value:new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0])}}}),topology:"triangle-strip",vertexCount:4,instanceCount:this.props.splatEngine?.getRenderSplatCount()??0,isInstanced:!0})}}function $(e){return!!(e&&"function"==typeof e[Symbol.asyncIterator])}}}]);
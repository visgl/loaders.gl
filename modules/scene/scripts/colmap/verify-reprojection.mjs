// loaders.gl
// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: Copyright (c) vis.gl contributors

import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {COLMAP_INVALID_POINT3D_ID, parseCOLMAPSparseModel} from '@loaders.gl/scene/colmap/bundled';

// Usage: node modules/scene/scripts/colmap/verify-reprojection.mjs <undistorted sparse model directory>
const directory = process.argv[2];
assert(directory, 'Pass the directory containing cameras.bin, images.bin and points3D.bin');
async function readComponent(name) {
  const bytes = await readFile(join(directory, name));
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}
const [cameras, images, points3D] = await Promise.all(['cameras.bin','images.bin','points3D.bin'].map(readComponent));
const model = parseCOLMAPSparseModel({cameras, images, points3D});
const views = new Map();
let observationCount = 0;
for (const image of model.images.values()) {
  const camera = model.cameras.get(image.cameraId);
  assert(camera);
  const [w,x,y,z] = image.quaternion;
  const rotation = [
    [1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
    [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
    [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]
  ];
  const [first,second,third,fourth] = camera.parameters;
  assert(['PINHOLE','SIMPLE_PINHOLE'].includes(camera.model), 'Verification expects undistorted pinhole images');
  const intrinsics = camera.model === 'PINHOLE' ? [first,second,third,fourth] : [first,first,second,third];
  views.set(image.id, {image, rotation, intrinsics, visited:new Uint8Array(image.point3DIds.length)});
  for (const id of image.point3DIds) if (id !== COLMAP_INVALID_POINT3D_ID) observationCount++;
}
const residuals = [];
let sumSquares = 0;
for (const point of model.points3D.values()) {
  for (let index = 0; index < point.track.length; index += 2) {
    const view = views.get(point.track[index]);
    assert(view, 'Track references missing image');
    const {image,rotation,intrinsics,visited} = view;
    const observation = point.track[index+1];
    assert.equal(image.point3DIds[observation],point.id,'Track and observation IDs disagree');
    assert.equal(visited[observation],0,'Duplicate track observation');
    visited[observation] = 1;
    const [horizontal,vertical,depth] = rotation.map((row,axis) =>
      row.reduce((sum,value,component)=>sum + value*point.position[component],image.translation[axis]));
    assert(depth > 0, 'Tracked point behind camera');
    const [fx,fy,cx,cy] = intrinsics;
    const residual = Math.hypot(fx*horizontal/depth+cx-image.imagePoints[observation*2],
      fy*vertical/depth+cy-image.imagePoints[observation*2+1]);
    assert(Number.isFinite(residual));
    residuals.push(residual);
    sumSquares += residual ** 2;
  }
}
assert.equal(residuals.length, observationCount,'Some registered observations have no point track');
assert(observationCount > 0);
residuals.sort((a,b)=>a-b);
const percentile = fraction => residuals[Math.ceil(fraction*residuals.length)-1];
console.log(JSON.stringify({cameras:model.cameras.size,images:model.images.size,points:model.points3D.size,
  observations:observationCount,medianPixels:percentile(0.5),rmsPixels:Math.sqrt(sumSquares/observationCount),
  p95Pixels:percentile(0.95),maxPixels:residuals.at(-1)},null,2));

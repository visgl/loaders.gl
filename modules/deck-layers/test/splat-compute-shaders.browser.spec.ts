// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {SPLAT_COMPUTE_SHADER} from '../src/splat/splat-compute-shaders';

test('getCovarianceAxes keeps the major axis of a near-diagonal covariance in WGSL', async ({
  skip
}) => {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) {
    skip('WebGPU is unavailable');
    return;
  }

  const caseCount = 4096;
  const covariances = new Float32Array(caseCount * 4);
  for (let index = 0; index < caseCount; index++) {
    const major = 8 + ((index * 7919) % 1000) / 10;
    const minor = major * (0.05 + (((index * 104729) % 997) / 997) * 0.9);
    const isMajorX = index % 2 === 0;
    covariances.set([isMajorX ? major : minor, 0, isMajorX ? minor : major, 0], index * 4);
  }

  const device = await adapter.requestDevice();
  try {
    const module = device.createShaderModule({
      code: `${SPLAT_COMPUTE_SHADER}
@group(0) @binding(16) var<storage, read> testCovariances: array<vec4<f32>>;
@group(0) @binding(17) var<storage, read_write> testAxes: array<vec4<f32>>;

@compute @workgroup_size(64)
fn testCovarianceAxes(@builtin(global_invocation_id) globalId: vec3<u32>) {
  let covariance = testCovariances[globalId.x];
  testAxes[globalId.x] = getCovarianceAxes(covariance.x, covariance.y, covariance.z);
}`
    });
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: {module, entryPoint: 'testCovarianceAxes'}
    });
    const {byteLength} = covariances;
    const input = device.createBuffer({
      size: byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
    });
    const output = device.createBuffer({
      size: byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC
    });
    const readback = device.createBuffer({
      size: byteLength,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
    });
    device.queue.writeBuffer(input, 0, covariances);
    const commandEncoder = device.createCommandEncoder();
    const pass = commandEncoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          {binding: 16, resource: {buffer: input}},
          {binding: 17, resource: {buffer: output}}
        ]
      })
    );
    pass.dispatchWorkgroups(caseCount / 64);
    pass.end();
    commandEncoder.copyBufferToBuffer(output, 0, readback, 0, byteLength);
    device.queue.submit([commandEncoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const axes = new Float32Array(readback.getMappedRange());

    const failures: string[] = [];
    for (let index = 0; index < caseCount; index++) {
      const [covariance00, , covariance11] = covariances.subarray(index * 4);
      const [axis0X, axis0Y, axis1X, axis1Y] = axes.subarray(index * 4);
      const error = Math.max(
        Math.abs((axis0X ** 2 + axis1X ** 2) / covariance00 - 1),
        Math.abs((axis0Y ** 2 + axis1Y ** 2) / covariance11 - 1)
      );
      // The negated form also rejects NaN.
      if (!(error < 1e-3)) {
        failures.push(`(${covariance00}, ${covariance11}): axis0 (${axis0X}, ${axis0Y})`);
      }
    }
    expect(failures.slice(0, 5), `${failures.length} of ${caseCount} axes are wrong`).toEqual([]);
  } finally {
    device.destroy();
  }
});

// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test, vi} from 'vitest';
import {load, parse} from '@loaders.gl/core';
import {GLTFLoader} from '@loaders.gl/scene/gltf';
import {createGLBV3} from './test-utils/create-glb-v3';

test('GLTFLoader starts URI and embedded image work while the GLB response is still downloading', async () => {
  const canvas = new OffscreenCanvas(1, 1);
  canvas.getContext('2d')!.fillRect(0, 0, 1, 1);
  const png = await canvas.convertToBlob({type: 'image/png'});
  const imageBytes = new Uint8Array(await png.arrayBuffer());
  const binaryLength = Math.ceil(imageBytes.byteLength / 4) * 4 + 128;
  const manifest = {
    asset: {version: '2.0'},
    buffers: [{byteLength: binaryLength}],
    bufferViews: [{buffer: 0, byteLength: imageBytes.byteLength}],
    images: [{uri: 'texture.png'}, {bufferView: 0, mimeType: 'image/png'}],
    textures: [{source: 0}, {source: 1}]
  };
  const json = new TextEncoder().encode(JSON.stringify(manifest));
  const jsonLength = Math.ceil(json.byteLength / 4) * 4;
  const prefix = new Uint8Array(20 + jsonLength);
  const header = new DataView(prefix.buffer);
  header.setUint32(0, 0x46546c67, true);
  header.setUint32(4, 2, true);
  header.setUint32(8, prefix.byteLength + 8 + binaryLength, true);
  header.setUint32(12, jsonLength, true);
  header.setUint32(16, 0x4e4f534a, true);
  prefix.fill(0x20, 20);
  prefix.set(json, 20);

  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({
    start(streamController) {
      controller = streamController;
    }
  });
  let resolveExternal!: (response: Response) => void;
  const external = new Promise<Response>(resolve => {
    resolveExternal = resolve;
  });
  let notifyExternalStarted!: () => void;
  const externalStarted = new Promise<void>(resolve => {
    notifyExternalStarted = resolve;
  });
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith('model.glb')) {
      return new Response(body, {headers: {'content-type': 'model/gltf-binary'}});
    }
    notifyExternalStarted();
    return await external;
  });
  const createImage = vi.spyOn(globalThis, 'createImageBitmap');
  const loading = load('https://example.invalid/model.glb', GLTFLoader, {
    core: {fetch},
    gltf: {streamGLB: true},
    image: {type: 'imagebitmap'}
  });
  void loading.catch(() => {});

  try {
    controller.enqueue(prefix.subarray(0, 3));
    controller.enqueue(prefix.subarray(3));
    await Promise.race([externalStarted, loading]);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][0]).toBe('https://example.invalid/texture.png');
    expect(createImage).not.toHaveBeenCalled();

    const firstBIN = new Uint8Array(8 + imageBytes.byteLength);
    const binaryHeader = new DataView(firstBIN.buffer);
    binaryHeader.setUint32(0, binaryLength, true);
    binaryHeader.setUint32(4, 0x004e4942, true);
    firstBIN.set(imageBytes, 8);
    controller.enqueue(firstBIN);
    await vi.waitFor(() => expect(createImage).toHaveBeenCalledOnce());

    resolveExternal(new Response(png, {headers: {'content-type': 'image/png'}}));
    controller.enqueue(new Uint8Array(binaryLength - imageBytes.byteLength));
    controller.close();
    const gltf = await loading;
    expect(gltf.images).toHaveLength(2);
    expect(gltf.buffers[0].byteLength).toBe(binaryLength);
    const embedded = gltf.images?.[1] as ImageBitmap;
    expect(embedded?.width).toBe(1);
    expect(embedded?.height).toBe(1);
    expect(embedded).toBe(await createImage.mock.results[0].value);
    expect(createImage).toHaveBeenCalledTimes(2);
    for (const call of createImage.mock.calls) {
      expect(call.at(-1)).toMatchObject({premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
    }
  } finally {
    createImage.mockRestore();
  }
});

test('GLTFLoader decodes GLB v3 images on both sides of the manifest before EOF', async () => {
  const canvas = new OffscreenCanvas(2, 1);
  canvas.getContext('2d')!.fillRect(0, 0, 2, 1);
  const blob = await canvas.convertToBlob({type: 'image/png'});
  const image = new Uint8Array(await blob.arrayBuffer());
  const manifest = {
    asset: {version: '2.0'},
    buffers: [0, 2].map(chunk => ({chunk, byteLength: image.length})),
    bufferViews: [0, 1].map(buffer => ({buffer, byteLength: image.length})),
    images: [0, 1].map(bufferView => ({bufferView, mimeType: 'image/png'})),
    textures: [{source: 0}, {source: 1}]
  };
  const bytes = new Uint8Array(
    createGLBV3(manifest, [image, new Uint8Array(1)], [{type: 0x004e4942, data: image}])
  );
  const {readable, writable} = new TransformStream<Uint8Array>();
  const writer = writable.getWriter();
  const decode = vi.spyOn(globalThis, 'createImageBitmap');
  try {
    const loading = parse(new Response(readable), GLTFLoader, {
      gltf: {streamGLB: true, maxTextureDimension: 1}
    });
    void loading.catch(() => {});
    await writer.write(bytes.subarray(0, 5));
    await writer.write(bytes.subarray(5, -1));
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(2));
    await writer.write(bytes.subarray(-1));
    await writer.close();
    const result = await loading;
    const bitmaps = await Promise.all(decode.mock.results.map(call => call.value));
    expect(result.images).toHaveLength(2);
    bitmaps.forEach((bitmap, index) => {
      expect(result.images?.[index]).toBe(bitmap);
      expect([bitmap.width, bitmap.height]).toEqual([1, 1]);
      bitmap.close();
    });
    expect(decode).toHaveBeenCalledTimes(2);
  } finally {
    await writer.abort().catch(() => {});
    decode.mockRestore();
  }
});

test('GLTFLoader falls back to normal parsing for a JSON response', async () => {
  const manifest = {asset: {version: '2.0'}};
  const response = new Response(JSON.stringify(manifest), {
    headers: {'content-type': 'model/gltf+json'}
  });
  const gltf = await parse(response, GLTFLoader, {gltf: {streamGLB: true}});
  expect(gltf.json).toEqual(manifest);
});

test.each([
  {
    resource: 'geometry.bin',
    manifest: {asset: {version: '2.0'}, buffers: [{uri: 'geometry.bin', byteLength: 4}]}
  },
  {
    resource: 'texture.png',
    manifest: {asset: {version: '2.0'}, images: [{uri: 'texture.png'}], textures: [{source: 0}]}
  },
  {
    resource: 'child-texture.png',
    manifest: {
      asset: {version: '2.1'},
      files: [{uri: 'child.gltf', mimeType: 'model/gltf+json'}],
      externalAssets: [{file: 0}],
      nodes: [{externalAsset: 0}]
    },
    child: {
      asset: {version: '2.0'},
      images: [{uri: 'child-texture.png'}],
      textures: [{source: 0}]
    }
  }
])('GLTFLoader aborts the pending $resource subload', async ({resource, manifest, child}) => {
  let reportPending!: (signal: AbortSignal) => void;
  const subload = new Promise<AbortSignal>(resolve => {
    reportPending = resolve;
  });
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('model.gltf') || url.endsWith('child.gltf')) {
      return new Response(JSON.stringify(url.endsWith('model.gltf') ? manifest : child), {
        headers: {'content-type': 'model/gltf+json'}
      });
    }
    expect(url).toBe(`https://example.invalid/${resource}`);
    const signal = init?.signal!;
    expect(signal).toBeInstanceOf(AbortSignal);
    const blocked = new Promise<Response>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), {once: true});
    });
    reportPending(signal);
    return await blocked;
  });
  const controller = new AbortController();
  const pending = load('https://example.invalid/model.gltf', GLTFLoader, {
    core: {fetch},
    gltf: {loadExternalAssets: Boolean(child)},
    signal: controller.signal
  });
  void pending.catch(() => {});

  const signal = await subload;
  const reason = new Error('glTF example switched');
  controller.abort(reason);
  await expect(pending).rejects.toBe(reason);
  expect(signal.reason).toBe(reason);
});

test('GLTFLoader starts referenced URI images before external buffers finish', async () => {
  const manifest = {
    asset: {version: '2.0'},
    buffers: [{uri: 'mesh.bin', byteLength: 1}],
    images: [{uri: 'texture.png'}, {uri: 'unused.png'}],
    textures: [{source: 0}]
  };
  const canvas = new OffscreenCanvas(1, 1);
  canvas.getContext('2d')!.fillRect(0, 0, 1, 1);
  const png = await canvas.convertToBlob({type: 'image/png'});
  let finishBuffer!: (response: Response) => void;
  const buffer = new Promise<Response>(resolve => {
    finishBuffer = resolve;
  });
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith('.gltf')) return new Response(JSON.stringify(manifest));
    if (url.endsWith('.bin')) return await buffer;
    return new Response(png);
  });
  const loading = load('https://example.invalid/model.gltf', GLTFLoader, {core: {fetch}});
  try {
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    expect(fetch.mock.calls.map(([url]) => url)).toContain('https://example.invalid/texture.png');
  } finally {
    finishBuffer(new Response(new Uint8Array(1)));
    const result = await loading;
    expect(result.images?.[0]).toBeTruthy();
  }
});

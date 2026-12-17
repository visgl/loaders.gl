// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {afterAll, beforeAll, expect, test} from 'vitest';
import {mkdtemp, mkdir, writeFile, readFile, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {parse} from '@loaders.gl/core';
import {
  encodeMeshTile,
  convertFeatureAttributesToArrowBatches
} from '@loaders.gl/tile-converter/v5/adapters';
import {GLTFLoader} from '@loaders.gl/scene/gltf';
import {GLTFScenegraph, getGLTFAccessorValue} from '@loaders.gl/scene/api';
import {GLTFWriter} from '@loaders.gl/scene/gltf/bundled';
import {BlobFile} from '@loaders.gl/core/loader-utils';
import {parse3DTilesArchive} from '@loaders.gl/tiles-3d/api';
import {Tile3DWriter, Tiles3DArchiveWriter} from '@loaders.gl/tiles-3d/3d-tiles/bundled';
import {I3SContentLoader} from '@loaders.gl/tiles-3d/i3s';
import {parseSLPKArchive} from '@loaders.gl/tiles-3d/api';
import {
  convertNodeTileset,
  writeNodeTileConversionOutput
} from '../apps/tile-converter/src/v5/node-conversion';
import {runTileConverterCLI} from '../apps/tile-converter/src/v5/node-cli';

let directory: string;
let rootPath: string;
let archivePath: string;
let externalArchivePath: string;
const identifier = 'tile-root-content-0/tile-root-content-0';
const root = {
  asset: {version: '1.1'},
  root: {
    geometricError: 4,
    boundingVolume: {region: [-0.001, -0.001, 0.001, 0.001, 0, 200]},
    transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 6378137, 0, 0, 1],
    content: {uri: 'nested/tileset.json'}
  }
};
const nested = {
  asset: {version: '1.1', gltfUpAxis: 'Z'},
  root: {geometricError: 0, boundingVolume: {sphere: [0, 0, 0, 10]}, content: {uri: 'triangle.glb'}}
};
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'tile-node-conversion-'));
  rootPath = join(directory, 'input', 'tileset.json');
  archivePath = join(directory, 'input.3tz');
  await mkdir(join(directory, 'input', 'nested'), {recursive: true});
  const scene = new GLTFScenegraph({json: {asset: {version: '2.0'}}});
  const mesh = scene.addMesh({
    attributes: {POSITION: {value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), size: 3}},
    indices: new Uint16Array([0, 1, 2])
  });
  scene.setDefaultScene(scene.addScene({nodeIndices: [scene.addNode({meshIndex: mesh})]}));
  scene.createBinaryChunk();
  const triangle = GLTFWriter.encodeSync!(scene.gltf);
  const files = {
    'tileset.json': new TextEncoder().encode(JSON.stringify(root)).buffer,
    'nested/tileset.json': new TextEncoder().encode(JSON.stringify(nested)).buffer,
    'nested/triangle.glb': triangle
  };
  const hierarchy = {
    asset: {version: '1.1', gltfUpAxis: 'Z'},
    extensions: {
      EXT_geospatial_crs: {
        format: 'wkid',
        extensions: {EXT_geospatial_crs_wkid: {authority: 'EPSG', wkid: 4978}}
      }
    },
    geometricError: 4,
    root: {
      geometricError: 4,
      refine: 'REPLACE',
      boundingVolume: {sphere: [0, 0, 0, 10]},
      transform: root.root.transform,
      content: {uri: 'nested/triangle.glb'},
      children: [
        {
          geometricError: 0,
          boundingVolume: {sphere: [0, 0, 0, 1]},
          content: {uri: 'nested/triangle.glb'}
        }
      ]
    }
  };
  await writeFile(join(directory, 'input', 'hierarchy.json'), JSON.stringify(hierarchy));
  for (const [path, bytes] of Object.entries(files))
    await writeFile(join(directory, 'input', path), new Uint8Array(bytes));
  await writeFile(archivePath, new Uint8Array(await Tiles3DArchiveWriter.encode!(files)));
  const external = {
    ...root,
    root: {...root.root, refine: 'REPLACE', content: {uri: 'nested/hierarchy.json'}}
  };
  const nestedHierarchy = {...nested, root: {...nested.root, refine: 'ADD'}};
  await writeFile(join(directory, 'input', 'external-hierarchy.json'), JSON.stringify(external));
  await writeFile(
    join(directory, 'input', 'nested', 'hierarchy.json'),
    JSON.stringify(nestedHierarchy)
  );
  externalArchivePath = join(directory, 'external-input.3tz');
  await writeFile(
    externalArchivePath,
    new Uint8Array(
      await Tiles3DArchiveWriter.encode!({
        'tileset.json': new TextEncoder().encode(JSON.stringify(external)).buffer,
        'nested/hierarchy.json': new TextEncoder().encode(JSON.stringify(nestedHierarchy)).buffer,
        'nested/triangle.glb': triangle
      })
    )
  );
});
afterAll(async () => rm(directory, {recursive: true, force: true}));

test.each([
  '3d-tiles',
  '3tz',
  'slpk'
] as const)('Node conversion writes bounded %s output through the shared mesh profile', async outputFormat => {
  const output = join(directory, `converted-${outputFormat}`);
  const report = await convertNodeTileset({
    input: outputFormat === '3tz' ? archivePath : rootPath,
    format: outputFormat === '3tz' ? '3tz' : '3d-tiles',
    resourceIds: [identifier],
    outputFormat,
    profile: outputFormat === '3tz',
    output
  });
  expect(report.state).toBe('completed');
  expect(report.outputResources).toBe(1);
  if (outputFormat === '3tz') {
    expect(report.timings!.setupMilliseconds).toBeGreaterThanOrEqual(0);
    expect(report.timings!.outputMilliseconds).toBeGreaterThanOrEqual(0);
    expect(report.timings!.totalMilliseconds).toBeGreaterThanOrEqual(
      report.timings!.setupMilliseconds! + report.timings!.outputMilliseconds!
    );
  } else expect(report.timings).toBeUndefined();
  if (outputFormat === '3d-tiles') {
    const tileset = JSON.parse(await readFile(join(output, 'tileset.json'), 'utf8'));
    expect(tileset.root.children[0].content.uri).toBe('meshes/0.glb');
    expect(tileset.root.children[0].geometricError).toBeCloseTo(4.01);
    const bytes = await readFile(join(output, 'meshes/0.glb'));
    expect(new TextDecoder().decode(bytes.subarray(0, 4))).toBe('glTF');
  } else {
    const file = new BlobFile(new Blob([new Uint8Array(await readFile(output))]));
    const archive =
      outputFormat === '3tz' ? await parse3DTilesArchive(file) : await parseSLPKArchive(file);
    try {
      const metadata = await archive.getFile(
        outputFormat === '3tz' ? 'tileset.json' : '3dSceneLayer.json'
      );
      expect(JSON.parse(new TextDecoder().decode(metadata))).toBeTypeOf('object');
    } finally {
      await archive.close();
    }
  }
});

test('CLI inspect exposes nested selections and validate qualifies an archive without writing', async () => {
  const stdout: string[] = [];
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(['inspect', rootPath], {
      stdout: text => stdout.push(text),
      stderr: text => stderr.push(text)
    })
  ).toBe(0);
  expect(JSON.parse(stdout.pop()!).resources[0].resourceId).toBe(identifier);
  const before = await readdir(directory);
  expect(
    await runTileConverterCLI(
      [
        'validate',
        archivePath,
        '--input-format',
        '3tz',
        '--resource',
        identifier,
        '--output-format',
        'slpk',
        '--profile'
      ],
      {stdout: text => stdout.push(text), stderr: text => stderr.push(text)}
    )
  ).toBe(0);
  expect(stderr).toEqual([]);
  expect(JSON.parse(stdout.pop()!)).toMatchObject({
    operation: 'validate',
    report: {
      state: 'completed',
      outputResources: 1,
      timings: {totalMilliseconds: expect.any(Number), outputMilliseconds: expect.any(Number)}
    }
  });
  expect(await readdir(directory)).toEqual(before);
});

test('installed CLI converts and installed ESM/CJS Node entrypoints expose the API', async () => {
  const output = join(directory, 'installed.3tz');
  const staging = join(directory, 'installed-staging');
  await mkdir(staging);
  const result = execFileSync(
    process.execPath,
    [
      'apps/tile-converter/bin/converter-v5.js',
      'convert',
      rootPath,
      '--resource',
      identifier,
      '--output',
      output
    ],
    {encoding: 'utf8', env: {...process.env, TMPDIR: staging, TEMP: staging, TMP: staging}}
  );
  expect(JSON.parse(result)).toMatchObject({
    operation: 'convert',
    output,
    report: {outputResources: 1}
  });
  expect(await readdir(staging)).toEqual([]);
  const entrypoints = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import {createRequire} from 'node:module';
    const require = createRequire(import.meta.url);
    const esm = await import('@loaders.gl/tile-converter/v5/node');
    assert.equal(typeof esm.convertNodeTileset, 'function');
    assert.equal(typeof require('@loaders.gl/tile-converter/v5/node').convertNodeTileset, 'function');
    console.log('Node entrypoints ready');
  `
    ],
    {encoding: 'utf8'}
  );
  expect(entrypoints.trim()).toBe('Node entrypoints ready');
});

test('writer confines paths and preserves preexisting destinations', async () => {
  const signal = new AbortController().signal;
  const files = [{resourceId: 'tileset.json', blob: new Blob(['{}'])}];
  const output = join(directory, 'existing-output');
  await mkdir(output);
  await writeFile(join(output, 'sentinel'), 'preserved');
  await expect(
    writeNodeTileConversionOutput(files, output, '3d-tiles', 4096, signal)
  ).rejects.toMatchObject({code: 'EEXIST'});
  expect(await readFile(join(output, 'sentinel'), 'utf8')).toBe('preserved');
  const archive = join(directory, 'existing.3tz');
  await writeFile(archive, 'preserved');
  await expect(
    writeNodeTileConversionOutput(files, archive, '3tz', 4096, signal)
  ).rejects.toMatchObject({code: 'EEXIST'});
  expect(await readFile(archive, 'utf8')).toBe('preserved');
  for (const resourceId of [
    '../escape',
    '/absolute',
    'a/../escape',
    'a\\escape',
    'C:escape',
    'a//escape'
  ])
    await expect(
      writeNodeTileConversionOutput(
        [{resourceId, blob: new Blob(['a'])}],
        join(directory, 'invalid'),
        '3d-tiles',
        4096,
        signal
      )
    ).rejects.toMatchObject({code: 'INVALID_NODE_OUTPUT'});
  await expect(
    writeNodeTileConversionOutput(
      [...files, ...files],
      join(directory, 'duplicate'),
      '3d-tiles',
      4096,
      signal
    )
  ).rejects.toMatchObject({code: 'INVALID_NODE_OUTPUT'});
});

test('output limits, packaging failures and cancellation discard partial destinations', async () => {
  const files = [{resourceId: 'tileset.json', blob: new Blob(['{}'])}];
  const before = await readdir(directory);
  const signal = new AbortController().signal;
  await expect(
    writeNodeTileConversionOutput(files, join(directory, 'too-small.3tz'), '3tz', 2, signal)
  ).rejects.toThrow();
  await expect(
    writeNodeTileConversionOutput(files, join(directory, 'too-small'), '3d-tiles', 1, signal)
  ).rejects.toMatchObject({code: 'OUTPUT_BYTES_LIMIT_EXCEEDED'});
  const controller = new AbortController();
  controller.abort(new Error('Canceled output'));
  await expect(
    writeNodeTileConversionOutput(
      files,
      join(directory, 'canceled'),
      '3d-tiles',
      4096,
      controller.signal
    )
  ).rejects.toThrow('Canceled output');
  const conflicting = [
    {resourceId: 'a', blob: new Blob(['first'])},
    {resourceId: 'a/child', blob: new Blob(['second'])}
  ];
  await expect(
    writeNodeTileConversionOutput(
      conflicting,
      join(directory, 'failed-directory'),
      '3d-tiles',
      4096,
      signal
    )
  ).rejects.toThrow();
  expect(await readdir(directory)).toEqual(before);
});

test.each(
  [
    ['convert', 'input', '--resource', 'id'],
    ['validate', 'input', '--resource', 'id', '--output', 'destination'],
    ['validate', 'input', '--resource', 'id', '--output-format', 'copc'],
    ['inspect', 'input', '--output', 'destination'],
    ['inspect', 'input', '--resource', 'id'],
    ['inspect', 'input', '--max-documents', '0']
  ].map(argumentsList => [argumentsList])
)('CLI rejects invalid conversion arguments %j', async argumentsList => {
  const stdout: string[] = [];
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(argumentsList, {
      stdout: text => stdout.push(text),
      stderr: text => stderr.push(text)
    })
  ).toBe(1);
  expect(stdout).toEqual([]);
  expect(JSON.parse(stderr[0]).code).toBe('CLI_USAGE_ERROR');
});

test('conversion rejects missing selections, invalid budgets and failed inputs without output', async () => {
  const before = await readdir(directory);
  const output = join(directory, 'failed-conversion.3tz');
  for (const options of [
    {resourceIds: []},
    {resourceIds: ['missing']},
    {maxOutputBytes: 0},
    {maxInputBytes: 1},
    {maxTilesetDocuments: 1},
    {declareEgm2008Heights: true}
  ])
    await expect(
      convertNodeTileset({
        input: rootPath,
        resourceIds: [identifier],
        outputFormat: '3tz',
        output,
        ...options
      })
    ).rejects.toThrow();
  expect(await readdir(directory)).toEqual(before);
});

test.each([
  '3d-tiles',
  '3tz'
] as const)('Node hierarchy profile preserves parent and child LOD in %s output', async outputFormat => {
  const output = join(directory, 'hierarchy-' + outputFormat);
  const report = await convertNodeTileset({
    input: join(directory, 'input', 'hierarchy.json'),
    resourceIds: ['tile-root-content-0', 'tile-0-content-0'],
    preserveHierarchy: true,
    outputFormat,
    output
  });
  expect(report.outputResources).toBe(2);
  let bytes: Uint8Array;
  if (outputFormat === '3d-tiles')
    bytes = new Uint8Array(await readFile(join(output, 'tileset.json')));
  else {
    const archive = await parse3DTilesArchive(
      new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
    );
    try {
      bytes = new Uint8Array(await archive.getFile('tileset.json'));
    } finally {
      await archive.close();
    }
  }
  const tileset = JSON.parse(new TextDecoder().decode(bytes));
  expect(tileset.root.content.uri).toBe('meshes/0.glb');
  expect(tileset.root.refine).toBe('REPLACE');
  expect(tileset.root.children[0].refine).toBe('REPLACE');
  expect(tileset.root.children[0].geometricError).toBeCloseTo(0.01);
});

test.each([
  'explicit',
  'inherited'
] as const)('CLI writes parent and child placements with %s ADD refinement as independent SLPK leaves', async refinement => {
  const original = JSON.parse(await readFile(join(directory, 'input', 'hierarchy.json'), 'utf8'));
  const input = join(directory, 'input', refinement + '-additive.json');
  original.root.refine = 'ADD';
  original.root.children[0].transform = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 0, 0, 1];
  let parent = 'tile-root-content-0';
  let child = 'tile-0-content-0';
  if (refinement === 'inherited') {
    const {content, children} = original.root;
    // Move the selected parent one level down, omitting its refine value.
    original.root.content = undefined;
    original.root.children = [
      {boundingVolume: original.root.boundingVolume, geometricError: 2, content, children}
    ];
    parent = 'tile-0-content-0';
    child = 'tile-0-0-content-0';
  }
  await writeFile(input, JSON.stringify(original));

  const stdout: string[] = [];
  const stderr: string[] = [];
  const destinations = {
    stdout: (output: string) => stdout.push(output),
    stderr: (output: string) => stderr.push(output)
  };
  const selections = [input, '--resource', parent, '--resource', child, '--output-format', 'slpk'];
  const before = await readdir(directory);
  expect(
    await runTileConverterCLI(['validate', ...selections], destinations),
    stderr.join('\n')
  ).toBe(0);
  expect(JSON.parse(stdout.pop()!).report).toMatchObject({
    state: 'completed',
    inputResources: 2,
    outputResources: 2
  });
  expect(await readdir(directory)).toEqual(before);

  const output = join(directory, refinement + '-additive.slpk');
  expect(
    await runTileConverterCLI(['convert', ...selections, '--output', output], destinations),
    stderr.join('\n')
  ).toBe(0);
  expect(stderr).toEqual([]);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    const nodePage = JSON.parse(
      new TextDecoder().decode(await archive.getFile('nodepages/0.json'))
    );
    expect(nodePage.nodes).toMatchObject([
      {index: 0, children: [1, 2]},
      {index: 1, parentIndex: 0, children: [], mesh: {geometry: {resource: 1, vertexCount: 3}}},
      {index: 2, parentIndex: 0, children: [], mesh: {geometry: {resource: 2, vertexCount: 3}}}
    ]);
    expect(nodePage.nodes[2].obb.center[2] - nodePage.nodes[1].obb.center[2]).toBeCloseTo(5);
    for (const resource of [1, 2]) {
      const raw = await archive.getFile(`nodes/${resource}/geometries/0.bin`);
      expect(new DataView(raw).getUint32(0, true)).toBe(3);
      const compressed = await archive.getFile(`nodes/${resource}/geometries/1.bin`);
      expect(new TextDecoder().decode(compressed.slice(0, 5))).toBe('DRACO');
    }
  } finally {
    await archive.close();
  }
});

test.each([
  'REPLACE parent',
  'REPLACE intermediate',
  'unqualified parent'
] as const)('CLI refuses to flatten an SLPK selection with %s', async refinement => {
  const original = JSON.parse(await readFile(join(directory, 'input', 'hierarchy.json'), 'utf8'));
  const input = join(directory, 'input', refinement + '.json');
  let descendant = 'tile-0-content-0';
  if (refinement === 'unqualified parent') delete original.root.refine;
  if (refinement === 'REPLACE intermediate') {
    original.root.refine = 'ADD';
    const leaf = original.root.children[0];
    original.root.children = [
      {...leaf, geometricError: 1, refine: 'REPLACE', content: undefined, children: [leaf]}
    ];
    descendant = 'tile-0-0-content-0';
  }
  await writeFile(input, JSON.stringify(original));
  const stdout: string[] = [];
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(
      [
        'validate',
        input,
        '--resource',
        'tile-root-content-0',
        '--resource',
        descendant,
        '--output-format',
        'slpk'
      ],
      {stdout: text => stdout.push(text), stderr: text => stderr.push(text)}
    )
  ).toBe(1);
  expect(stdout).toEqual([]);
  expect(JSON.parse(stderr[0])).toMatchObject({code: 'MESH_SELECTION_REFINEMENT_UNSUPPORTED'});
});

test('CLI exposes opt-in hierarchy validation and rejects unsupported output and partial selections', async () => {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const options = {
    stdout: (text: string) => stdout.push(text),
    stderr: (text: string) => stderr.push(text)
  };
  const argumentsList = [
    'validate',
    join(directory, 'input', 'hierarchy.json'),
    '--preserve-hierarchy',
    '--resource',
    'tile-root-content-0',
    '--resource',
    'tile-0-content-0'
  ];
  expect(await runTileConverterCLI(argumentsList, options)).toBe(0);
  expect(JSON.parse(stdout.pop()!).report.outputResources).toBe(2);
  expect(await runTileConverterCLI([...argumentsList, '--output-format', 'slpk'], options)).toBe(1);
  expect(JSON.parse(stderr.pop()!).code).toBe('MESH_HIERARCHY_UNSUPPORTED');
  expect(await runTileConverterCLI(argumentsList.slice(0, -2), options)).toBe(1);
  expect(JSON.parse(stderr.pop()!).code).toBe('MESH_HIERARCHY_UNSUPPORTED');
});

test.each([
  '3d-tiles',
  '3tz'
] as const)('Node external hierarchy conversion retains the reference wrapper in %s output', async outputFormat => {
  const output = join(directory, 'external-output-' + outputFormat);
  const report = await convertNodeTileset({
    input:
      outputFormat === '3tz'
        ? externalArchivePath
        : join(directory, 'input', 'external-hierarchy.json'),
    format: outputFormat === '3tz' ? '3tz' : '3d-tiles',
    resourceIds: [identifier],
    preserveHierarchy: true,
    outputFormat,
    output
  });
  expect(report.outputResources).toBe(1);
  let bytes: Uint8Array;
  if (outputFormat === '3d-tiles')
    bytes = new Uint8Array(await readFile(join(output, 'tileset.json')));
  else {
    const archive = await parse3DTilesArchive(
      new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
    );
    try {
      bytes = new Uint8Array(await archive.getFile('tileset.json'));
    } finally {
      await archive.close();
    }
  }
  const tileset = JSON.parse(new TextDecoder().decode(bytes));
  expect(tileset.root.content).toBeUndefined();
  expect(tileset.root.refine).toBe('REPLACE');
  expect(tileset.root.children[0].refine).toBe('ADD');
  expect(tileset.root.children[0].content.uri).toBe('meshes/1.glb');
  expect(tileset.root.geometricError).toBeCloseTo(4.01);
  expect(tileset.root.children[0].geometricError).toBeCloseTo(0.01);
});

test('CLI feature schema preserves exact identifiers and nullable strings through GLB output', async () => {
  const schema = {
    fields: [
      {name: 'feature_id', type: 'uint64' as const, nullable: false},
      {name: 'label', type: 'utf8' as const, nullable: true}
    ]
  };
  const features = {
    featureIdField: 'feature_id',
    triangleFeatureIndices: new Uint32Array([0]),
    batches: convertFeatureAttributesToArrowBatches(
      [{featureId: 9007199254740993n, metadataClass: 'building', properties: {label: null}}],
      {schema}
    )
  };
  const mesh = encodeMeshTile(
    {
      mode: 4,
      topology: 'triangle-list',
      attributes: {POSITION: {size: 3, value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0])}}
    },
    {features}
  );
  const input = join(directory, 'input', 'features.json');
  await writeFile(join(directory, 'input', 'feature.glb'), new Uint8Array(mesh));
  await writeFile(
    input,
    JSON.stringify({
      asset: {version: '1.1', gltfUpAxis: 'Z'},
      root: {
        ...nested.root,
        boundingVolume: root.root.boundingVolume,
        transform: root.root.transform,
        content: {uri: 'feature.glb'}
      }
    })
  );
  const mapping = join(directory, 'mapping.json');
  await writeFile(
    mapping,
    JSON.stringify({schema, metadataClass: 'building', sourceFeatureIdProperty: 'feature_id'})
  );
  const output = join(directory, 'feature-output');
  const stdout: string[] = [];
  const stderr: string[] = [];
  const destinations = {
    stdout: (text: string) => stdout.push(text),
    stderr: (text: string) => stderr.push(text)
  };
  const argumentsList = [
    'convert',
    input,
    '--resource',
    'tile-root-content-0',
    '--output-format',
    '3d-tiles',
    '--output',
    output
  ];
  expect(
    await runTileConverterCLI([...argumentsList, '--feature-schema', mapping], destinations),
    stderr.join('\n')
  ).toBe(0);
  expect(stderr).toEqual([]);
  expect(JSON.parse(stdout.pop()!).report.outputResources).toBe(1);
  const data = await parse(
    new Uint8Array(await readFile(join(output, 'meshes/0.glb'))),
    GLTFLoader,
    {core: {worker: false, useLocalLibraries: true}}
  );
  const table = data.json.extensions!.EXT_structural_metadata.propertyTables[0];
  expect(Array.from(table.properties.feature_id.data)).toEqual([9007199254740993n]);
  expect(
    data.json.extensions!.EXT_structural_metadata.schema.classes.building.properties.label.noData
  ).toBe(table.properties.label.data[0]);
  expect(
    await runTileConverterCLI(
      ['validate', input, '--resource', 'tile-root-content-0'],
      destinations
    )
  ).toBe(1);
  expect(JSON.parse(stderr.pop()!).code).toBe('MESH_FEATURE_SCHEMA_REQUIRED');
  const slpkArguments = [
    'validate',
    input,
    '--resource',
    'tile-root-content-0',
    '--output-format',
    'slpk',
    '--feature-schema',
    mapping
  ];
  expect(await runTileConverterCLI(slpkArguments, destinations)).toBe(1);
  expect(JSON.parse(stderr.pop()!).message).toContain('decimal-string');
  await writeFile(
    mapping,
    JSON.stringify({
      schema,
      metadataClass: 'building',
      sourceFeatureIdProperty: 'feature_id',
      integer64Encoding: 'decimal-string'
    })
  );
  expect(await runTileConverterCLI(slpkArguments, destinations), stderr.join('\n')).toBe(0);
  expect(JSON.parse(stdout.pop()!).report.diagnostics).toEqual(
    expect.arrayContaining([expect.objectContaining({code: 'I3S_INTEGER_DECIMAL_STRING'})])
  );

  await writeFile(
    mapping,
    JSON.stringify({
      metadataClass: 'building',
      sourceFeatureIdProperty: 'feature_id',
      integer64Encoding: 'decimal-string'
    })
  );
  expect(await runTileConverterCLI(slpkArguments, destinations), stderr.join('\n')).toBe(0);
  expect(JSON.parse(stdout.pop()!).report.outputResources).toBe(1);
  expect(
    await runTileConverterCLI(['inspect', input, '--draft-feature-schema'], destinations)
  ).toBe(0);
  expect(JSON.parse(stdout.pop()!)).toMatchObject({
    featureSchema: {
      metadataClass: 'building',
      featureIdField: 'feature_id_2',
      schema: {
        fields: [
          {name: 'feature_id', type: 'uint64'},
          {name: 'feature_id_2', type: 'uint32', nullable: false},
          {name: 'label', type: 'utf8', nullable: true}
        ]
      }
    },
    schemaDraft: {sampledTables: 1, skippedContents: 0}
  });

  expect(
    await runTileConverterCLI(['inspect', input, '--feature-schema', mapping], destinations)
  ).toBe(1);
  expect(JSON.parse(stderr.pop()!).code).toBe('CLI_USAGE_ERROR');
});

test('CLI schema drafting proposes explicit text mappings for composite GLB properties', async () => {
  const input = join(directory, 'input', 'composite-schema.json');
  const mesh = GLTFWriter.encodeSync!({
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['EXT_structural_metadata'],
      extensions: {
        EXT_structural_metadata: {
          schema: {
            enums: {state: {values: [{name: 'open', value: 0}]}},
            classes: {
              building: {
                properties: {
                  enabled: {type: 'BOOLEAN'},
                  state: {type: 'ENUM', enumType: 'state'},
                  tags: {type: 'STRING', array: true},
                  offset: {type: 'VEC3', componentType: 'FLOAT32'},
                  basis: {type: 'MAT2', componentType: 'FLOAT64'},
                  label: {type: 'STRING'}
                }
              }
            }
          },
          propertyTables: [{class: 'building', count: 1}]
        }
      }
    },
    buffers: []
  });
  await writeFile(join(directory, 'input', 'composite-schema.glb'), new Uint8Array(mesh));
  await writeFile(
    input,
    JSON.stringify({...root, root: {...root.root, content: {uri: 'composite-schema.glb'}}})
  );
  const stdout: string[] = [];
  const stderr: string[] = [];
  const status = await runTileConverterCLI(['inspect', input, '--draft-feature-schema'], {
    stdout: line => stdout.push(line),
    stderr: line => stderr.push(line)
  });
  expect(status, stderr.join('\n')).toBe(0);
  const report = JSON.parse(stdout[0]);
  const textFields = ['basis', 'enabled', 'offset', 'state', 'tags'];
  expect(report.schemaDraft.textPropertiesForReview).toEqual(textFields);
  expect(report.featureSchema.schema.fields).toEqual(
    expect.arrayContaining(textFields.map(name => ({name, type: 'utf8', nullable: true})))
  );
});

test('CLI schema drafting reports an external glTF schema explicitly', async () => {
  const input = join(directory, 'input', 'external-feature-schema.json');
  const mesh = GLTFWriter.encodeSync!({
    json: {
      asset: {version: '2.0'},
      extensionsUsed: ['EXT_structural_metadata'],
      extensions: {
        EXT_structural_metadata: {
          schemaUri: 'unloaded-schema.json',
          propertyTables: [{class: 'building', count: 1}]
        }
      }
    },
    buffers: []
  });
  await writeFile(join(directory, 'input', 'external-feature.glb'), new Uint8Array(mesh));
  await writeFile(
    input,
    JSON.stringify({...root, root: {...root.root, content: {uri: 'external-feature.glb'}}})
  );
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(['inspect', input, '--draft-feature-schema'], {
      stdout: () => {},
      stderr: message => stderr.push(message)
    })
  ).toBe(1);
  expect(JSON.parse(stderr[0])).toMatchObject({
    code: 'SCHEMA_DRAFT_EXTERNAL',
    message: 'Schema drafting uses only inline GLB metadata'
  });
});

test('CLI converts ordered multi-content and multi-primitive tiles into indexed 3TZ without flattening', async () => {
  const triangle = await parse(
    Uint8Array.from(await readFile(join(directory, 'input', 'nested', 'triangle.glb'))).buffer,
    GLTFLoader,
    {core: {worker: false}, gltf: {loadImages: false}}
  );
  triangle.json.meshes![0].primitives.push({...triangle.json.meshes![0].primitives[0]});
  const multiplePrimitives = GLTFWriter.encodeSync!(triangle);
  const input = join(directory, 'input', 'multiple.json');
  await writeFile(
    input,
    JSON.stringify({
      asset: {version: '1.1', gltfUpAxis: 'Z'},
      root: {
        ...nested.root,
        boundingVolume: root.root.boundingVolume,
        refine: 'REPLACE',
        transform: root.root.transform,
        content: undefined,
        contents: [{uri: 'nested/multiple.glb'}, {uri: 'nested/triangle.glb'}]
      }
    })
  );
  const archiveInput = join(directory, 'multiple-input.3tz');
  await writeFile(
    archiveInput,
    new Uint8Array(
      await Tiles3DArchiveWriter.encode!({
        'tileset.json': Uint8Array.from(await readFile(input)).buffer,
        'nested/multiple.glb': multiplePrimitives,
        'nested/triangle.glb': Uint8Array.from(
          await readFile(join(directory, 'input', 'nested', 'triangle.glb'))
        ).buffer
      })
    )
  );
  const output = join(directory, 'multiple.3tz');
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(
      [
        'convert',
        archiveInput,
        '--input-format',
        '3tz',
        '--preserve-hierarchy',
        '--resource',
        'tile-root-content-1',
        '--resource',
        'tile-root-content-0',
        '--output',
        output
      ],
      {stdout: () => {}, stderr: text => stderr.push(text)}
    ),
    stderr.join('\n')
  ).toBe(0);
  expect(stderr).toEqual([]);
  const archive = await parse3DTilesArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    const tileset = JSON.parse(new TextDecoder().decode(await archive.getFile('tileset.json')));
    expect(tileset.root.contents).toEqual([
      {uri: 'meshes/0-0-primitive-0.glb'},
      {uri: 'meshes/0-0-primitive-1.glb'},
      {uri: 'meshes/0-1.glb'}
    ]);
    expect(tileset.root.content).toBeUndefined();
    expect(tileset.root.children).toBeUndefined();
    expect(tileset.root.refine).toBe('REPLACE');
    for (const content of tileset.root.contents)
      expect(
        new TextDecoder().decode(new Uint8Array(await archive.getFile(content.uri)).subarray(0, 4))
      ).toBe('glTF');
  } finally {
    await archive.close();
  }
});

test('CLI validates inline ECEF metadata and converts unchanged box bounds into readable SLPK', async () => {
  /** Existing tiny GLB stays in its original transformed local frame. */
  const input = join(directory, 'input', 'explicit-ecef.json');
  /** Final archive is independently opened after the Node conversion writes it. */
  const output = join(directory, 'explicit-ecef.slpk');
  await writeFile(
    input,
    JSON.stringify({
      asset: {version: '1.1', gltfUpAxis: 'Z'},
      schema: {
        classes: {frame: {properties: {crs: {type: 'STRING', semantic: 'TILESET_CRS_GEOCENTRIC'}}}}
      },
      metadata: {class: 'frame', properties: {crs: 'EPSG:4978'}},
      geometricError: 0,
      root: {
        geometricError: 0,
        boundingVolume: {box: [0, 0, 0, 10, 0, 0, 0, 10, 0, 0, 0, 10]},
        transform: root.root.transform,
        content: {uri: 'nested/triangle.glb'}
      }
    })
  );
  /** Captured CLI result must qualify the actual target, rather than metadata inspection alone. */
  const stdout: string[] = [];
  /** Any reported source qualification error fails this regression. */
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(
      ['validate', input, '--resource', 'tile-root-content-0', '--output-format', 'slpk'],
      {
        stdout: text => stdout.push(text),
        stderr: text => stderr.push(text)
      }
    ),
    stderr.join('\n')
  ).toBe(0);
  expect(JSON.parse(stdout.pop()!).report).toMatchObject({state: 'completed', outputResources: 1});
  /** Public CLI conversion must finalize the same qualified frame into a complete archive. */
  expect(
    await runTileConverterCLI(
      [
        'convert',
        input,
        '--resource',
        'tile-root-content-0',
        '--output-format',
        'slpk',
        '--output',
        output
      ],
      {stdout: text => stdout.push(text), stderr: text => stderr.push(text)}
    ),
    stderr.join('\n')
  ).toBe(0);
  expect(JSON.parse(stdout.pop()!).report).toMatchObject({state: 'completed', outputResources: 1});
  /** Shared archive reader verifies both the root layer and the written mesh payload. */
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    expect(
      JSON.parse(new TextDecoder().decode(await archive.getFile('3dSceneLayer.json')))
    ).toMatchObject({layerType: '3DObject'});
    expect((await archive.getFile('nodes/1/geometries/0.bin')).byteLength).toBeGreaterThan(0);
  } finally {
    await archive.close();
  }
});

test('CLI names a raw SLPK, generates normals and declares its EGM2008 heights', async () => {
  /** Destination for the existing tiny nested triangle fixture. */
  const output = join(directory, 'named-raw.slpk');
  expect(
    await runTileConverterCLI(
      [
        'convert',
        rootPath,
        '--resource',
        identifier,
        '--output-format',
        'slpk',
        '--output',
        output,
        '--no-draco',
        '--generate-normals',
        '--declare-egm2008-heights',
        '--max-output-bytes',
        String(128 * 1024 * 1024),
        '--name',
        'Buildings'
      ],
      {stdout: () => {}, stderr: () => {}}
    )
  ).toBe(0);
  /** Public reader resolves the indexed resources in the completed archive. */
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    expect(
      JSON.parse(new TextDecoder().decode(await archive.getFile('metadata.json')))
    ).toMatchObject({nodeCount: 2});
    expect(
      JSON.parse(new TextDecoder().decode(await archive.getFile('3dSceneLayer.json')))
    ).toMatchObject({
      name: 'Buildings',
      geometryDefinitions: [
        {geometryBuffers: [expect.objectContaining({normal: {type: 'Float32', component: 3}})]}
      ],
      spatialReference: {wkid: 4326, vcsWkid: 3855, latestVcsWkid: 3855},
      heightModelInfo: {
        heightModel: 'gravity_related_height',
        heightUnit: 'meter',
        vertCRS: 'EGM2008_Geoid'
      }
    });
    expect((await archive.getFile('nodes/1/geometries/0.bin')).byteLength).toBeGreaterThan(0);
  } finally {
    await archive.close();
  }
});

test('CLI inspects B3DM feature tables and drafts a separate mapping', async () => {
  const scene = new GLTFScenegraph({json: {asset: {version: '2.0'}}});
  const mesh = scene.addMesh({
    attributes: {
      POSITION: {
        value: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0, 3, 0, 0, 2, 1, 0]),
        size: 3
      },
      _BATCHID: {value: new Uint16Array([0, 0, 0, 1, 1, 1]), size: 1}
    },
    indices: new Uint16Array([0, 1, 2, 3, 4, 5])
  });
  scene.setDefaultScene(scene.addScene({nodeIndices: [scene.addNode({meshIndex: mesh})]}));
  scene.createBinaryChunk();
  const triangle = GLTFWriter.encodeSync!(scene.gltf);
  const input = join(directory, 'input', 'schema-draft.json');
  await writeFile(
    join(directory, 'input', 'schema-draft.b3dm'),
    new Uint8Array(
      Tile3DWriter.encodeSync!({
        type: 'b3dm',
        gltfEncoded: new Uint8Array(triangle),
        featuresLength: 2,
        batchTable: {'gml:id': ['B0', 'B1'], height: [null, 10.5], count: [1, 2], mixed: [2, '3']}
      })
    )
  );
  await writeFile(
    input,
    JSON.stringify({...root, root: {...root.root, content: {uri: 'schema-draft.b3dm'}}})
  );
  const stdout: string[] = [];
  const stderr: string[] = [];
  expect(
    await runTileConverterCLI(['inspect', input, '--draft-feature-schema'], {
      stdout: line => stdout.push(line),
      stderr: line => stderr.push(line)
    }),
    stderr.join('\n')
  ).toBe(0);
  const report = JSON.parse(stdout[0]);
  expect(report).toMatchObject({
    featureSchema: {
      metadataClass: 'features',
      schema: {
        fields: [
          {name: 'feature_id', type: 'int32', nullable: false},
          {name: 'gml:id', type: 'utf8', nullable: false},
          {name: 'height', type: 'float64', nullable: true},
          {name: 'count', type: 'int32', nullable: false}
        ]
      },
      omitSourceProperties: ['mixed'],
      i3sFieldNames: {'gml:id': 'gml_id'}
    },
    schemaDraft: {
      sampledTables: 1,
      skippedContents: 0,
      omittedProperties: ['mixed'],
      numericNullProperties: ['height']
    }
  });
  const mappingPath = join(directory, 'draft-schema.json');
  await writeFile(
    mappingPath,
    JSON.stringify({...report.featureSchema, i3sNumericNullValues: {height: -1}})
  );
  const slpk = join(directory, 'draft-statistics.slpk');
  expect(
    await runTileConverterCLI(
      [
        'convert',
        input,
        '--all-contents',
        '--output-format',
        'slpk',
        '--output',
        slpk,
        '--no-draco',
        '--feature-schema',
        mappingPath
      ],
      {stdout: line => stdout.push(line), stderr: line => stderr.push(line)}
    ),
    stderr.join('\n')
  ).toBe(0);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(slpk))]))
  );
  try {
    const layer = JSON.parse(new TextDecoder().decode(await archive.getFile('3dSceneLayer.json')));
    const numeric = layer.statisticsInfo.find((field: {name: string}) => field.name === 'height');
    const category = layer.statisticsInfo.find((field: {name: string}) => field.name === 'gml_id');
    expect(
      JSON.parse(
        new TextDecoder().decode(
          await archive.getFile(
            new URL(numeric.href, 'https://example.invalid/').pathname.slice(1),
            'http'
          )
        )
      )
    ).toMatchObject({
      count: 2,
      min: -1,
      max: 10.5,
      avg: 4.75
    });
    expect(
      JSON.parse(
        new TextDecoder().decode(
          await archive.getFile(
            new URL(category.href, 'https://example.invalid/').pathname.slice(1),
            'http'
          )
        )
      )
    ).toMatchObject({
      totalValuesCount: 2,
      mostFrequentValues: [
        {value: 'B0', count: 1},
        {value: 'B1', count: 1}
      ]
    });
  } finally {
    await archive.close();
  }
});

test('CLI validates all nested 3D Tiles content without explicit resource IDs', async () => {
  /** Captures the CLI report without creating an output archive. */
  const stdout: string[] = [];
  expect(
    await runTileConverterCLI(['validate', rootPath, '--all-contents', '--output-format', 'slpk'], {
      stdout: line => stdout.push(line),
      stderr: () => {}
    })
  ).toBe(0);
  expect(JSON.parse(stdout[0]).report.outputResources).toBe(1);
  expect(
    await runTileConverterCLI(['validate', rootPath, '--all-contents', '--resource', identifier], {
      stdout: () => {},
      stderr: () => {}
    })
  ).toBe(1);
});

test('Node CLI can raise the inspection budget above 32 document placements', async () => {
  /** Repeated external references are distinct placements under the root. */
  const input = join(directory, 'input', 'document-budget.json');
  await writeFile(
    input,
    JSON.stringify({
      ...root,
      root: {
        ...root.root,
        content: undefined,
        children: Array.from({length: 32}, () => ({
          boundingVolume: {sphere: [0, 0, 0, 10]},
          geometricError: 0,
          content: {uri: 'nested/tileset.json'}
        }))
      }
    })
  );
  /** Capture the failure with the default and results with the raised budget. */
  const output: string[] = [];
  /** Capture diagnostics so the default fails for the expected reason. */
  const errors: string[] = [];
  /** CLI output callbacks for both operations. */
  const callbacks = {
    stdout: (line: string) => output.push(line),
    stderr: (line: string) => errors.push(line)
  };
  expect(await runTileConverterCLI(['inspect', input], callbacks)).toBe(1);
  expect(errors.join('')).toContain('INPUT_TILESET_COUNT_EXCEEDED');
  expect(await runTileConverterCLI(['inspect', input, '--max-documents', '33'], callbacks)).toBe(0);
  expect(JSON.parse(output[0]).resources).toHaveLength(32);
});

test.each([
  false,
  true
])('Node CLI raises the SLPK mesh budget above 64 (preserve hierarchy %s)', async preserveHierarchy => {
  const input = join(directory, 'input', `mesh-budget-${preserveHierarchy}.json`);
  const output = join(directory, `mesh-budget-${preserveHierarchy}.slpk`);
  await writeFile(
    input,
    JSON.stringify({
      ...root,
      root: {
        ...root.root,
        content: undefined,
        refine: 'REPLACE',
        boundingVolume: preserveHierarchy ? {sphere: [0, 0, 0, 10]} : root.root.boundingVolume,
        children: Array.from({length: 65}, () => ({
          ...nested.root,

          content: {uri: 'nested/triangle.glb'}
        }))
      }
    })
  );
  const argumentsList = [
    'convert',
    input,
    '--all-contents',
    '--output-format',
    'slpk',
    '--output',
    output,
    '--no-draco',
    ...(preserveHierarchy
      ? ['--preserve-hierarchy', '--slpk-lod-threshold', '64', '--source-crs', 'EPSG:4978']
      : [])
  ];
  const errors: string[] = [];
  const callbacks = {stdout: () => {}, stderr: (line: string) => errors.push(line)};
  expect(await runTileConverterCLI(argumentsList, callbacks)).toBe(1);
  expect(errors.pop()).toContain(preserveHierarchy ? 'at most 64' : '1 and 64');
  expect(await runTileConverterCLI([...argumentsList, '--max-meshes', '65'], callbacks)).toBe(0);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    expect(
      JSON.parse(new TextDecoder().decode(await archive.getFile('metadata.json')))
    ).toMatchObject({nodeCount: 66});
    expect((await archive.getFile('nodes/65/geometries/0.bin')).byteLength).toBeGreaterThan(0);
  } finally {
    await archive.close();
  }
});

test('CLI applies an explicit Node 3D Tiles input budget above the default', async () => {
  /** Keep the regression small by testing option propagation with existing geometry. */
  const callbacks = {stdout: () => {}, stderr: () => {}};
  /** Select the existing nested geometry and qualify the output. */
  const argumentsList = ['validate', rootPath, '--all-contents', '--output-format', 'slpk'];
  expect(
    await runTileConverterCLI([...argumentsList, '--max-input-bytes', '67108864'], callbacks)
  ).toBe(0);
  expect(
    await runTileConverterCLI([...argumentsList, '--max-input-bytes', '268435457'], callbacks)
  ).toBe(1);
});

test('CLI subtracts EGM2008 undulation before authoring SLPK geometry and bounds', async () => {
  const grid = join(directory, 'constant-geoid.pgm');
  const output = join(directory, 'corrected-heights.slpk');
  const header = new TextEncoder().encode('P5\n# Offset 0\n# Scale 1\n4 3\n65535\n');
  const bytes = new Uint8Array(header.length + 24);
  bytes.set(header);
  for (let offset = header.length; offset < bytes.length; offset += 2)
    new DataView(bytes.buffer).setUint16(offset, 20, false);
  await writeFile(grid, bytes.subarray(0, -1));
  await expect(
    convertNodeTileset({
      input: rootPath,
      resourceIds: [identifier],
      outputFormat: 'slpk',
      output,
      draco: false,
      egm2008Grid: grid
    })
  ).rejects.toMatchObject({code: 'INVALID_EGM2008_GRID'});
  await writeFile(grid, bytes);

  const errors: string[] = [];
  expect(
    await runTileConverterCLI(
      [
        'convert',
        rootPath,
        '--all-contents',
        '--output-format',
        'slpk',
        '--output',
        output,
        '--no-draco',
        '--egm2008-grid',
        grid
      ],
      {stdout: () => {}, stderr: line => errors.push(line)}
    ),
    errors.join('\n')
  ).toBe(0);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    const layer = JSON.parse(new TextDecoder().decode(await archive.getFile('3dSceneLayer.json')));
    expect(layer.spatialReference.vcsWkid).toBe(3855);
    const page = JSON.parse(new TextDecoder().decode(await archive.getFile('nodepages/0.json')));
    const height = page.nodes[1].obb.center[2];
    expect(height).toBeCloseTo(-19.5, 4);
    const geometry = new DataView(await archive.getFile('nodes/1/geometries/0.bin'));
    expect(height + geometry.getFloat32(16, true)).toBeCloseTo(-20, 4);
  } finally {
    await archive.close();
  }
});

test('SLPK replacement hierarchy retains parent geometry, child links and explicit LOD', async () => {
  const input = join(directory, 'input', 'slpk-hierarchy.json');
  const hierarchy = JSON.parse(await readFile(join(directory, 'input', 'hierarchy.json'), 'utf8'));
  hierarchy.root.children[0].transform = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 0, 0, 1];
  await writeFile(input, JSON.stringify(hierarchy));
  const output = join(directory, 'preserved.slpk');
  const errors: string[] = [];
  expect(
    await runTileConverterCLI(
      [
        'convert',
        input,
        '--all-contents',
        '--output-format',
        'slpk',
        '--output',
        output,
        '--no-draco',
        '--preserve-hierarchy',
        '--slpk-lod-threshold',
        '400'
      ],
      {stdout: () => {}, stderr: line => errors.push(line)}
    ),
    errors.join('\n')
  ).toBe(0);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    const page = JSON.parse(new TextDecoder().decode(await archive.getFile('nodepages/0.json')));
    expect(page.nodes).toMatchObject([
      {index: 0, children: [1], lodThreshold: 0},
      {index: 1, parentIndex: 0, children: [2], lodThreshold: 400, mesh: {geometry: {resource: 1}}},
      {index: 2, parentIndex: 1, children: [], lodThreshold: 0, mesh: {geometry: {resource: 2}}}
    ]);
    expect(page.nodes[2].obb.center[2] - page.nodes[1].obb.center[2]).toBeCloseTo(5);
    expect(Math.max(...page.nodes[1].obb.halfSize)).toBeGreaterThan(5);
    const parent = JSON.parse(
      new TextDecoder().decode(await archive.getFile('nodes/1/3dNodeIndexDocument.json'))
    );
    expect(parent).toMatchObject({
      level: 1,
      children: [{id: '2', href: '../2'}],
      lodSelection: [
        {metricType: 'maxScreenThresholdSQ', maxError: 400},
        {metricType: 'maxScreenThreshold', maxError: expect.closeTo(40 / Math.sqrt(Math.PI))}
      ]
    });
    const child = JSON.parse(
      new TextDecoder().decode(await archive.getFile('nodes/2/3dNodeIndexDocument.json'))
    );
    expect(child).toMatchObject({level: 2, parentNode: {id: '1', href: '../1'}});
  } finally {
    await archive.close();
  }
});

test('CLI converts the meshopt fixture with nonzero geometry and both feature IDs', async () => {
  const fixture = join('test', 'data', 'i3s-meshopt-positions');
  const destination = join(directory, 'quantized.3tz');
  const errors: string[] = [];
  expect(
    await runTileConverterCLI(
      [
        'convert',
        join(fixture, 'tileset.json'),
        '--all-contents',
        '--feature-schema',
        join(fixture, 'schema.i3s.json'),
        '--output-format',
        '3tz',
        '--output',
        destination
      ],
      {stdout: () => {}, stderr: line => errors.push(line)}
    ),
    errors.join('\n')
  ).toBe(0);
  const archive = await parse3DTilesArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(destination))]))
  );
  try {
    const tileset = JSON.parse(new TextDecoder().decode(await archive.getFile('tileset.json')));
    const box = tileset.root.boundingVolume.box;
    // ECEF half extents of the uncompressed fixture, within its original quantization error.
    for (const [index, extent] of [
      [3, 30.55],
      [7, 23.25],
      [11, 17.16]
    ]) {
      expect(Math.abs(box[index] - extent)).toBeLessThan(0.01);
    }
    const gltf = await parse(await archive.getFile('meshes/0.glb'), GLTFLoader, {
      core: {worker: false, useLocalLibraries: true}
    });
    const mesh = gltf.json.meshes![0].primitives[0];
    expect(
      Array.from(new Set(mesh.extensions!.EXT_mesh_features.featureIds[0].data)).sort()
    ).toEqual([0, 1]);
    expect(getGLTFAccessorValue(gltf, mesh.indices!).length).toBe(72);
  } finally {
    await archive.close();
  }
});

test('CLI declares native ECEF for a root box without source CRS metadata', async () => {
  const input = join(directory, 'input', 'root-box-crs.json');
  const output = join(directory, 'root-box-crs.slpk');
  await writeFile(
    input,
    JSON.stringify({
      ...root,
      root: {
        ...root.root,
        boundingVolume: {box: [0, 0, 0, 10, 0, 0, 0, 10, 0, 0, 0, 10]},
        content: {uri: 'nested/triangle.glb'}
      }
    })
  );
  const argumentsList = [input, '--all-contents', '--output-format', 'slpk'];
  const errors: string[] = [];
  const streams = {
    stdout: () => {},
    stderr: (message: string) => errors.push(message)
  };
  expect(await runTileConverterCLI(['validate', ...argumentsList], streams)).toBe(1);
  expect(JSON.parse(errors.pop()!)).toMatchObject({
    code: 'MESH_SOURCE_FRAME_UNSUPPORTED',
    message: expect.stringContaining('TILESET_CRS_GEOCENTRIC')
  });
  expect(
    await runTileConverterCLI(['validate', ...argumentsList, '--source-crs', 'EPSG:4326'], streams)
  ).toBe(1);
  expect(JSON.parse(errors.pop()!)).toMatchObject({
    code: 'INVALID_NODE_CONVERSION_OPTIONS'
  });
  expect(
    await runTileConverterCLI(
      ['convert', ...argumentsList, '--source-crs', 'EPSG:4978', '--output', output, '--no-draco'],
      streams
    ),
    errors.join('\n')
  ).toBe(0);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    const page = JSON.parse(new TextDecoder().decode(await archive.getFile('nodepages/0.json')));
    expect(page.nodes[1].obb.center[0]).toBeCloseTo(0, 3);
    expect(page.nodes[1].obb.center[1]).toBeCloseTo(0, 3);
    expect(page.nodes[1].obb.center[2]).toBeCloseTo(0.5, 4);
  } finally {
    await archive.close();
  }
});

test.each([
  {format: 'slpk', options: ['--slpk-lod-threshold', '64', '--no-draco']},
  {format: '3d-tiles', options: []}
])('CLI applies the declared ECEF fallback when preserving $format hierarchy', async ({
  format,
  options
}) => {
  const input = join(directory, 'input', 'hierarchy-without-crs.json');
  const hierarchy = JSON.parse(await readFile(join(directory, 'input', 'hierarchy.json'), 'utf8'));
  delete hierarchy.extensions;
  await writeFile(input, JSON.stringify(hierarchy));

  const stdout: string[] = [];
  const stderr: string[] = [];
  const streams = {
    stdout: (message: string) => stdout.push(message),
    stderr: (message: string) => stderr.push(message)
  };
  expect(
    await runTileConverterCLI(
      [
        'validate',
        input,
        '--all-contents',
        '--preserve-hierarchy',
        '--source-crs',
        'EPSG:4978',
        '--output-format',
        format,
        ...options
      ],
      streams
    ),
    stderr.join('\n')
  ).toBe(0);
  expect(JSON.parse(stdout.pop()!).report.outputResources).toBeGreaterThanOrEqual(2);
});

test('CLI preserves portable RGB colors and both feature IDs from issue 4752', async () => {
  const fixture = join('test', 'data', 'i3s-portable-vertex-colors');
  const output = join(directory, 'portable-colors.slpk');
  const errors: string[] = [];
  expect(
    await runTileConverterCLI(
      [
        'convert',
        join(fixture, 'tileset.json'),
        '--all-contents',
        '--feature-schema',
        join(fixture, 'schema.i3s.json'),
        '--output-format',
        'slpk',
        '--output',
        output
      ],
      {stdout: () => {}, stderr: message => errors.push(message)}
    ),
    errors.join('\n')
  ).toBe(0);
  const archive = await parseSLPKArchive(
    new BlobFile(new Blob([new Uint8Array(await readFile(output))]))
  );
  try {
    const layer = JSON.parse(new TextDecoder().decode(await archive.getFile('3dSceneLayer.json')));
    const [raw, draco] = layer.geometryDefinitions[0].geometryBuffers;
    expect(raw.color).toEqual({type: 'UInt8', component: 4});
    expect(draco.compressedAttributes.attributes).toContain('color');
    const geometry = await archive.getFile('nodes/1/geometries/0.bin');
    const header = new DataView(geometry);
    expect([header.getUint32(0, true), header.getUint32(4, true)]).toEqual([72, 2]);
    const colors = new Uint8Array(geometry, 8 + 72 * 12, 72 * 4);
    // Source vertices have linear RGB (0.8, 0.8, 0.8), encoded as opaque sRGB.
    expect(Array.from(colors)).toEqual(Array.from({length: 72}, () => [231, 231, 231, 255]).flat());
    const featureOffset = colors.byteOffset + colors.byteLength;
    expect([
      header.getBigUint64(featureOffset, true),
      header.getBigUint64(featureOffset + 8, true)
    ]).toEqual([0n, 1n]);
    expect(Array.from(new Uint32Array(geometry, featureOffset + 16))).toEqual([0, 11, 12, 23]);
    const field = layer.attributeStorageInfo.find(
      (storage: {name: string}) => storage.name === 'feature_id'
    );
    const rows = await archive.getFile(`nodes/1/attributes/${field.key}/0.bin`);
    expect(Array.from(new Int32Array(rows, 4))).toEqual([0, 1]);
    const page = JSON.parse(new TextDecoder().decode(await archive.getFile('nodepages/0.json')));
    const content = (await parse(
      await archive.getFile('nodes/1/geometries/1.bin'),
      I3SContentLoader,
      {
        core: {worker: false, useLocalLibraries: true},
        i3s: {
          _tileOptions: {isDracoGeometry: true, mbs: [...page.nodes[1].obb.center, 50]},
          _tilesetOptions: {store: layer.store, geometryDefinitions: layer.geometryDefinitions}
        }
      }
    ))!;
    const trianglesPerFeature = [0, 0];
    const indices = content.indices!;
    for (let triangle = 0; triangle < indices.length; triangle += 3) {
      const owner = Number(content.featureIds[indices[triangle]]);
      for (let corner = 0; corner < 3; corner++) {
        const vertex = Number(indices[triangle + corner]);
        expect(content.featureIds[vertex]).toBe(owner);
        expect(
          Array.from(content.attributes.colors.value.slice(vertex * 4, vertex * 4 + 4))
        ).toEqual([231, 231, 231, 255]);
      }
      trianglesPerFeature[owner]++;
    }
    expect(trianglesPerFeature).toEqual([12, 12]);
  } finally {
    await archive.close();
  }
});

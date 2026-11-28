// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors
import type {ColorLUT} from './lut-types';

/** Parses standalone and combined shaper-plus-cube .cube files. */
export function parseCubeLUT(text: string, strict = false): ColorLUT {
  let shaperSize = 0;
  let cubeSize = 0;
  let title: string | undefined;
  let domainMinimum = [0, 0, 0];
  let domainMaximum = [1, 1, 1];
  let shaperRange: number[] | undefined;
  let cubeRange: number[] | undefined;
  let data: Float32Array | undefined;
  let shaperData: Float32Array | undefined;
  let sampleCount = 0;
  const declarations = new Set<string>();
  for (const line of getCubeRecords(text, strict)) {
    const [keyword, ...values] = line.split(/\s+/);
    if (/^[+-]?(?:\d|\.)/.test(keyword)) {
      if (!data) {
        const expectedRows = shaperSize + cubeSize ** 3;
        if (!expectedRows) throw new Error('LUT: size must precede samples');
        if (expectedRows * 6 - 1 > text.length)
          throw new Error('LUT: sample count does not match size');
        data = new Float32Array((cubeSize ? cubeSize ** 3 : shaperSize) * 3);
        if (cubeSize && shaperSize) shaperData = new Float32Array(shaperSize * 3);
      }
      const shaperLength = shaperData?.length ?? 0;
      const target = shaperData && sampleCount < shaperLength ? shaperData : data;
      const offset = target === shaperData ? sampleCount : sampleCount - shaperLength;
      if (offset >= target.length) throw new Error('LUT: sample count does not match size');
      const samples = parseCubeNumbers([keyword, ...values], 3, strict);
      if (samples.some(value => !Number.isFinite(Math.fround(value))))
        throw new Error('LUT: float32 sample overflow');
      target.set(samples, offset);
      sampleCount += 3;
      continue;
    }
    if (declarations.has(keyword) || data) throw new Error('LUT: duplicate or late declaration');
    declarations.add(keyword);
    switch (keyword) {
      case 'TITLE': {
        const match = /^TITLE\s+"([^"]*)"$/.exec(line);
        if (!match || (strict && match[1].includes('\t'))) throw new Error('LUT: invalid title');
        title = match[1];
        break;
      }
      case 'LUT_1D_SIZE':
      case 'LUT_3D_SIZE': {
        const oneDimensional = keyword === 'LUT_1D_SIZE';
        const size = parseCubeNumbers(values, 1, strict)[0];
        if (
          !Number.isSafeInteger(size) ||
          size < 2 ||
          size > (oneDimensional ? 65536 : 256) ||
          (strict && !/^[+]?\d+$/.test(values[0]))
        )
          throw new Error('LUT: invalid size');
        if (oneDimensional) shaperSize = size;
        else cubeSize = size;
        if (strict && shaperSize && cubeSize)
          throw new Error('LUT: Adobe Cube specifies one table per file');
        break;
      }
      case 'DOMAIN_MIN':
        domainMinimum = parseCubeNumbers(values, 3, strict);
        break;
      case 'DOMAIN_MAX':
        domainMaximum = parseCubeNumbers(values, 3, strict);
        break;
      case 'LUT_1D_INPUT_RANGE':
        if (strict) throw new Error(`LUT: unsupported Adobe directive ${keyword}`);
        shaperRange = parseNumbers(values, 2);
        break;
      case 'LUT_3D_INPUT_RANGE':
        if (strict) throw new Error(`LUT: unsupported Adobe directive ${keyword}`);
        cubeRange = parseNumbers(values, 2);
        break;
      default:
        throw new Error(`LUT: unsupported directive ${keyword}`);
    }
  }
  const expectedCount = (shaperSize + cubeSize ** 3) * 3;
  if (!data || sampleCount !== expectedCount)
    throw new Error('LUT: sample count does not match size');
  if ((!shaperSize && shaperRange) || (!cubeSize && cubeRange))
    throw new Error('LUT: input range declarations require a matching table');

  const primaryRange = cubeSize ? cubeRange : shaperRange;
  if (primaryRange) {
    if (declarations.has('DOMAIN_MIN') || declarations.has('DOMAIN_MAX'))
      throw new Error('LUT: duplicate input domain');
    [domainMinimum, domainMaximum] = expandRange(primaryRange);
  }
  if (domainMaximum.some((value, index) => value <= domainMinimum[index]))
    throw new Error('LUT: invalid domain');
  if (shaperData) {
    const [minimum, maximum] = expandRange(shaperRange ?? [0, 1]);
    return {
      dimension: 3,
      size: cubeSize,
      data,
      domainMinimum,
      domainMaximum,
      title,
      shaper: {
        dimension: 1,
        size: shaperSize,
        data: shaperData,
        domainMinimum: minimum,
        domainMaximum: maximum
      }
    };
  }

  return {
    dimension: cubeSize ? 3 : 1,
    size: cubeSize || shaperSize,
    data,
    domainMinimum,
    domainMaximum,
    title
  };
}

/** Iterates records without storing a second copy of a Cube's sample rows. */
function* getCubeRecords(text: string, strict: boolean): Iterable<string> {
  const separators = strict ? /\n/g : /\r\n|[\r\n]/g;
  let start = 0;
  for (let separator = separators.exec(text); ; separator = separators.exec(text)) {
    const line = text.slice(start, separator?.index ?? text.length);
    if (strict && (line.length > 250 || /[^\t -~]/.test(line) || (!line.trim() && line.length))) {
      throw new Error('LUT: invalid Adobe line');
    }
    const record = strict ? (line.startsWith('#') ? '' : line.trim()) : stripComment(line);
    if (record) yield record;
    if (!separator) break;
    start = separators.lastIndex;
  }
}

/** Parses numeric records and optionally enforces the Adobe numeric range. */
function parseCubeNumbers(values: string[], count: number, strict: boolean): number[] {
  const result = parseNumbers(values, count);
  if (strict && result.some(value => Math.abs(value) > 1e37))
    throw new Error('LUT: number exceeds the Adobe numeric range');
  return result;
}

/** Expands a scalar vendor range to the common three-channel domain representation. */
function expandRange(range: number[]): [number[], number[]] {
  const [minimum, maximum] = range;
  if (maximum <= minimum) throw new Error('LUT: invalid domain');
  return [
    [minimum, minimum, minimum],
    [maximum, maximum, maximum]
  ];
}

/** Parses grid-first .3dl files using an explicit output bit depth (no range guessing). */
export function parse3DLLUT(text: string, outputBitDepth: number): ColorLUT {
  if (!Number.isInteger(outputBitDepth) || outputBitDepth < 1 || outputBitDepth > 24)
    throw new Error('LUT: outputBitDepth must be 1 through 24');
  const lines = getLines(text);
  const grid = parseNumbers((lines.shift() || '').split(/\s+/));
  if (
    grid.length < 2 ||
    grid[0] !== 0 ||
    grid.some(
      (value, index) => !Number.isSafeInteger(value) || (index > 0 && value <= grid[index - 1])
    )
  )
    throw new Error('LUT: invalid 3dl grid');
  const maximum = 2 ** outputBitDepth - 1;
  const samples = lines.flatMap(line => parseNumbers(line.split(/\s+/), 3));
  if (
    samples.length !== grid.length ** 3 * 3 ||
    samples.some(value => !Number.isInteger(value) || value < 0 || value > maximum)
  )
    throw new Error('LUT: invalid 3dl samples');
  // Grid-first 3dl stores blue input fastest; normalize to the cube red-fastest contract.
  const size = grid.length;
  const data = new Float32Array(samples.length);
  for (let red = 0; red < size; red++)
    for (let green = 0; green < size; green++)
      for (let blue = 0; blue < size; blue++) {
        const source = ((red * size + green) * size + blue) * 3;
        const target = ((blue * size + green) * size + red) * 3;
        for (let channel = 0; channel < 3; channel++)
          data[target + channel] = samples[source + channel] / maximum;
      }
  return {
    dimension: 3,
    size,
    data,
    domainMinimum: [0, 0, 0],
    domainMaximum: [1, 1, 1],
    inputGrid: Float64Array.from(grid, value => value / grid[grid.length - 1]),
    sourceInputGrid: Float64Array.from(grid),
    sourceOutputBitDepth: outputBitDepth
  };
}

/** Extracts nonempty records after removing comments outside quoted titles. */
function getLines(text: string): string[] {
  return text.split(/\r?\n/).map(stripComment).filter(Boolean);
}

/** Retains hashes inside quoted titles and strips compatibility-mode inline comments. */
function stripComment(line: string): string {
  let quoted = false;
  let end = line.length;
  for (let index = 0; index < line.length; index++) {
    if (line[index] === '"') quoted = !quoted;
    else if (line[index] === '#' && !quoted) {
      end = index;
      break;
    }
  }
  return line.slice(0, end).trim();
}

/** Parses strict finite decimal records. */
function parseNumbers(values: string[], count?: number): number[] {
  if (
    (count !== undefined && values.length !== count) ||
    values.some(
      value =>
        !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ||
        !Number.isFinite(Number(value))
    )
  )
    throw new Error('LUT: invalid numeric record');
  return values.map(Number);
}

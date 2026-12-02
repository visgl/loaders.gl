// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {
  Bool,
  Field,
  FixedSizeList,
  Float64,
  Int32,
  List,
  Struct,
  Table,
  Utf8,
  vectorFromArray
} from 'apache-arrow';
import type {DataType, Vector} from 'apache-arrow';
import type {SWMMTableName, SWMMTables} from '../swmm-types';

/** One tokenized data line of an `.inp` file. */
type InpLine = {
  /** Upper-case section name without brackets. */
  section: string;
  /** Tokens of the line after comment removal. */
  tokens: string[];
  /** Line text after comment removal, kept for the `unparsed` table. */
  text: string;
};

/** One node row before it is converted to Arrow columns. */
type NodeRecord = {
  /** Node name. */
  id: string;
  /** Node type: junction, outfall, divider or storage. */
  kind: SWMMNodeKind;
  /** Invert elevation. */
  invertElevation: number | null;
  /** Maximum depth. */
  maxDepth: number | null;
  /** Initial depth. */
  initialDepth: number | null;
  /** Surcharge depth. */
  surchargeDepth: number | null;
  /** Ponded area. */
  pondedArea: number | null;
  /** Type-specific value tokens that have no column, by attribute field name. */
  attributes: Record<string, string>;
};

/** One edge row before it is converted to Arrow columns. */
type EdgeRecord = {
  /** Link name. */
  id: string;
  /** Link type: conduit, pump, orifice, weir or outlet. */
  kind: SWMMLinkKind;
  /** Name of the upstream node. */
  sourceId: string;
  /** Name of the downstream node. */
  targetId: string;
  /** Link length. */
  length: number | null;
  /** Manning roughness. */
  roughness: number | null;
  /** Inlet offset. */
  inletOffset: number | null;
  /** Outlet offset. */
  outletOffset: number | null;
  /** Type-specific value tokens that have no column, by attribute field name. */
  attributes: Record<string, string>;
};

/** Cross-section row from the `[XSECTIONS]` section. */
type CrossSection = {
  /** Cross-section shape name. */
  shape: string;
  /** Geometry parameters `Geom1` to `Geom4`. */
  geometry: (number | null)[];
  /** Number of parallel barrels. */
  barrels: number | null;
};

/** One subcatchment row from `[SUBCATCHMENTS]` before it is converted to Arrow columns. */
type SubcatchmentRecord = {
  /** Subcatchment name. */
  id: string;
  /** Name of the rain gauge. */
  rainGage: string;
  /** Name of the outlet node or subcatchment. */
  outletId: string;
  /** Area. */
  area: number | null;
  /** Percent of impervious area. */
  imperviousPercent: number | null;
  /** Characteristic width of overland flow. */
  width: number | null;
  /** Average surface slope. */
  slope: number | null;
};

/** Roughness, depression storage and zero-impervious values from one `[SUBAREAS]` row. */
type SubareaRecord = {
  /** Manning roughness of the impervious area. */
  nImperv: number | null;
  /** Manning roughness of the pervious area. */
  nPerv: number | null;
  /** Depression storage of the impervious area. */
  sImperv: number | null;
  /** Depression storage of the pervious area. */
  sPerv: number | null;
  /** Percent of impervious area without depression storage. */
  percentZero: number | null;
};

/** One rain gauge row before it is converted to Arrow columns. */
type RainGaugeRecord = {
  /** Rain gauge name. */
  id: string;
  /** Rainfall data format, for example INTENSITY or VOLUME. */
  format: string;
  /** Recording interval. */
  interval: string;
  /** Snow catch deficiency factor. */
  snowCatch: number | null;
  /** Data source, for example `TIMESERIES Name` or `FILE Name`. */
  source: string;
};

/** One time series entry before it is converted to Arrow columns. */
type TimeSeriesRecord = {
  /** Time series name. */
  name: string;
  /** Date text, or null if the entry has none. */
  date: string | null;
  /** Time text, or the file name for a `FILE` series. */
  time: string;
  /** Value, or null for a `FILE` series. */
  value: number | null;
};

/** One `[OPTIONS]`, `[TITLE]` or `[MAP]` entry. */
type OptionRecord = {
  /** Section name: OPTIONS, TITLE or MAP. */
  section: string;
  /** Option name. */
  key: string;
  /** Option value text. */
  value: string;
};

/** Field names of the `[INFILTRATION]` parameters for each infiltration model (SWMM 5.2.4 infil.c). */
const INFILTRATION_FIELD_NAMES: Record<string, string[]> = {
  HORTON: ['maxRate', 'minRate', 'decay', 'dryTime', 'maxInfil'],
  MODIFIED_HORTON: ['maxRate', 'minRate', 'decay', 'dryTime', 'maxInfil'],
  GREEN_AMPT: ['suction', 'conductivity', 'initialDeficit'],
  MODIFIED_GREEN_AMPT: ['suction', 'conductivity', 'initialDeficit'],
  CURVE_NUMBER: ['curveNumber', 'conductivity', 'dryTime']
};

/** Number of leading parameter tokens that `infil_readParams` requires for each model. */
const INFILTRATION_REQUIRED_COUNT: Record<string, number> = {
  HORTON: 4,
  MODIFIED_HORTON: 4,
  GREEN_AMPT: 3,
  MODIFIED_GREEN_AMPT: 3,
  CURVE_NUMBER: 3
};

/** Node kinds, one per node section of the `.inp` file. */
type SWMMNodeKind = 'junction' | 'outfall' | 'storage' | 'divider';

/** Link kinds, one per link section of the `.inp` file. */
type SWMMLinkKind = 'conduit' | 'pump' | 'orifice' | 'weir' | 'outlet';

/**
 * Value type of one attribute field.
 * `float` becomes Float64, `int` becomes Int32, `boolean` becomes Bool (`YES` or `NO`)
 * and `string` becomes Utf8. A token that does not convert becomes null.
 */
type AttributeValueType = 'float' | 'int' | 'boolean' | 'string';

/** Attribute field names and value types, in column order, for each object kind. */
type AttributeFields<Kind extends string> = Record<Kind, Record<string, AttributeValueType>>;

/**
 * Type-specific node fields (SWMM 5.2 Users Manual, Appendix D).
 * Each kind is one child Struct of the `attributes` column. A junction has no type-specific fields.
 */
const NODE_ATTRIBUTE_FIELDS: AttributeFields<SWMMNodeKind> = {
  junction: {},
  outfall: {
    outfallType: 'string',
    fixedStage: 'float',
    tideCurve: 'string',
    stageSeries: 'string',
    gated: 'boolean',
    routeTo: 'string'
  },
  storage: {
    storageShape: 'string',
    curveId: 'string',
    parameter1: 'float',
    parameter2: 'float',
    parameter3: 'float',
    evaporationFraction: 'float',
    suction: 'float',
    conductivity: 'float',
    initialDeficit: 'float'
  },
  divider: {
    divertedLink: 'string',
    dividerType: 'string',
    curveId: 'string',
    minFlow: 'float',
    weirHeight: 'float',
    dischargeCoefficient: 'float'
  }
};

/**
 * Type-specific link fields (SWMM 5.2 Users Manual, Appendix D).
 * Each kind is one child Struct of the `attributes` column.
 */
const LINK_ATTRIBUTE_FIELDS: AttributeFields<SWMMLinkKind> = {
  conduit: {initialFlow: 'float', maxFlow: 'float'},
  pump: {
    pumpCurve: 'string',
    initialStatus: 'string',
    startupDepth: 'float',
    shutoffDepth: 'float'
  },
  orifice: {
    orificeType: 'string',
    dischargeCoefficient: 'float',
    gated: 'boolean',
    closeTime: 'float'
  },
  weir: {
    weirType: 'string',
    dischargeCoefficient: 'float',
    gated: 'boolean',
    endContractions: 'int',
    endCoefficient: 'float',
    surcharge: 'boolean',
    roadWidth: 'float',
    roadSurface: 'string',
    coefficientCurve: 'string'
  },
  outlet: {
    outletType: 'string',
    curveId: 'string',
    coefficient: 'float',
    exponent: 'float',
    gated: 'boolean'
  }
};

/** Infiltration model that SWMM uses when `[OPTIONS]` has no `INFILTRATION` entry. */
const DEFAULT_INFILTRATION_MODEL = 'HORTON';

/** Matches a date token such as `01/05/2024` or `JAN-05-2024`. */
const DATE_TOKEN_PATTERN = /^(\d+|[A-Za-z]{3,})[/-]\d+[/-]\d+$/;

/** Tokenizes one line: strips comments, splits on white space, keeps quoted names whole. */
function tokenizeLine(line: string): string[] {
  const commentIndex = line.indexOf(';');
  const content = commentIndex >= 0 ? line.slice(0, commentIndex) : line;
  const tokens: string[] = [];
  for (const match of content.matchAll(/"([^"]*)"|(\S+)/g)) {
    tokens.push(match[1] ?? match[2]);
  }
  return tokens;
}

/** Converts a token to a number. Returns null for a missing or non-numeric token. */
function parseNumber(token: string | undefined): number | null {
  if (token === undefined) return null;
  const value = Number(token);
  return Number.isFinite(value) ? value : null;
}

/** Builds an attribute record from named fields. Missing fields are skipped. */
function buildAttributes(names: string[], tokens: string[]): Record<string, string> {
  const attributes: Record<string, string> = {};
  names.forEach((name, index) => {
    if (tokens[index] !== undefined) attributes[name] = tokens[index];
  });
  return attributes;
}

/** Attribute field of the stage data token for each outfall type that has one. */
const OUTFALL_STAGE_FIELDS: Record<string, string> = {
  FIXED: 'fixedStage',
  TIDAL: 'tideCurve',
  TIMESERIES: 'stageSeries'
};

/** Attribute fields of the parameters that follow each divider type name. */
const DIVIDER_PARAMETER_FIELDS: Record<string, string[]> = {
  CUTOFF: ['minFlow'],
  TABULAR: ['curveId'],
  WEIR: ['minFlow', 'weirHeight', 'dischargeCoefficient'],
  OVERFLOW: []
};

/** Builds a node record from a node section line (SWMM 5.2 Users Manual, Appendix D). */
function buildNodeRecord(section: string, tokens: string[]): NodeRecord | null {
  const [id, elevation, ...rest] = tokens;
  if (id === undefined) return null;
  const base = {
    id,
    invertElevation: parseNumber(elevation),
    maxDepth: null,
    initialDepth: null,
    surchargeDepth: null,
    pondedArea: null
  };
  switch (section) {
    case 'JUNCTIONS':
      return {
        ...base,
        kind: 'junction',
        maxDepth: parseNumber(rest[0]),
        initialDepth: parseNumber(rest[1]),
        surchargeDepth: parseNumber(rest[2]),
        pondedArea: parseNumber(rest[3]),
        attributes: {}
      };
    case 'OUTFALLS': {
      // FIXED, TIDAL and TIMESERIES outfalls have a stage data token. FREE and NORMAL do not.
      const stageField = OUTFALL_STAGE_FIELDS[(rest[0] ?? '').toUpperCase()];
      return {
        ...base,
        kind: 'outfall',
        attributes: {
          ...buildAttributes(['outfallType'], rest),
          ...(stageField ? buildAttributes([stageField], rest.slice(1)) : {}),
          ...buildAttributes(['gated', 'routeTo'], rest.slice(stageField ? 2 : 1))
        }
      };
    }
    case 'STORAGE': {
      // A TABULAR storage unit has a curve name. The other shapes have three numbers.
      const isTabular = (rest[2] ?? '').toUpperCase() === 'TABULAR';
      const parameterCount = isTabular ? 1 : 3;
      return {
        ...base,
        kind: 'storage',
        maxDepth: parseNumber(rest[0]),
        initialDepth: parseNumber(rest[1]),
        surchargeDepth: parseNumber(rest[3 + parameterCount]),
        attributes: {
          ...buildAttributes(['storageShape'], rest.slice(2)),
          ...buildAttributes(
            isTabular ? ['curveId'] : ['parameter1', 'parameter2', 'parameter3'],
            rest.slice(3)
          ),
          ...buildAttributes(
            ['evaporationFraction', 'suction', 'conductivity', 'initialDeficit'],
            rest.slice(4 + parameterCount)
          )
        }
      };
    }
    case 'DIVIDERS': {
      const parameterFields = DIVIDER_PARAMETER_FIELDS[(rest[1] ?? '').toUpperCase()] ?? [];
      const depthTokens = rest.slice(2 + parameterFields.length);
      return {
        ...base,
        kind: 'divider',
        maxDepth: parseNumber(depthTokens[0]),
        initialDepth: parseNumber(depthTokens[1]),
        surchargeDepth: parseNumber(depthTokens[2]),
        pondedArea: parseNumber(depthTokens[3]),
        attributes: {
          ...buildAttributes(['divertedLink', 'dividerType'], rest),
          ...buildAttributes(parameterFields, rest.slice(2))
        }
      };
    }
    default:
      return null;
  }
}

/** Builds an edge record from a link section line (SWMM 5.2 Users Manual, Appendix D). */
function buildEdgeRecord(section: string, tokens: string[]): EdgeRecord | null {
  const [id, sourceId, targetId, ...rest] = tokens;
  if (id === undefined || sourceId === undefined || targetId === undefined) return null;
  const base = {
    id,
    sourceId,
    targetId,
    length: null,
    roughness: null,
    inletOffset: null,
    outletOffset: null
  };
  switch (section) {
    case 'CONDUITS':
      return {
        ...base,
        kind: 'conduit',
        length: parseNumber(rest[0]),
        roughness: parseNumber(rest[1]),
        inletOffset: parseNumber(rest[2]),
        outletOffset: parseNumber(rest[3]),
        attributes: buildAttributes(['initialFlow', 'maxFlow'], rest.slice(4))
      };
    case 'PUMPS':
      return {
        ...base,
        kind: 'pump',
        attributes: buildAttributes(
          ['pumpCurve', 'initialStatus', 'startupDepth', 'shutoffDepth'],
          rest
        )
      };
    case 'ORIFICES':
      return {
        ...base,
        kind: 'orifice',
        inletOffset: parseNumber(rest[1]),
        attributes: {
          ...buildAttributes(['orificeType'], rest),
          ...buildAttributes(['dischargeCoefficient', 'gated', 'closeTime'], rest.slice(2))
        }
      };
    case 'WEIRS':
      return {
        ...base,
        kind: 'weir',
        inletOffset: parseNumber(rest[1]),
        attributes: {
          ...buildAttributes(['weirType'], rest),
          ...buildAttributes(
            [
              'dischargeCoefficient',
              'gated',
              'endContractions',
              'endCoefficient',
              'surcharge',
              'roadWidth',
              'roadSurface',
              'coefficientCurve'
            ],
            rest.slice(2)
          )
        }
      };
    case 'OUTLETS': {
      // TABULAR outlets have a curve name. FUNCTIONAL outlets have a coefficient and an exponent.
      const outletType = rest[1] ?? '';
      const isFunctional = outletType.split('/')[0].toUpperCase() === 'FUNCTIONAL';
      return {
        ...base,
        kind: 'outlet',
        inletOffset: parseNumber(rest[0]),
        attributes: {
          ...buildAttributes(['outletType'], rest.slice(1)),
          ...(isFunctional
            ? buildAttributes(['coefficient', 'exponent', 'gated'], rest.slice(2))
            : buildAttributes(['curveId', 'gated'], rest.slice(2)))
        }
      };
    }
    default:
      return null;
  }
}

/** Splits `.inp` text into tokenized data lines tagged with their upper-case section name. */
function readInpLines(text: string): InpLine[] {
  const lines: InpLine[] = [];
  let section = '';
  for (const rawLine of text.split(/\r\n|\n|\r/)) {
    const tokens = tokenizeLine(rawLine);
    if (tokens.length === 0) continue;
    const header = /^\[(.+)\]$/.exec(tokens[0]);
    if (header && tokens.length === 1) {
      section = header[1].trim().toUpperCase();
      continue;
    }
    const commentIndex = rawLine.indexOf(';');
    const content = commentIndex >= 0 ? rawLine.slice(0, commentIndex) : rawLine;
    lines.push({section, tokens, text: content.trim()});
  }
  return lines;
}

/** Reads `Name X Y` tokens as a point. Returns null when the tokens are not a numeric point. */
function parsePoint(tokens: string[]): [number, number] | null {
  if (tokens.length < 3) return null;
  const x = parseNumber(tokens[1]);
  const y = parseNumber(tokens[2]);
  return x !== null && y !== null ? [x, y] : null;
}

/** Joins tokens into text. Tokens that contain white space are quoted again. */
function joinTokens(tokens: string[]): string {
  return tokens.map(token => (/\s/.test(token) ? `"${token}"` : token)).join(' ');
}

/**
 * Builds a subcatchment record from a `[SUBCATCHMENTS]` line.
 * Field order: Name RainGage Outlet Area %Imperv Width %Slope CurbLength (SnowPack).
 * `subcatch_readParams` requires 8 tokens.
 */
function buildSubcatchmentRecord(tokens: string[]): SubcatchmentRecord | null {
  if (tokens.length < 8) return null;
  return {
    id: tokens[0],
    rainGage: tokens[1],
    outletId: tokens[2],
    area: parseNumber(tokens[3]),
    imperviousPercent: parseNumber(tokens[4]),
    width: parseNumber(tokens[5]),
    slope: parseNumber(tokens[6])
  };
}

/**
 * Builds a subarea record from a `[SUBAREAS]` line.
 * Field order: Subcatch N-Imperv N-Perv S-Imperv S-Perv PctZero RouteTo (PctRouted).
 * `subcatch_readSubareaParams` requires 7 tokens.
 */
function buildSubareaRecord(tokens: string[]): SubareaRecord | null {
  if (tokens.length < 7) return null;
  return {
    nImperv: parseNumber(tokens[1]),
    nPerv: parseNumber(tokens[2]),
    sImperv: parseNumber(tokens[3]),
    sPerv: parseNumber(tokens[4]),
    percentZero: parseNumber(tokens[5])
  };
}

/**
 * Builds the JSON text of an `[INFILTRATION]` row, or null when the row has too few tokens.
 * A model keyword in the last token overrides the model from `[OPTIONS]` for this row.
 * Field order per model follows `infil_readParams`. The Horton `maxInfil` value is optional.
 */
function buildInfiltrationJson(tokens: string[], defaultModel: string): string | null {
  let model = defaultModel;
  let parameterTokens = tokens.slice(1);
  const lastToken = tokens[tokens.length - 1].toUpperCase();
  const isMethodToken = tokens.length > 1 && lastToken in INFILTRATION_FIELD_NAMES;
  if (isMethodToken) {
    model = lastToken;
    parameterTokens = parameterTokens.slice(0, -1);
  }
  const fieldNames = INFILTRATION_FIELD_NAMES[model];
  if (!fieldNames || parameterTokens.length < INFILTRATION_REQUIRED_COUNT[model]) return null;
  const attributes = buildAttributes(fieldNames, parameterTokens);
  if (isMethodToken) attributes.method = lastToken;
  return JSON.stringify(attributes);
}

/**
 * Builds a rain gauge record from a `[RAINGAGES]` line.
 * Field order: Name RainType RecdFreq SCF TIMESERIES SeriesName, or
 * Name RainType RecdFreq SCF FILE FileName Station Units (StartDate). `gage_readParams` requires 5 tokens.
 */
function buildRainGaugeRecord(tokens: string[]): RainGaugeRecord | null {
  if (tokens.length < 5) return null;
  return {
    id: tokens[0],
    format: tokens[1],
    interval: tokens[2],
    snowCatch: parseNumber(tokens[3]),
    source: joinTokens(tokens.slice(4))
  };
}

/**
 * Builds time series entries from a `[TIMESERIES]` line.
 * A line is `Name (Date) Time Value` and may repeat the `(Date) Time Value` group.
 * A date applies to its own `Time Value` pair only. A pair without a date gets `null`.
 * `Name FILE FileName` keeps the file name in `time`.
 */
function buildTimeSeriesRecords(tokens: string[]): TimeSeriesRecord[] | null {
  if (tokens.length < 3) return null;
  const name = tokens[0];
  if (tokens[1].toUpperCase() === 'FILE') {
    return [{name, date: null, time: tokens[2], value: null}];
  }
  const records: TimeSeriesRecord[] = [];
  let index = 1;
  while (index < tokens.length) {
    const date = DATE_TOKEN_PATTERN.test(tokens[index]) ? tokens[index++] : null;
    if (index + 1 >= tokens.length) return null;
    records.push({name, date, time: tokens[index], value: parseNumber(tokens[index + 1])});
    index += 2;
  }
  return records;
}

/** Builds an Arrow table from named column values and types. */
function buildTable(columns: Record<string, unknown[]>, types: Record<string, DataType>): Table {
  const vectors: Record<string, Vector> = {};
  for (const name of Object.keys(columns)) {
    vectors[name] = vectorFromArray(columns[name], types[name]);
  }
  return new Table(vectors);
}

/** Returns the Arrow type of one attribute value type. */
function getAttributeArrowType(valueType: AttributeValueType): DataType {
  switch (valueType) {
    case 'float':
      return new Float64();
    case 'int':
      return new Int32();
    case 'boolean':
      return new Bool();
    default:
      return new Utf8();
  }
}

/** Builds the `attributes` Struct type: one nullable child Struct per object kind. */
function buildAttributeStructType<Kind extends string>(
  fieldsByKind: AttributeFields<Kind>
): Struct {
  return new Struct(
    Object.entries<Record<string, AttributeValueType>>(fieldsByKind).map(
      ([kind, fields]) =>
        new Field(
          kind,
          new Struct(
            Object.entries(fields).map(
              ([name, valueType]) => new Field(name, getAttributeArrowType(valueType), true)
            )
          ),
          true
        )
    )
  );
}

/** Converts one attribute token to its value type. Returns null for a missing or invalid token. */
function convertAttributeToken(
  token: string | undefined,
  valueType: AttributeValueType
): string | number | boolean | null {
  if (token === undefined) return null;
  switch (valueType) {
    case 'float':
      return parseNumber(token);
    case 'int': {
      const value = parseNumber(token);
      return value !== null && Number.isInteger(value) && Math.abs(value) <= 2147483647
        ? value
        : null;
    }
    case 'boolean': {
      const keyword = token.toUpperCase();
      return keyword === 'YES' ? true : keyword === 'NO' ? false : null;
    }
    default:
      return token;
  }
}

/**
 * Builds the `attributes` value of one row.
 * The child Struct of the row kind holds the converted tokens. The child Structs of the other kinds are null.
 */
function buildAttributeValue<Kind extends string>(
  kind: Kind,
  tokens: Record<string, string>,
  fieldsByKind: AttributeFields<Kind>
): Record<string, Record<string, unknown> | null> {
  const value: Record<string, Record<string, unknown> | null> = {};
  for (const [candidateKind, fields] of Object.entries<Record<string, AttributeValueType>>(
    fieldsByKind
  )) {
    value[candidateKind] =
      candidateKind === kind
        ? Object.fromEntries(
            Object.entries(fields).map(([name, valueType]) => [
              name,
              convertAttributeToken(tokens[name], valueType)
            ])
          )
        : null;
  }
  return value;
}

/**
 * Builds the `nodes` table.
 * The first columns are the graph node columns `id`, `label` and `attributes`,
 * in the order and with the types of the other graph loaders. SWMM columns follow.
 */
function buildNodeTable(
  records: NodeRecord[],
  coordinates: Map<string, [number | null, number | null]>
): Table {
  const float = new Float64();
  return buildTable(
    {
      id: records.map(record => record.id),
      label: records.map(() => null),
      attributes: records.map(record =>
        buildAttributeValue(record.kind, record.attributes, NODE_ATTRIBUTE_FIELDS)
      ),
      kind: records.map(record => record.kind),
      invertElevation: records.map(record => record.invertElevation),
      maxDepth: records.map(record => record.maxDepth),
      initialDepth: records.map(record => record.initialDepth),
      surchargeDepth: records.map(record => record.surchargeDepth),
      pondedArea: records.map(record => record.pondedArea),
      x: records.map(record => coordinates.get(record.id)?.[0] ?? null),
      y: records.map(record => coordinates.get(record.id)?.[1] ?? null)
    },
    {
      id: new Utf8(),
      label: new Utf8(),
      attributes: buildAttributeStructType(NODE_ATTRIBUTE_FIELDS),
      kind: new Utf8(),
      invertElevation: float,
      maxDepth: float,
      initialDepth: float,
      surchargeDepth: float,
      pondedArea: float,
      x: float,
      y: float
    }
  );
}

/**
 * Builds the `edges` table.
 * The first columns are the graph edge columns `id`, `sourceId`, `targetId`, `directed`, `label`
 * and `attributes`, in the order and with the types of the other graph loaders. SWMM columns follow.
 * A SWMM link always goes from its inlet node to its outlet node, so `directed` is true.
 */
function buildEdgeTable(
  records: EdgeRecord[],
  crossSections: Map<string, CrossSection>,
  vertices: Map<string, [number, number][]>
): Table {
  const float = new Float64();
  /** Returns one geometry parameter of every edge, or null if the edge has no cross-section. */
  const geometry = (index: number) =>
    records.map(record => crossSections.get(record.id)?.geometry[index] ?? null);
  return buildTable(
    {
      id: records.map(record => record.id),
      sourceId: records.map(record => record.sourceId),
      targetId: records.map(record => record.targetId),
      directed: records.map(() => true),
      label: records.map(() => null),
      attributes: records.map(record =>
        buildAttributeValue(record.kind, record.attributes, LINK_ATTRIBUTE_FIELDS)
      ),
      kind: records.map(record => record.kind),
      length: records.map(record => record.length),
      roughness: records.map(record => record.roughness),
      inletOffset: records.map(record => record.inletOffset),
      outletOffset: records.map(record => record.outletOffset),
      shape: records.map(record => crossSections.get(record.id)?.shape ?? null),
      geom1: geometry(0),
      geom2: geometry(1),
      geom3: geometry(2),
      geom4: geometry(3),
      barrels: records.map(record => crossSections.get(record.id)?.barrels ?? null),
      vertices: records.map(record => vertices.get(record.id) ?? [])
    },
    {
      id: new Utf8(),
      sourceId: new Utf8(),
      targetId: new Utf8(),
      directed: new Bool(),
      label: new Utf8(),
      attributes: buildAttributeStructType(LINK_ATTRIBUTE_FIELDS),
      kind: new Utf8(),
      length: float,
      roughness: float,
      inletOffset: float,
      outletOffset: float,
      shape: new Utf8(),
      geom1: float,
      geom2: float,
      geom3: float,
      geom4: float,
      barrels: new Int32(),
      vertices: new List(
        new Field('item', new FixedSizeList(2, new Field('item', new Float64(), false)), false)
      )
    }
  );
}

/** Builds the `subcatchments` table. */
function buildSubcatchmentTable(
  records: SubcatchmentRecord[],
  subareas: Map<string, SubareaRecord>,
  infiltration: Map<string, string>,
  polygons: Map<string, [number, number][]>
): Table {
  const float = new Float64();
  /** Returns one `[SUBAREAS]` field of every subcatchment, or null if it has no row. */
  const subarea = (field: keyof SubareaRecord) =>
    records.map(record => subareas.get(record.id)?.[field] ?? null);
  return buildTable(
    {
      id: records.map(record => record.id),
      rainGage: records.map(record => record.rainGage),
      outletId: records.map(record => record.outletId),
      area: records.map(record => record.area),
      imperviousPercent: records.map(record => record.imperviousPercent),
      width: records.map(record => record.width),
      slope: records.map(record => record.slope),
      nImperv: subarea('nImperv'),
      nPerv: subarea('nPerv'),
      sImperv: subarea('sImperv'),
      sPerv: subarea('sPerv'),
      percentZero: subarea('percentZero'),
      infiltration: records.map(record => infiltration.get(record.id) ?? null),
      polygon: records.map(record => polygons.get(record.id) ?? [])
    },
    {
      id: new Utf8(),
      rainGage: new Utf8(),
      outletId: new Utf8(),
      area: float,
      imperviousPercent: float,
      width: float,
      slope: float,
      nImperv: float,
      nPerv: float,
      sImperv: float,
      sPerv: float,
      percentZero: float,
      infiltration: new Utf8(),
      polygon: new List(
        new Field('item', new FixedSizeList(2, new Field('item', new Float64(), false)), false)
      )
    }
  );
}

/** Builds the `raingages` table. */
function buildRainGaugeTable(records: RainGaugeRecord[]): Table {
  return buildTable(
    {
      id: records.map(record => record.id),
      format: records.map(record => record.format),
      interval: records.map(record => record.interval),
      snowCatch: records.map(record => record.snowCatch),
      source: records.map(record => record.source)
    },
    {
      id: new Utf8(),
      format: new Utf8(),
      interval: new Utf8(),
      snowCatch: new Float64(),
      source: new Utf8()
    }
  );
}

/** Builds the long-form `timeseries` table. */
function buildTimeSeriesTable(records: TimeSeriesRecord[]): Table {
  return buildTable(
    {
      name: records.map(record => record.name),
      date: records.map(record => record.date),
      time: records.map(record => record.time),
      value: records.map(record => record.value)
    },
    {name: new Utf8(), date: new Utf8(), time: new Utf8(), value: new Float64()}
  );
}

/** Builds the `options` table. */
function buildOptionTable(records: OptionRecord[]): Table {
  return buildTable(
    {
      section: records.map(record => record.section),
      key: records.map(record => record.key),
      value: records.map(record => record.value)
    },
    {section: new Utf8(), key: new Utf8(), value: new Utf8()}
  );
}

/**
 * Parses SWMM `.inp` text into Arrow tables.
 * Nodes, links, subcatchments, rain gauges, time series and options are parsed.
 * Other sections go to the `unparsed` table.
 * References to undeclared objects are kept and do not throw.
 */
export function parseSWMMInp(text: string): SWMMTables {
  const nodeRecords: NodeRecord[] = [];
  const edgeRecords: EdgeRecord[] = [];
  const coordinates = new Map<string, [number | null, number | null]>();
  const crossSections = new Map<string, CrossSection>();
  const vertices = new Map<string, [number, number][]>();
  const subcatchmentRecords: SubcatchmentRecord[] = [];
  const subareas = new Map<string, SubareaRecord>();
  const polygons = new Map<string, [number, number][]>();
  const infiltrationLines: InpLine[] = [];
  const rainGaugeRecords: RainGaugeRecord[] = [];
  const timeSeriesRecords: TimeSeriesRecord[] = [];
  const optionRecords: OptionRecord[] = [];
  let titleLineCount = 0;
  const unparsedSections: string[] = [];
  const unparsedLines: string[] = [];

  for (const inpLine of readInpLines(text)) {
    const {section, tokens, text: lineText} = inpLine;
    const subcatchmentRecord = section === 'SUBCATCHMENTS' ? buildSubcatchmentRecord(tokens) : null;
    const subareaRecord = section === 'SUBAREAS' ? buildSubareaRecord(tokens) : null;
    const rainGaugeRecord = section === 'RAINGAGES' ? buildRainGaugeRecord(tokens) : null;
    const timeSeriesEntries = section === 'TIMESERIES' ? buildTimeSeriesRecords(tokens) : null;
    const nodeRecord = buildNodeRecord(section, tokens);
    const edgeRecord = nodeRecord ? null : buildEdgeRecord(section, tokens);
    if (nodeRecord) {
      nodeRecords.push(nodeRecord);
    } else if (subcatchmentRecord) {
      subcatchmentRecords.push(subcatchmentRecord);
    } else if (subareaRecord) {
      subareas.set(tokens[0], subareaRecord);
    } else if (section === 'INFILTRATION' && tokens.length >= 2) {
      infiltrationLines.push(inpLine);
    } else if (section === 'POLYGONS' && parsePoint(tokens)) {
      const polygon = polygons.get(tokens[0]) ?? [];
      polygon.push(parsePoint(tokens) as [number, number]);
      polygons.set(tokens[0], polygon);
    } else if (rainGaugeRecord) {
      rainGaugeRecords.push(rainGaugeRecord);
    } else if (timeSeriesEntries) {
      timeSeriesRecords.push(...timeSeriesEntries);
    } else if (section === 'TITLE') {
      optionRecords.push({section, key: `line${++titleLineCount}`, value: lineText});
    } else if ((section === 'OPTIONS' || section === 'MAP') && tokens.length >= 2) {
      optionRecords.push({section, key: tokens[0], value: tokens.slice(1).join(' ')});
    } else if (edgeRecord) {
      edgeRecords.push(edgeRecord);
    } else if (section === 'COORDINATES' && tokens.length >= 3) {
      coordinates.set(tokens[0], [parseNumber(tokens[1]), parseNumber(tokens[2])]);
    } else if (section === 'VERTICES' && tokens.length >= 3) {
      const x = parseNumber(tokens[1]);
      const y = parseNumber(tokens[2]);
      if (x !== null && y !== null) {
        const linkVertices = vertices.get(tokens[0]) ?? [];
        linkVertices.push([x, y]);
        vertices.set(tokens[0], linkVertices);
      }
    } else if (section === 'XSECTIONS' && tokens.length >= 2) {
      crossSections.set(tokens[0], {
        shape: tokens[1],
        geometry: [2, 3, 4, 5].map(index => parseNumber(tokens[index])),
        barrels: parseNumber(tokens[6])
      });
    } else {
      unparsedSections.push(section);
      unparsedLines.push(lineText);
    }
  }

  // Keep rows for cross sections, coordinates and vertices of undeclared objects in `unparsed`.
  const declaredNodeIds = new Set(nodeRecords.map(record => record.id));
  const declaredLinkIds = new Set(edgeRecords.map(record => record.id));
  const declaredSubcatchmentIds = new Set(subcatchmentRecords.map(record => record.id));
  for (const {section, tokens, text: lineText} of readInpLines(text)) {
    const isOrphan =
      (section === 'XSECTIONS' && !declaredLinkIds.has(tokens[0])) ||
      (section === 'VERTICES' && !declaredLinkIds.has(tokens[0])) ||
      (section === 'COORDINATES' && !declaredNodeIds.has(tokens[0])) ||
      (section === 'SUBAREAS' &&
        buildSubareaRecord(tokens) &&
        !declaredSubcatchmentIds.has(tokens[0])) ||
      (section === 'POLYGONS' && parsePoint(tokens) && !declaredSubcatchmentIds.has(tokens[0]));
    if (isOrphan) {
      unparsedSections.push(section);
      unparsedLines.push(lineText);
    }
  }

  // Resolve [INFILTRATION] rows with the model from [OPTIONS]. Invalid or orphan rows go to `unparsed`.
  const modelOption = optionRecords.find(
    record => record.section === 'OPTIONS' && record.key.toUpperCase() === 'INFILTRATION'
  );
  const infiltrationModel = modelOption?.value.toUpperCase() ?? DEFAULT_INFILTRATION_MODEL;
  const infiltration = new Map<string, string>();
  for (const {tokens, text: lineText} of infiltrationLines) {
    const json = declaredSubcatchmentIds.has(tokens[0])
      ? buildInfiltrationJson(tokens, infiltrationModel)
      : null;
    if (json) {
      infiltration.set(tokens[0], json);
    } else {
      unparsedSections.push('INFILTRATION');
      unparsedLines.push(lineText);
    }
  }

  const tables: {name: SWMMTableName; table: Table}[] = [
    {name: 'nodes', table: buildNodeTable(nodeRecords, coordinates)},
    {name: 'edges', table: buildEdgeTable(edgeRecords, crossSections, vertices)},
    {
      name: 'subcatchments',
      table: buildSubcatchmentTable(subcatchmentRecords, subareas, infiltration, polygons)
    },
    {name: 'raingages', table: buildRainGaugeTable(rainGaugeRecords)},
    {name: 'timeseries', table: buildTimeSeriesTable(timeSeriesRecords)},
    {name: 'options', table: buildOptionTable(optionRecords)},
    {
      name: 'unparsed',
      table: buildTable(
        {section: unparsedSections, line: unparsedLines},
        {section: new Utf8(), line: new Utf8()}
      )
    }
  ];
  return {shape: 'tables', tables};
}

export {getSWMMTable} from './swmm-table-utils';

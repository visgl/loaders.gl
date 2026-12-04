import {WMTSLoaderMetadata} from './wmts-loader-metadata';
// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {ImageLoaderOptions} from '@loaders.gl/images/image';
import {ImageLoader} from '@loaders.gl/images/image';
import type {
  CoreAPI,
  DataSourceOptions,
  GetTileDataParameters,
  GetTileParameters,
  SourceLoader,
  TileGrid,
  TileGridMatrix,
  TileSource,
  TileSourceMetadata
} from '@loaders.gl/core/loader-utils';
import {DataSource} from '@loaders.gl/core/loader-utils';
import {getTileGridValidation, resolveTileGridTile} from '@loaders.gl/core/loader-utils/tile-grid';
import {parseXMLTextSync} from './lib/parsers/xml/parse-xml-text';
import type {
  WMTSCapabilities,
  WMTSTileMatrixSet,
  WMTSTileMatrix,
  WMTSLayer
} from './lib/parsers/wmts/parse-wmts-capabilities';
import {parseWMTSCapabilities} from './lib/parsers/wmts/parse-wmts-capabilities';
import {
  areServiceCRSEquivalent,
  getServiceCRSAxisOrder,
  hasWestingAndSouthingAxes,
  type ServiceCRS,
  type ServiceCRSAxisOrder
} from './crs-utils';
import {
  createTileGrid,
  createTileGridMatrix,
  getMetersPerUnit,
  getRequestedTileMatrix,
  getScaleDenominatorResolution,
  validateMetersPerUnit
} from './lib/tile-grid';

/** Options for a WMTS tile source. */
export type WMTSLoaderOptions = DataSourceOptions &
  ImageLoaderOptions & {
    wmts?: {
      /** WMTS layer identifier. */
      layer?: string;
      /** WMTS tile matrix set identifier. */
      tileMatrixSet?: string;
      /** WMTS style identifier. */
      style?: string;
      /** Tile MIME type. */
      format?: string;
      /** REST template containing `{TileMatrix}`, `{TileRow}`, and `{TileCol}`. */
      urlTemplate?: string;
      /** Feature-info MIME type; defaults to the first advertised format. */
      infoFormat?: string;
      /** Explicit KVP feature-info endpoint, overriding advertised operation metadata. */
      featureInfoUrl?: string;
      /** REST feature-info template containing tile coordinates and pixel placeholders {I}/{J}. */
      featureInfoUrlTemplate?: string;
      /** Dimension overrides and extra parameters. Generated request fields take precedence. */
      parameters?: Record<string, string>;
      /** Capabilities document or URL used to derive layer and tile matrix options. */
      capabilities?: WMTSCapabilities;
      /** URL used to load capabilities before async tile requests. */
      capabilitiesUrl?: string;
      /** Preferred coordinate reference system for matrix-set selection. */
      crs?: ServiceCRS;
      /**
       * Length of one CRS unit in meters, used to convert scale denominators to resolutions for
       * CRSs whose unit is not built in, such as UTM (`1`). CRS84, the built-in EPSG geographic
       * CRSs and Web Mercator always use their own units, whichever matrix set is selected.
       */
      metersPerUnit?: number | null;
      /**
       * Axis order of `TopLeftCorner` for every CRS. Overrides the built-in table of
       * latitude-first, northing-first and southing-first EPSG CRSs (see `getServiceCRSAxisOrder`).
       */
      axisOrder?: ServiceCRSAxisOrder;
    };
  };

/** Tile and zero-based pixel coordinates for a WMTS GetFeatureInfo query. */
export type WMTSGetFeatureInfoParameters = GetTileParameters & {
  /** Pixel column within the tile (OGC I), independent of screen coordinates. */
  pixelColumn: number;
  /** Pixel row within the tile (OGC J), independent of screen coordinates. */
  pixelRow: number;
  /** Per-request feature-info MIME type, overriding the configured or advertised default. */
  infoFormat?: string;
};

/** A WMTS source that fetches image tiles and feature information through REST or KVP requests. */
export class WMTSImageTileSource
  extends DataSource<string, WMTSLoaderOptions>
  implements TileSource
{
  /** MIME type rendered by the generic deck.gl tile adapter. */
  readonly mimeType = 'image/png';

  /** In-flight or successful capability request. */
  private _capabilitiesPromise: Promise<WMTSCapabilities | null> | null = null;
  /** Parsed capabilities used by synchronous URL generation. */
  private _capabilities: WMTSCapabilities | null = null;

  /** Creates a WMTS source. */
  constructor(url: string, options: WMTSLoaderOptions = {}, coreApi?: CoreAPI) {
    super(url, options, WMTSLoader.defaultOptions, coreApi);
    validateMetersPerUnit(options.wmts?.metersPerUnit, 'WMTS');
    this._capabilities = options.wmts?.capabilities || null;
    this.getTileData = this.getTileData.bind(this);
  }

  /** Returns metadata available from source options. */
  async getMetadata(): Promise<TileSourceMetadata> {
    const capabilities = await this._loadCapabilities();
    const layer = this._getLayer(capabilities);
    const wmts = this.options.wmts || {};
    const grid = this._getTileGrid(layer);
    return {
      format: wmts.format || layer?.formats[0] || 'image/png',
      name: wmts.layer || layer?.identifier || '',
      title: layer?.title,
      abstract: layer?.abstract || capabilities?.serviceIdentification?.abstract,
      boundingBox: layer?.bounds
        ? [
            [layer.bounds[0], layer.bounds[1]],
            [layer.bounds[2], layer.bounds[3]]
          ]
        : undefined,
      layer: {name: wmts.layer || layer?.identifier || '', layers: []},
      tileGrid: grid
    };
  }

  /** Fetches and decodes one tile; returns null outside advertised coverage without a tile fetch. */
  async getTile(parameters: GetTileParameters, signal?: AbortSignal): Promise<ImageBitmap | null> {
    validateTileIndices(parameters);
    await this._loadCapabilities();
    if (!this.isTileAvailable(parameters)) return null;
    const requestSignal = signal || parameters.signal;
    // Coverage is checked above, so the URL is built without validating the grid again.
    const response = await this.fetch(
      this._getRequestURL(parameters),
      requestSignal ? {signal: requestSignal} : undefined
    );
    if (!response.ok) {
      throw new Error(`WMTS tile request failed: ${response.status} ${response.statusText}`);
    }
    return (await this.coreApi.parse(
      await response.arrayBuffer(),
      ImageLoader,
      this.loadOptions
    )) as ImageBitmap;
  }

  /** Fetches a tile using the deck.gl-compatible request shape. */
  async getTileData(parameters: GetTileDataParameters): Promise<ImageBitmap | null> {
    return this.getTile(
      {...parameters.index, tileMatrix: parameters.tileMatrix, signal: parameters.signal},
      parameters.signal
    );
  }

  /**
   * Tests the selected layer's advertised tile coverage, not the existence of a tile on the server.
   * Await getMetadata() first when capabilities are supplied by URL. Invalid indices throw.
   * Missing limits use full matrix dimensions; no capabilities means coverage is unknown/allowed.
   */
  isTileAvailable(parameters: GetTileParameters): boolean {
    validateTileIndices(parameters);
    const layerName = parameters.layers ? String(parameters.layers) : this.options.wmts?.layer;
    const grid = this._getTileGrid(this._getLayer(this._capabilities, layerName));
    // Requests also reject malformed level geometry, which metadata reports without throwing.
    return !grid || resolveTileGridTile(grid, parameters) !== null;
  }

  /**
   * Converts the selected matrix set and its layer limits to the shared grid. Ambiguous matrix
   * IDs and malformed limits throw, as for OGC TileMatrixSet documents; malformed level values
   * are kept for inspection and `getTileGridValidation()` reports them as invalid. Recomputed on
   * each call, so that capabilities changed in place never give a stale grid.
   */
  private _getTileGrid(layer: WMTSLayer | undefined): TileGrid | undefined {
    const matrixSet = this._getTileMatrixSet(layer);
    const wmts = this.options.wmts;
    const grid = toTileGrid(matrixSet, wmts?.metersPerUnit, wmts?.axisOrder);
    if (!grid) return undefined;
    const limits = layer?.tileMatrixSetLinks.find(
      link => link.tileMatrixSet === matrixSet?.identifier
    )?.limits;
    if (limits !== undefined) {
      grid.limits = limits.map(limit => ({
        tileMatrix: limit.tileMatrix,
        minTileColumn: limit.minimumTileColumn,
        maxTileColumn: limit.maximumTileColumn,
        minTileRow: limit.minimumTileRow,
        maxTileRow: limit.maximumTileRow
      }));
    }
    const {issues} = getTileGridValidation(grid);
    if (
      issues.some(issue => issue.code === 'duplicate-matrix-id' || issue.code === 'invalid-limits')
    )
      throw new RangeError(
        `WMTS ${issues
          .filter(issue => issue.code !== 'missing-crs' && issue.code !== 'missing-geometry')
          .map(issue => issue.message)
          .join(' ')}`
      );
    return grid;
  }

  /** Builds a REST or KVP URL with dimension defaults; throws outside advertised tile coverage. */
  getTileURL(parameters: GetTileParameters): string {
    if (!this.isTileAvailable(parameters))
      throw new RangeError('WMTS tile is outside advertised coverage');
    return this._getRequestURL(parameters);
  }

  /**
   * Builds a feature-info URL for an available tile and valid pixel. Load URL-based metadata first.
   * Advertised per-level tile dimensions bound I/J; unknown dimensions are not guessed.
   */
  getFeatureInfoURL(parameters: WMTSGetFeatureInfoParameters): string {
    validateFeatureInfoIndices(parameters);
    if (!this.isTileAvailable(parameters))
      throw new RangeError('WMTS tile is outside advertised coverage');
    const layer = this._getLayer(
      this._capabilities,
      parameters.layers ? String(parameters.layers) : undefined
    );
    const tileMatrixSet = this._getTileMatrixSet(layer);
    const matrix = tileMatrixSet ? getTileMatrix(tileMatrixSet, parameters) : undefined;
    for (const [value, size] of [
      [parameters.pixelColumn, matrix?.tileWidth],
      [parameters.pixelRow, matrix?.tileHeight]
    ]) {
      if (size !== undefined) {
        if (!Number.isSafeInteger(size) || size < 1)
          throw new Error('WMTS tile dimensions require positive safe integers');
        if (value! >= size)
          throw new RangeError('WMTS feature-info pixel is outside tile dimensions');
      }
    }
    return this._getRequestURL(parameters, this._getFeatureInfoFormat(parameters, layer));
  }

  /** Returns native JSON for JSON formats, or unchanged response text for other formats. */
  async getFeatureInfo(
    parameters: WMTSGetFeatureInfoParameters,
    signal?: AbortSignal
  ): Promise<unknown | null> {
    const result = await this._getFeatureInfoResponse(parameters, signal);
    if (result === null) return null;
    const format = result.infoFormat.split(';')[0].trim().toLowerCase();
    return format === 'application/json' || format.endsWith('+json')
      ? JSON.parse(result.text)
      : result.text;
  }

  /** Fetches feature-info text, forwarding cancellation; unavailable tiles return null without a query. */
  async getFeatureInfoText(
    parameters: WMTSGetFeatureInfoParameters,
    signal?: AbortSignal
  ): Promise<string | null> {
    return (await this._getFeatureInfoResponse(parameters, signal))?.text ?? null;
  }

  /** Captures the negotiated format before fetching so later source-option updates cannot change decoding. */
  private async _getFeatureInfoResponse(
    parameters: WMTSGetFeatureInfoParameters,
    signal?: AbortSignal
  ): Promise<{
    /** Format sent with this request. */
    infoFormat: string;
    /** Unmodified service response text. */
    text: string;
  } | null> {
    validateFeatureInfoIndices(parameters);
    await this._loadCapabilities();
    if (!this.isTileAvailable(parameters)) return null;
    const url = this.getFeatureInfoURL(parameters);
    const layer = this._getLayer(
      this._capabilities,
      parameters.layers ? String(parameters.layers) : undefined
    );
    const infoFormat = this._getFeatureInfoFormat(parameters, layer);
    const requestSignal = signal || parameters.signal;
    const response = await this.fetch(url, requestSignal ? {signal: requestSignal} : undefined);
    const text = await response.text();
    checkFeatureInfoException(text);
    if (!response.ok)
      throw new Error(
        'WMTS feature-info request failed: ' + response.status + ' ' + response.statusText
      );
    return {text, infoFormat};
  }

  /** Selects an explicit or advertised format without silently substituting an unsupported format. */
  private _getFeatureInfoFormat(
    parameters: WMTSGetFeatureInfoParameters,
    layer: WMTSLayer | undefined
  ): string {
    const format =
      parameters.infoFormat ||
      this.options.wmts?.infoFormat ||
      layer?.infoFormats?.[0] ||
      layer?.resourceURLs.find(resource => resource.resourceType === 'FeatureInfo')?.format;
    if (!format)
      throw new Error(
        'Missing WMTS feature-info format; configure or load queryable layer metadata'
      );
    if (layer?.infoFormats?.length && !layer.infoFormats.includes(format))
      throw new Error('Unsupported WMTS feature-info format: ' + format);
    return format;
  }

  /** Shares tile identity, dimensions, and authoritative request parameters between both operations. */
  private _getRequestURL(
    parameters: GetTileParameters | WMTSGetFeatureInfoParameters,
    infoFormat?: string
  ): string {
    const featureInfo = infoFormat ? (parameters as WMTSGetFeatureInfoParameters) : undefined;
    const wmts = this.options.wmts || {};
    const layerName = parameters.layers ? String(parameters.layers) : wmts.layer;
    const layer = this._getLayer(this._capabilities, layerName);
    const format = parameters.format || wmts.format || layer?.formats[0] || 'image/png';
    const style =
      wmts.style ||
      layer?.styles.find(candidate => candidate.isDefault)?.identifier ||
      layer?.styles[0]?.identifier ||
      'default';
    const resourceURL = layer?.resourceURLs.find(
      resource =>
        (featureInfo
          ? resource.resourceType === 'FeatureInfo'
          : !resource.resourceType || resource.resourceType === 'tile') &&
        (!resource.format || resource.format === (infoFormat || format))
    );
    const urlTemplate =
      (featureInfo ? wmts.featureInfoUrlTemplate : wmts.urlTemplate) || resourceURL?.template;
    const tileMatrixSet = this._getTileMatrixSet(layer);
    // Without a known matrix set, an explicit identifier is used verbatim, otherwise `z`.
    const tileMatrixIdentifier =
      (tileMatrixSet && getTileMatrix(tileMatrixSet, parameters)?.identifier) ||
      parameters.tileMatrix ||
      String(parameters.z);
    const dimensionParameters = this._getDimensionParameters(layer);
    if (urlTemplate) {
      const replacements = mergeRequestParameters(dimensionParameters, {
        Layer: layerName || layer?.identifier || '',
        Style: style,
        Format: format,
        ...(featureInfo
          ? {
              InfoFormat: infoFormat!,
              I: String(featureInfo.pixelColumn),
              J: String(featureInfo.pixelRow)
            }
          : {}),
        TileMatrix: tileMatrixIdentifier,
        TileRow: String(parameters.y),
        TileCol: String(parameters.x),
        TileMatrixSet: tileMatrixSet?.identifier || wmts.tileMatrixSet || ''
      });
      const expandedURL = urlTemplate.replace(/\{([^{}]+)\}/g, (placeholder, key: string) => {
        const value = getRequestParameter(replacements, key);
        if (value === undefined) throw new Error(`Missing WMTS template parameter: ${key}`);
        return encodeURIComponent(value);
      });
      return featureInfo ? new URL(expandedURL, this.url).toString() : expandedURL;
    }
    if (featureInfo && !wmts.featureInfoUrl && this._capabilities?.featureInfoUrl === null)
      throw new Error(
        'WMTS metadata advertises no KVP feature-info endpoint; configure a query URL or REST template'
      );
    const endpoint = featureInfo
      ? wmts.featureInfoUrl || this._capabilities?.featureInfoUrl || this.url
      : this.url;
    const url = new URL(endpoint, this.url);
    const searchParameters = new URLSearchParams(
      mergeRequestParameters(dimensionParameters, {
        SERVICE: 'WMTS',
        REQUEST: featureInfo ? 'GetFeatureInfo' : 'GetTile',
        VERSION: '1.0.0',
        LAYER: layerName || layer?.identifier || '',
        STYLE: style,
        TILEMATRIXSET: tileMatrixSet?.identifier || wmts.tileMatrixSet || '',
        TILEMATRIX: tileMatrixIdentifier,
        TILEROW: String(parameters.y),
        TILECOL: String(parameters.x),
        FORMAT: format,
        ...(featureInfo
          ? {
              INFOFORMAT: infoFormat!,
              I: String(featureInfo.pixelColumn),
              J: String(featureInfo.pixelRow)
            }
          : {})
      })
    );
    for (const [key, value] of searchParameters) {
      for (const existingKey of [...url.searchParams.keys()]) {
        if (existingKey.toUpperCase() === key.toUpperCase()) url.searchParams.delete(existingKey);
      }
      url.searchParams.set(key, value);
    }
    return url.toString();
  }

  /** Applies explicit options, then endpoint dimensions, then advertised defaults. */
  private _getDimensionParameters(layer: WMTSLayer | undefined): Record<string, string> {
    let parameters = mergeRequestParameters(this.options.wmts?.parameters || {});
    const endpointParameters = Object.fromEntries(new URL(this.url).searchParams);
    for (const dimension of layer?.dimensions || []) {
      const value =
        getRequestParameter(parameters, dimension.identifier) ??
        getRequestParameter(endpointParameters, dimension.identifier) ??
        dimension.default;
      if (!dimension.identifier || value === undefined || !value.trim())
        throw new Error('Missing WMTS dimension value: ' + (dimension.identifier || '(unnamed)'));
      parameters = mergeRequestParameters(parameters, {[dimension.identifier]: value});
    }
    return parameters;
  }

  /** Loads and caches capabilities; failed requests can be retried. */
  private async _loadCapabilities(): Promise<WMTSCapabilities | null> {
    if (this._capabilitiesPromise) return this._capabilitiesPromise;
    const configuredCapabilities = this.options.wmts?.capabilities;
    const capabilitiesUrl = this.options.wmts?.capabilitiesUrl;
    this._capabilitiesPromise = configuredCapabilities
      ? Promise.resolve(configuredCapabilities)
      : capabilitiesUrl
        ? this.fetch(capabilitiesUrl).then(async response => {
            if (!response.ok)
              throw new Error(`WMTS capabilities request failed: ${response.status}`);
            return parseWMTSCapabilities(await response.text());
          })
        : Promise.resolve(null);
    try {
      this._capabilities = await this._capabilitiesPromise;
      return this._capabilities;
    } catch (error) {
      this._capabilitiesPromise = null;
      throw error;
    }
  }

  /** Resolves the requested layer and rejects unknown identifiers. */
  private _getLayer(
    capabilities: WMTSCapabilities | null,
    layerName: string | undefined = this.options.wmts?.layer
  ): WMTSLayer | undefined {
    const layer = capabilities?.contents.layers.find(
      candidate => !layerName || candidate.identifier === layerName
    );
    if (capabilities && layerName && !layer) throw new Error(`Unknown WMTS layer: ${layerName}`);
    return layer;
  }

  /** Selects a linked tile matrix set using an explicit identifier or compatible CRS. */
  private _getTileMatrixSet(layer: WMTSLayer | undefined) {
    const capabilities = this._capabilities;
    const wmts = this.options.wmts || {};
    const linkedIdentifiers = layer?.tileMatrixSetLinks.map(link => link.tileMatrixSet) || [];
    const candidates =
      capabilities?.contents.tileMatrixSets.filter(tileMatrixSet =>
        linkedIdentifiers.includes(tileMatrixSet.identifier)
      ) || [];
    const requestedCRS = wmts.crs;
    if (wmts.tileMatrixSet) {
      const selected = candidates.find(candidate => candidate.identifier === wmts.tileMatrixSet);
      if (capabilities && !selected)
        throw new Error(`WMTS matrix set is not linked to layer: ${wmts.tileMatrixSet}`);
      if (
        selected &&
        requestedCRS !== undefined &&
        !areServiceCRSEquivalent(requestedCRS, selected.supportedCRS)
      ) {
        throw new Error(`WMTS matrix set does not support ${requestedCRS}`);
      }
      return selected;
    }
    if (requestedCRS !== undefined && capabilities) {
      const selected = candidates.find(candidate =>
        areServiceCRSEquivalent(requestedCRS, candidate.supportedCRS)
      );
      if (!selected) throw new Error(`No linked WMTS matrix set supports ${requestedCRS}`);
      return selected;
    }
    if (candidates.length) return candidates[0];
    return undefined;
  }
}

/** Converts a WMTS matrix set into the shared tile-grid metadata shape. */
function toTileGrid(
  tileMatrixSet: WMTSTileMatrixSet | undefined,
  metersPerUnit?: number | null,
  axisOrder?: ServiceCRSAxisOrder
): TileGrid | undefined {
  if (!tileMatrixSet) return undefined;
  // Also checked here, since `setProps()` can change the option after construction.
  validateMetersPerUnit(metersPerUnit, 'WMTS');
  const crs = tileMatrixSet.supportedCRS;
  const unitMeters = getMetersPerUnit(crs, metersPerUnit);
  const swapAxes = getServiceCRSAxisOrder(crs, {axisOrder}) === 'yx';
  const reverseAxes = hasWestingAndSouthingAxes(crs);
  const grid = createTileGrid(
    crs,
    tileMatrixSet.matrices.map(matrix =>
      toTileGridMatrix(matrix, swapAxes, reverseAxes, unitMeters)
    )
  );
  if (reverseAxes) grid.nativeAxesWestingSouthing = true;
  return grid;
}

/** Converts one WMTS matrix, keeping only the fields the service advertises. */
function toTileGridMatrix(
  matrix: WMTSTileMatrix,
  swapAxes: boolean,
  reverseAxes: boolean,
  metersPerUnit: number | undefined
): TileGridMatrix {
  return createTileGridMatrix({
    id: matrix.identifier,
    resolution: getScaleDenominatorResolution(matrix.scaleDenominator, metersPerUnit),
    point: matrix.topLeftCorner,
    swapAxes,
    reverseAxes,
    tileWidth: matrix.tileWidth,
    tileHeight: matrix.tileHeight,
    matrixWidth: matrix.matrixWidth,
    matrixHeight: matrix.matrixHeight
  });
}

/** Selects the requested matrix; see `getRequestedTileMatrix()`. */
function getTileMatrix(
  tileMatrixSet: WMTSTileMatrixSet,
  parameters: Pick<GetTileParameters, 'z' | 'tileMatrix'>
): WMTSTileMatrix | undefined {
  return getRequestedTileMatrix(tileMatrixSet.matrices, matrix => matrix.identifier, parameters);
}

/** Rejects invalid indices before URL generation or network access; tiles never wrap implicitly. */
function validateTileIndices(parameters: GetTileParameters): void {
  for (const [name, value] of Object.entries({x: parameters.x, y: parameters.y, z: parameters.z})) {
    if (!Number.isSafeInteger(value) || value < 0)
      throw new RangeError('WMTS ' + name + ' must be a nonnegative safe integer');
  }
}

/** Rejects invalid tile/pixel coordinates before capabilities or feature-info fetches. */
function validateFeatureInfoIndices(parameters: WMTSGetFeatureInfoParameters): void {
  validateTileIndices(parameters);
  for (const value of [parameters.pixelColumn, parameters.pixelRow]) {
    if (!Number.isSafeInteger(value) || value < 0)
      throw new RangeError('WMTS feature-info pixels require nonnegative safe integers');
  }
}

/** Recognizes OWS exception reports even when the service responds with HTTP 200. */
function checkFeatureInfoException(text: string): void {
  const rootOffset = getExceptionReportRootOffset(text);
  if (rootOffset === undefined) return;
  const parsed = parseXMLTextSync(text.slice(rootOffset), {
    xml: {
      _parser: 'internal',
      removeNSPrefix: true,
      uncapitalizeKeys: true,
      textNodeName: '#text',
      parseTagValue: false
    }
  });
  const report = parsed.exceptionReport;
  if (report === undefined) return;
  const exceptions = Array.isArray(report?.exception) ? report.exception : [report?.exception];
  const messages = exceptions.map((exception: any) => {
    const values = Array.isArray(exception?.exceptionText)
      ? exception.exceptionText
      : [exception?.exceptionText];
    return (
      values
        .map((value: any) => (typeof value === 'object' ? value?.['#text'] : value))
        .filter(Boolean)
        .join('; ') ||
      exception?.exceptionCode ||
      'server error'
    );
  });
  throw new Error('WMTS feature-info: ' + messages.join('; '));
}

/** Returns the exception root offset after a linear scan of XML whitespace, comments and instructions. */
function getExceptionReportRootOffset(text: string): number | undefined {
  let offset = 0;
  while (offset < text.length) {
    while (offset < text.length && /\s/.test(text[offset])) offset++;
    const terminator = text.startsWith('<?', offset)
      ? '?>'
      : text.startsWith('<!--', offset)
        ? '-->'
        : undefined;
    if (!terminator) {
      return /^<(?:[^\s<>:]+:)?ExceptionReport(?:\s|\/?>)/.test(text.slice(offset))
        ? offset
        : undefined;
    }
    const ending = text.indexOf(terminator, offset + (terminator === '?>' ? 2 : 4));
    if (ending === -1) return undefined;
    offset = ending + terminator.length;
  }
  return undefined;
}

/** Merges case-insensitive KVP names so generated request fields cannot be overridden by extras. */
function mergeRequestParameters(...groups: Record<string, string>[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const group of groups) {
    for (const [name, value] of Object.entries(group)) {
      for (const existingName of Object.keys(result))
        if (existingName.toUpperCase() === name.toUpperCase()) delete result[existingName];
      result[name] = value;
    }
  }
  return result;
}

/** Looks up a dimension or template parameter without changing its value's case. */
function getRequestParameter(parameters: Record<string, string>, name: string): string | undefined {
  return Object.entries(parameters).find(([key]) => key.toUpperCase() === name.toUpperCase())?.[1];
}

/** Source loader for WMTS image tiles. */
export const WMTSLoader = {
  ...WMTSLoaderMetadata,
  createDataSourceSync: (url: string, options: WMTSLoaderOptions = {}, coreApi?: CoreAPI) =>
    new WMTSImageTileSource(url, options, coreApi)
} as const satisfies SourceLoader<WMTSImageTileSource>;

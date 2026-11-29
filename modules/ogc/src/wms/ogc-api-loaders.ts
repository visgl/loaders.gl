import {OGCAPITilesLoaderMetadata} from './ogc-api-loaders-metadata';
import {OGCAPIFeaturesLoaderMetadata} from './ogc-api-loaders-metadata';
// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {
  CoreAPI,
  DataSourceOptions,
  GetFeaturesParameters,
  GetTileDataParameters,
  GetTileParameters,
  SourceLoader,
  TileGrid,
  TileSource,
  TileSourceMetadata,
  VectorSource,
  VectorSourceData,
  VectorSourceMetadata
} from '@loaders.gl/core/loader-utils';
import {DataSource} from '@loaders.gl/core/loader-utils';
import type {GeoJSONTable, Schema} from '@loaders.gl/core/schema';
import {convertFeaturesToWKBArrowTable} from '@loaders.gl/core/arrow-geometry/feature-collection-to-arrow';
import {convertGeojsonToBinaryFeatureCollection} from '@loaders.gl/core/arrow-geometry/legacy-binary';
import {getServiceCRSAxisOrder, type ServiceCRSAxisOrder} from './crs-utils';
import type {
  OGCTileMatrixSet,
  OGCTileMatrixSetOptions
} from './lib/parsers/ogc-api/tile-matrix-set';
import {convertOGCTileMatrixSetToTileGrid} from './lib/parsers/ogc-api/tile-matrix-set';
import type {OGCTileMatrixLimits} from './lib/parsers/ogc-api/tile-matrix-limits';
import {
  convertOGCTileMatrixLimits,
  isOGCTileAvailable
} from './lib/parsers/ogc-api/tile-matrix-limits';
import {resolveTileGridTile} from '@loaders.gl/core/loader-utils/tile-grid';
import {getTileGridMatrixId, validateMetersPerUnit} from './lib/tile-grid';
import type {FeaturePaginationOptions, FeaturePage} from './feature-pagination';
import {
  addNextLinkHeader,
  collectFeaturePages,
  getPaginationOptions,
  iterateFeaturePages
} from './feature-pagination';

/** Options shared by the minimal OGC API source adapters. */
export type OGCAPILoaderOptions = DataSourceOptions & {
  /** Optional collection identifier for an OGC API Features source. */
  'ogc-api'?: {
    /** Collection to query. */
    collectionId?: string;
    /** Explicit tile template for the tiles adapter. */
    tileTemplate?: string;
    /**
     * Tile matrix set for the tiles adapter, as an OGC TileMatrixSet 2.0 document or the URL of
     * one. When set, `getMetadata()` reports it as `tileGrid`. When omitted, the tile matrix set
     * is discovered from the tileset that `tileTemplate` belongs to.
     */
    tileMatrixSet?: OGCTileMatrixSet | string;
    /** Inclusive availability limits; overrides discovered limits, including an empty list. */
    tileMatrixSetLimits?: OGCTileMatrixLimits[];
    /**
     * Set to `false` to skip discovery. `{tileMatrix}` is then the `tileMatrix` tile parameter,
     * otherwise `z`, which suits services whose matrix identifiers are zoom numbers. Default `true`.
     */
    discoverTileMatrixSet?: boolean;
    /** Length of one CRS unit in meters, for a tile matrix set given by scale denominators. */
    metersPerUnit?: number | null;
    /** Opt-in bounded pagination for getFeatures(); omitted keeps the single-page behavior. */
    pagination?: FeaturePaginationOptions;
    /**
     * Axis order for a Features `bbox` when `bbox-crs` is sent, or for a Tiles `pointOfOrigin`.
     * Overrides the built-in table of latitude-first and northing-first EPSG CRSs
     * (see `getServiceCRSAxisOrder`), and for Tiles also the declared `orderedAxes`.
     */
    axisOrder?: ServiceCRSAxisOrder;
  };
};

/** A small representation of an OGC API link. */
export type OGCAPILink = {href: string; rel?: string; type?: string; title?: string};

/** A minimal OGC API collection description. */
export type OGCAPICollection = {
  id: string;
  title?: string;
  description?: string;
  extent?: {spatial?: {bbox?: number[][]}; temporal?: unknown};
  crs?: string[];
  links?: OGCAPILink[];
};

/**
 * OGC API Tiles tileset metadata used to discover matrix geometry and availability.
 */
export type OGCAPITileset = {
  /** Human-readable tileset title. */
  title?: string;
  /** Inclusive coverage; omitted means unrestricted, empty means no available tiles. */
  tileMatrixSetLimits?: OGCTileMatrixLimits[];
  /** Identifier of the tile matrix set in this API's `/tileMatrixSets`. */
  tileMatrixSetId?: string;
  /** Registry URI of the tile matrix set. */
  tileMatrixSetURI?: string;
  /** Includes the `http://www.opengis.net/def/rel/ogc/1.0/tiling-scheme` link. */
  links?: OGCAPILink[];
  [key: string]: unknown;
};

/** One entry of an OGC API Tiles `/tileMatrixSets` list. */
export type OGCAPITileMatrixSetSummary = {
  id: string;
  title?: string;
  /** Registry URI of the tile matrix set. */
  uri?: string;
  links?: OGCAPILink[];
};

/** The normalized landing page returned by an OGC API service. */
export type OGCAPILandingPage = {
  title?: string;
  description?: string;
  links?: OGCAPILink[];
};

/** Minimal OGC API Features source. */
export class OGCAPIFeaturesSource
  extends DataSource<string, OGCAPILoaderOptions>
  implements VectorSource
{
  /** Creates an OGC API Features source. */
  constructor(url: string, options: OGCAPILoaderOptions = {}, coreApi?: CoreAPI) {
    super(url.replace(/\/$/, ''), options, OGCAPIFeaturesLoader.defaultOptions, coreApi);
  }

  /** Returns the landing page metadata. */
  async getLandingPage(): Promise<OGCAPILandingPage> {
    return (await this.fetchJSON(this.getServiceURL())) as OGCAPILandingPage;
  }

  /** Lists the feature collections advertised by the service. */
  async getCollections(): Promise<OGCAPICollection[]> {
    const response = (await this.fetchJSON(`${this.getServiceURL()}/collections`)) as {
      collections?: OGCAPICollection[];
    };
    return response.collections || [];
  }

  /** Returns normalized metadata for the selected collection. */
  async getMetadata(): Promise<VectorSourceMetadata> {
    const collections = await this.getCollections();
    const collection = this.getCollection(collections);
    return {
      name: collection?.id || this.getCollectionId(),
      title: collection?.title,
      abstract: collection?.description,
      keywords: [],
      layers: collection ? [toVectorLayer(collection)] : []
    };
  }

  /** Returns a minimal schema; OGC API schema extensions remain optional. */
  async getSchema(): Promise<Schema> {
    return {fields: [], metadata: {}};
  }

  /** Fetches one page, or gathers advertised pages when ogc-api.pagination is configured. */
  async getFeatures(parameters: GetFeaturesParameters): Promise<VectorSourceData> {
    const geoJSONTable = this.options['ogc-api']?.pagination
      ? await collectFeaturePages(this.getFeaturesInPages(parameters))
      : (await this.fetchFeaturePage(this.getFeaturesURL(parameters), parameters.signal)).table;
    switch (parameters.format || 'geojson') {
      case 'binary':
        return convertGeojsonToBinaryFeatureCollection(geoJSONTable.features);
      case 'arrow':
        return convertFeaturesToWKBArrowTable(geoJSONTable.features, {
          encodingPreference: parameters.geoarrow?.encodingPreference
        });
      case 'geojson':
      default:
        return geoJSONTable;
    }
  }

  /**
   * Yields GeoJSON pages by following advertised body or HTTP-header next links.
   * Does not invent offset parameters. Page requests are sequential and independently bounded.
   * Unknown totals remain unknown, so managed coverage still requires count evidence.
   */
  getFeaturesInPages(
    parameters: GetFeaturesParameters,
    options: FeaturePaginationOptions = this.options['ogc-api']?.pagination || {}
  ): AsyncIterable<GeoJSONTable> {
    const limits = getPaginationOptions(options);
    const url = new URL(this.getFeaturesURL(parameters));
    url.searchParams.set('limit', String(limits.pageSize));
    return iterateFeaturePages(
      url.toString(),
      pageURL => this.fetchFeaturePage(pageURL, parameters.signal),
      limits,
      parameters.signal,
      (_url, _table, featureCount, matched) => {
        if (matched !== undefined && featureCount < matched)
          throw new Error(
            'OGC API Features pagination ended before numberMatched without a next link'
          );
        return undefined;
      }
    );
  }

  /** Builds a bounded items URL, preserving endpoint query parameters. */
  private getFeaturesURL(parameters: GetFeaturesParameters): string {
    const url = new URL(this.url);
    const collectionId = this.getCollectionId(parameters.layers);
    url.pathname = /\/collections\/[^/]+\/?$/.test(url.pathname)
      ? `${url.pathname.replace(/\/$/, '')}/items`
      : `${url.pathname.replace(/\/$/, '')}/collections/${encodeURIComponent(collectionId)}/items`;
    const requestCrs = parameters.requestCrs || parameters.crs;
    const axisOrder = this.options['ogc-api']?.axisOrder;
    url.searchParams.set(
      'bbox',
      flattenBoundingBox(parameters.boundingBox, requestCrs, axisOrder).join(',')
    );
    if (parameters.crs) url.searchParams.set('crs', parameters.crs);
    if (requestCrs) url.searchParams.set('bbox-crs', requestCrs);
    return url.toString();
  }

  /** Fetches one validated page, retaining body links and HTTP Link-header pagination. */
  private async fetchFeaturePage(url: string, signal?: AbortSignal): Promise<FeaturePage> {
    const response = await this.fetch(url, {
      headers: {Accept: 'application/geo+json, application/json;q=0.9'},
      signal
    });
    if (!response.ok) throw new Error(`OGC API request failed: ${response.status}`);
    const json = await response.json();
    if (!isFeatureCollection(json) || !Array.isArray(json.features))
      throw new Error('OGC API Features response was not a GeoJSON FeatureCollection');
    return {
      table: addNextLinkHeader(
        {shape: 'geojson-table', ...json} as GeoJSONTable,
        response.headers.get('link')
      ),
      url: response.url || url
    };
  }

  /** Fetches and decodes a JSON representation from the service. */
  private async fetchJSON(
    url: string,
    accept = 'application/json',
    signal?: AbortSignal
  ): Promise<unknown> {
    const response = await this.fetch(url, {headers: {Accept: accept}, signal});
    if (!response.ok) throw new Error(`OGC API request failed: ${response.status}`);
    return response.json();
  }

  /** Selects the requested collection from a collections response. */
  private getCollection(collections: OGCAPICollection[]): OGCAPICollection | undefined {
    const collectionId = this.getCollectionId();
    return collections.find(collection => collection.id === collectionId) || collections[0];
  }

  /** Returns the configured collection identifier or the first URL collection segment. */
  private getCollectionId(layers?: string | string[]): string {
    const configuredId = this.options['ogc-api']?.collectionId;
    const layerId = Array.isArray(layers) ? layers[0] : layers;
    if (configuredId || layerId) return configuredId || layerId!;
    const match = this.url.match(/\/collections\/([^/]+)/);
    if (match) return decodeURIComponent(match[1]);
    return '';
  }

  /** Returns the service root for both landing-page and collection URLs. */
  private getServiceURL(): string {
    return this.url.replace(/\/collections\/[^/]+$/, '');
  }
}

/** Source loader for minimal OGC API Features support. */
export const OGCAPIFeaturesLoader = {
  ...OGCAPIFeaturesLoaderMetadata,
  createDataSourceSync: (url: string, options: OGCAPILoaderOptions = {}, coreApi?: CoreAPI) =>
    new OGCAPIFeaturesSource(url, options, coreApi)
} as const satisfies SourceLoader<OGCAPIFeaturesSource>;

/** Minimal OGC API Tiles source that follows a discovered tile template. */
export class OGCAPITilesSource
  extends DataSource<string, OGCAPILoaderOptions>
  implements TileSource
{
  /** Converted tile matrix set and the options it was loaded or discovered with. */
  private _tileGridCache: {
    /** Configured matrix document or URL used by this request. */
    tileMatrixSet: OGCTileMatrixSet | string | undefined;
    /** Configured coverage override used by this request. */
    tileMatrixSetLimits: OGCTileMatrixLimits[] | undefined;
    /** Unit conversion used by this request. */
    metersPerUnit: number | null | undefined;
    /** Axis order override used by this request. */
    axisOrder: ServiceCRSAxisOrder | undefined;
    /** Template the matrix set is discovered from; undefined when it is configured or not discovered. */
    tileTemplate: string | undefined;
    /** Shared in-flight or fulfilled matrix request. */
    promise: Promise<TileGrid | undefined>;
    /** The converted grid, once available. */
    tileGrid?: TileGrid;
  } | null = null;

  /** Creates an OGC API Tiles source. */
  constructor(url: string, options: OGCAPILoaderOptions = {}, coreApi?: CoreAPI) {
    super(url.replace(/\/$/, ''), options, OGCAPITilesLoader.defaultOptions, coreApi);
    validateMetersPerUnit(options['ogc-api']?.metersPerUnit, 'OGC API Tiles');
  }

  /** Updates options. A new `tileMatrixSet` document replaces the old one instead of merging. */
  override setProps(options: OGCAPILoaderOptions): void {
    super.setProps(options);
    const ogcAPIOptions = options['ogc-api'];
    if (ogcAPIOptions && 'tileMatrixSet' in ogcAPIOptions) {
      this.options['ogc-api'] = {
        ...this.options['ogc-api'],
        tileMatrixSet: ogcAPIOptions.tileMatrixSet
      };
    }
  }

  /** Returns basic tileset metadata from the service landing page and configured matrix set. */
  async getMetadata(): Promise<TileSourceMetadata> {
    const [landingPage, tileGrid] = await Promise.all([
      this.fetchJSON(this.url) as Promise<OGCAPILandingPage>,
      this.getTileGrid()
    ]);
    const tileLink = landingPage.links?.find(link => link.rel?.includes('tileset'));
    return {
      name: landingPage.title || '',
      title: landingPage.title,
      format: tileLink?.type,
      ...(tileGrid ? {tileGrid} : {})
    };
  }

  /** Lists the tile matrix sets the API advertises at `/tileMatrixSets`. */
  async getTileMatrixSets(): Promise<OGCAPITileMatrixSetSummary[]> {
    const response = (await this.fetchJSON(resolveLink('tileMatrixSets', this.url))) as {
      tileMatrixSets?: OGCAPITileMatrixSetSummary[];
    };
    return Array.isArray(response?.tileMatrixSets) ? response.tileMatrixSets : [];
  }

  /** Fetches one tile matrix set from `/tileMatrixSets/{tileMatrixSetId}`. */
  async getTileMatrixSet(tileMatrixSetId: string): Promise<OGCTileMatrixSet> {
    return (await this.fetchJSON(this.getTileMatrixSetIdURL(tileMatrixSetId))) as OGCTileMatrixSet;
  }

  /** Returns the URL of `/tileMatrixSets/{tileMatrixSetId}`. */
  private getTileMatrixSetIdURL(tileMatrixSetId: string): string {
    return resolveLink(`tileMatrixSets/${encodeURIComponent(tileMatrixSetId)}`, this.url);
  }

  /**
   * Returns the configured or discovered tile matrix set as a tile grid. The result is reused until
   * the options change, and concurrent callers share one request. A failed load or discovery
   * rejects, and is retried on the next call.
   */
  private getTileGrid(): Promise<TileGrid | undefined> {
    const key = this.getTileGridKey();
    const cache = this._tileGridCache;
    if (cache && isSameTileGridKey(cache, key)) {
      return cache.promise;
    }
    const {tileMatrixSet, tileMatrixSetLimits, metersPerUnit, axisOrder, tileTemplate} = key;
    const gridOptions = {metersPerUnit, axisOrder};
    const promise = tileMatrixSet
      ? this.loadTileGrid(tileMatrixSet, gridOptions, tileMatrixSetLimits)
      : this.discoverTileGrid(tileTemplate, gridOptions, tileMatrixSetLimits).catch(error => {
          throw new Error(
            `OGC API Tiles could not discover the tile matrix set: ${(error as Error)?.message}`,
            {cause: error}
          );
        });
    const newCache: NonNullable<OGCAPITilesSource['_tileGridCache']> = {...key, promise};
    this._tileGridCache = newCache;
    newCache.promise.then(
      tileGrid => {
        newCache.tileGrid = tileGrid;
      },
      () => {
        if (this._tileGridCache === newCache) this._tileGridCache = null;
      }
    );
    return newCache.promise;
  }

  /**
   * The options a tile grid depends on. `tileTemplate` is set only when the matrix set is
   * discovered from it: a configured matrix set or `discoverTileMatrixSet: false` disables discovery.
   */
  private getTileGridKey() {
    const {
      tileMatrixSet,
      tileMatrixSetLimits,
      metersPerUnit,
      axisOrder,
      tileTemplate,
      discoverTileMatrixSet
    } = this.options['ogc-api'] || {};
    const discover = !tileMatrixSet && discoverTileMatrixSet !== false;
    return {
      tileMatrixSet,
      tileMatrixSetLimits,
      metersPerUnit,
      axisOrder,
      tileTemplate: discover ? tileTemplate : undefined
    };
  }

  /** Whether the tile matrix set is configured or discovered, rather than absent. */
  private requiresTileGrid(): boolean {
    const {tileMatrixSet, tileTemplate} = this.getTileGridKey();
    return Boolean(tileMatrixSet || (tileTemplate && getTilesetURL(tileTemplate)));
  }

  /**
   * Discovers the tile matrix set of the tileset that a `{tileMatrix}` template belongs to. The
   * tileset metadata is the template path before `/{tileMatrix}`, as OGC API Tiles lays out tile
   * resources. Its tiling-scheme link is followed; otherwise `tileMatrixSetId` is looked up in
   * `/tileMatrixSets`, and a `tileMatrixSetURI` is matched against the `/tileMatrixSets` list.
   * Resolves to undefined when the template has no `{tileMatrix}`, and rejects when the tileset
   * or its tile matrix set cannot be loaded.
   */
  private async discoverTileGrid(
    tileTemplate: string | undefined,
    gridOptions: OGCTileMatrixSetOptions,
    configuredLimits: OGCTileMatrixLimits[] | undefined
  ): Promise<TileGrid | undefined> {
    // Find the tileset path before resolving, since URL parsing may percent-encode the braces.
    const tilesetPath = tileTemplate && getTilesetURL(tileTemplate);
    if (!tilesetPath) return applyTileMatrixLimits(undefined, configuredLimits);
    const tilesetUrl = resolveLink(tilesetPath, this.url);
    const tileset = (await this.fetchJSON(tilesetUrl)) as OGCAPITileset;
    const tileMatrixSetUrl = await this.getTileMatrixSetURL(tileset, tilesetUrl);
    const document = (await this.fetchJSON(tileMatrixSetUrl)) as OGCTileMatrixSet;
    return applyTileMatrixLimits(
      convertOGCTileMatrixSetToTileGrid(document, gridOptions),
      configuredLimits === undefined ? tileset.tileMatrixSetLimits : configuredLimits
    );
  }

  /** Returns the URL of the tile matrix set a tileset uses. */
  private async getTileMatrixSetURL(tileset: OGCAPITileset, tilesetUrl: string): Promise<string> {
    const link = findJSONLink(tileset?.links, isTilingSchemeRel);
    if (link) return resolveDocumentLink(link.href, tilesetUrl);
    if (typeof tileset?.tileMatrixSetId === 'string' && tileset.tileMatrixSetId) {
      return this.getTileMatrixSetIdURL(tileset.tileMatrixSetId);
    }
    if (typeof tileset?.tileMatrixSetURI === 'string' && tileset.tileMatrixSetURI) {
      const listUrl = resolveLink('tileMatrixSets', this.url);
      const summary = (await this.getTileMatrixSets()).find(
        candidate => candidate.uri === tileset.tileMatrixSetURI
      );
      const selfLink = findJSONLink(summary?.links, rel => rel === 'self');
      if (selfLink) return resolveDocumentLink(selfLink.href, listUrl);
      if (summary?.id) return this.getTileMatrixSetIdURL(summary.id);
      throw new Error(`${tileset.tileMatrixSetURI} is not listed in ${listUrl}`);
    }
    throw new Error(`${tilesetUrl} names no tile matrix set`);
  }

  /**
   * Returns the tile grid if it is available without waiting: an inline document is converted
   * immediately, while a document given as a URL or discovered is available once loaded.
   */
  private getLoadedTileGrid(): TileGrid | undefined {
    const tileMatrixSet = this.options['ogc-api']?.tileMatrixSet;
    const cache = this._tileGridCache;
    if (cache?.tileGrid && isSameTileGridKey(cache, this.getTileGridKey())) return cache.tileGrid;
    if (tileMatrixSet && typeof tileMatrixSet !== 'string') {
      return applyTileMatrixLimits(
        convertOGCTileMatrixSetToTileGrid(tileMatrixSet, {
          metersPerUnit: this.options['ogc-api']?.metersPerUnit,
          axisOrder: this.options['ogc-api']?.axisOrder
        }),
        this.options['ogc-api']?.tileMatrixSetLimits
      );
    }
    return this.requiresTileGrid()
      ? undefined
      : applyTileMatrixLimits(undefined, this.options['ogc-api']?.tileMatrixSetLimits);
  }

  /** Converts a tile matrix set, fetching it first when given as a URL. */
  private async loadTileGrid(
    tileMatrixSet: OGCTileMatrixSet | string | undefined,
    gridOptions: OGCTileMatrixSetOptions,
    limits: OGCTileMatrixLimits[] | undefined
  ): Promise<TileGrid | undefined> {
    if (!tileMatrixSet) return undefined;
    const document =
      typeof tileMatrixSet === 'string'
        ? ((await this.fetchJSON(resolveLink(tileMatrixSet, this.url))) as OGCTileMatrixSet)
        : tileMatrixSet;
    return applyTileMatrixLimits(convertOGCTileMatrixSetToTileGrid(document, gridOptions), limits);
  }

  /** Fetches raw bytes for one tile from an advertised template. */
  async getTile(parameters: GetTileParameters): Promise<ArrayBuffer | null> {
    if (parameters.signal?.aborted)
      throw new DOMException('The operation was aborted', 'AbortError');
    // The matrix identifier in the URL comes from the configured or discovered tile matrix set.
    const tileGrid = await this.getTileGrid();
    if (!isOGCTileAvailable(parameters, tileGrid)) return null;
    const url = this.getTileURL(parameters);
    const response = await this.fetch(url, {
      headers: {Accept: 'application/octet-stream'},
      signal: parameters.signal
    });
    if (!response.ok) throw new Error(`OGC API Tiles request failed: ${response.status}`);
    return response.arrayBuffer();
  }

  /** Fetches a tile using the deck.gl-compatible request shape. */
  async getTileData(parameters: GetTileDataParameters): Promise<ArrayBuffer | null> {
    return this.getTile({
      ...parameters.index,
      tileMatrix: parameters.tileMatrix,
      signal: parameters.signal
    });
  }

  /** Checks advertised coverage; load remote metadata with getMetadata() first. */
  isTileAvailable(parameters: GetTileParameters): boolean {
    const tileGrid = this.getLoadedTileGrid();
    if (!tileGrid && this.requiresTileGrid()) {
      throw new Error(
        'OGC API Tiles has not loaded its tile matrix set; await getMetadata() before isTileAvailable()'
      );
    }
    return isOGCTileAvailable(parameters, tileGrid);
  }

  /**
   * Expands a `{tileMatrix}`, `{tileRow}`, and `{tileCol}` template. `{tileMatrix}` is
   * `parameters.tileMatrix` when given, otherwise the identifier of the matrix whose id equals
   * `z`, otherwise the matrix at index `z`. With a tile matrix set, a matrix it does not contain
   * throws a `RangeError`. A matrix set given by URL or discovered must be loaded first, by
   * `getMetadata()` or `getTile()`; until then this throws rather than using `z`. Only without a
   * matrix set (no `{tileMatrix}` to discover, or `discoverTileMatrixSet: false`) is
   * `{tileMatrix}` the explicit identifier or `z`. `{z}` is always the number.
   */
  getTileURL(parameters: GetTileParameters): string {
    const template = this.options['ogc-api']?.tileTemplate;
    if (!template) throw new Error('OGC API Tiles requires ogc-api.tileTemplate');
    const loadedGrid = this.getLoadedTileGrid();
    const resolvedParameters = resolveTileGridTile(loadedGrid, parameters);
    if (!resolvedParameters) {
      throw new RangeError('OGC tile is outside advertised coverage');
    }
    // XYZ placeholders keep numeric z; only OGC placeholders substitute a matrix identifier.
    let tileMatrixId = '';
    if (template.includes('{tileMatrix}')) {
      const tileGrid = this.getLoadedTileGrid();
      if (!tileGrid && parameters.tileMatrix === undefined && this.requiresTileGrid()) {
        throw new Error(
          'OGC API Tiles has not loaded its tile matrix set; await getMetadata() before getTileURL()'
        );
      }
      tileMatrixId = getTileGridMatrixId(tileGrid, parameters);
    }
    const tileUrl = template
      .replaceAll('{tileMatrix}', encodeURIComponent(tileMatrixId))
      .replaceAll('{tileRow}', String(parameters.y))
      .replaceAll('{tileCol}', String(resolvedParameters.x))
      .replaceAll('{z}', String(parameters.z))
      .replaceAll('{y}', String(parameters.y))
      .replaceAll('{x}', String(resolvedParameters.x));
    return resolveLink(tileUrl, this.url);
  }

  private async fetchJSON(url: string): Promise<unknown> {
    const response = await this.fetch(url, {headers: {Accept: 'application/json'}});
    if (!response.ok) throw new Error(`OGC API request failed: ${response.status}`);
    return response.json();
  }
}

/** Source loader for minimal OGC API Tiles support. */
export const OGCAPITilesLoader = {
  ...OGCAPITilesLoaderMetadata,
  createDataSourceSync: (url: string, options: OGCAPILoaderOptions = {}, coreApi?: CoreAPI) =>
    new OGCAPITilesSource(url, options, coreApi)
} as const satisfies SourceLoader<OGCAPITilesSource>;

/**
 * Resolves a link against a landing page treated as a directory, so `tileMatrixSets/x` under
 * `https://host/api` becomes `https://host/api/tileMatrixSets/x`. Absolute links are returned
 * unchanged, and a relative landing page stays relative.
 */
function resolveLink(link: string, landingPageUrl: string): string {
  return resolveDocumentLink(link, landingPageUrl, true);
}

/**
 * Resolves a link found in a document against the document URL, as browsers do. With
 * `asDirectory`, the URL is treated as a directory. A relative document URL stays relative.
 */
function resolveDocumentLink(link: string, documentUrl: string, asDirectory = false): string {
  if (/^[a-z][a-z\d+.-]*:/i.test(link)) return link;
  const placeholderOrigin = 'http://placeholder.invalid';
  const isAbsolute = /^[a-z][a-z\d+.-]*:/i.test(documentUrl);
  const isPathRelative = !isAbsolute && !documentUrl.startsWith('/');
  // Anchor relative paths deeply enough that URL normalization preserves every leading ../.
  // The marker cannot occur in either input, so it cannot be mistaken for a real path segment.
  let anchorSegment = '__loaders_relative_base__';
  while (documentUrl.includes(anchorSegment) || link.includes(anchorSegment)) anchorSegment += '_';
  const anchorDepth = documentUrl.split('/').length + link.split('/').length + 1;
  const anchorPath = isPathRelative ? `/${`${anchorSegment}/`.repeat(anchorDepth)}` : '/';
  const base = new URL(documentUrl, `${placeholderOrigin}${anchorPath}`);
  if (asDirectory && !base.pathname.endsWith('/')) base.pathname += '/';
  const resolved = new URL(link, base);
  if (isAbsolute) return resolved.href;
  if (
    resolved.origin !== placeholderOrigin ||
    documentUrl.startsWith('//') ||
    link.startsWith('//')
  ) {
    return `//${resolved.host}${resolved.pathname}${resolved.search}${resolved.hash}`;
  }
  if (isPathRelative && !link.startsWith('/')) {
    const segments = resolved.pathname.slice(1).split('/');
    let preservedDepth = 0;
    while (segments[preservedDepth] === anchorSegment) preservedDepth++;
    const relativePath =
      '../'.repeat(anchorDepth - preservedDepth) + segments.slice(preservedDepth).join('/');
    // ./ also protects a leading colon or slash from being interpreted as a scheme or root.
    const pathname = relativePath.startsWith('../') ? relativePath : `./${relativePath}`;
    return `${pathname}${resolved.search}${resolved.hash}`;
  }
  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}

/**
 * Returns the tileset metadata URL for an OGC tile template: the path before `/{tileMatrix}`,
 * keeping query parameters other than the `f` format selector. Undefined for other templates.
 */
function getTilesetURL(tileTemplate: string): string | undefined {
  const index = tileTemplate.indexOf('/{tileMatrix}');
  if (index < 0) return undefined;
  const queryIndex = tileTemplate.indexOf('?', index);
  const query = new URLSearchParams(queryIndex < 0 ? '' : tileTemplate.slice(queryIndex + 1));
  query.delete('f');
  const queryString = query.toString();
  return tileTemplate.slice(0, index) + (queryString ? `?${queryString}` : '');
}

/** The current and legacy link relations from a tileset to its tile matrix set. */
function isTilingSchemeRel(rel: string): boolean {
  return rel === 'http://www.opengis.net/def/rel/ogc/1.0/tiling-scheme' || rel === 'tiling-scheme';
}

/** Returns the matching link with a JSON media type, otherwise the first one without a type. */
function findJSONLink(
  links: OGCAPILink[] | undefined,
  matchesRel: (rel: string) => boolean
): OGCAPILink | undefined {
  const candidates = (Array.isArray(links) ? links : []).filter(
    link => typeof link?.href === 'string' && typeof link.rel === 'string' && matchesRel(link.rel)
  );
  return (
    candidates.find(link => /^application\/([\w.-]+\+)?json\b/i.test(link.type || '')) ||
    candidates.find(link => !link.type)
  );
}

/** Tests whether a cached tile grid was loaded with these options. */
function isSameTileGridKey(
  cachedKey: {
    tileMatrixSet: unknown;
    tileMatrixSetLimits: unknown;
    metersPerUnit: unknown;
    axisOrder: unknown;
    tileTemplate: unknown;
  },
  requestedKey: {
    tileMatrixSet: unknown;
    tileMatrixSetLimits: unknown;
    metersPerUnit: unknown;
    axisOrder: unknown;
    tileTemplate: unknown;
  }
): boolean {
  return (
    cachedKey.tileMatrixSet === requestedKey.tileMatrixSet &&
    cachedKey.tileMatrixSetLimits === requestedKey.tileMatrixSetLimits &&
    cachedKey.metersPerUnit === requestedKey.metersPerUnit &&
    cachedKey.axisOrder === requestedKey.axisOrder &&
    cachedKey.tileTemplate === requestedKey.tileTemplate
  );
}

/** Flattens the bounding box, using CRS84 longitude-first order when no bbox CRS is sent. */
function flattenBoundingBox(
  boundingBox: GetFeaturesParameters['boundingBox'],
  requestCrs?: GetFeaturesParameters['requestCrs'],
  axisOrder?: ServiceCRSAxisOrder
): number[] {
  const values = [boundingBox[0][0], boundingBox[0][1], boundingBox[1][0], boundingBox[1][1]];
  if (requestCrs && getServiceCRSAxisOrder(requestCrs, {axisOrder}) === 'yx') {
    return [values[1], values[0], values[3], values[2]];
  }
  return values;
}

/** Checks that a decoded response has the required GeoJSON feature-collection marker. */
function isFeatureCollection(value: unknown): value is Pick<GeoJSONTable, 'type' | 'features'> {
  return Boolean(value && typeof value === 'object' && (value as any).type === 'FeatureCollection');
}

/** Converts an OGC collection extent into the normalized source-layer shape. */
function toVectorLayer(collection: OGCAPICollection) {
  const bbox = collection.extent?.spatial?.bbox?.[0];
  return {
    name: collection.id,
    title: collection.title,
    crs: collection.crs,
    boundingBox: bbox
      ? ([
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]]
        ] as [[number, number], [number, number]])
      : undefined,
    layers: []
  };
}

/** Attaches normalized coverage without requiring complete matrix geometry. */
function applyTileMatrixLimits(
  grid: TileGrid | undefined,
  limits: OGCTileMatrixLimits[] | undefined
): TileGrid | undefined {
  if (limits === undefined) return grid;
  return {...grid, limits: convertOGCTileMatrixLimits(limits, grid || {})};
}

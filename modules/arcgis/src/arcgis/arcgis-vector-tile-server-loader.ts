// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {ArcGISAuthentication} from '../authentication';
import {ARCGIS_VECTOR_TILE_SERVER_SOURCE_LOADER_METADATA} from '../arcgis-source-types';
import type {
  ArcGISVectorTileServiceMetadata,
  ArcGISVectorTileServerLoaderOptions
} from '../arcgis-source-types';

import type {
  CoreAPI,
  GetTileDataParameters,
  GetTileParameters,
  SourceLoader,
  TileSourceMetadata,
  TileGrid,
  VectorTile,
  VectorTileSource
} from '@loaders.gl/core/loader-utils';
import {DataSource, getTileGridMatrixId} from '@loaders.gl/core/loader-utils';
import {
  getVectorAvailability,
  readTilemap,
  validateTileAddresses,
  type TileAddress
} from './arcgis-tilemap';
import {createArcGISTileGrid} from './arcgis-tile-grid';
import {MVTLoader, type MVTLoaderOptions} from '@loaders.gl/tiles/mvt';
import type {Schema} from '@loaders.gl/core/schema';

/** A source for ArcGIS VectorTileServer metadata and PBF tiles. */
export class ArcGISVectorTileServerSource
  extends DataSource<string, ArcGISVectorTileServerLoaderOptions>
  implements VectorTileSource
{
  /** Decoded tile family consumed by generic tile renderers. */
  readonly mimeType = 'application/vnd.mapbox-vector-tile';
  /** ArcGIS tiles are decoded to WGS84 coordinates before rendering. */
  readonly localCoordinates = false;
  /** Cached service metadata request. */
  private serviceMetadata: Promise<ArcGISVectorTileServiceMetadata> | null = null;
  /** Advertised grid, available after metadata loads. */
  private tileGrid: TileGrid | undefined;
  /** Query parameters supplied with the service URL, such as an access token. */
  private readonly serviceQueryParameters: URLSearchParams;

  /** Creates an ArcGIS VectorTileServer source. */
  constructor(url: string, options: ArcGISVectorTileServerLoaderOptions = {}, coreApi?: CoreAPI) {
    const serviceURL = new URL(url);
    serviceURL.pathname = serviceURL.pathname.replace(/\/$/, '');
    super(
      `${serviceURL.origin}${serviceURL.pathname}`,
      options,
      ARCGIS_VECTOR_TILE_SERVER_SOURCE_LOADER_METADATA.defaultOptions,
      coreApi
    );
    this.serviceQueryParameters = new URLSearchParams(serviceURL.search);
  }

  /** Returns normalized service and tile-grid metadata. */
  async getMetadata(): Promise<TileSourceMetadata> {
    const metadata = await this.getServiceMetadata();
    const tileInfo = metadata.tileInfo;
    const lods = tileInfo?.lods || [];
    this.tileGrid = createArcGISTileGrid(tileInfo);
    const extent = metadata.fullExtent || metadata.initialExtent;
    return {
      name: metadata.mapName || this.url.split('/').pop() || '',
      title: metadata.mapName,
      abstract: metadata.serviceDescription,
      format: 'application/vnd.mapbox-vector-tile',
      minZoom: lods.length ? Math.min(...lods.map(level => level.level)) : undefined,
      maxZoom: lods.length ? Math.max(...lods.map(level => level.level)) : undefined,
      tileGrid: this.tileGrid,
      boundingBox: extent
        ? [
            [extent.xmin, extent.ymin],
            [extent.xmax, extent.ymax]
          ]
        : undefined,
      layer: {
        name: metadata.mapName || '',
        srs: tileInfo?.spatialReference ? [getSpatialReference(tileInfo.spatialReference)] : [],
        layers: []
      },
      formatHeader: {
        tileInfo,
        styleURL: this.getStyleURL(),
        spriteURL: this.getSpriteURL()
      }
    };
  }

  /** Read a single VectorTileServer quadtree for a batch, preserving unknown external subtrees. */
  async getTileAvailability(
    tiles: readonly TileAddress[],
    signal?: AbortSignal
  ): Promise<(boolean | undefined)[]> {
    signal?.throwIfAborted();
    validateTileAddresses(tiles);
    if (!tiles.length) return [];
    const levels = tiles.map(tile => Number(getTileGridMatrixId(this.tileGrid, tile)));
    const url = new URL(this.getResourceURL('/tilemap'));
    url.searchParams.set('f', 'json');
    const map = await readTilemap(await this.fetch(url.toString(), {signal}));
    if (map === null) return tiles.map(() => false);
    return tiles.map(({x, y}, i) => getVectorAvailability(map?.index, levels[i], x, y));
  }

  /** Fetches one raw PBF tile from the ArcGIS tile endpoint. */
  async getTile(parameters: GetTileParameters, signal?: AbortSignal): Promise<ArrayBuffer | null> {
    const response = await this.fetch(this.getTileURL(parameters), {
      signal,
      headers: {Accept: 'application/vnd.mapbox-vector-tile, application/x-protobuf'}
    });
    if (!response.ok) return null;
    return response.arrayBuffer();
  }

  /** Returns the schema advertised by decoded vector tiles. */
  async getSchema(): Promise<Schema> {
    return {fields: [], metadata: {}};
  }

  /** Fetches and decodes one ArcGIS vector tile to geographic coordinates. */
  async getVectorTile(parameters: GetTileParameters): Promise<VectorTile | null> {
    const matrixId = getTileGridMatrixId(this.tileGrid, parameters);
    if (matrixId !== String(parameters.z)) {
      throw new Error(
        'ArcGIS geographic vector decoding requires a matching XYZ zoom; use getTile for native matrix bytes'
      );
    }
    const arrayBuffer = await this.getTile(parameters, parameters.signal);
    if (!arrayBuffer) {
      return null;
    }
    const inheritedOptions = (this.loadOptions as MVTLoaderOptions).mvt;
    const sourceOptions = this.options['arcgis-vector-tile-server']?.mvt;
    return (await this.coreApi.parse(arrayBuffer, MVTLoader, {
      ...this.loadOptions,
      mvt: {
        ...inheritedOptions,
        ...sourceOptions,
        coordinates: 'wgs84',
        tileIndex: {x: parameters.x, y: parameters.y, z: parameters.z},
        layers:
          normalizeLayers(parameters.layers) || sourceOptions?.layers || inheritedOptions?.layers
      }
    })) as VectorTile;
  }

  /** Provides decoded vector tiles through the deck.gl source interface. */
  async getTileData(parameters: GetTileDataParameters): Promise<VectorTile | null> {
    return this.getVectorTile({
      ...parameters.index,
      tileMatrix: parameters.tileMatrix,
      signal: parameters.signal
    });
  }

  /** Builds the ArcGIS cached vector tile URL. */
  getTileURL(parameters: GetTileParameters): string {
    const matrixId = getTileGridMatrixId(this.tileGrid, parameters);
    return this.getResourceURL(
      `/tile/${encodeURIComponent(matrixId)}/${parameters.y}/${parameters.x}.pbf`
    );
  }

  /** Returns the service metadata URL. */
  getMetadataURL(): string {
    const url = new URL(this.getResourceURL(''));
    url.searchParams.set('f', 'pjson');
    return url.toString();
  }

  /** Returns the ArcGIS Mapbox style resource URL. */
  getStyleURL(): string {
    return this.getResourceURL('/resources/styles/root.json');
  }

  /** Returns the ArcGIS sprite resource base URL. */
  getSpriteURL(): string {
    return this.getResourceURL('/resources/sprites/sprite');
  }

  /** Loads and caches the ArcGIS VectorTileServer metadata document. */
  private async getServiceMetadata(): Promise<ArcGISVectorTileServiceMetadata> {
    this.serviceMetadata ||= this.fetch(this.getMetadataURL()).then(async response => {
      if (!response.ok)
        throw new Error(`ArcGIS VectorTileServer request failed: ${response.status}`);
      return (await response.json()) as ArcGISVectorTileServiceMetadata;
    });
    return this.serviceMetadata;
  }

  /** Builds a resource URL while retaining service query parameters. */
  private getResourceURL(resourcePath: string): string {
    const url = new URL(this.url);
    url.pathname = `${url.pathname.replace(/\/$/, '')}${resourcePath}`;
    for (const [key, value] of this.serviceQueryParameters) {
      url.searchParams.set(key, value);
    }
    return url.toString();
  }
}

/** Runtime service loader for synchronous construction. */
export const ArcGISVectorTileServerLoaderWithParser = {
  ...ARCGIS_VECTOR_TILE_SERVER_SOURCE_LOADER_METADATA,
  dataType: null as unknown as ArcGISVectorTileServerSource,
  batchType: null as never,
  preload: undefined,
  /** Supplies ArcGIS credentials after loading the selected implementation. */
  getAuthentications: () => [ArcGISAuthentication],
  createDataSourceSync: (
    url: string,
    options: ArcGISVectorTileServerLoaderOptions = {},
    coreApi?: CoreAPI
  ) => new ArcGISVectorTileServerSource(url, options, coreApi)
} as const satisfies SourceLoader<ArcGISVectorTileServerSource>;

/** Converts an ArcGIS spatial reference to an EPSG identifier. */
function getSpatialReference(spatialReference: {wkid?: number; latestWkid?: number}): string {
  return `EPSG:${spatialReference.latestWkid || spatialReference.wkid}`;
}

/** Normalizes generic tile layer selection for the MVT parser. */
function normalizeLayers(layers?: string | string[]): string[] | undefined {
  if (!layers) return undefined;
  return Array.isArray(layers) ? layers : [layers];
}

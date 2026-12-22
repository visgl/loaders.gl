// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import type {GeoArrowEncodingPreference, Schema} from '@loaders.gl/core/schema';
import type {
  CoreAPI,
  VectorTile,
  VectorTileSource,
  GetTileParameters,
  GetTileDataParameters,
  ImageTileSource,
  ImageType
} from '@loaders.gl/core/loader-utils';
import {
  DataSource,
  DataSourceOptions,
  resolvePath,
  resolveXYZTileParameters,
  waitForPromiseWithSignal
} from '@loaders.gl/core/loader-utils';
import {ImageLoader, ImageLoaderOptions} from '@loaders.gl/images/image';
import {MLTLoader, MLTLoaderOptions} from '../mlt/mlt-loader';
import {MVTLoader, MVTLoaderOptions} from '../mvt/mvt-loader';
import {TileJSONLoaderOptions} from '../mvt/tilejson-loader';

import * as pmtiles from 'pmtiles';
const {PMTiles} = pmtiles;

import type {PMTilesMetadata} from './lib/parse-pmtiles';
import {parsePMTilesHeader} from './lib/parse-pmtiles';
import {BlobSource} from './lib/blob-source';
import {RangeRequestSource} from './lib/range-request-source';

export type PMTilesSourceLoaderOptions = DataSourceOptions &
  TileJSONLoaderOptions &
  MLTLoaderOptions &
  MVTLoaderOptions &
  ImageLoaderOptions & {
    /** Preferred encoding for Arrow geometry output. */
    geoarrow?: {encodingPreference?: GeoArrowEncodingPreference};
    pmtiles?: {
      /** Wait in milliseconds to group URL tile lookups before reading their byte ranges. */
      tileBatchDelayMs?: number;
      /** Explicit source CRS contract; PMTiles addressing alone does not establish geographic geometry. */
      coordinateReferenceSystem?: 'EPSG:3857';
      /** Logical XYZ pixel frame, independent of encoded tile dimensions or vector extent. */
      tileSize?: number;
      /** Add the raw header and JSON metadata as `formatHeader` and `formatMetadata`. Default false. */
      includeFormatHeader?: boolean;
      /** Decode MVT and MLT positions in WGS84 (default) or normalized tile-local coordinates. */
      coordinates?: 'wgs84' | 'local';
      /** Shape of returned vector tile data. */
      shape?: 'geojson-table' | 'columnar-table' | 'binary-geometry' | 'arrow';
      /** Preferred encoding for Arrow geometry output. */
      geoarrow?: {encodingPreference?: GeoArrowEncodingPreference};
    };
  };

/** Creates a reusable PMTiles source over a URL or Blob. */
export function createPMTilesSource(
  data: string | Blob,
  options: PMTilesSourceLoaderOptions,
  coreApi?: CoreAPI
): PMTilesTileSource {
  return new PMTilesTileSource(data, options, coreApi);
}

/**
 * A PMTiles data source
 * @note Can be either a raster or vector tile source depending on the contents of the PMTiles file.
 */
export class PMTilesTileSource
  extends DataSource<string | Blob, PMTilesSourceLoaderOptions>
  implements ImageTileSource, VectorTileSource
{
  mimeType: string | null = null;
  pmtiles: pmtiles.PMTiles;
  metadata: Promise<PMTilesMetadata>;
  private pendingTileRequests: PendingTileRequest[] = [];
  private tileBatchTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(data: string | Blob, options: PMTilesSourceLoaderOptions, coreApi?: CoreAPI) {
    super(data, options, {pmtiles: {}}, coreApi);
    const urlOrBlob =
      typeof data === 'string'
        ? new RangeRequestSource(resolvePath(data), {
            scheduler: this.options.core?.rangeRequestScheduler,
            fetch: this.fetch
          })
        : new BlobSource(data, 'pmtiles');
    this.pmtiles = new PMTiles(urlOrBlob);
    this.getTileData = this.getTileData.bind(this);
    this.metadata = this.getMetadata();
  }

  async getSchema(): Promise<Schema> {
    return {fields: [], metadata: {}};
  }

  async getMetadata(): Promise<PMTilesMetadata> {
    const pmtilesHeader = await this.pmtiles.getHeader();
    const pmtilesMetadata = ((await this.pmtiles.getMetadata()) as Record<string, unknown>) || {};
    const metadata: PMTilesMetadata = parsePMTilesHeader(
      pmtilesHeader,
      pmtilesMetadata,
      {
        includeFormatHeader: this.options.pmtiles?.includeFormatHeader ?? false,
        coordinateReferenceSystem: this.options.pmtiles?.coordinateReferenceSystem,
        tileSize: this.options.pmtiles?.tileSize
      },
      this.loadOptions
    );
    // Add additional attribution if necessary
    if (this.options.attributions) {
      metadata.attributions = [
        ...(this.options.core?.attributions || []),
        ...(metadata.attributions || [])
      ];
    }
    if (metadata?.tileMIMEType) {
      this.mimeType = metadata?.tileMIMEType;
    }
    return metadata;
  }

  async getTile(tileParams: GetTileParameters): Promise<ArrayBuffer | null> {
    const metadata = await waitForPromiseWithSignal(this.metadata, tileParams.signal);
    const resolved = resolveXYZTileParameters(metadata.tileGrid, tileParams);
    if (!resolved) return null;
    const {x, y, z} = resolved;
    let rangeResponse;
    try {
      rangeResponse = await this.getZxyBatched(z, x, y, tileParams.signal);
    } catch (error) {
      if (tileParams.signal?.aborted) throw tileParams.signal.reason;
      if (error instanceof Error && error.name === 'AbortError') throw error;
      this.reportError(error, `Failed to fetch tile ${this.url} ${JSON.stringify(tileParams)}`);
      return null;
    }
    if (tileParams.signal?.aborted) throw tileParams.signal.reason;
    const arrayBuffer = rangeResponse?.data;
    if (!arrayBuffer) {
      this.reportError(
        new Error('Empty tile response'),
        `Failed to fetch tile ${this.url} ${JSON.stringify(tileParams)}`
      );
      return null;
    }
    return arrayBuffer;
  }

  // Tile Source interface implementation: deck.gl compatible API

  async getTileData(tileParams: GetTileDataParameters): Promise<any> {
    const {x, y, z} = tileParams.index;
    const metadata = await waitForPromiseWithSignal(this.metadata, tileParams.signal);
    switch (metadata.tileMIMEType) {
      case 'application/vnd.mapbox-vector-tile':
      case 'application/vnd.maplibre-tile':
        return await this.getVectorTile({
          x,
          y,
          z,
          layers: [],
          tileMatrix: tileParams.tileMatrix,
          signal: tileParams.signal
        });
      default:
        return await this.getImageTile({
          x,
          y,
          z,
          layers: [],
          tileMatrix: tileParams.tileMatrix,
          signal: tileParams.signal
        });
    }
  }

  getTileBatch(tileParams: readonly GetTileParameters[]): readonly Promise<ArrayBuffer | null>[] {
    return tileParams.map(tileParam => this.getTile(tileParam));
  }

  getTileDataBatch(tileParams: readonly GetTileDataParameters[]): readonly Promise<any>[] {
    return tileParams.map(tileParam => this.getTileData(tileParam));
  }

  // ImageTileSource interface implementation

  async getImageTile(tileParams: GetTileParameters): Promise<ImageType | null> {
    const arrayBuffer = await this.getTile(tileParams);
    return arrayBuffer
      ? ((await this.coreApi.parse(arrayBuffer, ImageLoader, this.loadOptions)) as ImageType)
      : null;
  }

  // VectorTileSource interface implementation

  /** Decode a vector tile using the configured output shape and coordinate space. */
  async getVectorTile(tileParams: GetTileParameters): Promise<VectorTile | null> {
    const metadata = await waitForPromiseWithSignal(this.metadata, tileParams.signal);
    const resolved = resolveXYZTileParameters(metadata.tileGrid, tileParams);
    if (!resolved) return null;
    tileParams = resolved;
    const arrayBuffer = await this.getTile(tileParams);
    const tileMIMEType = this.mimeType || metadata?.tileMIMEType;
    const coordinates = this.options.pmtiles?.coordinates ?? 'wgs84';

    if (tileMIMEType === 'application/vnd.maplibre-tile') {
      const inheritedMLTOptions = (this.loadOptions as MLTLoaderOptions)?.mlt;
      const loadOptions: MLTLoaderOptions = {
        ...this.loadOptions,
        mlt: {
          ...inheritedMLTOptions,
          shape: getMLTShape(this.options.pmtiles?.shape) || inheritedMLTOptions?.shape || 'arrow',
          coordinates,
          tileIndex: {x: tileParams.x, y: tileParams.y, z: tileParams.z},
          layers: normalizeTileLayers(tileParams.layers) || inheritedMLTOptions?.layers,
          geoarrow:
            (this.options as PMTilesSourceLoaderOptions).geoarrow ||
            this.options.pmtiles?.geoarrow ||
            inheritedMLTOptions?.geoarrow
        }
      };

      return arrayBuffer
        ? ((await this.coreApi.parse(arrayBuffer, MLTLoader, loadOptions)) as VectorTile)
        : null;
    }

    const inheritedMVTOptions = (this.loadOptions as MVTLoaderOptions)?.mvt;
    const selectedLayers = normalizeTileLayers(tileParams.layers) || inheritedMVTOptions?.layers;
    const loadOptions: MVTLoaderOptions = {
      ...this.loadOptions,
      mvt: {
        ...inheritedMVTOptions,
        shape: this.options.pmtiles?.shape || inheritedMVTOptions?.shape || 'arrow',
        coordinates,
        tileIndex: {x: tileParams.x, y: tileParams.y, z: tileParams.z},
        layers: selectedLayers,
        geoarrow:
          (this.options as PMTilesSourceLoaderOptions).geoarrow ||
          this.options.pmtiles?.geoarrow ||
          inheritedMVTOptions?.geoarrow
      }
    };

    return arrayBuffer
      ? ((await this.coreApi.parse(arrayBuffer, MVTLoader, loadOptions)) as VectorTile)
      : null;
  }

  private getZxyBatched(
    z: number,
    x: number,
    y: number,
    signal?: AbortSignal
  ): Promise<pmtiles.RangeResponse | undefined> {
    if (this.data instanceof Blob) {
      return this.pmtiles.getZxy(z, x, y, signal);
    }

    return new Promise((resolve, reject) => {
      this.pendingTileRequests.push({z, x, y, signal, resolve, reject});
      this.scheduleTileBatch();
    });
  }

  private scheduleTileBatch(): void {
    if (this.tileBatchTimer) {
      return;
    }

    const tileBatchDelayMs = this.options.pmtiles?.tileBatchDelayMs ?? 50;
    this.tileBatchTimer = setTimeout(() => this.flushTileBatch(), tileBatchDelayMs);
  }

  private flushTileBatch(): void {
    if (this.tileBatchTimer) {
      clearTimeout(this.tileBatchTimer);
      this.tileBatchTimer = null;
    }

    const pendingTileRequests = this.pendingTileRequests;
    this.pendingTileRequests = [];

    for (const tileRequest of pendingTileRequests) {
      this.pmtiles
        .getZxy(tileRequest.z, tileRequest.x, tileRequest.y, tileRequest.signal)
        .then(tileRequest.resolve, tileRequest.reject);
    }
  }
}

/** Normalizes a non-empty tile layer selection for the MVT decoder. */
function normalizeTileLayers(layers?: string | string[]): string[] | undefined {
  const normalizedLayers = typeof layers === 'string' ? [layers] : layers;
  return normalizedLayers?.length ? normalizedLayers : undefined;
}

/** Returns a shape supported by the MLT decoder. */
function getMLTShape(
  shape?: NonNullable<PMTilesSourceLoaderOptions['pmtiles']>['shape']
): NonNullable<MLTLoaderOptions['mlt']>['shape'] | undefined {
  if (shape === 'columnar-table') {
    throw new Error('PMTilesTileSource: columnar-table shape is not supported for MLT tiles');
  }
  return shape;
}

type PendingTileRequest = {
  z: number;
  x: number;
  y: number;
  signal?: AbortSignal;
  resolve: (response: pmtiles.RangeResponse | undefined) => void;
  reject: (error: unknown) => void;
};

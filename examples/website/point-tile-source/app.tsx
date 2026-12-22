// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import React, {useEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';

import {DeckGL, Html} from '@deck.gl/react';
import {FlyToInterpolator, LinearInterpolator, OrbitView, TerrainController} from '@deck.gl/core';
import type {PointCloudBoundingVolume} from '@loaders.gl/tiles-3d/point-cloud';
import type {PointCloudTileset} from '@loaders.gl/tiles-3d/api';
import {COPCLoader} from '@loaders.gl/tiles-3d/copc/bundled';
import {PotreeLoader} from '@loaders.gl/tiles-3d/potree';
import {SourceLayer} from '@deck.gl-community/layers/source-layers';
import {createOpenFreeMapBasemap, OpenFreeMapAttribution} from '../shared/openfreemap-basemap';
import {ExampleUrlInputCard, type UrlOption} from '../shared/url-input-card';

import {
  DEFAULT_EXAMPLE_ID,
  POINT_TILE_SOURCE_EXAMPLES,
  type PointTileMapViewState,
  type PointTileOrbitViewState,
  type PointTileSourceExample,
  type PointTileViewState
} from './examples';

/** OpenFreeMap style for the basemap and attribution. */
const BASEMAP_STYLE = 'liberty';

/** Keep source loader identity stable as the tileset reports progress. */
const POINT_TILE_SOURCE_LOADERS = [COPCLoader, PotreeLoader] as const;

const INITIAL_MAP_VIEW_STATE: PointTileMapViewState = {
  longitude: -96,
  latitude: 37.8,
  pitch: 50,
  maxPitch: 60,
  bearing: -25,
  minZoom: 1,
  maxZoom: 22,
  zoom: 3.5,
  nearZMultiplier: 0.02,
  farZMultiplier: 10
};

const INITIAL_ORBIT_VIEW_STATE: PointTileOrbitViewState = {
  target: [0, 0, 0],
  rotationX: 25,
  rotationOrbit: 30,
  minZoom: 0,
  maxZoom: 14,
  zoom: 6
};

/**
 * A small status snapshot for the active point-cloud tileset.
 */
type TilesetSummary = {
  frameNumber: number;
  visibleTiles: number;
  selectedTiles: number;
  discoveredTiles: number;
  loadedPoints: number;
  renderedPoints: number;
  loaded: boolean;
};

/**
 * Returns URL dropdown options for the active point tile source examples.
 */
function getPointTileSourceUrlOptions(
  examples: PointTileSourceExample[],
  format?: PointTileSourceExample['format']
): UrlOption<PointTileSourceExample>[] {
  const optionFormat = format || 'point-tile-source';
  return examples.map((example) => ({
    format: optionFormat,
    example,
    label: example.label,
    url: example.url,
    group: 'Examples'
  }));
}

/**
 * Returns a serializable view of the active point-cloud tileset.
 */
function summarizeTileset(tileset: PointCloudTileset): TilesetSummary {
  return {
    frameNumber: tileset.frameNumber,
    visibleTiles: tileset.visibleTilesCount,
    selectedTiles: tileset.selectedTiles.length,
    discoveredTiles: tileset.tiles.length,
    loadedPoints: tileset.tiles.reduce((totalPointCount, tile) => {
      return totalPointCount + (tile.contentAvailable ? tile.pointCount : 0);
    }, 0),
    renderedPoints: tileset.selectedTiles.reduce((totalPointCount, tile) => {
      return totalPointCount + (tile.contentAvailable ? tile.pointCount : 0);
    }, 0),
    loaded: tileset.isLoaded()
  };
}

/**
 * Builds a fly-to view state when the tileset exposes valid cartographic metadata.
 */
function getTilesetViewState(
  tileset: PointCloudTileset,
  example?: PointTileSourceExample
): Partial<PointTileViewState> | null {
  if (example?.viewMode === 'orbit') {
    return getOrbitPointCloudViewState(tileset);
  }

  return getMapPointCloudViewState(tileset.cartographicCenter, tileset.zoom);
}

/**
 * Applies a sample-specific fallback camera when source metadata is not cartographic.
 */
function getExampleViewState(example?: PointTileSourceExample): Partial<PointTileViewState> | null {
  return example?.initialViewState || null;
}

/**
 * Returns the default view state for a sample mode.
 */
function getInitialViewState(example?: PointTileSourceExample): PointTileViewState {
  if (example?.viewMode === 'orbit') {
    return {
      ...INITIAL_ORBIT_VIEW_STATE,
      ...getExampleViewState(example)
    };
  }

  return {
    ...INITIAL_MAP_VIEW_STATE,
    ...getExampleViewState(example)
  };
}

/**
 * Builds a map view state from source or tileset cartographic metadata.
 */
function getMapPointCloudViewState(
  center: number[] | null | undefined,
  zoom: number | null | undefined
): Partial<PointTileViewState> | null {
  if (!center) {
    return null;
  }

  const [longitude, latitude] = center;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
    return null;
  }

  if (Math.abs(longitude) > 180 || Math.abs(latitude) > 90) {
    return null;
  }

  return {
    longitude,
    latitude,
    zoom: Math.max(2, Math.min(zoom || INITIAL_MAP_VIEW_STATE.zoom, 18)),
    nearZMultiplier: 0.02,
    farZMultiplier: 10,
    transitionDuration: 1200,
    transitionInterpolator: new FlyToInterpolator()
  };
}

/**
 * Builds an orbit view state from local tileset bounds.
 */
function getOrbitPointCloudViewState(tileset: PointCloudTileset): Partial<PointTileOrbitViewState> | null {
  const boundingVolume = tileset.boundingVolume || tileset.root?.boundingVolume;
  return getOrbitPointCloudViewStateFromBoundingVolume(boundingVolume);
}

/**
 * Builds an orbit view state from a point-cloud bounding volume.
 */
function getOrbitPointCloudViewStateFromBoundingVolume(
  boundingVolume?: PointCloudBoundingVolume | null
): Partial<PointTileOrbitViewState> | null {
  if (!boundingVolume) {
    return null;
  }

  const {center, radius} = boundingVolume;
  const diameter = Math.max(radius * 2, 1);
  const zoom = Math.max(1, Math.min(Math.log2(window.innerWidth / diameter) - 1, 12));

  return {
    target: [center[0], center[1], center[2] || 0],
    zoom,
    rotationX: 25,
    rotationOrbit: 30,
    minZoom: 0,
    maxZoom: 14,
    transitionDuration: 800,
    transitionInterpolator: new LinearInterpolator(['target', 'zoom', 'rotationX', 'rotationOrbit'])
  };
}

function isMapExample(example?: PointTileSourceExample): boolean {
  return example?.viewMode !== 'orbit';
}

function isMapViewMode(viewMode?: PointTileSourceExample['viewMode']): boolean {
  return viewMode !== 'orbit';
}

function isMapViewState(viewState: PointTileViewState): viewState is PointTileMapViewState {
  return 'longitude' in viewState && 'latitude' in viewState;
}

function isOrbitViewState(viewState: PointTileViewState): viewState is PointTileOrbitViewState {
  return 'target' in viewState;
}

function getDeckViewState(
  example: PointTileSourceExample | undefined,
  viewState: PointTileViewState,
  viewMode?: PointTileSourceExample['viewMode']
): PointTileMapViewState | PointTileOrbitViewState {
  if (isMapViewMode(viewMode || example?.viewMode)) {
    return isMapViewState(viewState)
      ? viewState
      : {
          ...INITIAL_MAP_VIEW_STATE,
          ...getExampleViewState(example)
        };
  }

  return isOrbitViewState(viewState)
    ? viewState
    : {
        ...INITIAL_ORBIT_VIEW_STATE,
        ...getExampleViewState(example)
      };
}

/**
 * Formats picked Arrow point attributes for deck.gl's tooltip.
 */
function formatPointTooltip(info: {
  object?: {index?: number; properties?: Record<string, unknown>};
}): string | null {
  const properties = info.object?.properties;
  if (!properties) {
    return null;
  }

  const rows = Object.entries(properties)
    .slice(0, 12)
    .map(([propertyName, propertyValue]) => {
      return `${propertyName}: ${formatPointPropertyValue(propertyValue)}`;
    });

  return [`Point ${info.object?.index ?? ''}`, ...rows].join('\n');
}

/**
 * Formats one picked point property value for compact display.
 */
function formatPointPropertyValue(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(formatPointPropertyValue).join(', ')}]`;
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value.toString() : value.toFixed(3);
  }
  if (value === null || value === undefined) {
    return String(value);
  }
  return String(value);
}

/**
 * Logs point-tile-source errors with browser console context.
 */
function logPointTileSourceError(message: string, error: unknown): void {
  console.error(`[point-tile-source] ${message}`, error);
}

/**
 * Website demo for the source-backed point-cloud tileset flow.
 */
export default function App({
  format
}: {
  /** Optional point-cloud source format filter. */
  format?: PointTileSourceExample['format'];
}): React.JSX.Element {
  const availableExamples = format
    ? POINT_TILE_SOURCE_EXAMPLES.filter((example) => example.format === format)
    : POINT_TILE_SOURCE_EXAMPLES;
  const preferredExampleId =
    format === 'potree' ? 'potree-lion' : format === 'copc' ? 'copc-miami' : DEFAULT_EXAMPLE_ID;
  const initialExample =
    availableExamples.find((example) => example.id === preferredExampleId) || availableExamples[0];
  const initialExampleId = initialExample?.id || DEFAULT_EXAMPLE_ID;
  const [viewState, setViewState] = useState<PointTileViewState>(INITIAL_MAP_VIEW_STATE);
  const [selectedExampleId, setSelectedExampleId] = useState<string>(initialExampleId);
  const [selectedUrl, setSelectedUrl] = useState<string>(initialExample?.url || '');
  const [tilesetSummary, setTilesetSummary] = useState<TilesetSummary | null>(null);
  const [metadataText, setMetadataText] = useState<string>('Loading metadata...');
  const [error, setError] = useState<string | null>(null);
  const [activeViewMode, setActiveViewMode] =
    useState<PointTileSourceExample['viewMode']>('map');

  const selectedExample =
    availableExamples.find((example) => example.id === selectedExampleId) || availableExamples[0];
  const urlPickerFormat = format || 'point-tile-source';
  const urlOptions = getPointTileSourceUrlOptions(availableExamples, format);

  useEffect(() => {
    if (!selectedExample) {
      return;
    }

    setError(null);
    setTilesetSummary(null);
    setMetadataText('Loading metadata...');
    setViewState(getInitialViewState(selectedExample));
    setActiveViewMode(selectedExample.viewMode);
  }, [selectedExample, selectedUrl]);

  // DeckGL remounts when the view mode changes, so each mount needs its own basemap layer.
  const basemap = useMemo(() => createOpenFreeMapBasemap(BASEMAP_STYLE), [activeViewMode]);
  const dataLayers = selectedExample
    ? [
        new SourceLayer({
          id: 'point-tile-source-layer',
          data: selectedUrl,
          loaders: POINT_TILE_SOURCE_LOADERS,
          sourceOptions: {
            core: {type: selectedExample.format},
            copc: {},
            potree: {}
          },
          pointSize: selectedExample?.pointSize || 1,
          getPointColor: selectedExample?.color || [55, 126, 184],
          showTileBoundingBoxes: false,
          pointCloudTilesetOptions: {
            minimumNodePixelSize: 150,
            pointBudget: 2_000_000
          },
          onMetadataLoad: (metadata) => {
            setMetadataText(JSON.stringify(metadata, null, 2));
          },
          onPointCloudTilesetLoad: (tileset) => {
            const nextViewState =
              activeViewMode === 'map'
                ? getMapPointCloudViewState(tileset.cartographicCenter, tileset.zoom)
                : getTilesetViewState(tileset, selectedExample) || getExampleViewState(selectedExample);
            setTilesetSummary(summarizeTileset(tileset));
            if (nextViewState) {
              setViewState((currentViewState) => ({
                ...currentViewState,
                ...nextViewState
              }));
            }
          },
          onPointCloudTilesetUpdate: (tileset) => {
            setTilesetSummary(summarizeTileset(tileset));
          },
          onPointCloudTileError: (tile, tileError) => {
            logPointTileSourceError(`Failed to load point-cloud tile ${tile.id}`, tileError);
            setError(tileError.message);
          },
          onSourceError: (sourceError) => {
            logPointTileSourceError('Failed to initialize point-cloud source', sourceError);
            setError(sourceError.message);
            setMetadataText(`Metadata unavailable: ${sourceError.message}`);
          }
        })
      ]
    : [];
  const layers = isMapViewMode(activeViewMode) ? [basemap, ...dataLayers] : dataLayers;
  const deckViewState = getDeckViewState(selectedExample, viewState, activeViewMode);

  return (
    <div style={{position: 'relative', height: '100%'}}>
      <DeckGL
        key={activeViewMode}
        // Potree and COPC tiles carry 3-byte RGB colors, which deck.gl cannot upload on WebGPU yet
        deviceProps={{type: 'webgl'}}
          controller={
            activeViewMode === 'map'
              ? ({
                  type: TerrainController,
                  rotationPivot: '3d'
                } as any)
              : true
          }
        layers={layers}
        views={activeViewMode === 'orbit' ? new OrbitView({id: 'orbit'}) : undefined}
        viewState={deckViewState as any}
        getTooltip={formatPointTooltip}
        onViewStateChange={({viewState: nextViewState}) =>
          setViewState(nextViewState as PointTileViewState)
        }
      >
        {isMapViewMode(activeViewMode) ? (
          <Html>
            <OpenFreeMapAttribution style={BASEMAP_STYLE} />
          </Html>
        ) : null}
      </DeckGL>

      <div
        style={{
          position: 'absolute',
          inset: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 12,
          pointerEvents: 'none'
        }}
      >
      {selectedExample ? (
        <div
          style={{
            position: 'relative',
            alignSelf: 'stretch',
            flex: '0 0 auto',
            zIndex: 2,
            pointerEvents: 'auto'
          }}
        >
          <ExampleUrlInputCard<PointTileSourceExample>
            format={urlPickerFormat}
            storageKey={`point-tile-source.${urlPickerFormat}`}
            selectedUrl={selectedUrl}
            urlOptions={urlOptions}
            onExampleSelect={(urlOption) => {
              if (urlOption.example) {
                setSelectedExampleId(urlOption.example.id);
              }
              setSelectedUrl(urlOption.url);
            }}
            onUrlChange={(url) => setSelectedUrl(url)}
          />
        </div>
      ) : null}

      <div
        style={{
          boxSizing: 'border-box',
          flex: '0 1 auto',
          width: 340,
          minHeight: 0,
          maxWidth: '100%',
          pointerEvents: 'auto',
          padding: 16,
          background: 'rgba(15, 23, 42, 0.84)',
          color: '#f8fafc',
          borderRadius: 12,
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.28)',
          backdropFilter: 'blur(12px)',
          overflowY: 'auto'
        }}
      >
        <div style={{fontSize: 12, letterSpacing: '0.08em', opacity: 0.72}}>POINT TILE SOURCE</div>
        <h2 style={{margin: '6px 0 8px', fontSize: 24}}>PointCloudTileset + DataSource</h2>
        <p style={{margin: 0, lineHeight: 1.45, opacity: 0.88}}>
          Compare Potree and COPC using the small point-cloud tileset manager instead of the full
          3D Tiles pipeline.
        </p>
        {selectedExample ? (
          <div style={{marginTop: 16, fontSize: 14, lineHeight: 1.5}}>
            <div>
              <strong>Dataset:</strong> {selectedExample.datasetName}
            </div>
            <div>
              <strong>Format:</strong> {selectedExample.format.toUpperCase()}
            </div>
            <div>
              <strong>Location:</strong> {selectedExample.location}
            </div>
            <div>
              <strong>Expected look:</strong> {selectedExample.expectedAppearance}
            </div>
            <div>
              <strong>Description:</strong> {selectedExample.description}
            </div>
            <div style={{marginTop: 6}}>
              <strong>URL:</strong>{' '}
              <a
                href={selectedUrl}
                target="_blank"
                rel="noreferrer"
                style={{color: '#93c5fd'}}
              >
                Open source file
              </a>
            </div>
          </div>
        ) : null}

        <div
          style={{
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid rgba(148, 163, 184, 0.22)',
            fontSize: 14,
            lineHeight: 1.5
          }}
        >
          <div>
            <strong>Frame:</strong> {tilesetSummary?.frameNumber ?? 0}
          </div>
          <div>
            <strong>Tiles in frustum:</strong> {tilesetSummary?.visibleTiles ?? 0}
          </div>
          <div>
            <strong>Selected tiles:</strong> {tilesetSummary?.selectedTiles ?? 0}
          </div>
          <div>
            <strong>Discovered tiles:</strong> {tilesetSummary?.discoveredTiles ?? 0}
          </div>
          <div>
            <strong>Loaded points:</strong>{' '}
            {(tilesetSummary?.loadedPoints ?? 0).toLocaleString()}
          </div>
          <div>
            <strong>Rendered points:</strong>{' '}
            {(tilesetSummary?.renderedPoints ?? 0).toLocaleString()}
          </div>
          <div>
            <strong>Loaded:</strong> {tilesetSummary?.loaded ? 'yes' : 'loading'}
          </div>
          {error ? (
            <div style={{marginTop: 8, color: '#fca5a5'}}>
              <strong>Error:</strong> {error}
            </div>
          ) : null}
        </div>

        <div
          style={{
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid rgba(148, 163, 184, 0.22)'
          }}
        >
          <div style={{marginBottom: 8, fontSize: 12, letterSpacing: '0.06em', opacity: 0.72}}>
            METADATA
          </div>
          <pre
            style={{
              margin: 0,
              padding: 12,
              maxHeight: 220,
              overflow: 'auto',
              borderRadius: 10,
              background: 'rgba(15, 23, 42, 0.65)',
              color: '#cbd5e1',
              fontSize: 12,
              lineHeight: 1.45,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}
          >
            {metadataText || 'No metadata available'}
          </pre>
        </div>

      </div>
      </div>
    </div>
  );
}

/**
 * Mounts the example into a DOM container.
 */
export function renderToDOM(container: HTMLElement): void {
  createRoot(container).render(<App />);
}

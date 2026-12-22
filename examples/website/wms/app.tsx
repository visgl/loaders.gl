// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';

import {DeckGL, Html} from '@deck.gl/react';
import {MapController, type PickingInfo} from '@deck.gl/core';
import ArcGISMap, {type ArcGISMapViewState} from '../shared/arcgis-map';

import {SourceLayer} from '@deck.gl-community/layers/source-layers';
import {
  WFSLoader,
  WMSLoader,
  WMTSLoader
} from '@loaders.gl/ogc/wms/bundled';
import {ARCGIS_LOADERS} from '@loaders.gl/arcgis/discovery';

import {ExamplePanel, Example, MetadataViewer} from './components/example-panel';
import {INITIAL_CATEGORY_NAME, INITIAL_EXAMPLE_NAME, EXAMPLES} from './examples';
import {createDeckFullscreenWidget, createDeckStatsWidget} from '../shared/create-deck-stats-widget';
import {createOpenFreeMapBasemap, OpenFreeMapAttribution} from '../shared/openfreemap-basemap';

/** OpenFreeMap style for the basemap and attribution. */
const BASEMAP_STYLE = 'deck-light';

const VIEW_STATE = {
  longitude: -122.4,
  latitude: 37.74,
  zoom: 9,
  minZoom: 1,
  maxZoom: 20,
  pitch: 0,
  bearing: 0
};

export const INITIAL_VIEW_STATE = {
  latitude: 49.254,
  longitude: -123.13,
  zoom: 11,
  maxZoom: 16,
  pitch: 45,
  bearing: 0
};

/** Application props (used by website MDX pages to configure example */
type AppProps = {
  /** Controls which examples are shown */
  format?: string;
  /** Any informational text to display in the overlay */
  children?: React.Children;
};

const SOURCE_FACTORIES = [
  WMSLoader,
  WFSLoader,
  WMTSLoader,
  ...ARCGIS_LOADERS
];

/** Application state */
type AppState = {
  /** Currently selected example. */
  example: Example | null;
  /** Metadata loaded from the active source. */
  metadata: string;
  /** Current view state. */
  viewState: ArcGISMapViewState;
  loading: boolean;
  error: string | null;
};

export default function App(props: AppProps = {}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [state, setState] = useState<AppState>({
    example: null,
    metadata: '',
    viewState: INITIAL_VIEW_STATE,
    loading: true,
    error: null,
  });

  // Keep source options stable when loading and metadata callbacks update React state.
  const layers = useMemo(() => renderLayer(state.example), [state.example]);
  const isArcGISExample = Boolean(
    state.example?.type.startsWith('arcgis-') || props.format?.startsWith('arcgis-')
  );
  // Switching map hosts remounts DeckGL and finalizes its layers.

  const basemap = useMemo(
    () => (isArcGISExample ? null : createOpenFreeMapBasemap(BASEMAP_STYLE)),
    [isArcGISExample]
  );
  const widgets = useMemo(
    () =>
      !isArcGISExample && container
        ? [createDeckFullscreenWidget('wms-fullscreen', {container}), createDeckStatsWidget('wms-stats')]
        : [],
    [container, isArcGISExample]
  );
  const examplePanel = (
    <ExamplePanel
      examples={EXAMPLES}
      format={props.format}
      initialCategoryName={INITIAL_CATEGORY_NAME}
      initialExampleName={INITIAL_EXAMPLE_NAME}
      onExampleChange={onExampleChange}
      loading={state.loading}
    >
      <MetadataViewer metadata={state.metadata} />
      {state.error ? <div style={{color: 'red'}}>{state.error}</div> : ''}
      <LngLatZoomView viewState={state.viewState} />
    </ExamplePanel>
  );

  return (
    <div ref={setContainer} style={{position: 'relative', height: '100%'}}>
      {isArcGISExample ? (
        <ArcGISMap
          layers={layers || []}
          viewState={state.viewState}
          controlPosition="top-left"
          onViewStateChange={viewState => onViewStateChange({viewState})}
          onError={(error: Error) => setState(state => ({...state, error: error.message}))}
          getTooltip={getTooltip}
        />
      ) : (
        <DeckGL
          layers={[basemap, ...(layers || [])]}
          viewState={state.viewState}
          widgets={widgets}
          onViewStateChange={onViewStateChange}
          onError={(error: Error) => setState(state => ({...state, error: error.message}))}
          getTooltip={getTooltip}
          controller={{type: MapController, maxPitch: 85}}
        >
          <Html>
            <OpenFreeMapAttribution style={BASEMAP_STYLE} />
          </Html>
        </DeckGL>
      )}
      {examplePanel}
    </div>
  );

  function onViewStateChange({viewState}) {
    setState((state) => ({
      ...state,
      viewState
    }));
  }

  /** Displays feature attributes for either map host. */
  function getTooltip({object}: PickingInfo) {
    if (!object || !object.properties) {
      return null;
    }

    const entries = Object.entries(object.properties).filter(
      ([, value]) => value !== null && value !== ''
    );
    if (!entries.length) {
      return null;
    }

    return {
      text: entries
        .slice(0, 5)
        .map(([key, value]) => `${formatLabel(key)}: ${String(value)}`)
        .join('\n')
    };
  }

  function onExampleChange({example}) {
    const {viewState} = example;
    const newViewState = {...state.viewState, ...viewState};
    setState((state) => ({
      ...state,
      example,
      viewState: newViewState,
      metadata: 'Loading metadata...',
      loading: true,
      error: null
    }));

  }

  function renderLayer(example: Example | null) {
    if (!example) {
      return null;
    }

    const isVector =
      example.type === 'arcgis-feature-server' ||
      example.type === 'arcgis-vector-tile-server' ||
      example.type === 'wfs';
    const vectorLayerProps = isVector ? getVectorLayerProps(example.layerProps || {}) : {};

    return [
      new SourceLayer({
        id: `${example.type}-${example.url}`,
        data: example.url,
        loaders: SOURCE_FACTORIES,
        sourceOptions: {
          ...example.sourceOptions,
          core: {...example.sourceOptions?.core, type: example.type}
        },
        layers: example.layers || [],
        pickable: true,
        autoHighlight: true,
        crs: isVector ? 'EPSG:4326' : undefined,
        requestCrs: isVector ? 'EPSG:4326' : undefined,
        // ArcGIS metadata can advertise projected bounds; these tile demos use geographic bounds.
        extent: [
          'arcgis-map-server',
          'arcgis-image-server-tiles',
          'arcgis-vector-tile-server'
        ].includes(example.type) ? [-180, -85.051129, 180, 85.051129] : undefined,
        srs:
          example.type === 'wms' || example.type === 'arcgis-image-server'
            ? 'EPSG:4326'
            : 'auto',
        onTilesLoad: () => setState(state => state.loading ? {...state, loading: false} : state),
        onTileError: error => setState(state => ({
          ...state,
          loading: false,
          error: error instanceof Error ? error.message : String(error)
        })),
        onLoadingStateChange: isLoading =>
          setState(state => state.loading === isLoading ? state : {...state, loading: isLoading}),
        onMetadataLoad: (metadata) => {
          const typedMetadata = metadata as {title?: string; name?: string};
          globalThis.document.title = typedMetadata.title || typedMetadata.name || example.url;
          setState((state) => ({
            ...state,
            metadata: JSON.stringify(metadata, null, 2),
            error: null
          }));
        },
        onSourceError: (error) =>
          setState((state) => ({...state, loading: false, error: error.message})),
        onImageLoadError: (_requestId: number, error: Error) =>
          setState((state) => ({...state, loading: false, error: error.message})),
        onError: (error: Error) =>
          setState((state) => ({...state, loading: false, error: error.message})),
        ...example.layerProps,
        ...vectorLayerProps
      })
    ];
  }
}

function getVectorLayerProps(layerProps: Record<string, any>) {
  return {
    geoJsonLayerProps: {
      pickable: true,
      autoHighlight: true,
      ...layerProps
    },
    geoArrowLayerProps: {
      pointLayerProps: {
        getRadius: layerProps.getPointRadius,
        radiusScale: layerProps.pointRadiusScale,
        radiusUnits: layerProps.pointRadiusUnits,
        radiusMinPixels: layerProps.pointRadiusMinPixels,
        radiusMaxPixels: layerProps.pointRadiusMaxPixels,
        getFillColor: layerProps.getFillColor,
        getLineColor: layerProps.getLineColor,
        stroked: layerProps.stroked,
        filled: layerProps.filled,
        lineWidthMinPixels: layerProps.lineWidthMinPixels,
        lineWidthMaxPixels: layerProps.lineWidthMaxPixels
      },
      pathLayerProps: {
        getColor: layerProps.getLineColor,
        getWidth: layerProps.getLineWidth,
        widthMinPixels: layerProps.lineWidthMinPixels,
        widthMaxPixels: layerProps.lineWidthMaxPixels
      },
      solidPolygonLayerProps: {
        getFillColor: layerProps.getFillColor,
        getLineColor: layerProps.getLineColor,
        filled: layerProps.filled,
        stroked: layerProps.stroked,
        lineWidthMinPixels: layerProps.lineWidthMinPixels,
        lineWidthMaxPixels: layerProps.lineWidthMaxPixels
      }
    }
  };
}

function LngLatZoomView({viewState}) {
  if (false) {
    // viewState?.longitude === undefined) {
    return (
      <pre style={{textAlign: 'center', margin: 0}}>
        long/lat: {viewState.longitude.toFixed(5)}, {viewState.latitude.toFixed(5)}, zoom:{' '}
        {viewState.zoom.toFixed(2)}
      </pre>
    );
  }
  return <></>;
}

export function renderToDOM(container = document.body) {
  createRoot(container).render(<App />);
}

function formatLabel(value: string): string {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

/*
export default function App(props: AppProps = {}) {
  const [state, setState] = useState<AppState>({
    imageSource: null,
    viewState: INITIAL_VIEW_STATE,
    layerProps: {},
    layers: [],
    error: null,
    loading: true,
    metadata: ''
    });

  const wmsLayer = state.imageService &&
    new WMSLayer({
      data: state.imageService, // new WMSService({url: service, wmsParameters: {transparent: true}}),
      layers: state.layers,

      pickable: true,

      ...state.layerProps,

      onImageLoadStart: () => this.setState(state => ({...state, loading: true})),
      onImageLoad: () => this.setState(state => ({...state, loading: false})),

      onMetadataLoadStart: () => this.setState(state => {...state, metadata: 'Loading metadata...'}),
      onMetadataLoad: (metadata: ImageSourceMetadata) => {
        globalThis.document.title = metadata.title || 'WMS';
        this.setState(state => {...state, metadata});
      },

      onClick: async ({bitmap, layer}) => {
        if (this.state.featureInfo) {
          this.setState(state => {...state, featureInfo: null});
        } else if (bitmap) {
          const x = bitmap.pixel[0];
          const y = bitmap.pixel[1];
          const featureInfo = await layer.getFeatureInfoText(x, y);
          console.log('Click in imagery layer', x, y, featureInfo);
          this.setState(state => {...state, featureInfo});
        }
      }
    });


  return (
    <div style={{position: 'relative', height: '100%'}}>
      <ExamplePanel
        title="Tileset Metadata"
        examples={EXAMPLES}
        format={props.format}
        initialCategoryName={INITIAL_CATEGORY_NAME}
        initialExampleName={INITIAL_EXAMPLE_NAME}
        onExampleChange={onExampleChange}
      >
        {props.children}
        {state.error ? <div style={{color: 'red'}}>{state.error}</div> : ''}
        <pre style={{textAlign: 'center', margin: 0}}>
        </pre>
        <MetadataViewer metadata={state.metadata ? JSON.stringify(state.metadata, null, 2) : ''} />

      </ExamplePanel>

      <DeckGL
        layers={[wmsLayer]}
        views={new MapView({repeat: true})}
        initialViewState={state.viewState}
        controller={true}
        getTooltip={getTooltip}
      >
        <Map mapLib={maplibregl} mapStyle={INITIAL_MAP_STYLE} />
        <Attributions attributions={state.metadata?.attributions || []} />
      </DeckGL>
    </div>
  );

  async function onExampleChange(args: {
    categoryName: string;
    exampleName: string;
    example: Example;
  }) {
    const {categoryName, exampleName, example} = args;

    const url = example.data;
    try {
      let imageSource = createImageSource(example);

      setState((state) => ({
        ...state,
        imageSource,
        layers: example.layers || [],
        metadata: null
      }));

      (async () => {
        const metadata = await imageSource.getMetadata();
        let initialViewState = {...state.viewState, ...example.viewState};
        // initialViewState = adjustViewStateToMetadata(initialViewState, metadata);

        setState((state) => ({
          ...state,
          initialViewState,
          metadata
        }));
      })();
    } catch (error) {
      console.error('Failed to load data', url, error);
      setState((state) => ({...state, error: `Could not load ${exampleName}: ${error.message}`}));
    }
  }

  function getTooltip({object}) {
    return state?.featureInfo && {
      html: `<h2>Feature Info</h2><div>${state.featureInfo}</div>`,
      style: {
        color: '#EEE',
        backgroundColor: '#000',
        fontSize: '0.8em',
        whiteSpace: 'pre-line'
      }
    }
  }
}

function createImageSource(example: Example) {
  const {url, format, layers, tileSize, tileFormat} = example;
  return new WMSLoader({
    url,
    format,
    layers,
    tileSize,
    tileFormat
  });
}
*/


// TODO - cut
/*
  export default class App2 extends PureComponent {

  _renderControlPanel() {
    const {selectedExample, viewState, selectedCategory, loading, metadata, error} = this.state;

    return (
      <ControlPanel
        examples={EXAMPLES}
        selectedExample={selectedExample}
        selectedCategory={selectedCategory}
        onExampleChange={this._onExampleChange}
        loading={loading}
        metadata={metadata}
      >
        {error ? <div style={{color: 'red'}}>{error}</div> : ''}
        <pre style={{textAlign: 'center', margin: 0}}>
          long/lat: {viewState.longitude.toFixed(5)}, {viewState.latitude.toFixed(5)}, zoom:{' '}
          {viewState.zoom.toFixed(2)}
        </pre>
      </ControlPanel>
    );
  }

  render() {
    const {viewState} = this.state;

    return (
      <div style={{position: 'relative', height: '100%'}}>
        {this._renderControlPanel()}
        <DeckGL
          layers={this._renderLayer()}
          viewState={viewState}
          onViewStateChange={this._onViewStateChange}
          onError={(error: Error) => this.setState(state => {...state, error: error.message})}
          controller={{type: MapController, maxPitch: 85}}
          getTooltip={({object}) =>
            this.state?.featureInfo && {
              html: `<h2>Feature Info</h2><div>${this.state.featureInfo}</div>`,
              style: {
                color: '#EEE',
                backgroundColor: '#000',
                fontSize: '0.8em',
                whiteSpace: 'pre-line'
              }
            }
          }
        >
          <Map reuseMaps mapLib={maplibregl} mapStyle={INITIAL_MAP_STYLE} preventStyleDiffing />
        </DeckGL>
      </div>
    );
  }
}*/

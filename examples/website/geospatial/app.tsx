// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {type ReactNode, useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';

import {Map} from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';

import {DeckGL} from '@deck.gl/react/legacy';
import {MapController} from '@deck.gl/core';
import {GeoJsonLayer} from '@deck.gl/layers';
import {ColumnPanel, CustomPanel} from '@deck.gl-community/panels';
import {SidebarPanelWidget} from '@deck.gl-community/widgets';
import {GeoArrowLayer} from '@deck.gl-community/layers/source-layers';
import {createDeckFullscreenWidget, createDeckStatsWidget} from '../shared/create-deck-stats-widget';
import {
  createExampleSourcePanel,
  getExampleSourceFromUrl,
  type ExampleSource
} from '../shared/example-source-picker';
import {getExampleDevicePixelRatio, getExampleRowLimit} from '../shared/example-performance';

// import {FileUploader} from './components/file-uploader';

import type {Example} from './examples';
import {INITIAL_LOADER_NAME, INITIAL_EXAMPLE_NAME, EXAMPLES} from './examples';

import type {Table, GeoJSON, Schema} from '@loaders.gl/core/schema';
import type {Table as ArrowTable} from 'apache-arrow';
import {load, LoaderOptions} from '@loaders.gl/core';
import {GeoArrowLoader} from '@loaders.gl/tables/geoarrow';
import {
  convertGeoArrowToTable,
  getGeometryColumnsFromSchema,
  type GeoArrowEncoding,
  type GeoArrowMetadata
} from '@loaders.gl/core/geoarrow';
import {GeoParquetLoader, ParquetLoader} from '@loaders.gl/tables/parquet';
import {FlatGeobufLoader} from '@loaders.gl/geospatial/flatgeobuf';
import {GeoPackageLoader} from '@loaders.gl/geospatial/geopackage';
import {ShapefileLoader} from '@loaders.gl/geospatial/shapefile';
import {KMLLoader} from '@loaders.gl/geospatial/kml';
import {GPXLoader} from '@loaders.gl/geospatial/gpx';
import {TCXLoader} from '@loaders.gl/geospatial/tcx';
import {TopoJSONLoader} from '@loaders.gl/geospatial/topojson';
import {CSVLoader} from '@loaders.gl/tables/csv';
import {GeoJSONLoader} from '@loaders.gl/tables/geojson/bundled';
import {convertWKBTableToGeoJSON} from '@loaders.gl/core/geoarrow';
import {getGeoMetadata} from '@loaders.gl/core/schema';
import {convertArrowToSchema, convertTable, getTableLength, isArrowTable} from '@loaders.gl/core/schema-utils';

// Needed for ParquetLoader zstd support
import {ZstdCodec} from 'zstd-codec';
import '@deck.gl/widgets/stylesheet.css';

maplibregl.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

export const INITIAL_MAP_STYLE =
  'https://loaders.gl/mapstyle/deck-light.json';

const LOADER_OPTIONS = {
  core: {
    worker: false,
    limit: getExampleRowLimit()
  },
  modules: {
    'zstd-codec': ZstdCodec
  },
  gis: {
    reproject: true,
    _targetCrs: 'WGS84'
  },
  parquet: {
    shape: 'geojson-table',
    preserveBinary: true
  },
  arrow: {
    shape: 'geojson-table'
  },
  geopackage: {
    shape: 'geojson-table',
    sqlJsCDN: 'https://cdn.jsdelivr.net/npm/sql.js@1.14.1/dist/'
    // table: 'FEATURESriversds'
  },
  shapefile: {
    shape: 'geojson-table'
  },
  kml: {
    shape: 'geojson-table'
  },
  gpx: {
    shape: 'geojson-table'
  },
  tcx: {
    shape: 'geojson-table'
  },
  topojson: {
    shape: 'geojson-table'
  },
  csv: {
    shape: 'object-row-table',
    detectGeometryColumns: true
  }
} as const;

/** Pitch limit shared by the deck.gl controller and the MapLibre basemap. */
const MAX_PITCH = 85;

type TableFormat = 'geojson' | 'geoarrow';
type ParquetLoaderName = 'parquet' | 'geoparquet';
type LoadedDataName = 'geojson' | 'geoarrow';
type LoadedGeometryType = GeoArrowEncoding | string | null;

const VIEW_STATE = {
  height: 600,
  width: 800,
  pitch: 45,
  maxPitch: 60,
  bearing: 0,
  minZoom: 1,
  maxZoom: 30,
  zoom: 11
};

export const INITIAL_VIEW_STATE = {
  latitude: 49.254,
  longitude: -123.13,
  zoom: 11,
  maxZoom: 16,
  pitch: 45,
  bearing: 0
};

type AppProps = {
  /** Controls which examples are shown */
  format?: string;
  /** Selects the initial loader for GeoParquet examples. */
  parquetLoaderName?: ParquetLoaderName;
  /** Whether to hide the example controls, metadata, and descriptive overlay. */
  hideChrome?: boolean;
  /** Any informational text to display in the overlay */
  children?: ReactNode;
};

/** A native Arrow table or portable loader output displayed by this example. */
type LoadedTable = ArrowTable | Table;

type AppState = {
  // EXAMPLE STATE
  table: LoadedTable | null;
  layerProps?: Record<string, unknown>;
  getTooltipData?: Function; // (object: Properties) => {title: string; properties: Record<string, unknown>};
  selectedCategoryName?: string | null;
  selectedExampleName?: string | null;
  selectedExample?: Example | null;
  error?: string | null;
  loading?: boolean;
  loadDurationSeconds?: number | null;
  loadedDataName: LoadedDataName;
  loadedGeometryType: LoadedGeometryType;
  // CURRENT VIEW POINT / CAMERA POSITION
  viewState: Record<string, unknown>;
};

/**
 * A Geospatial table map viewer
 */
export default function App(props: AppProps = {}) {
  const [tableFormat, setTableFormat] = useState<TableFormat>('geoarrow');
  const [parquetLoaderName, setParquetLoaderName] = useState<ParquetLoaderName>(
    props.parquetLoaderName ?? 'parquet'
  );
  const previousTableFormat = useRef(tableFormat);
  const loadRequestIdRef = useRef(0);
  const availableExamples = useMemo(
    () => getExamplesForFormat(EXAMPLES, props.format),
    [props.format]
  );
  const [state, setState] = useState<AppState>({
    table: null,
    viewState: INITIAL_VIEW_STATE,
    selectedExample: null,
    selectedCategoryName: null,
    selectedExampleName: null,
    error: null,
    loading: false,
    loadDurationSeconds: null,
    loadedDataName: 'geojson',
    loadedGeometryType: null
  });

  useEffect(() => {
    const shareableSource = getExampleSourceFromUrl('geospatial');
    if (shareableSource) {
      void loadExampleSource(shareableSource);
      return;
    }

    const initialCategoryName = props.format || INITIAL_LOADER_NAME;
    const initialExamples = availableExamples[initialCategoryName];
    if (!initialExamples) {
      return;
    }

    const initialExampleName = props.format
      ? Object.keys(initialExamples)[0]
      : INITIAL_EXAMPLE_NAME;
    const initialExample = initialExamples[initialExampleName];
    if (!initialExample) {
      return;
    }

    void loadExample(
      initialCategoryName,
      initialExampleName,
      initialExample,
      selectTableFormatForExample(initialExample, previousTableFormat.current),
      parquetLoaderName
    );
  }, [availableExamples, parquetLoaderName, props.format]);

  useEffect(() => {
    const formatChanged = previousTableFormat.current !== tableFormat;
    previousTableFormat.current = tableFormat;

    if (!formatChanged || !state.selectedCategoryName || !state.selectedExample || !state.selectedExampleName) {
      return;
    }

    void loadExample(
      state.selectedCategoryName,
      state.selectedExampleName,
      state.selectedExample,
      tableFormat
    );
  }, [
    state.selectedCategoryName,
    state.selectedExample,
    state.selectedExampleName,
    tableFormat,
    parquetLoaderName
  ]);

  const widgets = useMemo(() => {
    if (props.hideChrome) {
      return [];
    }

    return [
      createDeckFullscreenWidget('geospatial-fullscreen'),
      createDeckStatsWidget('geospatial-stats'),
      new SidebarPanelWidget({
        id: 'geospatial-example-sidebar',
        placement: 'top-right',
        side: 'right',
        widthPx: Math.min(420, window.innerWidth - 100, window.innerHeight - 100),
        button: true,
        defaultOpen: !window.matchMedia('(max-width: 996px) and (pointer: coarse)').matches,
        panel: new ColumnPanel({
          id: 'geospatial-example-panel',
            title: getLoaderDisplayName(state.selectedCategoryName, tableFormat, parquetLoaderName),
          panels: [
            createExampleSourcePanel({
              surface: 'geospatial',
              selectedLabel: getExampleSourceName(state.selectedExample, state.selectedExampleName),
              selectedUrl: typeof state.selectedExample?.data === 'string' ? state.selectedExample.data : undefined,
              onSourceChange: (source) => {
                void loadExampleSource(source);
              }
            }),
            new CustomPanel({
              id: 'geospatial-example-controls',
              title: '',
              onRenderHTML: (rootElement) =>
                renderGeospatialSidebar(rootElement, {
                  examples: availableExamples,
                  selectedCategoryName: state.selectedCategoryName,
                  selectedExampleName: state.selectedExampleName,
                  tableFormat,
                  parquetLoaderName,
                  activeLayerName: getActiveLayerName(state.table),
                  sourceName: getExampleSourceName(state.selectedExample, state.selectedExampleName),
                  loadedDataName: state.loadedDataName,
                  loadedGeometryType: state.loadedGeometryType,
                  rowCount: getTableRowCount(state.table),
                  loadDurationSeconds: state.loadDurationSeconds,
                  loading: Boolean(state.loading),
                  error: state.error,
                  schema: state.table?.schema ? JSON.stringify(state.table.schema, null, 2) : null,
                  viewState: state.viewState,
                  onExampleChange: ({categoryName, exampleName}) => {
                    const example = availableExamples[categoryName]?.[exampleName];
                    if (example) {
                      void loadExample(
                        categoryName,
                        exampleName,
                        example,
                        selectTableFormatForExample(example, tableFormat),
                        parquetLoaderName
                      );
                    }
                  },
                  onTableFormatChange: setTableFormat,
                  onParquetLoaderChange: setParquetLoaderName
                })
            })
          ]
        })
      })
    ];
  }, [
    availableExamples,
    props.hideChrome,
    state.error,
    state.loadedDataName,
    state.loadedGeometryType,
    state.loadDurationSeconds,
    state.loading,
    state.selectedCategoryName,
    state.selectedExample,
    state.selectedExampleName,
    state.table?.shape,
    state.table?.schema,
    state.viewState,
    tableFormat,
    parquetLoaderName
  ]);

  return (
    <div style={{position: 'relative', height: '100%'}}>
      <DeckGL
        useDevicePixels={getExampleDevicePixelRatio()}
        layers={renderLayer(state)}
        viewState={state.viewState}
        onViewStateChange={({viewState}) => setState((state) => ({...state, viewState}))}
        controller={{type: MapController, maxPitch: MAX_PITCH} as any}
        getTooltip={({object}) => getTooltipData({object}, state)}
        widgets={widgets}
      >
        {/* Keep the same pitch limit as the deck.gl controller. MapLibre stops at 60 by default. */}
        <Map reuseMaps mapLib={maplibregl} mapStyle={INITIAL_MAP_STYLE} maxPitch={MAX_PITCH} />
      </DeckGL>
    </div>
  );
  /**
   * Returns the table format for a newly selected example, and switches to the example's preferred
   * format when it has one. The format effect does not reload, because the load below uses it.
   */
  function selectTableFormatForExample(example: Example, currentFormat: TableFormat): TableFormat {
    const nextFormat = example.tableFormat ?? currentFormat;
    if (nextFormat !== currentFormat) {
      previousTableFormat.current = nextFormat;
      setTableFormat(nextFormat);
    }
    return nextFormat;
  }

  async function loadExample(
    categoryName: string,
    exampleName: string,
    example: Example,
    nextTableFormat: TableFormat,
    nextParquetLoaderName: ParquetLoaderName
  ) {
    const url = example.data;
    const loaderOptions = getLoaderOptions(example, nextTableFormat, nextParquetLoaderName);
    const loaders = getLoaders(example, nextTableFormat, nextParquetLoaderName);
    const requestId = ++loadRequestIdRef.current;
    const loadStartTime = performance.now();

    setState((state) => ({
      ...state,
      loading: true,
      loadDurationSeconds: null,
      selectedCategoryName: categoryName,
      selectedExampleName: exampleName,
      selectedExample: example,
      error: null
    }));

    try {
      const rawTable = (await load(url, loaders as any, loaderOptions)) as LoadedTable;
      if (requestId !== loadRequestIdRef.current) {
        return;
      }
      const loadedTableInfo = getLoadedTableInfo(rawTable);
      const table = normalizeLoadedTable(rawTable, example);
      console.log('Loaded table', url, table);
      const viewState = {...state.viewState, ...example.viewState};
      const loadDurationSeconds = (performance.now() - loadStartTime) / 1000;
      setState((state) => ({
        ...state,
        table,
        viewState,
        selectedCategoryName: categoryName,
        selectedExampleName: exampleName,
        selectedExample: example,
        error: null,
        loading: false,
        loadDurationSeconds,
        loadedDataName: loadedTableInfo.loadedDataName,
        loadedGeometryType: loadedTableInfo.loadedGeometryType
      }));
    } catch (error) {
      if (requestId !== loadRequestIdRef.current) {
        return;
      }
      console.error('Failed to load table', url, error);
      const message = error instanceof Error ? error.message : String(error);
      setState((state) => ({
        ...state,
        selectedCategoryName: categoryName,
        selectedExampleName: exampleName,
        selectedExample: example,
        error: `Could not load ${exampleName}: ${message}`,
        loading: false,
        loadDurationSeconds: null
      }));
    }
  }

  async function loadExampleSource(source: ExampleSource): Promise<void> {
    const formatToCategory: Record<string, string> = {
      CSV: 'CSV',
      GeoArrow: 'GeoArrow',
      GeoJSON: 'GeoJSON',
      TopoJSON: 'TopoJSON',
      GeoPackage: 'GeoPackage',
      GeoParquet: 'GeoParquet',
      FlatGeobuf: 'FlatGeobuf',
      KML: 'KML',
      GPX: 'GPX',
      TCX: 'TCX',
      Shapefile: 'Shapefile',
      Auto: 'GeoJSON'
    };
    const categoryName = formatToCategory[source.format] || 'GeoJSON';
    const example: Example = {
      format: source.format.toLowerCase() as Example['format'],
      data: source.value
    };
    await loadExample(categoryName, source.label, example, tableFormat, parquetLoaderName);
  }
}

function getLoaders(
  example: Example,
  tableFormat: TableFormat,
  parquetLoaderName: ParquetLoaderName
) {
  if (tableFormat === 'geojson') {
    switch (example.format) {
      case 'geopackage':
        return [GeoPackageLoader];
      case 'shapefile':
        return [ShapefileLoader];
      case 'kml':
        return [KMLLoader];
      case 'gpx':
        return [GPXLoader];
      case 'tcx':
        return [TCXLoader];
      case 'geojson':
        return [GeoJSONLoader];
      case 'topojson':
        return [TopoJSONLoader];
      case 'csv':
        return [CSVLoader];
      case 'flatgeobuf':
        return [FlatGeobufLoader];
      case 'geoparquet':
        return [parquetLoaderName === 'parquet' ? ParquetLoader : GeoParquetLoader];
      case 'geoarrow':
        return [GeoArrowLoader];
      default:
        return [GeoJSONLoader];
    }
  }

  switch (example.format) {
    case 'geopackage':
      return [GeoPackageLoader];
    case 'shapefile':
      return [ShapefileLoader];
    case 'kml':
      return [KMLLoader];
    case 'gpx':
      return [GPXLoader];
    case 'tcx':
      return [TCXLoader];
    case 'geojson':
      return [GeoJSONLoader];
    case 'topojson':
      return [TopoJSONLoader];
    case 'csv':
      return [CSVLoader];
    case 'flatgeobuf':
      return [FlatGeobufLoader];
    case 'geoparquet':
      return [parquetLoaderName === 'parquet' ? ParquetLoader : GeoParquetLoader];
    case 'geoarrow':
      return [GeoArrowLoader];
    default:
      return [GeoJSONLoader];
  }
}

function getLoaderOptions(
  example: Example,
  tableFormat: TableFormat,
  parquetLoaderName: ParquetLoaderName
): LoaderOptions {
  const nativeTableShape = tableFormat === 'geoarrow' ? 'arrow' : 'geojson-table';

  const options: Record<string, any> = {
    ...LOADER_OPTIONS,
    parquet: {
      ...LOADER_OPTIONS.parquet,
      shape: tableFormat === 'geoarrow' ? 'arrow' : parquetLoaderName === 'parquet' ? 'object-row-table' : 'geojson-table'
    },
    arrow: {
      ...LOADER_OPTIONS.arrow,
      shape: example.format === 'geoarrow' ? 'arrow' : LOADER_OPTIONS.arrow.shape
    },
    geopackage: {
      ...LOADER_OPTIONS.geopackage,
      shape: nativeTableShape
    },
    shapefile: {
      ...LOADER_OPTIONS.shapefile,
      shape: nativeTableShape,
      geoarrowEncoding: tableFormat === 'geoarrow' ? 'geoarrow' : 'geoarrow.wkb'
    },
    kml: {
      ...LOADER_OPTIONS.kml,
      shape: nativeTableShape
    },
    gpx: {
      ...LOADER_OPTIONS.gpx,
      shape: nativeTableShape
    },
    tcx: {
      ...LOADER_OPTIONS.tcx,
      shape: nativeTableShape
    },
    topojson: {
      ...LOADER_OPTIONS.topojson,
      shape: nativeTableShape
    },
    flatgeobuf: {
      shape: nativeTableShape
    },
    csv: {
      ...LOADER_OPTIONS.csv,
      shape: tableFormat === 'geoarrow' ? 'arrow' : 'object-row-table'
    }
  };

  // Merge the options of the selected entry into the option groups.
  for (const [group, groupOptions] of Object.entries(example.loaderOptions || {})) {
    options[group] = {...options[group], ...groupOptions};
  }

  return options as LoaderOptions;
}

function normalizeLoadedTable(table: LoadedTable, example?: Example | null): LoadedTable {
  if (isArrowTable(table)) {
    if (getGeoArrowLayerGeometryColumn(table)) {
      return table;
    }

    try {
      return convertGeoArrowToTable(table, 'geojson-table');
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes('No GeoArrow geometry column found')) {
        throw error;
      }
      return convertWKBArrowTableToGeoJSON(table);
    }
  }

  if (example?.format === 'csv') {
    return convertWKBTableToGeoJSON(table as any, table.schema as Schema);
  }

  return table;
}

function convertWKBArrowTableToGeoJSON(table: ArrowTable): Table {
  const objectRowTable = convertTable(table, 'object-row-table');
  return convertWKBTableToGeoJSON(objectRowTable, objectRowTable.schema as Schema);
}

function getLoaderDisplayName(
  selectedCategoryName?: string | null,
  tableFormat: TableFormat = 'geojson',
  parquetLoaderName: ParquetLoaderName = 'parquet'
): string {
  switch (selectedCategoryName) {
    case 'GeoArrow':
      return 'GeoArrowLoader';
    case 'GeoParquet':
      return parquetLoaderName === 'parquet' ? 'ParquetLoader' : 'GeoParquetLoader';
    case 'GeoJSON':
      return 'GeoJSONLoader';
    case 'TopoJSON':
      return 'TopoJSONLoader';
    case 'CSV':
      return tableFormat === 'geoarrow' ? "CSVLoader (shape: 'arrow')" : 'CSVLoader';
    case 'GeoPackage':
      return tableFormat === 'geoarrow'
        ? "GeoPackageLoader (shape: 'arrow')"
        : 'GeoPackageLoader';
    case 'FlatGeobuf':
      return 'FlatGeobufLoader';
    case 'Shapefile':
      return tableFormat === 'geoarrow'
        ? "ShapefileLoader (shape: 'arrow', typed GeoArrow)"
        : 'ShapefileLoader';
    case 'KML':
      return 'KMLLoader';
    case 'GPX':
      return 'GPXLoader';
    case 'TCX':
      return 'TCXLoader';
    default:
      return 'Loader';
  }
}

function getActiveLayerName(table: LoadedTable | null): string {
  if (getGeoArrowLayerGeometryColumn(table)) {
    return 'GeoArrowLayer';
  }

  return 'GeoJsonLayer';
}

function getLoadedTableInfo(table: LoadedTable): {
  loadedDataName: LoadedDataName;
  loadedGeometryType: LoadedGeometryType;
} {
  if (!isArrowTable(table)) {
    return {
      loadedDataName: 'geojson',
      loadedGeometryType: null
    };
  }

  const geometryColumn = getGeoArrowLayerGeometryColumn(table);
  if (geometryColumn) {
    return {
      loadedDataName: 'geoarrow',
      loadedGeometryType: getGeoArrowColumns(table)[geometryColumn]?.encoding || null
    };
  }

  const geoMetadata = getGeoMetadata(table.schema?.metadata);
  const geometryColumnName =
    geoMetadata?.primary_column || Object.keys(geoMetadata?.columns || {})[0] || null;
  const geometryEncoding = geometryColumnName
    ? geoMetadata?.columns?.[geometryColumnName]?.encoding || null
    : null;

  return {
    loadedDataName: geometryEncoding ? 'geoarrow' : 'geojson',
    loadedGeometryType: geometryEncoding
  };
}

function renderLayer({table, selectedExample}: {table: LoadedTable | null; selectedExample?: Example | null}) {
  if (!table) {
    return [];
  }

  const geometryColumn = getGeoArrowLayerGeometryColumn(table);
  if (geometryColumn) {
    const arrowTable = table as ArrowTable;
    return [
      new GeoArrowLayer({
        id: 'geoarrow-layer',
        data: arrowTable,
        geometryColumn,
        pickable: true,
        autoHighlight: true,
        highlightColor: [0, 255, 0],
        opacity: 1,
        ...getGeoArrowExampleLayerProps(selectedExample?.layerProps)
      })
    ];
  }

  const geojson = table as GeoJSON;
  return [
    new GeoJsonLayer({
      id: 'geojson-layer',
      data: geojson,

      pickable: true,
      autoHighlight: true,
      highlightColor: [0, 255, 0],

      // Visuals
      opacity: 1.0,
      stroked: false,
      filled: true,
      extruded: true,
      wireframe: true,
      // getElevation: (f) => Math.sqrt(f?.properties?.valuePerSqm) * 10,
      // lines
      getLineColor: [0, 0, 255],
      getLineWidth: 3,
      lineWidthUnits: 'pixels',
      // point fills
      getFillColor: [255, 0, 0],
      getPointRadius: 100,
      pointRadiusScale: 500,
      // pointRadiusUnits: 'pixels',
      ...selectedExample?.layerProps
    })
  ];
}

function getGeoArrowLayerGeometryColumn(table: LoadedTable | null): string | null {
  if (!isArrowTable(table)) {
    return null;
  }

  const geometryColumns = getGeoArrowColumns(table);
  const geometryColumnNames = Object.keys(geometryColumns);
  if (geometryColumnNames.length !== 1) {
    return null;
  }

  const geometryColumnName = geometryColumnNames[0];
  const geometryMetadata = geometryColumns[geometryColumnName];
  return isGeoArrowLayerEncodingSupported(geometryMetadata.encoding) ? geometryColumnName : null;
}

function getGeoArrowColumns(table: ArrowTable): Record<string, GeoArrowMetadata> {
  const schema = convertArrowToSchema(table.schema);
  return getGeometryColumnsFromSchema(schema);
}

function isGeoArrowLayerEncodingSupported(encoding?: GeoArrowEncoding): boolean {
  return Boolean(encoding);
}

function getGeoArrowExampleLayerProps(layerProps: Record<string, unknown> | undefined) {
  const sharedLayerProps = {
    pointLayerProps: {
      getFillColor: [255, 0, 0, 255] as [number, number, number, number],
      getRadius: 100,
      radiusScale: 500
    },
    pathLayerProps: {
      getColor: [0, 0, 255, 255] as [number, number, number, number],
      getWidth: 3,
      widthUnits: 'pixels' as const
    },
    solidPolygonLayerProps: {
      filled: true,
      extruded: true,
      wireframe: true,
      getFillColor: [255, 0, 0, 255] as [number, number, number, number],
      getLineColor: [0, 0, 255, 255] as [number, number, number, number]
    }
  };

  if (!layerProps) {
    return sharedLayerProps;
  }

  return {
    pointLayerProps: {
      ...sharedLayerProps.pointLayerProps,
      ...translateGeoJsonPointProps(layerProps)
    },
    pathLayerProps: {
      ...sharedLayerProps.pathLayerProps,
      ...translateGeoJsonPathProps(layerProps)
    },
    solidPolygonLayerProps: {
      ...sharedLayerProps.solidPolygonLayerProps,
      ...translateGeoJsonPolygonProps(layerProps)
    }
  };
}

function translateGeoJsonPointProps(layerProps: Record<string, unknown>) {
  const translatedProps: Record<string, unknown> = {};

  if ('getPointRadius' in layerProps) {
    translatedProps.getRadius = layerProps.getPointRadius;
  }
  if ('pointRadiusScale' in layerProps) {
    translatedProps.radiusScale = layerProps.pointRadiusScale;
  }
  if ('pointRadiusUnits' in layerProps) {
    translatedProps.radiusUnits = layerProps.pointRadiusUnits;
  }
  if ('getFillColor' in layerProps) {
    translatedProps.getFillColor = layerProps.getFillColor;
  }
  if ('getLineColor' in layerProps) {
    translatedProps.getLineColor = layerProps.getLineColor;
  }
  if ('getLineWidth' in layerProps) {
    translatedProps.getLineWidth = layerProps.getLineWidth;
  }

  return translatedProps;
}

function translateGeoJsonPathProps(layerProps: Record<string, unknown>) {
  const translatedProps: Record<string, unknown> = {};

  if ('getLineColor' in layerProps) {
    translatedProps.getColor = layerProps.getLineColor;
  }
  if ('getLineWidth' in layerProps) {
    translatedProps.getWidth = layerProps.getLineWidth;
  }
  if ('lineWidthUnits' in layerProps) {
    translatedProps.widthUnits = layerProps.lineWidthUnits;
  }

  return translatedProps;
}

function translateGeoJsonPolygonProps(layerProps: Record<string, unknown>) {
  const translatedProps: Record<string, unknown> = {};

  if ('filled' in layerProps) {
    translatedProps.filled = layerProps.filled;
  }
  if ('extruded' in layerProps) {
    translatedProps.extruded = layerProps.extruded;
  }
  if ('wireframe' in layerProps) {
    translatedProps.wireframe = layerProps.wireframe;
  }
  if ('getFillColor' in layerProps) {
    translatedProps.getFillColor = layerProps.getFillColor;
  }
  if ('getLineColor' in layerProps) {
    translatedProps.getLineColor = layerProps.getLineColor;
  }
  if ('getElevation' in layerProps) {
    translatedProps.getElevation = layerProps.getElevation;
  }

  return translatedProps;
}

function getTooltipData({object}, state) {
  const {getTooltipData: getSpecialTooltipData} = state.selectedExample ?? {};
  const {title, properties} = getSpecialTooltipData
    ? getSpecialTooltipData({object})
    : getDefaultTooltipData({object});
  const props = Object.entries(properties)
    .map(([key, value]) => `<div>${key}: ${value}</div>`)
    .join('\n');
  const coordinates =
    object?.geometry?.coordinates &&
    Array.isArray(object.geometry.coordinates) &&
    object.geometry.coordinates.length >= 2
      ? `<div>Coords: ${object.geometry.coordinates[0]};${object.geometry.coordinates[1]}</div>`
      : '';
  return (
    object && {
      html: `\
<h2>${title}</h2>
${props}
${coordinates}`,
      style: {
        backgroundColor: '#ddd',
        fontSize: '0.8em'
      }
    }
  );
}

function getDefaultTooltipData({object}) {
  const {name, ...properties} = object?.properties || {};
  return {
    title: name,
    properties
  };
}

export function renderToDOM(container) {
  createRoot(container).render(<App />);
}

function getExamplesForFormat(
  examples: Record<string, Record<string, Example>>,
  format?: string
): Record<string, Record<string, Example>> {
  if (format) {
    return {[format]: examples[format]};
  }

  return {...examples};
}

function getTableRowCount(table: LoadedTable | null): number | null {
  if (!table) {
    return null;
  }
  try {
    return getTableLength(table);
  } catch {
    return null;
  }
}

function renderGeospatialSidebar(
  rootElement: HTMLElement,
  options: {
    examples: Record<string, Record<string, Example>>;
    selectedCategoryName?: string | null;
    selectedExampleName?: string | null;
    tableFormat: TableFormat;
    parquetLoaderName: ParquetLoaderName;
    activeLayerName: string;
    sourceName: string;
    loadedDataName: LoadedDataName;
    loadedGeometryType: LoadedGeometryType;
    rowCount: number | null;
    loadDurationSeconds?: number | null;
    loading: boolean;
    error?: string | null;
    schema: string | null;
    viewState: Record<string, unknown>;
    onExampleChange: (selection: {categoryName: string; exampleName: string}) => void;
    onTableFormatChange: (tableFormat: TableFormat) => void;
    onParquetLoaderChange: (loaderName: ParquetLoaderName) => void;
  }
): void {
  rootElement.replaceChildren();
  rootElement.style.display = 'flex';
  rootElement.style.flexDirection = 'column';
  rootElement.style.gap = '12px';
  rootElement.style.padding = '4px 0 0';

  rootElement.appendChild(
    createSidebarTitle(getLoaderDisplayName(options.selectedCategoryName, options.tableFormat))
  );

  rootElement.appendChild(
    createSelectSection({
      examples: options.examples,
      selectedCategoryName: options.selectedCategoryName,
      selectedExampleName: options.selectedExampleName,
      tableFormat: options.tableFormat,
      parquetLoaderName: options.parquetLoaderName,
      onExampleChange: options.onExampleChange,
      onTableFormatChange: options.onTableFormatChange,
      onParquetLoaderChange: options.onParquetLoaderChange
    })
  );

  rootElement.appendChild(
    createStatusSection({
      loading: options.loading,
      loadDurationSeconds: options.loadDurationSeconds,
      sourceName: options.sourceName,
      activeLayerName: options.activeLayerName,
      loadedDataName: options.loadedDataName,
      loadedGeometryType: options.loadedGeometryType,
      rowCount: options.rowCount
    })
  );

  if (options.error) {
    rootElement.appendChild(createErrorSection(options.error));
  }

  rootElement.appendChild(createViewStateSection(options.viewState));
  rootElement.appendChild(createMetadataSection(options.schema ?? 'No metadata available'));
}

function createSidebarTitle(title: string): HTMLElement {
  const titleElement = document.createElement('div');
  titleElement.textContent = title;
  titleElement.style.fontSize = '28px';
  titleElement.style.fontWeight = '700';
  titleElement.style.lineHeight = '1.1';
  titleElement.style.margin = '0 0 4px';
  return titleElement;
}

function createSelectSection(options: {
  examples: Record<string, Record<string, Example>>;
  selectedCategoryName?: string | null;
  selectedExampleName?: string | null;
  tableFormat: TableFormat;
  parquetLoaderName: ParquetLoaderName;
  onExampleChange: (selection: {categoryName: string; exampleName: string}) => void;
  onTableFormatChange: (tableFormat: TableFormat) => void;
  onParquetLoaderChange: (loaderName: ParquetLoaderName) => void;
}): HTMLElement {
  const section = createSection();
  section.appendChild(createLabel('Dataset'));

  const selectElement = document.createElement('select');
  selectElement.style.width = '100%';
  selectElement.style.margin = '0';
  selectElement.style.padding = '8px';
  selectElement.style.border = '1px solid rgba(148, 163, 184, 0.55)';
  selectElement.style.borderRadius = '8px';
  selectElement.style.background = 'var(--menu-background, #fff)';
  selectElement.style.color = 'inherit';
  selectElement.addEventListener('change', (event) => {
    const nextValue = (event.target as HTMLSelectElement).value;
    const [categoryName, exampleName] = nextValue.split('.');
    options.onExampleChange({categoryName, exampleName});
  });

  for (const categoryName of Object.keys(options.examples)) {
    const examplesInCategory = options.examples[categoryName];
    const groupElement = document.createElement('optgroup');
    groupElement.label = categoryName;

    for (const exampleName of Object.keys(examplesInCategory)) {
      const optionElement = document.createElement('option');
      optionElement.value = `${categoryName}.${exampleName}`;
      optionElement.textContent = exampleName;
      groupElement.appendChild(optionElement);
    }

    selectElement.appendChild(groupElement);
  }

  selectElement.value = `${options.selectedCategoryName}.${options.selectedExampleName}`;
  section.appendChild(selectElement);

  section.appendChild(createLabel('Load As'));

  const formatSelectElement = document.createElement('select');
  formatSelectElement.style.width = '100%';
  formatSelectElement.style.margin = '0';
  formatSelectElement.style.padding = '8px';
  formatSelectElement.style.border = '1px solid rgba(148, 163, 184, 0.55)';
  formatSelectElement.style.borderRadius = '8px';
  formatSelectElement.style.background = 'var(--menu-background, #fff)';
  formatSelectElement.style.color = 'inherit';
  formatSelectElement.addEventListener('change', (event) => {
    options.onTableFormatChange((event.target as HTMLSelectElement).value as TableFormat);
  });

  for (const [value, label] of [
    ['geoarrow', 'GeoArrow'],
    ['geojson', 'GeoJSON']
  ] as const) {
    const optionElement = document.createElement('option');
    optionElement.value = value;
    optionElement.textContent = label;
    formatSelectElement.appendChild(optionElement);
  }

  formatSelectElement.value = options.tableFormat;
  section.appendChild(formatSelectElement);

  if (options.selectedCategoryName === 'GeoParquet') {
    const loaderDetailsElement = document.createElement('details');
    const loaderSummaryElement = document.createElement('summary');
    loaderSummaryElement.textContent = 'Loader options';
    loaderSummaryElement.style.cursor = 'pointer';
    loaderSummaryElement.style.fontSize = '11px';
    loaderDetailsElement.appendChild(loaderSummaryElement);
    const loaderSelectElement = document.createElement('select');
    loaderSelectElement.style.width = '100%';
    loaderSelectElement.style.marginTop = '6px';
    loaderSelectElement.style.padding = '4px 6px';
    loaderSelectElement.style.fontSize = '11px';
    loaderSelectElement.addEventListener('change', event => {
      options.onParquetLoaderChange((event.target as HTMLSelectElement).value as ParquetLoaderName);
    });
    for (const [value, label] of [
      ['parquet', 'ParquetLoader (TypeScript)'],
      ['geoparquet', 'GeoParquetLoader']
    ] as const) {
      const optionElement = document.createElement('option');
      optionElement.value = value;
      optionElement.textContent = label;
      loaderSelectElement.appendChild(optionElement);
    }
    loaderSelectElement.value = options.parquetLoaderName;
    loaderDetailsElement.appendChild(loaderSelectElement);
    section.appendChild(loaderDetailsElement);
  }
  return section;
}

function createStatusSection(options: {
  loading: boolean;
  loadDurationSeconds?: number | null;
  sourceName: string;
  activeLayerName: string;
  loadedDataName: LoadedDataName;
  loadedGeometryType: LoadedGeometryType;
  rowCount: number | null;
}): HTMLElement {
  const section = createSection();
  section.style.display = 'flex';
  section.style.flexDirection = 'column';
  section.style.alignItems = 'flex-start';
  section.style.gap = '8px';
  section.style.color = '#555';
  section.style.fontSize = '12px';
  section.style.lineHeight = '1.4';

  const summaryElement = document.createElement('div');
  summaryElement.style.display = 'flex';
  summaryElement.style.alignItems = 'center';
  summaryElement.style.gap = '8px';

  if (options.loading) {
    const spinnerElement = document.createElement('span');
    spinnerElement.setAttribute('aria-hidden', 'true');
    spinnerElement.style.width = '12px';
    spinnerElement.style.height = '12px';
    spinnerElement.style.border = '2px solid #bbb';
    spinnerElement.style.borderTopColor = '#222';
    spinnerElement.style.borderRadius = '999px';
    spinnerElement.style.display = 'inline-block';
    spinnerElement.style.animation = 'geospatial-loader-spin 0.8s linear infinite';
    summaryElement.appendChild(spinnerElement);
  }

  const labelElement = document.createElement('span');
  if (options.loading) {
    labelElement.textContent = 'Loading...';
  } else if (options.loadDurationSeconds !== null && options.loadDurationSeconds !== undefined) {
    const rowLabel = options.rowCount === 1 ? 'row' : 'rows';
    labelElement.textContent = `Loaded ${options.rowCount ?? 0} ${rowLabel} in ${options.loadDurationSeconds.toFixed(2)} s`;
  } else {
    labelElement.textContent = '';
  }
  summaryElement.appendChild(labelElement);
  section.appendChild(summaryElement);

  if (!options.loading) {
    const detailsElement = document.createElement('div');
    detailsElement.style.display = 'flex';
    detailsElement.style.alignItems = 'center';
    detailsElement.style.flexWrap = 'wrap';
    detailsElement.style.gap = '8px';

    const sourceNameElement = document.createElement('span');
    sourceNameElement.textContent = options.sourceName;
    sourceNameElement.style.fontFamily = 'monospace';
    sourceNameElement.style.fontSize = '13px';
    sourceNameElement.style.color = '#111';
    detailsElement.appendChild(sourceNameElement);
    detailsElement.appendChild(createArrowSeparator());
    detailsElement.appendChild(createBadge(options.loadedGeometryType || options.loadedDataName));
    detailsElement.appendChild(createArrowSeparator());
    detailsElement.appendChild(createBadge(options.activeLayerName));
    section.appendChild(detailsElement);
  }

  ensureGeospatialSpinnerStyle(document);
  return section;
}

function createBadge(value: string): HTMLElement {
  const valueElement = document.createElement('span');
  valueElement.textContent = value;
  valueElement.style.padding = '2px 8px';
  valueElement.style.borderRadius = '999px';
  valueElement.style.background = 'rgba(15, 23, 42, 0.08)';
  valueElement.style.fontFamily = 'monospace';
  valueElement.style.fontSize = '12px';
  return valueElement;
}

function createArrowSeparator(): HTMLElement {
  const separatorElement = document.createElement('span');
  separatorElement.textContent = '→';
  separatorElement.style.color = '#64748b';
  separatorElement.style.fontSize = '13px';
  return separatorElement;
}

function createErrorSection(message: string): HTMLElement {
  const element = document.createElement('div');
  element.textContent = message;
  element.style.color = '#b91c1c';
  element.style.whiteSpace = 'pre-wrap';
  return element;
}

function createViewStateSection(viewState: Record<string, unknown>): HTMLElement {
  const element = document.createElement('div');
  element.style.textAlign = 'center';
  const longitude = Number(viewState.longitude ?? 0);
  const latitude = Number(viewState.latitude ?? 0);
  const zoom = Number(viewState.zoom ?? 0);
  element.textContent = `center long/lat: ${longitude.toFixed(3)}, ${latitude.toFixed(3)}, zoom: ${zoom.toFixed(2)}`;
  return element;
}

function createMetadataSection(metadata: string): HTMLElement {
  const section = createSection();
  const preElement = document.createElement('pre');
  preElement.textContent = metadata;
  preElement.style.margin = '0';
  preElement.style.maxHeight = '320px';
  preElement.style.overflow = 'auto';
  preElement.style.padding = '12px';
  preElement.style.borderRadius = '8px';
  preElement.style.background = '#0f172a';
  preElement.style.color = '#e2e8f0';
  preElement.style.fontSize = '12px';
  preElement.style.lineHeight = '1.4';
  preElement.style.whiteSpace = 'pre-wrap';
  section.appendChild(preElement);

  return section;
}

function createSection(): HTMLElement {
  const section = document.createElement('section');
  section.style.display = 'flex';
  section.style.flexDirection = 'column';
  section.style.gap = '4px';
  return section;
}

function createLabel(text: string, htmlFor?: string): HTMLElement {
  const labelElement = document.createElement('label');
  labelElement.textContent = text;
  labelElement.style.fontWeight = '600';
  labelElement.style.display = 'block';
  if (htmlFor) {
    labelElement.htmlFor = htmlFor;
  }
  return labelElement;
}

function getExampleSourceName(
  selectedExample?: Example | null,
  selectedExampleName?: string | null
): string {
  const sourceUrl = selectedExample?.data;
  if (!sourceUrl) {
    return selectedExampleName || 'dataset';
  }

  if (typeof File !== 'undefined' && sourceUrl instanceof File) {
    return sourceUrl.name;
  }

  if (typeof sourceUrl !== 'string') {
    return selectedExampleName || 'dataset';
  }

  if (sourceUrl.startsWith('data:')) {
    return selectedExampleName || 'inline-data';
  }

  const pathname = sourceUrl.split('?')[0];
  const pathSegments = pathname.split('/').filter(Boolean);
  return pathSegments[pathSegments.length - 1] || selectedExampleName || pathname;
}

function ensureGeospatialSpinnerStyle(documentObject: Document): void {
  const styleId = 'geospatial-loader-sidebar-style';
  if (documentObject.getElementById(styleId)) {
    return;
  }

  const styleElement = documentObject.createElement('style');
  styleElement.id = styleId;
  styleElement.textContent = `
    @keyframes geospatial-loader-spin {
      to {
        transform: rotate(360deg);
      }
    }
  `;
  documentObject.head.appendChild(styleElement);
}

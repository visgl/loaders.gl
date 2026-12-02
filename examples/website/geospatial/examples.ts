// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

export type Example = {
  format:
    | 'geoarrow'
    | 'geoparquet'
    | 'geojson'
    | 'topojson'
    | 'geopackage'
    | 'flatgeobuf'
    | 'shapefile'
    | 'kml'
    | 'tcx'
    | 'gpx'
    | 'csv';
  data: string | File;
  attributions?: string[];
  viewState?: Record<string, unknown>;
  tileSize?: number[];
  layerProps?: Record<string, any>;
  /** Loader options for this entry. Each key is merged into the option group of the same name. */
  loaderOptions?: Record<string, Record<string, unknown>>;
  /**
   * Table format to show when this entry is selected. The user can still switch it.
   * Defaults to the current format.
   */
  tableFormat?: 'geojson' | 'geoarrow';
  getTooltipData?: (event: {
    object?: {
      properties?: Record<string, unknown>;
    };
  }) => null | {title: string; properties: Record<string, unknown>};
};

export const INITIAL_LOADER_NAME = 'GeoJSON';
export const INITIAL_EXAMPLE_NAME = 'Countries';

export const LOADERS_URL = 'https://raw.githubusercontent.com/visgl/loaders.gl/master';
const DECKGL_DATA_URL = 'https://raw.githubusercontent.com/visgl/deck.gl-data/master';
const PARQUET_PATH = '/formats/geoparquet';
const GEOMETRY_COLLECTION_WKB_DATA_URL =
  'data:application/vnd.apache.arrow.file;base64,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';

const GEOARROW_TEST_DATA = `${LOADERS_URL}/modules/tables/test/arrow/data/geoarrow`;
export const EXAMPLES: Record<string, Record<string, Example>> = {
  CSV: {
    'Points (WKT)': {
      format: 'csv',
      data: `${LOADERS_URL}/modules/tables/test/csv/data/geospatial-points-wkt.csv`,
      viewState: {longitude: -122.307, latitude: 37.834, zoom: 9.8},
      layerProps: {
        getPointRadius: 12,
        pointRadiusScale: 1,
        pointRadiusUnits: 'pixels'
      }
    },
    'Points (WKB)': {
      format: 'csv',
      data: `${LOADERS_URL}/modules/tables/test/csv/data/geospatial-points-wkb.csv`,
      viewState: {longitude: -122.307, latitude: 37.834, zoom: 9.8},
      layerProps: {
        getPointRadius: 12,
        pointRadiusScale: 1,
        pointRadiusUnits: 'pixels'
      }
    }
  },
  Shapefile: {
    'Countries and Graticules': {
      format: 'shapefile',
      data: `${LOADERS_URL}/modules/geospatial/test/shapefile/data/graticules-and-countries/99bfd9e7-bb42-4728-87b5-07f8c8ac631c2020328-1-1vef4ev.lu5nk.shp`,
      viewState: {longitude: -4.65, latitude: -29.76, zoom: 1.76},
      layerProps: {getFillColor: (_, {index}) => [0, index % 255, 0]}
    },
    'SF Topography': {
      format: 'shapefile',
      data: `${DECKGL_DATA_URL}/test-data/shapefile/geo_export_14556060-0002-4a9e-8ef0-03da3e246166.shp`,
      viewState: {latitude: 37.75, longitude: -122.4, zoom: 11}
    }
  },
  GeoArrow: {
    Point: {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/point.arrow`,
      viewState: {longitude: 30, latitude: 10, zoom: 4.5}
    },
    'Point (WKT)': {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/point_wkt.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    'Point (WKB)': {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/point_wkb.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    LineString: {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/line.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    Polygon: {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/polygon.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    MultiPolygon: {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/multipolygon.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    'MultiPolygon Hole': {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/multipolygon_hole.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    'GeometryCollection (WKB)': {
      format: 'geoarrow',
      data: GEOMETRY_COLLECTION_WKB_DATA_URL,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    },
    'MultiPolygon Hole (WKB)': {
      format: 'geoarrow',
      data: `${LOADERS_URL}/modules/core/test/geoarrow/data/geoarrow/multipolygon_hole_wkb.arrow`,
      viewState: {longitude: 25, latitude: 25, zoom: 3}
    }
  },
  GeoParquet: {
    Airports: {
      format: 'geoparquet',
      data: 'https://github.com/visgl/loaders.gl/raw/refs/heads/master/modules/tables/test/parquet/data/geoparquet/airports.parquet',
      viewState: {longitude: -4.65, latitude: -29.76, zoom: 1.76}
    },
    'Countries (zstd)': {
      format: 'geoparquet',
      data: 'https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/geoparquet/countries/countries_zstd.parquet',
      viewState: {
        height: 600,
        width: 800,
        pitch: 45,
        maxPitch: 60,
        bearing: 0,
        minZoom: 1,
        maxZoom: 30,
        zoom: 1.76,
        longitude: -4.65,
        latitude: -29.76
      },
      getTooltipData: function ({object}) {
        const {ADMIN, ...properties} = object?.properties || {};
        return {
          title: ADMIN as string,
          properties
        };
      }
    },
    'Major rivers (gzip)': {
      format: 'geoparquet',
      data: 'https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/geoparquet/major-rivers/major-rivers_0.4.0_gzip.parquet',
      viewState: {
        height: 600,
        width: 800,
        pitch: 45,
        maxPitch: 60,
        bearing: 0,
        minZoom: 1,
        maxZoom: 30,
        zoom: 1.76,
        longitude: -4.65,
        latitude: -29.76
      },
      getTooltipData: function ({object}) {
        const {NAME, ...properties} = object?.properties || {};
        return {
          title: NAME as string,
          properties
        };
      }
    },
    'Fort Collins streets (brotli)': {
      format: 'geoparquet',
      data: 'https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/geoparquet/fort-collins-streets/fort-collins-streets_0.4.0_brotli.parquet',
      viewState: {
        height: 600,
        width: 800,
        pitch: 45,
        maxPitch: 60,
        bearing: 0,
        minZoom: 1,
        maxZoom: 30,
        zoom: 13,
        longitude: -105.073,
        latitude: 40.542
      },
      getTooltipData: function ({object}) {
        const {STRNAME, ...properties} = object?.properties || {};
        return {
          title: STRNAME as string,
          properties
        };
      }
    },
    'Fort Collins address (no_compression)': {
      format: 'geoparquet',
      data: 'https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/geoparquet/fort-collins-address/fort-collins-address_0.4.0_no_compression.parquet',
      viewState: {
        height: 600,
        width: 800,
        pitch: 45,
        maxPitch: 60,
        bearing: 0,
        minZoom: 1,
        maxZoom: 30,
        longitude: -105.1003626,
        latitude: 40.5529294,
        zoom: 13
      },
      layerProps: {
        getPointRadius: 5,
        pointRadiusScale: 1,
        pointRadiusUnits: 'meters'
      },
      getTooltipData: function ({object}) {
        const {STRNAME, UNIT, NUMBER, ...properties} = object?.properties || {};
        return {
          title: `${UNIT || NUMBER} ${STRNAME}`,
          properties
        };
      }
    }
  },
  GeoJSON: {
    Vancouver: {
      format: 'geojson',
      data: `${DECKGL_DATA_URL}/examples/geojson/vancouver-blocks.json`,
      viewState: {latitude: 49.254, longitude: -123.13}
    },
    Countries: {
      format: 'geojson',
      data: 'https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_50m_admin_0_scale_rank.geojson',
      viewState: {longitude: -4.65, latitude: -29.76, zoom: 1.76}
    }
  },
  TopoJSON: {
    Countries: {
      format: 'topojson',
      data: `${LOADERS_URL}/modules/geospatial/test/topojson/data/world-atlas-countries-110m.topojson`,
      attributions: [
        'world-atlas 2.0.2, Copyright 2013-2019 Michael Bostock (ISC)',
        'Natural Earth (public domain)'
      ],
      viewState: {longitude: -4.65, latitude: -29.76, zoom: 1.76},
      // Convert only the countries. The `land` object would cover them.
      loaderOptions: {topojson: {objects: ['countries']}},
      // world-atlas does not cut rings at the antimeridian. Only GeoJsonLayer uses `wrapLongitude`,
      // so this entry opens as GeoJSON.
      tableFormat: 'geojson',
      layerProps: {getFillColor: (_, {index}) => [0, 128, index % 255], wrapLongitude: true}
    }
  },
  GeoPackage: {
    Rivers: {
      format: 'geopackage',
      data: 'https://raw.githubusercontent.com/ngageoint/geopackage-js/master/test/fixtures/rivers.gpkg',
      viewState: {longitude: -4.65, latitude: 0, zoom: 1.76}
    }
  },
  FlatGeobuf: {
    Countries: {
      format: 'flatgeobuf',
      data: `${LOADERS_URL}/modules/geospatial/test/flatgeobuf/data/countries.fgb`,
      viewState: {longitude: -4.65, latitude: -29.76, zoom: 1.76},
      layerProps: {getFillColor: (_, {index}) => [index % 255, 0, 0]}
    }
  },
  KML: {
    'Congressional Districts': {
      format: 'kml',
      data: `${DECKGL_DATA_URL}/formats/kml/congressional-districts/cb_2022_us_cd118_20m.kml`,
      viewState: {latitude: 14.5, longitude: -78.13, zoom: 2.6},
      layerProps: {getFillColor: (_, {index}) => [index % 255, 0, 0]}
    }
  },

  TCX: {
    'TXC Sample': {
      format: 'tcx',
      data: `${LOADERS_URL}/modules/geospatial/test/kml/data/tcx/tcx_sample.tcx`,
      viewState: {latitude: 37.89544935, longitude: -122.4883889, zoom: 16}
    }
  },

  GPX: {
    Trek: {
      format: 'gpx',
      data: `${LOADERS_URL}/modules/geospatial/test/kml/data/gpx/trek.gpx`,
      viewState: {latitude: 44.907783722, longitude: 6.08, zoom: 13}
    }
  },

  GeoArrowTest: {
    line: {format: 'geoarrow', data: `${GEOARROW_TEST_DATA}/line.arrow`},
    multiline: {format: 'geoarrow', data: `${GEOARROW_TEST_DATA}/multiline.arrow`},
    multipoint: {format: 'geoarrow', data: `${GEOARROW_TEST_DATA}/multipoint.arrow`},
    multipolygon: {
      format: 'geoarrow',
      data: `${GEOARROW_TEST_DATA}/multipolygon.arrow`
    },
    multipolygon_hole: {
      format: 'geoarrow',
      data: `${GEOARROW_TEST_DATA}/multipolygon_hole.arrow`
    },
    point: {format: 'geoarrow', data: `${GEOARROW_TEST_DATA}/point.arrow`},
    polygon: {format: 'geoarrow', data: `${GEOARROW_TEST_DATA}/polygon.arrow`}
  },

  GeoParquetTest: getGeoParquetTestExamples(),

  KMLTests: {
    // TODO - size of features is excessive.
    'KML Sample': {
      format: 'kml',
      data: `${LOADERS_URL}/modules/geospatial/test/kml/data/kml/KML_Samples.kml`,
      viewState: {latitude: 37.65, longitude: -121.7, zoom: 11}
    }
  }
};

// Add Geoparquet datasets

function getGeoParquetTestExamples() {
  const GeoParquet: Record<string, Example> = {};

  const compressions = ['snappy', 'gzip', 'brotli', 'no_compression'];
  const PARQUET_VERSION = '0.4.0';
  const parquetExtension = '.parquet';

  const files = [
    {name: 'Countries', urlPrefix: 'countries/countries', hasZstd: true},
    {name: 'Major rivers', urlPrefix: 'major-rivers/major-rivers'},
    {
      name: 'Fort Collins streets',
      urlPrefix: 'fort-collins-streets/fort-collins-streets',
      hasZstd: true,
      viewState: {
        longitude: -105.1003626,
        latitude: 40.5529294,
        zoom: 13
      }
    },
    {
      name: 'Fort Collins address',
      urlPrefix: 'fort-collins-address/fort-collins-address',
      viewState: {
        longitude: -105.1003626,
        latitude: 40.5529294,
        zoom: 13
      },
      layerProps: {
        getPointRadius: 5,
        pointRadiusScale: 1,
        pointRadiusUnits: 'meters'
      }
    }
  ];

  for (const file of files) {
    const {name, urlPrefix, hasZstd, layerProps, viewState} = file;
    for (const compression of compressions) {
      const data = `${DECKGL_DATA_URL}${PARQUET_PATH}/${urlPrefix}_${PARQUET_VERSION}_${compression}${parquetExtension}`;
      GeoParquet[`${name} (${compression})`] = {
        format: 'geoparquet',
        data,
        layerProps,
        viewState: {
          longitude: -4.65,
          latitude: -29.76,
          zoom: 1.76,
          ...viewState
        }
      };
    }
    if (hasZstd) {
      const data = `${DECKGL_DATA_URL}${PARQUET_PATH}/${urlPrefix}_zstd${parquetExtension}`;
      GeoParquet[`${name} (zstd)`] = {
        format: 'geoparquet',
        data,
        layerProps,
        viewState: {
          longitude: -4.65,
          latitude: -29.76,
          zoom: 1.76,
          ...viewState
        }
      };
    }
  }

  GeoParquet.NZBuildingFootprints = {
    format: 'geoparquet',
    data: 'https://storage.googleapis.com/open-geodata/linz-examples/nz-building-outlines.parquet',
    viewState: {
      latitude: 47.65,
      longitude: 7,
      zoom: 4.5,
      maxZoom: 20,
      maxPitch: 89,
      bearing: 0
    }
  };

  return GeoParquet;
}

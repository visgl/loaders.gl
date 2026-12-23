/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */
const sidebars = {
  Examples: [
    {
      type: 'doc',
      label: 'Overview',
      id: 'index'
    },
    {
      type: 'category',
      label: 'Cloud Native Queries',
      items: [
        'geospatial/stac',
        'geospatial/fsq-places',
        'geospatial/overture-parquet',
        'cloud-native/iceberg'
      ]
    },
    {
      type: 'category',
      label: 'General Data Formats',
      items: ['table/bson', 'table/json', 'table/xml']
    },
    {
      type: 'category',
      label: 'Image Formats',
      collapsed: false,
      items: [
        'textures'
        // 'gltf',
      ]
    },
    {
      type: 'category',
      label: 'Table Formats',
      items: [
        'table/arrow',
        'table/arrow-scan',
        'table/parquet',
        'table/avro',
        'table/orc',
        'table/csv',
        'table/csv-scan'
      ]
    },
    {
      type: 'category',
      label: 'Geospatial Table Formats',
      items: [
        'geospatial/csv',
        'geospatial/shapefile',
        'geospatial/geojson',
        'geospatial/topojson',
        'geospatial/geoarrow',
        'geospatial/flatgeobuf',
        'geospatial/geoparquet',
        'geospatial/geopackage',
        'geospatial/kml',
        'geospatial/gpx',
        'geospatial/tcx',
        'geospatial/gtfs',
        'geospatial/swmm'
      ]
    },
    {
      type: 'category',
      label: 'Geospatial Tile Formats',
      items: [
        'tiles/mvt',
        'tiles/pmtiles',
        'tiles/pmtiles-authoring',
        'tiles/3d-tiles-conversion',
        'tiles/table-tiler',
        'tiles/mlt'
      ]
    },
    {
      type: 'category',
      label: 'Geospatial 3D Tile Formats',
      items: [
        'i3s-building-scene-layer',
        'i3s-picking',
        'i3s-arcgis',
        'i3s-colorization-by-attributes',
        'i3s-profile-gallery',
        'i3s-slpk',
        '3d-tiles',
        'pointclouds/potree-source',
        'pointclouds/copc-source'
      ]
    },
    {
      type: 'category',
      label: 'Point Cloud Formats',
      items: [
        'pointclouds/gaussian-splats',
        'pointclouds/draco',
        'pointclouds/las',
        'pointclouds/pcd',
        'pointclouds/ply',
        'pointclouds/obj'
      ]
    },
    {
      type: 'category',
      label: 'Geospatial Raster Formats',
      items: ['geospatial/geotiff', 'geospatial/geo-zarr']
    },
    {
      type: 'category',
      label: 'Geospatial Processing',
      items: ['geospatial/clustering']
    },
    {
      type: 'category',
      label: 'Astronomy',
      items: ['celestial']
    },
    {
      type: 'category',
      label: 'Bioimaging Raster Formats',
      items: ['bioimaging/ome-tiff', 'bioimaging/ome-zarr']
    },
    {
      type: 'category',
      label: 'Space Science Formats',
      items: ['space/suvi-sun']
    },
    {
      type: 'category',
      label: 'Trace Formats',
      items: ['traces/chrome-trace']
    },
    {
      type: 'category',
      label: 'OGC Services',
      items: ['tiles/wms', 'tiles/wfs', 'tiles/wmts']
    },
    {
      type: 'category',
      label: 'ArcGIS Services',
      items: [
        'arcgis',
        'arcgis-items',
        'tiles/arcgis-image-server-tiles',
        'tiles/arcgis-image-server-lerc',
        'arcgis-scene-server',
        'tiles/arcgis-map-server',
        'tiles/arcgis-image-server',
        'tiles/arcgis-feature-server',
        'tiles/arcgis-vector-tile-server'
      ]
    },
    {
      type: 'category',
      label: 'Benchmarks',
      items: ['benchmarks']
    }
  ]
};

module.exports = sidebars;

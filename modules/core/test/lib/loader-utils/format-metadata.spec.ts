// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import {NPYFormat} from '@loaders.gl/scientific/npy';

import {Tiles3DFormat, Tile3DSubtreeFormat, ThreeTZFormat} from '@loaders.gl/tiles-3d/3d-tiles';
import {ArrowLoader} from '@loaders.gl/tables/arrow';
import {ArrowFormat} from '@loaders.gl/tables/arrow';
import {BSONFormat} from '@loaders.gl/documents/bson';
import {COPCFormat} from '@loaders.gl/tiles-3d/copc';
import {CSVFormat} from '@loaders.gl/tables/csv';
import {DracoFormat} from '@loaders.gl/scene/draco';
import {GeoPackageFormat} from '@loaders.gl/geospatial/geopackage';
import {GeoTIFFFormat, OMETiffFormat} from '@loaders.gl/raster/geotiff';
import {GLBFormat, GLTFFormat} from '@loaders.gl/scene/gltf';
import {
  ArcGISWebSceneFormat,
  I3SAttributeFormat,
  I3SBuildingSceneLayerFormat,
  I3SContentFormat,
  I3SFormat,
  I3SNodePageFormat,
  SLPKFormat
} from '@loaders.gl/tiles-3d/i3s';
import {ImageBitmapFormat, ImageFormat} from '@loaders.gl/images/image';
import {GeoJSONFormat, NDGeoJSONFormat} from '@loaders.gl/tables/geojson';
import {JSONFormat, NDJSONFormat} from '@loaders.gl/tables/json';
import {KMLFormat, KMZFormat} from '@loaders.gl/geospatial/kml';
import {GPXFormat} from '@loaders.gl/geospatial/gpx';
import {TopoJSONFormat} from '@loaders.gl/geospatial/topojson';
import {TCXFormat} from '@loaders.gl/geospatial/tcx';
import {ADSBFormat} from '@loaders.gl/scientific/adsb';
import {AISFormat} from '@loaders.gl/scientific/ais';
import {GTFSFormat} from '@loaders.gl/scientific/gtfs';
import {GTFSRealtimeFormat} from '@loaders.gl/scientific/gtfs-realtime';
import {OMMFormat} from '@loaders.gl/scientific/omm';
import {TLEFormat} from '@loaders.gl/scientific/tle';
import {LASFormat} from '@loaders.gl/pointclouds/las';
import {LERCFormat} from '@loaders.gl/raster/lerc';
import {MLTFormat} from '@loaders.gl/tiles/mlt';
import {MapStyleFormat, MVTFormat, TileJSONFormat} from '@loaders.gl/tiles/mvt';
import {NetCDFFormat} from '@loaders.gl/scientific/netcdf';
import {MTLFormat, OBJFormat} from '@loaders.gl/scene/obj';
import {ParquetFormat} from '@loaders.gl/tables/parquet';
import {PCDFormat} from '@loaders.gl/pointclouds/pcd';
import {PMTilesFormat} from '@loaders.gl/tiles/pmtiles';
import {
  PotreeBinFormat,
  PotreeFormat,
  PotreeHierarchyChunkFormat
} from '@loaders.gl/tiles-3d/potree';
import {DBFFormat, SHPFormat, ShapefileFormat} from '@loaders.gl/geospatial/shapefile';
import {QuantizedMeshFormat, TerrainFormat} from '@loaders.gl/raster/terrain';
import {BasisTextureFormat, KTX2BasisTextureFormat} from '@loaders.gl/images/basis';
import {CompressedTextureFormat, DDSTextureFormat} from '@loaders.gl/images/texture';
import {CrunchTextureFormat} from '@loaders.gl/images/crunch';
import {RadianceHDRFormat} from '@loaders.gl/images/radiance-hdr';
import {WKTCRSFormat, WKTFormat} from '@loaders.gl/geospatial/wkt';
import {HexWKBFormat, TWKBFormat, WKBFormat} from '@loaders.gl/geospatial/wkb';
import {
  CSWCapabilitiesFormat,
  CSWDomainFormat,
  CSWRecordsFormat,
  GMLFormat,
  WCSCapabilitiesFormat,
  WFSCapabilitiesFormat,
  WMSCapabilitiesFormat,
  WMSErrorFormat,
  WMSFeatureInfoFormat,
  WMSLayerDescriptionFormat,
  WMTSCapabilitiesFormat
} from '@loaders.gl/ogc/wms';
import {HTMLFormat} from '@loaders.gl/documents/html';
import {XMLFormat} from '@loaders.gl/documents/xml';
import {ZipFormat} from '@loaders.gl/archives/zip';
import {FlatGeobufLoader} from '@loaders.gl/geospatial/flatgeobuf';
import {FlatGeobufFormat} from '@loaders.gl/geospatial/flatgeobuf';
import {MVTLoader, TileJSONLoader} from '@loaders.gl/tiles/mvt';
import {PLYLoader} from '@loaders.gl/pointclouds/ply';
import {PLYFormat} from '@loaders.gl/pointclouds/ply';
import {VideoFormat} from '../../../../images/src/video-format';

const FORMAT_EXPORTS = [
  ['Tiles3DFormat', Tiles3DFormat, 'binary'],
  ['Tile3DSubtreeFormat', Tile3DSubtreeFormat, 'binary'],
  ['ThreeTZFormat', ThreeTZFormat, 'zip'],
  ['ArrowFormat', ArrowFormat, 'arrow'],
  ['BSONFormat', BSONFormat, 'binary'],
  ['COPCFormat', COPCFormat, 'binary'],
  ['CSVFormat', CSVFormat, 'csv'],
  ['DracoFormat', DracoFormat, 'binary'],
  ['FlatGeobufFormat', FlatGeobufFormat, 'flatbuffers'],
  ['GeoPackageFormat', GeoPackageFormat, 'sqlite'],
  ['GeoTIFFFormat', GeoTIFFFormat, 'image'],
  ['OMETiffFormat', OMETiffFormat, 'image'],
  ['GLBFormat', GLBFormat, 'binary'],
  ['GLTFFormat', GLTFFormat, 'binary'],
  ['I3SFormat', I3SFormat, 'binary'],
  ['I3SContentFormat', I3SContentFormat, 'binary'],
  ['I3SAttributeFormat', I3SAttributeFormat, 'binary'],
  ['I3SNodePageFormat', I3SNodePageFormat, 'json'],
  ['SLPKFormat', SLPKFormat, 'zip'],
  ['ArcGISWebSceneFormat', ArcGISWebSceneFormat, 'json'],
  ['I3SBuildingSceneLayerFormat', I3SBuildingSceneLayerFormat, 'json'],
  ['ImageFormat', ImageFormat, 'image'],
  ['ImageBitmapFormat', ImageBitmapFormat, 'image'],
  ['JSONFormat', JSONFormat, 'json'],
  ['GeoJSONFormat', GeoJSONFormat, 'json'],
  ['NDJSONFormat', NDJSONFormat, 'json'],
  ['NDGeoJSONFormat', NDGeoJSONFormat, 'json'],
  ['KMLFormat', KMLFormat, 'xml'],
  ['KMZFormat', KMZFormat, 'zip'],
  ['GPXFormat', GPXFormat, 'xml'],
  ['TCXFormat', TCXFormat, 'xml'],
  ['TopoJSONFormat', TopoJSONFormat, 'json'],
  ['ADSBFormat', ADSBFormat, 'json'],
  ['AISFormat', AISFormat, 'text'],
  ['GTFSFormat', GTFSFormat, 'zip'],
  ['GTFSRealtimeFormat', GTFSRealtimeFormat, 'protobuf'],
  ['OMMFormat', OMMFormat, 'text'],
  ['TLEFormat', TLEFormat, 'text'],
  ['LASFormat', LASFormat, 'binary'],
  ['LERCFormat', LERCFormat, 'binary'],
  ['MLTFormat', MLTFormat, 'binary'],
  ['TileJSONFormat', TileJSONFormat, 'json'],
  ['MapStyleFormat', MapStyleFormat, 'json'],
  ['MVTFormat', MVTFormat, 'protobuf'],
  ['NetCDFFormat', NetCDFFormat, 'binary'],
  ['OBJFormat', OBJFormat, 'text'],
  ['MTLFormat', MTLFormat, 'text'],
  ['ParquetFormat', ParquetFormat, 'parquet'],
  ['PCDFormat', PCDFormat, 'text'],
  ['PLYFormat', PLYFormat, 'text'],
  ['PMTilesFormat', PMTilesFormat, 'binary'],
  ['PotreeFormat', PotreeFormat, 'json'],
  ['PotreeHierarchyChunkFormat', PotreeHierarchyChunkFormat, 'binary'],
  ['PotreeBinFormat', PotreeBinFormat, 'binary'],
  ['ShapefileFormat', ShapefileFormat, 'binary'],
  ['SHPFormat', SHPFormat, 'binary'],
  ['DBFFormat', DBFFormat, 'binary'],
  ['TerrainFormat', TerrainFormat, 'image'],
  ['QuantizedMeshFormat', QuantizedMeshFormat, 'binary'],
  ['BasisTextureFormat', BasisTextureFormat, 'image'],
  ['CompressedTextureFormat', CompressedTextureFormat, 'image'],
  ['CrunchTextureFormat', CrunchTextureFormat, 'image'],
  ['RadianceHDRFormat', RadianceHDRFormat, 'image'],
  ['NPYFormat', NPYFormat, 'binary'],
  ['DDSTextureFormat', DDSTextureFormat, 'image'],
  ['KTX2BasisTextureFormat', KTX2BasisTextureFormat, 'image'],
  ['VideoFormat', VideoFormat, 'video'],
  ['WKTFormat', WKTFormat, 'text'],
  ['WKBFormat', WKBFormat, 'binary'],
  ['HexWKBFormat', HexWKBFormat, 'text'],
  ['TWKBFormat', TWKBFormat, 'binary'],
  ['WKTCRSFormat', WKTCRSFormat, 'text'],
  ['GMLFormat', GMLFormat, 'xml'],
  ['WMSCapabilitiesFormat', WMSCapabilitiesFormat, 'xml'],
  ['WFSCapabilitiesFormat', WFSCapabilitiesFormat, 'xml'],
  ['WMSErrorFormat', WMSErrorFormat, 'xml'],
  ['CSWCapabilitiesFormat', CSWCapabilitiesFormat, 'xml'],
  ['CSWDomainFormat', CSWDomainFormat, 'xml'],
  ['CSWRecordsFormat', CSWRecordsFormat, 'xml'],
  ['WCSCapabilitiesFormat', WCSCapabilitiesFormat, 'xml'],
  ['WMTSCapabilitiesFormat', WMTSCapabilitiesFormat, 'xml'],
  ['WMSFeatureInfoFormat', WMSFeatureInfoFormat, 'xml'],
  ['WMSLayerDescriptionFormat', WMSLayerDescriptionFormat, 'xml'],
  ['XMLFormat', XMLFormat, 'xml'],
  ['HTMLFormat', HTMLFormat, 'text'],
  ['ZipFormat', ZipFormat, 'zip']
] as const;

test('public Format exports include physical encoding', () => {
  for (const [name, format, encoding] of FORMAT_EXPORTS) {
    expect(format, name).toBeDefined();
    if (!format) {
      continue;
    }
    expect(format.encoding, name).toBe(encoding);
    expect(format.format, name).toBeTruthy();
  }
});

test('loader format metadata includes physical encoding and logical format', () => {
  expect(TileJSONLoader.encoding).toBe('json');
  expect(TileJSONLoader.format).toBe('tilejson');

  expect(MVTLoader.encoding).toBe('protobuf');
  expect(MVTLoader.format).toBe('mvt');

  expect(FlatGeobufLoader.encoding).toBe('flatbuffers');
  expect(FlatGeobufLoader.format).toBe('flatgeobuf');

  expect(ArrowLoader.encoding).toBe('arrow');
  expect(ArrowLoader.format).toBe('arrow');
});

test('hybrid format metadata preserves compatibility flags', () => {
  expect(PLYLoader.encoding).toBe('text');
  expect(PLYLoader.format).toBe('ply');
  expect(PLYLoader.text).toBe(true);
  expect(PLYLoader.binary).toBe(true);
});

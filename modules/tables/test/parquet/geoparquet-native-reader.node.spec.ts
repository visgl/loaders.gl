// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

import {expect, test} from 'vitest';
import type {Table} from 'apache-arrow';
import {encode, load} from '@loaders.gl/core';
import {encodeWKBGeometryValue} from '@loaders.gl/core/arrow-geometry/geometry-field';
import type {GeoArrowMetadata, GeoMetadata, ObjectRowTable} from '@loaders.gl/core/schema';
import {GeoParquetLoader, ParquetLoader} from '@loaders.gl/tables/parquet';
import {ParquetWriter} from '@loaders.gl/tables/parquet/bundled';
import type {SchemaElement} from '../../src/parquet/parquetjs/parquet-thrift';
import {concatUint8Arrays} from '../../src/parquet/parquetjs/utils/binary-utils';
import {decodeFileMetadata, serializeThrift} from '../../src/parquet/parquetjs/utils/read-utils';

/** A minimal point shared by the in-memory Parquet fixtures. */
const POINT_WKB = encodeWKBGeometryValue({type: 'Point', coordinates: [1, 2]})!;

/** A geographic CRS in PROJJSON used for both encoding forms. */
const CRS84_PROJJSON = {
  type: 'GeographicCRS',
  name: 'WGS 84 (CRS84)',
  datum: {
    type: 'GeodeticReferenceFrame',
    name: 'World Geodetic System 1984',
    ellipsoid: {name: 'WGS 84', semi_major_axis: 6378137, inverse_flattening: 298.257223563}
  },
  coordinate_system: {
    subtype: 'ellipsoidal',
    axis: [
      {name: 'Longitude', abbreviation: 'Lon', direction: 'east', unit: 'degree'},
      {name: 'Latitude', abbreviation: 'Lat', direction: 'north', unit: 'degree'}
    ]
  },
  id: {authority: 'OGC', code: 'CRS84'}
};

/** The Arrow representation of the default Parquet CRS. */
const CRS84 = {crs: 'OGC:CRS84', crs_type: 'authority_code'} as const;

test.each([
  {
    name: 'EPSG:3857',
    input: {crs: 'EPSG:3857'},
    expected: {crs: 'EPSG:3857', crs_type: 'authority_code'}
  },
  {name: 'OGC:CRS84', input: {crs: 'OGC:CRS84'}, expected: CRS84},
  {name: 'absent CRS', expected: CRS84},
  {name: 'unknown CRS (srid:0)', input: {crs: 'srid:0'}, expected: {}},
  {name: 'opaque SRID', input: {crs: 'srid:1234'}, expected: {crs: '1234', crs_type: 'srid'}},
  {
    name: 'inline PROJJSON',
    input: {crs: CRS84_PROJJSON},
    expected: {crs: CRS84_PROJJSON, crs_type: 'projjson'}
  },
  {
    name: 'referenced PROJJSON',
    input: {crs: 'projjson:custom-crs'},
    crsMetadata: JSON.stringify(CRS84_PROJJSON),
    expected: {crs: CRS84_PROJJSON, crs_type: 'projjson'}
  },
  {name: 'missing PROJJSON reference', input: {crs: 'projjson:custom-crs'}, expected: {}},
  {
    name: 'malformed PROJJSON reference',
    input: {crs: 'projjson:custom-crs'},
    crsMetadata: '{',
    expected: {}
  },
  {
    name: 'non-object PROJJSON reference',
    input: {crs: 'projjson:custom-crs'},
    crsMetadata: '[]',
    expected: {}
  }
])('ParquetLoader reads native-only GEOMETRY with $name', async ({
  input,
  crsMetadata,
  expected,
  name
}) => {
  let buffer = await encodeWKBTable(input ?? {}, {
    metadata: crsMetadata === undefined ? {} : {'custom-crs': crsMetadata}
  });
  if (!input) {
    // The writer emits srid:0 for an unknown CRS. Exercise the separate on-disk default.
    buffer = rewriteGeometrySchema(buffer, (field) => {
      delete field.logicalType!.GEOMETRY!.crs;
    });
  }

  const table = (await load(buffer, ParquetLoader, {core: {worker: false}})) as Table;
  expect(table.schema.metadata.has('geo')).toBe(false);
  expectGeometry(table, expected);

  if (name === 'EPSG:3857') {
    const geoTable = (await load(buffer, GeoParquetLoader, {core: {worker: false}})) as Table;
    expectGeometry(geoTable, expected);
  }
});

test.each([
  'default',
  'spherical',
  'vincenty',
  'thomas',
  'andoyer',
  'karney'
] as const)('ParquetLoader reads native-only GEOGRAPHY with %s edges', async (algorithm) => {
  const edges = algorithm === 'default' ? 'spherical' : algorithm;
  let buffer = await encodeWKBTable({...CRS84, edges});
  if (algorithm === 'default') {
    buffer = rewriteGeometrySchema(buffer, (field) => {
      delete field.logicalType!.GEOGRAPHY!.algorithm;
    });
  }

  const table = (await load(buffer, ParquetLoader, {core: {worker: false}})) as Table;
  expect(table.schema.metadata.has('geo')).toBe(false);
  expectGeometry(table, {...CRS84, edges});
});

const WKT2_CRS84 = 'GEOGCRS["WGS 84 (CRS84)",DATUM["World Geodetic System 1984",ELLIPSOID["WGS 84",6378137,298.257223563]],CS[ellipsoidal,2],AXIS["longitude",east],AXIS["latitude",north],UNIT["degree",0.0174532925199433],ID["OGC","CRS84"]]';
const WKT1_WGS84 = 'GEOGCS["WGS 84",DATUM["WGS_1984",SPHEROID["WGS 84",6378137,298.257223563]],PRIMEM["Greenwich",0],UNIT["degree",0.0174532925199433]]';

test.each([
  {name: 'WKT2', crs: WKT2_CRS84, expected: {crs: WKT2_CRS84, crs_type: 'wkt2:2019'}},
  {name: 'WKT1', crs: WKT1_WGS84, expected: {crs: WKT1_WGS84}},
  {name: 'a bare number', crs: '4326', expected: {crs: '4326'}},
  {
    name: 'a URN with several colons',
    crs: 'urn:ogc:def:crs:EPSG::3857',
    expected: {crs: 'urn:ogc:def:crs:EPSG::3857'}
  }
])('ParquetLoader keeps a native CRS string given as $name', async ({crs, expected}) => {
  const buffer = rewriteGeometrySchema(await encodeWKBTable({}), (field) => {
    field.logicalType!.GEOMETRY!.crs = crs;
  });
  const table = (await load(buffer, ParquetLoader, {core: {worker: false}})) as Table;
  expectGeometry(table, expected);
});

test('GeoParquetLoader uses native CRS in 2.0 and footer CRS in 1.1', async () => {
  const geo: GeoMetadata = {
    version: '1.1.0',
    primary_column: 'geometry',
    columns: {
      geometry: {
        encoding: 'WKB',
        geometry_types: ['Point'],
        crs: CRS84_PROJJSON,
        bbox: [1, 2, 1, 2]
      }
    }
  };
  const legacyBuffer = await encodeWKBTable({}, {geo});
  const legacyTable = (await load(legacyBuffer, GeoParquetLoader)) as Table;
  expect(legacyTable.schema.fields[0].metadata.has('logicalType')).toBe(false);
  expectGeometry(legacyTable, {crs: CRS84_PROJJSON, crs_type: 'projjson', bbox: [1, 2, 1, 2]});

  const nativeBuffer = await encodeWKBTable({}, {geo: {...geo, version: '2.0.0'}});
  const conflictingBuffer = rewriteGeometrySchema(nativeBuffer, (field) => {
    field.logicalType!.GEOMETRY!.crs = 'EPSG:3857';
  });
  const nativeTable = (await load(conflictingBuffer, GeoParquetLoader)) as Table;
  expect(JSON.parse(nativeTable.schema.metadata.get('geo')!)).toEqual({...geo, version: '2.0.0'});
  expectGeometry(nativeTable, {crs: 'EPSG:3857', crs_type: 'authority_code', bbox: [1, 2, 1, 2]});
});

/** Writes one point with either native-only annotations or the specified GeoParquet metadata. */
async function encodeWKBTable(
  extensionMetadata: GeoArrowMetadata,
  options: {geo?: GeoMetadata; metadata?: Record<string, string>} = {}
): Promise<ArrayBuffer> {
  const table: ObjectRowTable = {
    shape: 'object-row-table',
    schema: {
      fields: [
        {
          name: 'geometry',
          type: 'binary',
          nullable: false,
          metadata: {
            'ARROW:extension:name': 'geoarrow.wkb',
            'ARROW:extension:metadata': JSON.stringify(extensionMetadata)
          }
        }
      ],
      metadata: {...options.metadata, ...(options.geo && {geo: JSON.stringify(options.geo)})}
    },
    data: [{geometry: POINT_WKB}]
  };
  return encode(table, ParquetWriter, {
    core: {worker: false},
    parquet: {nativeGeospatialOnly: !options.geo}
  });
}

/** Changes the stored logical type without rewriting the geometry data. */
function rewriteGeometrySchema(
  buffer: ArrayBuffer,
  change: (field: SchemaElement) => void
): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  const footerLength = new DataView(buffer).getUint32(buffer.byteLength - 8, true);
  const footerOffset = buffer.byteLength - 8 - footerLength;
  const {metadata} = decodeFileMetadata(bytes.subarray(footerOffset, buffer.byteLength - 8));
  change(metadata.schema[1]);
  const footer = serializeThrift(metadata);
  const trailer = bytes.slice(-8);
  new DataView(trailer.buffer).setUint32(0, footer.byteLength, true);
  return concatUint8Arrays([bytes.subarray(0, footerOffset), footer, trailer]).slice().buffer;
}

/** Checks that Arrow keeps the WKB bytes and exposes their spatial metadata. */
function expectGeometry(table: Table, expected: object): void {
  const metadata = table.schema.fields[0].metadata;
  expect(metadata.get('ARROW:extension:name')).toBe('geoarrow.wkb');
  expect(JSON.parse(metadata.get('ARROW:extension:metadata') ?? '{}')).toEqual(expected);
  expect(table.getChild('geometry')?.get(0)).toEqual(POINT_WKB);
}

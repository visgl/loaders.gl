WMS source

[![](/next/images/format-logos/ogc-mark.svg)OGCWMS](https://loaders.gl/next/docs/modules/ogc/wms/formats/wms.md)

# Treat a map service as a queryable image source.

WMSLoader discovers service capabilities, validates request parameters, and returns typed map images or feature information through the common source interface.

[WMS format](https://loaders.gl/next/docs/modules/ogc/wms/formats/wms.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/ogc/wms/formats/wms.md)[WMS module](https://loaders.gl/next/docs/modules/ogc/wms.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/ogc/wms.md)

The source workflow

## Discover once. Request images with explicit bounds.

The source keeps service metadata and request construction together, while exposing the result in a form a map layer or application can consume.

01

Discover

Capabilities, layers, styles, CRS, and dimensions

02

Configure

Version and default WMS parameters

03

Request

Map images, feature info, or legends

04

Return

Typed image-service results and errors

![From-3.3](https://img.shields.io/badge/From-v3.3-blue.svg?style=flat-square)

`WMSLoader` creates a `WMSImageSource` that implements `ImageService`. The source discovers capabilities, builds WMS requests, and decodes responses for map images, feature information, and legends.

Detailed guide

## WMS source methods

The sections below cover source construction, capabilities, map requests, feature information, version handling, and authentication.

| Property    | Value            |
| ----------- | ---------------- |
| Data source | `WMSImageSource` |

## Usage[​](#usage "Direct link to Usage")

Create a `WMSImageSource` to send requests to a WMS service:

```
const wmsService = createDataSourceSync(WMS_SERVICE_URL, [WMSLoader], {

  wmsParameters: {layers: ['oms']}

});

const mapImage = await wmsService.getMap({

  width: 800,

  height: 600,

  bbox: [30, 70, 35, 75]

});

// Render mapImage...
```

Capabilities metadata can be queried:

```
const wmsService = createDataSourceSync(WMS_SERVICE_URL, [WMSLoader]);

const capabilities = await wmsService.getCapabilities({});

// Check capabilities
```

The WMS version as well as other default WMS parameters can be specified in the constructor

```
// Specify the older 1.1.1 version (1.3.0 is the default)

const wmsService = createDataSourceSync(WMS_SERVICE_URL, [WMSLoader], {

  wms: {wmsParameters: {version: '1.1.1', layers: ['oms']}}

});

const getMap = await wmsService.getMap({

  width: 800,

  height: 600,

  bbox: [30, 70, 35, 75]

});
```

For shared loading controls and parser configuration, see [Source options](https://loaders.gl/next/docs/developer-guide/using-sources.md#options).

For special use cases, is possible to use the `WMSLoader` to just generate URLs, so that the application issue its own requests and parse responses.

```
const wmsService = createDataSourceSync(WMS_SERVICE_URL, [WMSLoader]);

const getMapUrl = await wmsService.getMapURL({

  width: 800,

  height: 600,

  bbox: [30, 70, 35, 75],

  layers: ['oms']

});

const response = await myCustomFetch(getMapURL);

// parse...
```

## Methods[​](#methods "Direct link to Methods")

### constructor()[​](#constructor "Direct link to constructor()")

Creates a `WMSImageSource` instance. Prefer `createDataSource` to inject the core parsing API.

```
constructor(url: string, options: WMSLoaderOptions, coreApi?: CoreAPI)
```

Put `substituteCRS84`, `axisOrder`, `wmsParameters`, and `vendorParameters` under `options.wms`.

In WMS 1.3.0, the `BBOX` of GetMap and GetFeatureInfo uses the axis order of the CRS. The source sends latitude or northing first for the CRSs in the built-in table (for example EPSG:4326, EPSG:4258 and EPSG:3035), in all their spellings. Set `wms.axisOrder` to `'xy'` or `'yx'` to override the table. WMS 1.1.1 always sends x first. See [CRS and tile-grid intelligence](https://loaders.gl/next/docs/modules/ogc/wms/api-reference/crs-and-tile-grids.md). Shared fetch and worker controls belong under `options.core`.

### getCapabilities()[​](#getcapabilities "Direct link to getCapabilities()")

Get Capabilities

```
  async getCapabilities(

    wmsParameters?: WMSGetCapabilitiesParameters,

    vendorParameters?: Record<string, unknown>

  ): Promise<WMSCapabilities>
```

Returns a capabilities objects. See \[`WMSCapabilitiesLoader`]\[/docs/modules/ogc/wms/api-reference/wms-capabilities-loader] for detailed information about the `WMSCapabilities` type.

### getMap()[​](#getmap "Direct link to getMap()")

Get a map image

```
  async getMap(wmsParameters: WMSGetMapParameters, vendorParameters?: Record<string, unknown>): Promise<ImageType>
```

```
export type WMSGetMapParameters = {

  bbox: [number, number, number, number]; // bounding box of the requested map image

  width: number; // pixel width of returned image

  height: number; // pixels



  // constructor parameters can be overridden in the actual calls

  layers?: string | string[]; // Layers to render

  styles?: unknown; // Styling

  crs?: string; // crs for the image (not the bounding box)

  format?: 'image/png'; // requested format for the return image

};
```

### getFeatureInfo()[​](#getfeatureinfo "Direct link to getFeatureInfo()")

> This request is not supported by all WNS servers. Use `getCapabilities()` to determine if it is.

Get Feature Info for a coordinate

```
  async getFeatureInfo(

    wmsParameters: WMSGetFeatureInfoParameters,

    vendorParameters?: Record<string, unknown>

  ): Promise<WMSFeatureInfo>
```

```
// https://imagery.pasda.psu.edu/arcgis/services/pasda/UrbanTreeCanopy_Landcover/MapServer/WmsServer?SERVICE=WMS&

export type WMSGetFeatureInfoParameters = {

  x: number; // x coordinate for the feature info request

  y: number; // y coordinate for the feature info request

  query_layers: string[]; // list of layers to query (could be different from rendered layers)

  info_format?: 'text/plain' | 'application/geojson' | 'application/vnd.ogc.gml'; // MIME type of returned feature info

  layers: string[]; // Layers to render

  styles?: unknown; // Styling

  bbox: [number, number, number, number]; // bounding box of the requested map image

  width: number; // pixel width of returned image

  height: number; // pixels

  crs?: string; // crs for the image (not the bounding box)

  format?: 'image/png'; // requested format for the return image

};
```

### describeLayer()[​](#describelayer "Direct link to describeLayer()")

> This request is not supported by all WNS servers. Use `getCapabilities()` to determine if it is.

Get more information about a layer.

```
  async describeLayer(

    wmsParameters: WMSDescribeLayerParameters,

    vendorParameters?: Record<string, unknown>

  ): Promise<WMSLayerDescription>
```

```
export type WMSDescribeLayerParameters = {

  layer: string; // Layer to describe

};
```

### getLegendGraphic()[​](#getlegendgraphic "Direct link to getLegendGraphic()")

> This request is not supported by all WMS servers. Use `getCapabilities()` to determine if it is.

Get an image with a semantic legend

```
  async getLegendGraphic(

    wmsParameters: WMSGetLegendGraphicParameters,

    vendorParameters?: Record<string, unknown>

  ): Promise<ImageType>
```

```
export type WMSGetLegendGraphicParameters = {};
```

## Limitations[​](#limitations "Direct link to Limitations")

The `WMSLoader` only supports WMS URL parameters generation and HTTP GET requests against a WMS server. The OGC WMS standard also allows WMS services to accept XML payloads with HTTP POST messages, however generation of such XML payloads is not supported.

`getImage` accepts canonical x/y bounds and forwards its AbortSignal to GetMap. `getMap`, `getFeatureInfo`, and `getFeatureInfoText` also accept an optional third AbortSignal argument. Canceled decoding results are discarded. GetMap validates finite, ordered bounds and positive integer dimensions before transfer; configure `wms.maxPixels` (default 16 million) and `wms.maxDecodedBytes` (default 256 MiB, estimated RGBA output) to bound requested images. Each antimeridian split remains an independent image, with WMS version/CRS axis ordering handled by the existing URL builder. PNG responses retain their image type and do not acquire numeric bands.

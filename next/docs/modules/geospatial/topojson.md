<!-- -->

<!-- -->

geospatial format

# TopoJSON — shared-arc vector topologies

Read TopoJSON topologies into GeoJSON features or Arrow tables.

[geospatial module](https://loaders.gl/next/docs/modules/geospatial.md)

<!-- -->

[ ↗](https://loaders.gl/next/docs/modules/geospatial.md)

Format feature card

## Decode the arcs. Get features.

The loader decodes the shared arcs and builds one feature for each geometry object.

01

Input

TopoJSON topology, with or without a transform

02

Output

Arrow Table, GeoJSON table, or object-row table

03

Loader

TopoJSONLoader · @loaders.gl/geospatial/topojson

04

Parser

@loaders.gl/geospatial/topojson/parser

Detailed guide

## Format, usage and output reference

Understand the source data, load it through the public entry point, and check the supported subset before integrating it.

## What is TopoJSON?[​](#what-is-topojson "Direct link to What is TopoJSON?")

[TopoJSON](https://github.com/topojson/topojson-specification) is an extension of GeoJSON that encodes topology. Geometries do not store their coordinates. They refer to shared line segments called *arcs*. Adjacent polygons share the arc of their common border, so the file stores each border one time.

A topology can also have a `transform`. Then each position is an integer (quantized), and each arc position after the first is a difference from the previous position (delta-encoded). This makes the files small.

## Load a topology[​](#load-a-topology "Direct link to Load a topology")

`TopoJSONLoader` from `@loaders.gl/geospatial/topojson` is metadata only. The async `load` and `parse` functions load the parser on demand through `preload()`. To attach the parser yourself, import `TopoJSONLoaderWithParser` from `@loaders.gl/geospatial/topojson/parser`, or `TopoJSONLoader` from `@loaders.gl/geospatial/topojson/bundled`.

```
import {load} from '@loaders.gl/core';

import {TopoJSONLoader} from '@loaders.gl/geospatial/topojson';



const table = await load('countries-110m.topojson', TopoJSONLoader, {

  topojson: {shape: 'geojson-table', objects: ['countries']}

});

console.log(table.features[0].properties.name);
```

The [TopoJSON entry of the geospatial example](https://loaders.gl/next/examples/geospatial/topojson) loads the world-atlas countries with `TopoJSONLoader`.

The loader selects files with the `.topojson` extension and the `application/topo+json` MIME type. The TopoJSON specification does not define a media type, and IANA does not register `application/topo+json`. It is a common value only. Many TopoJSON files use the `.json` extension. For these files, pass `TopoJSONLoader` to `load` or `parse`.

## Shapes[​](#shapes "Direct link to Shapes")

`TopoJSONLoader` returns an Apache Arrow `Table` by default. Set `topojson.shape` to select another table representation.

| Shape              | Output                                                                     |
| ------------------ | -------------------------------------------------------------------------- |
| `arrow`            | Apache Arrow `Table` with WKB geometry, a feature id column and properties |
| `geojson-table`    | loaders.gl GeoJSON table with GeoJSON features                             |
| `object-row-table` | loaders.gl row table with one GeoJSON feature in each row                  |

## Options[​](#options "Direct link to Options")

| Option                                 | Type       | Default               | Description                                                                                                                                                                                |
| -------------------------------------- | ---------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `topojson.shape`                       | `string`   | `'arrow'`             | Selects the returned table shape.                                                                                                                                                          |
| `topojson.objects`                     | `string[]` | all objects           | Names of the topology objects to convert, in output order. An unknown name causes an error.                                                                                                |
| `topojson.objectNameProperty`          | `string`   | not set               | When set, each feature gets a property with this name. Its value is the name of the topology object of the feature. This value replaces a property with the same name.                     |
| `topojson.maxInputBytes`               | `number`   | `268435456` (256 MiB) | Maximum size of the input. For text input, the loader counts characters. A larger input causes an error before the loader decodes or parses it.                                            |
| `topojson.maxCoordinates`              | `number`   | `50000000`            | Maximum number of coordinate values in the output. A 2D position has two values. Shared arcs can make the output much larger than the input. The loader stops with an error at this limit. |
| `topojson.maxNestingDepth`             | `number`   | `64`                  | Maximum nesting depth of `GeometryCollection` objects and of property values and feature ids. A top-level object has depth 1. A deeper level causes an error.                              |
| `topojson.maxPropertyNames`            | `number`   | `1024`                | Maximum number of distinct property names over all features. Each name becomes one table column. The name from `objectNameProperty` counts. More names cause an error.                     |
| `geoarrow.encodingPreference`          | `string`   | WKB                   | Arrow geometry encoding: `'geoarrow.wkb'`, `'geoarrow.geometry'` or `'optimized'`.                                                                                                         |
| `topojson.geoarrow.encodingPreference` | `string`   | WKB                   | The same as `geoarrow.encodingPreference`. The top-level `geoarrow` option has priority.                                                                                                   |

## Output[​](#output "Direct link to Output")

The loader converts the topology objects in the order of the `objects` member, or in the order of `topojson.objects`.

* A top-level `GeometryCollection` object gives one feature for each member geometry.
* Each other top-level object gives one feature.
* The `id`, `properties` and `bbox` members of a geometry object go to the feature. A missing or null `properties` member gives an empty object. A `null` id is not copied.
* A geometry object with a `null` type, or with no `type` member, gives a feature with a `null` geometry.
* In the Arrow output, the feature ids go to a column named `id`, for all geometry encodings. When a property is named `id`, the feature ids go to a column named `feature_id`, and the `id` column keeps the property values. If the properties also use `feature_id`, the loader throws an error. Features without an id get a null value.
* In the Arrow output, the geometry goes to a column named `geometry`. When a property is named `geometry` (also from `objectNameProperty`), the geometry goes to a column named `feature_geometry`, and the `geometry` column keeps the property values. The GeoArrow metadata names `feature_geometry` as the primary column. If the properties also use `feature_geometry`, the loader throws an error.
* A `GeometryCollection` in a `GeometryCollection` gives a GeoJSON `GeometryCollection` geometry. Members with a `null` type are not included, because GeoJSON does not allow them.

### Decoding rules[​](#decoding-rules "Direct link to Decoding rules")

* With a transform, the loader adds the deltas of each arc and then calculates `x * scale[0] + translate[0]` and `y * scale[1] + translate[1]`. Point and MultiPoint positions are quantized but not delta-encoded.
* Elements after the second element of a position, such as `z`, are kept and are not transformed. All elements of a position must be numbers.
* A negative arc index `i` refers to the reversed arc `~i`. When a line or ring uses more than one arc, the loader drops the first position of each arc after the first arc.
* If a ring is not closed, the loader adds its first position at the end. If a ring has fewer than four positions, for example after quantization, the loader repeats the first position.
* In the Arrow output, when the feature ids or the values of one property have more than one type, the loader stores these values as strings. Arrays and objects in properties become JSON text. The `geojson-table` and `object-row-table` schemas give these properties the type `utf8`, but the features keep the original values.

## Limits for untrusted input[​](#limits-for-untrusted-input "Direct link to Limits for untrusted input")

The loader has limits that stop hostile or damaged files before they use too much memory or stack. The default values are large enough for usual files. Increase a limit only for a file that you trust.

* `maxInputBytes` stops a large input before the loader decodes the text or calls `JSON.parse`.
* `maxCoordinates` stops the output when it becomes too large. A small file can refer to one long arc many times. The loader counts the values before it copies them.
* `maxNestingDepth` stops deeply nested geometry collections, property values and feature ids. Without this limit, these values can overflow the call stack.
* `maxPropertyNames` stops sparse property names. When each feature has different property names, the Arrow table has one column for each name and one row for each feature, so its size grows with the square of the input size.

`convertTopoJSONToFeatureCollection` takes `maxCoordinates`, `maxNestingDepth` and `maxPropertyNames`. `@loaders.gl/geospatial/topojson/bundled` exports the default values as `DEFAULT_TOPOJSON_MAX_INPUT_BYTES`, `DEFAULT_TOPOJSON_MAX_COORDINATES`, `DEFAULT_TOPOJSON_MAX_NESTING_DEPTH` and `DEFAULT_TOPOJSON_MAX_PROPERTY_NAMES`.

```
const table = await load(url, TopoJSONLoader, {

  topojson: {maxInputBytes: 1024 * 1024 * 1024, maxCoordinates: 200_000_000}

});
```

## Utility functions[​](#utility-functions "Direct link to Utility functions")

`@loaders.gl/geospatial/topojson/bundled` also exports these functions:

| Function                                                | Description                                                                                                                                               |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parseTopoJSONText(text)`                               | Parses the text and checks the topology structure. Returns a `TopoJSONTopology`.                                                                          |
| `convertTopoJSONToFeatureCollection(topology, options)` | Converts the objects to a GeoJSON `FeatureCollection`. Takes `objects`, `objectNameProperty`, `maxCoordinates`, `maxNestingDepth` and `maxPropertyNames`. |
| `decodeTopoJSONArcs(topology)`                          | Returns the absolute positions of all arcs. It does not apply the output limits.                                                                          |
| `parseTopoJSONTextToFeatureCollection(text, options)`   | Checks `maxInputBytes`, then runs `parseTopoJSONText` and `convertTopoJSONToFeatureCollection`.                                                           |

## Limitations[​](#limitations "Direct link to Limitations")

* The loader reads the full text into memory. It does not parse in batches.
* The loader does not read the coordinate reference system. TopoJSON files are usually WGS84 longitude and latitude, but projected topologies are also possible.
* The loader does not write TopoJSON and does not build topologies from GeoJSON.
* Invalid topologies cause an error. Examples are an arc index out of range, a polygon ring without arcs, a transform without two `scale` or `translate` numbers, an unknown geometry type, or an input that is larger than a limit.

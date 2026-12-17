# geospatial-loaders-example

Explore geospatial files with loaders.gl and deck.gl.

Supported formats: KML, KMZ, GPX, TCX, Shapefile, FlatGeobuf, GeoPackage, CSV, GeoJSON, TopoJSON, Arrow, GeoArrow, Parquet, GeoParquet.

This is a standalone web app using `@loaders.gl/geospatial/geopackage`.

### Usage

Copy the content of this folder to your project.

```bash
# install dependencies
yarn
# bundle and serve the app with webpack
yarn start-local  # or yarn start
```

### Load a dataset from a tiling server

After starting the app, which served at `http://localhost:8080` by default.

### Load a local file

Add `?source=<file URL>&format=<format>` to the page URL to load a file from another server. For example, `?source=http://127.0.0.1:8080/countries-110m.topojson&format=TopoJSON` loads a TopoJSON file from a local data server. The data server must send the `Access-Control-Allow-Origin` header.

### Data

The TopoJSON entry loads `formats/topojson/world/countries-110m.topojson` from the visgl/deck.gl-data repository. This file is the world-atlas 2.0.2 `countries-110m.json` topology (Copyright 2013-2019 Michael Bostock, ISC licence) with Natural Earth country values (public domain).

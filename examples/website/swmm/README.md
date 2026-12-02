# SWMM Stormwater Model

See an EPA SWMM stormwater model of part of Sioux Falls, SD in 3D. The example loads the network from a SWMM input file (`.inp`) with `SWMMLoader` and the simulation results from the binary output file (`.out`) with `SWMMOutputLoader`. A time slider steps through the 5-minute reporting periods of the run.

Illustrative model built from City of Sioux Falls open data (CC BY 4.0), USGS 3DEP and NOAA Atlas 14. Some inverts are estimated. Not an engineering model.

## What the map shows

- Terrain: the USGS 3DEP ground surface at 60% opacity.
- Pipes: conduits at their invert elevation below the ground. The width is 3 times the diameter, so that small pipes stay visible. The colour shows how full the pipe is, from blue (empty) to red (full).
- Nodes: columns (6 m diameter) from the invert to the rim. A red ring marks a node that floods. The ring size shows the flooding rate.
- Subcatchments: areas on the terrain, shaded by runoff.
- Vertical scale: all heights above the lowest ground point are multiplied by this value (default ×5).
- Scenario: the 2-year 6-hour storm (main run) or the 10-year 6-hour storm. Both scenarios use the same network.
- Profile: click a pipe or a node to see the flow path downstream to its outfall. The map highlights the path. The panel shows the ground (rim), the pipe crown, the pipe invert and the water level at the current period, in feet, with its own vertical scale. Where a node has more than one outlet, the path takes the largest pipe.

## Run locally

From the repository root, install the workspace dependencies with `yarn` and build the modules with `yarn build-modules`. Then run:

```sh
cd examples/website/swmm
yarn start
```

## Data

The app loads `siouxfalls-2yr.inp`, `siouxfalls-2yr.out`, `siouxfalls-10yr.inp`, `siouxfalls-10yr.out`, `terrain.png` and `terrain.json` from one folder. The default is `formats/swmm/sioux-falls/` in the visgl/deck.gl-data repository (`DATA_BASE_URL` in `app.tsx`). The `baseUrl` property of `App` overrides it. To use the files that `scripts/package_data.py` writes to the local `data/` folder, open the development server with `?data=data/`.

`scripts/` builds the model and packages the data. See `scripts/README.md` for the sources, the licences and the model rules.

The model coordinates use EPSG:32164 (NAD83 / UTM zone 14N, US survey feet). The app converts them to WGS84 with proj4. The conversion includes a NAD83 to WGS84 datum shift (the inverse of the Esri transformation 108190). Without the shift, positions move by about 1 m.

The terrain image uses the same NAD83 to WGS84 shift as the network (`scripts/package_data.py`).

The TerrainLoader meshes images of up to approximately 1 million pixels. The app reduces a larger `terrain.png` in the browser with nearest-neighbour sampling.

## Test

`src/load-model.spec.ts` checks `loadModel()` on the files in `data/`. `src/flow-path.spec.ts` checks `getFlowPath()` on the EPA Example1 fixture and on `data/`. They are not part of CI. Run them from the repository root:

```sh
npx vitest run --root examples/website/swmm src/load-model.spec.ts src/flow-path.spec.ts
```

The website shows this example at `/examples/geospatial/swmm`. It loads the data from `DATA_BASE_URL`, which still points at the local `data/` folder. The hosted data URL is not decided yet.

## Attribution

Stormwater data: City of Sioux Falls, CC BY 4.0 (https://gis.siouxfalls.gov/arcgis/rest/services/Data/Storm/MapServer). Elevation: USGS 3DEP, public domain. Rainfall: NOAA Atlas 14, public domain. Simulation: EPA SWMM 5.2.4, public domain.

TODO: Add a map screenshot at `website/static/images/examples/geospatial/swmm.jpg` for the website gallery.

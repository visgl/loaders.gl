# SWMM example data scripts

These scripts fetch the Sioux Falls, SD stormwater data, check what its
elevation fields mean, build an illustrative EPA SWMM model of one
sub-network and run it. Raw files and results go to `.cache/siouxfalls/`,
which Git ignores.

Illustrative model built from City of Sioux Falls open data (CC BY 4.0), USGS 3DEP and NOAA Atlas 14. Some inverts are estimated. Not an engineering model.

Do not use the model for engineering decisions.

The first version of the example used Yakima, WA. The Sioux Falls fields hold
measured inverts for about half of the pipes. See the pull request for the change.

Attribution text: "Stormwater data: City of Sioux Falls, CC BY 4.0"

The city data is not intended for engineering decisions. The city says the
data is for broad planning purposes and not for mapping products for resale.

## Sources

| Source                                                                                                                                        | Licence                           | URL                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| City of Sioux Falls Storm map service: layers 10 (main), 1 (manhole), 4 (discharge), 5 (inlet), 12 (culvert), 14 (drainage area), 15 (basins) | CC BY 4.0                         | https://gis.siouxfalls.gov/arcgis/rest/services/Data/Storm/MapServer                                  |
| USGS 3DEP 1 m DEM, project SD_EasternSD_2020_B20 (one overlapping IA_WesternIA_2020_D21 tile as fallback)                                     | US Government work, public domain | https://tnmaccess.nationalmap.gov/api/v1/products                                                     |
| NOAA Atlas 14, Volume 8, Version 2 (Midwestern States), PFDS point precipitation frequency                                                    | US Government work, public domain | https://hdsc.nws.noaa.gov/cgi-bin/new/cgi_readH5.py (query in `selection.json`)                       |
| NLCD 2021 impervious cover (CONUS), subset by the MRLC WCS                                                                                    | US Government work, public domain | https://www.mrlc.gov/geoserver/mrlc_download/wcs (coverage `mrlc_download__NLCD_2021_Impervious_L48`) |
| EPA SWMM 5.2.4, built from source                                                                                                             | Public domain                     | https://github.com/USEPA/Stormwater-Management-Model (tag `v5.2.4`)                                   |

Licence evidence. The `iteminfo` of layer 10, layer 1 and the service says:
"This licensed data is intended for use internally by the City of Sioux Falls
and also for public use as described under the Creative Commons Attribution
4.0 United States License", linked to
https://creativecommons.org/licenses/by/4.0/ . Read it at
https://gis.siouxfalls.gov/arcgis/rest/services/Data/Storm/MapServer/10/iteminfo?f=pjson
(field `licenseInfo`). The city catalogue records on data.gov for its ArcGIS
Hub datasets (for example "City of Sioux Falls Utility Viewer") give the same
licence URL. No Hub page for the Storm Water Main layer itself was found. If
that matters for a release, ask cityofsfgis@siouxfalls.gov.

The layers use EPSG:32164 (NAD83 / BLM 14N (ftUS): UTM zone 14N, US survey
feet). The elevation fields are in feet (values near 1,400 ft, the ground height of the
city). The DEM is in metres (NAVD88). The check converts it with
1 ft(US) = 1200/3937 m. The vertical datum of the city fields is not stated.
The model assumes NAVD88, because the fields match 3DEP within 0.2 ft median.

## Run

```sh
cd examples/website/swmm/scripts
uv sync
uv run --python 3.12 python -I fetch_sources.py --list-dem   # tile count and size only
uv run --python 3.12 python -I fetch_sources.py
uv run --python 3.12 python -I check_elevations.py
uv run --python 3.12 python -I build_model.py   # writes the 2-yr and 10-yr models
./run_swmm.sh                                   # SWMM_BIN overrides the runswmm path
uv run --python 3.12 python -I swmm_reference.py  # toolkit values for the loader check
```

`run_swmm.sh` fails when a continuity error is 1% or more. It uses the
`runswmm` binary from our own SWMM 5.2.4 build. The default path is `../../../../../loaders-swmm-tools/swmm/build/bin/Release/runswmm`
(the sibling worktree). Set `SWMM_BIN` for another location.

End-to-end loader check (not part of CI, because the repository vitest
config only collects `modules/**` and `test/**`). It compares per-period
values of the outfall, a boundary outfall, the most-flooded node and four
links with the EPA output toolkit (`swmm_reference.py` reads the `.out`
with `libswmm-output` from our SWMM build; set `SWMM_OUTPUT_LIB` for another
path). It also checks the flooded-node counts in the results table. Run it
from the repository root after the steps above:

```sh
npx vitest run --root examples/website/swmm/scripts check-loaders.spec.ts
```

Package the example data into `../data/` (not committed until the size is
agreed):

```sh
uv run --python 3.12 python -I package_data.py
```

It copies both `.inp` files and writes reduced `.out` files with these
variables: subcatchment rainfall and runoff, node depth and flooding, link
flow, depth and capacity. SWMM 5.2.4 always writes every variable and
`[REPORT]` cannot limit them, so the script rewrites the `.out` header and
periods. It also clips the 3DEP DEM to the network bounds + 200 m, converts it
to WGS84 with the same NAD83 to WGS84 shift as the city map service and the
example (the inverse of Esri 108190, about 1 m) and writes `terrain.png`
(Terrarium, 1/32 m steps, long side at most 2,048 px) and `terrain.json` (bounds). The loader check also covers the packaged
files.

`fetch_sources.py` options:

- `--bbox MINX MINY MAXX MAXY` overrides the pipe bounding box (EPSG:32164
  feet), for a sample area. The script adds 200 m around it to find DEM tiles.
- `--list-dem` lists the DEM tiles and sizes and downloads none.
- `--skip-dem` fetches only the vector layers.
- `--force` downloads even if there are more than 12 tiles or 3 GB.

`check_elevations.py` takes `--bbox` (same units) to check a sample area only.

The full pipe bounding box plus 200 m needs 10 tiles, 2,538 MB (one tile is a
fallback from the neighbouring Iowa project). This is inside both limits, so
the script downloads all of them.

## Outputs (`.cache/siouxfalls/`)

- `pipes.geojson` (32,945), `manholes.geojson` (5,680),
  `discharges.geojson` (9,690), `inlets.geojson` (20,991),
  `culverts.geojson` (803), `drainage_areas.geojson` (413),
  `basins.geojson` (463): all attributes, EPSG:32164.
- `dem/*.tif`: 3DEP 1 m tiles.
- `elevation-check.json`: per field the count, median and 5/95 percentiles of
  field minus DEM ground in feet, the fill counts, a verdict (`invert`,
  `rim`, `ground` or `mixed`), the flow direction check, the consistency
  checks and the sub-network candidates.

## What the fields mean

- A pipe `UPELEV`, `DOWNELEV`, `UPSDPTH`, `DWNDPTH` value of 0 is a fill, not a
  measurement. Null is also a fill. The check ignores both.
- `UNITID` is the upstream node id and `UNITID2` the downstream node id. Both
  join to the `UNITID` of manholes, discharges and inlets. The check takes
  the upstream end from these ids and not from the vertex order. The first
  vertex is the downstream end for 144 of the 20,884 pipes that join by id.
- Manhole `INVERT` is a depth in feet below the rim. `INVERTELEV` is the
  invert elevation. `RIMELEV` is the rim elevation.
- `SLOPE` is a percentage.
- A pipe end counts as a plausible measured invert when it is non-zero and
  0.5 to 30 ft below the DEM ground.
- A sub-network is the upstream catchment of a discharge node that has no
  outgoing pipe. It qualifies with 200 to 2,000 pipes and at least 70% of
  its pipe ends measured. Only `042AE0001` qualifies (221 pipes, 73.1%), but
  its relief is only 16.5 ft. A ruling chose `002AL0001` instead (638 pipes,
  60.2% measured, 78.9 ft relief). The top 5 candidates by measured
  fraction are in `elevation-check.json`
  (`catchments.bestFractionsInSizeRange`); `build_model.py` uses the ruled
  sink as a constant.

## Model rules (`build_model.py`)

- Network: the pipes that drain to the sink discharge `002AL0001` (the
  upstream tree by `UNITID` -> `UNITID2`). Self-loops (same id at both ends)
  are dropped.
- Direction: `UNITID` is the upstream node and `UNITID2` the downstream node.
  Every pipe in the tree has `UNITID2`. A pipe with no `UNITID` gets a
  `U<OBJECTID>` node at its upstream end.
- Node coordinates: from the manhole, inlet and discharge layers. Where an id
  has no single position, the mean of the joined pipe ends.
- Inverts:
  - Measured: `UPELEV`/`DOWNELEV` when 0.5 to 30 ft below the DEM ground at
    the pipe end (0 and null are fill values). Else the manhole `INVERTELEV`
    under the same test.
  - Measured inverts never change.
  - Estimated, walking from the sink upstream: a downstream end starts at the
    highest outlet invert of its node, so no pipe drops into a node below an
    outlet (no reverse step). An upstream end is the downstream end + 0.5%
    slope, capped by 3 ft of cover over the crown and by the lowest measured
    incoming invert at its node.
  - Where a cap needs a lower downstream end (cover, then the forced 0.001
    slope), the drop is carried downstream through estimated ends until it
    meets a measured invert or an outfall. Where it cannot be carried, the
    pipe keeps the 0.001 slope and the 3 ft cover is not met
    (`selection.json` `reducedCover`).
  - A measured pair that runs uphill by more than 0.1 ft stays as it is.
  - The build prints the reverse steps at nodes, split into measured-only and
    involving an estimate, and stops if an estimate makes one.
  - Node invert = the lowest connected pipe end. Rim = DEM ground. Where a
    pipe crown is above the ground, the node depth goes up to the crown.
  - `invert-sources.json` and the `.inp` `[TAGS]` give `measured` or
    `estimated` for every node and pipe end.
- Cross-sections: `DIAMETER` and `PIPESIZE2H` are inches (values 8 to 72 and
  24 to 120). `HEIGHT` is empty in this tree. Round pipes and arches become
  `CIRCULAR` with `DIAMETER` (the arch rise is not in the data). A box
  becomes `RECT_CLOSED`, height `DIAMETER`, width `PIPESIZE2H`. No size gives
  a 1.0 ft circle. Roughness 0.013.
- Outfall: the sink, `FREE`. SWMM allows one link per outfall, so a sink with
  more pipes would get a 10 ft dummy conduit to `<id>_OUT`.
- Split outlets: a tree node can also have an outlet pipe that goes to
  another sink. The model keeps that pipe and ends it at a free boundary
  outfall `BND_<pipe id>` at its downstream end. The invert there comes from
  the same rules (measured `DOWNELEV`, else estimated). The rest of the other
  tree stays out. The drainage area uses the tree pipes only.
- Subcatchments: Voronoi cells of the inlet nodes (inlet layer), clipped to
  250 ft around the selected pipes. Impervious % = mean NLCD 2021 impervious
  over the cell. Width = sqrt(area). Slope = mean DEM slope. Horton
  infiltration 3.0/0.5 in/hr, decay 4/hr, 7 days dry. Subareas: n 0.015
  (impervious) and 0.24 (pervious), depression storage 0.06/0.3 in, 25%
  impervious with no storage. These are typical values, not from soil or
  land-use data.
- Rain: NOAA Atlas 14 PFDS at the centroid of the drainage area, 6-hr depth,
  partial-duration series. Two storms on one network build: the 2-yr 6-hr
  storm is the main run, and the 10-yr 6-hr storm is a second scenario. The storm has the shape of the central 6 hours of
  the SCS type II curve, at 5-minute steps (`[TIMESERIES] DESIGN_STORM`).
- Options: `FLOW_UNITS CFS`, `FLOW_ROUTING DYNWAVE`, `ROUTING_STEP 0:00:05`,
  `REPORT_STEP 00:05:00`, 8 h simulation.

Outputs in `.cache/siouxfalls/model/`: `siouxfalls-2yr.inp/.out/.rpt` (main
run), `siouxfalls-10yr.inp/.out/.rpt` (second scenario), `selection.json`
(network, both storm depths in `scenarios`, the PFDS URL in `storm.pfdsUrl`)
and `invert-sources.json`.

## Result of the 2026-11-30 run

- Network: sink `002AL0001`. 638 pipes in the tree; 7 self-loops dropped, so
  631 tree conduits. 7 split outlets add 7 conduits and 7 boundary outfalls
  (P5173, P5206, P5236, P13291, P13401, P13990, P122299). Total: 638
  conduits, 613 nodes (605 junctions, 8 outfalls). Relief 95.7 ft over the
  drainage area.
- Invert source: pipe ends 776 measured (772 from the pipe fields, 4 from
  manhole `INVERTELEV`), 500 estimated. Nodes 349 measured, 264 estimated.
  170 non-zero pipe-end values were not plausible.
- Reverse steps at nodes: 0 involve an estimated invert. 49 are between two
  measured inverts (city data), the largest 4.43 ft (`002AL0013`).
- Slope rules: 39 pipes got a forced 0.001 slope
  (10 with the drop carried downstream, 29 with reduced cover). 73 estimated
  ends were lowered by a carried drop. The 3 ft cover is not met at 59
  estimated ends (30 downstream, 29 upstream).
- Uphill conduits: 16. 3 are measured pairs (P7958 0.57 ft, P14053
  0.25 ft, P7973 0.12 ft). 13 are estimated pipes between a lower measured
  inflow upstream and a higher measured outlet downstream; the largest rise
  is 1.89 ft (P8994). Moving them would change a measured invert or
  make a reverse step.
- No size (1.0 ft used): 2 pipes: P1943, P16959.
- Drainage area: 360 subcatchments, 392.45 ac, mean impervious 52.6%.
- Storm: NOAA Atlas 14 Vol. 8 at 43.52255 N, 96.73217 W
  (https://hdsc.nws.noaa.gov/cgi-bin/new/cgi_readH5.py?lat=43.5225&lon=-96.7322&type=pf&data=depth&units=english&series=pds):
  6-hr depths 2-yr 2.13 in, 10-yr 3.18 in, 25-yr 3.88 in, 100-yr 4.99 in.

A node counts as flooded when its total flood volume is at least
0.001 Mgal (1,000 gal). The raw count (any flooding) is beside it.
Percentages are of the 605 junctions (outfalls cannot flood).

| Run                          | Depth   | Flooded nodes (>= 0.001 Mgal, `.rpt`) | Flooded nodes (raw, `.rpt`) | Flooded nodes (>= 0.001 Mgal, `.out` periods) | Runoff that floods           | Continuity (runoff / routing) | Peak flow at `002AL0001` | Peak flow, all outfalls | `.out` size     |
| ---------------------------- | ------- | ------------------------------------- | --------------------------- | --------------------------------------------- | ---------------------------- | ----------------------------- | ------------------------ | ----------------------- | --------------- |
| `siouxfalls-2yr` (main)      | 2.13 in | 54 (8.9%)                             | 186 (30.7%)                 | 49                                            | 3.67 of 40.66 ac-ft (9.0%)   | -0.047% / 0.118%              | 302.8 cfs                | 578.2 cfs               | 3,791,501 bytes |
| `siouxfalls-10yr` (scenario) | 3.18 in | 139 (23.0%)                           | 291 (48.1%)                 | 124                                           | 14.24 of 69.85 ac-ft (20.4%) | -0.058% / 0.156%              | 328.6 cfs                | 763.6 cfs               | 3,791,501 bytes |

The `.rpt` counts use the total flood volume over all routing steps. The
`.out` count sums the 5-minute samples, so it is lower; the loader check
uses it.

Both `.out` files together: 7,583,002 bytes.

The largest boundary outflows (2-yr) are `BND_P5206` (176.9 cfs, the 60 in
arch from `001A00013`) and `BND_P122299` (68.9 cfs).

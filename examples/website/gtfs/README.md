# GTFS Transit Map

See GTFS Schedule route shapes and stops alongside GTFS Realtime vehicle positions on a deck.gl and MapLibre map. Zoom to level 12 to see stops, and hover over a vehicle for its trip, stop, and movement details.

## Run locally

From the repository root, install the workspace dependencies with `yarn`, then run:

```sh
cd examples/website/gtfs
yarn start
```

The example opens with a small Helsinki sample feed. Use the **Example feed** select to change the feed:

- **Helsinki trams and metro (sample)** loads a GTFS Schedule subset and a snapshot of simulated vehicle positions. The deployed website and the Vite development server load the files from `https://raw.githubusercontent.com/visgl/deck.gl-data/master/formats/gtfs/helsinki/`. To load files that you created locally, see [Sample feed](#sample-feed).
- **MBTA (dev proxy only)** is available only on the Vite development server. The server proxies `/feeds/mbta/` to `https://cdn.mbta.com/` and loads `MBTA_GTFS.zip` and `realtime/VehiclePositions.pb`.
- **Custom URL** clears the URL fields. Enter your own feed URLs.

The Schedule loader reads only `routes`, `trips`, `shapes`, and `stops`.

Live feeds need CORS headers or a proxy. On the deployed loaders.gl website, enter CORS-enabled feed URLs or drop a local Schedule `.zip` or VehiclePositions `.pb` onto the map. You can replace either source independently. The example keeps the attribution of the source that you do not replace. A replaced Realtime source shows observed vehicles. A custom Realtime URL refreshes, and a dropped Realtime file is displayed as a single snapshot.

## Sample feed

The sample feed is a subset of the [HSL GTFS feed](https://www.hsl.fi/en/opendata), © Helsingin seudun liikenne HSL, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It keeps the main tram lines, the metro lines M1 and M2, and the Suomenlinna ferry, with one trip for each route direction. It adds route colors. The vehicle positions are simulated: the script places vehicles at even intervals along the route shapes. They are not real observations.

The sample files are not in this repository (see `.gitignore`). To create them, run:

```sh
curl -L -o /tmp/hsl.zip https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip
node scripts/create-sample-feed.ts /tmp/hsl.zip public/sample-data/helsinki
```

The script needs Node.js 22.18 or later and the `unzip` and `zip` commands. It writes `hsl-sample-gtfs.zip` and `hsl-simulated-vehicle-positions.pb`. An optional third argument sets the snapshot timestamp in seconds. The published snapshot uses `1796086063`.

To load the local files instead of the published files, set `VITE_GTFS_LOCAL_DATA` when you start the development server:

```sh
VITE_GTFS_LOCAL_DATA=true yarn start
```

The development server then loads the sample from `public/sample-data/helsinki/`. The values `true` and `1` enable the local files. Without the variable, the example loads the published files. The production build always loads the published files.

## Query parameters

| Parameter | Value |
| --- | --- |
| `static` | GTFS Schedule ZIP URL |
| `realtime` | GTFS Realtime VehiclePositions protobuf URL |
| `refresh` | Seconds between Realtime requests. Defaults to `15`. |

URL-encode feed URLs that contain query strings. The `static` and `realtime` parameters select **Custom URL**. To change the refresh interval for the local MBTA feeds, open the example with `?refresh=30`. The sample feed is a static snapshot and does not refresh.

Transit data: [HSL](https://www.hsl.fi/en/opendata) (CC BY 4.0) and [MBTA](https://www.mbta.com/developers).

TODO: Add a map screenshot at `website/static/images/examples/geospatial/gtfs.jpg` for the website gallery.

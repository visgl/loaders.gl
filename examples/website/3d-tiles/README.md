# 3d-tiles-loaders-example

Explore and render 3D Tiles tilesets with deck.gl.

Supported formats: 3D Tiles, B3DM, I3DM, PNTS, CMPT, glTF, GLB.

This is a standalone deck.gl app for exploring 3D Tiles and I3S with loaders.gl. It includes a
GPU "Tile Fold" deformation and an authored camera sequence. The ground bends through up to
180° and then extends overhead along a straight tangent. The Angkor Wat example subdivides
its coarse textured ground meshes on load so the bend can curve across each tile. Play dream
moves the camera north along the middle 16.6 km of the survey strip, with the fold ahead of it. The camera stays close to the ground beneath the returning strip;
its height adjusts to the fold length and viewport size. As the strip curls overhead, the lens
widens and the camera frames the underside above the foreground.

The deformation is inspired by David Ronai's exceptional
[Dreamfold](https://dreamfold.netlify.app/) experiment. Dreamfold's
[MIT-licensed source](https://github.com/Makio64/dreamfold) explains the cylindrical bend and the
streaming challenges in depth.

### Usage

Copy the content of this folder to your project.

```bash
# install dependencies
yarn
# bundle and serve the app with Vite
yarn start
```

### Load a local dataset

Copy the dataset to `data` under `loaders.gl` root directory.
Start the application and pass the path to your local dataset as url parameter.

`localhost:8080/?tileset=data/<mytiles>/tileset.json`

### Camera elevation

On load, the example targets the tileset's geographic center, including its elevation. An example
can override the camera target with `viewState.position: [east, north, elevation]` in meters;
`[0, 0, 0]` explicitly retains a sea-level target. This is an initial viewing target, not automatic
terrain following. See the [camera elevation guide](https://loaders.gl/docs/modules/tiles-3d/3d-tiles/concepts/coordinate-reference-systems#camera-elevation-and-high-altitude-content).

The light and dark OpenFreeMap basemaps render with tangram.gl in the same deck.gl view as the tiles. The basemap and 3D tiles share the same fold center, bearing, and curvature throughout playback. Select **No basemap** to show the 3D tiles alone.

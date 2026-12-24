# i3s-arcgis-loaders-example

Draws an I3S layer with deck.gl inside an ArcGIS SceneView, using `@loaders.gl/tiles-3d/i3s` and the
`DeckRenderer` from `@deck.gl/arcgis`.

`DeckRenderer` adds itself to the SceneView as an ArcGIS `RenderNode`, which needs `@arcgis/core` 4.29 or
later and a SceneView with `viewingMode: 'local'`. deck.gl draws with the WebGL2 context that ArcGIS provides.

### Usage

Copy the content of this folder to your project.

```bash
# install dependencies
yarn
# bundle and serve the app with Vite
yarn start
```

### Load another I3S layer

Pass the layer URL in the `url` query parameter, for example:

`http://localhost:5173/?url=https://tiles.arcgis.com/tiles/z2tnIkrLQ2BRzr6P/arcgis/rest/services/SanFrancisco_Bldgs/SceneServer/layers/0`

# loaders.gl-example-gaussian-splats

Load and render Gaussian splat datasets in the browser.

Supported formats: PLY.

The app parses PLY into an Arrow table with `@loaders.gl/pointclouds/ply` and passes the table as `data` to `SplatLayer` from `@deck.gl-community/layers/source-layers`.

### Usage

```bash
yarn
yarn start
```

### Data Source

The sample data is from the deck.gl-data Gaussian splat PLY fixtures.

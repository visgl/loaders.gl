import BrowserOnly from '@docusaurus/BrowserOnly';
import React, {
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode,
  Suspense
} from 'react';

/** Website example applications that can be loaded on demand. */
export type ClientExampleKind =
  | 'arcgis-items'
  | 'arcgis-feature-query'
  | 'arcgis-raster'
  | 'celestial'
  | '3d-tiles'
  | 'benchmarks'
  | 'clustering'
  | 'geospatial'
  | 'geotiff'
  | 'gltf'
  | 'gtfs'
  | 'home'
  | 'fsq-places'
  | 'i3s-arcgis'
  | 'i3s-building-scene-layer'
  | 'i3s-colorization-by-attributes'
  | 'i3s-profile-gallery'
  | 'i3s-picking'
  | 'pmtiles-authoring'
  | 'swmm'
  | 'tile-conversion'
  | 'ometiff'
  | 'overture-parquet'
  | 'textures'
  | 'tiles'
  | 'wms';

/** Props for a lazily loaded client-only website example. */
export type ClientExampleProps = {
  /** Example application to load. */
  kind: ClientExampleKind;
  /** Content rendered while the browser downloads the example application. */
  fallback?: ReactNode;
  /** Content forwarded to the example application. */
  children?: ReactNode;
  /** Additional props forwarded to the example application. */
  [propName: string]: unknown;
};

type ClientExampleComponent = LazyExoticComponent<ComponentType<any>>;

const CLIENT_EXAMPLE_COMPONENTS: Record<ClientExampleKind, ClientExampleComponent> = {
  'arcgis-items': React.lazy(() => import('../../examples/arcgis-items-app')),
  'arcgis-feature-query': React.lazy(() => import('../../examples/arcgis-feature-query-app')),
  'arcgis-raster': React.lazy(() => import('../../examples/arcgis-raster-app')),
  celestial: React.lazy(() => import('examples/website/celestial/app')),
  '3d-tiles': React.lazy(() => import('examples/website/3d-tiles/app')),
  benchmarks: React.lazy(() => import('../../examples/benchmarks-app')),
  clustering: React.lazy(() => import('../../examples/clustering-app')),
  geospatial: React.lazy(() => import('examples/website/geospatial/app')),
  geotiff: React.lazy(() => import('examples/website/geotiff/app')),
  gltf: React.lazy(() => import('../../examples/gltf-demo-app')),
  gtfs: React.lazy(() => import('examples/website/gtfs/app')),
  home: React.lazy(() => import('../../examples/home-demo')),
  'fsq-places': React.lazy(() => import('examples/website/fsq-places/app')),
  'i3s-arcgis': React.lazy(() => import('examples/website/i3s-arcgis/app')),
  'i3s-building-scene-layer': React.lazy(
    () => import('examples/website/i3s-building-scene-layer/src/app')
  ),
  'i3s-colorization-by-attributes': React.lazy(
    () => import('examples/website/i3s-colorization-by-attributes/src/app')
  ),
  'i3s-profile-gallery': React.lazy(
    () => import('../../examples/i3s-profile-gallery-app')
  ),
  'i3s-picking': React.lazy(() => import('examples/website/i3s-picking/src/app')),
  'pmtiles-authoring': React.lazy(() => import('examples/website/tiles/authoring-app')),
  swmm: React.lazy(() => import('examples/website/swmm/app')),
  'tile-conversion': React.lazy(() => import('examples/website/i3s-slpk/src/conversion-app')),
  ometiff: React.lazy(() => import('examples/website/ometiff/app')),
  'overture-parquet': React.lazy(() => import('examples/website/overture-parquet/app')),
  textures: React.lazy(() => import('examples/website/textures/app')),
  tiles: React.lazy(() => import('examples/website/tiles/app')),
  wms: React.lazy(() => import('examples/website/wms/app'))
};

/**
 * Loads only the active example application after the page mounts in the browser.
 *
 * Keeping example applications behind this boundary prevents Docusaurus route prefetching from
 * downloading every example linked in a visible sidebar.
 */
export function ClientExample({kind, fallback, ...exampleProps}: ClientExampleProps): ReactNode {
  const ExampleComponent = CLIENT_EXAMPLE_COMPONENTS[kind];
  const loadingFallback = fallback ?? <div style={{height: '100%'}} />;

  return (
    <BrowserOnly fallback={loadingFallback}>
      {() => (
        <Suspense fallback={loadingFallback}>
          <ExampleComponent {...exampleProps} />
        </Suspense>
      )}
    </BrowserOnly>
  );
}

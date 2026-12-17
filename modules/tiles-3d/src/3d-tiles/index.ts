// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright vis.gl contributors

// LOADERS
export {Tiles3DFormat, Tile3DSubtreeFormat, ThreeTZFormat} from './tiles-3d-format';
export {Tiles3DLoader} from './tiles-3d-loader';
export {Tile3DSubtreeLoader} from './tile-3d-subtree-loader';
export type {Tiles3DArchiveFileLoaderOptions} from './3d-tiles-archive-loader';
export {Tiles3DArchiveFileLoader} from './3d-tiles-archive-loader';
export type {Tiles3DArchiveSourceInput} from './3d-tiles-archive-source';
export {Tiles3DArchiveSource} from './3d-tiles-archive-source';

// WRITERS
export {Tile3DWriter} from './tile-3d-writer';
export {Tiles3DArchiveWriter} from './3d-tiles-archive-writer';
export type {Tiles3DArchiveFiles, Tiles3DArchiveWriterOptions} from './3d-tiles-archive-writer';

// CLASSES
export {default as Tile3DFeatureTable} from './lib/classes/tile-3d-feature-table';
export {default as Tile3DBatchTable} from './lib/classes/tile-3d-batch-table';

// EXPERIMENTAL
export {TILE3D_TYPE} from './lib/constants';
export type {CesiumIonRequestOptions, CesiumIonTilesetMetadata} from './lib/ion/ion';
export {resolveCesiumIonTileset} from './lib/ion/ion';
export type {
  FeatureTableJson,
  B3DMContent,
  Tile3DBoundingVolume,
  Tiles3DTileJSON,
  Tiles3DTileJSONPostprocessed,
  Tiles3DTilesetJSON,
  Tiles3DTilesetAsset,
  Tiles3DFormatVersion,
  Tiles3DMetadataEntity,
  Tiles3DMetadataGroup,
  Tiles3DMetadataSchema,
  Tiles3DTilesetJSONPostprocessed,
  ImplicitTilingData,
  Tiles3DTileContent,
  Tiles3DVectorContent,
  Tiles3DVectorPrimitive,
  Tiles3DVectorPointPrimitive,
  Tiles3DVectorPolylinePrimitive,
  Tiles3DVectorPolygonPrimitive,
  ImplicitTilingExensionData,
  Subtree,
  Availability,
  GLTFStyleBuffer,
  GLTFStyleBufferView
} from './types';
export type {Tiles3DLoaderOptions} from './tiles-3d-loader';
export {Tiles3DArchive} from './3d-tiles-archive/3d-tiles-archive-archive';
export {parse3DTilesArchive} from './3d-tiles-archive/3d-tiles-archive-parser';

export {
  getStructuralMetadataProperty,
  getStructuralMetadataRow
} from './lib/metadata/property-table';
export type {StructuralMetadataRow} from './lib/metadata/property-table';
export {
  createTile3DStyleInput,
  getTile3DBatchTableProperties,
  getTile3DStyleProperty
} from './lib/metadata/style-input';
export type {
  Tile3DBatchTableLike,
  Tile3DStyleInput,
  Tile3DStyleInputOptions,
  Tile3DStylePropertySource
} from './lib/metadata/style-input';
export {Tiles3DSource} from '../tileset-3d/format-3d-tiles/tiles-3d-source';
export type {ImplicitTilingStats} from '../tileset-3d/format-3d-tiles/tiles-3d-source';
export type {ImplicitAvailability} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export type {ImplicitCoordinateNames} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export type {ImplicitSubtreeReference} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export type {ImplicitTileHeader} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export type {ImplicitTilingDescriptor} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export type {MaterializedImplicitSubtree} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export type {ParsedImplicitSubtree} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export {createImplicitSubtreeReference} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export {materializeImplicitSubtree} from '../tileset-3d/format-3d-tiles/implicit-tiling';
export {replaceImplicitUrlTemplate} from '../tileset-3d/format-3d-tiles/implicit-tiling';

export type {ImplicitTileCoordinates} from '../tileset-3d/format-3d-tiles/implicit-tiling';

// SPDX-License-Identifier: MIT
import {TileLayer, _Tileset2D as Tileset2D} from '@deck.gl/geo-layers';
import {BitmapLayer} from '@deck.gl/layers';
import {
  getHiPSTile,
  getHiPSTileCorners,
  type HiPSImageMetadata,
  type HiPSImageSource
} from '@loaders.gl/scientific/hips';

type Index = {x: number; y: number; z: number};
type Point = [number, number];
const RAD = Math.PI / 180;

/** Invert the east-left tangent plane in radians. */
export function getSkyDirection(center: Point, east: number, north: number): Point {
  const latitude = center[1] * RAD;
  const horizontal = Math.cos(latitude) - north * Math.sin(latitude);
  return [
    center[0] + Math.atan2(east, horizontal) / RAD,
    Math.atan2(Math.sin(latitude) + north * Math.cos(latitude), Math.hypot(horizontal, east)) / RAD
  ];
}

/** Use the NESTED pixel for x and survey order for z. Four consecutive cells share a parent. */
export class HiPSTileset<
  DataT = unknown,
  ViewStateT = import('@deck.gl/core').Viewport
> extends Tileset2D<DataT, ViewStateT> {
  /** Cover the visible tangent plane and a small guard band. */
  override getTileIndices({
    viewport,
    minZoom = 0,
    maxZoom = 16
  }: Parameters<Tileset2D<DataT, ViewStateT>['getTileIndices']>[0]): Index[] {
    if (!viewport) return [];
    const {width, height, zoom} = viewport;
    const [x, y] = viewport.unproject([width / 2, height / 2]);
    const scale = RAD / 2 ** zoom;
    const order = Math.min(
      maxZoom,
      Math.max(minZoom, Math.ceil(Math.log2((62 * 2 ** zoom) / 420)))
    );
    const spacing = Math.max(16, (54 * 2 ** (zoom - order)) / 6);
    const cells = new Set<number>();
    const columns = Math.ceil(width / spacing);
    const rows = Math.ceil(height / spacing);
    for (let column = 0; column <= columns; column++) {
      for (let row = 0; row <= rows; row++) {
        const [longitude, latitude] = getSkyDirection(
          [-x, y],
          (column - columns / 2) * spacing * scale,
          (row - rows / 2) * spacing * scale
        );
        cells.add(getHiPSTile(order, longitude, latitude).pixel);
      }
    }
    return [...cells].map((pixel) => ({x: pixel, y: 0, z: order}));
  }
  /** Return the containing HEALPix parent instead of an XYZ parent. */
  override getParentIndex(index: Index) {
    return {x: Math.floor(index.x / 4), y: 0, z: index.z - 1};
  }
  /** A cell can wrap RA zero. Let the GPU clip its projected mesh. */
  override getTileMetadata() {
    return {bbox: {left: -720, right: 720, top: -180, bottom: 180}};
  }
}

/** A native color tile warped along curved HEALPix edges using descendant vertices. */
class HiPSBitmap extends BitmapLayer<{cell: Index; projectDirection: (point: Point) => Point}> {
  static layerName = 'HiPSBitmap';
  /** Native JPEG rows follow the even Morton bits and columns the odd bits. */
  protected override _createMesh() {
    const {cell, projectDirection} = this.props;
    const depth = Math.min(4, 24 - cell.z);
    const side = 2 ** depth;
    const count = side * side;
    const positions = new Float64Array(count * 12);
    const texCoords = new Float32Array(count * 8);
    const indices = new Uint32Array(count * 6);
    for (let child = 0; child < count; child++) {
      let row = 0,
        column = 0;
      for (let bit = 0; bit < depth; bit++) {
        row |= ((child >> (2 * bit)) & 1) << bit;
        column |= ((child >> (2 * bit + 1)) & 1) << bit;
      }
      const corners = getHiPSTileCorners({order: cell.z + depth, pixel: cell.x * count + child});
      for (let index = 0; index < 4; index++) {
        const vertex = 4 * child + index;
        const [x, y] = projectDirection(corners[index]);
        positions.set([x, y, 0], vertex * 3);
        texCoords.set(
          [(column + Number(index >= 2)) / side, (row + Number(index === 1 || index === 2)) / side],
          vertex * 2
        );
      }
      const start = child * 4;
      indices.set([start, start + 1, start + 2, start, start + 2, start + 3], child * 6);
    }
    return {positions, texCoords, indices, vertexCount: indices.length};
  }
}

/** Bind an equatorial HiPS survey to deck.gl's cached tile refinement lifecycle. */
export function createHiPSLayer(
  source: HiPSImageSource,
  metadata: HiPSImageMetadata,
  center: Point,
  projectDirection: (point: Point) => Point,
  onStatus: (status: string, order?: number) => void
) {
  return new TileLayer<ImageBitmap | null>({
    id: 'dss2-survey',
    TilesetClass: HiPSTileset,
    minZoom: metadata.minOrder,
    maxZoom: metadata.maxOrder,
    maxRequests: 6,
    maxCacheSize: 80,
    debounceTime: 70,
    refinementStrategy: 'best-available',
    updateTriggers: {renderSubLayers: center},
    getTileData: async ({index, signal}) => {
      const blob = await source.getTile({order: index.z, pixel: index.x}, metadata, signal);
      if (!blob) return null;
      const bitmap = await createImageBitmap(blob);
      if (signal?.aborted) {
        bitmap.close();
        return null;
      }
      return bitmap;
    },
    onTileUnload: (tile) => tile.content?.close(),
    onTileError: (error) => onStatus(String(error)),
    onViewportLoad: (tiles) =>
      onStatus(tiles.some((tile) => tile.content) ? '' : 'No DSS2 coverage', tiles[0]?.index.z),
    renderSubLayers: ({id, data, tile}) =>
      data
        ? new HiPSBitmap({
            id,
            image: data,
            cell: tile.index,
            projectDirection,
            coordinateSystem: 'cartesian',
            bounds: getHiPSTileCorners({order: tile.index.z, pixel: tile.index.x}).map(
              projectDirection
            ) as [Point, Point, Point, Point],
            parameters: {depthWriteEnabled: false}
          })
        : null
  });
}

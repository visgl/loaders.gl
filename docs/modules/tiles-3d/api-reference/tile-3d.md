---
title: Tile3D
description: Inspect the runtime state of one tile during 3D Tiles traversal, loading, selection, and cache management.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  eyebrow="Tiles API / runtime tile"
  title="One tile, all the state traversal needs."
  description="Tile3D is the runtime record used by Tileset3D. It connects source headers to transformed volumes, content state, level-of-detail measurements, selection, and lazy-child lifecycle."
  tone="violet"
  meta={['Public runtime record', 'Volumes and LOD', 'Content lifecycle']}
  links={[
    {label: 'Tiles runtime', to: '/docs/modules/tiles'},
    {label: 'Tileset3D', to: '/docs/modules/tiles-3d/api-reference/tileset-3d'},
    {label: '3D Tiles runtime', to: '/docs/modules/tiles-3d/3d-tiles/concepts'}
  ]}
/>

<DocOrientation
  eyebrow="Per-tile state"
  title="Separate hierarchy, content, and visibility."
  description="A tile's source header describes the hierarchy, while the runtime tracks transformed bounds, render content, request eligibility, and whether lazy children are known. Keeping those states distinct prevents traversal and rendering decisions from leaking into one another."
  tone="violet"
  items={[
    {label: 'Geometry', value: 'Bounding volumes and geometric error after transforms.'},
    {label: 'Traversal', value: 'Children, refinement mode, visibility, and request eligibility.'},
    {label: 'Content', value: 'Payload state, content bounds, selection, and load lifecycle.'},
    {label: 'Diagnostics', value: 'LOD metrics, priorities, cache state, and lazy-subtree status.'}
  ]}
/>

<ReferenceBoundary
  title="Tile3D reference"
  description="The detailed reference lists construction, properties, visibility helpers, content state, priorities, and lifecycle behavior used by the tiles runtime."
  tone="violet"
/>

## Constructor

```typescript
new Tile3D(tileset, header, parentHeader);
```

Parameters:

- `tileset` (Tileset3D) - `Tileset3D` instance which contains this tile
- `header` (Object) - Source metadata for this tile
- `parentHeader` (Tile3D, optional) - Parent runtime tile; omitted for the root

## Properties

### `childrenState` (String)

For a lazy implicit subtree root, reports `unloaded`, `loading`, `ready`, or `failed`. Explicit tiles begin in `ready` because their child headers are already known.

### `hasUnloadedChildren` (Boolean)

Returns `true` when traversal may request a source-managed lazy child-header group. This is distinct from unloaded content: subtree metadata establishes hierarchy, while content requests load renderable payloads.

### `boundingVolume` (BoundingVolume)

The transformed runtime volume used for hierarchy traversal, not the source JSON `box`, `region`,
or `sphere` declaration. Content bounds may be tighter; they do not replace this traversal volume.

### `contentBoundingVolumes` (BoundingVolume[])

The transformed render-content bounding volumes, one for each content entry. Entries without an explicit content volume use the tile's transformed `boundingVolume` at the same index. These volumes are used for render culling; hierarchy traversal continues to use the tile's `boundingVolume`.

### `viewerRequestVolume` (BoundingVolume | null)

The transformed volume that limits when this tile may be requested. It is `null` when the tile does not declare a viewer request volume. This volume affects traversal/request eligibility, not render-content culling.

### `id` (Number`|`String)

A unique number for the tile in the tileset. Default to the url of the tile.

### `contentState` (Number)

Numeric runtime content state (`TILE_CONTENT_STATE`):

- `UNLOADED` (0): Has never been requested or has been unloaded.
- `LOADING` (1): Is waiting on a pending request.
- `PROCESSING` (2): Contents are being processed and may request external data.
- `READY` (3): Content loading has completed; inspect individual entries for renderability.
- `EXPIRED` (4): Expired content is awaiting replacement.
- `FAILED` (5): Request failed.

### `contentType` (String)

One of

- `empty`: does not have any content to render
- `render`: has content to render
- `tileset`: tileset tile

### `_selectionDepth` (Number)

The depth of the tile in the traversal tree.

### `content` (Object)

The tile's content. This represents the actual tile's payload.

### `contents` (unknown[])

The ordered raw payload array populated by `Tiles3DSource` through its content-load result.
`content` remains the primary payload for backward compatibility. The current `I3SSource` sets
`content` directly and leaves `contents` empty, even after loading; I3S consumers should use
`content`. Custom sources must return `TileContentLoadResult.contents` to populate this array.

### `contentUrls` (String[])

Ordered content resource URLs resolved from the normalized header.

### `contentEntries` (Tile3DContent[])

For `Tiles3DSource` tiles, ordered renderer-neutral descriptors with `index`, optional `uri`, `type`, and `group`, plus
`payload`, `metadata`, `boundingVolume`, `featureIds`, and `renderable`. Entries exist before their
payloads load; nested tileset content is not reported as renderable. Re-read entries after lifecycle
updates. See the [contract fields](../3d-tiles/concepts/renderer-contracts-and-metadata#tile3dcontent).

This is source-dependent, not a universal contract for every `Tile3D`. The current `I3SSource`
leaves `contentEntries` empty. Custom sources need normalized `header.content` descriptors with
matching ordered load-result payloads, or explicit `TileContentLoadResult.contentEntries`.

### `metadataContext` (Tile3DMetadataContext)

Raw tileset, group, tile, primary-content, and subtree metadata references, plus the optional groups
array. For another content entry, inspect its `metadata` and `group`. This context is not a decoded
property-table row; see [raw versus decoded metadata](../3d-tiles/concepts/renderer-contracts-and-metadata#raw-context-versus-decoded-properties).

### `featureIdSets` (Tile3DFeatureIdSet[])

Feature-ID declarations aggregated from content entries. Attribute, property-table, constant,
texture, and implicit sources are represented without implementing picking or sampling textures.
Retained declarations alone do not imply that a payload is currently loaded.

### `type` (String)

One of `scenegraph`, `pointcloud`, `mesh`

### `parent` (Tile3D)

Parent of this tile.

### `refine` (TILE_REFINEMENT)

Specifies the type of refine that is used when traversing this tile for rendering. [`Reference`](https://github.com/AnalyticalGraphicsInc/3d-tiles/blob/master/specification/README.md#refinement)

- `ADD` (1): high-resolution children render in addition to lower-resolution parents when the parent does not meet the current LOD target.
- `REPLACE` (2): high-resolution children replace parents once the required coverage is ready.

### `selected` (Boolean)

Whether this tile is selected for rendering in the current update frame and viewport. A selected
tile has its content loaded and satisfies the current viewport requirements.

### `distanceToCamera` (Number)

Potentially approximate distance in meters from the closest point of the tile bounding volume to
the camera, or zero when the camera is inside the volume.

### `screenSpaceError` (Number)

Calculated error in logical/CSS pixels used for LOD selection. See
[screen-space error and LOD](../3d-tiles/concepts/screen-space-error-and-lod).

### `lodMetricValue` (Number)

The runtime LOD metric: composed-transform-scaled geometric error for 3D Tiles 1.x, unscaled draft
2.0 error, or the unchanged I3S screen-threshold metric. Do not interpret every format's metric as meters.

### `tileset` (Tileset3D)

The `Tileset3D` instance containing this tile.

### `header` (Object)

**Deprecated.** The source descriptor remains available for compatibility. Its shape depends on
the source and it can change when a lazy subtree loads. Prefer these properties for application code.

| Application need | Public API |
| --- | --- |
| Tile identity and hierarchy | `tile.id`, `tile.parent`, `tile.children`, `tile.childrenState` |
| Rendering | `tile.type`, `tile.content`, `tile.contents`, `tile.contentState` |
| Resolved content locations | `tile.contentUrls` |
| Metadata entities | `tile.metadata`, `tile.contentMetadata` |
| Runtime bounds and level of detail | `tile.boundingVolume`, `tile.lodMetricType`, `tile.lodMetricValue` |
| I3S feature attribute resources | `getI3STileAttributeInfo(tile)` |

Runtime values can differ from the source descriptor. For example, `children` contains
materialized runtime tiles and `content` is the loaded payload. Keep using the descriptor
for source-specific details that have no public equivalent.

### I3S attribute resources

`getI3STileAttributeInfo(tile)` returns the attribute URLs, storage descriptors and field
definitions without requesting data. It returns `null` if URLs or storage descriptors are
missing. The returned arrays belong to the source. Missing fields default to an empty array.

In deck.gl's `Tile3DLayer`, both `onTileLoad` and a successful pick expose the runtime tile.
For example, use this callback to inspect the available I3S fields.

```ts
import {getI3STileAttributeInfo} from '@loaders.gl/tiles-3d/api';
import type {Tile3D} from '@loaders.gl/tiles-3d/tileset';

function onTileLoad(tile: Tile3D) {
  const info = getI3STileAttributeInfo(tile);
  if (info) {
    console.log(tile.id, info.fields.map(field => field.name));
  }
}
```

For a picked feature, use `loadFeatureAttributes(info.object, info.index)` from the same
API module to [load its values](../i3s/recipes/picking.mdx).

## Methods

### `getContentEntry(index)`

Returns the ordered `Tile3DContent` descriptor, or `null` when the index is out of range. Sources
that do not populate `contentEntries`, including the current `I3SSource`, always return `null`.

### `isContentRenderable(index)`

Returns whether the entry currently has render content. Unloaded, failed, empty, and nested tileset
content are not renderable. This does not imply selection, visibility, or GPU readiness.
It also returns `false` when no entry exists: do not use it to classify I3S payloads, which remain
available through `content` without entries.

### `contentVisibility(frameState, contentIndex?)`

Returns `'outside'`, `'intersecting'`, or `'inside'` after render-content frustum and optional
world-space clipping-plane checks. Omit `contentIndex` for the union of content volumes, or pass a
valid entry index for one content. Missing explicit content bounds fall back to the tile volume.
Clipping affects render visibility only; hierarchy traversal continues to use the tile volume.

### `insideViewerRequestVolume(frameState)`

Returns whether the camera is inside the transformed request volume. Returns `true` if no request
volume is declared. Request gating is separate from content visibility.

### `destroy()`

Destroys the tile node, including its metadata, and unloads its content.

### `loadContent()`

Loads the tile content.

### `unloadContent()`

Unloads the tile content.

Clears `content`, `contents`, and descriptor payloads and marks entries non-renderable. Do not use
retained feature declarations as a substitute for a fresh renderability check after unload/reload.

---
title: Binary Image Utilities
description: Read image dimensions and MIME types from encoded headers without decoding pixels.
hide_title: true
page_style: designed
---

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  eyebrow="Image metadata utility"
  title="Inspect an image header before paying to decode it."
  description="Binary image utilities identify supported encoded images and extract dimensions from their headers. Use them to plan work, validate inputs, or choose a decoder without materializing the full pixel buffer."
  tone="orange"
  meta={['PNG, JPEG, BMP, GIF', 'Header-only inspection', 'MIME and dimensions']}
  links={[
    {label: 'Images module', to: '/docs/modules/images'},
    {label: 'Image loader', to: '/docs/modules/images/api-reference/image-loader'},
    {label: 'Image category', to: '/docs/specifications/category-image'}
  ]}
/>

<DocOrientation
  eyebrow="The metadata path"
  title="Read a few bytes. Decide what the rest of the pipeline should do."
  description="Header inspection is intentionally lighter than image decoding. It returns enough information to route or size work while leaving pixel interpretation to the selected loader."
  tone="orange"
  items={[
    {label: 'Input', value: 'ArrayBuffer or DataView of encoded image data'},
    {label: 'Inspect', value: 'Format signature and dimension headers'},
    {label: 'Return', value: 'MIME type, width, and height'},
    {label: 'Fallback', value: '`null` when the format is not recognized'}
  ]}
/>

Utilities to extract metadata such as image format (MIME type) and size (dimensions) from binary images without parsing the full image. Looks for format-specific headers in the encoded binary data (e.g. encoded JPEG or PNG images).

<ReferenceBoundary
  title="Header inspection details"
  description="The reference below covers supported signatures, input types, returned metadata, MIME overrides, and unknown-format behavior."
  tone="orange"
/>

The format is reported using MIME types strings. Supported binary formats and their MIME types are:

| Format | MIME Type    |
| ------ | ------------ |
| PNG    | `image/png`  |
| JPEG   | `image/jpeg` |
| BMP    | `image/bmp`  |
| GIF    | `image/gif`  |

## Usage

```typescript
const response = await fetchFile(imageUrl);
const arrayBuffer = await response.arrayBuffer();

const metadata = getBinaryImageMetadata(arrayBuffer);
if (metadata) {
  const {width, height, mimeType} = metadata;
}
```

## Functions

### getBinaryImageMetadata(imageData: ArrayBuffer | DataView): object | null

Parameters:

- `imageData`: Binary encoded image data.

Returns a metadata object describing the image. Returns `null` if the binary data does not represent a known binary image format.

PNG identification requires the full eight-byte signature and a complete first IHDR chunk
with a 13-byte data length. This reads header metadata; it does not decode pixels, validate
compressed image payloads, or verify chunk CRCs.

```typescript
{
  mimeType: string;
  width: number;
  height: number;
}
```

This helper has no MIME-type override; it identifies the format from the bytes.
Some recognized ISOBMFF image brands return zero dimensions because their dimension
metadata is not decoded by this helper.

### getImageICCProfile(image)

Read the embedded ICC description from a JPEG, PNG or WebP `Blob`, `ArrayBuffer` or
`DataView` before decoding pixels. This optional asynchronous helper leaves
`getBinaryImageMetadata` unchanged. A Blob input reads the entire encoded file.

```ts
import {getImageICCProfile} from '@loaders.gl/images/api';

const profile = await getImageICCProfile(blob);
console.log(profile?.name, profile?.colorSpace); // e.g. 'Display P3', 'display-p3'
```

The result is `null` when no supported ICC description is readable. For localized
descriptions the first entry is used. The optional `colorSpace` hint recognizes
`Display P3`, `sRGB` and `sRGB IEC61966-2.1` by name, ignoring case. Other names
have no hint. Names alone cannot verify the actual primaries or transfer function.
The hint describes the source and does not perform color conversion or determine the
output canvas color space. PNG extraction uses `DecompressionStream` and limits
compressed and inflated profiles to 16 MiB. Descriptions are limited to 4096 bytes.

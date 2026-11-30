---
title: "FITS — astronomy and solar images"
description: "Read FITS headers and images, including tile-compressed images."
hide_title: true
page_style: designed
---

{/* SPDX-License-Identifier: MIT */}
{/* Copyright (c) vis.gl contributors */}

import {DocPageHeader} from '@site/src/components/docs/doc-page-header';
import {DocOrientation, ReferenceBoundary} from '@site/src/components/docs/designed-doc';

<DocPageHeader
  eyebrow="scientific format"
  title="FITS — astronomy and solar images"
  description="Read FITS headers and images, including tile-compressed images."
  tone="cyan"
  meta={["FITSLoader","Renderer-independent output","Explicit initial scope"]}
  links={[{label: 'scientific module', to: '/docs/modules/scientific'}]}
/>

<DocOrientation
  eyebrow="Format feature card"
  title="Read FITS as data."
  description="Typed pixels in FITS order; no resampling and no flip"
  tone="cyan"
  items={[{"label":"Input","value":"FITS primary and image HDUs; GZIP tile-compressed images"},{"label":"Output","value":"FITSData with headers and typed pixel arrays"},{"label":"Loader","value":"FITSLoader · @loaders.gl/scientific"},{"label":"Parser","value":"@loaders.gl/scientific/fits"}]}
/>

<ReferenceBoundary
  title="Format, usage and output reference"
  description="Understand the source data, load it through the public entry point, and check the supported subset before integrating it."
  tone="cyan"
/>

## What is FITS?

FITS is the standard file format for astronomy and solar images. A file holds one or more header and data units (HDUs). Each HDU has a text header of 80 character cards and an optional data block. Space missions such as NOAA GOES SUVI publish their images as FITS.

## Load an image

```typescript
import {load} from '@loaders.gl/core';
import {FITSLoader, getFITSWCS} from '@loaders.gl/scientific/fits';

const fits = await load('image.fits', FITSLoader);
const hdu = fits.hdus.find(candidate => candidate.image);
console.log(hdu.image.shape, hdu.image.data.constructor.name);
console.log(hdu.header.get('DATE-OBS'));
console.log(getFITSWCS(hdu.header));
```

## Output

`FITSData` holds `hdus`. Each HDU has `index`, `type`, `header` and `image`. The `image` field is null when the HDU holds no image or when you did not select it.

| Field | Meaning |
| --- | --- |
| `image.data` | Typed pixels, in FITS order |
| `image.shape` | `[NAXISn, ..., NAXIS1]`; the slowest axis comes first |
| `image.bitpix` | BITPIX of the stored data |
| `image.compressed` | True for a tile-compressed image |
| `header.cards` | All cards in file order, with comments |
| `header.get(key)` | Typed value of a keyword |

Pixels keep the FITS order. The first row of `data` is FITS row 1, which is the bottom of the image. Flip the rows if you draw the image top-down.

Integers above 2^53 in headers lose precision. FITS complex values return as text.

## World coordinates

`getFITSWCS(header)` returns the linear WCS of a 2D image: `ctype`, `cunit`, `crpix`, `crval`, `cdelt` and `pc`. It returns null when `NAXIS` is below 2 or `CTYPE1` is absent. The loader does not read the orientation of the image from anywhere else. Use the WCS for orientation.

The function reads the matrix in this order: `CDi_j`, then `PCi_j` with `CDELTi`, then `CROTA2` or `CROTA`, then identity.

A missing `CDi_j` key is 0. A missing or non-numeric `CDELTi` is 1.

`CROTA2` (or `CROTA` when `CROTA2` is absent) uses the legacy definition with the CDELT ratio terms (Calabretta and Greisen 2002, section 6.1). The rotation angle is in degrees.

| Matrix term | Value |
| --- | --- |
| `pc[0][0]` | `cos(CROTA2)` |
| `pc[0][1]` | `-sin(CROTA2) x CDELT2 / CDELT1` |
| `pc[1][0]` | `sin(CROTA2) x CDELT1 / CDELT2` |
| `pc[1][1]` | `cos(CROTA2)` |

When `CDELT1` or `CDELT2` is 0, the ratio terms use 1.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `fits.hdus` | all HDUs | HDU indexes to decode. The loader returns the headers of all HDUs. |
| `fits.maxPixels` | `2 ** 28` | Largest pixel count of one image. Larger images throw before the loader allocates memory. |

## Supported features and limits

| Supported | Not supported |
| --- | --- |
| Primary and image HDUs; BITPIX 8, 16, 32, 64, -32, -64 | Random groups |
| BZERO and BSCALE | HIERARCH keywords |
| Tile compression `ZCMPTYPE` GZIP_1, GZIP_2 and NOCOMPRESS | RICE_1, PLIO_1 and HCOMPRESS_1 |
| Quantization none (`NONE`), NO_DITHER and SUBTRACTIVE_DITHER_1 (`ZDITHER0` required) | SUBTRACTIVE_DITHER_2 |
| Headers of ASCII TABLE and BINTABLE HDUs | Data columns of ASCII TABLE and BINTABLE; `NULL_PIXEL_MASK`; `UNCOMPRESSED_DATA` column |

The loader throws a clear error for an unsupported feature. It does not write FITS. Gzip uses the native `DecompressionStream` and adds no dependency. `FITSLoader` is async only.

Choose [NRRD](../nrrd/README.md) or [NumPy NPY](../formats/npy.md) for plain arrays without FITS headers.

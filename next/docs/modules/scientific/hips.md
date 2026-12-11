# HiPS imagery

The experimental `@loaders.gl/scientific/hips` subpath reads IVOA Hierarchical Progressive Survey image properties and native JPEG or PNG tiles. It accepts sky coordinates in degrees in the survey's declared frame. A tile address contains its HEALPix order and NESTED pixel index.

```
import {HiPSImageSource, getHiPSTile, getHiPSTileCorners} from '@loaders.gl/scientific/hips';



const source = new HiPSImageSource('https://alasky.cds.unistra.fr/DSS/DSSColor');

const metadata = await source.getMetadata();

const tile = getHiPSTile(5, 10.685, 41.269); // Andromeda in this equatorial survey

const corners = getHiPSTileCorners(tile);

const imageBlob = await source.getTile(tile, metadata);
```

Read properties once and reuse the metadata across tile requests. Both methods accept an optional abort signal. A missing tile returns `null` on HTTP 404. Other HTTP errors reject. The source inherits loaders.gl fetch options. Browser rendering requires CORS access to the survey. For a galactic survey, convert equatorial coordinates to galactic longitude and latitude before calling `getHiPSTile`. HEALPix edges can curve between the four returned vertices.

This first version covers image surveys and orders 0–24. FITS, cubes, catalog tiles, all-sky mosaics and reprojection are outside its scope.

[HiPS recommendation](https://ivoa.net/documents/HiPS/20170519/REC-HIPS-1.0-20170519.pdf) · [Celestial atlas example](https://loaders.gl/next/examples/celestial)

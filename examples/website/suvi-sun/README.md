# Sun today (GOES-19 SUVI FITS example)

This example shows what the Sun did in the last 24 hours.

It uses `FITSLoader` from `@loaders.gl/scientific/fits` and deck.gl.

- The example reads the NOAA NCEI day directories of today and yesterday (UTC).
- It selects one file for each 15 minutes: 96 frames.
- It loads each frame when you need it, and keeps the frames in a cache.
- It decodes only HDU 1, the tile-compressed image.
- `getFITSWCS` gives the image corners in arcseconds. The image has solar north up.
- A grid of 15° heliographic lines and the limb come from the header values.
- Each channel has a log-scale colour map. Each colour map gets lighter from dim to bright.
- Marks on the time slider show the flare peaks from NOAA SWPC.

The NOAA servers send CORS headers. The example needs no key and no proxy.

Run it:

```bash
yarn start
```

Data: NOAA NCEI, GOES-19 SUVI L2 composite images, public domain. Flares: NOAA SWPC.
Not for operational use.

Tests can give a FITS file as the `testFrame` prop, or open the page with `?test` and set
`globalThis.__SUVI_TEST_FRAME__` to an `ArrayBuffer`. The example then does not fetch NOAA data.

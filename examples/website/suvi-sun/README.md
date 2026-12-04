# The Sun, last 24 hours of data (GOES-19 SUVI FITS example)

This example shows the newest 24 hours of SUVI images that NOAA has posted.
NOAA NCEI posts each day about one day later, and sometimes several days later. Thus the data is often one or more days old.
The panel shows the time range of the frames in UTC.

It uses `FITSLoader` from `@loaders.gl/scientific/fits` and deck.gl.

- The example reads the NOAA NCEI day directories of the last 3 days (UTC) in parallel. When they have no files, it reads the 3 days before them, and so on, for at most 15 days. When the newest 24 hours start before the oldest day that it read, it also reads the day before.
- It selects one file for each 15 minutes, up to the newest file: 96 frames.
- It loads each frame when you need it, and keeps the frames in a cache.
- It decodes only HDU 1, the tile-compressed image.
- `getFITSWCS` gives the image corners in arcseconds. The image has solar north up.
- A grid of 15° heliographic lines and the limb come from the header values.
- Each channel has a log-scale colour map. Each colour map gets lighter from dim to bright.
- Marks on the time slider show the flare peaks from NOAA SWPC. Labels show only for M and X class flares. The tooltip of each mark shows the class, also for B and C class flares.

The NOAA servers send CORS headers. The example needs no key and no proxy.

Run it:

```bash
yarn start
```

Data: NOAA NCEI, GOES-19 SUVI L2 composite images, public domain. Flares: NOAA SWPC.
Not for operational use.

Tests can give a FITS file as the `testFrame` prop, or files with slot times as `testFrames`, or open the page with `?test` and set
`globalThis.__SUVI_TEST_FRAME__` to an `ArrayBuffer`. The example then does not fetch NOAA data.

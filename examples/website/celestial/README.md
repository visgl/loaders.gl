# Celestial atlas

From the repository root with dependencies and packages built:

```sh
yarn exec vite examples/website/celestial
```

The viewer opens all four catalogs in a single Cartesian orbit view. The scale bar measures
100 screen pixels at the orbit target. The initial view combines an all-sky Gaia overview with a denser survey within 20 pc.
Live Parquet detail follows the camera automatically. Both base samples stay in place
and overlapping Gaia source IDs are drawn once. The field is a sample biased
toward well-measured parallaxes, not a complete map of Galactic density. The separate imagery
control fetches native equatorial DSS color HiPS tiles to build a north-up tangent-plane image centered on the selection.
The view keeps the published catalog epochs, adequate for this overview. Optical tiles
show the sky from Earth and can contain foreground and background objects.

### Fly to a galaxy

Choose **Large Magellanic Cloud**, **Small Magellanic Cloud** or **Andromeda**
from Explore. Open Andromeda directly with `?target=m31-3d`. Double-click a catalog point to move the orbit center to it.
The flight pulls back for long trips and honors reduced-motion preferences.

**DSS2 galaxy images** places a north-up optical field on the tangent plane at
the focused galaxy's catalog position. A finer HiPS field loads around the camera
target as you zoom in. These are Earth-view photographs, including any foreground
sources. Rotating the plane does not reconstruct a galaxy's depth. Toggle the
imagery off to see just the catalog data. Only the focused galaxy requests imagery.

### Resolved Magellanic Cloud candidates

Open `?target=lmc-3d` or `?target=smc-3d` directly. Near either Cloud, the atlas
hides the local stellar samples and streams individual Gaia DR3 candidates.
The photograph fades as more stars resolve at close zoom. Sky directions and
photometry are measured. The common distance is assumed for each galaxy.

| Galaxy | Distance | Selection radius | Proper motion (east, north) |
| --- | ---: | ---: | ---: |
| LMC | 50 kpc | 6.5 kpc | (1.850, 0.234) mas/yr |
| SMC | 60 kpc | 4.5 kpc | (0.797, −1.220) mas/yr |

The illustrative filter uses chord distance from the galaxy center, parallax
within three standard errors of the expected parallax, and proper motion within
1 mas/yr of the [Gaia bulk motion](https://pure.rug.nl/ws/portalfiles/portal/63715931/1804.09381.pdf#page=16).
The viewer samples every 32nd row with a cap of 96 stars per subcell and scans
two partitions at a time. Incomplete sectors can have visible edges. Membership
is uncertain and this selection is intended for visualization.

Use `?target=lmc` to open its DSS2 field in Gaia Sky. The deck.gl TileLayer reuses cached ancestor tiles as detailed HiPS images arrive. Each image is mapped onto a subdivided HEALPix mesh in the current tangent plane. Enable star points to overlay the angular catalog.

## All-sky overview

The WebGL StarLayer draws additive light profiles with colored halos and diffraction
spikes on bright sources. Exposure scales the displayed profiles for visual comparison.
Enable the exoplanet and black-hole overlays in Catalogs.

The bundled 90,105-star overview comes from the [ESA Gaia archive](https://gea.esac.esa.int/archive/)
(ESA/Gaia/DPAC). Use TAP with MAXREC 500000 and CSV output.

```sql
SELECT source_id, ra, dec, parallax, phot_g_mean_mag, bp_rp
FROM gaiadr3.gaia_source
WHERE random_index < 1800000 AND parallax_over_error > 10 AND parallax < 50
```

To rebuild the little-endian records from the downloaded CSV, run in the example directory.

```python
import csv, struct
with open('global.csv') as source, open('data/overview.bin', 'wb') as output:
    rows = csv.reader(source)
    next(rows)
    for row in rows:
        if row[4]:
            output.write(struct.pack('<Q5f', int(row[0]), *(float(value or 'nan') for value in row[1:])))
```

## Data

Compact local CSV snapshots retrieved December 5, 2026. Directions are in degrees,
distances in parsecs. Gaia source identifiers are preserved as strings.

- Stars: ESA/Gaia/DPAC, `gaiadr3.gaia_source`, parallax > 50 mas,
  parallax_over_error > 20 and non-null G magnitude. Distance = 1000 / parallax. The local snapshot also retains phot_g_mean_mag and bp_rp.
  Hue interpolates an illustrative blue-to-red palette. Sources missing BP−RP appear gray.
  Sprite size uses a compressed magnitude scale. The default absolute G is apparent G minus
  5 log10(distance in pc / 10), without extinction correction. The alternate view uses apparent G.
  These are G-band brightness measurements; the sprite size does not encode stellar radius.
- Galaxies: Karachentsev, Makarov & Kaisina (2013), VizieR J/AJ/145/101/catalog.
  Columns: _RAJ2000, _DEJ2000, Name and Dist (Mpc). Galaxy symbols use TT, b/a and the A26 diameter (kpc). Small objects have a minimum
  screen size for picking. Galaxy orientations and fine structure are illustrative. The Milky Way
  marker uses Sagittarius A* at RA 266.41684°, Dec −29.00781°, distance 8.277 kpc,
  replacing the catalog’s rounded 0.01 Mpc. The guide follows the Galactic north pole
  (RA 192.85948°, Dec +27.12825°) through that point. Its projected length spans the view.
  [GRAVITY distance](https://doi.org/10.1051/0004-6361/202142465) ·
  [Galactic pole convention](https://github.com/astropy/astropy/blob/main/astropy/coordinates/builtin_frames/galactic.py)
- Exoplanets: Gaia-1 b, Gaia-2 b and Gaia-4 b are confirmed planets in the NASA Exoplanet
  Archive. Positions and inverse-parallax distances are for the host systems, from
  `gaiadr4.gaia_exoplanet_candidates` joined to `gaiadr4.gaia_source` on source_id.
- Black holes: `gaiadr4.bh_two_body_orbit`, confidence_level = 1. The selected snapshot
  has one row per system. Gaia-BH1 through BH3 are confirmed and the remaining systems
  carry the archive's solid-candidate classification. Distances use the orbital parallaxes.

[Gaia archive](https://gea.esac.esa.int/archive/) ·
[Nearby Galaxy Catalog](https://cdsarc.cds.unistra.fr/viz-bin/cat/J/AJ/145/101) ·
[NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/docs/GaiaMission.html) ·
[Black-hole classifications](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_performance_verification/ssec_dm_bh_two_body_orbit.html) ·
[DSS imagery attribution and license](https://alasky.cds.unistra.fr/DSS/DSSColor/properties)

Gas-giant bands and black-hole rings are illustrative markers. The ring indicates the type of system even for dormant black holes. Observed sky imagery appears separately in the inspector.

At a given zoom, black-hole marker diameter scales linearly with Gaia DR4’s estimated dark-companion mass (`m2`, in solar masses). The bright approaching limb and lensed far side of the disk are illustrative, including for dormant systems.

## Progressive catalogs

**Gaia sky** defaults to direct reads from the public MAST Gaia DR3 HATS Parquet
catalog, with CDS HiPS TSV available in the format selector. Pan or change the
field width to request nearby partitions. This preview samples directions around
the current field and retains up to 1,500 rows from each loaded partition.
It limits each view to 16 tiles with four tile reads in flight and remembers
the latest 48 tiles. Each HATS scan samples a region 50% wider and taller
than the viewport. Panning reuses matching partitions and pending reads when
the padded field still covers the visible corners. Zooming in requests a finer
sample when the cached field is more than twice the visible width or height.
The loaded point counter includes the offscreen margin.

In both views the progress bar counts completed partitions in the current
selection, including cache hits. Partial batches can add stars before a partition
finishes. Partitions vary in size, so this count does not estimate bytes or time. The TSV path also limits the response bytes it decodes.

[MAST Gaia DR3](https://registry.opendata.aws/mast-gaia-dr3/) ·
[CDS Gaia DR3 catalog registry](https://alasky.cds.unistra.fr/MocServer/query?ID=CDS%2FI%2F355%2Fgaiadr3&fmt=html&get=record)

Gaia Sky opens with DSS2 optical imagery enabled. The **Layers** controls let you show Gaia points, DSS2 optical imagery, or
both. The image layer requests coarse HiPS tiles first, then refines the
current field and caches decoded tiles. Small pans that select the same Gaia
partitions retain the displayed points and reuse the current scan. The panel
reads the Gaia row count from HATS properties and estimates DSS2 gigapixels
from its published coverage, tile width, and deepest order.

### Explore live Gaia data in 3D

The 3D Atlas starts streaming automatically. Drag to orbit, Shift-drag to pan, or
zoom to refine the sample. **Explore** offers optional camera presets. Turn off
**Stream Gaia DR3** to use only the bundled catalogs. Streaming also pauses when
stars are hidden or the camera zooms out to galaxy scales.

For the Milky Way sample, after the camera settles the browser samples the central field on a plane
perpendicular to the sightline, at least 550 pc ahead of the Sun. It looks up
the corresponding HEALPix partitions and increases the sector budget from
three to twelve as you zoom in, with at most three scans in flight. It prioritizes neighboring sectors near the
view center. Each scan projects only the required Gaia
columns and keeps up to 24 stars per finer HEALPix cell. Sampling throughout the
sector avoids concentrating stars along the first few catalog sightlines.
View changes cancel only obsolete scans. Overlapping scans continue and the
last 24 completed sectors are cached for reuse.
Expand **HEALPix cells** for partition IDs and per-sector counts.

Outside the Magellanic Clouds, the live sample uses inverse parallax for sources with parallax signal-to-noise above
20. It converts positions to heliocentric ICRS XYZ at runtime, uses BP−RP for
hue, and supports switching between apparent and estimated absolute G
brightness. The viewport selection is approximate because HATS partitions
index sky direction and the atlas samples a single depth plane.

### Read Gaia Parquet directly

The experimental `GaiaHatsSource` reads the public MAST Gaia DR3 partition index,
maps an equatorial direction to its adaptive HEALPix partition, and streams just
the astrometry and photometry columns as Arrow batches. It works directly against
the published files in Node. Run from the repository root after building packages.

```sh
node --experimental-transform-types --input-type=module - <<'JS'
import {GaiaHatsSource} from './examples/website/celestial/gaia-hats.ts';

const catalog = await GaiaHatsSource.open();
const url = catalog.getPartitionUrl(266.4, -29);
if (!url) throw new Error('No partition for this direction');

for await (const batch of catalog.readPartition(url)) {
  console.log(url, batch.numRows, batch.schema.fields.map(field => field.name));
  break;
}
JS
```

The MAST endpoint allows browser GET and HEAD requests. When CORS hides
`Content-Range`, the loaders.gl range reader obtains the file size from
`Content-Length` on HEAD, then checks the status and byte count of each range.

## Explore the data

**About** describes each step from a HATS file or HiPS image to a deck.gl layer and credits the survey teams. Opening it keeps the current sky or atlas mounted.
The atlas tour visits nearby stars, the Gaia overview, both Magellanic Clouds and Andromeda. Drag to interrupt a flight. Orbit slowly rotates the view. The destination previews are crops of the DSS2 fields displayed in the viewer.
Vite and the website both serve the example's `public/example-assets/celestial/` directory.
The website passes its base-aware URL as `assetPath`. Standalone builds use a relative path.

**Face-on** and **Edge-on** count only the fixed overview in a Sun-centered 8 kpc square. Each pixel covers 40 × 40 pc, summed along the viewing direction. The display maps log(1 + count) to color relative to the brightest bin in each projection. Click the same button again to return. These counts reflect survey selection and parallax cuts. Neither streaming nor illustrative models contribute.

Click a planet or black hole, or a star at zoom 2 or closer, for a procedural illustration. The portraits approximate disk deflection, atmospheric limb light and stellar granulation. These appearances are illustrative, including the presence of an accretion disk. Reduced motion freezes the portraits and skips camera interpolation.

## Reading the example

Start with [app.tsx](./app.tsx). It mounts the dockable panels and chooses the active view. About keeps that view mounted.

- **3D Atlas** — [atlas.tsx](./atlas.tsx) connects the deck.gl view to [controls](./atlas-controls.tsx) and [layers](./atlas-layers.ts). [useAtlas](./use-atlas.ts) combines the local catalogs, [camera and tour](./use-atlas-camera.ts), [live sector queue](./use-atlas-stream.ts) and galaxy imagery.
- **Gaia Sky** — [gaia-sky.tsx](./gaia-sky.tsx) projects stars and images onto the same tangent plane. [useSkyCatalog](./use-sky-catalog.ts) selects and caches fields. [hips-layer.ts](./hips-layer.ts) adapts HEALPix tiles to deck.gl.
- **Shared data path** — [gaia-hats.ts](./gaia-hats.ts) resolves partition URLs and reads Arrow batches. Follow a batch through [gaia-hats-stars.ts](./gaia-hats-stars.ts) for XYZ conversion or [sky-sample.ts](./sky-sample.ts) for angular clipping. Both views reuse the same index and byte-range cache.

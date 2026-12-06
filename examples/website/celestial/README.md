# Celestial atlas

From the repository root with dependencies and packages built:

```sh
yarn exec vite examples/website/celestial
```

The viewer opens all four catalogs in a single Cartesian orbit view. The scale bar measures
100 screen pixels at the orbit target. The stellar sample extends to 20 pc, so sparse space
between it and the satellite galaxies reflects the sample selection. The separate imagery
control fetches native equatorial DSS color HiPS tiles to build a north-up tangent-plane image centered on the selection.
The view keeps the published catalog epochs, adequate for this overview. Optical tiles
show the sky from Earth and can contain foreground and background objects.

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
the latest 48 tiles. The TSV path also limits the response bytes it decodes.

[MAST Gaia DR3](https://registry.opendata.aws/mast-gaia-dr3/) ·
[CDS Gaia DR3 catalog registry](https://alasky.cds.unistra.fr/MocServer/query?ID=CDS%2FI%2F355%2Fgaiadr3&fmt=html&get=record)

The **Layers** controls let you show Gaia points, DSS2 optical imagery, or
both. The image layer requests coarse HiPS tiles first, then refines the
current field and caches decoded tiles. Small pans that select the same Gaia
partitions retain the displayed points and reuse the current scan. The panel
reads the Gaia row count from HATS properties and estimates DSS2 gigapixels
from its published coverage, tile width, and deepest order.

### Explore live Gaia data in 3D

Select a **Live Parquet** region in **3D Gaia source**, then pan or zoom.
The browser samples the current orbit viewport at its target depth, looks up
the corresponding HEALPix partitions, and streams batches from up to 12 active
sectors with three scans in flight. It prioritizes neighboring sectors near the
view center. Each scan projects only the required Gaia
columns and keeps up to 24 stars per finer HEALPix cell. Sampling throughout the
sector avoids concentrating stars along the first few catalog sightlines.
View changes cancel obsolete scans, and completed sectors are cached for reuse.
Expand **HEALPix cells** for partition IDs and per-sector counts.

The atlas uses inverse parallax for sources with parallax signal-to-noise above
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

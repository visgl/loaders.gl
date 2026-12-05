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

// SPDX-License-Identifier: MIT
import React from 'react';

/** Explain the data path and the limits of what the viewer can show. */
export function About() {
  return (
    <article className="gaia-about">
      <h3>One survey, two views</h3>
      <p>
        Gaia Sky shows where sources appear from Earth. The 3D Atlas adds distance, so you can orbit
        the same field and see how widely separated neighboring points can be.
      </p>
      <h3>From Parquet to starlight</h3>
      <p>
        Move the camera and the example maps sightlines to HEALPix cells. The HATS index tells us
        which Gaia files cover those cells. Dense regions split into smaller partitions.
      </p>
      <p>
        The <a href="https://loaders.gl/">loaders.gl</a> ParquetSource reads selected columns with
        HTTP byte ranges and delivers Arrow batches. Both views reuse cached ranges. The sky view
        clips rows to the field before sampling. The atlas samples finer cells across each
        partition.
      </p>
      <p>
        For nearby stars the example estimates distance in parsecs as 1,000 divided by parallax in
        milliarcseconds. It turns that distance and two sky angles into XYZ coordinates centered on
        the Sun.
      </p>
      <p>
        A custom <a href="https://deck.gl/">deck.gl</a> ScatterplotLayer shader draws the atlas
        stars in OrbitView. BP−RP sets hue and G magnitude controls the light profile. Exposure and
        glow make faint points visible. A larger point does not imply a larger star.
      </p>
      <h3>How a photograph lines up</h3>
      <p>
        DSS2 is a separate photographic survey. The loaders.gl HiPSImageSource reads its survey
        properties and image tiles. A custom deck.gl Tileset2D follows the HEALPix hierarchy.
        TileLayer keeps coarse coverage during refinement and BitmapLayer bends each image over a
        mesh to match the sky projection.
      </p>
      <p>
        Try switching DSS2 off in Gaia Sky. A photographic smudge can contain many catalog points.
        In 3D the galaxy photographs are flat views from Earth. Cloud candidates share an assumed
        distance of 50 kpc for the LMC or 60 kpc for the SMC. Their individual depths and membership
        remain uncertain.
      </p>
      <h3>Reading the sample</h3>
      <p>
        The overview favors precise parallaxes and omits stars within 20 pc, shown separately in the
        atlas. Dust, measurement limits and sampling all affect the counts. An empty bin means no
        sampled sources. Planet markers locate host systems. Animated portraits and galaxy symbols
        are illustrations.
      </p>
      <h3>With thanks</h3>
      <p>
        This work makes use of data from the{' '}
        <a href="https://www.cosmos.esa.int/web/gaia">European Space Agency Gaia mission</a>,
        processed by the{' '}
        <a href="https://www.cosmos.esa.int/web/gaia/dpac/consortium">
          Gaia Data Processing and Analysis Consortium
        </a>
        . Funding for DPAC has been provided by national institutions, in particular the
        institutions participating in the Gaia Multilateral Agreement.
      </p>
      <p>
        Thanks to the <a href="https://gea.esac.esa.int/archive/">Gaia Archive</a> teams for the DR3
        stars and DR4 orbital systems, to STScI and MAST for hosting the partitioned catalog, and to
        the HATS community for making it possible to explore it in a browser.
      </p>
      <p>
        The{' '}
        <a href="https://archive.stsci.edu/missions-and-data/dss--gsc/dss-information">
          Digitized Sky Surveys
        </a>{' '}
        were produced at STScI under US Government grant NAG W-2166 using plates from the Palomar
        and UK Schmidt telescopes. Thanks to the observers, plate archives and{' '}
        <a href="https://aladin.cds.unistra.fr/hips/">CDS Strasbourg</a> for the HiPS distribution.
      </p>
      <p>
        Nearby galaxies come from Karachentsev, Makarov and Kaisina (2013) via{' '}
        <a href="https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/AJ/145/101">VizieR</a>.
        Thanks to the{' '}
        <a href="https://exoplanetarchive.ipac.caltech.edu/">NASA Exoplanet Archive</a> for planet
        confirmations and the vis.gl community for the rendering, loading and dockable panel tools.
      </p>
    </article>
  );
}

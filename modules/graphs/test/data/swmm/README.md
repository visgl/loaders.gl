# EPA SWMM Example1 fixtures

Test data for the SWMM loaders in `@loaders.gl/graphs`.

## Files

- `Example1.inp`: EPA SWMM Example 1 input file.
- `Example1.rpt`: text report made by SWMM 5.2.4.
- `Example1.out`: binary output file made by SWMM 5.2.4.
- `example1-reference.json`: values for tests, extracted from the `.inp`, the `.out` footer and the `.rpt` tables.

## Sources

- `Example1.inp` comes from the EPA repository `USEPA/swmm-nrtestsuite`, path `public/examples/Example1.inp`, commit `d23f9d6941b3244594070b44a18d84014917ff1b`.
  URL: https://raw.githubusercontent.com/USEPA/swmm-nrtestsuite/d23f9d6941b3244594070b44a18d84014917ff1b/public/examples/Example1.inp
- The SWMM 5.2.4 source tree (`USEPA/Stormwater-Management-Model`, tag `v5.2.4`) does not contain an `.inp` file.
- The solver is `USEPA/Stormwater-Management-Model` at tag `v5.2.4`, built with CMake from source (`EPA SWMM 5.2 (Build 5.2.4)`).

## Licence

SWMM and its example files are US federal government work and are in the public domain.

## Command

```
runswmm Example1.inp Example1.rpt Example1.out
```

The command exits with code 0. Units in the report: flow in CFS, depth in feet, flood volume in 10^6 gal.

## Reporting-period maxima

`linkMaxFlowPeriods` and `nodeMaxDepthPeriods` hold the maximum link flow and node depth over the 36 reporting periods of `Example1.out`, rounded to 4 decimals.
The values come from the EPA SWMM 5.2.4 output toolkit (`libswmm-output`, built from the same tag), read with `SMO_getLinkSeries` and `SMO_getNodeSeries`.
The `.rpt` maxima (`linkMaxFlow`, `nodeMaxDepth`) come from all routing time steps. Thus they are equal to or larger than the reporting-period maxima.

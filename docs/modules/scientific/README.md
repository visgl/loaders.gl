import {FormatLogo} from '@site/src/components/docs/format-logo';
import {ModuleSubpaths} from '@site/src/components/docs/module-subpaths';

# @loaders.gl/scientific

Scientific array sources and parsers for NPY, NetCDF, Zarr, HDF5, GRIB2, and VTK. Support differs by
format and encoding; the focused references below describe the implementation on master.

```sh
npm install @loaders.gl/core @loaders.gl/scientific
```

| Logo | Subpath | Public entry APIs | Reference |
| --- | --- | --- | --- |
| — | `/npy-loader` | `NPYLoaderWithParser` | [NPYLoader](./api-reference/npy-loader.md) |
| <FormatLogo slug="netcdf" /> | `/netcdf` | `NetCDFLoaderWithParser`, `NetCDFReader`, `NetCDFSource`, `openNetCDF4Source` | [NetCDF](./netcdf/README.md) |
| <FormatLogo slug="zarr" /> | `/zarr` | OME-Zarr, GeoZarr, generic array, and SpatialData sources | [Zarr](./zarr/README.md) |
| — | `/hdf5` | `openHDF5Source`, `HDF5Source`, experimental `HDF5TypeScriptFile` | [HDF5](./hdf5/README.md) |
| — | `/grib2` | `parseGRIB2`, `GRIB2Source` | [GRIB2](./grib2/README.md) |
| <FormatLogo slug="vtk" /> | `/vtk` | `parseVTKLegacy`, `parseVTKXML` | [VTK](./vtk/README.md) |
| — | `/pdb` | `PDBLoader`, `PDBLoaderWithParser` | [PDB](./pdb/README.md) |
| — | `/scientific-array` | Common scientific-array interfaces and helpers | Shared source contracts |
| — | `/vector-field` | Vector-field processing helpers | Explicit processing entrypoint |

Import scientific loader metadata and types from the format subpath. For direct NetCDF parsing:

```ts
import {parse, parseSync} from '@loaders.gl/core';
import {NetCDFLoader} from '@loaders.gl/scientific/netcdf';
import {NetCDFLoaderWithParser} from '@loaders.gl/scientific/netcdf/bundled';

const result = await parse(bytes, NetCDFLoader);
const synchronousResult = parseSync(bytes, NetCDFLoaderWithParser);
```

The package currently installs `h5wasm`, `zarr`, `zarrita`, and XML parsing support as dependencies.
Subpath imports control which code is loaded, but do not create separate installation units.

Focused parser subpaths load individual implementations. For example, import the implementation from `@loaders.gl/scientific/netcdf/parser`. The format metadata loaders use these subpaths in `preload()`.

## Sources and credits

See the [package source and license inventory](https://github.com/visgl/loaders.gl/blob/master/modules/scientific/THIRD-PARTY-NOTICES.md)
and the project-wide [Attributions and Credits](/docs/references-and-credits).

`NPYLoader` and `NPYFormat` are metadata exports from the lightweight package root.
For parser access use the flat `@loaders.gl/scientific/npy` subpath.


## Format guides

- [PDB](./pdb/README.md)
- [NRRD](./nrrd/README.md)
- [FITS](./fits/README.md)

- [VTK](./vtk/README.md)

- [NumPy NPY](./formats/npy.md)
- [NetCDF](./netcdf/formats/netcdf.md)
- [Zarr, GeoZarr, and OME-Zarr formats](./zarr/formats/zarr.md)


## Package exports

<ModuleSubpaths module="scientific" />

## Experimental formats

- [`/adsb`](./adsb/README.md)
- [`/ais`](./ais/README.md)
- [`/gtfs`](./gtfs/README.md)
- [`/gtfs-realtime`](./gtfs-realtime/README.md)
- [ADS-B aircraft state JSON](./adsb/formats/adsb.md)
- [AIS - Automatic Identification System](./ais/formats/ais.md)
- [GTFS Schedule ZIP](./gtfs/formats/gtfs.md)
- [GTFS Realtime protobuf](./gtfs-realtime/formats/gtfs-realtime.md)

- [`/omm`](./omm/README.md)
- [`/tle`](./tle/README.md)
- [OMM - Orbit Mean-Elements Message](./omm/formats/omm.md)
- [TLE - Two-Line Element Set](./tle/formats/tle.md)

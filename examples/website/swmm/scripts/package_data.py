"""Package the Sioux Falls SWMM example data into ../data/.

Inputs are the files that build_model.py and run_swmm.sh wrote to
.cache/siouxfalls/model/ and the 3DEP tiles in .cache/siouxfalls/dem/.
Outputs:
- siouxfalls-2yr.inp/.out and siouxfalls-10yr.inp/.out. The .out files hold
  only the variables the example draws. SWMM 5.2.4 always writes every
  variable and [REPORT] cannot limit them, so this script rewrites the .out
  header and periods and keeps the chosen columns. The .inp is unchanged.
- terrain.png: Terrarium-encoded DEM clip (network bounds + 200 m, WGS84).
- terrain.json: WGS84 bounds and the encoding.
Downloaded files are untrusted data and this script never executes them.
"""
import json
import math
import shutil
import struct
import sys
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.merge import merge
from rasterio.transform import from_bounds
from rasterio.warp import reproject

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache" / "siouxfalls"
MODEL_DIR = CACHE / "model"
DATA_DIR = HERE.parent / "data"
SCENARIOS = ["2yr", "10yr"]
BUFFER_METERS = 200
MAX_TERRAIN_SIZE = 2048  # pixels, long side
TERRARIUM_STEP = 1 / 32  # metres; coarser than 1/256 so the PNG compresses
# The DEM CRS (EPSG:26914, NAD83 / UTM 14N, metres) with the NAD83 -> WGS84 shift
# that the city map service applies for outSR=4326 (inverse of Esri 108190,
# WGS_1984_(ITRF00)_To_NAD_1983). The example converts the network with the same
# shift, so the terrain and the network line up. The pyproj default is a null
# shift, which moves the terrain by about 1 m.
DEM_CRS_WITH_SHIFT = (
    "+proj=utm +zone=14 +ellps=GRS80 "
    "+towgs84=-0.9956,1.9013,0.5215,0.025915,0.009426,0.011599,0.00062 +units=m +no_defs"
)
MAGIC = 516114522
OPENING_COUNT = 7
CLOSING_COUNT = 6
# SWMM result codes kept in the packaged .out (parse-swmm-out.ts names).
KEEP = {
    "subcatchment": [0, 4],  # rainfall, runoff
    "node": [0, 5],  # depth, flooding
    "link": [0, 1, 4],  # flow, depth, capacity
}


def read_ints(data, offset, count):
    """Return `count` little-endian int32 values."""
    return list(struct.unpack_from(f"<{count}i", data, offset))


def prune_out(source, target):
    """Write `target`, a copy of the SWMM .out `source` with fewer variables."""
    data = source.read_bytes()
    (id_start, input_start, output_start, periods, error, magic) = read_ints(
        data, len(data) - CLOSING_COUNT * 4, CLOSING_COUNT
    )
    assert magic == MAGIC and error == 0 and id_start == OPENING_COUNT * 4
    head = read_ints(data, 0, OPENING_COUNT)
    counts = {"subcatchment": head[3], "node": head[4], "link": head[5]}
    assert head[0] == MAGIC and head[6] == 0, "pollutants are not supported"

    # Skip the input-property blocks to the variable sections.
    position = input_start
    for category in ("subcatchment", "node", "link"):
        (property_count,) = read_ints(data, position, 1)
        position += 4 * (1 + property_count + counts[category] * property_count)
    variable_start = position

    # Read the variable codes of each category, then the 12-byte date and step tail.
    codes = {}
    for category in ("subcatchment", "node", "link", "system"):
        (variable_count,) = read_ints(data, position, 1)
        codes[category] = read_ints(data, position + 4, variable_count)
        position += 4 * (1 + variable_count)
    assert position + 12 == output_start

    # Columns of one period (after its 8-byte date) and the columns to keep.
    objects = {**counts, "system": 1}
    keep_columns, new_codes, offset = [], {}, 0
    for category in ("subcatchment", "node", "link", "system"):
        variables = codes[category]
        wanted = KEEP.get(category, variables)
        indices = [variables.index(code) for code in wanted]
        new_codes[category] = wanted
        for obj in range(objects[category]):
            keep_columns.extend(offset + obj * len(variables) + index for index in indices)
        offset += objects[category] * len(variables)
    keep_columns = np.array(keep_columns)

    period_bytes = 8 + offset * 4
    assert output_start + periods * period_bytes + CLOSING_COUNT * 4 == len(data)
    body = np.frombuffer(data, dtype=np.uint8, count=periods * period_bytes, offset=output_start)
    body = body.reshape(periods, period_bytes)
    dates = body[:, :8]
    values = body[:, 8:].copy().view("<f4")
    kept = np.ascontiguousarray(values[:, keep_columns])

    sections = b"".join(
        struct.pack(f"<{1 + len(new_codes[c])}i", len(new_codes[c]), *new_codes[c])
        for c in ("subcatchment", "node", "link", "system")
    )
    prefix = data[:variable_start] + sections + data[position:output_start]
    new_output_start = len(prefix)
    closing = struct.pack(
        f"<{CLOSING_COUNT}i", id_start, input_start, new_output_start, periods, 0, MAGIC
    )
    with target.open("wb") as file:
        file.write(prefix)
        file.write(np.concatenate([dates, kept.view(np.uint8)], axis=1).tobytes())
        file.write(closing)


def read_network_points(inp):
    """Return the EPSG:32164 (x, y) points of nodes, vertices and polygons."""
    points, section = [], None
    for line in inp.read_text().splitlines():
        text = line.strip()
        if text.startswith("["):
            section = text.upper()
        elif text and not text.startswith(";") and section in ("[COORDINATES]", "[VERTICES]", "[POLYGONS]"):
            parts = text.split()
            points.append((float(parts[1]), float(parts[2])))
    return points


def encode_terrarium(elevation):
    """Return a (3, h, w) uint8 Terrarium array: metres = (R*256 + G + B/256) - 32768."""
    quantized = np.round(elevation / TERRARIUM_STEP) * TERRARIUM_STEP
    value = np.clip(quantized + 32768.0, 0, 65535.99)
    red = np.floor(value / 256)
    green = np.floor(value - red * 256)
    blue = np.floor((value - np.floor(value)) * 256)
    return np.stack([red, green, blue]).astype(np.uint8)


def package_terrain(inp):
    """Write terrain.png and terrain.json; return the record."""
    points = np.array(read_network_points(inp))
    to_utm = Transformer.from_crs(32164, 26914, always_xy=True)
    xs, ys = to_utm.transform(points[:, 0], points[:, 1])
    utm_bounds = (
        min(xs) - BUFFER_METERS, min(ys) - BUFFER_METERS,
        max(xs) + BUFFER_METERS, max(ys) + BUFFER_METERS,
    )
    # WGS84 box around the clip, then a UTM window that covers the whole box
    # (the UTM grid is tilted against it, so the box corners lie outside the clip).
    to_wgs = Transformer.from_crs(DEM_CRS_WITH_SHIFT, 4326, always_xy=True)
    corners = [to_wgs.transform(x, y) for x in (utm_bounds[0], utm_bounds[2]) for y in (utm_bounds[1], utm_bounds[3])]
    west, east = min(c[0] for c in corners), max(c[0] for c in corners)
    south, north = min(c[1] for c in corners), max(c[1] for c in corners)
    wgs_to_utm = Transformer.from_crs(4326, DEM_CRS_WITH_SHIFT, always_xy=True)
    box = [wgs_to_utm.transform(x, y) for x in (west, east) for y in (south, north)]
    window = (
        min(c[0] for c in box) - 5, min(c[1] for c in box) - 5,
        max(c[0] for c in box) + 5, max(c[1] for c in box) + 5,
    )
    tiles = [rasterio.open(p) for p in sorted((CACHE / "dem").glob("*.tif"))]
    assert all(t.crs.to_epsg() == 26914 for t in tiles)
    mosaic, mosaic_transform = merge(tiles, bounds=window, nodata=-999999.0, res=1.0)
    for tile in tiles:
        tile.close()
    source = mosaic[0].astype("float32")
    source[source <= -999000] = np.nan

    # Pixel shape: equal metres per pixel on both axes at this latitude.
    width_m = (east - west) * 111320 * math.cos(math.radians((south + north) / 2))
    height_m = (north - south) * 110574
    scale = MAX_TERRAIN_SIZE / max(width_m, height_m)
    width, height = max(1, round(width_m * scale)), max(1, round(height_m * scale))
    destination = np.full((height, width), np.nan, dtype="float32")
    reproject(
        source, destination,
        src_transform=mosaic_transform, src_crs=DEM_CRS_WITH_SHIFT, src_nodata=np.nan,
        dst_transform=from_bounds(west, south, east, north, width, height), dst_crs="EPSG:4326",
        dst_nodata=np.nan, resampling=Resampling.bilinear,
    )
    missing = int(np.isnan(destination).sum())
    fill = float(np.nanmin(destination))
    destination[np.isnan(destination)] = fill
    rgb = encode_terrarium(destination)
    with rasterio.open(
        DATA_DIR / "terrain.png", "w", driver="PNG", width=width, height=height, count=3, dtype="uint8"
    ) as file:
        file.write(rgb)
    record = {
        "bounds": [west, south, east, north],
        "width": width,
        "height": height,
        "encoding": "terrarium",
        "elevationUnit": "metre",
        "verticalDatum": "NAVD88",
        "horizontalDatumShift": "NAD83 to WGS84, inverse of Esri 108190 (as the city map service)",
        "minElevation": float(np.nanmin(destination)),
        "maxElevation": float(np.nanmax(destination)),
        "bufferMeters": BUFFER_METERS,
        "maxSize": MAX_TERRAIN_SIZE,
        "quantizationMeters": TERRARIUM_STEP,
        "missingPixelsFilledWithMinimum": missing,
        "source": "USGS 3DEP 1 m DEM (SD_EasternSD_2020_B20, IA_WesternIA_2020_D21), public domain",
    }
    (DATA_DIR / "terrain.json").write_text(json.dumps(record, indent=2) + "\n")
    return record


def main():
    """Write all files and print their sizes."""
    DATA_DIR.mkdir(exist_ok=True)
    for scenario in SCENARIOS:
        stem = f"siouxfalls-{scenario}"
        inp, out = MODEL_DIR / f"{stem}.inp", MODEL_DIR / f"{stem}.out"
        if inp.stat().st_mtime > out.stat().st_mtime:
            sys.exit(f"{inp} is newer than {out}. Run run_swmm.sh first.")
        shutil.copyfile(inp, DATA_DIR / f"{stem}.inp")
        prune_out(out, DATA_DIR / f"{stem}.out")
    package_terrain(MODEL_DIR / "siouxfalls-2yr.inp")
    total = 0
    for path in sorted(DATA_DIR.iterdir()):
        size = path.stat().st_size
        total += size
        print(f"{size:>10,} {path.name}")
    print(f"{total:>10,} total")


if __name__ == "__main__":
    main()

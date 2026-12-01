"""Fetch the Sioux Falls stormwater layers and the USGS 3DEP 1 m DEM tiles.

Outputs go to .cache/ (git-ignored). Downloaded files are untrusted data and
this script never executes them.
"""
import argparse
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from pyproj import Transformer

SERVICE = "https://gis.siouxfalls.gov/arcgis/rest/services/Data/Storm/MapServer"
CRS = 32164  # NAD83 / BLM 14N (ftUS): UTM zone 14N, US survey feet
LAYERS = {
    "pipes": 10,
    "manholes": 1,
    "discharges": 4,
    "inlets": 5,
    "culverts": 12,
    "drainage_areas": 14,
    "basins": 15,
}
TNM = "https://tnmaccess.nationalmap.gov/api/v1/products"
CACHE = Path(__file__).resolve().parent / ".cache" / "siouxfalls"
MAX_TILES = 12
MAX_BYTES = 3 * 1024**3
BUFFER_METERS = 200


def get_json(url, params):
    """Return parsed JSON from a GET request."""
    query = urllib.parse.urlencode(params)
    with urllib.request.urlopen(f"{url}?{query}", timeout=120) as response:
        return json.load(response)


def fetch_layer(layer_id):
    """Page through one layer and return all GeoJSON features in EPSG:32164."""
    features = []
    offset = 0
    page = 1000
    while True:
        data = get_json(
            f"{SERVICE}/{layer_id}/query",
            {
                "where": "1=1",
                "outFields": "*",
                "outSR": CRS,
                "f": "geojson",
                "orderByFields": "OBJECTID",
                "resultOffset": offset,
                "resultRecordCount": page,
            },
        )
        batch = data.get("features", [])
        features.extend(batch)
        if not batch or not (data.get("exceededTransferLimit") or len(batch) == page):
            break
        offset += len(batch)
    return features


def iter_coordinates(geometry):
    """Yield every (x, y) pair of a GeoJSON geometry."""
    stack = [geometry["coordinates"]]
    while stack:
        item = stack.pop()
        if isinstance(item[0], (int, float)):
            yield item[0], item[1]
        else:
            stack.extend(item)


def main():
    """Run the fetch."""
    parser = argparse.ArgumentParser()
    parser.add_argument("--bbox", type=float, nargs=4, metavar=("MINX", "MINY", "MAXX", "MAXY"),
                        help="override the pipe bbox (a sample area), in EPSG:32164 feet")
    parser.add_argument("--list-dem", action="store_true", help="list the DEM tiles and sizes, download nothing")
    parser.add_argument("--skip-dem", action="store_true")
    parser.add_argument("--force", action="store_true", help="ignore the tile count and size limits")
    args = parser.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)

    for name, layer_id in LAYERS.items():
        path = CACHE / f"{name}.geojson"
        if path.exists():
            print(f"{path.name} exists, skip")
            continue
        features = fetch_layer(layer_id)
        crs = {"type": "name", "properties": {"name": "urn:ogc:def:crs:EPSG::32164"}}
        path.write_text(json.dumps({"type": "FeatureCollection", "crs": crs, "features": features}))
        print(f"{name}: {len(features)} features")

    if args.skip_dem:
        return
    if args.bbox:
        minx, miny, maxx, maxy = args.bbox
    else:
        pipes = json.loads((CACHE / "pipes.geojson").read_text())["features"]
        coords = [c for f in pipes if f.get("geometry") for c in iter_coordinates(f["geometry"])]
        xs, ys = zip(*coords)
        minx, miny, maxx, maxy = min(xs), min(ys), max(xs), max(ys)
    buffer_feet = BUFFER_METERS / 0.3048006096
    to_lonlat = Transformer.from_crs(CRS, 4326, always_xy=True)
    west, south = to_lonlat.transform(minx - buffer_feet, miny - buffer_feet)
    east, north = to_lonlat.transform(maxx + buffer_feet, maxy + buffer_feet)
    bbox = f"{west:.6f},{south:.6f},{east:.6f},{north:.6f}"
    print("DEM bbox (lon/lat):", bbox)

    products = get_json(TNM, {
        "datasets": "Digital Elevation Model (DEM) 1 meter",
        "bbox": bbox,
        "max": 100,
        "outputFormat": "JSON",
    })
    items = [i for i in products.get("items", []) if i["downloadURL"].endswith(".tif")]
    total = sum(i.get("sizeInBytes") or 0 for i in items)
    for item in items:
        print(item["title"], item["downloadURL"], item.get("sizeInBytes"))
    print(f"{len(items)} tiles, {total / 1024**2:.0f} MB")
    if args.list_dem:
        return
    if (len(items) > MAX_TILES or total > MAX_BYTES) and not args.force:
        print("Over the limit. Re-run with --force to download.", file=sys.stderr)
        sys.exit(2)

    dem = CACHE / "dem"
    dem.mkdir(exist_ok=True)
    for item in items:
        url = item["downloadURL"]
        if not url.startswith("https://"):
            raise ValueError(f"unexpected URL {url}")
        target = dem / Path(urllib.parse.urlparse(url).path).name
        if target.exists() and target.stat().st_size == item.get("sizeInBytes"):
            continue
        print("download", target.name)
        urllib.request.urlretrieve(url, target)


if __name__ == "__main__":
    main()

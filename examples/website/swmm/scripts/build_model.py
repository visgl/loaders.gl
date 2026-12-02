"""Build an illustrative EPA SWMM model of part of the Sioux Falls, SD storm network.

Reads the Task 6b cache (.cache/siouxfalls/*.geojson and dem/*.tif), fetches
the design storm (NOAA Atlas 14 PFDS) and impervious cover (NLCD 2021) for
the chosen area, and writes .cache/siouxfalls/model/siouxfalls-2yr.inp (main
run), siouxfalls-10yr.inp (second scenario),
selection.json and invert-sources.json.

The model is illustrative. Some inverts are estimated. It is not the city's
design model. Do not use it for engineering decisions.

Downloaded files are untrusted data: this script only parses them.
"""
import argparse
import ast
import hashlib
import json
import math
import re
import sys
import urllib.parse
import urllib.request
from collections import Counter, defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio import features
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from shapely import MultiPoint, voronoi_polygons
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

# The scripts folder holds our own code only, so it is safe on the path.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_elevations import (  # noqa: E402
    CACHE,
    CRS,
    INVERT_RANGE,
    METERS_TO_US_FEET,
    GroundSampler,
    assign_ends,
    build_nodes,
    catchments,
    clean_id,
    load,
    open_tiles,
)

MODEL_DIR = CACHE / "model"
MODEL_NAME = "siouxfalls"
# One network, two storms: the 2-yr 6-hr storm is the main run and the
# 10-yr 6-hr storm is a second scenario. Files: siouxfalls-<n>yr.inp/.out/.rpt.
SCENARIOS = [{"name": "2yr", "returnPeriod": "2", "role": "main"},
             {"name": "10yr", "returnPeriod": "10", "role": "scenario"}]
ATTRIBUTION = "Stormwater data: City of Sioux Falls, CC BY 4.0"
VERTICAL_DATUM = "not stated, assumed NAVD88 (matches 3DEP within 0.2 ft median)"

# Binding rulings for Sioux Falls.
SINK = "002AL0001"
ESTIMATE_SLOPE = 0.005
MIN_COVER_FT = 3.0
FORCED_SLOPE = 0.001
UPHILL_TOLERANCE_FT = 0.1
DEFAULT_DIAMETER_FT = 1.0
ROUGHNESS = 0.013
DRAINAGE_BUFFER_FT = 250.0
DUMMY_LENGTH_FT = 10.0
INCHES_PER_FOOT = 12.0

# Design storm: NOAA Atlas 14 point precipitation frequency (PFDS).
PFDS_URL = (
    "https://hdsc.nws.noaa.gov/cgi-bin/new/cgi_readH5.py"
    "?lat={lat:.4f}&lon={lon:.4f}&type=pf&data=depth&units=english&series=pds"
)
PFDS_DURATIONS = ["5-min", "10-min", "15-min", "30-min", "60-min", "2-hr", "3-hr", "6-hr", "12-hr", "24-hr"]
PFDS_PERIODS = ["1", "2", "5", "10", "25", "50", "100", "200", "500", "1000"]
STORM_HOURS = 6
STEP_MINUTES = 5
SIM_HOURS = 8

# NRCS (SCS) type II 24-hour cumulative fraction (TR-55, 0.5 h steps).
SCS_TYPE_II = [
    (0.0, 0.000), (0.5, 0.005), (1.0, 0.011), (1.5, 0.016), (2.0, 0.022), (2.5, 0.028),
    (3.0, 0.035), (3.5, 0.041), (4.0, 0.048), (4.5, 0.056), (5.0, 0.063), (5.5, 0.071),
    (6.0, 0.080), (6.5, 0.089), (7.0, 0.098), (7.5, 0.109), (8.0, 0.120), (8.5, 0.133),
    (9.0, 0.147), (9.5, 0.163), (10.0, 0.181), (10.5, 0.204), (11.0, 0.235), (11.5, 0.283),
    (11.75, 0.357), (12.0, 0.663), (12.5, 0.735), (13.0, 0.772), (13.5, 0.799), (14.0, 0.820),
    (14.5, 0.838), (15.0, 0.854), (15.5, 0.868), (16.0, 0.880), (16.5, 0.891), (17.0, 0.902),
    (17.5, 0.912), (18.0, 0.921), (19.0, 0.938), (20.0, 0.952), (21.0, 0.965), (22.0, 0.977),
    (23.0, 0.989), (24.0, 1.000),
]

# NLCD impervious cover: the latest CONUS impervious coverage on the MRLC WCS.
NLCD_WCS = "https://www.mrlc.gov/geoserver/mrlc_download/wcs"
NLCD_COVERAGE = "mrlc_download__NLCD_2021_Impervious_L48"
NLCD_CRS = "EPSG:5070"


# ---------------------------------------------------------------- helpers


def number(value):
    """Return a float, or NaN for None."""
    return float("nan") if value is None else float(value)


def swmm_id(text):
    """Return an id without white space, for the .inp file."""
    return re.sub(r"\s+", "_", text)


def fetch(url, path):
    """Download a URL to a path unless it is already cached; return the path."""
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(url, headers={"User-Agent": "loaders.gl-swmm-example-builder"})
        with urllib.request.urlopen(request, timeout=300) as response:
            path.write_bytes(response.read())
    return path


def ground_grid(tiles, bounds, resolution):
    """Resample the DEM tiles to a grid in the layer CRS, US survey feet.

    Return (array, transform). Cells with no data are NaN. Preferred tiles
    win where tiles overlap.
    """
    minx, miny, maxx, maxy = bounds
    width = int(math.ceil((maxx - minx) / resolution))
    height = int(math.ceil((maxy - miny) / resolution))
    transform = from_origin(minx, maxy, resolution, resolution)
    grid = np.full((height, width), np.nan, dtype=np.float32)
    # open_tiles() lists the preferred project first, so write it last.
    for tile in reversed(tiles):
        part = np.full((height, width), np.nan, dtype=np.float32)
        reproject(
            source=rasterio.band(tile, 1),
            destination=part,
            src_nodata=tile.nodata,
            dst_transform=transform,
            dst_crs=f"EPSG:{CRS}",
            dst_nodata=np.nan,
            resampling=Resampling.bilinear,
        )
        ok = np.isfinite(part) & (part > -1000)
        grid[ok] = part[ok] * METERS_TO_US_FEET
    return grid, transform


def mask_of(geometry, shape_, transform):
    """Rasterize one polygon to a boolean mask."""
    return features.rasterize(
        [(mapping(geometry), 1)], out_shape=shape_, transform=transform, fill=0, dtype="uint8"
    ).astype(bool)


def plausible(value, ground):
    """True when a field is a measured invert: 0.5 to 30 ft below the ground."""
    return math.isfinite(value) and value != 0 and INVERT_RANGE[0] <= value - ground <= INVERT_RANGE[1]


# ---------------------------------------------------------------- network


class Network:
    """The pipes that drain to the sink, with their nodes and pipe ends."""

    def __init__(self, sink):
        """Select the sink's upstream tree and orient each pipe by its ids."""
        pipes = load("pipes")
        manholes, discharges, inlets = load("manholes"), load("discharges"), load("inlets")
        tree = catchments(pipes, [sink]).get(sink)
        if not tree:
            raise SystemExit(f"Sink {sink} has no upstream pipes.")
        self.pipes = [pipes[i] for i in tree]
        # Split outlets: a pipe that leaves a tree node toward another sink.
        # Keep the pipe and end it at a free boundary outfall BND_<pipe id>.
        # The rest of the other tree stays out.
        tree_set = set(tree)
        tree_nodes = {clean_id(f["properties"].get(key)) for f in self.pipes for key in ("UNITID", "UNITID2")}
        tree_nodes.discard(None)
        boundary = [
            f for i, f in enumerate(pipes)
            if i not in tree_set and clean_id(f["properties"].get("UNITID")) in tree_nodes
        ]
        self.boundary_outfalls = []
        node_xy = build_nodes([manholes, discharges, inlets])
        ends, reversed_flags, _ = assign_ends(self.pipes + boundary, node_xy)

        # Node kind and the manhole invert, by UNITID (first layer wins).
        self.kind, self.manhole_invert = {}, {}
        for kind, layer in (("manhole", manholes), ("inlet", inlets), ("discharge", discharges)):
            for f in layer:
                node = clean_id(f["properties"].get("UNITID"))
                if node and node not in self.kind:
                    self.kind[node] = kind
                    if kind == "manhole":
                        self.manhole_invert[node] = number(f["properties"].get("INVERTELEV"))

        self.edges = []
        end_points = defaultdict(list)
        raw_ids = {}
        self.orientation = Counter()
        boundary_ids = {id(f) for f in boundary}
        for f, (up_xy, down_xy), flipped in zip(self.pipes + boundary, ends, reversed_flags):
            props = f["properties"]
            up = clean_id(props.get("UNITID")) or f"U{props['OBJECTID']}"
            down = clean_id(props.get("UNITID2"))
            if id(f) in boundary_ids:
                down = f"BND_P{props['OBJECTID']}"
                self.boundary_outfalls.append(down)
                self.kind[down] = "boundary outfall"
                self.orientation["splitOutletToBoundary"] += 1
            else:
                # The tree comes from UNITID -> UNITID2, so every pipe has a downstream id.
                self.orientation["unitIds" if clean_id(props.get("UNITID")) else "downstreamIdOnly"] += 1
            coords = flatten(f["geometry"])
            if flipped:
                coords.reverse()
            edge = {
                "id": f"P{props['OBJECTID']}",
                "up": swmm_id(up),
                "down": swmm_id(down),
                "coords": coords,
                "length": shape(f["geometry"]).length,
                "upField": number(props.get("UPELEV")),
                "downField": number(props.get("DOWNELEV")),
                "props": props,
            }
            edge["shape"], edge["geom1"], edge["geom2"], edge["sizeNote"] = cross_section(props)
            self.edges.append(edge)
            raw_ids[edge["up"]], raw_ids[edge["down"]] = up, down
            end_points[edge["up"]].append(tuple(up_xy[:2]))
            end_points[edge["down"]].append(tuple(down_xy[:2]))
            self.kind.setdefault(up, "no node record" if clean_id(props.get("UNITID")) else "pipe end (no node id)")

        self.kind = {swmm_id(k): v for k, v in self.kind.items()}
        self.manhole_invert = {swmm_id(k): v for k, v in self.manhole_invert.items()}
        self.sink = swmm_id(sink)
        self.node_xy = {}
        self.coordinate_source = Counter()
        for node, points in end_points.items():
            raw = raw_ids.get(node)
            if raw in node_xy:
                self.node_xy[node] = tuple(node_xy[raw])
                self.coordinate_source["nodeLayer"] += 1
            else:
                self.node_xy[node] = tuple(np.mean(np.array(points), axis=0))
                self.coordinate_source["meanOfPipeEnds"] += 1
        self.self_loops = [e["id"] for e in self.edges if e["up"] == e["down"]]
        self.edges = [e for e in self.edges if e["up"] != e["down"]]
        self.nodes = sorted(self.node_xy)


def flatten(geometry):
    """Return the vertices of a LineString or MultiLineString as (x, y) tuples."""
    coords = geometry["coordinates"]
    if geometry["type"] == "MultiLineString":
        coords = [c for part in coords for c in part]
    return [tuple(c[:2]) for c in coords]


def cross_section(props):
    """Return (shape, geom1, geom2, note) from MAINSHAPE, DIAMETER and PIPESIZE2H.

    The size fields are inches (values 8 to 72 in the selected tree).
    Round and arch pipes become CIRCULAR with DIAMETER (the arch rise is not
    in the data). A box with a second size becomes RECT_CLOSED, height =
    DIAMETER and width = PIPESIZE2H. No size gives a 1.0 ft circle.
    """
    shape_name = (props.get("MAINSHAPE") or "").strip().lower()
    diameter = props.get("DIAMETER") or props.get("HEIGHT")
    second = props.get("PIPESIZE2H")
    if not diameter:
        return "CIRCULAR", DEFAULT_DIAMETER_FT, 0, "noSize"
    if shape_name == "box" and second:
        return "RECT_CLOSED", diameter / INCHES_PER_FOOT, second / INCHES_PER_FOOT, "box"
    note = "archAsCircle" if shape_name == "arch" else ("boxAsCircle" if shape_name == "box" else "round")
    return "CIRCULAR", diameter / INCHES_PER_FOOT, 0, note


def drainage_area(network):
    """Return the area within DRAINAGE_BUFFER_FT of the pipes."""
    return unary_union([shape(f["geometry"]) for f in network.pipes]).buffer(DRAINAGE_BUFFER_FT)


# ---------------------------------------------------------------- inverts


def set_inverts(network, ground, end_ground):
    """Set the invert of every pipe end.

    Measured: UPELEV/DOWNELEV when 0.5 to 30 ft below the DEM ground at the
    pipe end, else the manhole INVERTELEV under the same test. Measured
    inverts never change.

    Estimated (walk from the sink upstream):
    - A downstream end starts at the highest outlet invert of its node, so
      no incoming pipe lies below an outlet (no reverse step).
    - An upstream end is the downstream end + 0.5% slope, capped by 3 ft of
      cover over the crown and by the lowest measured incoming invert at its
      node.
    - Where the caps need a lower downstream end (cover, then the forced
      0.001 slope), the drop is carried downstream through estimated ends
      until it meets a measured invert or an outfall. If the drop cannot be
      carried, the pipe keeps the 0.001 slope and the cover is reduced.
    """
    out_edges, in_edges = defaultdict(list), defaultdict(list)
    for e in network.edges:
        out_edges[e["up"]].append(e)
        in_edges[e["down"]].append(e)
    stats, forced, reduced_cover = Counter(), [], []

    def measured(e, side):
        node = e[side]
        field = e[f"{side}Field"]
        if plausible(field, end_ground[(e["id"], side)]):
            stats[f"{side}EndFromPipeField"] += 1
            return field
        manhole = network.manhole_invert.get(node, float("nan"))
        if plausible(manhole, ground[node]):
            stats[f"{side}EndFromManholeInvert"] += 1
            return manhole
        if math.isfinite(field) and field != 0:
            stats[f"{side}EndFieldNotPlausible"] += 1
        return None

    for e in network.edges:
        e["upMeasured"], e["downMeasured"] = measured(e, "up"), measured(e, "down")
    measured_in = {
        n: min((e["downMeasured"] for e in in_edges[n] if e["downMeasured"] is not None), default=math.inf)
        for n in network.nodes
    }
    value = {}  # (pipe id, side) -> invert
    source = {}
    for e in network.edges:
        for side in ("up", "down"):
            if e[f"{side}Measured"] is not None:
                value[(e["id"], side)] = e[f"{side}Measured"]
                source[(e["id"], side)] = "measured"

    def outlet_level(node):
        """Highest set upstream invert of the outlets of a node (None if not set)."""
        levels = [value[(e["id"], "up")] for e in out_edges[node] if (e["id"], "up") in value]
        return max(levels) if levels else None

    def carry(node, level, changes):
        """Lower the outlets of a node to `level` and carry the drop downstream.

        Write the planned changes to `changes`. Return False when a measured
        invert would have to move.
        """
        for e in out_edges[node]:
            key_up, key_down = (e["id"], "up"), (e["id"], "down")
            up = changes.get(key_up, value.get(key_up))
            if up is None or up <= level:
                continue
            if source.get(key_up) == "measured":
                return False
            changes[key_up] = level
            down = changes.get(key_down, value.get(key_down))
            need = level - FORCED_SLOPE * e["length"]
            if down is None or down <= need:
                continue
            if source.get(key_down) == "measured":
                if down > level:  # would run uphill
                    return False
                continue  # flatter than 0.001 but not uphill: keep the measured end
            changes[key_down] = need
            if not carry(e["down"], need, changes):
                return False
        return True

    def lower_down_end(e, target):
        """Try to lower an estimated downstream end to `target`; return True on success."""
        changes = {(e["id"], "down"): target}
        if not carry(e["down"], target, changes):
            return False
        for key, new in changes.items():
            if key != (e["id"], "down") and new < value[key] - 1e-9:
                stats["endsLoweredByCarry"] += 1
        value.update(changes)
        return True

    def sink_invert(node):
        values = [e["downMeasured"] for e in in_edges[node] if e["downMeasured"] is not None]
        if values:
            return min(values)
        largest = max((e["geom1"] for e in in_edges[node]), default=DEFAULT_DIAMETER_FT)
        return ground[node] - MIN_COVER_FT - largest

    def process(node):
        for e in out_edges[node]:
            key_up, key_down = (e["id"], "up"), (e["id"], "down")
            length, d = e["length"], e["geom1"]
            cover_down = ground[e["down"]] - MIN_COVER_FT - d
            cover_up = ground[e["up"]] - MIN_COVER_FT - d
            if key_down not in value:
                start = outlet_level(e["down"])
                if start is None:
                    start = sink_invert(e["down"]) if not out_edges[e["down"]] else cover_down
                    if out_edges[e["down"]]:
                        stats["loopStarts"] += 1
                value[key_down], source[key_down] = start, "estimated"
                if start > cover_down:
                    if lower_down_end(e, cover_down):
                        stats["downstreamEndsLoweredForCover"] += 1
                    else:
                        stats["downstreamEndsKeptAtOutletLevel"] += 1
                        reduced_cover.append({"pipe": e["id"], "end": "downstream"})
            down = value[key_down]
            if key_up in value:  # measured
                if down - value[key_up] > UPHILL_TOLERANCE_FT:
                    if source[key_down] == "estimated" and lower_down_end(e, value[key_up] - FORCED_SLOPE * length):
                        forced.append({"pipe": e["id"], "rule": "uphill beyond 0.1 ft", "ends": "measured-estimated"})
                    else:
                        stats["uphillMeasuredPairsKept"] += 1
                continue
            up = min(down + ESTIMATE_SLOPE * length, cover_up, measured_in[node])
            if up > cover_up - 1e-9 and up == cover_up:
                stats["upstreamEndsCappedByCover"] += 1
            if up == measured_in[node] and measured_in[node] < down + ESTIMATE_SLOPE * length:
                stats["upstreamEndsCappedByMeasuredInflow"] += 1
            if up < down + FORCED_SLOPE * length:
                target = up - FORCED_SLOPE * length
                if source[key_down] == "estimated" and lower_down_end(e, target):
                    forced.append({"pipe": e["id"], "rule": "cap then minimum slope (carried downstream)"})
                else:
                    # The downstream end cannot move: keep the 0.001 slope and
                    # accept less cover, but never rise above a measured inflow.
                    up = min(down + FORCED_SLOPE * length, measured_in[node])
                    forced.append({"pipe": e["id"], "rule": "minimum slope, reduced cover"})
                    reduced_cover.append({"pipe": e["id"], "end": "upstream"})
            value[key_up], source[key_up] = up, "estimated"

    # Process nodes when all their outgoing pipes lead to processed nodes.
    pending = {n: len(out_edges[n]) for n in network.nodes}
    ready = deque(sorted(n for n in network.nodes if pending[n] == 0))
    done = set()
    while len(done) < len(network.nodes):
        if ready:
            node = ready.popleft()
            if node in done:
                continue
        else:
            node = next(n for n in network.nodes if n not in done)
            stats["loopBreaks"] += 1
        process(node)
        done.add(node)
        for e in in_edges[node]:
            pending[e["up"]] -= 1
            if pending[e["up"]] == 0:
                ready.append(e["up"])

    for e in network.edges:
        e.update(
            upInvert=value[(e["id"], "up")], downInvert=value[(e["id"], "down")],
            upSource=source[(e["id"], "up")], downSource=source[(e["id"], "down")],
        )
    sinks = [n for n in network.nodes if not out_edges[n]]
    return forced, stats, sinks, reduced_cover


def adverse_conduits(network):
    """List conduits whose downstream invert is above the upstream invert."""
    items = [
        {"pipe": e["id"], "riseFt": round(e["downInvert"] - e["upInvert"], 3), "ends": f"{e['upSource']}-{e['downSource']}"}
        for e in network.edges
        if e["downInvert"] - e["upInvert"] > 1e-6
    ]
    return {
        "count": len(items),
        "measuredPairs": sum(1 for i in items if i["ends"] == "measured-measured"),
        "beyondTolerance": sum(1 for i in items if i["riseFt"] > UPHILL_TOLERANCE_FT),
        "note": "estimated pipes run uphill only where a lower measured inflow upstream meets a higher measured outlet downstream",
        "items": items,
    }


def reverse_steps(network):
    """Count reverse steps: an incoming pipe end below an outlet invert at a node.

    Return {"measuredOnly": {...}, "involvesEstimate": {...}} with the count
    and the largest step in feet.
    """
    out_edges, in_edges = defaultdict(list), defaultdict(list)
    for e in network.edges:
        out_edges[e["up"]].append(e)
        in_edges[e["down"]].append(e)
    result = {"measuredOnly": [], "involvesEstimate": []}
    for node in network.nodes:
        for i in in_edges[node]:
            for o in out_edges[node]:
                step = o["upInvert"] - i["downInvert"]
                if step > 1e-6:
                    both = i["downSource"] == "measured" and o["upSource"] == "measured"
                    result["measuredOnly" if both else "involvesEstimate"].append(
                        {"node": node, "in": i["id"], "out": o["id"], "stepFt": round(step, 3)}
                    )
    return {
        kind: {"count": len(items), "largestFt": max((s["stepFt"] for s in items), default=0.0), "steps": items}
        for kind, items in result.items()
    }


# ---------------------------------------------------------------- rain and NLCD


def design_storm(lat, lon):
    """Return the NOAA Atlas 14 6-hr depths at a point from PFDS."""
    url = PFDS_URL.format(lat=lat, lon=lon)
    text = fetch(url, CACHE / "rain" / f"pfds-{lat:.4f}-{lon:.4f}.txt").read_text(errors="replace")
    values = dict(re.findall(r"^(\w+) = '([^']*)';", text, flags=re.MULTILINE))
    match = re.search(r"^quantiles = (\[.*?\]);", text, flags=re.MULTILINE)
    if values.get("result") != "values" or not match:
        raise SystemExit(f"PFDS returned no values for {lat}, {lon}: {text[:200]}")
    quantiles = ast.literal_eval(match.group(1))  # a literal list of strings, never executed
    row = quantiles[PFDS_DURATIONS.index("6-hr")]
    depths = {p: float(row[PFDS_PERIODS.index(p)]) for p in ("2", "10", "25", "100")}
    return {
        "centroidLatLon": [round(lat, 5), round(lon, 5)],
        "source": f"NOAA Atlas 14, Volume {values.get('volume')}, Version {values.get('version')} ({values.get('region')}), PFDS partial-duration series",
        "pfdsUrl": url,
        "sixHourDepthsIn": depths,
    }


def scs_6h_series(depth):
    """Return 5-minute intensities (in/hr) for a 6-h storm with the type II shape.

    The 6 h are the central hours 9-15 of the 24-h type II curve, scaled so
    that they hold the full depth.
    """
    hours, fractions = zip(*SCS_TYPE_II)
    start = 12 - STORM_HOURS / 2
    times = start + np.arange(0, STORM_HOURS * 60 + STEP_MINUTES, STEP_MINUTES) / 60
    cumulative = np.interp(times, hours, fractions)
    cumulative = (cumulative - cumulative[0]) / (cumulative[-1] - cumulative[0]) * depth
    return np.diff(cumulative) * 60 / STEP_MINUTES


def fetch_nlcd(bounds):
    """Fetch the NLCD impervious subset for the bounds (plus 300 m); return (path, url)."""
    to_albers = Transformer.from_crs(CRS, NLCD_CRS, always_xy=True)
    minx, miny, maxx, maxy = bounds
    xs, ys = to_albers.transform([minx, minx, maxx, maxx], [miny, maxy, miny, maxy])
    x0, x1 = math.floor((min(xs) - 300) / 30) * 30, math.ceil((max(xs) + 300) / 30) * 30
    y0, y1 = math.floor((min(ys) - 300) / 30) * 30, math.ceil((max(ys) + 300) / 30) * 30
    query = urllib.parse.urlencode([
        ("service", "WCS"), ("version", "2.0.1"), ("request", "GetCoverage"),
        ("coverageid", NLCD_COVERAGE), ("subset", f"X({x0},{x1})"), ("subset", f"Y({y0},{y1})"),
        ("format", "image/geotiff"),
    ])
    url = f"{NLCD_WCS}?{query}"
    path = fetch(url, CACHE / "nlcd" / f"impervious-2021-{x0}-{y0}-{x1}-{y1}.tif")
    with open(path, "rb") as file:
        if file.read(4) not in (b"II*\x00", b"MM\x00*"):
            raise SystemExit(f"NLCD answer is not a GeoTIFF: {path}")
    return path, url


def nlcd_grid(path, transform, shape_):
    """Resample NLCD impervious percent to the model grid (NaN for no data)."""
    grid = np.full(shape_, np.nan, dtype=np.float32)
    with rasterio.open(path) as src:
        reproject(
            source=rasterio.band(src, 1),
            destination=grid,
            src_nodata=src.nodata if src.nodata is not None else 127,
            dst_transform=transform,
            dst_crs=f"EPSG:{CRS}",
            dst_nodata=np.nan,
            resampling=Resampling.nearest,
        )
    grid[(grid < 0) | (grid > 100)] = np.nan
    return grid


# ---------------------------------------------------------------- model


def source_record(tiles):
    """Record the city layer files (fetch time and SHA-256) and the DEM tile names."""
    layers = {}
    for name in ("pipes", "manholes", "discharges", "inlets"):
        path = CACHE / f"{name}.geojson"
        layers[name] = {
            "fetched": datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc).isoformat(timespec="seconds"),
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        }
    return {"cityLayers": layers, "demTiles": [Path(t.name).name for t in tiles]}


def build():
    """Select the network, set the inverts and write the model."""
    network = Network(SINK)
    tiles = open_tiles(CACHE / "dem")
    sampler = GroundSampler(tiles)
    nodes = network.nodes
    values = sampler.sample([network.node_xy[n][0] for n in nodes], [network.node_xy[n][1] for n in nodes])
    ground = dict(zip(nodes, values))
    if any(not math.isfinite(v) for v in values):
        raise SystemExit("A node has no DEM ground.")
    end_keys, end_xy = [], []
    for e in network.edges:
        for side, xy in (("up", e["coords"][0]), ("down", e["coords"][-1])):
            end_keys.append((e["id"], side))
            end_xy.append(xy)
    end_ground = dict(zip(end_keys, sampler.sample([p[0] for p in end_xy], [p[1] for p in end_xy])))

    forced, invert_stats, sinks, reduced_cover = set_inverts(network, ground, end_ground)
    steps = reverse_steps(network)
    for kind, item in steps.items():
        print(f"reverse steps ({kind}): {item['count']}, largest {item['largestFt']} ft", flush=True)
    if steps["involvesEstimate"]["count"]:
        raise SystemExit("An estimated invert makes a reverse step at a node. Fix the invert rules.")
    edges = network.edges
    print(f"{len(edges)} pipes, {len(nodes)} nodes, sinks {sinks}", flush=True)

    # Node inverts: the lowest connected pipe end.
    node_ends = defaultdict(list)
    for e in edges:
        node_ends[e["up"]].append((e["upInvert"], e["upSource"], e["upInvert"] + e["geom1"]))
        node_ends[e["down"]].append((e["downInvert"], e["downSource"], e["downInvert"] + e["geom1"]))
    node_invert, node_source, node_depth, raised = {}, {}, {}, []
    for n in nodes:
        invert, source, _ = min(node_ends[n])
        node_invert[n], node_source[n] = invert, source
        top = max(c for _, _, c in node_ends[n])
        depth = ground[n] - invert
        if depth < top - invert:
            raised.append(n)
            depth = top - invert
        node_depth[n] = depth

    # SWMM allows one link per outfall.
    sink = network.sink
    sink_links = [e for e in edges if e["down"] == sink]
    dummy = None
    outfall_id = sink
    if len(sink_links) > 1:
        outfall_id = f"{sink}_OUT"
        dummy = {"id": f"{sink}_DROP", "diameter": max(e["geom1"] for e in sink_links)}

    # Area, relief, storm and impervious cover.
    area = drainage_area(network)
    grid, transform = ground_grid(tiles, area.bounds, 5.0)
    area_values = grid[mask_of(area, grid.shape, transform) & np.isfinite(grid)]
    relief = float(area_values.max() - area_values.min())
    lon, lat = Transformer.from_crs(CRS, "EPSG:4326", always_xy=True).transform(area.centroid.x, area.centroid.y)
    storm = design_storm(lat, lon)
    nlcd_path, nlcd_url = fetch_nlcd(area.bounds)
    impervious = nlcd_grid(nlcd_path, transform, grid.shape)
    gy, gx = np.gradient(grid, 5.0)
    slope_grid = np.hypot(gx, gy) * 100

    # Subcatchments: Voronoi cells of the inlet nodes, clipped to the drainage area.
    inlets = [n for n in nodes if network.kind.get(n) == "inlet"]
    if not inlets:
        raise SystemExit("The network has no inlet nodes.")
    cells = voronoi_polygons(MultiPoint([network.node_xy[n] for n in inlets]), extend_to=area.buffer(1000), ordered=True)
    subcatchments = []
    for n, cell in zip(inlets, cells.geoms):
        poly = cell.intersection(area)
        if poly.is_empty:
            continue
        # The area keeps every part; the drawn polygon is the largest part.
        outline = poly if poly.geom_type == "Polygon" else max(poly.geoms, key=lambda g: g.area)
        m = mask_of(poly, grid.shape, transform)
        imp = impervious[m & np.isfinite(impervious)]
        slp = slope_grid[m & np.isfinite(slope_grid)]
        subcatchments.append({
            "id": f"S_{n}",
            "outlet": n,
            "areaAc": poly.area / 43560,
            "impervious": float(imp.mean()) if imp.size else 0.0,
            "width": math.sqrt(poly.area),
            "slope": max(float(slp.mean()) if slp.size else 0.5, 0.1),
            "polygon": list(outline.exterior.coords),
        })

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    scenarios = []
    for scenario in SCENARIOS:
        period = scenario["returnPeriod"]
        depth = storm["sixHourDepthsIn"][period]
        intensities = scs_6h_series(depth)
        stem = f"{MODEL_NAME}-{scenario['name']}"
        write_inp(MODEL_DIR / f"{stem}.inp", network, node_invert, node_depth, node_source,
                  outfall_id, dummy, subcatchments, intensities, period, depth)
        scenarios.append({**scenario, "files": {ext: f"{stem}.{ext}" for ext in ("inp", "out", "rpt")},
                          "depthIn": depth, "peakIntensityInPerHr": round(float(intensities.max()), 3)})
    (MODEL_DIR / "invert-sources.json").write_text(json.dumps({
        "nodes": node_source,
        "conduits": {e["id"]: {"upstream": e["upSource"], "downstream": e["downSource"]} for e in edges},
    }, indent=1))

    selection = {
        "note": "Illustrative model. Some inverts are estimated. Not the city's design model.",
        "attribution": ATTRIBUTION,
        "crs": f"EPSG:{CRS} (US survey feet)",
        "verticalDatum": VERTICAL_DATUM,
        "terminal": {"id": sink, "type": "discharge (sink)", "outfallNode": outfall_id,
                     "links": [e["id"] for e in sink_links],
                     "dummyConduit": dummy and dummy["id"]},
        "pipeCount": len(edges),
        "nodeCount": len(nodes),
        "reliefFt": round(relief, 2),
        "invertSource": {
            "pipeEnds": dict(Counter([e["upSource"] for e in edges] + [e["downSource"] for e in edges])),
            "nodes": dict(Counter(node_source.values())),
        },
        "invertRules": dict(invert_stats),
        "orientation": dict(network.orientation),
        "nodeCoordinates": dict(network.coordinate_source),
        "nodeKinds": dict(Counter(network.kind.get(n, "unknown") for n in nodes)),
        "junctionsWithoutOutflow": [n for n in sinks if n != sink and n not in network.boundary_outfalls],
        "boundaryOutfalls": {
            "count": len(network.boundary_outfalls),
            "note": "split outlets: pipes that leave a tree node toward another sink end at a free outfall",
            "conduits": [e["id"] for e in edges if e["down"] in network.boundary_outfalls],
        },
        "selfLoopsDropped": network.self_loops,
        "reverseSteps": steps,
        "adverseConduits": adverse_conduits(network),
        "reducedCover": reduced_cover,
        "forcedSlopeCount": len(forced),
        "forcedSlopePipes": forced,
        "nodesWithRimRaisedToCrown": raised,
        "crossSections": dict(Counter(e["sizeNote"] for e in edges)),
        "pipesWithoutSize": [e["id"] for e in edges if e["sizeNote"] == "noSize"],
        "subcatchments": {
            "count": len(subcatchments),
            "areaAc": round(sum(s["areaAc"] for s in subcatchments), 2),
            "meanImperviousPercent": round(float(np.mean([s["impervious"] for s in subcatchments])), 1),
        },
        "storm": {**storm, "durationHours": STORM_HOURS,
                  "distribution": "SCS type II, central 6 h (hours 9-15) rescaled, 5-minute steps"},
        "scenarios": scenarios,
        "inputs": source_record(tiles),
        "nlcd": {"coverage": NLCD_COVERAGE, "url": nlcd_url, "file": str(nlcd_path.relative_to(CACHE))},
    }
    (MODEL_DIR / "selection.json").write_text(json.dumps(selection, indent=2))
    skip = ("forcedSlopePipes", "nodesWithRimRaisedToCrown", "pipesWithoutSize", "reverseSteps", "reducedCover", "adverseConduits")
    print(json.dumps({k: v for k, v in selection.items() if k not in skip}, indent=2))


def fmt(value, digits=3):
    """Format a number for the .inp file."""
    return f"{value:.{digits}f}"


def write_inp(path, network, node_invert, node_depth, node_source, outfall_id, dummy,
              subcatchments, intensities, period, depth):
    """Write the SWMM 5 input file."""
    sink = network.sink
    nodes, edges = network.nodes, network.edges
    lines = []
    add = lines.append
    add("[TITLE]")
    add(f"Illustrative model of part of the Sioux Falls, SD storm network ({period}-yr 6-hr storm, {depth} in)")
    add(f"Not the city's design model. Some inverts are estimated. {ATTRIBUTION}")
    add("")
    add("[OPTIONS]")
    options = [
        ("FLOW_UNITS", "CFS"), ("INFILTRATION", "HORTON"), ("FLOW_ROUTING", "DYNWAVE"),
        ("LINK_OFFSETS", "DEPTH"), ("MIN_SLOPE", "0"), ("ALLOW_PONDING", "NO"),
        ("SKIP_STEADY_STATE", "NO"), ("START_DATE", "01/01/2026"), ("START_TIME", "00:00:00"),
        ("REPORT_START_DATE", "01/01/2026"), ("REPORT_START_TIME", "00:00:00"),
        ("END_DATE", "01/01/2026"), ("END_TIME", f"{SIM_HOURS:02d}:00:00"),
        ("SWEEP_START", "01/01"), ("SWEEP_END", "12/31"), ("DRY_DAYS", "0"),
        ("REPORT_STEP", "00:05:00"), ("WET_STEP", "00:01:00"), ("DRY_STEP", "00:05:00"),
        ("ROUTING_STEP", "0:00:05"), ("RULE_STEP", "00:00:00"), ("INERTIAL_DAMPING", "PARTIAL"),
        ("NORMAL_FLOW_LIMITED", "BOTH"), ("FORCE_MAIN_EQUATION", "H-W"), ("VARIABLE_STEP", "0.75"),
        ("LENGTHENING_STEP", "0"), ("MIN_SURFAREA", "12.566"), ("MAX_TRIALS", "8"),
        ("HEAD_TOLERANCE", "0.005"), ("SYS_FLOW_TOL", "5"), ("LAT_FLOW_TOL", "5"),
        ("MINIMUM_STEP", "0.5"), ("THREADS", "1"),
    ]
    for key, value in options:
        add(f"{key:<20} {value}")
    add("")
    add("[RAINGAGES]")
    add(f"RG1 INTENSITY 0:{STEP_MINUTES:02d} 1.0 TIMESERIES DESIGN_STORM")
    add("")
    add("[SUBCATCHMENTS]")
    for s in subcatchments:
        add(f"{s['id']} RG1 {s['outlet']} {fmt(s['areaAc'], 4)} {fmt(s['impervious'], 1)} "
            f"{fmt(s['width'], 1)} {fmt(s['slope'], 2)} 0")
    add("")
    add("[SUBAREAS]")
    for s in subcatchments:
        add(f"{s['id']} 0.015 0.24 0.06 0.3 25 OUTLET")
    add("")
    add("[INFILTRATION]")
    for s in subcatchments:
        add(f"{s['id']} 3.0 0.5 4 7 0")
    add("")
    add("[JUNCTIONS]")
    boundary = set(network.boundary_outfalls)
    for n in nodes:
        if n != outfall_id and n not in boundary:
            add(f"{n} {fmt(node_invert[n])} {fmt(node_depth[n])} 0 0 0")
    add("")
    add("[OUTFALLS]")
    if dummy:
        add(f"{outfall_id} {fmt(node_invert[sink] - FORCED_SLOPE * DUMMY_LENGTH_FT)} FREE NO")
    else:
        add(f"{sink} {fmt(node_invert[sink])} FREE NO")
    for n in network.boundary_outfalls:  # split outlets toward other sinks
        add(f"{n} {fmt(node_invert[n])} FREE NO")
    add("")
    add("[CONDUITS]")
    for e in edges:
        add(f"{e['id']} {e['up']} {e['down']} {fmt(e['length'], 2)} {ROUGHNESS} "
            f"{fmt(e['upInvert'] - node_invert[e['up']])} {fmt(e['downInvert'] - node_invert[e['down']])} 0 0")
    if dummy:
        add(f"{dummy['id']} {sink} {outfall_id} {DUMMY_LENGTH_FT} {ROUGHNESS} 0 0 0 0")
    add("")
    add("[XSECTIONS]")
    for e in edges:
        add(f"{e['id']} {e['shape']} {fmt(e['geom1'])} {fmt(e['geom2'])} 0 0 1")
    if dummy:
        add(f"{dummy['id']} CIRCULAR {fmt(dummy['diameter'])} 0 0 0 1")
    add("")
    add("[TIMESERIES]")
    for i, value in enumerate(intensities):
        minutes = i * STEP_MINUTES
        add(f"DESIGN_STORM {minutes // 60}:{minutes % 60:02d} {fmt(float(value), 4)}")
    end = len(intensities) * STEP_MINUTES
    add(f"DESIGN_STORM {end // 60}:{end % 60:02d} 0")
    add("")
    add("[REPORT]")
    for line in ("INPUT NO", "CONTROLS NO", "SUBCATCHMENTS ALL", "NODES ALL", "LINKS ALL"):
        add(line)
    add("")
    add("[TAGS]")
    for n in nodes:
        add(f"Node {n} invert-{node_source[n]}")
    for e in edges:
        add(f"Link {e['id']} invert-{e['upSource']}-{e['downSource']}")
    add("")
    add("[MAP]")
    xs = [network.node_xy[n][0] for n in nodes]
    ys = [network.node_xy[n][1] for n in nodes]
    add(f"DIMENSIONS {fmt(min(xs), 2)} {fmt(min(ys), 2)} {fmt(max(xs), 2)} {fmt(max(ys), 2)}")
    add("UNITS Feet")
    add("")
    add("[COORDINATES]")
    for n in nodes:
        x, y = network.node_xy[n]
        add(f"{n} {fmt(x, 2)} {fmt(y, 2)}")
    if dummy:
        x, y = network.node_xy[sink]
        add(f"{outfall_id} {fmt(x + DUMMY_LENGTH_FT, 2)} {fmt(y, 2)}")
    add("")
    add("[VERTICES]")
    for e in edges:
        for x, y in e["coords"][1:-1]:
            add(f"{e['id']} {fmt(x, 2)} {fmt(y, 2)}")
    add("")
    add("[Polygons]")
    for s in subcatchments:
        for x, y in s["polygon"]:
            add(f"{s['id']} {fmt(x, 2)} {fmt(y, 2)}")
    add("")
    path.write_text("\n".join(lines) + "\n")


def main():
    """Build the network once and write one model per storm scenario."""
    argparse.ArgumentParser(description=__doc__.splitlines()[0]).parse_args()
    build()


if __name__ == "__main__":
    main()

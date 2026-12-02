"""Compare Sioux Falls stormwater elevation fields with the 3DEP 1 m ground surface.

Reads .cache/siouxfalls/*.geojson and .cache/siouxfalls/dem/*.tif and writes
.cache/siouxfalls/elevation-check.json. Input files are untrusted data: they
are only parsed, never executed.

All differences are "field minus DEM ground" in US survey feet. A value of 0
in a pipe or manhole elevation field is a fill value, not a measurement.
"""
import argparse
import json
from collections import defaultdict
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from scipy.spatial import cKDTree

CACHE = Path(__file__).resolve().parent / ".cache" / "siouxfalls"
CRS = 32164
METERS_TO_US_FEET = 3937 / 1200  # 1 ft_US = 1200/3937 m
PREFERRED_PROJECT = "SD_EasternSD_2020_B20"
BLANK_IDS = {"", "private", "none", "null"}
SAME_NODE_FEET = 5.0
MAX_MANHOLE_DISTANCE_FEET = 10.0
INVERT_RANGE = (-30.0, -0.5)  # a plausible measured invert, field minus ground
CATCHMENT_PIPES = (200, 2000)
MEASURED_FRACTION = 0.70


def load(name):
    """Return the features of one layer that have a geometry."""
    data = json.loads((CACHE / f"{name}.geojson").read_text())
    return [f for f in data["features"] if f.get("geometry")]


def open_tiles(dem_dir):
    """Open all DEM tiles, preferred project first."""
    paths = sorted(dem_dir.glob("*.tif"), key=lambda p: (PREFERRED_PROJECT not in p.name, p.name))
    tiles = [rasterio.open(p) for p in paths]
    if not tiles:
        raise SystemExit(f"No DEM tiles in {dem_dir}. Run fetch_sources.py first.")
    return tiles


class GroundSampler:
    """Sample DEM ground height in US survey feet at EPSG:32164 coordinates."""

    def __init__(self, tiles):
        """Prepare one coordinate transformer per tile CRS."""
        self.tiles = tiles
        self.transformers = {id(t): Transformer.from_crs(CRS, t.crs, always_xy=True) for t in tiles}

    def sample(self, xs, ys):
        """Return ground height in feet, NaN where no tile has valid data."""
        xs = np.asarray(xs, dtype=float)
        ys = np.asarray(ys, dtype=float)
        result = np.full(len(xs), np.nan)
        for tile in self.tiles:
            todo = np.where(np.isnan(result))[0]
            if todo.size == 0:
                break
            tx, ty = self.transformers[id(tile)].transform(xs[todo], ys[todo])
            tx, ty = np.asarray(tx), np.asarray(ty)
            left, bottom, right, top = tile.bounds
            inside = (tx >= left) & (tx < right) & (ty > bottom) & (ty <= top)
            idx = todo[inside]
            if idx.size == 0:
                continue
            values = np.array(
                [float(np.ma.filled(v[0].astype(float), np.nan)) for v in tile.sample(zip(tx[inside], ty[inside]), masked=True)],
                dtype=float,
            )
            bad = ~np.isfinite(values) | (values < -1000)
            if tile.nodata is not None:
                bad |= values == tile.nodata
            ok = ~bad
            result[idx[ok]] = values[ok] * METERS_TO_US_FEET
        return result


def stats(values):
    """Return count, median, 5/95 percentiles and the count within 1 ft."""
    values = np.asarray(values, dtype=float)
    values = values[np.isfinite(values)]
    if len(values) == 0:
        return {"count": 0, "median": None, "p5": None, "p95": None, "within1ft": 0}
    p5, median, p95 = np.percentile(values, [5, 50, 95])
    return {
        "count": int(len(values)),
        "median": round(float(median), 3),
        "p5": round(float(p5), 3),
        "p95": round(float(p95), 3),
        "within1ft": int(np.sum(np.abs(values) <= 1)),
    }


def prop(features, field):
    """Return a property as a float array, NaN for null."""
    return np.array([np.nan if f["properties"].get(field) is None else f["properties"][field] for f in features], dtype=float)


def fill_counts(values):
    """Return counts of null, zero and measured (non-zero) values."""
    return {
        "null": int(np.sum(np.isnan(values))),
        "zero": int(np.sum(values == 0)),
        "measured": int(np.sum(np.isfinite(values) & (values != 0))),
        "total": int(len(values)),
    }


def measured_only(values):
    """Return values with NaN where the field is null or the 0 fill."""
    out = values.copy()
    out[out == 0] = np.nan
    return out


def end_coordinates(geometry):
    """Return (first, last) coordinate of a LineString or MultiLineString."""
    coords = geometry["coordinates"]
    if geometry["type"] == "MultiLineString":
        return coords[0][0][:2], coords[-1][-1][:2]
    return coords[0][:2], coords[-1][:2]


def clean_id(value):
    """Return a node id string, or None for blank and placeholder ids."""
    text = str(value).strip() if value is not None else ""
    return None if text.lower() in BLANK_IDS else text


def build_nodes(layers):
    """Map node id to its coordinate when all entries lie within 5 ft."""
    entries = defaultdict(list)
    for features in layers:
        for f in features:
            node_id = clean_id(f["properties"].get("UNITID"))
            if node_id:
                entries[node_id].append(f["geometry"]["coordinates"][:2])
    nodes = {}
    for node_id, coords in entries.items():
        arr = np.array(coords)
        if np.all(np.abs(arr - arr[0]).max(axis=1) <= SAME_NODE_FEET):
            nodes[node_id] = tuple(arr[0])
    return nodes


def assign_ends(pipes, nodes):
    """Pick the upstream and downstream end of each pipe from its own fields.

    UNITID is the upstream node id and UNITID2 the downstream node id. When
    both nodes have a coordinate, the pipe end nearer to the upstream node is
    the upstream end. Return the ends, a "geometryReversed" flag per pipe
    (first vertex is the downstream end) and a "byIds" flag.
    """
    ends, reversed_flags, by_ids = [], [], []
    for f in pipes:
        first, last = end_coordinates(f["geometry"])
        up_id, down_id = clean_id(f["properties"].get("UNITID")), clean_id(f["properties"].get("UNITID2"))
        up_xy, down_xy = nodes.get(up_id), nodes.get(down_id)
        flipped, known = False, False
        if up_xy is not None or down_xy is not None:
            def d2(a, b):
                return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
            cost_keep = (d2(first, up_xy) if up_xy else 0) + (d2(last, down_xy) if down_xy else 0)
            cost_flip = (d2(last, up_xy) if up_xy else 0) + (d2(first, down_xy) if down_xy else 0)
            known = True
            flipped = cost_flip < cost_keep
        ends.append((last, first) if flipped else (first, last))
        reversed_flags.append(flipped)
        by_ids.append(known)
    return ends, np.array(reversed_flags), np.array(by_ids)


def catchments(pipes, discharge_ids):
    """Return upstream catchments of sink discharge nodes.

    A sink is a discharge node that has an incoming pipe and no outgoing pipe.
    The catchment is every pipe that reaches the sink by following pipes
    upstream (a pipe's UNITID is its upstream node, UNITID2 its downstream).
    """
    into = defaultdict(list)
    outgoing = set()
    for index, f in enumerate(pipes):
        up, down = clean_id(f["properties"].get("UNITID")), clean_id(f["properties"].get("UNITID2"))
        if down:
            into[down].append(index)
        if up:
            outgoing.add(up)
    result = {}
    for sink in discharge_ids:
        if sink in outgoing or sink not in into:
            continue
        seen_nodes, seen_pipes, stack = {sink}, set(), [sink]
        while stack:
            node = stack.pop()
            for index in into.get(node, []):
                if index in seen_pipes:
                    continue
                seen_pipes.add(index)
                up = clean_id(pipes[index]["properties"].get("UNITID"))
                if up and up not in seen_nodes:
                    seen_nodes.add(up)
                    stack.append(up)
        result[sink] = sorted(seen_pipes)
    return result


def connected_component_sizes(pipes):
    """Return the pipe count of each weakly connected component."""
    parent = {}

    def find(x):
        while parent.setdefault(x, x) != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for f in pipes:
        up, down = clean_id(f["properties"].get("UNITID")), clean_id(f["properties"].get("UNITID2"))
        if up and down:
            parent[find(up)] = find(down)
    sizes = defaultdict(int)
    for f in pipes:
        up, down = clean_id(f["properties"].get("UNITID")), clean_id(f["properties"].get("UNITID2"))
        if up and down:
            sizes[find(up)] += 1
    return sorted(sizes.values(), reverse=True)


def pipe_field_verdict(field_stats, rim_median):
    """Verdict for a pipe elevation field using the Task 6 rule."""
    median = field_stats["median"]
    if median is None:
        return "mixed", "no values"
    if abs(median) < 1:
        return "ground", "median within 1 ft of ground"
    if -20 <= median <= -2 and (rim_median is None or median < rim_median):
        if rim_median is not None and abs(rim_median) < 1 and -15 <= median <= -3:
            return "invert", "median -3 to -15 ft below ground and below the rim field (rim field is at ground)"
        return "invert", "median -2 to -20 ft below ground and below the rim field"
    return "mixed", "no rule matched"


def point_field_verdict(name, field_stats):
    """Verdict for a manhole elevation field."""
    median = field_stats["median"]
    if median is None:
        return "mixed", "no values"
    if abs(median) < 1:
        return ("rim", "median within 1 ft of ground (a rim is at ground)") if name in ("RIMELEV", "HIGHELEV") else ("ground", "median within 1 ft of ground")
    if -20 <= median <= -2:
        return "invert", "median -2 to -20 ft below ground"
    return "mixed", "no rule matched"


def main():
    """Run the check."""
    parser = argparse.ArgumentParser()
    parser.add_argument("--bbox", type=float, nargs=4, metavar=("MINX", "MINY", "MAXX", "MAXY"),
                        help="restrict the check to pipes and manholes inside a sample area (EPSG:32164 feet)")
    parser.add_argument("--out", default="elevation-check.json")
    args = parser.parse_args()

    pipes, manholes = load("pipes"), load("manholes")
    discharges, inlets = load("discharges"), load("inlets")
    if args.bbox:
        minx, miny, maxx, maxy = args.bbox

        def inside(xy):
            return minx <= xy[0] <= maxx and miny <= xy[1] <= maxy

        pipes = [f for f in pipes if all(inside(c) for c in end_coordinates(f["geometry"]))]
        manholes = [f for f in manholes if inside(f["geometry"]["coordinates"])]
    sampler = GroundSampler(open_tiles(CACHE / "dem"))
    nodes = build_nodes([manholes, discharges, inlets])

    # Manhole fields.
    mx = [f["geometry"]["coordinates"][0] for f in manholes]
    my = [f["geometry"]["coordinates"][1] for f in manholes]
    mh_ground = sampler.sample(mx, my)
    invert_depth = prop(manholes, "INVERT")
    rim, invert_elev, high = prop(manholes, "RIMELEV"), prop(manholes, "INVERTELEV"), prop(manholes, "HIGHELEV")
    mh_fields = {}
    for name, values in (("RIMELEV", rim), ("INVERTELEV", invert_elev), ("HIGHELEV", high)):
        mh_fields[name] = {**stats((measured_only(values) - mh_ground)), "fill": fill_counts(values)}
    # INVERT is a depth below the rim in feet, not an elevation. Convert it to an elevation first.
    depth_elev = mh_ground - measured_only(invert_depth)
    mh_fields["INVERT"] = {
        **stats(depth_elev - mh_ground),
        "fill": fill_counts(invert_depth),
        "note": "INVERT is a depth (ft below the rim), so the compared value is ground - INVERT. Raw INVERT median: "
        f"{round(float(np.nanmedian(measured_only(invert_depth))), 3)} ft.",
    }
    both = np.isfinite(rim) & np.isfinite(invert_elev) & (rim != 0) & (invert_elev != 0)
    mh_consistency = {
        "RIMELEV_minus_INVERTELEV_vs_INVERT_depth": stats((rim - invert_elev - invert_depth)[both & np.isfinite(measured_only(invert_depth))]),
        "ground_minus_INVERT_minus_INVERTELEV": stats((mh_ground - invert_depth - invert_elev)[np.isfinite(measured_only(invert_depth)) & np.isfinite(measured_only(invert_elev))]),
    }

    # Pipe ends.
    ends, geometry_reversed, by_ids = assign_ends(pipes, nodes)
    up_xy, down_xy = [e[0] for e in ends], [e[1] for e in ends]
    up_ground = sampler.sample([c[0] for c in up_xy], [c[1] for c in up_xy])
    down_ground = sampler.sample([c[0] for c in down_xy], [c[1] for c in down_xy])
    up_elev, down_elev = prop(pipes, "UPELEV"), prop(pipes, "DOWNELEV")
    up_depth, down_depth = prop(pipes, "UPSDPTH"), prop(pipes, "DWNDPTH")
    slope, length = prop(pipes, "SLOPE"), prop(pipes, "SHAPE.STLength()")
    up_m, down_m = measured_only(up_elev), measured_only(down_elev)
    up_diff, down_diff = up_m - up_ground, down_m - down_ground
    pipe_fields = {
        "UPELEV": {**stats(up_diff), "fill": fill_counts(up_elev)},
        "DOWNELEV": {**stats(down_diff), "fill": fill_counts(down_elev)},
    }
    rim_median = mh_fields["RIMELEV"]["median"]
    verdicts = {}
    for name in ("UPELEV", "DOWNELEV"):
        verdicts[name] = dict(zip(("verdict", "reason"), pipe_field_verdict(pipe_fields[name], rim_median)))
    for name in ("RIMELEV", "INVERTELEV", "HIGHELEV", "INVERT"):
        verdicts[name] = dict(zip(("verdict", "reason"), point_field_verdict(name, mh_fields[name])))

    # Direction. Both ends measured: compare the fields with the geometry.
    both_measured = np.isfinite(up_m) & np.isfinite(down_m)
    falls = both_measured & (up_m > down_m)
    rises = both_measured & (up_m < down_m)
    direction = {
        "pipesWithBothEndsMeasured": int(both_measured.sum()),
        "fieldsFallUpToDown": int(falls.sum()),
        "fieldsRiseUpToDown": int(rises.sum()),
        "fieldsEqual": int((both_measured & (up_m == down_m)).sum()),
        "endsAssignedFromNodeIds": int(by_ids.sum()),
        "geometryFirstVertexIsDownstreamEnd": int(geometry_reversed.sum()),
        "geometryRunsAgainstFall": int((falls & geometry_reversed).sum() + (rises & ~geometry_reversed & by_ids).sum()),
        "note": "geometryRunsAgainstFall counts measured pipes whose first-to-last vertex order runs from the "
        "lower to the higher end (UNITID is the upstream node, UNITID2 the downstream node).",
    }

    # Consistency checks.
    up_depth_m, down_depth_m = measured_only(up_depth), measured_only(down_depth)
    implied_slope = (up_m - down_m) / length * 100
    slope_ok = np.isfinite(slope) & np.isfinite(implied_slope)
    consistency = {
        "UPELEV_minus_(ground_minus_UPSDPTH)": stats(up_m - (up_ground - up_depth_m)),
        "DOWNELEV_minus_(ground_minus_DWNDPTH)": stats(down_m - (down_ground - down_depth_m)),
        "SLOPE_minus_((UPELEV-DOWNELEV)/length*100)_percent_points": {
            **stats((slope - implied_slope)[slope_ok]),
            "within0.1": int(np.sum(np.abs((slope - implied_slope)[slope_ok]) <= 0.1)),
        },
        "SLOPE_field_values": int(np.sum(np.isfinite(slope) & (slope != 0))),
        "manholeFields": mh_consistency,
    }
    mh_xy = np.array([f["geometry"]["coordinates"][:2] for f in manholes])
    tree = cKDTree(mh_xy)
    mh_invert_elev_best = np.where(np.isfinite(measured_only(invert_elev)), invert_elev, mh_ground - measured_only(invert_depth))
    for label, coords, values in (("up", up_xy, up_m), ("down", down_xy, down_m)):
        dist, idx = tree.query(np.array(coords))
        near = dist <= MAX_MANHOLE_DISTANCE_FEET
        target = np.where(near, mh_invert_elev_best[np.minimum(idx, len(mh_xy) - 1)], np.nan)
        target_ie = np.where(near, measured_only(invert_elev)[np.minimum(idx, len(mh_xy) - 1)], np.nan)
        consistency[f"{label}stream_pipe_end_minus_nearest_manhole_invert_(INVERTELEV_else_ground-INVERT)"] = {
            **stats(values - target),
            "pipeEndsNearAManholeWithin10ft": int(near.sum()),
        }
        consistency[f"{label}stream_pipe_end_minus_nearest_manhole_INVERTELEV"] = stats(values - target_ie)

    # Usable measured inverts.
    up_plausible = (up_diff >= INVERT_RANGE[0]) & (up_diff <= INVERT_RANGE[1])
    down_plausible = (down_diff >= INVERT_RANGE[0]) & (down_diff <= INVERT_RANGE[1])
    usable = {
        "pipes": len(pipes),
        "bothEndsNonZero": int(both_measured.sum()),
        "bothEndsPlausibleInvert": int((up_plausible & down_plausible).sum()),
        "plausibleInvertRangeFtBelowGround": list(INVERT_RANGE),
        "fractionBothEndsNonZero": round(float(both_measured.mean()), 4),
        "fractionBothEndsPlausibleInvert": round(float((up_plausible & down_plausible).mean()), 4),
        "endsPlausibleInvert": int(up_plausible.sum() + down_plausible.sum()),
        "fractionEndsPlausibleInvert": round(float((up_plausible.sum() + down_plausible.sum()) / (2 * len(pipes))), 4),
    }

    # Sub-networks: the upstream catchment of each sink discharge.
    discharge_ids = {clean_id(f["properties"].get("UNITID")) for f in discharges} - {None}
    groups = catchments(pipes, discharge_ids)
    candidates = []
    for sink, members in groups.items():
        if not CATCHMENT_PIPES[0] <= len(members) <= CATCHMENT_PIPES[1]:
            continue
        ends_ok = int(up_plausible[members].sum() + down_plausible[members].sum())
        fraction = ends_ok / (2 * len(members))
        elevs = np.concatenate([up_m[members][up_plausible[members]], down_m[members][down_plausible[members]]])
        sink_xy = nodes.get(sink)
        candidates.append({
            "sinkUNITID": sink,
            "sinkXY_EPSG32164": [round(sink_xy[0], 1), round(sink_xy[1], 1)] if sink_xy else None,
            "pipes": len(members),
            "pipeEndsMeasured": ends_ok,
            "measuredFraction": round(fraction, 4),
            "measuredInvertReliefFt": round(float(elevs.max() - elevs.min()), 2) if len(elevs) > 10 else None,
            "lengthFt": round(float(np.nansum(length[members])), 0),
        })
    qualified = sorted((c for c in candidates if c["measuredFraction"] >= MEASURED_FRACTION), key=lambda c: -c["pipes"])
    large = sorted(
        (
            {
                "sinkUNITID": sink,
                "pipes": len(members),
                "measuredFraction": round(float((up_plausible[members].sum() + down_plausible[members].sum()) / (2 * len(members))), 4),
            }
            for sink, members in groups.items()
            if len(members) > CATCHMENT_PIPES[1]
        ),
        key=lambda c: -c["pipes"],
    )
    near_miss = sorted(candidates, key=lambda c: -c["measuredFraction"])[:5]
    component_sizes = connected_component_sizes(pipes)

    output = {
        "unit": "US survey feet, field minus DEM ground",
        "dem": f"USGS 3DEP 1 m, project {PREFERRED_PROJECT} first, other overlapping tiles as fallback; metres x 3937/1200 to US survey feet",
        "sampleBbox": args.bbox,
        "pipeFields": pipe_fields,
        "manholeFields": mh_fields,
        "verdicts": verdicts,
        "direction": direction,
        "consistency": consistency,
        "usableInverts": usable,
        "catchments": {
            "rule": f"upstream catchment of a discharge node with no outgoing pipe, {CATCHMENT_PIPES[0]}-{CATCHMENT_PIPES[1]} pipes, "
            f">= {int(MEASURED_FRACTION * 100)}% of pipe ends with a plausible measured invert",
            "sinksTotal": len(groups),
            "sinksInSizeRange": len(candidates),
            "qualified": len(qualified),
            "top5": qualified[:5],
            "bestFractionsInSizeRange": near_miss,
            "catchmentsOver2000Pipes": large,
            "weakComponentPipeCounts_top10": component_sizes[:10],
            "weakComponentsTotal": len(component_sizes),
        },
    }
    (CACHE / args.out).write_text(json.dumps(output, indent=2))
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()

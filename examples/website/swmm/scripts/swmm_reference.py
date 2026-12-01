"""Write reference values for the loader check from SWMM's own tools.

For each scenario (siouxfalls-2yr, siouxfalls-10yr) this script reads:
- the binary .out file with the EPA SWMM 5.2.4 output toolkit
  (libswmm-output, our own build from the public-domain source), and
- the .rpt "Node Flooding Summary".

It writes .cache/siouxfalls/model/<stem>-reference.json with per-period
series for a few nodes and links (the outfall, a boundary outfall and the
most-flooded node) and the flooded-node counts at >= 0.001 Mgal:
- `rpt`: total flood volume from the .rpt (all routing steps; the README
  table uses this count), and
- `out`: flooding rate x report step summed over the .out periods.

Set SWMM_OUTPUT_LIB to the library path if it is not in the sibling worktree.
"""
import ctypes
import json
import os
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODEL_DIR = HERE / ".cache" / "siouxfalls" / "model"
DEFAULT_LIB = HERE / "../../../../../loaders-swmm-tools/swmm/build/src/outfile/libswmm-output.dylib"
SCENARIOS = ["2yr", "10yr"]
FLOOD_THRESHOLD_MGAL = 0.001
GALLONS_PER_CUBIC_FOOT = 7.48052
NODE_ATTRIBUTES = {"depth": 0, "totalInflow": 4, "flooding": 5}  # SMO_nodeAttribute
LINK_ATTRIBUTES = {"flow": 0, "depth": 1}  # SMO_linkAttribute
SMO_NODE, SMO_LINK = 1, 2  # SMO_elementType
SMO_REPORT_STEP, SMO_NUM_PERIODS = 0, 1  # SMO_time


class Output:
    """A small ctypes wrapper of the SWMM output toolkit."""

    def __init__(self, library, path):
        """Open one .out file."""
        self.lib = ctypes.CDLL(str(library))
        self.handle = ctypes.c_void_p()
        self.check(self.lib.SMO_init(ctypes.byref(self.handle)))
        self.check(self.lib.SMO_open(self.handle, str(path).encode()))
        counts = ctypes.POINTER(ctypes.c_int)()
        length = ctypes.c_int()
        self.check(self.lib.SMO_getProjectSize(self.handle, ctypes.byref(counts), ctypes.byref(length)))
        self.subcatch_count, self.node_count, self.link_count = counts[0], counts[1], counts[2]
        self.lib.SMO_free(ctypes.byref(counts))
        self.periods = self.time(SMO_NUM_PERIODS)
        self.report_step = self.time(SMO_REPORT_STEP)

    def check(self, code):
        """Raise on a toolkit error code (warnings are below 100)."""
        if code > 100:
            raise SystemExit(f"SWMM output toolkit error {code}")

    def time(self, code):
        """Return one SMO_getTimes value."""
        value = ctypes.c_int()
        self.check(self.lib.SMO_getTimes(self.handle, code, ctypes.byref(value)))
        return value.value

    def names(self, element_type, count):
        """Return the element names in file order."""
        result = []
        for index in range(count):
            name = ctypes.c_char_p()
            size = ctypes.c_int()
            self.check(self.lib.SMO_getElementName(self.handle, element_type, index, ctypes.byref(name), ctypes.byref(size)))
            result.append(name.value.decode())
            self.lib.SMO_free(ctypes.byref(ctypes.cast(name, ctypes.c_void_p)))
        return result

    def series(self, getter, index, attribute):
        """Return one per-period series as a list of floats."""
        values = ctypes.POINTER(ctypes.c_float)()
        length = ctypes.c_int()
        self.check(getter(self.handle, index, attribute, 0, self.periods, ctypes.byref(values), ctypes.byref(length)))
        result = [float(values[i]) for i in range(length.value)]
        self.lib.SMO_free(ctypes.byref(values))
        return result

    def close(self):
        """Close the file."""
        self.lib.SMO_close(ctypes.byref(self.handle))


def rpt_flood_volumes(path):
    """Return {node: total flood volume in Mgal} from the .rpt Node Flooding Summary."""
    volumes, inside = {}, False
    for line in path.read_text().splitlines():
        if "Node Flooding Summary" in line:
            inside = True
            continue
        if inside and "Summary" in line:
            break
        parts = line.split()
        if inside and len(parts) == 7:
            try:
                volumes[parts[0]] = float(parts[5])
            except ValueError:
                continue
    return volumes


def reference(library, stem):
    """Return the reference record of one scenario."""
    out = Output(library, MODEL_DIR / f"{stem}.out")
    nodes = out.names(SMO_NODE, out.node_count)
    links = out.names(SMO_LINK, out.link_count)
    rpt = rpt_flood_volumes(MODEL_DIR / f"{stem}.rpt")
    most_flooded = max(rpt, key=rpt.get)

    flooding = {name: out.series(out.lib.SMO_getNodeSeries, i, NODE_ATTRIBUTES["flooding"]) for i, name in enumerate(nodes)}
    to_mgal = out.report_step * GALLONS_PER_CUBIC_FOOT / 1e6
    out_volumes = {name: sum(values) * to_mgal for name, values in flooding.items()}

    selection = json.loads((MODEL_DIR / "selection.json").read_text())
    sink = selection["terminal"]["id"]
    node_ids = [sink, "BND_P5206", most_flooded]
    link_ids = selection["terminal"]["links"] + [lid for lid in ("P5206", "P14049", "P15487") if lid in links]

    record = {
        "stem": stem,
        "periods": out.periods,
        "reportStepSeconds": out.report_step,
        "mostFloodedNode": most_flooded,
        "nodes": {
            n: {attr: [round(v, 4) for v in out.series(out.lib.SMO_getNodeSeries, nodes.index(n), code)]
                for attr, code in NODE_ATTRIBUTES.items()}
            for n in node_ids
        },
        "links": {
            l: {attr: [round(v, 4) for v in out.series(out.lib.SMO_getLinkSeries, links.index(l), code)]
                for attr, code in LINK_ATTRIBUTES.items()}
            for l in link_ids
        },
        "flooded": {
            "thresholdMgal": FLOOD_THRESHOLD_MGAL,
            "junctions": len(nodes) - 1 - selection["boundaryOutfalls"]["count"],
            "rptAtLeastThreshold": sum(1 for v in rpt.values() if v >= FLOOD_THRESHOLD_MGAL),
            "rptRaw": len(rpt),
            "outAtLeastThreshold": sum(1 for v in out_volumes.values() if v >= FLOOD_THRESHOLD_MGAL),
            "outRaw": sum(1 for v in out_volumes.values() if v > 0),
        },
    }
    out.close()
    return record


def main():
    """Write one reference file per scenario."""
    library = Path(os.environ.get("SWMM_OUTPUT_LIB", DEFAULT_LIB))
    if not library.exists():
        raise SystemExit(f"libswmm-output not found at {library}. Set SWMM_OUTPUT_LIB.")
    for scenario in SCENARIOS:
        stem = f"siouxfalls-{scenario}"
        record = reference(library, stem)
        (MODEL_DIR / f"{stem}-reference.json").write_text(json.dumps(record))
        print(stem, json.dumps(record["flooded"]), "most flooded", record["mostFloodedNode"])


if __name__ == "__main__":
    main()

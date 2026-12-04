#!/usr/bin/env bash
# Run EPA SWMM 5.2.4 on both Sioux Falls scenarios in .cache/siouxfalls/model/:
# siouxfalls-2yr.inp (main run) and siouxfalls-10yr.inp (second scenario).
# The runswmm binary is our own build from the public-domain EPA source
# (USEPA/Stormwater-Management-Model, tag v5.2.4). Set SWMM_BIN to its path or put runswmm on PATH.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
model="$here/.cache/siouxfalls/model"
swmm_bin="${SWMM_BIN:-$(command -v runswmm || true)}"

if [[ -z "$swmm_bin" || ! -x "$swmm_bin" ]]; then
  echo "runswmm not found (SWMM_BIN='$swmm_bin'). Build SWMM 5.2.4 and set SWMM_BIN." >&2
  exit 1
fi

for scenario in 2yr 10yr; do
  stem="$model/siouxfalls-$scenario"
  if [[ ! -f "$stem.inp" ]]; then
    echo "No $stem.inp. Run build_model.py first." >&2
    exit 1
  fi
  "$swmm_bin" "$stem.inp" "$stem.rpt" "$stem.out"
  # runswmm can exit 0 after an input error, so check the report too.
  if grep -q "ERROR" "$stem.rpt"; then
    grep "ERROR" "$stem.rpt" >&2
    exit 1
  fi
  echo "siouxfalls-$scenario:"
  grep "Continuity Error (%)" "$stem.rpt"
  # Fail when a continuity error (runoff or flow routing) is 1% or more.
  if ! awk '/Continuity Error \(%\)/ { v = $NF; if (v < 0) v = -v; if (v >= 1) bad = 1 } END { exit bad }' "$stem.rpt"; then
    echo "Continuity error of 1% or more in $stem.rpt" >&2
    exit 1
  fi
done

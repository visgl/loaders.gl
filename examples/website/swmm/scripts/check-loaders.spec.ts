// loaders.gl
// SPDX-License-Identifier: MIT
// Copyright (c) vis.gl contributors

// End-to-end check of the SWMM loaders on the local Sioux Falls models
// (siouxfalls-2yr, the main run, and siouxfalls-10yr, a second scenario).
// Not part of CI: the repository vitest config only collects modules/** and test/**.
// Run it after build_model.py, run_swmm.sh and swmm_reference.py, from the repository root:
//   npx vitest run --root examples/website/swmm/scripts check-loaders.spec.ts

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import {
  getSWMMTable,
  parseSWMMInp,
} from "../../../../modules/graphs/src/lib/parse-swmm-inp";
import {
  getSWMMOutputTable,
  parseSWMMOut,
} from "../../../../modules/graphs/src/lib/parse-swmm-out";

const SCRIPTS_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const MODEL_DIRECTORY = path.join(
  SCRIPTS_DIRECTORY,
  ".cache",
  "siouxfalls",
  "model",
);

/** Half of the last digit of a toolkit value that the reference rounds to 4 decimals. */
const TOOLKIT_ROUNDING = 0.00005;
/** A node counts as flooded at this total flood volume (10^6 gal). */
const FLOOD_THRESHOLD_MGAL = 0.001;
/** US gallons in one cubic foot. */
const GALLONS_PER_CUBIC_FOOT = 7.48052;

/** Reads one model file, with a hint when the pipeline did not run yet. */
function readModelFile(name: string): Buffer {
  const filePath = path.join(MODEL_DIRECTORY, name);
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `${filePath} is missing. Run build_model.py and run_swmm.sh first.`,
    );
  }
  return fs.readFileSync(filePath);
}

/** The storm scenarios that build_model.py writes (main run first). */
const SCENARIOS = ["2yr", "10yr"];

for (const scenario of SCENARIOS) {
  describe(`SWMM loaders on the Sioux Falls ${scenario} model`, () => {
    const selection = JSON.parse(
      readModelFile("selection.json").toString("utf8"),
    );
    const inputTables = parseSWMMInp(
      readModelFile(`siouxfalls-${scenario}.inp`).toString("utf8"),
    );
    const outputBytes = readModelFile(`siouxfalls-${scenario}.out`);
    const outputTables = parseSWMMOut(
      outputBytes.buffer.slice(
        outputBytes.byteOffset,
        outputBytes.byteOffset + outputBytes.byteLength,
      ) as ArrayBuffer,
    );
    const dummyCount = selection.terminal.dummyConduit ? 1 : 0;

    test("the input file has the selected network", () => {
      const nodes = getSWMMTable(inputTables, "nodes");
      const edges = getSWMMTable(inputTables, "edges");
      expect(nodes.numRows).toBe(selection.nodeCount + dummyCount);
      expect(edges.numRows).toBe(selection.pipeCount + dummyCount);
      expect(getSWMMTable(inputTables, "subcatchments").numRows).toBe(
        selection.subcatchments.count,
      );
      const kinds = nodes.getChild("kind")!.toArray() as string[];
      // The sink plus one boundary outfall per split outlet.
      expect(kinds.filter((kind) => kind === "outfall")).toHaveLength(
        1 + selection.boundaryOutfalls.count,
      );
      const xs = nodes.getChild("x")!.toArray() as number[];
      expect(xs.every((x) => Number.isFinite(x))).toBe(true);
    });

    test("the output file matches the input objects", () => {
      const metadata = getSWMMOutputTable(outputTables, "metadata")
        .get(0)!
        .toJSON();
      expect(metadata.errorCode).toBe(0);
      expect(metadata.flowUnits).toBe("CFS");
      // 8 hours at a 5-minute report step.
      expect(metadata.periodCount).toBe(96);

      const ids = (
        table: string,
        name: "nodes" | "edges" | "subcatchments",
      ) => ({
        input: (
          getSWMMTable(inputTables, name).getChild("id")!.toArray() as string[]
        )
          .slice()
          .sort(),
        output: (
          getSWMMOutputTable(
            outputTables,
            table as "nodeResults" | "linkResults" | "subcatchmentResults",
          )
            .getChild("id")!
            .toArray() as string[]
        )
          .slice()
          .sort(),
      });
      for (const [table, name] of [
        ["nodeResults", "nodes"],
        ["linkResults", "edges"],
        ["subcatchmentResults", "subcatchments"],
      ] as const) {
        const { input, output } = ids(table, name);
        expect(output).toEqual(input);
      }
    });

    test("per-period values match the SWMM output toolkit", () => {
      // swmm_reference.py reads the same .out with EPA's libswmm-output and
      // rounds to 4 decimals.
      const reference = JSON.parse(
        readModelFile(`siouxfalls-${scenario}-reference.json`).toString("utf8"),
      );
      const checkTable = (
        tableName: "nodeResults" | "linkResults",
        expected: Record<string, Record<string, number[]>>,
      ) => {
        const table = getSWMMOutputTable(outputTables, tableName);
        const ids = table.getChild("id")!.toArray() as string[];
        for (const [id, variables] of Object.entries(expected)) {
          const row = ids.indexOf(id);
          expect(row, id).toBeGreaterThanOrEqual(0);
          for (const [variable, values] of Object.entries(variables)) {
            const actual = Array.from(
              table.getChild(variable)!.get(row) as ArrayLike<number>,
            );
            expect(actual, `${id} ${variable}`).toHaveLength(values.length);
            actual.forEach((value, period) => {
              expect(
                Math.abs(value - values[period]),
                `${id} ${variable} period ${period}`,
              ).toBeLessThanOrEqual(TOOLKIT_ROUNDING);
            });
          }
        }
      };
      checkTable("nodeResults", reference.nodes);
      checkTable("linkResults", reference.links);
    });

    test("the flooded-node counts match the toolkit and the README", () => {
      const reference = JSON.parse(
        readModelFile(`siouxfalls-${scenario}-reference.json`).toString("utf8"),
      );
      const metadata = getSWMMOutputTable(outputTables, "metadata")
        .get(0)!
        .toJSON();
      const nodeResults = getSWMMOutputTable(outputTables, "nodeResults");
      const flooding = nodeResults.getChild("flooding")!;
      let atLeastThreshold = 0;
      for (let row = 0; row < nodeResults.numRows; row++) {
        const cubicFeet =
          Array.from(flooding.get(row) as ArrayLike<number>).reduce(
            (sum, rate) => sum + rate,
            0,
          ) * metadata.reportStepSeconds;
        if (
          (cubicFeet * GALLONS_PER_CUBIC_FOOT) / 1e6 >=
          FLOOD_THRESHOLD_MGAL
        ) {
          atLeastThreshold++;
        }
      }
      expect(atLeastThreshold).toBe(reference.flooded.outAtLeastThreshold);

      // The README row of this run holds the .rpt count and the .out count.
      const readme = fs.readFileSync(
        path.join(SCRIPTS_DIRECTORY, "README.md"),
        "utf8",
      );
      const row = readme
        .split("\n")
        .find((line) => line.startsWith(`| \`siouxfalls-${scenario}\``));
      expect(row, "README results row").toBeDefined();
      const cells = row!.split("|").map((cell) => cell.trim());
      expect(cells[3]).toMatch(
        new RegExp(`^${reference.flooded.rptAtLeastThreshold} \\(`),
      );
      expect(cells[4]).toMatch(new RegExp(`^${reference.flooded.rptRaw} \\(`));
      expect(cells[5]).toBe(String(reference.flooded.outAtLeastThreshold));
    });
  });
}

/** Packaged example data written by package_data.py. */
const DATA_DIRECTORY = path.join(SCRIPTS_DIRECTORY, "..", "data");
/** Variables that the packaged .out files keep, by category. */
const PACKAGED_VARIABLES = {
  subcatchmentResults: ["rainfall", "runoff"],
  nodeResults: ["depth", "flooding"],
  linkResults: ["flow", "depth", "capacity"],
} as const;

for (const scenario of SCENARIOS) {
  describe(`packaged ${scenario} data`, () => {
    const packagedPath = path.join(
      DATA_DIRECTORY,
      `siouxfalls-${scenario}.out`,
    );
    const toArrayBuffer = (bytes: Buffer): ArrayBuffer =>
      bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer;

    test("the input file is the one that SWMM ran", () => {
      const packagedInput = fs.readFileSync(
        path.join(DATA_DIRECTORY, `siouxfalls-${scenario}.inp`),
      );
      expect(
        packagedInput.equals(readModelFile(`siouxfalls-${scenario}.inp`)),
      ).toBe(true);
    });

    test("the reduced output equals the full run for the kept variables", () => {
      const full = parseSWMMOut(
        toArrayBuffer(readModelFile(`siouxfalls-${scenario}.out`)),
      );
      const packaged = parseSWMMOut(
        toArrayBuffer(fs.readFileSync(packagedPath)),
      );
      for (const [tableName, variables] of Object.entries(PACKAGED_VARIABLES)) {
        const fullTable = getSWMMOutputTable(
          full,
          tableName as keyof typeof PACKAGED_VARIABLES,
        );
        const packagedTable = getSWMMOutputTable(
          packaged,
          tableName as keyof typeof PACKAGED_VARIABLES,
        );
        expect(
          packagedTable.schema.fields.map((field) => field.name).sort(),
        ).toEqual(["id", ...variables].sort());
        expect(packagedTable.getChild("id")!.toArray()).toEqual(
          fullTable.getChild("id")!.toArray(),
        );
        for (const variable of variables) {
          for (let row = 0; row < fullTable.numRows; row++) {
            expect(
              Array.from(
                packagedTable.getChild(variable)!.get(row) as ArrayLike<number>,
              ),
            ).toEqual(
              Array.from(
                fullTable.getChild(variable)!.get(row) as ArrayLike<number>,
              ),
            );
          }
        }
      }
      expect(getSWMMOutputTable(packaged, "metadata").get(0)!.toJSON()).toEqual(
        getSWMMOutputTable(full, "metadata").get(0)!.toJSON(),
      );
    });

    test("the reduced output matches the toolkit values and the flooded counts", () => {
      const reference = JSON.parse(
        readModelFile(`siouxfalls-${scenario}-reference.json`).toString("utf8"),
      );
      const packaged = parseSWMMOut(
        toArrayBuffer(fs.readFileSync(packagedPath)),
      );
      const metadata = getSWMMOutputTable(packaged, "metadata")
        .get(0)!
        .toJSON();
      for (const [tableName, expected] of [
        ["nodeResults", reference.nodes],
        ["linkResults", reference.links],
      ] as const) {
        const table = getSWMMOutputTable(packaged, tableName);
        const ids = table.getChild("id")!.toArray() as string[];
        for (const [id, variables] of Object.entries(
          expected as Record<string, Record<string, number[]>>,
        )) {
          for (const [variable, values] of Object.entries(variables)) {
            if (
              !(PACKAGED_VARIABLES[tableName] as readonly string[]).includes(
                variable,
              )
            ) {
              continue;
            }
            const actual = Array.from(
              table
                .getChild(variable)!
                .get(ids.indexOf(id)) as ArrayLike<number>,
            );
            actual.forEach((value, period) => {
              expect(Math.abs(value - values[period])).toBeLessThanOrEqual(
                TOOLKIT_ROUNDING,
              );
            });
          }
        }
      }
      const nodeResults = getSWMMOutputTable(packaged, "nodeResults");
      const flooding = nodeResults.getChild("flooding")!;
      let atLeastThreshold = 0;
      for (let row = 0; row < nodeResults.numRows; row++) {
        const cubicFeet =
          Array.from(flooding.get(row) as ArrayLike<number>).reduce(
            (sum, rate) => sum + rate,
            0,
          ) * metadata.reportStepSeconds;
        if (
          (cubicFeet * GALLONS_PER_CUBIC_FOOT) / 1e6 >=
          FLOOD_THRESHOLD_MGAL
        ) {
          atLeastThreshold++;
        }
      }
      expect(atLeastThreshold).toBe(reference.flooded.outAtLeastThreshold);
    });
  });
}

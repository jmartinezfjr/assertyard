import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

import type { SuiteResult } from "../../scripts/history.ts";
import { outcomeOf, plant } from "../../scripts/plant.ts";
import { DEFECTS } from "../defects/defects.ts";

const defect = { id: "limit", title: "", rule: "", file: "", find: "a >= b", replace: "a > b" };

const vitest = (...tests: [title: string, status: string][]) => vitestFile("src/a.test.ts", ...tests);
const vitestFile = (name: string, ...tests: [title: string, status: string][]): SuiteResult => ({
  startTime: 0,
  testResults: [{ name, assertionResults: tests.map(([title, status]) => ({ ancestorTitles: [], title, status })) }],
});
const playwright = (title: string, status: string): SuiteResult => ({
  stats: { startTime: "2026-12-26T10:00:00Z" },
  suites: [{ title: "a.spec.ts", file: "a.spec.ts", specs: [{ title, tests: [{ status, results: [] }] }] }],
});
const green = { unit: vitest(["adds", "passed"]), integration: vitest(["saves", "passed"]), api: playwright("answers", "expected"), e2e: playwright("buys", "expected") };

describe("known defects", () => {
  test.each(DEFECTS)("$id still fits the code, and the code does not have it", (known) => {
    const code = readFileSync(known.file, "utf8").replaceAll("\r\n", "\n");
    const broken = plant(code, known);
    expect(broken).not.toBe(code);
    expect(broken).toContain(known.replace);
  });

  test("each one has its own name", () => {
    expect(new Set(DEFECTS.map(({ id }) => id)).size).toBe(DEFECTS.length);
  });

  test("a defect that no longer fits is refused", () => {
    expect(plant("if (a >= b) go()", defect)).toBe("if (a > b) go()");
    expect(() => plant("if (a === b) go()", defect)).toThrow("found 0 times");
    expect(() => plant("a >= b || a >= b", defect)).toThrow("found 2 times");
  });

  test("the outcome names the tests that failed, by level", () => {
    const results = { ...green, unit: vitest(["adds", "passed"], ["limit", "failed"]), e2e: playwright("buys", "unexpected") };
    expect(outcomeOf("limit", results).noticedBy).toEqual([{ level: "Unit", tests: ["limit"] }, { level: "End to end", tests: ["buys"] }]);
  });

  test("a flaky test does not count as noticing", () => {
    expect(outcomeOf("limit", { ...green, api: playwright("answers", "flaky") }).noticedBy).toEqual([]);
  });

  test("the tests of the scripts do not count", () => {
    const scripts = vitestFile("tests/unit/defects.test.ts", ["still fits", "failed"]);
    expect(() => outcomeOf("limit", { ...green, unit: scripts })).toThrow("No unit test ran");
  });

  test("a level that did not run is an error, not a pass", () => {
    expect(() => outcomeOf("limit", { ...green, api: undefined })).toThrow("No api test ran");
    expect(() => outcomeOf("limit", { ...green, unit: vitest() })).toThrow("No unit test ran");
  });
});

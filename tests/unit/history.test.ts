import { describe, expect, test } from "vitest";

import { appendCsv, hasRun, RUN_COLUMNS, runRow, TEST_COLUMNS, testRows, type Run } from "../../scripts/history.ts";

const run: Run = {
  id: 100,
  run_attempt: 1,
  name: "CI",
  event: "pull_request",
  head_branch: "fix/price",
  head_sha: "0123456789abcdef",
  status: "completed",
  conclusion: "failure",
  run_started_at: "2026-12-26T10:00:00Z",
  updated_at: "2026-12-26T10:03:20Z",
};

const vitest = {
  startTime: Date.parse("2026-12-26T10:01:00Z"),
  testResults: [
    {
      name: "/home/runner/work/app/app/src/lib/pricing.test.ts",
      assertionResults: [
        { ancestorTitles: ["coupons"], title: "SAVE10", status: "passed", duration: 1.6 },
        { ancestorTitles: [], title: "tax", status: "failed", duration: 3 },
        { ancestorTitles: [], title: "later", status: "todo", duration: null },
      ],
    },
  ],
};

const spec = (title: string, status: string, ...durations: number[]) => ({ title, tests: [{ status, results: durations.map((duration) => ({ duration })) }] });
const playwright = {
  stats: { startTime: "2026-12-26T10:02:00.000Z" },
  suites: [
    {
      title: "e2e/orders.spec.ts",
      file: "e2e/orders.spec.ts",
      specs: [spec("buys", "expected", 900)],
      suites: [{ title: "admin", file: "e2e/orders.spec.ts", specs: [spec("approves", "flaky", 400, 500), spec("ships", "unexpected", 100, 100)] }],
    },
  ],
};

describe("test history", () => {
  test("a run keeps its version, result and duration", () => {
    expect(runRow(run)).toEqual({
      run_id: 100, attempt: 1, workflow: "CI", event: "pull_request", branch: "fix/price", commit: "0123456", result: "failure", started_at: "2026-12-26T10:00:00Z", seconds: 200,
    });
  });

  test("a run that has not finished is refused", () => {
    expect(() => runRow({ ...run, status: "in_progress" })).toThrow("has not finished");
  });

  test("Vitest results become one row for each test", () => {
    const common = { run_id: 100, attempt: 1, level: "Unit", file: "src/lib/pricing.test.ts", retries: 0 };
    expect(testRows(run, "unit", vitest)).toEqual([
      { ...common, test: "coupons > SAVE10", result: "passed", milliseconds: 2 },
      { ...common, test: "tax", result: "failed", milliseconds: 3 },
      { ...common, test: "later", result: "skipped", milliseconds: 0 },
    ]);
  });

  test("Playwright results keep flaky tests and their retries", () => {
    const common = { run_id: 100, attempt: 1, level: "End to end", file: "tests/e2e/orders.spec.ts" };
    expect(testRows(run, "e2e", playwright)).toEqual([
      { ...common, test: "buys", result: "passed", milliseconds: 900, retries: 0 },
      { ...common, test: "admin > approves", result: "flaky", milliseconds: 900, retries: 1 },
      { ...common, test: "admin > ships", result: "failed", milliseconds: 200, retries: 1 },
    ]);
  });

  test("results from before a repeated run are not counted twice", () => {
    const repeated = { ...run, run_attempt: 2, run_started_at: "2026-12-26T10:01:30Z" };
    expect(testRows(repeated, "unit", vitest)).toEqual([]);
    expect(testRows(repeated, "e2e", playwright)).toHaveLength(3);
  });

  test("new rows go to the end and the old ones stay the same", () => {
    const first = appendCsv("", RUN_COLUMNS, [runRow(run)]);
    const second = appendCsv(first, RUN_COLUMNS, [runRow({ ...run, id: 101 })]);
    expect(second.startsWith(first)).toBe(true);
    expect(second.trim().split("\n")).toHaveLength(3);
  });

  test("a run is found by its number and attempt", () => {
    const csv = appendCsv("", RUN_COLUMNS, [runRow(run)]);
    expect(hasRun(csv, run)).toBe(true);
    expect(hasRun(csv, { ...run, run_attempt: 2 })).toBe(false);
    expect(hasRun(csv, { ...run, id: 10 })).toBe(false);
    expect(hasRun("", run)).toBe(false);
  });

  test("commas, quotes and line breaks do not break the file", () => {
    const [row] = testRows(run, "unit", { ...vitest, testResults: [{ name: "src/a.test.ts", assertionResults: [{ ancestorTitles: [], title: 'says "no", then\nstops', status: "passed", duration: 1 }] }] });
    expect(appendCsv("", TEST_COLUMNS, [row!]).split("\n")[1]).toBe('100,1,Unit,src/a.test.ts,"says ""no"", then stops",passed,1,0');
  });

  test("a history with other columns is refused", () => {
    expect(() => appendCsv("run_id,other\n", RUN_COLUMNS, [])).toThrow("columns of the history have changed");
  });
});

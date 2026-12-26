// Turns the result files of one pipeline run into rows of the test history.

export const RUN_COLUMNS = ["run_id", "attempt", "workflow", "event", "branch", "commit", "result", "started_at", "seconds"] as const;
export const TEST_COLUMNS = ["run_id", "attempt", "level", "file", "test", "result", "milliseconds", "retries"] as const;

type Row<Columns extends readonly string[]> = Record<Columns[number], string | number>;
export type RunRow = Row<typeof RUN_COLUMNS>;
export type TestRow = Row<typeof TEST_COLUMNS>;

/** The part of GitHub's answer about a run that the history uses. */
export interface Run {
  id: number;
  run_attempt: number;
  name: string;
  event: string;
  head_branch: string;
  head_sha: string;
  status: string;
  conclusion: string;
  run_started_at: string;
  updated_at: string;
}

export type SuiteResult = VitestResult | PlaywrightResult;

interface VitestResult {
  startTime: number;
  testResults: { name: string; assertionResults: { ancestorTitles: string[]; title: string; status: string; duration?: number | null }[] }[];
}

interface PlaywrightSuite {
  title: string;
  file: string;
  suites?: PlaywrightSuite[];
  specs: { title: string; tests: { status: string; results: { duration: number }[] }[] }[];
}

interface PlaywrightResult {
  stats: { startTime: string };
  suites: PlaywrightSuite[];
}

/** File name without extension, and the name of the level. */
export const LEVELS: Record<string, string> = { unit: "Unit", integration: "Integration", api: "API", e2e: "End to end", smoke: "Smoke" };

const PLAYWRIGHT_RESULTS: Record<string, string> = { expected: "passed", unexpected: "failed", flaky: "flaky", skipped: "skipped" };

export function runRow(run: Run): RunRow {
  if (run.status !== "completed") throw new Error(`Run ${run.id} has not finished`);
  return {
    run_id: run.id,
    attempt: run.run_attempt,
    workflow: run.name,
    event: run.event,
    branch: run.head_branch,
    commit: run.head_sha.slice(0, 7),
    result: run.conclusion,
    started_at: run.run_started_at,
    seconds: Math.round((Date.parse(run.updated_at) - Date.parse(run.run_started_at)) / 1000),
  };
}

export function testRows(run: Run, suite: string, result: SuiteResult): TestRow[] {
  // Repeating only the failed jobs keeps the old results of the others. They are already in the history.
  const startedAt = "suites" in result ? Date.parse(result.stats.startTime) : result.startTime;
  if (startedAt < Date.parse(run.run_started_at)) return [];

  const level = LEVELS[suite];
  if (!level) throw new Error(`Unknown suite: ${suite}`);
  return testsOf(result).map((test) => ({ run_id: run.id, attempt: run.run_attempt, level, ...test }));
}

type Test = Omit<TestRow, "run_id" | "attempt" | "level">;

export const testsOf = (result: SuiteResult): Test[] =>
  "suites" in result ? result.suites.flatMap((file) => playwrightTests(file, [])) : vitestTests(result);

function vitestTests({ testResults }: VitestResult): Test[] {
  return testResults.flatMap(({ name, assertionResults }) =>
    assertionResults.map(({ ancestorTitles, title, status, duration }) => ({
      file: name.replaceAll("\\", "/").replace(/^.*\/(?=(src|tests)\/)/, ""),
      test: [...ancestorTitles, title].join(" > "),
      result: status === "passed" || status === "failed" ? status : "skipped",
      milliseconds: Math.round(duration ?? 0),
      retries: 0,
    })),
  );
}

function playwrightTests({ file, specs, suites = [] }: PlaywrightSuite, parents: string[]): Test[] {
  const own = specs.flatMap(({ title, tests }) =>
    tests.map(({ status, results }) => ({
      file: `tests/${file}`,
      test: [...parents, title].join(" > "),
      result: PLAYWRIGHT_RESULTS[status] ?? status,
      milliseconds: Math.round(results.reduce((sum, { duration }) => sum + duration, 0)),
      retries: Math.max(0, results.length - 1),
    })),
  );
  return [...own, ...suites.flatMap((suite) => playwrightTests(suite, [...parents, suite.title]))];
}

export function hasRun(runsCsv: string, run: Run): boolean {
  return runsCsv.split("\n").some((line) => line.startsWith(`${run.id},${run.run_attempt},`));
}

/** Adds rows at the end and never touches the ones that exist. */
export function appendCsv<Columns extends readonly string[]>(csv: string, columns: Columns, rows: Row<Columns>[]): string {
  const header = columns.join(",");
  if (csv && csv.slice(0, csv.indexOf("\n")) !== header) throw new Error("The columns of the history have changed");
  return (csv || `${header}\n`) + rows.map((row) => `${columns.map((column) => cell(row[column as Columns[number]])).join(",")}\n`).join("");
}

function cell(value: string | number): string {
  const text = String(value).replace(/\s+/g, " ");
  return /[",]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

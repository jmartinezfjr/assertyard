// Adds one finished pipeline run to the test history.
// Usage: node scripts/record-run.ts <run.json> <folder with the artifacts> <folder of the history>
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";

import { appendCsv, hasRun, LEVELS, RUN_COLUMNS, runRow, TEST_COLUMNS, testRows, type Run, type TestRow } from "./history.ts";

const [runFile, artifacts, history] = process.argv.slice(2);
if (!runFile || !artifacts || !history) throw new Error("Usage: record-run.ts <run.json> <artifacts> <history>");

const readIfExists = async (file: string) => (existsSync(file) ? readFile(file, "utf8") : "");
const run: Run = JSON.parse(await readFile(runFile, "utf8"));
const runs = await readIfExists(join(history, "runs.csv"));

if (hasRun(runs, run)) {
  console.log(`Run ${run.id} is already in the history`);
} else {
  const tests: TestRow[] = [];
  // A run that stopped early, for example in the lint check, has no result files.
  const files = existsSync(artifacts) ? await readdir(artifacts, { recursive: true }) : [];
  for (const suite of Object.keys(LEVELS)) {
    const file = files.find((path) => basename(path) === `${suite}.json`);
    if (file) tests.push(...testRows(run, suite, JSON.parse(await readFile(join(artifacts, file), "utf8"))));
  }
  await writeFile(join(history, "runs.csv"), appendCsv(runs, RUN_COLUMNS, [runRow(run)]));
  await writeFile(join(history, "tests.csv"), appendCsv(await readIfExists(join(history, "tests.csv")), TEST_COLUMNS, tests));
  console.log(`Run ${run.id} (${run.conclusion}) added with ${tests.length} tests`);
}

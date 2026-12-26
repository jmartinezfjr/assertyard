import type { Defect } from "../tests/defects/defects.ts";
import { LEVELS, testsOf, type SuiteResult } from "./history.ts";

/** What happened when every test ran with one defect. */
export interface Outcome {
  id: string;
  noticedBy: { level: string; tests: string[] }[];
}

/** The levels that run against each defect. The smoke test needs a live site. */
export const SUITES = ["unit", "integration", "api", "e2e"];

/** Puts the defect in the code. Fails when the code has changed and the defect no longer fits. */
export function plant(code: string, { id, find, replace }: Defect): string {
  const parts = code.replaceAll("\r\n", "\n").split(find);
  if (parts.length !== 2) throw new Error(`The code for the defect ${id} was found ${parts.length - 1} times`);
  return parts.join(replace);
}

/** These tests check the scripts, not the app. One of them always fails when a defect is planted. */
const SCRIPT_TESTS = "tests/unit/";

/** A flaky test does not count: it may have failed for another reason. */
export function outcomeOf(id: string, results: Record<string, SuiteResult | undefined>): Outcome {
  const noticedBy = SUITES.map((suite) => {
    const tests = results[suite] ? testsOf(results[suite]).filter((test) => !String(test.file).startsWith(SCRIPT_TESTS)) : [];
    // Without this check, a suite that did not start would look like a suite that noticed nothing.
    if (!tests.length) throw new Error(`No ${suite} test ran with the defect ${id}`);
    return { level: LEVELS[suite]!, tests: tests.filter((test) => test.result === "failed").map((test) => String(test.test)) };
  });
  return { id, noticedBy: noticedBy.filter(({ tests }) => tests.length > 0) };
}

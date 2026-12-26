// Used by the pipeline to prove that the tests notice known defects.
//   node scripts/defects.ts list         names of all defects, as JSON
//   node scripts/defects.ts plant <id>   puts the defect in the code of this folder
//   node scripts/defects.ts check <id>   reads the results, and fails when no test noticed it
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { DEFECTS } from "../tests/defects/defects.ts";
import { outcomeOf, plant, SUITES } from "./plant.ts";

const [command, id] = process.argv.slice(2);
const defect = DEFECTS.find((candidate) => candidate.id === id);

if (command === "list") {
  console.log(JSON.stringify(DEFECTS.map((candidate) => candidate.id)));
} else if (command === "plant" && defect) {
  writeFileSync(defect.file, plant(readFileSync(defect.file, "utf8"), defect));
  console.log(`Planted in ${defect.file}: ${defect.title}`);
} else if (command === "check" && defect) {
  const read = (suite: string) => (existsSync(`results/${suite}.json`) ? JSON.parse(readFileSync(`results/${suite}.json`, "utf8")) : undefined);
  const outcome = outcomeOf(defect.id, Object.fromEntries(SUITES.map((suite) => [suite, read(suite)])));
  writeFileSync(`results/defect-${defect.id}.json`, JSON.stringify(outcome));
  console.log(defect.title);
  for (const { level, tests } of outcome.noticedBy) console.log(`\n${level}: ${tests.length}\n${tests.map((test) => `  ${test}`).join("\n")}`);
  if (!outcome.noticedBy.length) {
    console.error(`\nNo test noticed this defect. The rule is: ${defect.rule}`);
    process.exitCode = 1;
  }
} else {
  throw new Error("Usage: defects.ts list | plant <id> | check <id>");
}

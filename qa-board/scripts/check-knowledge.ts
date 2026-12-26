// Checks that every fact about a product has its source and its date.
//   node check-knowledge.ts <folder of the product skill>
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { factProblems, factsOf } from "../lib/skills.ts";

const folder = process.argv[2];
if (!folder) throw new Error("Usage: check-knowledge.ts <folder of the product skill>");
const today = new Date().toISOString().slice(0, 10);
const files = readdirSync(folder).filter((file) => file.endsWith(".md") && file !== "SKILL.md");
const facts = files.flatMap((file) => factsOf(readFileSync(join(folder, file), "utf8")).map((fact) => ({ file, fact })));
const problems = facts.flatMap(({ file, fact }) => factProblems(fact, today).map((problem) => `${file}: ${problem}`));
console.log(problems.length ? problems.join("\n") : `${facts.length} facts in ${files.length} files, all with a source and a date`);
process.exitCode = problems.length || !facts.length ? 1 : 0;

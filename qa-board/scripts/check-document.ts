// Looks for local paths, emails, passwords, tokens and personal documents in text files, before other people read them.
//   node check-document.ts <file>...
import { readFileSync } from "node:fs";

import { findSensitive } from "../lib/document.ts";

const files = process.argv.slice(2);
const isText = (file: string) => /\.(md|html?|txt|csv|json|jsonl|xml|ya?ml|log)$/i.test(file);
if (!files.length || !files.every(isText)) {
  console.error("Give one or more text files. For a PDF, check the file that it was made from");
  process.exit(2);
}
const found = files.flatMap((file) => findSensitive(readFileSync(file, "utf8")).map(({ line, kind }) => `${file}:${line} ${kind}`));
console.log(found.length ? found.join("\n") : "Nothing was found in the text. Names of people and what is inside the pictures still need a person's eyes.");
process.exitCode = found.length ? 1 : 0;

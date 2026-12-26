// Prints the notes of one version from CHANGELOG.md, for the GitHub release.
// Usage: node scripts/changelog.ts <version>
import { readFileSync } from "node:fs";

/** The text below the heading of a version, for example "## 1.0.0 (2026-12-26)". */
export function notesOf(changelog: string, version: string): string {
  const section = changelog.replaceAll("\r\n", "\n").split(/^## /m).find((text) => text.startsWith(`${version} (`));
  const notes = section?.slice(section.indexOf("\n")).trim();
  if (!notes) throw new Error(`CHANGELOG.md has no notes for ${version}`);
  return notes;
}

if (import.meta.main) {
  console.log(notesOf(readFileSync("CHANGELOG.md", "utf8"), process.argv[2] ?? ""));
}

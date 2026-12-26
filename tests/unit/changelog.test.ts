import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

import { VERSION } from "@/lib/version";

import { notesOf } from "../../scripts/changelog.ts";

const changelog = "# Changelog\n\n## 1.10.0 (2027-01-02)\n\nSecond.\n\n### Details\n\nMore.\n\n## 1.1.0 (2027-01-01)\n\nFirst.\n";

describe("release notes", () => {
  test("have only the text of the version", () => {
    expect(notesOf(changelog, "1.10.0")).toBe("Second.\n\n### Details\n\nMore.");
    expect(notesOf(changelog, "1.1.0")).toBe("First.");
  });

  test.each(["1.1", "2.0.0", ""])("a version without notes is refused: %j", (version) => {
    expect(() => notesOf(changelog, version)).toThrow("has no notes");
  });

  test("the version of the app is the newest one in the changelog, and each change is complete", () => {
    const real = readFileSync("CHANGELOG.md", "utf8");
    expect(/^## (\S+) \(\d{4}-\d{2}-\d{2}\)$/m.exec(real.replaceAll("\r\n", "\n"))?.[1]).toBe(VERSION);
    const changes = notesOf(real, VERSION).split("\n").filter((line) => line.startsWith("|")).slice(2);
    expect(changes.length).toBeGreaterThan(0);
    for (const change of changes) expect(change).toMatch(/\| (New feature|Improvement|Fix) \| (High|Medium|Low) \| AB#\d+ \|$/);
  });
});

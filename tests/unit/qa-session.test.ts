import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

const SCRIPT = resolve("qa-board/scripts/session.ts");
let folder: string;

const run = (command: string, ...args: string[]) => execFileSync(command, args, { cwd: folder, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const git = (...args: string[]) => run("git", "-c", "user.name=test", "-c", "user.email=test@example.test", "-c", "commit.gpgsign=false", ...args);
const session = (...args: string[]) => run(process.execPath, SCRIPT, ...args);
const commit = (file: string) => {
  writeFileSync(join(folder, file), file);
  git("add", file);
  git("commit", "-q", "-m", `Change ${file}`);
};

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "qa-session-"));
  git("init", "-q", "-b", "main");
  commit("first.ts");
  git("checkout", "-q", "-b", "version");
  commit("price.ts");
  session("start", "s", "--product", "x", "--version", "1.0.0", "--base", "main", "--branch", "version");
  const analysis = { summary: "x", items: [], impacts: [{ id: "I1", what: "The price", because: ["price.ts:1"], risk: "high", reason: "x" }], ignored: [], notChecked: [] };
  writeFileSync(join(folder, "s/analysis.json"), JSON.stringify(analysis));
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

test("a finished analysis stays right when the branch receives more commits, and the status warns about them", () => {
  expect(session("status", "s")).not.toContain("other commits");
  commit("stock.ts");
  expect(session("check", "s")).toContain("1 impacts");
  expect(session("status", "s")).toContain("version has other commits now");
});

test("after an update, the new commits need an analysis too", () => {
  commit("stock.ts");
  expect(session("update", "s")).toContain("Change stock.ts");
  expect(JSON.parse(readFileSync(join(folder, "s/session.json"), "utf8")).commits.branch).toBe(git("rev-parse", "version").trim());
  expect(() => session("check", "s")).toThrow("stock.ts changed, but no impact");
});

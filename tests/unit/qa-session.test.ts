import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

// Each command starts Node and Git, which is slow on Windows.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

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

test("the status says the next step after every scenario has a result", () => {
  const scenario = { id: "S1", impact: "I1", title: "x", module: "x", who: "person", why: "x", steps: ["x"], expected: "x" };
  writeFileSync(join(folder, "s/plan.json"), JSON.stringify({ before: [], scenarios: [scenario], skipped: [] }));
  expect(session("status", "s")).not.toContain("Next:");
  writeFileSync(join(folder, "s/evidence/S1.md"), "It worked");
  session("result", "s", "S1", "passed", "--by", "person", "--screen", "--evidence", "evidence/S1.md");
  expect(session("status", "s")).toContain("Next: say what to automate");
  writeFileSync(join(folder, "s/automation.json"), "{}");
  expect(session("status", "s")).toContain("Next: suggest the release notes");
  writeFileSync(join(folder, "s/release-notes.md"), "x");
  expect(session("status", "s")).not.toContain("Next:");
});

test("the product, the version and the folder are found from two branches", () => {
  writeFileSync(join(folder, "package.json"), '{ "version": "2.3.0" }');
  git("add", "package.json");
  git("commit", "-q", "-m", "Version 2.3.0");
  const name = basename(folder).toLowerCase();
  expect(session("start", "--base", "main", "--branch", "version")).toContain(`Session: qa-sessions/${name}-2.3.0\n`);
  // The same code continues the same session. Other code of the same version gets its own.
  expect(session("start", "--base", "main", "--branch", "version")).toContain("already exists. Continue it");
  commit("stock.ts");
  expect(session("start", "--base", "main", "--branch", "version")).toContain(`${name}-2.3.0-${git("rev-parse", "HEAD").slice(0, 7)}`);
});

test("two folders of the project can be compared, and what is not in a commit is said", () => {
  const other = join(folder, "copy");
  git("clone", "-q", "--branch", "main", folder, other);
  writeFileSync(join(folder, "price.ts"), "not in a commit");
  const answer = session("start", "--base", other, "--branch", folder);
  expect(answer).toContain("New branch: version");
  expect(answer).toContain("has changes that are not in a commit");
  expect(answer).toContain("1 changed files:\nprice.ts");
});

test("a wrong branch says what is wrong, and creates nothing", () => {
  expect(() => session("start", "--base", "main", "--branch", "nothing")).toThrow("There is no branch, tag or commit nothing");
  expect(() => session("start", "--base", "version", "--branch", "main")).toThrow("main changes nothing that is not already in version");
  expect(() => session("start", "--base", "main")).toThrow("Give the main branch and the new branch");
  expect(existsSync(join(folder, "qa-sessions"))).toBe(false);
});

test("after an update, the new commits need an analysis too", () => {
  commit("stock.ts");
  expect(session("update", "s")).toContain("Change stock.ts");
  expect(JSON.parse(readFileSync(join(folder, "s/session.json"), "utf8")).commits.branch).toBe(git("rev-parse", "version").trim());
  expect(() => session("check", "s")).toThrow("stock.ts changed, but no impact");
});

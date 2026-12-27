import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import { isBoardOn, listSkills } from "@/server/qa-board";

import { findSensitive } from "../../qa-board/lib/document.ts";
import { analysisProblems, automationPage, automationProblems, notesProblems, planPage, planProblems, resultProblems, resultsPage, statusOf, tasksOf, type Analysis, type Automation, type Plan, type Result, type Session } from "../../qa-board/lib/session.ts";
import { claudeLink, commandOf, factProblems, factsOf, folderOf, frontmatterOf, isFullPath, parseSkill } from "../../qa-board/lib/skills.ts";

const SKILLS = "qa-board/skills";
const folders = readdirSync(SKILLS);
const read = (folder: string, file = "SKILL.md") => readFileSync(`${SKILLS}/${folder}/${file}`, "utf8");
const isProduct = (folder: string) => folder.startsWith("product-");

describe("skills of the QA board", () => {
  test.each(folders)("%s has its own name and a description that says when to use it", (folder) => {
    const { name, description } = frontmatterOf(read(folder));
    expect(name).toBe(folder);
    expect(description).toMatch(/\b(Use|Load) /);
  });

  test.each(folders.filter((folder) => !isProduct(folder)))("%s has every section of the page and reads the rules of the team", (folder) => {
    const skill = parseSkill(folder, read(folder));
    expect(skill.example).not.toBe("EXAMPLE");
    expect(skill.useWhen.length * skill.needs.length * skill.delivers.length).toBeGreaterThan(0);
    expect(read(folder)).toContain("read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`");
    // The language comes after the fields, so the skill must see the whole command.
    expect(read(folder)).toContain(`/qa:${folder} $ARGUMENTS`);
    // Not every conversation runs a command inside a skill. The rules would arrive as a command and could be skipped.
    expect(read(folder)).not.toContain("!`");
  });

  test("a skill with a missing part is refused, and the message names it", () => {
    const text = read("check-document");
    expect(() => parseSkill("x", text.replace("## Needs", "## Other"))).toThrow('no section "Needs"');
    expect(() => parseSkill("x", text.replace("stage: report", "stage: magic"))).toThrow("needs a stage");
    expect(() => parseSkill("x", text.replace("- `file`:", "- `other`:"))).toThrow("does not describe the field file");
  });

  test("the command keeps a gap for each empty field and quotes a value with spaces", () => {
    const fields = ["base", "branch"].map((name) => ({ name, label: name, example: name }));
    expect(commandOf({ name: "analyse-branch", fields }, { branch: "my branch" })).toBe('/qa:analyse-branch <base> "my branch"');
  });

  test("the command asks for an answer in the language of the person, when it is not English", () => {
    const skill = { name: "x", fields: [] };
    expect(commandOf(skill, {}, "pt-BR")).toBe("/qa:x --language pt-BR");
    expect(commandOf(skill, {}, "en-GB")).toBe("/qa:x");
  });

  test.each(folders)("%s links only to files that exist, and its other files need no value from the skill", (folder) => {
    const files = readdirSync(`${SKILLS}/${folder}`);
    const links = [...read(folder).matchAll(/\]\((?!https?:)([^)#]+)\)/g)].map(([, file]) => file!);
    expect(links.filter((file) => !files.includes(file))).toEqual([]);
    expect(links.toSorted()).toEqual(expect.arrayContaining(files.filter((file) => file !== "SKILL.md")));
    // Only SKILL.md gets the values of the command. In another file they would stay as a variable.
    for (const file of files.filter((name) => name !== "SKILL.md")) expect(read(folder, file)).not.toMatch(/\$\{?(CLAUDE_|session|product)/);
  });
});

describe("link that opens a skill in the Claude app", () => {
  test("carries the whole command and the folder, whatever they have", () => {
    const command = '/qa:analyse-branch main "feature/a&b #1 + 50%" ação 1.1.0';
    const link = new URL(claudeLink(command, "C:\\my projects\\a&b"));
    expect(link.href).toMatch(/^claude:\/\/code\/new\?q=/);
    expect([...link.searchParams]).toEqual([["q", command], ["folder", "C:\\my projects\\a&b"]]);
    // An app can read "+" as a plus sign, so a space must not become one.
    expect(link.search).not.toContain("+");
  });

  test.each([
    ['"C:\\my projects\\shop"', "C:\\my projects\\shop", true],
    ["  D:/shop ", "D:/shop", true],
    ["/home/ana/shop", "/home/ana/shop", true],
    ["~/shop", "~/shop", true],
    ["shop", "shop", false],
    ["../shop", "../shop", false],
    ["", "", false],
  ])("reads the folder %j", (typed, folder, full) => {
    expect(folderOf(typed)).toBe(folder);
    expect(isFullPath(folder)).toBe(full);
  });
});

describe("knowledge of a product", () => {
  const today = new Date().toISOString().slice(0, 10);

  test.each(folders.filter(isProduct))("%s has a source and a date in every fact, and the source exists", (folder) => {
    const facts = readdirSync(`${SKILLS}/${folder}`).filter((file) => file !== "SKILL.md").flatMap((file) => factsOf(read(folder, file)));
    expect(facts.length).toBeGreaterThan(0);
    expect(facts.flatMap((fact) => factProblems(fact, today))).toEqual([]);
    expect(facts.map(({ source }) => source).filter((source) => !/^AB#\d+$/.test(source) && !existsSync(source))).toEqual([]);
  });

  test("a fact with no source or with a wrong date is refused", () => {
    const facts = factsOf("| Fact | Source | Checked |\n|---|---|---|\n| One \\| two | | 2026-12-01 |\n| Later | a.ts | 2999-01-01 |\n| Never | a.ts | soon |");
    expect(facts[0]!.fact).toBe("One | two");
    expect(facts.map((fact) => factProblems(fact, "2026-12-31").length)).toEqual([1, 1, 1]);
  });
});

const analysis: Analysis = {
  summary: "Prices changed",
  items: [{ id: 7, title: "New discount" }, { id: 8, title: "New text" }],
  impacts: [
    { id: "I1", what: "The total", because: ["src/price.ts:10-12"], risk: "high", reason: "Money", item: 7 },
    { id: "I2", what: "The order screen", because: ["src/price.ts"], risk: "low", reason: "It shows the total" },
  ],
  ignored: [{ file: "README.md", reason: "Documentation" }],
  notChecked: [],
};
const changed = ["src/price.ts", "README.md"];
const scenario = { title: "Total", module: "Orders", who: "agent", why: "It is a calculation", steps: ["Buy"], expected: "$10" } as const;
const plan: Plan = {
  before: ["Total of order 1"],
  scenarios: [{ ...scenario, steps: ["Buy"], id: "S1", impact: "I1", item: 7 }, { ...scenario, steps: ["Look"], id: "S2", impact: "I2", related: [7], who: "person" }],
  skipped: [{ item: 8, reason: "Only a text" }],
};

describe("test session", () => {
  test("a complete analysis and plan have no problems", () => {
    expect(analysisProblems(analysis, changed)).toEqual([]);
    expect(planProblems(plan, analysis)).toEqual([]);
  });

  test("every changed file needs an impact or a reason, and no other file can be used", () => {
    expect(analysisProblems(analysis, [...changed, "src/new.ts"])).toEqual([expect.stringContaining("src/new.ts changed, but")]);
    expect(analysisProblems(analysis, ["src/price.ts"])).toEqual(["README.md is not one of the changed files"]);
    expect(analysisProblems({ ...analysis, impacts: [{ ...analysis.impacts[0], because: [] }] }, ["README.md"])).toEqual(["I1 does not say which change led to it"]);
  });

  test("a wrong field is named", () => {
    const wrong = { ...analysis, impacts: [{ ...analysis.impacts[0], risk: "huge", extra: 1 }] };
    expect(analysisProblems(wrong, changed)).toEqual(['analysis, impacts 1: unknown field "extra"', 'analysis, impacts 1: "risk" must be one of: high, medium, low']);
    expect(planProblems(null, analysis)).toEqual(["plan must be an object"]);
  });

  test("every impact and every item needs a test", () => {
    expect(planProblems({ ...plan, scenarios: [plan.scenarios[1]], skipped: [] }, analysis)).toEqual([
      "Impact I1 has no scenario",
      "Item 7 has no scenario of its own and no reason to skip it",
      "Item 8 has no scenario of its own and no reason to skip it",
    ]);
    expect(planProblems({ ...plan, scenarios: [...plan.scenarios, plan.scenarios[0]] }, analysis)).toEqual(["S1 is used more than once"]);
  });

  test("the plan says who tests each scenario, and why", () => {
    const page = planPage({ product: "x", version: "1.0.0" } as Session, plan);
    expect(page.indexOf("## For the person")).toBeLessThan(page.indexOf("### S2. Total"));
    expect(page.indexOf("## For the agent")).toBeLessThan(page.indexOf("### S1. Total"));
    expect(page).toContain("Item 7, impact I1. It is a calculation");
  });

  test("each scenario is in exactly one task: in its item, or in its module of the version", () => {
    const tasks = tasksOf({ version: "1.1.0" } as Session, analysis, plan);
    const parent = "Release testing: version 1.1.0";
    expect(tasks).toEqual([
      { parent: 7, title: "Test: New discount", related: [], scenarios: ["S1"] },
      { parent, title: "Test Orders", related: [7], scenarios: ["S2"] },
      { parent, title: "Write the release notes and attach the final report", related: [], scenarios: [] },
    ]);
  });

  test("a change with no version number has no release task", () => {
    const tasks = tasksOf({ version: "login-limit" } as Session, analysis, plan);
    expect(tasks.map(({ parent, title }) => [parent, title])).toEqual([[7, "Test: New discount"], ["Testing: login-limit", "Test Orders"]]);
  });

  test("a question that no document answers is in the plan", () => {
    const asked = { ...plan, questions: ["S1: does the discount end at midnight?"] };
    expect(planProblems(asked, analysis)).toEqual([]);
    expect(planPage({ product: "x", version: "1.0.0" } as Session, asked)).toContain("## Questions for a person\n\n- S1: does the discount");
  });

  test("evidence and notes with private data are refused, and the message gives the line and not the value", () => {
    const result: Result = { scenario: "S1", result: "remark", by: "agent", at: "", evidence: ["evidence/log.txt"], note: "Slow", screen: "It is only in the log" };
    const log = "All passed\nRUN C:/Users/ana/project";
    expect(resultProblems(result, plan, () => log)).toEqual(["evidence/log.txt:2 has private data: local path. Remove it first"]);
    expect(resultProblems({ ...result, note: "Sent to ana.silva@company.com.br" }, plan, () => "")).toEqual(["The note has private data: email. Remove it first"]);
    // The content of a picture is not text.
    expect(resultProblems({ ...result, evidence: ["evidence/a.png"] }, plan, () => log)).toEqual([]);
  });

  test("a result needs evidence inside the folder, and a note when it did not pass", () => {
    const result: Result = { scenario: "S1", result: "passed", by: "agent", at: "", evidence: ["evidence/a.png"], screen: "It is only in the log" };
    expect(resultProblems(result, plan, () => "")).toEqual([]);
    expect(resultProblems({ ...result, evidence: [] }, plan, () => "")).toHaveLength(1);
    expect(resultProblems(result, plan, () => null)).toHaveLength(1);
    for (const file of ["../a.png", "C:/a.png", "/a.png"]) expect(resultProblems({ ...result, evidence: [file] }, plan, () => "")).toHaveLength(1);
    expect(resultProblems({ ...result, result: "failed" }, plan, () => "")).toEqual(['A result "failed" needs a note that explains it', "A failure needs its origin: version, old, environment, test, unknown"]);
    expect(resultProblems({ ...result, result: "failed", note: "Wrong total", origin: "version" }, plan, () => "")).toEqual([]);
    expect(resultProblems({ ...result, result: "blocked", evidence: [], note: "No access", screen: undefined }, plan, () => "")).toEqual([]);
  });

  test("a result says if it was proved on the screen, with a picture, or why it was not", () => {
    const result: Result = { scenario: "S1", result: "passed", by: "agent", at: "", evidence: ["evidence/a.txt"] };
    const problems = (more: Partial<Result>) => resultProblems({ ...result, ...more }, plan, () => "");
    expect(problems({})).toEqual(["Say if it was proved on the screen: --screen, or --no-screen with the reason"]);
    expect(problems({ screen: true })).toEqual(["A proof on the screen needs a picture of it in the evidence"]);
    expect(problems({ screen: true, evidence: ["evidence/a.txt", "evidence/a.png"] })).toEqual([]);
    // A person can say what they saw, with no picture.
    expect(problems({ screen: true, by: "person" })).toEqual([]);
    expect(problems({ screen: "Only for ana.silva@company.com.br" })).toEqual(["The reason has private data: email. Remove it first"]);
  });

  test("the results start with what was not proved on the screen, and show an earlier result", () => {
    const at: Pick<Result, "by" | "at" | "evidence"> = { by: "agent", at: "", evidence: ["evidence/a.png"] };
    const session = { product: "x", version: "1.0.0", commits: { base: "", branch: "abcdef1234" } } as Session;
    const page = resultsPage(session, plan, [{ ...at, scenario: "S1", result: "failed", screen: true }, { ...at, scenario: "S1", result: "passed", screen: "20 at the same moment" }]);
    expect(page.split("## Results")[0]).toContain("20 at the same moment");
    expect(page).toContain("passed (before: failed) | agent | no |");
    expect(page).toContain("- S2, person:");
    // Results from before this rule do not say it, so nobody reads them as proved on the screen.
    expect(resultsPage(session, plan, [{ ...at, scenario: "S1", result: "passed" }])).toContain("Nobody said why");
    expect(resultsPage(session, plan, [{ ...at, scenario: "S1", result: "passed", screen: true }])).toContain("## Not proved on the screen\n\nNothing.");
  });

  test("the last result counts, and the status says what is missing and for whom", () => {
    const at = { by: "agent", at: "", evidence: [] } as const;
    const status = statusOf(plan, [{ ...at, evidence: [], scenario: "S1", result: "failed" }, { ...at, evidence: [], scenario: "S1", result: "passed" }]);
    expect(status).toMatchObject({ total: 2, tested: 1, results: { passed: ["S1"], failed: [] } });
    expect(status.missing.map(({ id, who }) => `${id} ${who}`)).toEqual(["S2 person"]);
  });
});

describe("end of a test session", () => {
  const done = (scenario: string, result: Result["result"] = "passed"): Result => ({ scenario, result, by: "agent", at: "", evidence: ["evidence/a.txt"] });
  const automation: Automation = {
    proposals: [
      { scenario: "S1", decision: "automate", reason: "It is a calculation", level: "unit", script: ["Buy one"], checks: ["The total is $10"] },
      { scenario: "S2", decision: "manual", reason: "Only a person can say if it is clear", limits: "A test can check the text, not if it is clear", prepare: ["An order"] },
    ],
  };

  test("every tested scenario needs a decision about its automation", () => {
    expect(automationProblems(automation, plan, [done("S1"), done("S2")], () => null)).toEqual([]);
    expect(automationProblems({ proposals: [automation.proposals[1]] }, plan, [done("S1")], () => null)).toEqual(["S1 was tested, but nothing says if it should be automated"]);
    // A blocked scenario was not tested, so nobody knows yet.
    expect(automationProblems({ proposals: [] }, plan, [done("S1", "blocked")], () => null)).toEqual([]);
  });

  test("a script, a manual case and an existing test need what the next person will use", () => {
    const problems = (proposal: object) => automationProblems({ proposals: [{ scenario: "S1", reason: "x", ...proposal }] }, plan, [], (file) => (file === "a.test.ts" ? 'test("adds the total")' : null));
    expect(problems({ decision: "automate", level: "e2e" })).toEqual(['S1: "automate" needs "script"', 'S1: "automate" needs "checks"']);
    expect(problems({ decision: "manual" })).toEqual(['S1: "manual" needs "limits"']);
    expect(problems({ decision: "exists" })).toEqual(['S1: "exists" needs "test"']);
    expect(problems({ decision: "exists", test: "a.test.ts > prices > adds the total" })).toEqual([]);
    for (const test of ["a.test.ts > another name", "b.test.ts > adds the total", "a.test.ts"]) expect(problems({ decision: "exists", test })).toEqual([expect.stringContaining("was not found")]);
    expect(problems({ decision: "automate", level: "screen", script: ["a"], checks: ["b"] })).toEqual(['S1: "level" must be one of: unit, integration, api, e2e']);
  });

  test("the page has the script to automate, and the manual case with its steps and limits", () => {
    const page = automationPage({ product: "x", version: "1.0.0" } as Session, plan, automation);
    const [automate, manual] = page.split("## Manual test cases");
    expect(automate).toContain("**Script**\n\n1. Buy one");
    expect(manual).toContain("**Limits:** A test can check the text");
    expect(manual).toContain("**Steps**\n\n1. Look\n\n**Expected:** $10");
  });

  test("a note for the documentation needs its proof", () => {
    const head = "| What is true | Kind | Proof |\n|---|---|---|\n";
    expect(notesProblems(`${head}| The discount ends at midnight | rule | S1 |`)).toEqual([]);
    expect(notesProblems(`${head}| The discount ends at midnight | rule | |`)).toHaveLength(1);
  });

  test("what was found while exploring is part of the plan", () => {
    const found = { ...plan, scenarios: [...plan.scenarios, { ...plan.scenarios[1]!, id: "S3", exploratory: true as const }] };
    expect(planProblems(found, analysis)).toEqual([]);
    expect(planPage({ product: "x", version: "1.0.0" } as Session, found)).toContain("impact I2, found while exploring");
  });
});

describe("check of a document", () => {
  // Built from parts, so this file does not look like it has a real token.
  const token = ["ghp", "a1B2c3D4e5F6g7H8i9J0k1L2"].join("_");

  test.each([
    ["local path", "Saved in C:\\Users\\ana\\report.pdf"],
    ["local path", "Saved in D:/work/report.pdf"],
    ["local path", "See /home/ana/report.pdf"],
    ["email", "Sent to ana.silva@company.com.br"],
    ["password or token", "Password: Abc12345"],
    ["password or token", "| senha | x |\nsenha = segredo"],
    ["password or token", `Used ${token} in the call`],
    ["password or token", "postgres://admin:hunter2@db:5432/app"],
    ["personal document", "CPF 123.456.789-09"],
  ])("finds a %s in %j", (kind, text) => {
    expect(findSensitive(text).map((finding) => finding.kind)).toEqual([kind]);
  });

  test.each([
    "Open https://assertyard.vercel.app/users/new and sign in",
    "Read docs/versions.md and src/lib/pricing.ts",
    "The account ana@example.com was used",
    "Password: required",
    "Password: whatever the person typed before",
    "password: ********",
    "postgres://postgres:***@localhost:5432/postgres",
    "Version 1.2.3, ratio 10:30, time 12:45:00",
  ])("accepts %j", (text) => {
    expect(findSensitive(text)).toEqual([]);
  });

  test("gives the line and never the value", () => {
    expect(findSensitive("Title\n\nToken: abc123def")).toEqual([{ line: 3, kind: "password or token" }]);
  });
});

test("a new skill file is on the board at the next visit, in the order of the work", async () => {
  const root = mkdtempSync(join(tmpdir(), "skills-"));
  const add = (folder: string, name: string) => {
    mkdirSync(join(root, name));
    writeFileSync(join(root, name, "SKILL.md"), read(folder));
  };
  try {
    add("check-document", "a-report");
    expect((await listSkills(root)).map(({ name }) => name)).toEqual(["a-report"]);
    add("analyse-branch", "b-analysis");
    expect((await listSkills(root)).map(({ name }) => name)).toEqual(["b-analysis", "a-report"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the board is off in the live site unless a setting turns it on", () => {
  expect(isBoardOn({ NODE_ENV: "production" })).toBe(false);
  expect(isBoardOn({ NODE_ENV: "production", QA_BOARD: "" })).toBe(false);
  expect(isBoardOn({ NODE_ENV: "production", QA_BOARD: "on" })).toBe(true);
  expect(isBoardOn({ NODE_ENV: "development" })).toBe(true);
});

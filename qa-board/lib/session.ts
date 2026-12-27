import { findSensitive, isText } from "./document.ts";
import type { Shape } from "./shape.ts";
import { shapeProblems } from "./shape.ts";
import { rowsOf, table } from "./table.ts";

/**
 * A test session is a folder. Every skill reads it and writes to it, so the work can continue
 * in another conversation or with another person.
 */
export interface Session {
  product: string;
  version: string;
  base: string;
  branch: string;
  /** The exact code that is tested. A branch can receive more commits during the session. */
  commits: { base: string; branch: string };
  /** What the person typed, to look for new commits later. */
  from?: { base: string; branch: string };
  /** The folder of the code, when it is not the folder where the commands run. */
  code?: string;
  startedAt: string;
}

export interface Impact {
  id: string;
  /** What can be different for a person who uses the product. */
  what: string;
  /** The changed files that led to it, as "path" or "path:line". */
  because: string[];
  risk: "high" | "medium" | "low";
  reason: string;
  item?: number;
}

export interface Analysis {
  summary: string;
  items: { id: number; title: string }[];
  impacts: Impact[];
  /** Changed files that need no test, such as documentation. */
  ignored: { file: string; reason: string }[];
  notChecked: string[];
}

export interface Scenario {
  id: string;
  impact: string;
  title: string;
  module: string;
  /** The backlog item that it tests. Without it, the scenario belongs to the version. */
  item?: number;
  /** For a scenario of the version: the items that it also covers. */
  related?: number[];
  who: "agent" | "person";
  why: string;
  steps: string[];
  expected: string;
  /** Found while testing, not planned before. */
  exploratory?: true;
}

export interface Plan {
  /** What to record before the update, to compare later. */
  before: string[];
  scenarios: Scenario[];
  /** Items that need no test of their own. */
  skipped: { item: number; reason: string }[];
  /** What no document answers. A person who knows the rule decides. */
  questions?: string[];
}

export const RESULTS = ["passed", "remark", "failed", "blocked"] as const;
/** Where a failure comes from. "old" also fails in the version before. */
export const ORIGINS = ["version", "old", "environment", "test", "unknown"] as const;
export interface Result {
  scenario: string;
  result: (typeof RESULTS)[number];
  by: "agent" | "person";
  at: string;
  /** Files inside the session folder. */
  evidence: string[];
  note?: string;
  origin?: (typeof ORIGINS)[number];
  /** true when it was proved on the screen. A text is the reason why it was not. */
  screen?: true | string;
  /** The script that the agent used, so anybody can repeat the test. */
  script?: string;
  noScript?: string;
}

export const LEVELS = ["unit", "integration", "api", "e2e"] as const;
export interface Proposal {
  scenario: string;
  /** "exists" when an automated test already proves it. */
  decision: "automate" | "exists" | "manual";
  reason: string;
  level?: (typeof LEVELS)[number];
  prepare?: string[];
  script?: string[];
  checks?: string[];
  test?: string;
  limits?: string;
}
export interface Automation {
  proposals: Proposal[];
}

const RISKS = ["high", "medium", "low"] as const;
const ANALYSIS: Shape = {
  summary: "text",
  items: { list: { id: "number", title: "text" } },
  impacts: { list: { id: "text", what: "text", because: "texts", risk: RISKS, reason: "text", item: "number?" } },
  ignored: { list: { file: "text", reason: "text" } },
  notChecked: "texts",
};
const PLAN: Shape = {
  before: "texts",
  scenarios: {
    list: {
      id: "text", impact: "text", title: "text", module: "text", item: "number?", related: "numbers?",
      who: ["agent", "person"], why: "text", steps: "texts", expected: "text", exploratory: "yes?",
    },
  },
  skipped: { list: { item: "number", reason: "text" } },
  questions: "texts?",
};

const AUTOMATION: Shape = {
  proposals: {
    list: {
      scenario: "text", decision: ["automate", "exists", "manual"], reason: "text", level: "text?",
      prepare: "texts?", script: "texts?", checks: "texts?", test: "text?", limits: "text?",
    },
  },
};

const repeated = (ids: string[]) => [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].map((id) => `${id} is used more than once`);
const fileOf = (reference: string) => reference.replace(/:\d+(-\d+)?$/, "");

/** Every impact comes from a changed file, and every changed file was looked at. */
export function analysisProblems(value: unknown, changedFiles: string[]): string[] {
  const shape = shapeProblems(value, ANALYSIS, "analysis");
  if (shape.length) return shape;
  const { impacts, ignored, items } = value as Analysis;
  const used = new Set([...impacts.flatMap(({ because }) => because.map(fileOf)), ...ignored.map(({ file }) => file)]);
  return [
    ...repeated(impacts.map(({ id }) => id)),
    ...impacts.filter(({ because }) => !because.length).map(({ id }) => `${id} does not say which change led to it`),
    ...[...used].filter((file) => !changedFiles.includes(file)).map((file) => `${file} is not one of the changed files`),
    ...changedFiles.filter((file) => !used.has(file)).map((file) => `${file} changed, but no impact and no reason to ignore it mentions it`),
    ...impacts.filter(({ item }) => item && !items.some(({ id }) => id === item)).map(({ id, item }) => `${id} points to item ${item}, which is not in the list of items`),
  ];
}

/** Every impact is tested, and every item has its own test or a reason not to have one. */
export function planProblems(value: unknown, { impacts, items }: Analysis): string[] {
  const shape = shapeProblems(value, PLAN, "plan");
  if (shape.length) return shape;
  const { scenarios, skipped } = value as Plan;
  const known = (id: number) => items.some((item) => item.id === id);
  return [
    ...repeated(scenarios.map(({ id }) => id)),
    ...scenarios.filter(({ steps }) => !steps.length).map(({ id }) => `${id} has no steps`),
    ...scenarios.filter(({ impact }) => !impacts.some(({ id }) => id === impact)).map(({ id, impact }) => `${id} points to impact ${impact}, which does not exist`),
    ...impacts.filter(({ id }) => !scenarios.some(({ impact }) => impact === id)).map(({ id }) => `Impact ${id} has no scenario`),
    ...scenarios.flatMap(({ id, item, related = [] }) => [item ?? [], related].flat().filter((other) => !known(other)).map((other) => `${id} points to item ${other}, which is not in the analysis`)),
    ...scenarios.filter(({ item, related }) => item && related?.length).map(({ id }) => `${id} has both an item and related items. Use only one`),
    ...items
      .filter(({ id }) => !scenarios.some(({ item }) => item === id) && !skipped.some(({ item }) => item === id))
      .map(({ id }) => `Item ${id} has no scenario of its own and no reason to skip it`),
  ];
}

/** Every tested scenario has a decision, and each decision has what the next person needs. `readFile` returns null when a file of the product does not exist. */
export function automationProblems(value: unknown, plan: Plan, results: Result[], readFile: (file: string) => string | null): string[] {
  const shape = shapeProblems(value, AUTOMATION, "automation");
  if (shape.length) return shape;
  const { proposals } = value as Automation;
  const tested = new Set(results.filter(({ result }) => result !== "blocked").map(({ scenario }) => scenario));
  const isInCode = (test: string) => {
    const [file = "", ...names] = test.split(" > ");
    return names.length > 0 && Boolean(readFile(file)?.includes(names.at(-1)!));
  };
  const needs = {
    automate: ["level", "script", "checks"],
    exists: ["test"],
    manual: ["limits"],
  } as const;
  return [
    ...repeated(proposals.map(({ scenario }) => scenario)),
    ...proposals.filter(({ scenario }) => !plan.scenarios.some(({ id }) => id === scenario)).map(({ scenario }) => `The plan has no scenario ${scenario}`),
    ...plan.scenarios.filter(({ id }) => tested.has(id) && !proposals.some(({ scenario }) => scenario === id)).map(({ id }) => `${id} was tested, but nothing says if it should be automated`),
    ...proposals.flatMap((proposal) => needs[proposal.decision].filter((field) => !proposal[field]?.length).map((field) => `${proposal.scenario}: "${proposal.decision}" needs "${field}"`)),
    ...proposals.filter(({ test }) => test && !isInCode(test)).map(({ scenario, test }) => `${scenario}: the test "${test}" was not found. Write it as "path of the file > name in the code"`),
    ...proposals.filter(({ level }) => level && !LEVELS.includes(level)).map(({ scenario }) => `${scenario}: "level" must be one of: ${LEVELS.join(", ")}`),
  ];
}

/** The notes for the documentation: what is true, its kind and its proof. */
export const notesProblems = (markdown: string): string[] =>
  rowsOf(markdown)
    .filter((cells) => cells.length !== 3 || cells.some((cell) => !cell))
    .map(([fact = ""]) => `The note "${fact.slice(0, 60)}" needs three cells: what is true, its kind and its proof`);

/** `readFile` returns null when the file does not exist. */
export function resultProblems(result: Result, plan: Plan, readFile: (file: string) => string | null): string[] {
  const { scenario, note, origin, screen, script, noScript } = result;
  const evidence = [...result.evidence, script ?? []].flat();
  const outside = (file: string) => /^([a-z]:|[\\/])|(^|[\\/])\.\.([\\/]|$)/i.test(file);
  const files = evidence.map((file) => ({ file, text: outside(file) ? null : readFile(file) }));
  return [
    ...(plan.scenarios.some(({ id }) => id === scenario) ? [] : [`The plan has no scenario ${scenario}`]),
    ...(RESULTS.includes(result.result) ? [] : [`The result must be one of: ${RESULTS.join(", ")}`]),
    ...(["agent", "person"].includes(result.by) ? [] : ["Say who tested: agent or person"]),
    ...(result.result !== "passed" && !note ? [`A result "${result.result}" needs a note that explains it`] : []),
    ...(result.result === "failed" && !origin ? [`A failure needs its origin: ${ORIGINS.join(", ")}`] : []),
    ...(origin && !ORIGINS.includes(origin) ? [`The origin must be one of: ${ORIGINS.join(", ")}`] : []),
    ...(result.result !== "blocked" && !result.evidence.length ? ["A result needs evidence. Without it, nobody can check the test"] : []),
    ...(result.result !== "blocked" && !screen ? ["Say if it was proved on the screen: --screen, or --no-screen with the reason"] : []),
    ...(screen === true && result.by === "agent" && !evidence.some((file) => /\.(png|jpe?g|webp)$/i.test(file)) ? ["A proof on the screen needs a picture of it in the evidence"] : []),
    ...(result.result !== "blocked" && result.by === "agent" && !script && !noScript ? ["Give the script of the test: --script, or --no-script with the reason"] : []),
    ...files.filter(({ text }) => text === null).map(({ file }) => `The evidence ${file} is not in the session folder`),
    ...files.flatMap(({ file, text }) => (text && isText(file) ? findSensitive(text).map(({ line, kind }) => `${file}:${line} has private data: ${kind}. Remove it first`) : [])),
    ...findSensitive(note ?? "").map(({ kind }) => `The note has private data: ${kind}. Remove it first`),
    ...findSensitive([screen, noScript].filter((text) => typeof text === "string").join("\n")).map(({ kind }) => `The reason has private data: ${kind}. Remove it first`),
  ];
}

export interface Task {
  /** A number is an item that exists. A text is the title of an item to create for the version. */
  parent: number | string;
  title: string;
  related: number[];
  scenarios: string[];
}

/** Tests of an item go inside that item. The other ones go inside one item for the version, one task for each module. */
export function tasksOf({ version }: Session, { items }: Analysis, { scenarios }: Plan): Task[] {
  // A fix can be tested before it has a version. Then there is no release to write notes for.
  const release = /^v?\d+(\.\d+)+/.test(version);
  const parent = release ? `Release testing: version ${version}` : `Testing: ${version}`;
  const ofVersion = scenarios.filter(({ item }) => !item);
  const modules = [...new Set(ofVersion.map(({ module }) => module))];
  return [
    ...items.map(({ id, title }) => ({ parent: id, title: `Test: ${title}`, related: [], scenarios: scenarios.filter(({ item }) => item === id).map((scenario) => scenario.id) })),
    ...modules.map((module) => {
      const own = ofVersion.filter((scenario) => scenario.module === module);
      return { parent, title: `Test ${module}`, related: [...new Set(own.flatMap(({ related = [] }) => related))], scenarios: own.map(({ id }) => id) };
    }),
    ...(release ? [{ parent, title: "Write the release notes and attach the final report", related: [], scenarios: [] }] : []),
  ].filter((task) => task.scenarios.length || typeof task.parent === "string");
}

/** The last result of each scenario counts. The earlier ones stay in the file, so a retest is visible. */
export function statusOf(plan: Plan, results: Result[]) {
  const last = new Map(results.map((result) => [result.scenario, result]));
  const tested = plan.scenarios.filter(({ id }) => last.has(id));
  return {
    total: plan.scenarios.length,
    tested: tested.length,
    results: Object.fromEntries(RESULTS.map((name) => [name, tested.filter(({ id }) => last.get(id)!.result === name).map(({ id }) => id)])) as Record<Result["result"], string[]>,
    missing: plan.scenarios.filter(({ id }) => !last.has(id)),
    offScreen: tested.flatMap(({ id }) => {
      const { result, screen } = last.get(id)!;
      return result === "blocked" || screen === true ? [] : [{ id, reason: screen }];
    }),
  };
}

/** What was tested, for a person to read. It starts with what was not proved on the screen. */
export function resultsPage({ product, version, commits }: Session, plan: Plan, results: Result[]): string {
  const { total, tested, missing, offScreen } = statusOf(plan, results);
  const title = (id: string) => plan.scenarios.find((scenario) => scenario.id === id)!.title;
  const rows = plan.scenarios.flatMap(({ id }) => {
    const all = results.filter(({ scenario }) => scenario === id);
    const last = all.at(-1);
    if (!last) return [];
    const before = all.slice(0, -1).map(({ result }) => result);
    const result = before.length ? `${last.result} (before: ${before.join(", ")})` : last.result;
    return [[id, title(id), result, last.by, last.screen === true ? "yes" : "no", [...last.evidence, last.script ?? []].flat().map((file) => `\`${file}\``).join(", "), last.note ?? ""]];
  });
  return `# Results of ${product} ${version}

${tested} of ${total} scenarios tested, at commit \`${commits.branch.slice(0, 7)}\`.

## Not proved on the screen

${offScreen.length ? table(["Id", "What it proves", "Why not on the screen"], offScreen.map(({ id, reason }) => [id, title(id), reason ?? "Nobody said why"])) : "Nothing."}

## Results

${rows.length ? table(["Id", "What it proves", "Result", "Tested by", "On the screen", "Evidence", "Note"], rows) : "Nothing was tested yet."}

## Not tested

${missing.map(({ id, who, title }) => `- ${id}, ${who}: ${title}`).join("\n") || "Nothing."}
`;
}

export const analysisPage = ({ product, version, base, branch, commits }: Session, { summary, items, impacts, ignored, notChecked }: Analysis) => `# What to test in ${product} ${version}

Changes from \`${base}\` (\`${commits.base.slice(0, 7)}\`) to \`${branch}\` (\`${commits.branch.slice(0, 7)}\`). ${summary}

## Impacts

${table(["Id", "Risk", "What can be affected", "Why this risk", "Change that led to it", "Item"], RISKS.flatMap((risk) => impacts.filter((impact) => impact.risk === risk)).map(({ id, risk, what, reason, because, item }) => [id, risk, what, reason, because.map((file) => `\`${file}\``).join(", "), item ? `${item}` : "none"]))}

## Items in this version

${items.length ? items.map(({ id, title }) => `- ${id}: ${title}`).join("\n") : "None were found in the commits."}

## Changed files that need no test

${ignored.length ? table(["File", "Reason"], ignored.map(({ file, reason }) => [`\`${file}\``, reason])) : "None."}

## Not checked

${notChecked.length ? notChecked.map((text) => `- ${text}`).join("\n") : "Nothing was left out."}
`;

export const planPage = ({ product, version }: Session, { before, scenarios, skipped, questions = [] }: Plan) => `# Test plan of ${product} ${version}

${scenarios.length} scenarios: ${scenarios.filter(({ who }) => who === "agent").length} for the agent and ${scenarios.filter(({ who }) => who === "person").length} for the person.

## Record before the update

${before.length ? before.map((text) => `- [ ] ${text}`).join("\n") : "Nothing to compare."}
${(["person", "agent"] as const)
  .map((who) => {
    const own = scenarios.filter((scenario) => scenario.who === who);
    return `\n## ${who === "person" ? "For the person" : "For the agent"}\n\n${own.map((scenario) => `### ${scenario.id}. ${scenario.title}\n\n${scenario.item ? `Item ${scenario.item}` : `Version, ${scenario.module}`}, impact ${scenario.impact}${scenario.exploratory ? ", found while exploring" : ""}. ${scenario.why}\n\n${scenario.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\n**Expected:** ${scenario.expected}`).join("\n\n") || "Nothing."}\n`;
  })
  .join("")}
## Items with no test of their own

${skipped.length ? skipped.map(({ item, reason }) => `- ${item}: ${reason}`).join("\n") : "None."}

## Questions for a person

${questions.length ? questions.map((text) => `- ${text}`).join("\n") : "None."}
`;

const list = (items: string[] = []) => items.map((item, index) => `${index + 1}. ${item}`).join("\n") || "Nothing.";

/** Scripts for whoever automates, and test cases for whoever tests by hand. */
export function automationPage({ product, version }: Session, { scenarios }: Plan, { proposals }: Automation): string {
  const section = (title: string, decision: Proposal["decision"], body: (proposal: Proposal, scenario: Scenario) => string) => {
    const own = proposals.filter((proposal) => proposal.decision === decision);
    const texts = own.map((proposal) => {
      const scenario = scenarios.find(({ id }) => id === proposal.scenario)!;
      return `### ${scenario.id}. ${scenario.title}\n\n${proposal.reason}\n\n${body(proposal, scenario)}`;
    });
    return `## ${title}\n\n${texts.join("\n\n") || "Nothing."}\n`;
  };
  return [
    `# What to automate after ${product} ${version}\n`,
    section("To automate", "automate", ({ level, prepare, script, checks }) => `**Level:** ${level}\n\n**Prepare**\n\n${list(prepare)}\n\n**Script**\n\n${list(script)}\n\n**Checks**\n\n${list(checks)}`),
    section("Manual test cases", "manual", ({ prepare, limits }, { steps, expected }) => `**Limits:** ${limits}\n\n**Before**\n\n${list(prepare)}\n\n**Steps**\n\n${list(steps)}\n\n**Expected:** ${expected}`),
    section("Already automated", "exists", ({ test }) => `**Test:** \`${test}\``),
  ].join("\n");
}

export const tasksPage = (tasks: Task[]) => `# Tasks to create

Nothing was created yet. A person approves this list first.

${table(["Inside", "Task", "Scenarios", "Related items"], tasks.map(({ parent, title, scenarios, related }) => [`${parent}`, title, scenarios.join(", ") || "none", related.join(", ") || "none"]))}
`;

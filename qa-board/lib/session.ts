import { findSensitive, isText } from "./document.ts";
import type { Shape } from "./shape.ts";
import { shapeProblems } from "./shape.ts";
import { table } from "./table.ts";

/**
 * A test session is a folder. Every skill reads it and writes to it, so the work can continue
 * in another conversation or with another person.
 */
export interface Session {
  product: string;
  version: string;
  base: string;
  branch: string;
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
export interface Result {
  scenario: string;
  result: (typeof RESULTS)[number];
  by: "agent" | "person";
  at: string;
  /** Files inside the session folder. */
  evidence: string[];
  note?: string;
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
      who: ["agent", "person"], why: "text", steps: "texts", expected: "text",
    },
  },
  skipped: { list: { item: "number", reason: "text" } },
  questions: "texts?",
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

/** `readFile` returns null when the file does not exist. */
export function resultProblems(result: Result, plan: Plan, readFile: (file: string) => string | null): string[] {
  const { scenario, evidence, note } = result;
  const outside = (file: string) => /^([a-z]:|[\\/])|(^|[\\/])\.\.([\\/]|$)/i.test(file);
  const files = evidence.map((file) => ({ file, text: outside(file) ? null : readFile(file) }));
  return [
    ...(plan.scenarios.some(({ id }) => id === scenario) ? [] : [`The plan has no scenario ${scenario}`]),
    ...(RESULTS.includes(result.result) ? [] : [`The result must be one of: ${RESULTS.join(", ")}`]),
    ...(["agent", "person"].includes(result.by) ? [] : ["Say who tested: agent or person"]),
    ...(result.result !== "passed" && !note ? [`A result "${result.result}" needs a note that explains it`] : []),
    ...(result.result !== "blocked" && !evidence.length ? ["A result needs evidence. Without it, nobody can check the test"] : []),
    ...files.filter(({ text }) => text === null).map(({ file }) => `The evidence ${file} is not in the session folder`),
    ...files.flatMap(({ file, text }) => (text && isText(file) ? findSensitive(text).map(({ line, kind }) => `${file}:${line} has private data: ${kind}. Remove it first`) : [])),
    ...findSensitive(note ?? "").map(({ kind }) => `The note has private data: ${kind}. Remove it first`),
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
  };
}

export const analysisPage = ({ product, version, base, branch }: Session, { summary, items, impacts, ignored, notChecked }: Analysis) => `# What to test in ${product} ${version}

Changes from \`${base}\` to \`${branch}\`. ${summary}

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
    return `\n## ${who === "person" ? "For the person" : "For the agent"}\n\n${own.map((scenario) => `### ${scenario.id}. ${scenario.title}\n\n${scenario.item ? `Item ${scenario.item}` : `Version, ${scenario.module}`}, impact ${scenario.impact}. ${scenario.why}\n\n${scenario.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\n**Expected:** ${scenario.expected}`).join("\n\n") || "Nothing."}\n`;
  })
  .join("")}
## Items with no test of their own

${skipped.length ? skipped.map(({ item, reason }) => `- ${item}: ${reason}`).join("\n") : "None."}

## Questions for a person

${questions.length ? questions.map((text) => `- ${text}`).join("\n") : "None."}
`;

export const tasksPage = (tasks: Task[]) => `# Tasks to create

Nothing was created yet. A person approves this list first.

${table(["Inside", "Task", "Scenarios", "Related items"], tasks.map(({ parent, title, scenarios, related }) => [`${parent}`, title, scenarios.join(", ") || "none", related.join(", ") || "none"]))}
`;

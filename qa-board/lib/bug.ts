import { findSensitive } from "./document.ts";
import { statusOf, type Plan, type Result, type Session } from "./session.ts";
import { shapeProblems, type Shape } from "./shape.ts";

/** Everything that a developer needs to repeat a bug without asking anything. */
export interface Bug {
  id: string;
  scenario: string;
  title: string;
  severity: "high" | "medium" | "low";
  environment: string;
  /** How many times it failed, of how many attempts. */
  frequency: string;
  steps: string[];
  expected: string;
  actual: string;
  /** Files in the session folder: pictures, answers and logs. */
  evidence: string[];
  /** A script that shows the bug alone, its command, and what it printed. */
  script?: string;
  run?: string;
  output?: string;
  noScript?: string;
  cause: string;
  proved?: true;
  /** What shows that the cause is right, or what is missing to prove it. */
  proof: string;
  /** The lines that decide it, as "path:line". */
  where: string[];
  fix?: string;
  fixRisk?: string;
  /** The test that fails today and passes with the fix. */
  fixTest?: string;
  noFix?: string;
}

const BUGS: Shape = {
  bugs: {
    list: {
      id: "text", scenario: "text", title: "text", severity: ["high", "medium", "low"], environment: "text", frequency: "text",
      steps: "texts", expected: "text", actual: "text", evidence: "texts",
      script: "text?", run: "text?", output: "text?", noScript: "text?",
      cause: "text", proved: "yes?", proof: "text", where: "texts",
      fix: "text?", fixRisk: "text?", fixTest: "text?", noFix: "text?",
    },
  },
};

type ReadFile = (file: string) => string | null;

/** The failures of the product. A wrong environment or a wrong test is not a bug for a developer. */
export const failuresOf = (plan: Plan, results: Result[]): string[] =>
  statusOf(plan, results).results.failed.filter((id) => !["environment", "test"].includes(results.findLast(({ scenario }) => scenario === id)!.origin ?? ""));

export const withoutBug = (plan: Plan, results: Result[], bugs: Bug[]): string[] => failuresOf(plan, results).filter((id) => !bugs.some(({ scenario }) => scenario === id));

/** `readSession` and `readCode` return null when the file does not exist. */
export function bugProblems(value: unknown, plan: Plan, results: Result[], readSession: ReadFile, readCode: ReadFile): string[] {
  const shape = shapeProblems(value, BUGS, "bugs");
  if (shape.length) return shape;
  const { bugs } = value as { bugs: Bug[] };
  return [
    ...bugs.filter(({ id }, index) => bugs.findIndex((bug) => bug.id === id) !== index).map(({ id }) => `${id} is used more than once`),
    ...withoutBug(plan, results, bugs).map((id) => `${id} failed, but no bug explains it`),
    ...bugs.flatMap((bug) => {
      const { id, scenario, steps, evidence, script, run, output, noScript, proved, where, fix, fixRisk, fixTest, noFix } = bug;
      const files = [...evidence, script ?? [], output ?? []].flat();
      const lines = where.map((place) => ({ place, file: place.replace(/:\d+(-\d+)?$/, ""), line: Number(/:(\d+)(-\d+)?$/.exec(place)?.[1]) }));

      return [
        ...(plan.scenarios.some((other) => other.id === scenario) ? [] : [`the plan has no scenario ${scenario}`]),
        ...(/^[\w-]+$/.test(id) ? [] : ['"id" becomes the name of a file, so use only letters, numbers and "-"']),
        ...(steps.length ? [] : ["it needs the steps"]),
        ...(evidence.length ? [] : ["it needs evidence"]),
        ...(script ? (run && output ? [] : ['a script needs "run", the command, and "output", the file with what it printed']) : noScript ? [] : ['it needs "script", or "noScript" with the reason']),
        ...(script && run && !run.includes(script.split("/").at(-1)!) ? [`the command in "run" does not run ${script}`] : []),
        ...files.filter((file) => readSession(file) === null).map((file) => `${file} is not in the session folder`),
        ...(proved && !where.length ? ['a proved cause needs "where", the lines that decide it'] : []),
        ...lines.filter(({ file, line }) => !line || (readCode(file)?.split("\n").length ?? 0) < line).map(({ place }) => `the code has no line ${place}`),
        ...(fix ? (fixRisk && fixTest ? [] : ['a suggested fix needs "fixRisk" and "fixTest"']) : noFix ? [] : ['it needs "fix", or "noFix" with the reason']),
        ...findSensitive(JSON.stringify(bug, null, 1)).map(({ kind }) => `it has private data: ${kind}. Remove it first`),
        ...[script, output].filter((file) => file !== undefined).flatMap((file) => findSensitive(readSession(file) ?? "").map(({ line, kind }) => `${file}:${line} has private data: ${kind}. Remove it first`)),
      ].map((problem) => `${id}: ${problem}`);
    }),
  ];
}

// Four marks, because a script can have three of them inside.
const code = (text: string, language = "") => `\`\`\`\`${language}\n${text.trimEnd()}\n\`\`\`\``;
const numbered = (items: string[]) => items.map((item, index) => `${index + 1}. ${item}`).join("\n");

/** The text of the item in the backlog. The script is inside it, because the session folder stays on one computer. */
export function bugPage({ product, version, commits }: Session, bug: Bug, readSession: ReadFile): string {
  const { title, severity, environment, frequency, steps, expected, actual, evidence, script, run, output, noScript, cause, proved, proof, where, fix, fixRisk, fixTest, noFix } = bug;
  return `# ${title}

- **Version:** ${product} ${version}, commit \`${commits.branch.slice(0, 7)}\`
- **Environment:** ${environment}
- **Severity:** ${severity}
- **How often:** ${frequency}

## Repeat it

${numbered(steps)}

**Expected:** ${expected}

**Actual:** ${actual}

## Repeat it with a script

${script && run && output ? `Save it as \`${script.split("/").at(-1)}\` and run:\n\n${code(run)}\n\n${code(readSession(script) ?? "", /\.[cm]?[jt]s$/.test(script) ? "js" : "")}\n\nIt printed:\n\n${code(readSession(output) ?? "")}` : `There is no script. ${noScript}`}

## Why it happens

${proved ? "**Proved.**" : "**Probable, not proved.**"} ${cause}

${where.map((place) => `- \`${place}\``).join("\n")}

${proved ? "How it was proved" : "What is missing to prove it"}: ${proof}

## Suggested fix

${fix ? `It was not applied. The developer decides.\n\n${fix}\n\n**What it can affect:** ${fixRisk}\n\n**The test that protects it:** ${fixTest}` : `None. ${noFix}`}

## Evidence to attach

${[...evidence, script ?? [], output ?? []].flat().map((file) => `- \`${file}\``).join("\n")}
`;
}

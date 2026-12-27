// The files of a test session. The skills run this, and a person can run it too.
//   start  <folder> --product <name> --version <number> --base <branch> --branch <branch>
//   update <folder>             takes the new commits of the branch into the session
//   check  <folder>             checks analysis.json and plan.json, and writes pages that a person can read
//   result <folder> <scenario> <passed|remark|failed|blocked> --by <agent|person> <--screen|--no-screen <reason>> [--evidence <file>]... [--note <text>] [--origin <version|old|environment|test|unknown>]
//   status <folder>             what was tested and what is missing
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { analysisPage, analysisProblems, automationPage, automationProblems, notesProblems, planPage, planProblems, resultProblems, resultsPage, statusOf, tasksOf, tasksPage, type Analysis, type Automation, type Plan, type Result, type Session } from "../lib/session.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    product: { type: "string" }, version: { type: "string" }, base: { type: "string" }, branch: { type: "string" },
    by: { type: "string" }, note: { type: "string" }, origin: { type: "string" }, screen: { type: "boolean" }, "no-screen": { type: "string" }, evidence: { type: "string", multiple: true, default: [] },
  },
});
const [command, folder, scenario, outcome] = positionals;

function stop(problems: string[]): never {
  console.error(problems.map((problem) => `- ${problem}`).join("\n"));
  process.exit(1);
}
if (!folder) stop(["Usage: session.ts <start|update|check|result|status> <folder> ..."]);

const path = (file: string) => join(folder, file);
function read<T>(file: string): T {
  if (!existsSync(path(file))) stop([`${file} is not in ${folder}`]);
  try {
    return JSON.parse(readFileSync(path(file), "utf8"));
  } catch (error) {
    return stop([`${file} is not valid JSON: ${(error as Error).message}`]);
  }
}
const readResults = (): Result[] =>
  existsSync(path("results.jsonl")) ? readFileSync(path("results.jsonl"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];

const git = (...args: string[]) => execFileSync("git", ["-c", "core.quotepath=off", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

function commitsOf({ base, branch }: Pick<Session, "base" | "branch">): Session["commits"] {
  try {
    const commit = (name: string) => git("rev-parse", "--verify", "--end-of-options", `${name}^{commit}`);
    return { base: commit(base), branch: commit(branch) };
  } catch {
    return stop([`Git could not find ${base} or ${branch}. Run this in the folder of the product, with both branches up to date`]);
  }
}

function changedFiles({ commits }: Session): string[] {
  try {
    // Three dots: only what the branch changed, not what arrived in the base after it.
    return git("diff", "--name-only", `${commits.base}...${commits.branch}`, "--").split("\n").filter(Boolean);
  } catch {
    return stop([`Git could not compare ${commits.base} and ${commits.branch}. Run this in the folder of the product, with both branches up to date`]);
  }
}

if (command === "start") {
  const { product, version, base, branch } = values;
  if (!product || !version || !base || !branch) stop(["Give the product, the version, the base and the branch"]);
  if (existsSync(path("session.json"))) stop([`${folder} already has a session. Continue it, or use another folder`]);
  const session: Session = { product, version, base, branch, commits: commitsOf({ base, branch }), startedAt: new Date().toISOString() };
  const files = changedFiles(session);
  mkdirSync(path("evidence"), { recursive: true });
  writeFileSync(path("session.json"), `${JSON.stringify(session, null, 2)}\n`);
  writeFileSync(path("decisions.md"), "# Decisions\n\nWho decided what, when and why.\n");
  console.log(`${files.length} changed files:\n${files.join("\n")}`);
} else if (command === "update") {
  const session = read<Session>("session.json");
  const commits = commitsOf(session);
  const added = git("log", "--oneline", `${session.commits.branch}..${commits.branch}`, "--");
  writeFileSync(path("session.json"), `${JSON.stringify({ ...session, commits }, null, 2)}\n`);
  console.log(added ? `New commits in the session:\n${added}` : "The branch has no new commits");
} else if (command === "check") {
  const session = read<Session>("session.json");
  const analysis = read<Analysis>("analysis.json");
  const problems = analysisProblems(analysis, changedFiles(session));
  if (problems.length) stop(problems);
  writeFileSync(path("analysis.md"), analysisPage(session, analysis));
  console.log(`analysis.md: ${analysis.impacts.length} impacts`);
  if (existsSync(path("plan.json"))) {
    const plan = read<Plan>("plan.json");
    const wrong = planProblems(plan, analysis);
    if (wrong.length) stop(wrong);
    writeFileSync(path("plan.md"), planPage(session, plan));
    writeFileSync(path("tasks.md"), tasksPage(tasksOf(session, analysis, plan)));
    console.log(`plan.md: ${plan.scenarios.length} scenarios\ntasks.md: the tasks to create, after a person approves them`);
    if (existsSync(path("automation.json"))) {
      const automation = read<Automation>("automation.json");
      const gaps = automationProblems(automation, plan, readResults(), (file) => (existsSync(file) ? readFileSync(file, "utf8") : null));
      if (gaps.length) stop(gaps);
      writeFileSync(path("automation.md"), automationPage(session, plan, automation));
      console.log(`automation.md: ${automation.proposals.length} proposals`);
    }
  }
  if (existsSync(path("documentation.md"))) {
    const gaps = notesProblems(readFileSync(path("documentation.md"), "utf8"));
    if (gaps.length) stop(gaps);
  }
} else if (command === "result") {
  const result = { scenario, result: outcome, by: values.by, at: new Date().toISOString(), evidence: values.evidence, note: values.note, origin: values.origin, screen: values.screen || values["no-screen"]?.trim() } as Result;
  const plan = read<Plan>("plan.json");
  const problems = resultProblems(result, plan, (file) => (existsSync(path(file)) ? readFileSync(path(file), "utf8") : null));
  if (problems.length) stop(problems);
  // One line for each result, only added: two people can test at the same time and nothing is lost.
  appendFileSync(path("results.jsonl"), `${JSON.stringify(result)}\n`);
  writeFileSync(path("results.md"), resultsPage(read<Session>("session.json"), plan, readResults()));
  console.log(`${scenario}: ${outcome}`);
} else if (command === "status") {
  const { product, version, base, branch, commits } = read<Session>("session.json");
  console.log(`${product} ${version}, commit ${commits.branch.slice(0, 7)}`);
  if (commitsOf({ base, branch }).branch !== commits.branch) console.log(`${branch} has other commits now. This session is about ${commits.branch.slice(0, 7)}`);
  if (!existsSync(path("analysis.json"))) console.log("Next: analyse the branch");
  else if (!existsSync(path("plan.json"))) console.log("Next: plan the tests");
  else {
    const plan = read<Plan>("plan.json");
    const { total, tested, results, missing, offScreen } = statusOf(plan, readResults());
    writeFileSync(path("results.md"), resultsPage(read<Session>("session.json"), plan, readResults()));
    console.log(`${tested} of ${total} scenarios tested`);
    for (const [name, ids] of Object.entries(results)) if (ids.length) console.log(`${name}: ${ids.join(", ")}`);
    for (const { id, reason } of offScreen) console.log(`not on the screen: ${id}. ${reason ?? "Nobody said why. Prove it on the screen, or record it again with the reason"}`);
    for (const { id, who, title } of missing) console.log(`missing, ${who}: ${id} ${title}`);
    const next = [["automation.json", "say what to automate"], ["release-notes.md", "suggest the release notes"]].find(([file]) => !existsSync(path(file!)));
    if (!missing.length && next) console.log(`Next: ${next[1]}`);
  }
} else {
  stop(["Usage: session.ts <start|update|check|result|status> <folder> ..."]);
}

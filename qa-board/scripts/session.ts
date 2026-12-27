// The files of a test session. The skills run this, and a person can run it too.
//   start  [folder] --base <branch> --branch <branch> [--product <name>] [--version <number>]
//          A branch is a name, a link in the repository or a folder of the project. The product and the version are found in the code
//   update <folder>             takes the new commits of the branch into the session
//   check  <folder>             checks the files of the session, and writes pages that a person can read
//   result <folder> <scenario> <passed|remark|failed|blocked> --by <agent|person> <--screen|--no-screen <reason>> <--script <file>|--no-script <reason>>
//          [--evidence <file>]... [--note <text>] [--origin <version|old|environment|test|unknown>]
//   status <folder>             what was tested and what is missing
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { bugPage, bugProblems, withoutBug, type Bug } from "../lib/bug.ts";
import { analysisPage, analysisProblems, automationPage, automationProblems, notesProblems, planPage, planProblems, resultProblems, resultsPage, statusOf, tasksOf, tasksPage, type Analysis, type Automation, type Plan, type Result, type Session } from "../lib/session.ts";
import { slug } from "../lib/source.ts";
import { describeCode, findCode, git, type Code } from "./code.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    product: { type: "string" }, version: { type: "string" }, base: { type: "string" }, branch: { type: "string" },
    by: { type: "string" }, note: { type: "string" }, origin: { type: "string" }, screen: { type: "boolean" }, "no-screen": { type: "string" }, script: { type: "string" }, "no-script": { type: "string" },
    evidence: { type: "string", multiple: true, default: [] },
  },
});
const [command, given, scenario, outcome] = positionals;
const SESSIONS = "qa-sessions";
const USAGE = "Usage: session.ts <start|update|check|result|status> <folder> ...";

function stop(problems: string[]): never {
  console.error(problems.map((problem) => `- ${problem}`).join("\n"));
  process.exit(1);
}
if (!given && command !== "start") stop([USAGE]);
let folder = given ?? "";

const path = (file: string) => join(folder, file);
function read<T>(file: string): T {
  if (!existsSync(path(file))) stop([`${file} is not in ${folder}`]);
  try {
    return JSON.parse(readFileSync(path(file), "utf8"));
  } catch (error) {
    return stop([`${file} is not valid JSON: ${(error as Error).message}`]);
  }
}
const readFile = (file: string) => (existsSync(file) ? readFileSync(file, "utf8") : null);
const readSession = (file: string) => readFile(path(file));
const readResults = (): Result[] =>
  existsSync(path("results.jsonl")) ? readFileSync(path("results.jsonl"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];

function codeOf(base: string, branch: string): Code {
  try {
    return findCode(base, branch, `${SESSIONS}/code`);
  } catch (error) {
    return stop([(error as Error).message]);
  }
}
/** The code of the session, not what is open in the folder now. */
const readCode = ({ code = ".", commits }: Session) => (file: string) => {
  try {
    return git(code, "show", `${commits.branch}:${file}`);
  } catch {
    return readFile(join(code, file));
  }
};
/** A session from before the links keeps only the names of the branches. */
const typedIn = ({ from, base, branch }: Session) => from ?? { base, branch };

function changedFiles({ commits, code = "." }: Session): string[] {
  try {
    // Three dots: only what the branch changed, not what arrived in the base after it.
    return git(code, "diff", "--name-only", `${commits.base}...${commits.branch}`, "--").split("\n").filter(Boolean);
  } catch {
    return stop([`Git could not compare ${commits.base.slice(0, 7)} and ${commits.branch.slice(0, 7)}. They need to be in the same project`]);
  }
}
/** The status also works with no network, or when the branch was deleted after it was merged. */
function latest(session: Session): string {
  const { base, branch } = typedIn(session);
  try {
    return findCode(base, branch, `${SESSIONS}/code`).branch.commit;
  } catch {
    return session.commits.branch;
  }
}
const short = (commit: string) => commit.slice(0, 7);

if (command === "start") {
  if (!values.base || !values.branch) stop(["Give the main branch and the new branch"]);
  const code = codeOf(values.base, values.branch);
  const { base, branch } = code;
  const about = describeCode(code);
  const { product, version, from } = { product: values.product ?? about.product, version: values.version ?? about.version, from: values.version ? "you" : about.from };
  const commits = { base: base.commit, branch: branch.commit };
  const isSame = (session: Session) => session.commits.base === commits.base && session.commits.branch === commits.branch;
  const previous = (): Session | null => (existsSync(path("session.json")) ? read<Session>("session.json") : null);

  // The same version can be tested again with other code, so that is another session.
  if (!given) {
    folder = `${SESSIONS}/${slug(product)}-${slug(version)}`;
    const found = previous();
    if (found && !isSame(found)) folder += `-${short(commits.branch)}`;
  }
  const found = previous();
  if (found && !isSame(found)) stop([`${folder} already has a session of other code. Use another folder`]);
  const session: Session = found ?? {
    product, version, base: base.name, branch: branch.name, commits, from: { base: values.base, branch: values.branch },
    ...(code.folder !== "." && { code: code.folder }), startedAt: new Date().toISOString(),
  };
  const files = changedFiles(session);
  if (!files.length) stop([`${branch.name} changes nothing that is not already in ${base.name}. If it was already merged, use as the main branch the version from before it, such as a tag`]);
  if (!found) {
    mkdirSync(path("evidence/scripts"), { recursive: true });
    writeFileSync(path("session.json"), `${JSON.stringify(session, null, 2)}\n`);
    writeFileSync(path("decisions.md"), "# Decisions\n\nWho decided what, when and why.\n");
  }
  console.log(`Session: ${folder}${found ? ", which already exists. Continue it" : ""}
Product: ${session.product}
Version: ${session.version}${found ? "" : `, from ${from}`}
Main branch: ${session.base}, commit ${short(commits.base)}
New branch: ${session.branch}, commit ${short(commits.branch)}
Folder of the code: ${code.folder}
${code.notes.map((note) => `Note: ${note}\n`).join("")}${files.length} changed files:
${files.join("\n")}`);
} else if (command === "update") {
  const session = read<Session>("session.json");
  const { base, branch } = typedIn(session);
  const code = codeOf(base, branch);
  const commits = { base: code.base.commit, branch: code.branch.commit };
  const added = git(session.code ?? ".", "log", "--oneline", `${session.commits.branch}..${commits.branch}`, "--");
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
    if (existsSync(path("bugs.json"))) {
      const file = read<{ bugs: Bug[] }>("bugs.json");
      const gaps = bugProblems(file, plan, readResults(), readSession, readCode(session));
      if (gaps.length) stop(gaps);
      mkdirSync(path("bugs"), { recursive: true });
      for (const bug of file.bugs) writeFileSync(path(`bugs/${bug.id}.md`), bugPage(session, bug, readSession));
      console.log(`bugs: ${file.bugs.map(({ id }) => `${id}.md`).join(", ")}`);
    }
    if (existsSync(path("automation.json"))) {
      const automation = read<Automation>("automation.json");
      const gaps = automationProblems(automation, plan, readResults(), readCode(session));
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
  const result = { scenario, result: outcome, by: values.by, at: new Date().toISOString(), evidence: values.evidence, note: values.note, origin: values.origin, screen: values.screen || values["no-screen"]?.trim(), script: values.script, noScript: values["no-script"]?.trim() || undefined } as Result;
  const plan = read<Plan>("plan.json");
  const problems = resultProblems(result, plan, readSession);
  if (problems.length) stop(problems);
  // One line for each result, only added: two people can test at the same time and nothing is lost.
  appendFileSync(path("results.jsonl"), `${JSON.stringify(result)}\n`);
  writeFileSync(path("results.md"), resultsPage(read<Session>("session.json"), plan, readResults()));
  console.log(`${scenario}: ${outcome}`);
} else if (command === "status") {
  const session = read<Session>("session.json");
  const { product, version, branch, commits } = session;
  console.log(`${product} ${version}, commit ${commits.branch.slice(0, 7)}`);
  if (latest(session) !== commits.branch) console.log(`${branch} has other commits now. This session is about ${commits.branch.slice(0, 7)}`);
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
    const bugs = existsSync(path("bugs.json")) ? read<{ bugs: Bug[] }>("bugs.json").bugs : [];
    for (const id of withoutBug(plan, readResults(), bugs)) console.log(`failed, and a developer cannot repeat it yet: ${id}. Write its bug`);
    const next = [["automation.json", "say what to automate"], ["release-notes.md", "suggest the release notes"]].find(([file]) => !existsSync(path(file!)));
    if (!missing.length && next) console.log(`Next: ${next[1]}`);
  }
} else {
  stop([USAGE]);
}

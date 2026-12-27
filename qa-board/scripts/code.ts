// Finds the code of the two branches, whatever the person typed: a name, a link or a folder.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { basename, resolve } from "node:path";
import { refOf, repositoryKey, slug, sourceOf, versionIn, type Source } from "../lib/source.ts";

export const git = (code: string, ...args: string[]) =>
  execFileSync("git", ["-C", code, "-c", "core.quotepath=off", ...args], {
    encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  }).trim();
const attempt = (code: string, ...args: string[]): string | null => {
  try {
    return git(code, ...args);
  } catch {
    return null;
  }
};
const commitOf = (code: string, name: string) => attempt(code, "rev-parse", "--verify", "--quiet", "--end-of-options", `${name}^{commit}`);
const remotesOf = (code: string) => (attempt(code, "remote") ?? "").split("\n").filter(Boolean);

export interface Side {
  name: string;
  commit: string;
}
export interface Code {
  /** The folder with the code. "." is the folder where the command runs. */
  folder: string;
  base: Side;
  branch: Side;
  notes: string[];
}

const expanded = (folder: string) => resolve(folder.replace(/^~(?=\/)/, homedir()));

function topOf(folder: string): string {
  const top = existsSync(expanded(folder)) && attempt(expanded(folder), "rev-parse", "--show-toplevel");
  if (!top) throw new Error(`${folder} is not a folder of a Git project`);
  return resolve(top);
}

/** Where to compare: the folder that the person gave, this one, or a copy of the repository in the link. */
function codeFolder(sources: Source[], copies: string): string {
  const here = attempt(".", "rev-parse", "--show-toplevel");
  const given = sources.find((source) => source.kind === "folder");
  if (given) {
    const top = topOf(given.folder);
    return here && resolve(here) === top ? "." : top;
  }
  const link = sources.find((source) => source.kind === "link");
  if (!link) {
    if (!here) throw new Error("This folder has no Git project. Give the link of each branch, or the full path of the folder of the project");
    return ".";
  }
  if (here && remotesOf(".").some((remote) => repositoryKey(git(".", "remote", "get-url", remote)) === repositoryKey(link.repository))) return ".";
  const copy = `${copies}/${slug(basename(repositoryKey(link.repository)))}`;
  if (existsSync(copy)) {
    if (repositoryKey(git(copy, "remote", "get-url", "origin")) !== repositoryKey(link.repository)) throw new Error(`${copy} is a copy of another repository. Rename it, and start again`);
    return copy;
  }
  if (attempt(".", "clone", "--quiet", "--no-checkout", "--", link.repository, copy) === null) {
    throw new Error(`Git could not open ${link.repository}. Sign in to it in Git on this computer, or give the folder of the project`);
  }
  return copy;
}

function sideOf(code: string, source: Source, notes: string[]): Side {
  if (source.kind === "folder") {
    const folder = topOf(source.folder);
    const commit = commitOf(folder, "HEAD");
    if (!commit) throw new Error(`${source.folder} has no commits yet`);
    if (git(folder, "status", "--porcelain")) notes.push(`${basename(folder)} has changes that are not in a commit. They are not in this session`);
    if (!commitOf(code, commit)) git(code, "fetch", "--quiet", "--no-tags", folder, "HEAD");
    const name = git(folder, "rev-parse", "--abbrev-ref", "HEAD");
    return { name: name === "HEAD" ? commit.slice(0, 7) : name, commit };
  }
  if (source.kind === "link") {
    const { repository, find, name } = source;
    if ("commit" in find && commitOf(code, find.commit)) return { name, commit: find.commit };
    const listing = "commit" in find ? "" : attempt(code, "ls-remote", "--", repository);
    if (listing === null) throw new Error(`Git could not open ${repository}. Sign in to it in Git on this computer, or give the folder of the project`);
    const ref = "commit" in find ? find.commit : "ref" in find ? find.ref : refOf(listing, find.path);
    if (!ref || attempt(code, "fetch", "--quiet", "--no-tags", "--", repository, ref) === null) throw new Error(`${name} is not in ${repository}`);
    return { name: ref.replace(/^refs\/(heads|tags)\//, "").replace(/^refs\/.*|^[0-9a-f]{40}$/, name), commit: git(code, "rev-parse", "FETCH_HEAD^{commit}") };
  }
  const { name } = source;
  const local = commitOf(code, name);
  const remote = commitOf(code, `refs/remotes/origin/${name}`);
  const commit = remote ?? local;
  if (!commit) throw new Error(`There is no branch, tag or commit ${name} in the project`);
  if (local && remote && local !== remote) {
    if (attempt(code, "merge-base", "--is-ancestor", remote, local) !== null) {
      notes.push(`${name} has commits on this computer that were not sent to the repository. They are in this session`);
      return { name, commit: local };
    }
    notes.push(`${name} on this computer is not the same as in the repository. This session uses the one in the repository`);
  }
  return { name, commit };
}

export function findCode(base: string, branch: string, copies: string): Code {
  const sources = { base: sourceOf(base), branch: sourceOf(branch) };
  const folder = codeFolder([sources.branch, sources.base], copies);
  const notes: string[] = [];
  const named = Object.values(sources).some(({ kind }) => kind === "name");
  // The branches on this computer can be old.
  if (named && remotesOf(folder).includes("origin") && attempt(folder, "fetch", "--quiet", "--no-tags", "origin") === null) {
    notes.push("The repository did not answer, so this session uses the branches as they are on this computer");
  }
  const code = { folder, base: sideOf(folder, sources.base, notes), branch: sideOf(folder, sources.branch, notes), notes };
  if (folder.startsWith(copies)) git(folder, "checkout", "--quiet", "--detach", code.branch.commit);
  else if (commitOf(folder, "HEAD") !== code.branch.commit) notes.push(`The project has another commit open. Read the files of the session with: git show ${code.branch.commit.slice(0, 7)}:<file>`);
  return code;
}

/** The product and the version, so that nobody has to type them. */
export function describeCode({ folder, base, branch }: Code): { product: string; version: string; from: string } {
  const origin = attempt(folder, "remote", "get-url", "origin");
  const product = slug(basename(origin ? repositoryKey(origin) : resolve(folder))) || "product";
  const inside = ({ commit }: Side) => {
    const files = git(folder, "ls-tree", "--name-only", commit).split("\n");
    return versionIn((file) => (files.includes(file) ? git(folder, "show", `${commit}:${file}`) : null));
  };
  const found = inside(branch);
  if (found && found.version !== inside(base)?.version) return { product, version: found.version, from: found.file };
  const tag = (attempt(folder, "tag", "--points-at", branch.commit) ?? "").split("\n").find((name) => /^v?\d+\.\d+/.test(name));
  if (tag) return { product, version: tag.replace(/^v/, ""), from: "the tag" };
  const number = /\d+\.\d+(\.\d+)*/.exec(branch.name)?.[0];
  return number ? { product, version: number, from: "the name of the branch" } : { product, version: slug(branch.name), from: "the name of the branch, because the number of the version did not change" };
}

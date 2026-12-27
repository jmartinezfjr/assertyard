/** What a person typed for a branch: its name, its link in the repository, or a folder on this computer. */
export type Source =
  | { kind: "name"; name: string }
  | { kind: "folder"; folder: string }
  | { kind: "link"; repository: string; name: string; find: { path: string } | { ref: string } | { commit: string } };

/** Windows copies a path between quotes. */
export const folderOf = (typed: string) => typed.trim().replace(/^"(.*)"$/, "$1");
export const isFullPath = (folder: string) => /^([a-z]:[\\/]|\/|~\/|\\\\)/i.test(folder);

export function sourceOf(typed: string): Source {
  const text = folderOf(typed);
  if (isFullPath(text)) return { kind: "folder", folder: text };
  if (/^https?:\/\//i.test(text)) return linkOf(new URL(text));
  if (!text || /^-|\s|:\/\//.test(text)) throw new Error(`"${typed}" is not a branch. Give its name, its link in the repository or the full path of a folder`);
  return { kind: "name", name: text };
}

// The shape of the path says which service it is, so a company's own address works too.
const LINKS: [RegExp, (rest: string) => Pick<Extract<Source, { kind: "link" }>, "name" | "find">][] = [
  [/^(.+?)\/-\/merge_requests\/(\d+)/, (id) => ({ name: `merge-request-${id}`, find: { ref: `refs/merge-requests/${id}/head` } })],
  [/^(.+?)\/pull\/(\d+)/, (id) => ({ name: `pull-request-${id}`, find: { ref: `refs/pull/${id}/head` } })],
  [/^(.+?)\/(?:-\/)?commits?\/([0-9a-f]{40})\/?$/, (commit) => ({ name: commit.slice(0, 7), find: { commit } })],
  [/^(.+?)\/(?:-\/)?compare\/.+?\.\.\.?(.+)$/, (path) => ({ name: path, find: { path } })],
  [/^(.+?)\/releases\/tag\/(.+)$/, (path) => ({ name: path, find: { path } })],
  [/^(\/[^/]+\/[^/]+|.+?(?=\/-\/))\/(?:-\/)?(?:tree|commits|branch|src)\/(.+)$/, (path) => ({ name: path, find: { path } })],
];

function linkOf(url: URL): Source {
  const path = decodeURIComponent(url.pathname).replace(/\/$/, "");
  // Built again without the user, so a token inside the link never goes to a command or to a file.
  const link = (repository: string, rest: Pick<Extract<Source, { kind: "link" }>, "name" | "find">): Source => ({ kind: "link", repository: `${url.origin}${encodeURI(repository)}`, ...rest });

  if (/\/pull-?requests?\/\d+/i.test(path)) throw new Error("This service does not give the code of a pull request by its link. Give the link or the name of its branch");
  const version = /^G([BTC])(.+)$/.exec(url.searchParams.get("version") ?? "");
  if (path.includes("/_git/")) {
    if (version?.[1] === "C") return link(path, { name: version[2]!.slice(0, 7), find: { commit: version[2]! } });
    return link(path, version ? { name: version[2]!, find: { path: version[2]! } } : { name: "HEAD", find: { ref: "HEAD" } });
  }
  for (const [pattern, read] of LINKS) {
    const [, repository, rest] = pattern.exec(path) ?? [];
    if (repository && rest) return link(repository, read(rest));
  }
  return link(path, { name: "HEAD", find: { ref: "HEAD" } });
}

/** The same repository has several addresses: with a user, with .git, or for SSH. */
export const repositoryKey = (address: string) =>
  address
    .trim()
    .toLowerCase()
    .replace(/^\w+:\/\//, "")
    .replace(/^[^@/]+@/, "")
    .replace(/^([^/:]+):(?!\d+\/)/, "$1/")
    .replace(/\/$/, "")
    .replace(/\.git$/, "");

/** Finds a branch or a tag in the answer of `git ls-remote`. A link can also have a folder after the branch, so the longest name wins. */
export function refOf(listing: string, path: string): string | null {
  const refs = listing.split("\n").map((line) => line.split("\t")[1] ?? "");
  const parts = path.split("/");
  for (let length = parts.length; length > 0; length--) {
    const name = parts.slice(0, length).join("/");
    const found = [`refs/heads/${name}`, `refs/tags/${name}`].find((ref) => refs.includes(ref));
    if (found) return found;
  }
  return null;
}

const VERSION_FILES: [string, RegExp][] = [
  ["package.json", /"version"\s*:\s*"([^"]+)"/],
  ["pyproject.toml", /^version\s*=\s*"([^"]+)"/m],
  ["Cargo.toml", /^version\s*=\s*"([^"]+)"/m],
  ["pom.xml", /<version>([^<$]+)<\/version>/],
  ["Directory.Build.props", /<Version>([^<$]+)<\/Version>/],
  ["VERSION", /^\s*v?(\d[\w.-]*)\s*$/],
];

/** `read` returns null when the file does not exist in that commit. */
export function versionIn(read: (file: string) => string | null): { version: string; file: string } | null {
  for (const [file, pattern] of VERSION_FILES) {
    // The version of the parent is not the version of the product.
    const version = pattern.exec((read(file) ?? "").replace(/<parent>[\s\S]*?<\/parent>/, ""))?.[1];
    if (version) return { version, file };
  }
  return null;
}

export const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^[-.]+|[-.]+$/g, "");

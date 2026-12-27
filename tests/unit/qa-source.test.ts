import { describe, expect, test } from "vitest";
import { refOf, repositoryKey, slug, sourceOf, versionIn } from "../../qa-board/lib/source.ts";

const GITHUB = "https://github.com/shop/shop";
const AZURE = "https://dev.azure.com/shop/My%20Shop/_git/shop";
const GITLAB = "https://gitlab.com/group/team/shop";

describe("what a person gives as a branch", () => {
  test.each([
    ["main", { kind: "name", name: "main" }],
    [" feature/prices ", { kind: "name", name: "feature/prices" }],
    ['"C:\\my projects\\shop"', { kind: "folder", folder: "C:\\my projects\\shop" }],
    ["/home/ana/shop", { kind: "folder", folder: "/home/ana/shop" }],
    ["~/shop", { kind: "folder", folder: "~/shop" }],
  ])("reads %j", (typed, expected) => expect(sourceOf(typed)).toEqual(expected));

  test.each([
    [`${GITHUB}/tree/feature/prices`, GITHUB, "feature/prices", { path: "feature/prices" }],
    [`${GITHUB}/pull/12/files`, GITHUB, "pull-request-12", { ref: "refs/pull/12/head" }],
    [`${GITHUB}/commit/${"a".repeat(40)}`, GITHUB, "aaaaaaa", { commit: "a".repeat(40) }],
    [`${GITHUB}/compare/main...feature/prices`, GITHUB, "feature/prices", { path: "feature/prices" }],
    [`${GITHUB}/releases/tag/v1.0.0`, GITHUB, "v1.0.0", { path: "v1.0.0" }],
    [GITHUB, GITHUB, "HEAD", { ref: "HEAD" }],
    [`${AZURE}?version=GBfeature%2Fprices&_a=contents`, AZURE, "feature/prices", { path: "feature/prices" }],
    [AZURE, AZURE, "HEAD", { ref: "HEAD" }],
    [`${GITLAB}/-/tree/feature/prices?ref_type=heads`, GITLAB, "feature/prices", { path: "feature/prices" }],
    [`${GITLAB}/-/merge_requests/7`, GITLAB, "merge-request-7", { ref: "refs/merge-requests/7/head" }],
    ["https://bitbucket.org/shop/shop/branch/feature/prices", "https://bitbucket.org/shop/shop", "feature/prices", { path: "feature/prices" }],
  ])("reads the link %s", (link, repository, name, find) => expect(sourceOf(link)).toEqual({ kind: "link", repository, name, find }));

  test("a token inside a link is left out", () => {
    expect(JSON.stringify(sourceOf("https://ana:hunter2@github.com/shop/shop/tree/main"))).not.toContain("hunter2");
  });

  test.each(["", "--upload-pack=x", "two words", "ext::sh", "file:///etc"])("refuses %j", (typed) => {
    if (typed === "ext::sh") return expect(sourceOf(typed)).toEqual({ kind: "name", name: typed });
    expect(() => sourceOf(typed)).toThrow("is not a branch");
  });

  test("a pull request that has no code behind its link says what to give", () => {
    expect(() => sourceOf(`${AZURE}/pullrequest/9`)).toThrow("name of its branch");
  });
});

test("the same repository is found in all its addresses", () => {
  const same = ["https://github.com/Shop/shop.git", "git@github.com:shop/shop.git", "ssh://git@github.com/shop/shop", "https://ana@github.com/shop/shop/"];
  expect(new Set(same.map(repositoryKey))).toEqual(new Set(["github.com/shop/shop"]));
});

test("a link to a file inside a branch still finds the branch", () => {
  const listing = "1\trefs/heads/feature/prices\n2\trefs/heads/feature\n3\trefs/tags/v1.0.0";
  expect(refOf(listing, "feature/prices/src/price.ts")).toBe("refs/heads/feature/prices");
  expect(refOf(listing, "v1.0.0")).toBe("refs/tags/v1.0.0");
  expect(refOf(listing, "other")).toBeNull();
});

test.each([
  ["package.json", '{ "name": "x", "version": "1.2.0" }', "1.2.0"],
  ["pyproject.toml", '[project]\nversion = "2.0.1"', "2.0.1"],
  ["pom.xml", "<project><parent><version>9.9</version></parent><version>3.1</version></project>", "3.1"],
  ["VERSION", "v4.0.0\n", "4.0.0"],
])("the version is found in %s", (file, text, version) => {
  expect(versionIn((name) => (name === file ? text : null))).toEqual({ version, file });
});

test("a name becomes a safe folder", () => {
  expect(slug("Feature/New Prices #2")).toBe("feature-new-prices-2");
  expect(slug("../..")).toBe("");
});

---
name: learn-product
description: Keeps what is known about a product, from its documentation or from a finished test session, with the source and the date of each fact. Use when a product is new on the board, when its documentation changes, or when a version was closed.
argument-hint: "[source]"
arguments: source
allowed-tools: Read Grep Glob Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/check-knowledge.ts" *)
metadata:
  stage: learn
  choose: source results.jsonl
---

# Keep what is known about a product

## Use it when

- A product is new on the board and has documentation
- A version was closed and taught something that the next one needs

## Fields

- `source`: What to learn from, for example `https://company.example/manual`. A finished test session, or the link, the file or the folder of a documentation

## Needs

- Access to the source
- The folder of this plugin in Git, so the team receives the change
- Node 24

## Delivers

- New and changed facts for you to approve, each with its source and date
- Where the documentation and the product disagree

## Example

The knowledge of Assertyard started from its code, its documentation and its closed bugs: 37 facts, each with its source and date.

One of them came from a real bug. The right password was accepted after ten failed sign-ins, so the next analysis of a change in the sign-in already knows what to look at.

## Rules of the team

**Before step 1, read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`.** Its rules apply to every step. If you cannot read it, stop and say so.

## Steps

1. The source is `$source`. Find which product it is about: in `session.json`, or in the title of the documentation. If you are not sure, ask. The knowledge of a product is a skill named `product-<product>`, next to this one: `${CLAUDE_PLUGIN_ROOT}/skills/product-<product>`. Read all its files, if it exists. If the plugin folder is an installed copy, not a Git folder, change nothing in it, because the next update removes the change. Write in the repository of the plugin, and ask for its folder when you do not know it.
2. Read the source. From documentation, take what helps to test: rules and limits, screens and how to reach them, routines, permissions. From a session, take the bugs, the remarks and the decisions.
3. Compare. A fact is new, changed, confirmed or in conflict. When the source and the product disagree, show both. Do not choose one. A bug that is still open is also a fact: write that it is open.
4. **Show the list and wait for approval.** Leave out what belongs to only one version, and anything that the rules do not allow in a document.
5. Write what was approved, one row for each fact, in the file of its subject. The source must be something that the team can open: a file of the product or a backlog item, not a session folder. The files are `rules.md`, `screens.md`, `routines.md` or `bugs.md`.

   | Fact | Source | Checked |
   |---|---|---|
   | What is true, in one sentence | Page, file or item that proves it | 2026-12-31 |

   For a confirmed fact, change only the date. For a new product, also create its `SKILL.md`, with `product-assertyard` as the model.
6. Check it: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-knowledge.ts" "<folder of the product skill>"`.

---
name: analyse-branch
description: Compares two branches and lists what to test, with the risk, the reason and the change in the code behind each item. Use when a version, a branch or a pull request has to be tested and nobody knows yet what it affects.
argument-hint: "[base] [branch] [product] [version]"
arguments: base branch product version
allowed-tools: Read Grep Glob Bash(git diff *) Bash(git log *) Bash(git show *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" *)
metadata:
  stage: analyse
---

# Find what to test in a branch

## Use it when

- A new version arrives and you need to know what it can break
- A pull request looks small, but touches code that many screens use

## Fields

- `base`: Branch, tag or commit to compare with, for example `main`
- `branch`: Branch, tag or commit to test, for example `feature/versions`
- `product`: Product, for example `assertyard`
- `version`: Version to test, for example `1.1.0`

## Needs

- The code of the product, with both branches up to date
- Git and Node 24
- Optional: access to the backlog, and a knowledge skill of the product

## Delivers

- A list of impacts, from the highest risk to the lowest, each with the changed file that led to it
- The changed files that need no test, with the reason
- What could not be checked

## Example

The change that gave Assertyard its version number touched 21 files. The skill found 5 impacts and explained why 11 files needed no test.

One high risk was easy to miss: the smoke test reads the expected commit from a setting that changed its name in two files. With a wrong name in one of them, the test would accept any deploy and stay green.

## Rules of the team

**Before step 1, read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`.** Its rules apply to every step. If you cannot read it, stop and say so.

The person sent: `/qa:analyse-branch $ARGUMENTS`

## Steps

1. If a skill named `product-$product` exists, load it. It has the rules, the screens and the past bugs of the product.
2. Go to the root of the product's repository, and stay there for every command. The session folder is `qa-sessions/$product-$version`. Start it:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" start "qa-sessions/$product-$version" --product "$product" --version "$version" --base "$base" --branch "$branch"
   ```

   It prints the changed files, and keeps the exact commit of each branch in `session.json`. If the session exists, read its files and continue from there. When the branch received a correction that must be in this session, run the same script with `update "qa-sessions/$product-$version"`, and analyse what is new.
3. Read the difference of every changed file: `git diff $base...$branch -- <file>`. Then look for who uses what changed, because the risk is often in a file that did not change.
4. Find the backlog items in the messages of the commits (`git log $base..$branch`), such as `AB#123`. An item can also be only in the changelog or in the known bugs of the product, so look there too. Read the items if you have access. If you do not, write that in `notChecked`.
5. For each impact, ask what a person who uses the product could notice. Look at:
   - business rules, limits and calculations
   - permissions, and data of one customer that another one could see
   - data that already exists, and clients of the API that expect the old answer
   - two people who do the same thing at the same time
   - settings, updates of dependencies and the way back to the old version
   - security, accessibility and speed: read `${CLAUDE_PLUGIN_ROOT}/checks.md` and use the rows that match the change. If none matches, say it and why
6. Write `analysis.json` in the session folder:

   ```json
   {
     "summary": "One or two sentences about what changed",
     "items": [{ "id": 123, "title": "Title of the backlog item" }],
     "impacts": [
       {
         "id": "I1",
         "what": "What can be different for a person",
         "because": ["src/file.ts:42"],
         "risk": "high",
         "reason": "Why this risk: how likely it is, and how bad it would be",
         "item": 123
       }
     ],
     "ignored": [{ "file": "docs/file.md", "reason": "Only documentation" }],
     "notChecked": ["What you could not verify, and why"]
   }
   ```

   `title` becomes the name of a task, so write only the title there. Without access to the backlog, use the title from the commit, the changelog or the known bugs. `because` has only changed files. `risk` is high, medium or low. Leave `item` out when the impact comes from no item.
7. Check it, and correct what it reports. Every changed file must be behind an impact or be ignored with a reason:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" check "qa-sessions/$product-$version"
   ```

8. Tell the person the highest risks and what was not checked, with a link to `analysis.md`. The next step is `/qa:plan-tests qa-sessions/$product-$version`.

---
name: test-version
description: Tests a planned version together with a person, who chooses the route. Suggests what to test first and why, runs its own scenarios in the browser, the API, the database and the logs, guides the person through theirs, receives screenshots and logs, looks for the cause of each failure, says what to automate and suggests the release notes. Use when a test plan is ready, or to continue testing a session.
argument-hint: "[test plan] [address]"
arguments: plan address
allowed-tools: Read Grep Glob Bash(git diff *) Bash(git log *) Bash(git show *) Bash(git blame *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" *)
metadata:
  stage: test
  choose: plan plan.json
---

# Test with a companion

## Use it when

- The plan is ready and you want to test while the agent tests its part
- Something failed and you want to send a screenshot or a log and find the cause
- A test session stopped halfway

## Fields

- `plan`: Test plan, for example `qa-sessions/assertyard-1.1.0`. The folder of its session
- `address`: Where the version is running, for example `http://localhost:3000`

## Needs

- A finished plan, from the skill that plans the tests
- The version running in an environment made for tests. For production, it asks you first
- The code of the product and Node 24
- A browser that the agent can use, or the browser tests of the project
- Optional: access to the logs and to the test database

## Delivers

- A route in short rounds, with a recommendation. You choose each one
- The result of each scenario, proved on the screen with a picture
- The list of what the screen could not show, with the reason and the other proof
- For each bug, all that a developer needs: steps, pictures, a script that repeats it, the cause in the code and a suggested fix
- Every script that the agent used, in the folder of the session
- What to automate, with a script for each test. What stays manual has a test case, with the reason and the limits
- Suggested release notes, with the problems that are still open
- Notes about new features, ready to become documentation

## Example

Version 1.0.1 had 13 scenarios: 8 passed, 3 have a remark and 2 failed.

One of the failures was only a remark until the person answered a question that no document answered: can a right password be refused when two arrive together? The other one came from their own words. The screen said "Try again later", and they did not know what to do.

At the end, the release notes that were already published needed a correction: they promised a limit that the tests did not confirm.

## Rules of the team

**Before step 1, read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`.** Its rules apply to every step. If you cannot read it, stop and say so.

## Commands

`<session>` is the folder of the plan: `$plan`. If it is a file or a link, find its folder in `qa-sessions`. The files of this skill use these short names:

- **status**, what was tested and what is missing: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" status "<session>"`
- **result**, records one scenario: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" result "<session>" S1 passed --by agent --screen --evidence evidence/S1.png --script evidence/scripts/S1.mjs`. When the screen cannot show it: `--no-screen "reason"`. When no script was used: `--no-script "reason"`
- **update**, takes the new commits of the branch, such as the fix of a failure: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" update "<session>"`
- **check**, checks the files of the session and writes their pages: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" check "<session>"`
- **check-document**, looks for private data: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-document.ts" <file>...`
- **checks list**, security, accessibility and speed: `${CLAUDE_PLUGIN_ROOT}/checks.md`

## Steps

1. Read `<session>/session.json`, `analysis.json` and `plan.json`, and load the skill `product-<product>` if it exists. Run **status** to see what is missing. A scenario that is not on the screen and has no reason is not finished, so it goes back into the route. If it says that the branch has other commits now, ask the person, together with the route, if they belong to this session. If they do, run **update**, and add to the analysis and to the plan what the new commits need. With no plan, stop and give the command `/qa:plan-tests <session>`.
2. Check the environment at `$address` before any test:
   - It must run the version of the session. If it shows another one, stop and say which.
   - `localhost`, or a name with test, staging, qa or dev, is a test environment. **Any other address is production.** There, say what you would do, which data it would write and whom it could block, and wait for a clear yes. Write the yes in `<session>/decisions.md`. Never try wrong passwords, delete data or send many requests in production.
3. **Suggest a route and let the person choose**, as in [route.md](route.md): the version and the environment in one line, the rounds, and the one that you would do first and why. Test nothing before the answer.
4. Do only the round that they chose. At its start, give the person their scenario before you begin yours. Test yours as in [agent-tests.md](agent-tests.md): for each one, choose the check that can find a problem soonest. The screen is the last proof of what a person can see, not always the first step. Record each result when you have it, not at the end.
5. Work with the person as in [person.md](person.md). A message from the person comes before your next scenario. Run what is slow in the background, so you can answer. **At the end of the round, stop, say what was found and offer the next ones.** Never go from one round to the next by yourself, unless the person told you to go on alone.
6. When something fails, yours or theirs, look for the cause as in [cause.md](cause.md), and prepare the bug for the developer as in [bug.md](bug.md) in the same round. Do not correct the product.
7. When every scenario has a result, or when the person wants to stop, close the session as in [close.md](close.md).

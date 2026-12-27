---
name: test-version
description: Tests a planned version together with a person. Runs its own scenarios in the browser, the API, the database and the logs, guides the person through theirs, receives screenshots and logs, looks for the cause of each failure and says what to automate. Use when a test plan is ready, or to continue testing a session.
argument-hint: "[session folder] [address]"
arguments: session address
allowed-tools: Read Grep Glob Bash(git diff *) Bash(git log *) Bash(git show *) Bash(git blame *) Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" *)
metadata:
  stage: test
---

# Test with a companion

## Use it when

- The plan is ready and you want to test while the agent tests its part
- Something failed and you want to send a screenshot or a log and find the cause
- A test session stopped halfway

## Fields

- `session`: Session folder, for example `qa-sessions/assertyard-1.1.0`
- `address`: Address of the environment to test, for example `http://localhost:3000`

## Needs

- A session with a finished plan
- The version running in an environment made for tests. For production, it asks you first
- The code of the product and Node 24
- A browser that the agent can use, or the browser tests of the project
- Optional: access to the logs and to the test database

## Delivers

- The result of each scenario, proved on the screen with a picture
- The list of what the screen could not show, with the reason and the other proof
- The cause of each failure: the version, the environment or the test
- What to automate, with a script for each test. What stays manual has a test case, with the reason and the limits
- Notes about new features, ready to become documentation

## Example

The fix for the limit of failed sign-ins had 9 scenarios. One of them sent 20 sign-ins at the same time, and the right password got in on all 20 rounds.

The cause was proved by counting the password checks: 20, and not the limit of ten. After the fix, the same script found ten.

At the end, 6 scenarios already had an automated test, 2 became scripts to automate, and 1 stayed with the person: only somebody can say if the message is clear.

## Rules of the team

**Before step 1, read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`.** Its rules apply to every step. If you cannot read it, stop and say so.

## Commands

The files of this skill use these short names:

- **status**, what was tested and what is missing: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" status "$session"`
- **result**, records one scenario: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" result "$session" S1 passed --by agent --screen --evidence evidence/S1.png`. When the screen cannot show it: `--no-screen "reason"`
- **update**, takes the new commits of the branch, such as the fix of a failure: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" update "$session"`
- **check**, checks the files of the session and writes their pages: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" check "$session"`
- **check-document**, looks for private data: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-document.ts" <file>...`
- **checks list**, security, accessibility and speed: `${CLAUDE_PLUGIN_ROOT}/checks.md`

## Steps

1. Read `$session/session.json`, `analysis.json` and `plan.json`, and load the skill `product-<product>` if it exists. Run **status** to see what is missing. A scenario that is not on the screen and has no reason is not finished: prove it there first. If it says that the branch has other commits now, ask the person if they belong to this session. If they do, run **update**, and add to the analysis and to the plan what the new commits need. With no plan, stop and give the command `/qa:plan-tests $session`.
2. Check the environment at `$address` before any test:
   - It must run the version of the session. If it shows another one, stop and say which.
   - `localhost`, or a name with test, staging, qa or dev, is a test environment. **Any other address is production.** There, say what you would do, which data it would write and whom it could block, and wait for a clear yes. Write the yes in `$session/decisions.md`. Never try wrong passwords, delete data or send many requests in production.
3. Give the first answer quickly. The person should start before you do:
   - the version and the environment, in one line
   - **the first scenario of the person:** where to go, what to do and what must happen
   - which scenarios you are starting now, with the first check of each one and why: code, API, database, logs or screen
4. Test your scenarios as in [agent-tests.md](agent-tests.md), from the highest risk to the lowest. For each one, choose the check that can find a problem soonest. The screen is the last proof of what a person can see, not always the first step. Record each result when you have it, not at the end.
5. Work with the person as in [person.md](person.md). A message from the person comes before your next scenario. Run what is slow in the background, so you can answer.
6. When something fails, yours or theirs, look for the cause as in [cause.md](cause.md). Do not correct the product.
7. When every scenario has a result, or when the person wants to stop, close the session as in [close.md](close.md).

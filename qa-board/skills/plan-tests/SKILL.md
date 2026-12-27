---
name: plan-tests
description: Turns the analysis of a branch into a test plan, split between what the agent tests and what needs a person, and prepares the tasks for the backlog. Use after analyse-branch, to continue a test session that stopped halfway, or when somebody asks who tests what in a version.
argument-hint: "[session folder]"
arguments: session
allowed-tools: Read Grep Glob Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" *)
metadata:
  stage: plan
---

# Plan the tests of a version

## Use it when

- The analysis is ready and the tests are about to start
- You want to test in parallel and not repeat or forget anything
- A session stopped halfway, and another conversation or person continues it

## Fields

- `session`: Session folder, for example `qa-sessions/assertyard-1.1.0`

## Needs

- A session with a finished analysis
- Node 24
- Optional: access to the backlog, to create the tasks

## Delivers

- Scenarios with steps and expected result, each with who tests it and why
- What to record before the update, to compare later
- The tasks to create: one inside each item, and one for each module of the version

## Example

For version 1.0.0 of Assertyard, 5 impacts became 6 scenarios: 5 for the agent and 1 for the person, who decides if the version is easy to find on a phone.

The agent proved the silent risk by running the smoke test with a wrong commit. It failed, as it should. The status then showed 5 of 6 scenarios tested and the one that still waited for the person.

## Rules of the team

**Before step 1, read the whole file `${CLAUDE_PLUGIN_ROOT}/rules.md`.** Its rules apply to every step. If you cannot read it, stop and say so.

## Steps

1. Read `$session/session.json` and `$session/analysis.json`. If a skill named `product-<product>` exists, load it. If the analysis is missing, say so and stop. If the plan already exists, run the `status` command of step 10, say what is missing and who tests it, and continue from there.
2. Write the scenarios. Each impact needs at least one, and a high risk usually needs more than one: the normal case, the limit and what must be refused.
   Write the steps as a person does them on the screen, whenever the product shows the effect there. Use the API or the database for what the screen cannot show. The steps say what must be proved, not what comes first: whoever tests chooses the check that finds a problem soonest.
3. Say who tests each scenario:
   - **agent:** API, database, logs, calculations, and what an automated browser can prove
   - **person:** signing in with a password or a code, reading an email, and deciding whether a screen is clear and looks right
4. Decide where each scenario belongs:
   - It proves what one backlog item asks: give it `item`
   - It is a regression or a minimum test of the version: leave `item` out, choose the `module`, and list in `related` the items that it also covers
5. Write in `before` what must be recorded before the update, such as a total, a list or a screenshot. Without it, nobody can prove that something changed. If the version is already in use, leave the list empty and tell the person what can no longer be compared.
6. When no document says what the right behaviour is, do not choose it. Test what the product does today, and write the question in `questions`.
7. Write `$session/plan.json`:

   ```json
   {
     "before": ["What to record in the old version"],
     "scenarios": [
       {
         "id": "S1",
         "impact": "I1",
         "title": "What it proves",
         "module": "Orders",
         "item": 123,
         "who": "agent",
         "why": "Why this one tests it",
         "steps": ["One action in each step"],
         "expected": "What must happen, with the exact value when there is one"
       }
     ],
     "skipped": [{ "item": 124, "reason": "Why it has no test of its own" }],
     "questions": ["S1: a rule that no document explains, for the person who knows it"]
   }
   ```

8. Check it, and correct what it reports:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" check "$session"
   ```

9. Show the person the split, the questions and `$session/tasks.md`. **Create nothing in the backlog before they approve the list.** After that, use the tool of the backlog that this conversation has. With none, give them the list to create. Link each task of a module to its related items.
10. To test, use `/qa:test-version $session <address>`. It runs the scenarios of the agent and guides the person. To record a result without it, save the evidence in `$session/evidence` and run the command below. Remove local paths and passwords from a text before you save it: the script refuses them. A retest is a new line, never a change in the old one:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" result "$session" S1 passed --by agent --screen --evidence evidence/S1.png
   ```

   To know what is missing, also in a new conversation: `node "${CLAUDE_PLUGIN_ROOT}/scripts/session.ts" status "$session"`.

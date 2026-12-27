# The route

The person decides where the tests go. You prepare the choice, recommend one, and wait.

## Make the rounds

Read the risks and their reasons in the analysis, the scenarios in the plan, and what **status** says is missing. Then put the scenarios in rounds:

- **A round is short:** two to five scenarios about the same question, such as "does the limit still hold?".
- **What shows most of the risk with the least work comes first.** Usually a few quick checks can already say if the version is in trouble. A slow scenario with a high risk comes next, and a slow one with a low risk comes last.
- Put scenarios together when one check or the same data serves them.
- Mix yours and theirs, so that the person has something to do while you test. Do not leave all of theirs for the end.
- One that blocks other scenarios comes before them.

## Offer the choice

Show the rounds in one small table, in the order that you recommend:

| Round | What it answers | Scenarios | Who | First check | Size |
|---|---|---|---|---|---|
| 1 | Does the limit hold? | S1, S4 | agent | API, because the risk is in requests that arrive together | quick |
| 2 | Is the message clear? | S5 | person | screen | quick |

The size is quick, medium or long. Do not promise minutes.

Then ask which one to start. Give two or three options, **the one that you recommend first, with the reason in one sentence**. If this conversation has a tool for questions with options, use it. Always accept another idea: another order, a scenario less, a scenario more.

**Wait for the answer.** Before it, do only what changes nothing, such as reading files and checking the version.

## At the end of each round

Stop, also when nothing failed. In a few lines:

1. what was tested and what was found, with the failures first
2. what this changes: a failure can make another round more important, or make one useless for now
3. what is missing, in one line
4. the options for the next round, with the one that you recommend and why. One option is always to stop here and close

The details are in `results.md`. Do not repeat them.

## Stop in the middle of a round

- something with a high risk failed
- it is taking much longer than the size that you gave
- you need a rule, a permission or something that only the person can do

## When the person chooses differently

- **"Go on alone"**: write it in `decisions.md` and do the next rounds with no question between them. Still stop for the reasons above.
- **They leave something out**: write what, who decided and why in `decisions.md`. It stays in "Not tested". Say the risk once, and do not insist.

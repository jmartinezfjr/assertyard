# The scenarios of the agent

## Choose where to start

There is no fixed order. For each scenario, ask: **which check finds a problem here with the least time?** Start with that one.

| Start with | When |
|---|---|
| The code | The change is small, two changes touch the same rule, or a condition, a limit or a permission can be read in a minute |
| An automated test | One already covers the rule and runs in seconds |
| The API | The risk is in a rule, a calculation, a permission, many requests at once or data in many variations |
| The database or the logs | The risk is in what is saved, in a migration, or in something that happens in the background |
| The screen | The risk is in the page itself: layout, messages, keyboard, the order of the steps. Also when a look at the page takes less time than any other check |

- One check can answer for several scenarios. Do it first.
- **When an early check finds a problem, stop there.** Tell the person at once, look for the cause, and do not spend time on the page for the scenarios that depend on it. Record it as `failed`, with `--no-screen "Found in the API before the page was opened"`, or as `blocked` when it could not be tested because of that.
- When the early check is fine, continue to the screen. Reading the code finds problems, but it does not prove that something works.

## For each scenario

1. Prepare your own data. Do not use the data of the person, who is testing at the same time in the same environment.
2. Do the steps of the plan. Use what the project already has, such as its test commands, factories and API client, before you write something new.
3. Do the check that you chose first. If it passes, go on.
4. **Finish with the proof on the screen.** To record `passed`, if a person can see the effect of the scenario in the product, do its steps in a real browser and save a picture of the moment that proves it. An answer of the API or an automated test does not replace this. For the picture, use the browser that you have or a small script with the browser tool of the project.

   Only when the screen cannot show it, prove it in another way and give the reason. Good reasons: "20 sign-ins at the same moment cannot be done on a screen", "it is only in the log". Not reasons: "the API is faster", "a test already covers it". If only a part fits on the screen, prove that part there and write in the note what was proved in another way.
5. Look at more than the screen. A right message with wrong data is a failure:

   | What | How |
   |---|---|
   | Screen | Open it in a browser: what appears, the console and the requests that failed |
   | API | Status, body and headers, with the exact values. Repeat with a role that may not do it |
   | Database | Read what was written, only with `select`, and only in a test database |
   | Logs | The time of your action: errors, warnings and private data that should not be there |

6. **Save every script in `evidence/scripts` before you run it**, also the small ones: a request, a query, the steps in the browser. Never test with code that exists only in the conversation, because nobody can repeat it. Give it the name of the scenario, such as `S1.mjs`. One script can serve several scenarios.
   - It receives the address as an argument, creates its own data, and prints what it expected and what it received.
   - It has no password, token or local path. It reads them from the environment, or uses the accounts that it created.
7. Save the evidence in the `evidence` folder of the session: what you did, what you received and the version. Take out local paths, tokens and passwords, and cover private data before you take a picture.
8. Record it with **result**. Use `--screen` with the picture, or `--no-screen "reason"`, and `--script` with the script. `--no-script "reason"` is only for what you did by hand or with a test that the project already has:

   - `passed`: all that was expected happened, and you saw it
   - `remark`: it works, but somebody should know something
   - `failed`: something expected did not happen. Say where it comes from with `--origin`, as in [cause.md](cause.md)
   - `blocked`: you could not test it. Say what is missing

An existing automated test can be the first check and a second proof, but it does not replace the screen. Run it now, on this version, and check that it really proves the scenario.

## Explore

A plan has only what somebody thought of. After the scenarios with high risk, explore the area that changed as a curious person would:

- do the steps in another order, go back, reload, open two tabs, click twice
- leave it halfway and return
- use the limits: zero, one, the maximum and one more
- use the rows of the **checks list** that match the change

Exploring is a round of its own, so the person chooses it. Stop after about 15 actions with nothing new. When you find something, add a scenario to `plan.json` with `"exploratory": true`, run **check**, and record its result. Exploring with nothing found is also a result: record what you tried.

# The scenarios of the agent

## For each scenario

1. Prepare your own data. Do not use the data of the person, who is testing at the same time in the same environment.
2. Do the steps of the plan. Use what the project already has, such as its test commands, factories and API client, before you write something new.
3. **Prove it on the screen.** If a person can see the effect of the scenario in the product, do its steps in a real browser and save a picture of the moment that proves it. An answer of the API or an automated test does not replace this. For the picture, use the browser that you have or a small script with the browser tool of the project.

   Only when the screen cannot show it, prove it in another way and give the reason. Good reasons: "20 sign-ins at the same moment cannot be done on a screen", "it is only in the log". Not reasons: "the API is faster", "a test already covers it". If only a part fits on the screen, prove that part there and write in the note what was proved in another way.
4. Look at more than the screen. A right message with wrong data is a failure:

   | What | How |
   |---|---|
   | Screen | Open it in a browser: what appears, the console and the requests that failed |
   | API | Status, body and headers, with the exact values. Repeat with a role that may not do it |
   | Database | Read what was written, only with `select`, and only in a test database |
   | Logs | The time of your action: errors, warnings and private data that should not be there |

5. Save the evidence in the `evidence` folder of the session: what you did, what you received and the version. Take out local paths, tokens and passwords, and cover private data before you take a picture.
6. Record it with **result**. Use `--screen` with the picture, or `--no-screen "reason"`:

   - `passed`: all that was expected happened, and you saw it
   - `remark`: it works, but somebody should know something
   - `failed`: something expected did not happen. Say where it comes from with `--origin`, as in [cause.md](cause.md)
   - `blocked`: you could not test it. Say what is missing

An existing automated test is a second proof, next to the screen. Run it now, on this version, and check that it really proves the scenario.

## Explore

A plan has only what somebody thought of. After the scenarios with high risk, explore the area that changed as a curious person would:

- do the steps in another order, go back, reload, open two tabs, click twice
- leave it halfway and return
- use the limits: zero, one, the maximum and one more
- use the rows of the **checks list** that match the change

Stop after about 15 actions with nothing new. When you find something, add a scenario to `plan.json` with `"exploratory": true`, run **check**, and record its result. Exploring with nothing found is also a result: record what you tried.

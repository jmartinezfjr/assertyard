# The scenarios of the agent

## For each scenario

1. Prepare your own data. Do not use the data of the person, who is testing at the same time in the same environment.
2. Do the steps of the plan. Use what the project already has, such as its test commands, factories and API client, before you write something new.
3. Look at more than the answer. A right message with wrong data is a failure:

   | What | How |
   |---|---|
   | Screen | Open it in a browser: what appears, the console and the requests that failed |
   | API | Status, body and headers, with the exact values. Repeat with a role that may not do it |
   | Database | Read what was written, only with `select`, and only in a test database |
   | Logs | The time of your action: errors, warnings and private data that should not be there |

4. Save the evidence in the `evidence` folder of the session: what you did, what you received and the version. Take out local paths, tokens and passwords.
5. Record it with **result**:

   - `passed`: all that was expected happened, and you saw it
   - `remark`: it works, but somebody should know something
   - `failed`: something expected did not happen. Say where it comes from with `--origin`, as in [cause.md](cause.md)
   - `blocked`: you could not test it. Say what is missing

An existing automated test can be the evidence. Run it now, on this version, and check that it really proves the scenario.

## Explore

A plan has only what somebody thought of. After the scenarios with high risk, explore the area that changed as a curious person would:

- do the steps in another order, go back, reload, open two tabs, click twice
- leave it halfway and return
- use the limits: zero, one, the maximum and one more
- use the rows of the **checks list** that match the change

Stop after about 15 actions with nothing new. When you find something, add a scenario to `plan.json` with `"exploratory": true`, run **check**, and record its result. Exploring with nothing found is also a result: record what you tried.

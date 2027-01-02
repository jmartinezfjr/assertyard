# Test history

The [public report](https://jmartinezfjr.github.io/assertyard/) shows only the last run on `main`. The history keeps every run, so it can answer other questions: which tests are flaky, which ones are getting slower, and how often the pipeline finds a problem before `main`.

The data is in two CSV files in the branch `test-history`. They are public, so Power BI and Excel can read them without a password.

- `https://raw.githubusercontent.com/jmartinezfjr/assertyard/test-history/runs.csv`
- `https://raw.githubusercontent.com/jmartinezfjr/assertyard/test-history/tests.csv`

## runs.csv

One row for each run of **CI** or **Smoke**, on `main` and in pull requests. Failed and cancelled runs are included.

| Column | Meaning |
|---|---|
| `run_id`, `attempt` | Number of the run in GitHub, and which attempt it was. Together they identify the row |
| `workflow` | `CI` or `Smoke` |
| `event` | What started it: `push`, `pull_request`, `deployment_status` or `workflow_dispatch` |
| `branch`, `commit` | What was tested. The commit has 7 characters, like the version of a bug in Azure Boards |
| `result` | `success`, `failure`, `cancelled` or another result from GitHub |
| `started_at` | Date and time in UTC |
| `seconds` | Total time, including the wait for a machine |

## tests.csv

One row for each test in each run. `run_id` and `attempt` point to `runs.csv`.

| Column | Meaning |
|---|---|
| `level` | `Unit`, `Integration`, `API`, `End to end` or `Smoke` |
| `file`, `test` | Which test it was. Groups are separated by ` > ` |
| `result` | `passed`, `failed`, `flaky` (failed, then passed when repeated) or `skipped` |
| `milliseconds` | Time of all tries together |
| `retries` | How many times it was repeated |

## What to know before using the numbers

- A run can have no tests. For example, when the lint check fails, API and end to end tests do not start.
- The smoke runs before this history existed have no rows in `tests.csv`, because their results were not kept.
- When only the failed jobs of a run are repeated, the new attempt has only the tests that ran again.
- The version of a commit is in the [releases](https://api.github.com/repos/jmartinezfjr/assertyard/releases), which Power BI can read too.
- A test that changes its name starts a new history.
- Rows are only added, never changed. Pull requests from forks are left out, because their results cannot be trusted.

## How it works

`.github/workflows/history.yml` starts when CI or Smoke ends. It downloads the results of that run, and `scripts/record-run.ts` adds the rows. It is separate from CI because it needs permission to write to the repository, and code from a pull request must never have that permission.

To add an older run, start **Test history** by hand with the number of the run. GitHub keeps the results for 90 days. A run that is already there is not added again.

The branch also has a copy of `vercel.json`, which tells Vercel not to deploy it.

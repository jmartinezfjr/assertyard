# Publishing

| Service | What it does | What to set |
|---|---|---|
| GitHub | Code, pipeline, report | Public repository. Protect `main`: require a pull request and the checks `Lint and types`, `Unit`, `Integration`, `API`, `End to end` |
| GitHub Pages | Public test report | Settings > Pages > Source: GitHub Actions. Then create the variable `PAGES_ENABLED` with the value `true` |
| Neon | Postgres | One project in AWS São Paulo, the region where `vercel.json` runs the app. Use the pooled connection string |
| Vercel | Hosting | Import the repository. Add the variables below for Production only |

## Variables in Vercel

| Name | Value |
|---|---|
| `DATABASE_URL` | Connection string from Neon |
| `OWNER_EMAIL` | The owner's sign-in email |
| `OWNER_PASSWORD` | At least 14 characters |
| `OWNER_KEY` | At least 12 letters and numbers. The sign-in page is `/enter/<OWNER_KEY>` |
| `NEXT_PUBLIC_REPO_URL` | Address of this repository |
| `NEXT_PUBLIC_REPORT_URL` | Address of the GitHub Pages site |
| `QA_BOARD` | `on` shows the [QA board](../qa-board/README.md) to every visitor. Without it, the address answers 404 |

## Variable in GitHub

`PRODUCTION_URL` is the address of the live site, without a slash at the end. The smoke test runs only when it exists.

## Deploy events in Vercel

In the Vercel project, open Settings > Git and turn on **deployment_status Events**. They are off by default, and without them GitHub does not know that a deploy finished, so the smoke test runs only by hand.

Every deploy applies new files from `db/migrations` before the build.

## Your own copy

A fork gets the code. It does not get settings, variables or data, so each copy has its own accounts and its own passwords.

1. Fork the repository. Keep it public, so that Actions and Pages are free.
2. Set the Pages source and `PAGES_ENABLED`, enable the workflows in the Actions tab, and run **CI** on `main`.
3. Protect `main`. The checks appear in the list only after the first run.
4. Create the Neon project, then the Vercel project with the variables above.
5. Set `PRODUCTION_URL`, turn on the deploy events in Vercel, and run **Smoke**.
6. In the README, change the addresses of the live site and the test report to your own. They have a line of their own, so later changes rarely conflict with them.

To get later changes, use **Sync fork**. If the protection of `main` blocks it, open a pull request from the original `main` and finish it with a merge commit. A squash causes conflicts the next time.

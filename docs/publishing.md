# Publishing

| Service | What it does | What to set |
|---|---|---|
| GitHub | Code, pipeline, report | Public repository. Protect `main`: require a pull request and the checks `Lint and types`, `Unit`, `Integration`, `API`, `End to end` |
| GitHub Pages | Public test report | Settings > Pages > Source: GitHub Actions. Then create the variable `PAGES_ENABLED` with the value `true` |
| Neon | Postgres | One project. Use the pooled connection string |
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

## Variable in GitHub

`PRODUCTION_URL` is the address of the live site. The smoke test runs only when it exists.

Every deploy applies new files from `db/migrations` before the build.

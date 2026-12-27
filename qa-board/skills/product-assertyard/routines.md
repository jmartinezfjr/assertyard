# Routines

| Fact | Source | Checked |
|---|---|---|
| `npm run dev` starts it at `http://localhost:3000`, with a database in memory | README.md | 2026-12-26 |
| API and end to end tests run against the built app, so `npm run build` comes first | README.md | 2026-12-26 |
| Each test creates its own workspace, so tests run in parallel and in any order | tests/support/fixtures.ts | 2026-12-26 |
| A merge to `main` deploys to the live site, and then the smoke test runs | docs/versions.md | 2026-12-26 |
| A release is created only after the smoke test passes on the live site | docs/versions.md | 2026-12-26 |
| After each merge, the pipeline breaks the rules in tests/defects/defects.ts, one at a time, to prove that the tests notice | docs/test-strategy.md | 2026-12-26 |

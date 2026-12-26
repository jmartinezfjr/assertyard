# Changelog

What changed in each version, newest first. The rules for the numbers and the impact are in [docs/versions.md](docs/versions.md).

## 1.0.1 (2026-12-26)

The limit of failed sign-ins is stricter with attacks and kinder to people.

| Change | Type | Impact | Backlog |
|---|---|---|---|
| Sign-ins that arrive at the same time no longer pass the limit: at most ten passwords are checked for an account in 15 minutes from one place | Fix | Medium | AB#468 |
| The right password starts the count again, so old mistakes no longer block a person | Improvement | Medium | AB#468 |

**Before you update:** nothing to do. There are no new settings and no changes to the database.

## 1.0.0 (2026-12-26)

First numbered version. It includes the app, its API, the practice area and the pipeline. Earlier deliveries are identified by their commit.

| Change | Type | Impact | Backlog |
|---|---|---|---|
| Every page shows the version. In `GET /api/v1/health`, `version` is now this number and the new field `commit` has the commit | New feature | High | AB#139 |
| The result of every test in every run is kept as public data | Improvement | Low | AB#138 |
| After ten failed sign-ins, the right password is refused too until the block ends | Fix | Medium | AB#262 |

**Before you update:** a client that reads the commit from `version` must read it from `commit`. There are no new settings and no changes to the database.

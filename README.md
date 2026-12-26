# Assertyard

[![CI](../../actions/workflows/ci.yml/badge.svg?branch=main)](../../actions/workflows/ci.yml)

**[Open the live site](https://assertyard.vercel.app)** · **[See the latest test report](https://jmartinezfjr.github.io/assertyard/)**

A web app and API built to be tested, with automated tests at every level and a pipeline that runs them on every change.

Built by a QA engineer as a portfolio, and as a place where other testers can practise. Visitors need no account: each one gets separate sample data that is deleted two hours after the last use.

## What is inside

| Area | What it does | What it lets you test |
|---|---|---|
| Products | Create, edit, delete, search, sort, page | Validation, limits, conflicts, permissions |
| Orders | Cart, coupons, tax, stock, approval, shipping | Business rules, state transitions, concurrency, two roles |
| Users | Create people, change roles, deactivate | Access that changes while someone is signed in |
| Practice | Forms, dialogs, drag and drop, waiting, nested iframes, shadow DOM, files | One automation challenge at a time |
| API | 22 endpoints with an OpenAPI file | Contract, status codes, authorization |

## Tests

| Level | Tool | Where | Runs |
|---|---|---|---|
| Unit | Vitest | next to the code, `*.test.ts`, and `tests/unit` for the scripts | every push |
| Integration | Vitest and Postgres | `tests/integration` | every push |
| API | Playwright | `tests/api` | every push |
| End to end and accessibility | Playwright and axe | `tests/e2e` | every push |
| Smoke | Playwright | `tests/smoke` | after every deploy |

The pipeline also [breaks one rule at a time](docs/test-strategy.md#do-the-tests-notice-a-bug) to prove that the tests notice.

The reasoning behind them is in [docs/test-strategy.md](docs/test-strategy.md).

```text
lint + types ─┐
unit ─────────┼─► API ─────────┐
integration ──┘   end to end ──┴─► one known defect at a time ─► public report

merge to main ─► Vercel deploys ─► smoke test on the live site ─► release

every run, passed or failed ─► test history
```

## Run it

You need Node 24 or later. No database to install: without `DATABASE_URL`, the app uses Postgres in memory.

```bash
npm ci
npm run dev                 # http://localhost:3000

npm run test:unit
npm run test:integration
npx playwright install chromium
npm run build               # the next two test the built app
npm run test:api
npm run test:e2e
```

## Documentation

- [Test strategy](docs/test-strategy.md)
- [Test history](docs/test-history.md): every test in every run, as public data
- [QA board](qa-board/README.md): AI skills for the work of a QA analyst, with a page to choose them
- [Technical decisions](docs/decisions.md)
- [Publishing](docs/publishing.md)
- [Versions](docs/versions.md) and [changelog](CHANGELOG.md)
- [Roadmap](docs/roadmap.md)

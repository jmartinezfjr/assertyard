# Test strategy

## What goes at each level

A rule is tested at the lowest level that can prove it. Higher levels check that the parts work together, not every combination again.

| Question | Level | Example |
|---|---|---|
| Is the rule right? | Unit | All 20 order steps, both sides of every discount limit |
| Does it hold in the database? | Integration | Two people buy the last units at the same time |
| Does the API keep its promise? | API | Every answer is checked against the contract, including errors |
| Can a person do it? | End to end | A customer orders, and an admin approves in another browser |
| Is the live site working? | Smoke | Health check, then open the product list |

## Techniques used

| Technique | Where |
|---|---|
| Boundary value analysis | `src/contracts/index.test.ts`, `src/lib/pricing.test.ts` |
| Equivalence partitioning | `src/lib/money.test.ts` |
| Decision table | Coupons and volume discount in `src/lib/pricing.test.ts` |
| State transition | `src/lib/rules.test.ts` |
| Data-driven tests | Quotes in `tests/api/orders.spec.ts` |
| Contract testing | `expectBody` in `tests/support/fixtures.ts`, `src/contracts/openapi.test.ts` |
| Concurrency | `tests/integration/orders.test.ts`, `tests/integration/access.test.ts` |
| Stub | The failed save in `tests/e2e/products.spec.ts` |

## Rules for the tests

- **Own data.** The `workspace` fixture creates a new workspace for each test. Tests run in parallel and in any order.
- **No fixed waits.** Playwright assertions wait for the result itself.
- **Locators a person would use.** Role, label and text first. `data-testid` only for values with no name of their own.
- **Page objects** in `tests/e2e/pages` for the screens of the app. The practice pages have none, because each of those tests is a short example of how to solve one exercise.
- **Assertions stay in the tests.** Page objects describe the screen and what a person can do on it.
- **A flaky test is a bug.** The pipeline repeats a failed test once and reports it as flaky. It is never hidden.

## Known limits

- End to end tests run only in Chromium.
- axe finds only part of the accessibility problems. Nobody has tested with a screen reader yet.
- There are no performance or visual regression tests yet. See the [roadmap](roadmap.md).

import { delayResult, statusResult } from "@/contracts";
import { expect, expectBody, expectError, test } from "../support/fixtures";

test("the delay is the one requested, up to a limit", async ({ request }) => {
  const start = performance.now();
  expect(await expectBody(await request.get("/api/v1/practice/delay?ms=500"), 200, delayResult)).toEqual({ waitedMs: 500 });
  expect(performance.now() - start).toBeGreaterThanOrEqual(490);
  await expectError(await request.get("/api/v1/practice/delay?ms=3001"), 400, "invalid_query");
});

for (const code of [200, 404, 418, 503]) {
  test(`status ${code} is returned on request`, async ({ request }) => {
    expect(await expectBody(await request.get(`/api/v1/practice/status/${code}`), code, statusResult)).toEqual({ status: code });
  });
}

test("statuses without a body, and invalid ones", async ({ request }) => {
  const empty = await request.get("/api/v1/practice/status/204");
  expect(empty.status()).toBe(204);
  expect(await empty.text()).toBe("");
  for (const code of ["199", "600", "abc"]) await expectError(await request.get(`/api/v1/practice/status/${code}`), 400, "invalid_query");
});

import { expect, test } from "@playwright/test";
import { health } from "@/contracts";

// Short on purpose: it runs against the published site after every deploy.
test.setTimeout(90_000);

test("the new version is live and its database answers", async ({ request }) => {
  // Empty when the test is started by hand: then any version is fine.
  const expected = process.env.EXPECTED_VERSION?.slice(0, 7) || undefined;
  await expect
    .poll(
      async () => {
        const response = await request.get("/api/v1/health");
        const body = health.parse(await response.json());
        return { status: body.status, version: expected ? body.version : undefined };
      },
      { timeout: 60_000, intervals: [2_000] },
    )
    .toEqual({ status: "ok", version: expected });
});

test("a visitor can get in and see products", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByText("12 products, page 1 of 2")).toBeVisible();
});

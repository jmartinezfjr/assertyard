import { VERSION } from "@/lib/version";

import { expect, test } from "../support/fixtures";

test("every page shows which version is running", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo")).toContainText(`Version ${VERSION}`);
});

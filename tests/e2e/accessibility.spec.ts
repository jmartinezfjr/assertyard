import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { TOPICS } from "@/components/practice/topics";
import { expect, test } from "../support/fixtures";

const PUBLIC = ["/", "/api-docs", "/practice", "/practice/sign-in", ...TOPICS.map(({ slug }) => `/practice/${slug}`), "/qa-board", "/qa-board/analyse-branch"];
const APP = ["/products", "/orders", "/orders/new", "/users"];

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(" | ")}`)).toEqual([]);
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} theme`, () => {
    test.use({ colorScheme });

    for (const path of PUBLIC) {
      test(`${path} follows the accessibility rules`, async ({ page }) => {
        await page.goto(path);
        await expectAccessible(page);
      });
    }

    for (const path of APP) {
      test(`${path} follows the accessibility rules`, async ({ adminPage }) => {
        await adminPage.goto(path);
        await expectAccessible(adminPage);
      });
    }

    test("a form with errors follows the accessibility rules", async ({ adminPage }) => {
      await adminPage.getByRole("button", { name: "New product" }).click();
      await adminPage.getByRole("button", { name: "Save product" }).click();
      await expect(adminPage.getByText("Name is required")).toBeVisible();
      await expectAccessible(adminPage);
    });
  });
}

for (const path of [...PUBLIC, ...APP]) {
  test(`${path} does not scroll sideways on a phone`, async ({ adminPage }) => {
    await adminPage.setViewportSize({ width: 360, height: 740 });
    await adminPage.goto(path);
    const [content, screen] = await adminPage.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    expect(content).toBeLessThanOrEqual(screen!);
  });
}

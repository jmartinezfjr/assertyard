import { readdir } from "node:fs/promises";
import { expect, test } from "../support/fixtures";
import { BoardPage } from "./pages/board-page";

test("the board shows every skill in the stage of its work", async ({ page }) => {
  const board = new BoardPage(page);
  await board.goto();
  await expect(board.stage("Analyse").getByRole("link")).toHaveText(["Find what to test in a branch"]);
  await expect(board.stage("Plan").getByRole("link")).toHaveText(["Plan the tests of a version"]);
  await expect(page.getByRole("row", { name: /^Assertyard/ })).toContainText("2026-12-26");
  const folders = (await readdir("qa-board/skills")).filter((folder) => !folder.startsWith("product-"));
  for (const folder of folders) await expect(page.getByRole("list").locator(`a[href="/qa-board/${folder}"]`)).toBeVisible();
});

test("the command is built from the fields and copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const board = new BoardPage(page);
  await board.goto();
  await board.open("Find what to test in a branch");
  await expect(board.command).toHaveText("/qa:analyse-branch <base> <branch> <product> <version>");

  await board.fill("Branch, tag or commit to compare with", "main");
  await board.fill("Branch, tag or commit to test", "feature/new prices");
  await board.copy();
  await expect(board.message).toHaveText("Copied. Still to fill in: product, version");
  expect((await page.evaluate(() => navigator.clipboard.readText())).trim()).toBe('/qa:analyse-branch main "feature/new prices" <product> <version>');
});

test("an unknown skill is not found", async ({ page }) => {
  const response = await page.goto("/qa-board/nothing");
  expect(response?.status()).toBe(404);
});

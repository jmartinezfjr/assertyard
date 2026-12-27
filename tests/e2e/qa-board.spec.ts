import { readdir } from "node:fs/promises";
import { expect, test } from "../support/fixtures";
import { BoardPage } from "./pages/board-page";

test("the board shows every skill in the stage of its work", async ({ page }) => {
  const board = new BoardPage(page);
  await board.goto();
  await expect(board.stage("Analyse").getByRole("link")).toHaveText(["Find what to test in a branch"]);
  await expect(board.stage("Plan").getByRole("link")).toHaveText(["Plan the tests of a version"]);
  await expect(board.stage("Test").getByRole("link")).toHaveText(["Test with a companion"]);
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

test("a skill opens in the Claude app only when nothing is missing, and the folder is remembered", async ({ page }) => {
  // The test must not open an app. It keeps the link that the browser would open.
  await page.addInitScript(() => {
    window.addEventListener("click", (event) => {
      const link = (event.target as Element).closest("a");
      if (!link?.href.startsWith("claude:")) return;
      document.documentElement.dataset.opened = event.defaultPrevented ? "" : link.href;
      event.preventDefault();
    });
  });
  const opened = () => page.evaluate(() => document.documentElement.dataset.opened);
  const board = new BoardPage(page);
  await board.goto();
  await board.open("Plan the tests of a version");

  await board.openButton.click();
  await expect(board.message).toHaveText("Fill in first: Session folder");
  await board.fill("Session folder", "qa-sessions/shop-1.1.0");
  await board.folder.fill("shop");
  await board.openButton.click();
  await expect(board.message).toHaveText("Give the full path of the folder of the project");
  expect(await opened()).toBe("");

  await board.folder.fill('"C:\\my projects\\shop"');
  await board.openButton.click();
  await expect(board.message).toContainText("Opening your Claude app");
  const link = new URL((await opened())!);
  expect(Object.fromEntries(link.searchParams)).toEqual({ q: "/qa:plan-tests qa-sessions/shop-1.1.0", folder: "C:\\my projects\\shop" });

  await board.goto();
  await board.open("Find what to test in a branch");
  await expect(board.folder).toHaveValue("C:\\my projects\\shop");
});

test.describe("in a browser in Portuguese", () => {
  test.use({ locale: "pt-BR" });
  test("the command asks for an answer in Portuguese", async ({ page }) => {
    const board = new BoardPage(page);
    await board.goto();
    await board.open("Test with a companion");
    await expect(board.command).toHaveText("/qa:test-version <session> <address> --language pt-BR");
  });
});

test("an unknown skill is not found", async ({ page }) => {
  const response = await page.goto("/qa-board/nothing");
  expect(response?.status()).toBe(404);
});

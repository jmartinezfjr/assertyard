import { readdir } from "node:fs/promises";
import type { Page } from "@playwright/test";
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

test("the command is built from two branches, and copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const board = new BoardPage(page);
  await board.goto();
  await board.open("Find what to test in a branch");
  await expect(page.getByRole("textbox")).toHaveCount(2);
  await expect(board.command).toBeHidden();
  await board.showCommand();
  await expect(board.command).toHaveText("/qa:analyse-branch <base> <branch>");

  await board.fill("Main branch", "main");
  await board.copy();
  await expect(board.message).toHaveText("Copied. Still to fill in: New branch");
  await board.fill("New branch", "C:\\my projects\\shop");
  await board.copy();
  await expect(board.message).toHaveText("Copied");
  expect((await page.evaluate(() => navigator.clipboard.readText())).trim()).toBe('/qa:analyse-branch main "C:\\my projects\\shop"');
});

test.describe("opening a skill in the Claude app", () => {
  const opened = (page: Page) => page.evaluate(() => document.documentElement.dataset.opened);
  test.beforeEach(async ({ page }) => {
    // The test must not open an app. It keeps the link that the browser would open.
    await page.addInitScript(() => {
      window.addEventListener("click", (event) => {
        const link = (event.target as Element).closest("a");
        if (!link?.href.startsWith("claude:")) return;
        document.documentElement.dataset.opened = event.defaultPrevented ? "" : link.href;
        event.preventDefault();
      });
    });
  });

  test("waits until nothing is missing, and sends the folder of the project by itself", async ({ page }) => {
    const board = new BoardPage(page);
    await board.goto();
    await board.open("Find what to test in a branch");
    await board.openButton.click();
    await expect(board.message).toHaveText("Fill in first: Main branch, New branch");
    expect(await opened(page)).toBe("");

    await board.fill("Main branch", "main");
    await board.fill("New branch", "https://github.com/shop/shop/tree/feature/prices");
    await board.openButton.click();
    await expect(board.message).toContainText("Opening your Claude app");
    const link = new URL((await opened(page))!);
    expect(Object.fromEntries(link.searchParams)).toEqual({ q: "/qa:analyse-branch main https://github.com/shop/shop/tree/feature/prices", folder: process.cwd() });
    // The person did not give this folder, so the page does not show it.
    await expect(page.getByRole("main")).not.toContainText(process.cwd());
  });

  test("offers the analyses of this computer, the newest first, or a link", async ({ page }) => {
    const board = new BoardPage(page);
    await board.goto();
    await board.open("Plan the tests of a version");
    await expect(board.options("Branch analysis")).toHaveText(["shop 1.1.0, from 2026-02-20", "shop 1.0.0, from 2026-01-10", "Another one"]);
    await board.showCommand();
    await expect(board.command).toHaveText("/qa:plan-tests qa-sessions/shop-1.1.0");

    await board.choose("Branch analysis", "Another one");
    await board.openButton.click();
    await expect(board.message).toHaveText("Fill in first: Branch analysis");
    await board.fill("Link or file: branch analysis", "https://claude.ai/artifacts/1");
    await expect(board.command).toHaveText("/qa:plan-tests https://claude.ai/artifacts/1");
  });

  test("offers only the sessions with a plan, and remembers where the version is running", async ({ page }) => {
    const board = new BoardPage(page);
    await board.goto();
    await board.open("Test with a companion");
    await expect(board.options("Test plan")).toHaveText(["shop 1.0.0, from 2026-01-10", "Another one"]);
    await board.fill("Where the version is running", "http://localhost:3000");
    await page.reload();
    await board.showCommand();
    await expect(board.command).toHaveText("/qa:test-version qa-sessions/shop-1.0.0 http://localhost:3000");
  });
});

test("an unknown skill is not found", async ({ page }) => {
  const response = await page.goto("/qa-board/nothing");
  expect(response?.status()).toBe(404);
});

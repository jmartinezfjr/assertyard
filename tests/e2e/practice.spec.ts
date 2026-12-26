import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

// One way to solve each exercise of the practice pages.
const exercise = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test.describe("forms", () => {
  test.beforeEach(({ page }) => page.goto("/practice/forms").then(() => {}));

  test("registration", async ({ page }) => {
    const form = exercise(page, "Registration");
    await form.getByRole("button", { name: "Send registration" }).click();
    await expect(form.getByLabel("Full name")).toHaveAccessibleDescription("Enter your name");
    await expect(form.getByLabel("I accept the practice rules")).toHaveAccessibleDescription("Accept the rules to continue");
    await expect(form.getByRole("status")).toHaveCount(0);

    await form.getByLabel("Full name").fill("Sam Lee");
    await form.getByLabel("Contact email").fill("sam@example.com");
    await form.getByLabel("Level").selectOption("Senior");
    await form.getByLabel("Start date").fill("2027-01-15");
    await form.getByLabel("Playwright").check();
    await form.getByLabel("Accessibility").check();
    await form.getByLabel("Chat").check();
    await form.getByLabel("I accept the practice rules").check();
    await form.getByRole("button", { name: "Send registration" }).click();
    await expect(form.getByRole("definition")).toHaveText(["Sam Lee", "sam@example.com", "Senior", "Playwright, Accessibility", "Chat", "2027-01-15", "None"]);
  });

  test("other controls", async ({ page }) => {
    await page.getByLabel("Volume").fill("70");
    await expect(page.getByText("70%", { exact: true })).toBeVisible();
    await page.getByRole("switch", { name: "Email alerts" }).click();
    await expect(page.getByRole("switch", { name: "Email alerts" })).toBeChecked();
    await expect(page.getByLabel("Secret word", { exact: true })).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show secret word" }).click();
    await expect(page.getByLabel("Secret word", { exact: true })).toHaveAttribute("type", "text");
  });

  test("city with suggestions", async ({ page }) => {
    const city = page.getByRole("combobox", { name: "City" });
    await city.fill("to");
    await page.getByRole("option", { name: "Toronto" }).click();
    await expect(page.getByText("You chose Toronto")).toBeVisible();

    await city.fill("v");
    await expect(page.getByRole("listbox", { name: "Cities" }).getByRole("option")).toHaveText(["Vancouver"]);
    await city.press("ArrowDown");
    await city.press("Enter");
    await expect(page.getByText("You chose Vancouver")).toBeVisible();
  });
});

test("buttons and keys", async ({ page }) => {
  await page.goto("/practice/buttons");
  const clicks = exercise(page, "Kinds of click");
  await clicks.getByRole("button", { name: "Click me", exact: true }).click();
  await expect(clicks.getByRole("status")).toHaveText("Single click");
  await clicks.getByRole("button", { name: "Double-click me" }).dblclick();
  await expect(clicks.getByRole("status")).toHaveText("Double click");
  await clicks.getByRole("button", { name: "Right-click me" }).click({ button: "right" });
  await expect(clicks.getByRole("status")).toHaveText("Right click");

  await page.getByRole("button", { name: "Increase" }).click({ clickCount: 5 });
  await expect(page.getByLabel("Count", { exact: true })).toHaveText("5");
  await page.getByRole("button", { name: "Decrease" }).click({ clickCount: 5 });
  await expect(page.getByRole("button", { name: "Decrease" })).toBeDisabled();

  await page.getByRole("button", { name: "Bold" }).click();
  await expect(page.getByRole("button", { name: "Bold", pressed: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Launch" })).toBeDisabled();
  await page.getByLabel("Unlock").check();
  await page.getByRole("button", { name: "Launch" }).click();
  await expect(page.getByTestId("launch-result")).toHaveText("Launched");

  await expect(page.getByRole("tooltip")).toBeHidden();
  await page.getByRole("button", { name: "Delivery time" }).hover();
  await expect(page.getByRole("tooltip")).toBeVisible();

  const keys = page.getByLabel("Press any key here");
  await keys.press("Control+s");
  await expect(keys).toHaveValue("Ctrl+s");
  await keys.press("ArrowUp");
  await expect(keys).toHaveValue("ArrowUp");
});

test("dialogs and tabs", async ({ page, context }) => {
  await page.goto("/practice/dialogs");
  const browser = exercise(page, "Browser dialogs");
  page.once("dialog", (dialog) => dialog.dismiss());
  await browser.getByRole("button", { name: "Show confirm" }).click();
  await expect(browser.getByRole("status")).toHaveText("Report kept");
  page.once("dialog", (dialog) => dialog.accept("Sam"));
  await browser.getByRole("button", { name: "Show prompt" }).click();
  await expect(browser.getByRole("status")).toHaveText("Hello, Sam");

  await page.getByRole("button", { name: "Choose a plan" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Team" }).click();
  await page.getByRole("button", { name: "Choose a plan" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("plan")).toHaveText("Plan: Team");

  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved")).toBeVisible();
  await expect(page.getByText("Settings saved")).toBeHidden();

  await page.getByRole("tab", { name: "Shipping" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("one business day");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Details" })).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("quartered target");

  const [opened] = await Promise.all([context.waitForEvent("page"), page.getByRole("link", { name: "Open the API page in a new tab" }).click()]);
  await expect(opened.getByRole("heading", { name: "API", exact: true })).toBeVisible();
});

test("tables", async ({ page }) => {
  await page.goto("/practice/tables");
  const names = page.getByRole("rowheader");
  await expect(names).toHaveText(["Accounts", "Billing", "Checkout", "Reports", "Search"]);
  await page.getByRole("button", { name: "Tests" }).click();
  await expect(names).toHaveText(["Accounts", "Billing", "Checkout", "Reports", "Search"]);
  await page.getByRole("button", { name: "Tests" }).click();
  await expect(names).toHaveText(["Search", "Reports", "Checkout", "Billing", "Accounts"]);
  await expect(page.getByRole("columnheader", { name: "Tests" })).toHaveAttribute("aria-sort", "descending");

  await page.getByLabel("Select Search").check();
  await page.getByLabel("Select Billing").check();
  await expect(page.getByText("2 selected, $30.65")).toBeVisible();
  await expect(page.getByLabel("Select all")).toBeChecked({ indeterminate: true });
  await page.getByLabel("Select all").check();
  await expect(page.getByText("5 selected, $61.65")).toBeVisible();
});

test("drag and drop", async ({ page }) => {
  await page.goto("/practice/drag-and-drop");
  const column = (name: string) => page.getByRole("region", { name, exact: true });
  await expect(page.getByLabel("Column of Login works")).toBeEnabled();
  await column("To test").getByText("Login works").dragTo(column("Passed"));
  await expect(column("Passed")).toContainText("Login works");
  await page.getByLabel("Column of Stock goes down").selectOption("Failed");
  await expect(column("Failed")).toContainText("Stock goes down");
  await expect(column("To test").getByRole("heading")).toHaveText("To test (1)");
});

test("waiting", async ({ page }) => {
  await page.goto("/practice/waiting");
  await page.getByRole("button", { name: "Load report" }).click();
  await page.getByRole("button", { name: "Run the suite" }).click();
  await page.getByRole("button", { name: "Hide banner" }).click();

  const service = exercise(page, "Service that fails");
  await service.getByRole("button", { name: "Send results" }).click();
  await expect(service.getByRole("status")).toHaveText("The service is unavailable");
  await service.getByRole("button", { name: "Try again" }).click();
  await expect(service.getByRole("status")).toHaveText("The service is unavailable");
  await service.getByRole("button", { name: "Try again" }).click();
  await expect(service.getByRole("status")).toHaveText("Sent after 3 attempts");

  await expect(page.getByTestId("banner")).toHaveCount(0);
  await expect(page.getByText("Report ready: 128 tests passed")).toBeVisible();
  await expect(page.getByText("Suite finished")).toBeVisible();
});

test.describe("frames", () => {
  test.beforeEach(({ page }) => page.goto("/practice/frames").then(() => {}));

  test("three layers", async ({ page }) => {
    const one = page.frameLocator('iframe[title="Layer one"]');
    const three = one.frameLocator('iframe[title="Layer two"]').frameLocator('iframe[title="Layer three"]');
    await three.getByLabel("Code").fill("QA-42");
    await three.getByRole("button", { name: "Send code" }).click();
    await expect(one.getByText("Code received: QA-42")).toBeVisible();
  });

  test("slow content", async ({ page }) => {
    const frame = page.frameLocator('iframe[title="Newsletter"]');
    await frame.getByRole("button", { name: "Subscribe" }).click();
    await expect(frame.getByRole("status")).toHaveText("Subscribed");
  });

  test("a reload in the middle", async ({ page }) => {
    const frame = page.frameLocator('iframe[title="Payment"]');
    await frame.getByRole("button", { name: "Continue" }).click();
    await frame.getByRole("button", { name: "Pay now" }).click();
    await expect(frame.getByRole("status")).toHaveText("Payment accepted");
  });

  test("two that look the same", async ({ page }) => {
    const shipping = page.frameLocator('iframe[title="Shipping address"]');
    await shipping.getByLabel("Street").fill("10 King St");
    await shipping.getByRole("button", { name: "Save" }).click();
    await expect(shipping.getByRole("status")).toHaveText("Saved: 10 King St");
    await expect(page.frameLocator('iframe[title="Billing address"]').getByLabel("Street")).toHaveValue("");
  });

  test("shadow DOM, with and without a frame", async ({ page }) => {
    const frame = page.frameLocator('iframe[title="Rating"]');
    await frame.getByRole("button", { name: "Rate 5 stars" }).click();
    await expect(frame.getByRole("status")).toHaveText("Thanks for rating");

    const host = page.getByTestId("shadow-host");
    await host.getByLabel("Build number").fill("42");
    await host.getByRole("button", { name: "Check build" }).click();
    await expect(host.getByRole("status")).toHaveText("Build 42 is green");
  });
});

test("files", async ({ page }) => {
  await page.goto("/practice/files");
  const input = page.getByLabel("Result files");
  await expect(input).toBeEnabled();
  const file = (name: string, content: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(content) });
  await input.setInputFiles([file("a.csv", "x\ny\n"), file("b.txt", "z")]);
  await expect(page.getByRole("list", { name: "Files read" }).getByRole("listitem")).toHaveText(["a.csv: 2 lines, 4 bytes", "b.txt: 1 lines, 1 bytes"]);
  await input.setInputFiles(file("photo.png", "x"));
  await expect(page.getByText("photo.png is not a CSV or TXT file")).toBeVisible();
  await input.setInputFiles(file("big.csv", "x".repeat(100_001)));
  await expect(page.getByText("big.csv is larger than 100 KB")).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download results" }).click()]);
  expect(download.suggestedFilename()).toBe("results.csv");
  expect(await readFile(await download.path(), "utf8")).toContain("Login works,passed");
});

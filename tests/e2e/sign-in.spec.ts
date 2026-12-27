import { accountOf, expect, test } from "../support/fixtures";
import { SignInPage } from "./pages/sign-in-page";

test("a visitor starts working without seeing a sign-in screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open the app" }).click();
  await expect(page.getByText("12 products, page 1 of 2")).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("Guest");
});

test("a guest keeps the changes after a reload, and starts over on request", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("button", { name: "Delete 27-inch Monitor" }).click();
  await page.getByRole("button", { name: "Delete product" }).click();
  await expect(page.getByText("11 products")).toBeVisible();
  await page.reload();
  await expect(page.getByText("11 products")).toBeVisible();

  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByText("12 products")).toBeVisible();
});

test("an ended session is explained instead of losing data silently", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "session", value: "expired", url: baseURL! }]);
  await page.goto("/products");
  await expect(page.getByText("Your last session is over.")).toBeVisible();
  await page.getByRole("button", { name: "Start with new data" }).click();
  await expect(page.getByText("12 products")).toBeVisible();
});

test("practice accounts sign in and out", async ({ page }) => {
  const signIn = new SignInPage(page);
  await signIn.goto();
  const viewer = await signIn.createViewer();
  await expect(page.getByText("These are two different accounts. One is enough to sign in.")).toBeVisible();
  await signIn.signIn(viewer);
  await expect(page).toHaveURL("/products");
  await expect(page.getByRole("banner")).toContainText("Vic Viewer");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/practice/sign-in");
  await expect(page.getByRole("banner")).not.toContainText("Vic Viewer");
});

test("a failed sign-in explains why", async ({ page, workspace }) => {
  const signIn = new SignInPage(page);
  await signIn.goto();
  await signIn.submit();
  await expect(signIn.email).toHaveAccessibleDescription("Enter a valid email");
  await expect(signIn.password).toHaveAccessibleDescription("Password is required");

  await signIn.signIn({ ...accountOf(workspace, "admin"), password: "wrong" });
  await expect(page.getByText("Email or password is incorrect")).toBeVisible();
  await expect(page).toHaveURL("/practice/sign-in");
});

test("a person who makes mistakes still enters, and enters again after signing out", async ({ page, workspace }) => {
  const signIn = new SignInPage(page);
  const viewer = accountOf(workspace, "viewer");
  await signIn.goto();
  for (const password of ["first try", "second try"]) {
    await signIn.signIn({ ...viewer, password });
    await expect(signIn.message).toHaveText("Email or password is incorrect");
  }
  for (let time = 0; time < 2; time++) {
    await signIn.signIn(viewer);
    await expect(page).toHaveURL("/products");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/practice/sign-in");
  }
});

test("a blocked person reads how long to wait, and that the password is not the problem", async ({ page, request, workspace }) => {
  const viewer = accountOf(workspace, "viewer");
  for (let i = 0; i < 10; i++) await request.post("/api/v1/auth/login", { data: { ...viewer, password: "wrong" } });
  const signIn = new SignInPage(page);
  await signIn.goto();
  await signIn.signIn(viewer);
  await expect(signIn.message).toHaveText(/^Too many wrong passwords\. Wait \d+ (minutes?|seconds?) and try again\. Until then, the right password is refused too\.$/);
});

test("the owner's page exists only at its secret address", async ({ page }) => {
  expect((await page.goto("/enter/guess"))?.status()).toBe(404);
  expect((await page.goto(`/enter/${process.env.OWNER_KEY}`))?.status()).toBe(200);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

import { expect, test } from "../support/fixtures";
import { SignInPage } from "./pages/sign-in-page";
import { UsersPage } from "./pages/users-page";

test("an admin gives access, changes the role and takes it away", async ({ adminPage, browser }) => {
  const users = new UsersPage(adminPage);
  await users.goto();
  await users.newUserButton.click();
  await users.submit();
  await expect(users.name).toHaveAccessibleDescription(/Name is required/);
  const account = await users.create("Ana Costa", "Viewer");

  const ana = await (await browser.newContext()).newPage();
  const signIn = new SignInPage(ana);
  await signIn.goto();
  await signIn.signIn(account);
  await expect(ana.getByText("Only admins can change products.")).toBeVisible();
  await expect(ana.getByRole("link", { name: "Users" })).toHaveCount(0);
  const anaUsers = new UsersPage(ana);
  await anaUsers.goto();
  await expect(ana.getByText("Only admins can manage users.")).toBeVisible();

  await users.roleOf("Ana Costa").selectOption("Admin");
  await expect(users.roleOf("Ana Costa")).toBeEnabled();
  await expect(users.roleOf("Ana Costa")).toHaveValue("admin");
  await ana.reload();
  await expect(anaUsers.newUserButton).toBeVisible();

  await users.button("Deactivate", "Ana Costa").click();
  await expect(users.button("Activate", "Ana Costa")).toBeVisible();
  await ana.reload();
  await expect(ana.getByText("Your last session is over.")).toBeVisible();
});

test("an admin cannot change their own access", async ({ adminPage }) => {
  const users = new UsersPage(adminPage);
  await users.goto();
  await expect(users.roleOf("Alex Admin")).toBeDisabled();
  await expect(users.row("Alex Admin")).toContainText("This is you");
});

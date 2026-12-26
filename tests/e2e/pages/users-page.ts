import type { Page } from "@playwright/test";

export class UsersPage {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get dialog() {
    return this.page.getByRole("dialog");
  }
  get name() {
    return this.dialog.getByLabel("Name");
  }
  get newUserButton() {
    return this.page.getByRole("button", { name: "New user" });
  }
  roleOf(name: string) {
    return this.page.getByLabel(`Role of ${name}`);
  }
  row(name: string) {
    return this.page.getByRole("row").filter({ hasText: name });
  }
  button(action: "Activate" | "Deactivate", name: string) {
    return this.page.getByRole("button", { name: `${action} ${name}`, exact: true });
  }

  async goto() {
    await this.page.goto("/users");
  }
  async submit() {
    await this.dialog.getByRole("button", { name: "Create user" }).click();
  }
  /** Fills in the open form and returns the account, which the page shows only once. */
  async create(name: string, role: "Admin" | "Viewer") {
    await this.name.fill(name);
    await this.dialog.getByLabel("Role").selectOption(role);
    await this.submit();
    return {
      email: await this.page.getByTestId("new-email").innerText(),
      password: await this.page.getByTestId("new-password").innerText(),
    };
  }
}

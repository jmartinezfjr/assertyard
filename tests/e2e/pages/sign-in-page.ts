import type { Page } from "@playwright/test";

/** The practice sign-in screen. */
export class SignInPage {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get email() {
    return this.page.getByLabel("Email");
  }
  get password() {
    return this.page.getByLabel("Password");
  }

  get message() {
    return this.page.getByRole("main").getByRole("alert");
  }

  async goto() {
    await this.page.goto("/practice/sign-in");
  }
  async submit() {
    await this.page.getByRole("button", { name: "Sign in" }).click();
  }
  async signIn(account: { email: string; password: string }) {
    await this.email.fill(account.email);
    await this.password.fill(account.password);
    await this.submit();
  }
  /** Asks the site for new accounts and reads the viewer's from the screen. */
  async createViewer() {
    await this.page.getByRole("button", { name: "Create practice accounts" }).click();
    return {
      email: await this.page.getByTestId("viewer-email").innerText(),
      password: await this.page.getByTestId("viewer-password").innerText(),
    };
  }
}

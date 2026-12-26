import type { Page } from "@playwright/test";

/** The QA board: the catalogue and the page of one skill. */
export class BoardPage {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get command() {
    return this.page.getByLabel("Command", { exact: true });
  }
  get openButton() {
    return this.page.getByRole("link", { name: "Open in Claude" });
  }
  get folder() {
    return this.page.getByLabel("Folder of the project on this computer");
  }
  get message() {
    return this.page.getByRole("status");
  }
  /** The link in the catalogue. The menu at the side has the same names. */
  skillLink(title: string) {
    return this.page.getByRole("list").getByRole("link", { name: title });
  }
  stage(name: string) {
    return this.page.getByRole("region", { name });
  }

  async goto() {
    await this.page.goto("/qa-board");
  }
  async open(title: string) {
    await this.skillLink(title).click();
    await this.page.getByRole("heading", { level: 1, name: title }).waitFor();
  }
  async fill(field: string, value: string) {
    await this.page.getByLabel(field, { exact: true }).fill(value);
  }
  async copy() {
    await this.page.getByRole("button", { name: "Copy command" }).click();
  }
}

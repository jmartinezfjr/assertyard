import type { Page } from "@playwright/test";

type Action = "Approve order" | "Reject order" | "Cancel order" | "Mark as shipped";

/** One order, with its history and the steps it can take. */
export class OrderPage {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get heading() {
    return this.page.getByRole("heading", { name: /^Order \d+$/ });
  }
  get total() {
    return this.page.getByTestId("total");
  }
  get history() {
    return this.page.getByRole("region", { name: "History" }).getByRole("listitem");
  }
  get dialog() {
    return this.page.getByRole("dialog");
  }
  get reason() {
    return this.dialog.getByLabel("Reason");
  }
  /** Every step offered to the person using the page. */
  get actions() {
    return this.page.getByRole("button", { name: /^(Approve|Reject|Cancel|Mark)/ });
  }
  action(name: Action) {
    return this.page.getByRole("button", { name });
  }

  async openFromList(number: number) {
    await this.page.goto("/orders");
    await this.page.getByRole("link", { name: `Order ${number}`, exact: true }).click();
  }
  async confirmRejection() {
    await this.dialog.getByRole("button", { name: "Reject order" }).click();
  }
}

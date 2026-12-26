import type { Page } from "@playwright/test";

type Values = Partial<Record<"Name" | "SKU" | "Price" | "Stock" | "Category", string>>;

/** What a person can do on the products page, in one place. */
export class ProductsPage {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get dialog() {
    return this.page.getByRole("dialog");
  }
  get status() {
    return this.page.getByRole("status");
  }
  row(name: string) {
    return this.page.getByRole("row").filter({ has: this.page.getByRole("rowheader", { name, exact: true }) });
  }
  field(label: keyof Values) {
    return this.dialog.getByLabel(label, { exact: true });
  }

  async fill({ Category, ...texts }: Values) {
    for (const [label, value] of Object.entries(texts)) await this.field(label as keyof Values).fill(value);
    if (Category) await this.field("Category").selectOption(Category);
  }
  async save() {
    await this.dialog.getByRole("button", { name: "Save product" }).click();
  }
  async search(text: string) {
    await this.page.getByLabel("Search by name or SKU").fill(text);
    await this.page.getByRole("button", { name: "Apply" }).click();
  }
}

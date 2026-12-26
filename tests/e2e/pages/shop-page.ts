import { expect, type Page } from "@playwright/test";
import { OrderPage } from "./order-page";

/** The new order screen: catalogue and cart. */
export class ShopPage {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get coupon() {
    return this.page.getByLabel("Coupon", { exact: true });
  }
  get discount() {
    return this.page.getByTestId("discount");
  }
  get total() {
    return this.page.getByTestId("total");
  }
  get placeOrderButton() {
    return this.page.getByRole("button", { name: "Place order" });
  }
  addButton(product: string) {
    return this.page.getByRole("button", { name: `Add ${product}` });
  }
  catalogItem(product: string) {
    return this.page.getByRole("listitem").filter({ hasText: product });
  }

  async goto() {
    await this.page.goto("/orders/new");
  }
  async setQuantity(product: string, quantity: number) {
    await this.page.getByLabel(`Quantity of ${product}`).selectOption(String(quantity));
  }
  async add(product: string, quantity = 1) {
    await this.addButton(product).click();
    if (quantity > 1) await this.setQuantity(product, quantity);
  }
  async applyCoupon(code: string) {
    await this.coupon.fill(code);
    await this.page.getByRole("button", { name: "Apply" }).click();
  }
  /** Leaves on the page of the order that was placed. */
  async placeOrder() {
    await this.placeOrderButton.click();
    const order = new OrderPage(this.page);
    await expect(order.heading).toBeVisible();
    return order;
  }
}

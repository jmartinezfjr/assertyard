import type { Browser, Page } from "@playwright/test";
import type { Role, Workspace } from "@/contracts";
import { accountOf, expect, test } from "../support/fixtures";
import { OrderPage } from "./pages/order-page";
import { ProductsPage } from "./pages/products-page";
import { ShopPage } from "./pages/shop-page";

/** Each role has its own browser context, like two people at two computers. */
async function openAs(browser: Browser, workspace: Workspace, role: Role): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  const response = await page.request.post("/api/v1/auth/login", { data: accountOf(workspace, role) });
  expect(response.status()).toBe(200);
  return page;
}

test("a customer buys with a coupon, and an admin approves and ships", async ({ browser, workspace }) => {
  const customer = await openAs(browser, workspace, "viewer");
  const shop = new ShopPage(customer);
  await shop.goto();
  await shop.add("Wireless Headphones", 2);
  await expect(shop.total).toHaveText("$293.78");
  await shop.applyCoupon("save10");
  await expect(customer.getByText("SAVE10 applied")).toBeVisible();
  await expect(shop.discount).toHaveText("-$26.00");

  const placed = await shop.placeOrder();
  await expect(customer.getByText("Waiting for approval")).toBeVisible();
  await expect(placed.total).toHaveText("$264.40");
  await expect(placed.actions).toHaveText(["Cancel order"]);

  const received = new OrderPage(await openAs(browser, workspace, "admin"));
  await received.openFromList(1);
  await received.action("Approve order").click();
  await received.action("Mark as shipped").click();
  await expect(received.history).toHaveCount(3);
  await expect(received.actions).toHaveCount(0);

  await customer.reload();
  await expect(placed.history).toHaveText([/^Placed by Vic Viewer/, /^Approved by Alex Admin/, /^Shipped by Alex Admin/]);
  await customer.goto("/products?search=AUD-001");
  await expect(new ProductsPage(customer).row("Wireless Headphones")).toContainText("22");
});

test("rejecting needs a reason and returns the stock", async ({ adminPage: page }) => {
  const shop = new ShopPage(page);
  await shop.goto();
  await shop.add("Portable Monitor");
  const order = await shop.placeOrder();

  await order.action("Reject order").click();
  await order.confirmRejection();
  await expect(order.reason).toHaveAccessibleDescription("Say why the order is rejected");
  await order.reason.fill("Out of the delivery area");
  await order.confirmRejection();
  await expect(order.history.last()).toContainText("Reason: Out of the delivery area");

  await shop.goto();
  await expect(shop.catalogItem("Portable Monitor")).toContainText("6 in stock");
});

test("the cart respects stock and coupon rules", async ({ adminPage: page }) => {
  const shop = new ShopPage(page);
  await shop.goto();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await expect(shop.addButton("USB-C Hub")).toBeDisabled();

  await shop.add("Memory Card 128GB");
  await shop.applyCoupon("SAVE10");
  await expect(shop.coupon).toHaveAccessibleDescription(/needs a subtotal of at least \$100/);

  // Valid with five units, and no longer valid with one.
  await shop.setQuantity("Memory Card 128GB", 5);
  await shop.applyCoupon("SAVE10");
  await expect(page.getByText("SAVE10 applied")).toBeVisible();
  await shop.setQuantity("Memory Card 128GB", 1);
  await expect(shop.placeOrderButton).toBeDisabled();
});

test("someone else buys the last unit first", async ({ browser, workspace }) => {
  const slow = new ShopPage(await openAs(browser, workspace, "viewer"));
  await slow.goto();
  await slow.add("Portable Monitor", 6);

  const fast = new ShopPage(await openAs(browser, workspace, "admin"));
  await fast.goto();
  await fast.add("Portable Monitor");
  await fast.placeOrder();

  await slow.placeOrderButton.click();
  await expect(slow.page.getByText("Portable Monitor has only 5 in stock")).toBeVisible();
});

test("an admin who decides late sees what already happened", async ({ browser, workspace }) => {
  const shop = new ShopPage(await openAs(browser, workspace, "admin"));
  await shop.goto();
  await shop.add("Laptop Stand");
  const first = await shop.placeOrder();

  const second = new OrderPage(await openAs(browser, workspace, "admin"));
  await second.openFromList(1);
  await expect(second.action("Approve order")).toBeEnabled();
  await first.action("Cancel order").click();
  await expect(first.actions).toHaveCount(0);

  await second.action("Approve order").click();
  await expect(second.page.getByText("This order is cancelled, so it cannot become approved")).toBeVisible();
});

import { accountOf, expect, test } from "../support/fixtures";
import { ProductsPage } from "./pages/products-page";

test("an admin creates, edits and deletes a product", async ({ adminPage }) => {
  const products = new ProductsPage(adminPage);

  await adminPage.getByRole("button", { name: "New product" }).click();
  await products.fill({ Name: "A4 Webcam", SKU: "cam-001", Category: "Accessories", Price: "89.90", Stock: "3" });
  await products.save();
  await expect(products.status).toHaveText("A4 Webcam was created");
  await expect(products.row("A4 Webcam")).toContainText("CAM-001");
  await expect(products.row("A4 Webcam")).toContainText("$89.90");

  await adminPage.getByRole("button", { name: "Edit A4 Webcam" }).click();
  await expect(products.field("Price")).toHaveValue("89.90");
  await products.fill({ Stock: "0" });
  await products.save();
  await expect(products.row("A4 Webcam")).toContainText("Out of stock");

  await adminPage.getByRole("button", { name: "Delete A4 Webcam" }).click();
  await products.dialog.getByRole("button", { name: "Delete product" }).click();
  await expect(products.status).toHaveText("A4 Webcam was deleted");
  await expect(products.row("A4 Webcam")).toHaveCount(0);
});

test("the form explains each mistake and keeps what was typed", async ({ adminPage }) => {
  const products = new ProductsPage(adminPage);
  await adminPage.getByRole("button", { name: "New product" }).click();
  await products.fill({ Name: "Webcam", SKU: "AUD-001", Price: "-10", Stock: "1.5" });
  await products.save();
  await expect(products.field("Price")).toHaveAccessibleDescription("Enter a valid price");
  await expect(products.field("Stock")).toHaveAccessibleDescription("Enter a whole number");
  await expect(products.field("Category")).toHaveAccessibleDescription("Choose a category");

  // Only the server knows that this SKU is taken.
  await products.fill({ Category: "Audio", Price: "10", Stock: "1" });
  await products.save();
  await expect(products.field("SKU")).toHaveAccessibleDescription(/This SKU is already in use/);
  await expect(products.field("Name")).toHaveValue("Webcam");
});

test("a server failure is shown, and trying again works", async ({ adminPage }) => {
  const products = new ProductsPage(adminPage);
  // Stub: the first attempt gets an error the real server would rarely give.
  await adminPage.route("**/api/v1/products", (route) => route.fulfill({ status: 500, body: "" }), { times: 1 });

  await adminPage.getByRole("button", { name: "New product" }).click();
  await products.fill({ Name: "A4 Webcam", SKU: "CAM-001", Category: "Audio", Price: "10", Stock: "1" });
  await products.save();
  await expect(products.dialog.getByRole("alert")).toHaveText("Something went wrong. Try again.");
  await products.save();
  await expect(products.row("A4 Webcam")).toBeVisible();
});

test("products can be searched, sorted and paged", async ({ adminPage }) => {
  const products = new ProductsPage(adminPage);
  await adminPage.getByRole("link", { name: "Next" }).click();
  await expect(adminPage.getByText("page 2 of 2")).toBeVisible();

  await products.search("monitor");
  await expect(adminPage.getByText("2 products, page 1 of 1")).toBeVisible();

  await adminPage.getByLabel("Sort by").selectOption("Price, high to low");
  await adminPage.getByRole("button", { name: "Apply" }).click();
  await expect(adminPage.getByRole("rowheader")).toHaveText(["27-inch Monitor", "Portable Monitor"]);

  await products.search("does not exist");
  await expect(adminPage.getByText("No products match these filters.")).toBeVisible();
});

test("a viewer sees products but no way to change them", async ({ page, workspace }) => {
  await page.request.post("/api/v1/auth/login", { data: accountOf(workspace, "viewer") });
  await page.goto("/products");
  await expect(page.getByText("Only admins can change products.")).toBeVisible();
  await expect(page.getByRole("rowheader")).toHaveCount(10);
  await expect(page.getByRole("button", { name: /new|edit|delete/i })).toHaveCount(0);
});

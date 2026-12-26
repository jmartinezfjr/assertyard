import { afterAll, beforeAll, expect, it } from "vitest";
import { productQuery, type User } from "@/contracts";
import { connect, migrate, type Db } from "@/server/db";
import { getOrder, listOrders, moveOrder, placeOrder, quoteOrder } from "@/server/orders";
import { deleteProduct, getProduct, listProducts, updateProduct } from "@/server/products";
import { listUsers } from "@/server/users";
import { createWorkspace } from "@/server/workspaces";

let db: Db;
beforeAll(async () => {
  db = await connect(process.env.DATABASE_URL);
  await migrate(db);
});
afterAll(() => db?.close());

async function shop() {
  const { id: workspaceId } = await createWorkspace(db);
  const users = (await listUsers(db, workspaceId)).items;
  const as = (role: User["role"]) => ({ ...users.find((user) => user.role === role)!, workspaceId });
  const products = (await listProducts(db, workspaceId, productQuery.parse({ pageSize: 50 }))).items;
  const product = (sku: string) => products.find((item) => item.sku === sku)!;
  const stock = async (sku: string) => (await getProduct(db, workspaceId, product(sku).id)).stock;
  const line = (sku: string, quantity: number) => ({ productId: product(sku).id, quantity });
  return { workspaceId, admin: as("admin"), viewer: as("viewer"), product, stock, line };
}

it("placing an order charges the quoted price and takes the stock", async () => {
  const { viewer, line, stock } = await shop();
  const input = { lines: [line("AUD-001", 2), line("STO-003", 1)], coupon: "SAVE10" };
  const quote = await quoteOrder(db, viewer, input);
  expect(await stock("AUD-001")).toBe(24);

  const order = await placeOrder(db, viewer, input);
  expect(order).toMatchObject({ ...quote, number: 1, status: "pending", customerName: "Vic Viewer", coupon: "SAVE10" });
  expect(order.subtotalCents).toBe(2 * 12_999 + 1_299);
  expect([await stock("AUD-001"), await stock("STO-003")]).toEqual([22, 119]);
});

it("a failed order changes nothing, even when only its last product is missing", async () => {
  const { admin, line, stock } = await shop();
  await expect(placeOrder(db, admin, { lines: [line("AUD-001", 5), line("ACC-003", 1)] })).rejects.toMatchObject({
    status: 409,
    code: "out_of_stock",
    message: "USB-C Hub has only 0 in stock",
  });
  await expect(placeOrder(db, admin, { lines: [line("STO-003", 1)], coupon: "SAVE10" })).rejects.toMatchObject({ status: 422 });
  expect([await stock("AUD-001"), await stock("STO-003")]).toEqual([24, 120]);
  expect((await listOrders(db, admin)).total).toBe(0);
});

it("two people cannot buy the last units", async () => {
  const { admin, viewer, line, stock } = await shop();
  const results = await Promise.allSettled([
    placeOrder(db, admin, { lines: [line("DSP-002", 4)] }),
    placeOrder(db, viewer, { lines: [line("DSP-002", 4)] }),
  ]);
  expect(results.map((result) => result.status).toSorted()).toEqual(["fulfilled", "rejected"]);
  expect(await stock("DSP-002")).toBe(2);
});

it("rejecting or cancelling returns the stock, and approving does not", async () => {
  const { admin, viewer, line, stock } = await shop();
  const place = () => placeOrder(db, viewer, { lines: [line("AUD-002", 2)] });
  const [first, second, third] = [await place(), await place(), await place()];
  expect(await stock("AUD-002")).toBe(2);

  await moveOrder(db, admin, first.id, { to: "rejected", reason: "Wrong address" });
  await moveOrder(db, viewer, second.id, { to: "cancelled" });
  await moveOrder(db, admin, third.id, { to: "approved" });
  expect(await stock("AUD-002")).toBe(6);

  expect((await getOrder(db, viewer, first.id)).history).toMatchObject([
    { status: "pending", by: "Vic Viewer", reason: null },
    { status: "rejected", by: "Alex Admin", reason: "Wrong address" },
  ]);
  expect((await listOrders(db, admin, "cancelled")).items.map((order) => order.id)).toEqual([second.id]);
});

it("the stock is returned only once when two people reject at the same time", async () => {
  const { admin, line, stock } = await shop();
  const order = await placeOrder(db, admin, { lines: [line("AUD-002", 3)] });
  const reject = () => moveOrder(db, admin, order.id, { to: "rejected", reason: "Duplicate" });
  const results = await Promise.allSettled([reject(), reject()]);
  expect(results.map((result) => result.status).toSorted()).toEqual(["fulfilled", "rejected"]);
  expect(await stock("AUD-002")).toBe(8);
});

it("a viewer cannot see the orders of other people", async () => {
  const { admin, viewer, line } = await shop();
  const order = await placeOrder(db, admin, { lines: [line("AUD-001", 1)] });
  expect((await listOrders(db, viewer)).total).toBe(0);
  await expect(getOrder(db, viewer, order.id)).rejects.toMatchObject({ status: 404 });
  await expect(moveOrder(db, viewer, order.id, { to: "cancelled" })).rejects.toMatchObject({ status: 404 });
});

it("an old order keeps its price and name after the product changes or is deleted", async () => {
  const { workspaceId, admin, product, line } = await shop();
  const order = await placeOrder(db, admin, { lines: [line("AUD-003", 1)] });
  const { id, sku, category, stock } = product("AUD-003");
  await updateProduct(db, workspaceId, id, { name: "Renamed", sku, category, stock, priceCents: 1 });
  await deleteProduct(db, workspaceId, id);
  expect((await getOrder(db, admin, order.id)).lines).toEqual([{ name: "Bluetooth Speaker", sku: "AUD-003", priceCents: 7900, quantity: 1 }]);
  // There is no product to give the stock back to.
  await expect(moveOrder(db, admin, order.id, { to: "cancelled" })).resolves.toMatchObject({ status: "cancelled" });
});

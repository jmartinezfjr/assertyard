import type { APIRequestContext } from "@playwright/test";
import { orderDetail, orderList, productPage, quote, type NewOrder } from "@/contracts";
import { expect, expectBody, expectError, test } from "../support/fixtures";

const ORDERS = "/api/v1/orders";

async function lines(api: APIRequestContext, wanted: Record<string, number>): Promise<NewOrder["lines"]> {
  const { items } = await expectBody(await api.get("/api/v1/products?pageSize=50"), 200, productPage);
  return Object.entries(wanted).map(([sku, quantity]) => ({ productId: items.find((item) => item.sku === sku)!.id, quantity }));
}
const place = async (api: APIRequestContext) => expectBody(await api.post(ORDERS, { data: { lines: await lines(api, { "AUD-001": 1 }) } }), 201, orderDetail);
const move = (api: APIRequestContext, id: string, data: object) => api.post(`${ORDERS}/${id}/transitions`, { data });

test("an order goes from the customer to shipping", async ({ admin, viewer }) => {
  const { id } = await place(viewer);
  await expectBody(await move(admin, id, { to: "approved" }), 200, orderDetail);
  const shipped = await expectBody(await move(admin, id, { to: "shipped" }), 200, orderDetail);
  expect(shipped.history.map((event) => event.status)).toEqual(["pending", "approved", "shipped"]);
  expect(await expectBody(await viewer.get(`${ORDERS}/${id}`), 200, orderDetail)).toEqual(shipped);
});

// Data-driven: the same check for each row.
for (const { wanted, coupon, total } of [
  { wanted: { "STO-003": 1 }, coupon: undefined, total: 3_163 },
  { wanted: { "STO-003": 1 }, coupon: "freeship", total: 1_468 },
  { wanted: { "AUD-001": 1 }, coupon: "SAVE10", total: 14_915 },
  { wanted: { "DSP-001": 2 }, coupon: undefined, total: 70_636 },
  { wanted: { "DSP-001": 4 }, coupon: "SAVE10", total: 133_837 },
]) {
  test(`${JSON.stringify(wanted)} with coupon ${coupon ?? "none"} costs ${total} cents`, async ({ viewer }) => {
    const response = await viewer.post(`${ORDERS}/quote`, { data: { lines: await lines(viewer, wanted), coupon } });
    expect((await expectBody(response, 200, quote)).totalCents).toBe(total);
  });
}

test("steps follow the rules of the order and of each role", async ({ admin, viewer }) => {
  const { id } = await place(viewer);
  await expectError(await move(viewer, id, { to: "approved" }), 403, "forbidden");
  await expectError(await move(admin, id, { to: "shipped" }), 409, "conflict");
  const error = await expectError(await move(admin, id, { to: "rejected" }), 422, "validation_failed");
  expect(error.fields).toEqual({ reason: "Say why the order is rejected" });
  await expectBody(await move(viewer, id, { to: "cancelled" }), 200, orderDetail);
  await expectError(await move(admin, id, { to: "approved" }), 409, "conflict");
});

test("a viewer sees only their own orders", async ({ admin, viewer }) => {
  const mine = await place(viewer);
  const other = await place(admin);
  const { items } = await expectBody(await viewer.get(ORDERS), 200, orderList);
  expect(items.map((item) => item.id)).toEqual([mine.id]);
  await expectError(await viewer.get(`${ORDERS}/${other.id}`), 404, "not_found");
  expect((await expectBody(await admin.get(ORDERS), 200, orderList)).total).toBe(2);
});

test("invalid orders are refused", async ({ viewer }) => {
  const [line] = await lines(viewer, { "DSP-002": 1 });
  const send = (data: object) => viewer.post(ORDERS, { data });
  await expectError(await send({ lines: [] }), 422, "validation_failed");
  await expectError(await send({ lines: [line, line] }), 422, "validation_failed");
  await expectError(await send({ lines: [{ ...line, quantity: 0 }] }), 422, "validation_failed");
  await expectError(await send({ lines: [{ ...line, quantity: 51 }] }), 422, "validation_failed");
  await expectError(await send({ lines: [{ productId: crypto.randomUUID(), quantity: 1 }] }), 422, "validation_failed");
  await expectError(await send({ lines: [{ ...line, quantity: 7 }] }), 409, "out_of_stock");
  const error = await expectError(await send({ lines: [line], coupon: "NOPE" }), 422, "validation_failed");
  expect(error.fields).toEqual({ coupon: "This coupon does not exist" });
});

test("orders need a session", async ({ request }) => {
  await expectError(await request.get(ORDERS), 401, "unauthorized");
  await expectError(await request.post(ORDERS), 401, "unauthorized");
});

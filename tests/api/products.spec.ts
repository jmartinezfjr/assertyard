import { product, productPage } from "@/contracts";
import { expect, expectBody, expectError, newProduct, test } from "../support/fixtures";

const PRODUCTS = "/api/v1/products";
const MISSING = `${PRODUCTS}/00000000-0000-4000-8000-000000000000`;

test("an admin creates, reads, replaces and deletes a product", async ({ admin }) => {
  const response = await admin.post(PRODUCTS, { data: newProduct() });
  const created = await expectBody(response, 201, product);
  expect(created).toMatchObject(newProduct());
  const url = `${PRODUCTS}/${created.id}`;
  expect(response.headers().location).toBe(url);

  expect(await expectBody(await admin.get(url), 200, product)).toEqual(created);

  const replaced = await expectBody(await admin.put(url, { data: newProduct({ priceCents: 4500 }) }), 200, product);
  expect(replaced.priceCents).toBe(4500);

  expect((await admin.delete(url)).status()).toBe(204);
  await expectError(await admin.get(url), 404, "not_found");
  await expectError(await admin.delete(url), 404, "not_found");
});

test("the list is filtered, sorted and paged", async ({ viewer }) => {
  const first = await expectBody(await viewer.get(PRODUCTS), 200, productPage);
  expect(first).toMatchObject({ page: 1, pageSize: 10, total: 12 });
  expect(first.items).toHaveLength(10);

  const audio = await expectBody(await viewer.get(PRODUCTS, { params: { category: "Audio", sort: "price" } }), 200, productPage);
  expect(audio.items.map((item) => item.priceCents)).toEqual([7900, 12999, 18950]);
});

test("an invalid query names the wrong parameter", async ({ viewer }) => {
  const error = await expectError(await viewer.get(PRODUCTS, { params: { pageSize: 51 } }), 400, "invalid_query");
  expect(Object.keys(error.fields!)).toEqual(["pageSize"]);
});

test.describe("permissions", () => {
  const actions = [
    ["GET", PRODUCTS],
    ["POST", PRODUCTS],
    ["GET", MISSING],
    ["PUT", MISSING],
    ["DELETE", MISSING],
  ] as const;

  for (const [method, url] of actions) {
    const name = `${method} ${url === MISSING ? `${PRODUCTS}/{id}` : url}`;
    test(`${name} needs a session`, async ({ request }) => {
      await expectError(await request.fetch(url, { method }), 401, "unauthorized");
    });

    if (method !== "GET") {
      test(`${name} is forbidden to a viewer`, async ({ viewer }) => {
        await expectError(await viewer.fetch(url, { method, data: newProduct() }), 403, "forbidden");
      });
    }
  }

  test("an invalid token is refused", async ({ request }) => {
    await expectError(await request.get(PRODUCTS, { headers: { Authorization: "Bearer made-up" } }), 401, "unauthorized");
  });
});

test.describe("invalid input", () => {
  test("wrong values are all reported and nothing is saved", async ({ admin }) => {
    const response = await admin.post(PRODUCTS, { data: { ...newProduct({ name: "", priceCents: -10 }), role: "admin" } });
    const error = await expectError(response, 422, "validation_failed");
    expect(error.fields).toEqual({ name: "Name is required", priceCents: "Price must be at least 0.01", role: "Unknown field" });
    expect((await expectBody(await admin.get(PRODUCTS), 200, productPage)).total).toBe(12);
  });

  test("a repeated SKU is a conflict", async ({ admin }) => {
    const error = await expectError(await admin.post(PRODUCTS, { data: newProduct({ sku: "AUD-001" }) }), 409, "conflict");
    expect(error.fields).toEqual({ sku: "This SKU is already in use" });
  });

  test("broken JSON is refused", async ({ admin }) => {
    const response = await admin.post(PRODUCTS, { headers: { "Content-Type": "application/json" }, data: Buffer.from('{"name":') });
    await expectError(response, 400, "invalid_json");
  });

  test("other content types are refused", async ({ admin }) => {
    await expectError(await admin.post(PRODUCTS, { form: { name: "Webcam" } }), 415, "unsupported_media_type");
  });

  test("a huge body is refused", async ({ admin }) => {
    await expectError(await admin.post(PRODUCTS, { data: newProduct({ name: "a".repeat(10_000) }) }), 413, "payload_too_large");
  });

  test("an id that is not a UUID is not found", async ({ admin }) => {
    await expectError(await admin.get(`${PRODUCTS}/1`), 404, "not_found");
    await expectError(await admin.get(MISSING), 404, "not_found");
  });
});

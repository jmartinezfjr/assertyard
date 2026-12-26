import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { productQuery, type ProductInput } from "@/contracts";
import { connect, migrate, type Db } from "@/server/db";
import { createProduct, deleteProduct, getProduct, listProducts, updateProduct } from "@/server/products";
import { enforceLimit } from "@/server/rate-limit";
import { createWorkspace } from "@/server/workspaces";

// The pipeline sets DATABASE_URL to a real Postgres. Without it, an in-memory one is used.
let db: Db;
beforeAll(async () => {
  db = await connect(process.env.DATABASE_URL);
  await migrate(db);
});
afterAll(() => db?.close());

const input: ProductInput = { name: "Webcam", sku: "CAM-001", category: "Accessories", priceCents: 8900, stock: 3 };
const query = (change: object = {}) => productQuery.parse(change);

describe("migrations", () => {
  it("do nothing the second time", async () => {
    expect(await migrate(db)).toEqual([]);
  });

  it("leave no trace when something fails halfway", async () => {
    const { id } = await createWorkspace(db);
    await expect(
      db.transaction(async (tx) => {
        await createProduct(tx, id, input);
        throw new Error("stop");
      }),
    ).rejects.toThrow("stop");
    expect((await listProducts(db, id, query())).total).toBe(12);
  });
});

describe("products", () => {
  it("go through their whole life", async () => {
    const { id } = await createWorkspace(db);
    const created = await createProduct(db, id, input);
    expect(created).toMatchObject(input);
    expect(await getProduct(db, id, created.id)).toEqual(created);

    const updated = await updateProduct(db, id, created.id, { ...input, stock: 99 });
    expect(updated.stock).toBe(99);
    expect(updated.createdAt).toBe(created.createdAt);

    await deleteProduct(db, id, created.id);
    await expect(getProduct(db, id, created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("cannot be reached from another workspace", async () => {
    const [mine, other] = await Promise.all([createWorkspace(db), createWorkspace(db)]);
    const { id } = await createProduct(db, mine.id, input);

    await expect(getProduct(db, other.id, id)).rejects.toMatchObject({ status: 404 });
    await expect(updateProduct(db, other.id, id, input)).rejects.toMatchObject({ status: 404 });
    await expect(deleteProduct(db, other.id, id)).rejects.toMatchObject({ status: 404 });
    expect((await listProducts(db, other.id, query({ search: "CAM-001" }))).total).toBe(0);
    expect((await getProduct(db, mine.id, id)).name).toBe("Webcam");
  });

  it("need a unique SKU, but only inside the same workspace", async () => {
    const [mine, other] = await Promise.all([createWorkspace(db), createWorkspace(db)]);
    const { id } = await createProduct(db, mine.id, input);
    await expect(createProduct(db, mine.id, input)).rejects.toMatchObject({ status: 409 });
    await expect(updateProduct(db, mine.id, id, { ...input, sku: "AUD-001" })).rejects.toMatchObject({ status: 409 });
    await expect(createProduct(db, other.id, input)).resolves.toMatchObject({ sku: "CAM-001" });
  });

  it("can be searched, filtered, sorted and paged", async () => {
    const { id } = await createWorkspace(db);
    const list = async (change: object) => (await listProducts(db, id, query(change))).items.map((item) => item.sku);

    expect(await list({ search: "monitor" })).toEqual(["DSP-001", "DSP-002"]);
    expect(await list({ search: "sto-00" })).toHaveLength(3);
    expect(await list({ search: "%" })).toEqual([]);
    expect(await list({ search: "' or 1=1 --" })).toEqual([]);
    expect(await list({ category: "Audio", sort: "-price" })).toEqual(["AUD-002", "AUD-001", "AUD-003"]);

    const pages = await Promise.all([1, 2, 3, 4].map((page) => list({ page, pageSize: 5 })));
    expect(pages.map((page) => page.length)).toEqual([5, 5, 2, 0]);
    expect(new Set(pages.flat()).size).toBe(12);
  });

  it("stop at the workspace limit", async () => {
    const { id } = await createWorkspace(db);
    await db.query(
      `insert into products (workspace_id, name, sku, category, price_cents, stock)
       select $1::uuid, 'Filler', 'FILL-' || n, 'Storage', 100, 1 from generate_series(1, 488) n`,
      [id],
    );
    await expect(createProduct(db, id, input)).rejects.toMatchObject({ status: 409 });
  });
});

it("the rate limit blocks the extra request, then opens again in the next window", async () => {
  const limit = { name: "test", max: 3, windowSeconds: 60 };
  const who = crypto.randomUUID();
  const start = Math.floor(Date.now() / 60_000) * 60_000;
  for (let i = 0; i < 3; i++) await enforceLimit(db, limit, who, start);
  await expect(enforceLimit(db, limit, who, start + 45_000)).rejects.toMatchObject({
    status: 429,
    extra: { headers: { "Retry-After": "15" } },
  });
  await expect(enforceLimit(db, limit, crypto.randomUUID(), start)).resolves.toBeUndefined();
  await expect(enforceLimit(db, limit, who, start + 60_000)).resolves.toBeUndefined();
});

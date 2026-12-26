import { LIMITS, type Product, type ProductInput, type ProductPage, type ProductQuery } from "@/contracts";
import type { Db } from "./db";
import { ApiFailure, notFound } from "./errors";

const COLUMNS = `id, name, sku, category, price_cents as "priceCents", stock, created_at as "createdAt", updated_at as "updatedAt"`;

const ORDER: Record<ProductQuery["sort"], string> = {
  name: "name asc",
  "-name": "name desc",
  price: "price_cents asc",
  "-price": "price_cents desc",
  stock: "stock asc",
  "-stock": "stock desc",
};

type Row = Omit<Product, "createdAt" | "updatedAt"> & { createdAt: Date; updatedAt: Date };

const toProduct = (row: Row): Product => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

/** Makes % and _ match themselves instead of acting as wildcards. */
export const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

export const isUuid = (text: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text);

/** Turns the database's duplicate-key error into a 409. */
async function guardSku<T>(run: Promise<T>): Promise<T> {
  try {
    return await run;
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new ApiFailure(409, "conflict", "Another product already uses this SKU", { fields: { sku: "This SKU is already in use" } });
    }
    throw error;
  }
}

export async function listProducts(db: Db, workspaceId: string, query: ProductQuery): Promise<ProductPage> {
  const where = `workspace_id = $1 and (name ilike $2 or sku ilike $2) and ($3::text is null or category = $3)`;
  const params = [workspaceId, `%${escapeLike(query.search)}%`, query.category ?? null];
  const [rows, count] = await Promise.all([
    db.query<Row>(`select ${COLUMNS} from products where ${where} order by ${ORDER[query.sort]}, id limit $4 offset $5`, [
      ...params,
      query.pageSize,
      (query.page - 1) * query.pageSize,
    ]),
    db.query<{ total: number }>(`select count(*)::int as total from products where ${where}`, params),
  ]);
  return { items: rows.map(toProduct), page: query.page, pageSize: query.pageSize, total: count[0]!.total };
}

export async function getProduct(db: Db, workspaceId: string, id: string): Promise<Product> {
  if (!isUuid(id)) throw notFound();
  const [row] = await db.query<Row>(`select ${COLUMNS} from products where workspace_id = $1 and id = $2`, [workspaceId, id]);
  if (!row) throw notFound();
  return toProduct(row);
}

export async function createProduct(db: Db, workspaceId: string, input: ProductInput): Promise<Product> {
  const [row] = await guardSku(
    db.query<Row>(
      `insert into products (workspace_id, name, sku, category, price_cents, stock)
       select $1::uuid, $2::text, $3::text, $4::text, $5::int, $6::int
       where (select count(*) from products where workspace_id = $1::uuid) < ${LIMITS.productsPerWorkspace}
       returning ${COLUMNS}`,
      [workspaceId, input.name, input.sku, input.category, input.priceCents, input.stock],
    ),
  );
  if (!row) throw new ApiFailure(409, "conflict", `A workspace holds at most ${LIMITS.productsPerWorkspace} products`);
  return toProduct(row);
}

export async function updateProduct(db: Db, workspaceId: string, id: string, input: ProductInput): Promise<Product> {
  if (!isUuid(id)) throw notFound();
  const [row] = await guardSku(
    db.query<Row>(
      `update products set name = $3, sku = $4, category = $5, price_cents = $6, stock = $7, updated_at = now()
       where workspace_id = $1 and id = $2 returning ${COLUMNS}`,
      [workspaceId, id, input.name, input.sku, input.category, input.priceCents, input.stock],
    ),
  );
  if (!row) throw notFound();
  return toProduct(row);
}

export async function deleteProduct(db: Db, workspaceId: string, id: string): Promise<void> {
  if (!isUuid(id)) throw notFound();
  const rows = await db.query("delete from products where workspace_id = $1 and id = $2 returning id", [workspaceId, id]);
  if (!rows.length) throw notFound();
}

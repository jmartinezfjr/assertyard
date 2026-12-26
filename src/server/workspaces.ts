import { ROLES, type Workspace } from "@/contracts";
import type { Db } from "./db";
import { hashPassword, randomToken } from "./password";

export const WORKSPACE_HOURS = 2;

const SAMPLE_PRODUCTS: [name: string, sku: string, category: string, priceCents: number, stock: number][] = [
  ["Wireless Headphones", "AUD-001", "Audio", 12999, 24],
  ["Studio Microphone", "AUD-002", "Audio", 18950, 8],
  ["Bluetooth Speaker", "AUD-003", "Audio", 7900, 41],
  ["Mechanical Keyboard", "ACC-001", "Accessories", 9999, 30],
  ["Ergonomic Mouse", "ACC-002", "Accessories", 5450, 52],
  ["USB-C Hub", "ACC-003", "Accessories", 3999, 0],
  ["Laptop Stand", "ACC-004", "Accessories", 4500, 17],
  ["27-inch Monitor", "DSP-001", "Displays", 32900, 11],
  ["Portable Monitor", "DSP-002", "Displays", 21999, 6],
  ["External SSD 1TB", "STO-001", "Storage", 11900, 35],
  ["Memory Card 128GB", "STO-002", "Storage", 2499, 80],
  ["USB Flash Drive 64GB", "STO-003", "Storage", 1299, 120],
];

/** Lasts until two hours after its last use. Every visitor and every test gets its own users and products, so nobody affects anybody else. */
export async function createWorkspace(db: Db, now = Date.now()): Promise<Workspace> {
  const password = randomToken(9);
  const passwordHash = await hashPassword(password);
  const expiresAt = new Date(now + WORKSPACE_HOURS * 3_600_000).toISOString();
  const suffix = randomToken(8).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const accounts = ROLES.map((role) => ({ role, email: `${role}.${suffix}@example.com`, password }));

  const id = await db.transaction(async (tx) => {
    const [row] = await tx.query<{ id: string }>("insert into workspaces (expires_at) values ($1) returning id", [expiresAt]);
    const workspaceId = row!.id;
    for (const { role, email } of accounts) {
      await tx.query("insert into users (workspace_id, email, name, role, password_hash) values ($1, $2, $3, $4, $5)", [
        workspaceId,
        email,
        role === "admin" ? "Alex Admin" : "Vic Viewer",
        role,
        passwordHash,
      ]);
    }
    const values = SAMPLE_PRODUCTS.map((_, i) => `($1, ${[2, 3, 4, 5, 6].map((n) => `$${i * 5 + n}`).join(", ")})`);
    await tx.query(
      `insert into products (workspace_id, name, sku, category, price_cents, stock) values ${values.join(", ")}`,
      [workspaceId, ...SAMPLE_PRODUCTS.flat()],
    );
    return workspaceId;
  });
  return { id, expiresAt, accounts };
}

/** Runs whenever a workspace is created, so no scheduled job is needed. */
export async function deleteExpired(db: Db, now = Date.now()): Promise<void> {
  await db.query("delete from workspaces where expires_at <= $1", [new Date(now).toISOString()]);
  await db.query("delete from rate_limits where window_start < $1", [new Date(now - 2 * 3_600_000).toISOString()]);
}

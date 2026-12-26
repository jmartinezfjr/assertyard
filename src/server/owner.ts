import type { Db } from "./db.ts";
import { hashPassword, verifyPassword } from "./password.ts";

const MIN_PASSWORD = 14;
const MIN_KEY = 12;

/** Creates the permanent workspace, or updates its email and password. Runs on every deploy. */
export async function ensureOwner(db: Db, email: string, password: string): Promise<"created" | "updated" | "unchanged"> {
  if (password.length < MIN_PASSWORD) throw new Error(`OWNER_PASSWORD needs at least ${MIN_PASSWORD} characters`);
  const address = email.trim().toLowerCase();
  const [owner] = await db.query<{ id: string; email: string; hash: string }>(
    `select u.id, u.email, u.password_hash as hash from users u where u.owner`,
  );
  if (owner?.email === address && (await verifyPassword(password, owner.hash))) return "unchanged";

  const hash = await hashPassword(password);
  return db.transaction(async (tx) => {
    if (owner) {
      await tx.query("update users set email = $2, password_hash = $3 where id = $1", [owner.id, address, hash]);
      // Whoever knew the old password is signed out.
      await tx.query("delete from sessions where user_id = $1", [owner.id]);
      return "updated";
    }
    const [workspace] = await tx.query<{ id: string }>("insert into workspaces (expires_at) values (null) returning id");
    await tx.query("insert into users (workspace_id, email, name, role, owner, password_hash) values ($1, $2, 'Owner', 'admin', true, $3)", [workspace!.id, address, hash]);
    return "created";
  });
}

/** The page address is kept out of the public code. It is a second lock, not the main one. */
export const isOwnerKey = (key: string) => {
  const expected = process.env.OWNER_KEY ?? "";
  return expected.length >= MIN_KEY && key === expected;
};

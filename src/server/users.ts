import { LIMITS, type ManagedUser, type NewUser, type UserChange } from "@/contracts";
import { userChangeProblem } from "@/lib/user-rules";
import type { Db } from "./db";
import { ApiFailure } from "./errors";
import { hashPassword, randomToken } from "./password";
import { isUuid } from "./products";

const COLUMNS = "id, name, email, role, active";
const notFound = () => new ApiFailure(404, "not_found", "User not found");

export async function listUsers(db: Db, workspaceId: string): Promise<{ items: ManagedUser[]; total: number }> {
  const items = await db.query<ManagedUser>(`select ${COLUMNS} from users where workspace_id = $1 order by created_at, name`, [workspaceId]);
  return { items, total: items.length };
}

/** The address is invented and the password is random, so nobody needs to type personal data here. */
export async function createUser(db: Db, workspaceId: string, { name, role }: NewUser): Promise<{ user: ManagedUser; password: string }> {
  const slug = name.normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "user";
  const suffix = randomToken(8).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const password = randomToken(9);
  const [user] = await db.query<ManagedUser>(
    `insert into users (workspace_id, email, name, role, password_hash)
     select $1::uuid, $2::text, $3::text, $4::text, $5::text
     where (select count(*) from users where workspace_id = $1::uuid) < ${LIMITS.usersPerWorkspace}
     returning ${COLUMNS}`,
    [workspaceId, `${slug}.${suffix}@example.com`, name, role, await hashPassword(password)],
  );
  if (!user) throw new ApiFailure(409, "conflict", `A workspace holds at most ${LIMITS.usersPerWorkspace} users`);
  return { user, password };
}

export async function changeUser(db: Db, workspaceId: string, actorId: string, id: string, change: UserChange): Promise<ManagedUser> {
  if (!isUuid(id)) throw notFound();
  return db.transaction(async (tx) => {
    // Two admins removing each other at the same time would leave none, so changes go one at a time.
    await tx.query("select id from workspaces where id = $1 for update", [workspaceId]);
    const [target] = await tx.query<ManagedUser & { owner: boolean }>(`select ${COLUMNS}, owner from users where workspace_id = $1 and id = $2`, [workspaceId, id]);
    if (!target) throw notFound();
    const [others] = await tx.query<{ n: number }>(
      "select count(*)::int as n from users where workspace_id = $1 and id <> $2 and role = 'admin' and active",
      [workspaceId, id],
    );
    const problem = userChangeProblem(target, change, actorId, others!.n);
    if (problem) throw new ApiFailure(409, "conflict", problem);

    const next = { ...target, ...change };
    const [user] = await tx.query<ManagedUser>(`update users set name = $2, role = $3, active = $4 where id = $1 returning ${COLUMNS}`, [
      id,
      next.name,
      next.role,
      next.active,
    ]);
    if (!next.active) await tx.query("delete from sessions where user_id = $1", [id]);
    return user!;
  });
}

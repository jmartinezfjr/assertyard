import type { User } from "@/contracts";
import type { Db } from "./db";
import { clearLimit, enforceLimit, type Limit } from "./rate-limit";
import { hashPassword, randomToken, sha256, verifyPassword } from "./password";
import { createWorkspace, WORKSPACE_HOURS } from "./workspaces";

export interface CurrentUser extends User {
  workspaceId: string;
  /** Came in without signing in. */
  guest: boolean;
  /** Works in the only workspace that never expires. */
  permanent: boolean;
}

const HOUR = 3_600_000;
const SESSION_HOURS = 24;
const RENEW_AFTER = 5 * 60_000;
const FAILED_LOGINS: Limit = {
  name: "failed-logins",
  max: 10,
  windowSeconds: 900,
  message: (wait) => `Too many wrong passwords. Wait ${wait} and try again. Until then, the right password is refused too.`,
};

const iso = (time: number) => new Date(time).toISOString();

// Compared when the email does not exist, so both cases take about the same time.
let decoy: Promise<string> | undefined;

async function startSession(db: Db, user: User, guest: boolean, now: number) {
  const token = randomToken();
  const expiresAt = iso(now + SESSION_HOURS * HOUR);
  await db.query("insert into sessions (token_hash, user_id, guest, expires_at) values ($1, $2, $3, $4)", [sha256(token), user.id, guest, expiresAt]);
  return { token, expiresAt, user };
}

async function findAccount(db: Db, email: string, now: number) {
  const [row] = await db.query<User & { hash: string }>(
    `select u.id, u.name, u.email, u.role, u.password_hash as hash
     from users u join workspaces w on w.id = u.workspace_id
     where u.email = $1 and u.active and (w.expires_at is null or w.expires_at > $2)`,
    [email, iso(now)],
  );
  if (!row) return null;
  const { hash, ...user } = row;
  return { hash, user };
}

/** Returns null when the email or the password is wrong. `from` identifies who is trying. */
export async function logIn(db: Db, email: string, password: string, from = "local", now = Date.now()) {
  const address = email.toLowerCase();
  const attempt = sha256(`${from} ${address}`);
  // The first query locks the count until the end, so attempts that arrive together wait in a queue.
  // None can pass the limit, and a right password is never refused because of another one.
  return db.transaction(async (tx) => {
    // Once it is full, even the right password is refused.
    await enforceLimit(tx, FAILED_LOGINS, attempt, now);
    const account = await findAccount(tx, address, now);
    const valid = await verifyPassword(password, account?.hash ?? (await (decoy ??= hashPassword("decoy"))));
    if (!account || !valid) return null;
    // The right password starts the count again, so nobody is blocked by old mistakes.
    await clearLimit(tx, FAILED_LOGINS, attempt, now);
    return startSession(tx, account.user, false, now);
  });
}

/** Opens a new workspace and enters it straight away. */
export async function enterAsGuest(db: Db, now = Date.now()) {
  const { accounts } = await createWorkspace(db, now);
  const admin = accounts.find((account) => account.role === "admin")!;
  const { user } = (await findAccount(db, admin.email, now))!;
  return startSession(db, user, true, now);
}

export async function findUser(db: Db, token: string, now = Date.now()): Promise<CurrentUser | null> {
  const [row] = await db.query<Omit<CurrentUser, "permanent"> & { workspaceExpiresAt: Date | null }>(
    `select u.id, u.name, u.email, u.role, u.workspace_id as "workspaceId", s.guest, w.expires_at as "workspaceExpiresAt"
     from sessions s join users u on u.id = s.user_id join workspaces w on w.id = u.workspace_id
     where s.token_hash = $1 and s.expires_at > $2 and u.active and (w.expires_at is null or w.expires_at > $2)`,
    [sha256(token), iso(now)],
  );
  if (!row) return null;
  const { workspaceExpiresAt, ...user } = row;

  // Using the site keeps the workspace alive. Renewing now and then avoids a write per request.
  const renewed = now + WORKSPACE_HOURS * HOUR;
  if (workspaceExpiresAt && renewed - workspaceExpiresAt.getTime() > RENEW_AFTER) {
    await db.query("update workspaces set expires_at = $2 where id = $1", [user.workspaceId, iso(renewed)]);
  }
  return { ...user, permanent: !workspaceExpiresAt };
}

export async function logOut(db: Db, token: string): Promise<void> {
  await db.query("delete from sessions where token_hash = $1", [sha256(token)]);
}

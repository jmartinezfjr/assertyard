import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { connect, migrate, type Db } from "@/server/db";
import { ensureOwner } from "@/server/owner";
import { verifyPassword } from "@/server/password";
import { enterAsGuest, findUser, logIn, logOut } from "@/server/sessions";
import { changeUser, createUser, listUsers } from "@/server/users";
import { createWorkspace, deleteExpired } from "@/server/workspaces";

// The real functions still run. This only counts how many times they are called.
vi.mock("@/server/password", { spy: true });

let db: Db;
beforeAll(async () => {
  db = await connect(process.env.DATABASE_URL);
  await migrate(db);
});
afterAll(() => db?.close());

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

async function signedInAdmin() {
  const workspace = await createWorkspace(db);
  const [admin, viewer] = workspace.accounts;
  const session = (await logIn(db, admin!.email, admin!.password))!;
  return { workspace, admin: admin!, viewer: viewer!, session };
}

describe("sessions", () => {
  it("start, identify the user and end", async () => {
    const { workspace, admin } = await signedInAdmin();
    const session = await logIn(db, admin.email.toUpperCase(), admin.password);
    expect(await findUser(db, session!.token)).toMatchObject({ role: "admin", workspaceId: workspace.id, guest: false, permanent: false });
    await logOut(db, session!.token);
    expect(await findUser(db, session!.token)).toBeNull();
  });

  it("store neither the token nor the password", async () => {
    const { admin, session } = await signedInAdmin();
    const rows = await db.query("select s.*, u.* from sessions s join users u on u.id = s.user_id where u.id = $1", [session.user.id]);
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain(session.token);
    expect(JSON.stringify(rows)).not.toContain(admin.password);
  });

  it("block an account from one place after ten wrong passwords", async () => {
    const { admin } = await signedInAdmin();
    const start = Math.floor(Date.now() / (15 * MINUTE)) * 15 * MINUTE;
    const from = (place: string, password: string, now = start) => logIn(db, admin.email, password, place, now);
    for (let i = 0; i < 10; i++) expect(await from("attacker", "wrong")).toBeNull();

    // The right password gets the same answer, so guessing on tells the attacker nothing.
    await expect(from("attacker", "wrong")).rejects.toMatchObject({ status: 429 });
    await expect(from("attacker", admin.password)).rejects.toMatchObject({ status: 429, extra: { headers: { "Retry-After": "900" } } });

    // The real user, somewhere else, is not affected.
    expect(await from("home", admin.password)).not.toBeNull();
    // The block ends by itself.
    expect(await from("attacker", admin.password, start + 15 * MINUTE)).not.toBeNull();
  });

  it("check at most ten passwords that arrive at the same time", async () => {
    const { admin } = await signedInAdmin();
    const start = Math.floor(Date.now() / (15 * MINUTE)) * 15 * MINUTE;
    const attempt = (password: string) => logIn(db, admin.email, password, "attacker", start);
    vi.mocked(verifyPassword).mockClear();
    const results = await Promise.allSettled(Array.from({ length: 20 }, () => attempt("wrong")));
    // The answers are not enough: an attempt can be refused after its password was checked.
    expect(verifyPassword).toHaveBeenCalledTimes(10);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(10);
    await expect(attempt(admin.password)).rejects.toMatchObject({ status: 429 });
  });

  it("let every right password in when they arrive at the same time", async () => {
    const { admin, viewer } = await signedInAdmin();
    const start = Math.floor(Date.now() / (15 * MINUTE)) * 15 * MINUTE;
    const from = (email: string, password: string) => logIn(db, email, password, "home", start);
    for (let i = 0; i < 9; i++) expect(await from(admin.email, "wrong")).toBeNull();
    // Only one attempt is left, and the first one that enters starts the count again.
    expect(await Promise.all([from(admin.email, admin.password), from(admin.email, admin.password)])).not.toContain(null);
    expect(await Promise.all(Array.from({ length: 20 }, () => from(viewer.email, viewer.password)))).not.toContain(null);
  });

  it("check at most 19 wrong passwords when the right one arrives with them", async () => {
    const { admin } = await signedInAdmin();
    const start = Math.floor(Date.now() / (15 * MINUTE)) * 15 * MINUTE;
    const attempt = (password: string) => logIn(db, admin.email, password, "office", start);
    const results = await Promise.allSettled([...Array.from({ length: 25 }, () => attempt("wrong")), attempt(admin.password)]);
    expect(results.filter((result) => result.status === "fulfilled" && result.value === null).length).toBeLessThanOrEqual(19);
  });

  it("say how long a blocked person waits, and block only that account", async () => {
    const { admin, viewer } = await signedInAdmin();
    const start = Math.floor(Date.now() / (15 * MINUTE)) * 15 * MINUTE;
    const from = (email: string, password: string, now = start) => logIn(db, email, password, "home", now);
    for (let i = 0; i < 10; i++) await from(admin.email, "wrong");
    await expect(from(admin.email, admin.password)).rejects.toThrow("Wait 15 minutes and try again. Until then, the right password is refused too.");
    await expect(from(admin.email, admin.password, start + 14 * MINUTE + 59_000)).rejects.toThrow("Wait 1 second and");
    expect(await from(viewer.email, viewer.password)).not.toBeNull();
  });

  it("start the count again after the right password", async () => {
    const { admin } = await signedInAdmin();
    const start = Math.floor(Date.now() / (15 * MINUTE)) * 15 * MINUTE;
    const from = (place: string, password: string) => logIn(db, admin.email, password, place, start);
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 9; i++) expect(await from("home", "wrong")).toBeNull();
      for (let i = 0; i < 12; i++) expect(await from("home", admin.password)).not.toBeNull();
    }
    // Only in that place: whoever is guessing somewhere else gets no new attempts.
    for (let i = 0; i < 10; i++) expect(await from("attacker", "wrong")).toBeNull();
    expect(await from("home", admin.password)).not.toBeNull();
    await expect(from("attacker", admin.password)).rejects.toMatchObject({ status: 429 });
    // The new count has a limit too.
    for (let i = 0; i < 10; i++) expect(await from("home", "wrong")).toBeNull();
    await expect(from("home", "wrong")).rejects.toMatchObject({ status: 429 });
  });
});

describe("guests", () => {
  it("get their own data for two hours after the last use", async () => {
    const start = Date.now();
    const { token } = await enterAsGuest(db, start);
    expect(await findUser(db, token, start)).toMatchObject({ role: "admin", guest: true, permanent: false });
    // Used after 110 minutes, so it is still alive 110 minutes later.
    expect(await findUser(db, token, start + 110 * MINUTE)).not.toBeNull();
    expect(await findUser(db, token, start + 220 * MINUTE)).not.toBeNull();
    // Not used for two hours.
    expect(await findUser(db, token, start + 220 * MINUTE + 2 * HOUR)).toBeNull();
  });

  it("lose everything when the time is over, and only they do", async () => {
    const old = await createWorkspace(db, Date.now() - 3 * HOUR);
    const current = await createWorkspace(db);
    expect(await logIn(db, old.accounts[0]!.email, old.accounts[0]!.password)).toBeNull();
    await deleteExpired(db);
    const count = async (id: string) => (await db.query<{ n: number }>("select count(*)::int as n from products where workspace_id = $1", [id]))[0]!.n;
    expect(await count(old.id)).toBe(0);
    expect(await count(current.id)).toBe(12);
  });
});

it("the owner is permanent, and a new password ends the old sessions", async () => {
  const email = "owner@example.com";
  await expect(ensureOwner(db, email, "too short")).rejects.toThrow("at least 14");
  await ensureOwner(db, email, "first-long-password");
  expect(await ensureOwner(db, email, "first-long-password")).toBe("unchanged");

  const session = (await logIn(db, email, "first-long-password"))!;
  await deleteExpired(db, Date.now() + 1000 * 24 * HOUR);
  expect(await findUser(db, session.token)).toMatchObject({ name: "Owner", permanent: true });

  expect(await ensureOwner(db, email, "second-long-password")).toBe("updated");
  expect(await findUser(db, session.token)).toBeNull();
  expect(await logIn(db, email, "first-long-password")).toBeNull();
  expect(await logIn(db, email, "second-long-password")).not.toBeNull();
});

describe("users", () => {
  it("can sign in after being created, and lose access at once when deactivated", async () => {
    const { workspace, session } = await signedInAdmin();
    const { user, password } = await createUser(db, workspace.id, { name: "Zoë Müller", role: "viewer" });
    expect(user.email).toMatch(/^zoemuller\.[a-z0-9]+@example\.com$/);
    const theirs = (await logIn(db, user.email, password))!;

    await changeUser(db, workspace.id, session.user.id, user.id, { role: "admin" });
    expect(await findUser(db, theirs.token)).toMatchObject({ role: "admin" });

    await changeUser(db, workspace.id, session.user.id, user.id, { active: false });
    expect(await findUser(db, theirs.token)).toBeNull();
    expect(await logIn(db, user.email, password)).toBeNull();
  });

  it("belong to one workspace", async () => {
    const [mine, other] = await Promise.all([signedInAdmin(), signedInAdmin()]);
    await expect(changeUser(db, other.workspace.id, other.session.user.id, mine.session.user.id, { active: false })).rejects.toMatchObject({ status: 404 });
    expect((await listUsers(db, mine.workspace.id)).items.map((user) => user.name).toSorted()).toEqual(["Alex Admin", "Vic Viewer"]);
  });

  it("never end without an admin when two admins remove each other at the same time", async () => {
    const { workspace, session } = await signedInAdmin();
    const { user } = await createUser(db, workspace.id, { name: "Second", role: "admin" });
    const results = await Promise.allSettled([
      changeUser(db, workspace.id, session.user.id, user.id, { active: false }),
      changeUser(db, workspace.id, user.id, session.user.id, { active: false }),
    ]);
    expect(results.map((result) => result.status).toSorted()).toEqual(["fulfilled", "rejected"]);
    const { items } = await listUsers(db, workspace.id);
    expect(items.filter((item) => item.role === "admin" && item.active)).toHaveLength(1);
  });
});

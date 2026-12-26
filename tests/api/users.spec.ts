import { createdUser, managedUser, session, user, userList } from "@/contracts";
import { expect, expectBody, expectError, test } from "../support/fixtures";

const USERS = "/api/v1/users";

test("a new user signs in, changes role and loses access", async ({ admin, request }) => {
  const created = await expectBody(await admin.post(USERS, { data: { name: "Ana", role: "viewer" } }), 201, createdUser);
  const login = await request.post("/api/v1/auth/login", { data: { email: created.user.email, password: created.password } });
  await expectBody(login, 200, session);
  await expectError(await request.get(USERS), 403, "forbidden");

  // The new role counts from the next request, without signing in again.
  const url = `${USERS}/${created.user.id}`;
  await expectBody(await admin.patch(url, { data: { role: "admin" } }), 200, managedUser);
  expect((await expectBody(await request.get(USERS), 200, userList)).total).toBe(3);

  await expectBody(await admin.patch(url, { data: { active: false } }), 200, managedUser);
  await expectError(await request.get(USERS), 401, "unauthorized");
});

test("the rules that keep a workspace manageable", async ({ admin }) => {
  const me = await expectBody(await admin.get("/api/v1/auth/me"), 200, user);
  const error = await expectError(await admin.patch(`${USERS}/${me.id}`, { data: { active: false } }), 409, "conflict");
  expect(error.message).toBe("You cannot change your own access");
  await expectError(await admin.patch(`${USERS}/${crypto.randomUUID()}`, { data: { active: false } }), 404, "not_found");
  await expectError(await admin.patch(`${USERS}/${me.id}`, { data: {} }), 422, "validation_failed");
  await expectError(await admin.patch(`${USERS}/${me.id}`, { data: { password: "x" } }), 422, "validation_failed");
});

test("a viewer cannot manage users, not even their own role", async ({ viewer }) => {
  const me = await expectBody(await viewer.get("/api/v1/auth/me"), 200, user);
  await expectError(await viewer.get(USERS), 403, "forbidden");
  await expectError(await viewer.post(USERS, { data: { name: "Ana", role: "admin" } }), 403, "forbidden");
  await expectError(await viewer.patch(`${USERS}/${me.id}`, { data: { role: "admin" } }), 403, "forbidden");
});

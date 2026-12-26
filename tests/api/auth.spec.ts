import { health, session, user } from "@/contracts";
import { VERSION } from "@/lib/version";
import { accountOf, expect, expectBody, expectError, newProduct, test } from "../support/fixtures";

test("health reports the app and the database", async ({ request }) => {
  expect(await expectBody(await request.get("/api/v1/health"), 200, health)).toMatchObject({ status: "ok", database: "up", version: VERSION });
});

test("a new workspace has an admin, a viewer and an end date", async ({ workspace }) => {
  expect(workspace.accounts.map((account) => account.role)).toEqual(["admin", "viewer"]);
  const hours = (Date.parse(workspace.expiresAt) - Date.now()) / 3_600_000;
  expect(hours).toBeGreaterThan(1.9);
  expect(hours).toBeLessThanOrEqual(2);
});

test("signing in gives a token and a protected cookie", async ({ request, workspace }) => {
  const response = await request.post("/api/v1/auth/login", { data: accountOf(workspace, "viewer") });
  const { token, user: signedIn } = await expectBody(response, 200, session);
  expect(signedIn.role).toBe("viewer");
  expect(response.headers()["set-cookie"]).toMatch(new RegExp(`^session=${token};.*HttpOnly; SameSite=Lax`));
  // This request has only the cookie.
  expect(await expectBody(await request.get("/api/v1/auth/me"), 200, user)).toEqual(signedIn);
});

test("a wrong password and an unknown email get the same answer", async ({ request, workspace }) => {
  const { email } = accountOf(workspace, "admin");
  const wrong = await expectError(await request.post("/api/v1/auth/login", { data: { email, password: "nope" } }), 401, "unauthorized");
  const unknown = await expectError(await request.post("/api/v1/auth/login", { data: { email: "nobody@example.com", password: "nope" } }), 401, "unauthorized");
  expect(wrong).toEqual(unknown);
});

test("invalid credentials name the wrong fields", async ({ request }) => {
  const error = await expectError(await request.post("/api/v1/auth/login", { data: { email: "abc", password: "" } }), 422, "validation_failed");
  expect(error.fields).toEqual({ email: "Enter a valid email", password: "Password is required" });
});

test("the token stops working after signing out", async ({ admin }) => {
  expect((await admin.post("/api/v1/auth/logout")).status()).toBe(204);
  await expectError(await admin.get("/api/v1/auth/me"), 401, "unauthorized");
});

test("the OpenAPI file is public", async ({ request }) => {
  const response = await request.get("/api/v1/openapi.json");
  expect(response.status()).toBe(200);
  expect((await response.json()).openapi).toBe("3.1.0");
});

test("a guest gets in without an account and can change data", async ({ request }) => {
  const { user: guest } = await expectBody(await request.post("/api/v1/auth/guest"), 201, session);
  expect(guest.role).toBe("admin");
  expect((await request.post("/api/v1/products", { data: newProduct() })).status()).toBe(201);
});

test("another site cannot send changes from the visitor's browser", async ({ request }) => {
  await expectError(await request.post("/api/v1/auth/guest", { headers: { "Sec-Fetch-Site": "cross-site" } }), 403, "forbidden");
});

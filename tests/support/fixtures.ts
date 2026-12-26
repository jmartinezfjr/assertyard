import { test as base, expect, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";
import type { z } from "zod";
import { apiError, workspace as workspaceSchema, session, type ErrorCode, type ProductInput, type Role, type Workspace } from "@/contracts";

interface Fixtures {
  /** A new workspace for each test, so tests run in parallel and in any order. */
  workspace: Workspace;
  admin: APIRequestContext;
  viewer: APIRequestContext;
  /** A browser page already signed in as admin. */
  adminPage: Page;
}

export const accountOf = (workspace: Workspace, role: Role) => {
  const { email, password } = workspace.accounts.find((account) => account.role === role)!;
  return { email, password };
};

export const test = base.extend<Fixtures>({
  workspace: async ({ request }, use) => {
    const response = await request.post("/api/v1/workspaces");
    expect(response.status()).toBe(201);
    await use(workspaceSchema.parse(await response.json()));
  },
  admin: async ({ playwright, baseURL, workspace }, use) => signedIn("admin", { playwright, baseURL, workspace }, use),
  viewer: async ({ playwright, baseURL, workspace }, use) => signedIn("viewer", { playwright, baseURL, workspace }, use),
  adminPage: async ({ page, workspace }, use) => {
    // Signing in through the API is faster. The sign-in screen has its own tests.
    const response = await page.request.post("/api/v1/auth/login", { data: accountOf(workspace, "admin") });
    expect(response.status()).toBe(200);
    await page.goto("/products");
    await use(page);
  },
});

type Tools = { playwright: { request: { newContext(options: object): Promise<APIRequestContext> } }; baseURL?: string; workspace: Workspace };

async function signedIn(role: Role, { playwright, baseURL, workspace }: Tools, use: (context: APIRequestContext) => Promise<void>) {
  const guest = await playwright.request.newContext({ baseURL });
  const response = await guest.post("/api/v1/auth/login", { data: accountOf(workspace, role) });
  const { token } = await expectBody(response, 200, session);
  await guest.dispose();
  const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { Authorization: `Bearer ${token}` } });
  await use(context);
  await context.dispose();
}

/** Checks the status and the whole body against the contract. */
export async function expectBody<T extends z.ZodType>(response: APIResponse, status: number, schema: T): Promise<z.output<T>> {
  expect(response.status(), await response.text()).toBe(status);
  return schema.parse(await response.json());
}

export async function expectError(response: APIResponse, status: number, code: ErrorCode) {
  const { error } = await expectBody(response, status, apiError);
  expect(error.code).toBe(code);
  return error;
}

export const newProduct = (change: Partial<ProductInput> = {}): ProductInput => ({
  name: "Webcam",
  sku: "CAM-001",
  category: "Accessories",
  priceCents: 8900,
  stock: 3,
  ...change,
});

export { expect };

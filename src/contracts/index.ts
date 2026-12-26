import { z } from "zod";

/** The API contract. The server validates input with it, and the API tests validate output. */

export const LIMITS = {
  name: 80,
  priceCents: 1_000_000,
  stock: 9_999,
  pageSize: 50,
  delayMs: 3_000,
  productsPerWorkspace: 500,
  ordersPerWorkspace: 200,
  usersPerWorkspace: 50,
  linesPerOrder: 20,
  quantity: 50,
} as const;

export const CATEGORIES = ["Audio", "Accessories", "Displays", "Storage"] as const;
export const SORTS = ["name", "-name", "price", "-price", "stock", "-stock"] as const;
export const ORDER_STATUSES = ["pending", "approved", "rejected", "cancelled", "shipped"] as const;
export const ROLES = ["admin", "viewer"] as const;

export const credentials = z.strictObject({
  email: z.email("Enter a valid email").max(200),
  password: z.string().min(1, "Password is required").max(200),
});

export const productInput = z.strictObject({
  name: z.string("Name is required").trim().min(1, "Name is required").max(LIMITS.name, `Use at most ${LIMITS.name} characters`),
  sku: z.string("SKU is required").regex(/^[A-Z0-9-]{3,20}$/, "Use 3 to 20 capital letters, numbers or hyphens"),
  category: z.enum(CATEGORIES, "Choose a category"),
  priceCents: z
    .int("Enter a valid price")
    .min(1, "Price must be at least 0.01")
    .max(LIMITS.priceCents, "Price must be at most 10,000.00"),
  stock: z.int("Enter a whole number").min(0, "Stock cannot be negative").max(LIMITS.stock, `Stock must be at most ${LIMITS.stock}`),
});

export const productQuery = z.strictObject({
  search: z.string().trim().max(LIMITS.name).default(""),
  category: z.enum(CATEGORIES).optional(),
  sort: z.enum(SORTS).default("name"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(LIMITS.pageSize).default(10),
});

export const newOrder = z.strictObject({
  lines: z
    .array(z.strictObject({ productId: z.uuid(), quantity: z.int().min(1).max(LIMITS.quantity) }))
    .min(1, "Add at least one product")
    .max(LIMITS.linesPerOrder)
    .refine((lines) => new Set(lines.map((line) => line.productId)).size === lines.length, "Each product can appear only once"),
  coupon: z.string().trim().toUpperCase().min(1).max(20).optional(),
});

export const newUser = z.strictObject({
  name: z.string("Name is required").trim().min(1, "Name is required").max(LIMITS.name, `Use at most ${LIMITS.name} characters`),
  role: z.enum(ROLES, "Choose a role"),
});

export const userChange = newUser
  .extend({ active: z.boolean() })
  .partial()
  .refine((change) => Object.keys(change).length > 0, "Send at least one change");

export const orderQuery = z.strictObject({ status: z.enum(ORDER_STATUSES).optional() });

export const orderTransition = z
  .strictObject({
    to: z.enum(["approved", "rejected", "cancelled", "shipped"]),
    reason: z.string().trim().max(200, "Use at most 200 characters").optional(),
  })
  .refine(({ to, reason }) => to !== "rejected" || reason, { path: ["reason"], message: "Say why the order is rejected" });

export const delayQuery = z.strictObject({ ms: z.coerce.number().int().min(0).max(LIMITS.delayMs).default(1000) });
export const delayResult = z.strictObject({ waitedMs: z.int() });
export const statusResult = z.strictObject({ status: z.int() });

const timestamp = z.iso.datetime();

export const product = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  sku: z.string(),
  category: z.enum(CATEGORIES),
  priceCents: z.int(),
  stock: z.int(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const productPage = z.strictObject({
  items: z.array(product),
  page: z.int(),
  pageSize: z.int(),
  total: z.int(),
});

export const quote = z.strictObject({
  subtotalCents: z.int(),
  discountCents: z.int(),
  shippingCents: z.int(),
  taxCents: z.int(),
  totalCents: z.int(),
});

export const order = quote.extend({
  id: z.uuid(),
  number: z.int(),
  status: z.enum(ORDER_STATUSES),
  customerId: z.uuid(),
  customerName: z.string(),
  coupon: z.string().nullable(),
  createdAt: timestamp,
});

export const orderList = z.strictObject({ items: z.array(order), total: z.int() });

export const orderDetail = order.extend({
  lines: z.array(z.strictObject({ name: z.string(), sku: z.string(), priceCents: z.int(), quantity: z.int() })),
  history: z.array(z.strictObject({ status: z.enum(ORDER_STATUSES), by: z.string(), reason: z.string().nullable(), at: timestamp })),
});

export const user = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
});

export const managedUser = user.extend({ active: z.boolean() });
export const userList = z.strictObject({ items: z.array(managedUser), total: z.int() });
/** The only answer that contains the password. */
export const createdUser = z.strictObject({ user: managedUser, password: z.string() });

export const session = z.strictObject({ token: z.string(), expiresAt: timestamp, user });

export const workspace = z.strictObject({
  id: z.uuid(),
  expiresAt: timestamp,
  accounts: z.array(z.strictObject({ role: z.enum(ROLES), email: z.string(), password: z.string() })),
});

export const health = z.strictObject({
  status: z.enum(["ok", "error"]),
  database: z.enum(["up", "down"]),
  version: z.string(),
  commit: z.string(),
});

export const ERROR_CODES = [
  "invalid_json",
  "invalid_query",
  "unauthorized",
  "forbidden",
  "not_found",
  "conflict",
  "out_of_stock",
  "payload_too_large",
  "unsupported_media_type",
  "validation_failed",
  "rate_limited",
  "internal_error",
] as const;

export const apiError = z.strictObject({
  error: z.strictObject({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

export type Role = (typeof ROLES)[number];
export type User = z.infer<typeof user>;
export type ManagedUser = z.infer<typeof managedUser>;
export type NewUser = z.infer<typeof newUser>;
export type UserChange = z.infer<typeof userChange>;
export type Product = z.infer<typeof product>;
export type ProductInput = z.infer<typeof productInput>;
export type ProductQuery = z.infer<typeof productQuery>;
export type ProductPage = z.infer<typeof productPage>;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type NewOrder = z.infer<typeof newOrder>;
export type OrderTransition = z.infer<typeof orderTransition>;
export type OrderStep = OrderTransition["to"];
export type Order = z.infer<typeof order>;
export type OrderDetail = z.infer<typeof orderDetail>;
export type Workspace = z.infer<typeof workspace>;
export type ApiError = z.infer<typeof apiError>;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** First message of each field, in the shape used by API errors and by the form. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const names = issue.code === "unrecognized_keys" ? issue.keys : [issue.path.join(".") || "body"];
    for (const name of names) fields[name] ??= issue.code === "unrecognized_keys" ? "Unknown field" : issue.message;
  }
  return fields;
}

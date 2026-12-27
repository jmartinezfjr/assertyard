/**
 * Known defects. The pipeline plants one at a time in a temporary copy of the code and runs every test,
 * to prove that the tests notice it. None of this is part of the app, so it cannot be turned on in the live site.
 */
export interface Defect {
  id: string;
  /** What a person would write in the title of the bug. */
  title: string;
  /** The rule that it breaks. */
  rule: string;
  file: string;
  /** Must be in the file exactly once. */
  find: string;
  replace: string;
}

export const DEFECTS: Defect[] = [
  {
    id: "volume-limit",
    title: "An order of exactly $500 gets no volume discount",
    rule: "5% off from $500 and 10% off from $1,000",
    file: "src/lib/pricing.ts",
    find: "({ from }) => subtotalCents >= from",
    replace: "({ from }) => subtotalCents > from",
  },
  {
    id: "discounts-add-up",
    title: "A coupon is added to the volume discount",
    rule: "Discounts do not add up. The better one applies",
    file: "src/lib/pricing.ts",
    find: "Math.max(volumePercent, coupon?.percent ?? 0)",
    replace: "volumePercent + (coupon?.percent ?? 0)",
  },
  {
    id: "rounding-down",
    title: "Half a cent of tax is lost",
    rule: "Tax and discount are rounded half a cent up",
    file: "src/lib/pricing.ts",
    find: "Math.round((cents * percent) / 100)",
    replace: "Math.floor((cents * percent) / 100)",
  },
  {
    id: "shipping-before-discount",
    title: "Shipping is free when only the price before the discount reaches $200",
    rule: "Shipping is free from $200 after the discount",
    file: "src/lib/pricing.ts",
    find: "goods >= PRICING.freeShippingFrom",
    replace: "subtotalCents >= PRICING.freeShippingFrom",
  },
  {
    id: "ship-without-approval",
    title: "An order can be shipped before it is approved",
    rule: "Only an approved order can be shipped",
    file: "src/lib/order-rules.ts",
    find: '{ from: "approved", to: "shipped", who: "admin" }',
    replace: '{ from: "approved", to: "shipped", who: "admin" },\n  { from: "pending", to: "shipped", who: "admin" }',
  },
  {
    id: "stock-lost-on-cancel",
    title: "The products of a cancelled order do not return to the stock",
    rule: "Rejecting and cancelling return the stock",
    file: "src/lib/order-rules.ts",
    find: 'to === "rejected" || to === "cancelled"',
    replace: 'to === "rejected"',
  },
  {
    id: "stock-returned-twice",
    title: "Two people who reject the same order return its stock twice",
    rule: "The stock returns only once, even when two people decide at the same time",
    file: "src/server/orders.ts",
    find: `select status, created_by as "customerId" from orders where id = $1 for update`,
    replace: `select status, created_by as "customerId" from orders where id = $1`,
  },
  {
    id: "order-of-someone-else",
    title: "A viewer can open the order of another person",
    rule: "A viewer sees only the orders they placed",
    file: "src/server/orders.ts",
    find: "($3::uuid is null or o.created_by = $3)`,",
    replace: "($3::uuid is null or true)`,",
  },
  {
    id: "product-of-another-workspace",
    title: "A product can be read from another workspace",
    rule: "Nobody reaches the products of another workspace",
    file: "src/server/products.ts",
    find: "(`select ${COLUMNS} from products where workspace_id = $1 and id = $2`",
    replace: "(`select ${COLUMNS} from products where $1::uuid is not null and id = $2`",
  },
  {
    id: "viewer-acts-as-admin",
    title: "A viewer can change products and users through the API",
    rule: "Only admins change products and users",
    file: "src/server/http.ts",
    find: 'context.user.role !== "admin"',
    replace: "!context.user.role",
  },
  {
    id: "sign-out-keeps-session",
    title: "The session still works after signing out",
    rule: "Signing out ends the session at once",
    file: "src/server/sessions.ts",
    find: `"delete from sessions where token_hash = $1", [sha256(token)]`,
    replace: `"delete from sessions where token_hash = $1", [token]`,
  },
  {
    id: "password-guessing",
    title: "The right password is accepted after ten failed sign-ins",
    rule: "Ten failed sign-ins block the account, even for the right password",
    file: "src/server/sessions.ts",
    find: "    await enforceLimit(tx, FAILED_LOGINS, attempt, now);\n",
    replace: "",
  },
  {
    id: "sign-ins-without-queue",
    title: "A right password is refused when another one arrives with it",
    rule: "Sign-ins of the same account from the same place wait in a queue",
    file: "src/server/sessions.ts",
    find: "return db.transaction(async (tx) => {",
    replace: "return ((run: (tx: Db) => Promise<Awaited<ReturnType<typeof startSession>> | null>) => run(db))(async (tx) => {",
  },
  {
    id: "cookie-readable",
    title: "Scripts of the page can read the session cookie",
    rule: "The session cookie is HttpOnly",
    file: "src/server/http.ts",
    find: "Path=/; HttpOnly; SameSite=Lax",
    replace: "Path=/; SameSite=Lax",
  },
  {
    id: "unknown-fields",
    title: "The API ignores a misspelled field instead of refusing it",
    rule: "Unknown fields are refused",
    file: "src/contracts/index.ts",
    find: "export const productInput = z.strictObject({",
    replace: "export const productInput = z.object({",
  },
  {
    id: "search-wildcard",
    title: "Searching for % finds every product",
    rule: "% and _ are normal characters in the search",
    file: "src/server/products.ts",
    find: "%${escapeLike(query.search)}%",
    replace: "%${query.search}%",
  },
  {
    id: "cart-ignores-stock",
    title: "The cart accepts more units than the stock",
    rule: "The cart offers at most what is in stock",
    file: "src/components/shop.tsx",
    find: "Math.min(product.stock, LIMITS.quantity)",
    replace: "LIMITS.quantity",
  },
  {
    id: "error-not-announced",
    title: "A screen reader does not read the error of a field",
    rule: "Each error is linked to its field",
    file: "src/components/field.tsx",
    find: "[error && `${id}-error`, hint && `${id}-hint`]",
    replace: "[hint && `${id}-hint`]",
  },
  {
    id: "low-contrast",
    title: "Secondary text is too light to read",
    rule: "Text has enough contrast in both themes",
    file: "src/app/globals.css",
    find: "--soft: light-dark(#59616b, #a7b0ba)",
    replace: "--soft: light-dark(#a7b0ba, #a7b0ba)",
  },
];

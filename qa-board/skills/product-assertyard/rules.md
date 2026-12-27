# Rules

## Prices

| Fact | Source | Checked |
|---|---|---|
| An order gets 5% off from $500 and 10% off from $1,000, before other discounts | src/lib/pricing.ts | 2026-12-26 |
| The coupon SAVE10 gives 10% off and needs a subtotal of at least $100 | src/lib/pricing.ts | 2026-12-26 |
| The coupon FREESHIP makes shipping free and has no minimum | src/lib/pricing.ts | 2026-12-26 |
| Discounts do not add up. The better one applies | src/lib/pricing.ts | 2026-12-26 |
| Shipping costs $15, and is free when the price after the discount is $200 or more | src/lib/pricing.ts | 2026-12-26 |
| Tax is 13% of the goods after the discount plus shipping. Half a cent is rounded up | src/lib/pricing.ts | 2026-12-26 |

## Orders

| Fact | Source | Checked |
|---|---|---|
| An order goes from pending to approved, rejected or cancelled, and only an approved one can be shipped | src/lib/order-rules.ts | 2026-12-26 |
| Only an admin approves, rejects and ships. Only the person who placed the order cancels it | src/lib/order-rules.ts | 2026-12-26 |
| Rejecting needs a reason | src/contracts/index.ts | 2026-12-26 |
| Placing an order takes the products out of stock. Rejecting and cancelling return them, only once | src/server/orders.ts | 2026-12-26 |
| A product appears once in an order, with 1 to 50 units, and an order has at most 20 products | src/contracts/index.ts | 2026-12-26 |

## Access

| Fact | Source | Checked |
|---|---|---|
| A viewer reads products, places orders and sees only their own orders | src/server/orders.ts | 2026-12-26 |
| Only an admin changes products and users | src/server/http.ts | 2026-12-26 |
| Nobody changes their own access, and a workspace always has an active admin | src/lib/user-rules.ts | 2026-12-26 |
| Turning a user off ends their sessions at once | src/server/users.ts | 2026-12-26 |
| Ten failed sign-ins block that account for that place, even with the right password. The block ends in at most 15 minutes, and the message says how long to wait | src/server/sessions.ts | 2026-12-26 |
| Sign-ins of the same account from the same place wait in a queue, so a right password is never refused because another one arrived with it | AB#504 | 2026-12-26 |
| Before the block, the right password starts the count again, only for that place | src/server/sessions.ts | 2026-12-26 |
| The API refuses fields that it does not know | src/contracts/index.ts | 2026-12-26 |

## Limits

| Fact | Source | Checked |
|---|---|---|
| A workspace holds at most 500 products, 200 orders and 50 users | src/contracts/index.ts | 2026-12-26 |
| A price goes from $0.01 to $10,000 and the stock from 0 to 9,999 | src/contracts/index.ts | 2026-12-26 |

import { LIMITS, type NewOrder, type Order, type OrderDetail, type OrderStatus, type OrderTransition, type User } from "@/contracts";
import { checkStep, returnsStock } from "@/lib/order-rules";
import { calculateQuote, couponProblem, subtotalOf, type Quote } from "@/lib/pricing";
import type { Db } from "./db";
import { ApiFailure } from "./errors";
import { isUuid } from "./products";

type Buyer = Pick<User, "id" | "name" | "role"> & { workspaceId: string };
type Line = OrderDetail["lines"][number];
type Row = Omit<Order, "createdAt"> & { createdAt: Date };

const COLUMNS = `o.id, o.number, o.status, o.created_by as "customerId", u.name as "customerName", o.coupon,
  o.subtotal_cents as "subtotalCents", o.discount_cents as "discountCents", o.shipping_cents as "shippingCents",
  o.tax_cents as "taxCents", o.total_cents as "totalCents", o.created_at as "createdAt"`;

const toOrder = (row: Row): Order => ({ ...row, createdAt: row.createdAt.toISOString() });
const notFound = () => new ApiFailure(404, "not_found", "Order not found");
const invalid = (field: string, message: string) => new ApiFailure(422, "validation_failed", message, { fields: { [field]: message } });

/** A viewer sees only the orders they placed. */
const visibleTo = (user: Buyer) => (user.role === "admin" ? null : user.id);

function priceOf(lines: Line[], coupon: string | undefined): Quote {
  const subtotal = subtotalOf(lines);
  const problem = coupon && couponProblem(coupon, subtotal);
  if (problem) throw invalid("coupon", problem);
  return calculateQuote(subtotal, coupon);
}

export async function quoteOrder(db: Db, user: Buyer, input: NewOrder): Promise<Quote> {
  const products = await db.query<Omit<Line, "quantity"> & { id: string }>(
    `select id, name, sku, price_cents as "priceCents" from products where workspace_id = $1 and id = any($2::uuid[])`,
    [user.workspaceId, input.lines.map((line) => line.productId)],
  );
  const lines = input.lines.map(({ productId, quantity }) => {
    const product = products.find((candidate) => candidate.id === productId);
    if (!product) throw invalid("lines", "A product in this order no longer exists");
    return { ...product, quantity };
  });
  return priceOf(lines, input.coupon);
}

/** Takes the products out of stock and creates the order. Either everything happens or nothing does. */
export async function placeOrder(db: Db, user: Buyer, input: NewOrder): Promise<OrderDetail> {
  const id = await db.transaction(async (tx) => {
    // Orders of one workspace are placed one at a time, which keeps the numbers in sequence.
    await tx.query("select id from workspaces where id = $1 for update", [user.workspaceId]);
    const [last] = await tx.query<{ number: number }>("select coalesce(max(number), 0)::int as number from orders where workspace_id = $1", [user.workspaceId]);
    const number = last!.number + 1;
    if (number > LIMITS.ordersPerWorkspace) {
      throw new ApiFailure(409, "conflict", `A workspace holds at most ${LIMITS.ordersPerWorkspace} orders`);
    }

    const lines: Line[] = [];
    for (const { productId, quantity } of input.lines) {
      const [product] = await tx.query<Omit<Line, "quantity"> & { stock: number }>(
        `select name, sku, price_cents as "priceCents", stock from products where workspace_id = $1 and id = $2 for update`,
        [user.workspaceId, productId],
      );
      if (!product) throw invalid("lines", "A product in this order no longer exists");
      if (product.stock < quantity) {
        throw new ApiFailure(409, "out_of_stock", `${product.name} has only ${product.stock} in stock`);
      }
      await tx.query("update products set stock = stock - $2, updated_at = now() where id = $1", [productId, quantity]);
      lines.push({ name: product.name, sku: product.sku, priceCents: product.priceCents, quantity });
    }

    const quote = priceOf(lines, input.coupon);
    const [order] = await tx.query<{ id: string }>(
      `insert into orders (workspace_id, number, created_by, coupon, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
      [
        user.workspaceId,
        number,
        user.id,
        input.coupon ?? null,
        quote.subtotalCents,
        quote.discountCents,
        quote.shippingCents,
        quote.taxCents,
        quote.totalCents,
      ],
    );
    for (const [position, line] of lines.entries()) {
      await tx.query("insert into order_lines (order_id, position, product_id, name, sku, price_cents, quantity) values ($1, $2, $3, $4, $5, $6, $7)", [
        order!.id,
        position,
        input.lines[position]!.productId,
        line.name,
        line.sku,
        line.priceCents,
        line.quantity,
      ]);
    }
    await tx.query("insert into order_events (order_id, status, by_name) values ($1, 'pending', $2)", [order!.id, user.name]);
    return order!.id;
  });
  return getOrder(db, user, id);
}

export async function listOrders(db: Db, user: Buyer, status?: OrderStatus): Promise<{ items: Order[]; total: number }> {
  const rows = await db.query<Row>(
    `select ${COLUMNS} from orders o join users u on u.id = o.created_by
     where o.workspace_id = $1 and ($2::uuid is null or o.created_by = $2) and ($3::text is null or o.status = $3)
     order by o.number desc`,
    [user.workspaceId, visibleTo(user), status ?? null],
  );
  return { items: rows.map(toOrder), total: rows.length };
}

export async function getOrder(db: Db, user: Buyer, id: string): Promise<OrderDetail> {
  if (!isUuid(id)) throw notFound();
  const [row] = await db.query<Row>(
    `select ${COLUMNS} from orders o join users u on u.id = o.created_by
     where o.workspace_id = $1 and o.id = $2 and ($3::uuid is null or o.created_by = $3)`,
    [user.workspaceId, id, visibleTo(user)],
  );
  if (!row) throw notFound();
  const [lines, events] = await Promise.all([
    db.query<Line>(`select name, sku, price_cents as "priceCents", quantity from order_lines where order_id = $1 order by position`, [id]),
    db.query<{ status: OrderStatus; by: string; reason: string | null; at: Date }>(
      `select status, by_name as "by", reason, at from order_events where order_id = $1 order by id`,
      [id],
    ),
  ]);
  return { ...toOrder(row), lines, history: events.map((event) => ({ ...event, at: event.at.toISOString() })) };
}

export async function moveOrder(db: Db, user: Buyer, id: string, { to, reason }: OrderTransition): Promise<OrderDetail> {
  // Also answers 404 when this user may not see the order.
  await getOrder(db, user, id);
  await db.transaction(async (tx) => {
    // The lock makes a second person who decides at the same time see the first decision.
    const [order] = await tx.query<{ status: OrderStatus; customerId: string }>(
      `select status, created_by as "customerId" from orders where id = $1 for update`,
      [id],
    );
    if (!order) throw notFound();
    const answer = checkStep(order.status, to, { role: user.role, isCustomer: order.customerId === user.id });
    if (answer === "impossible") throw new ApiFailure(409, "conflict", `This order is ${order.status}, so it cannot become ${to}`);
    if (answer === "forbidden") throw new ApiFailure(403, "forbidden", "You cannot take this step");

    await tx.query("update orders set status = $2 where id = $1", [id, to]);
    await tx.query("insert into order_events (order_id, status, by_name, reason) values ($1, $2, $3, $4)", [id, to, user.name, reason || null]);
    if (returnsStock(to)) {
      await tx.query(
        `update products p set stock = least(p.stock + l.quantity, ${LIMITS.stock}), updated_at = now()
         from order_lines l where l.order_id = $1 and l.product_id = p.id`,
        [id],
      );
    }
  });
  return getOrder(db, user, id);
}

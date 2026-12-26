import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/order-actions";
import { formatDate, OrderStatusBadge, statusName } from "@/components/order-status";
import { Totals } from "@/components/totals";
import { formatPrice } from "@/lib/money";
import { nextSteps } from "@/lib/order-rules";
import { currentVisitor } from "@/server/current-user";
import { getDb } from "@/server/db";
import { ApiFailure } from "@/server/errors";
import { getOrder } from "@/server/orders";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await currentVisitor();
  if (!user) notFound();
  const order = await getOrder(await getDb(), user, (await params).id).catch((error: unknown) => {
    if (error instanceof ApiFailure && error.status === 404) notFound();
    throw error;
  });
  const steps = nextSteps(order.status, { role: user.role, isCustomer: order.customerId === user.id });

  return (
    <div className="band">
      <p>
        <Link href="/orders">All orders</Link>
      </p>
      <div className="title">
        <h1>Order {order.number}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <OrderActions id={order.id} steps={steps} />

      <div className="order">
        <section aria-labelledby="lines-title">
          <h2 id="lines-title">Products</h2>
          <div className="scroll" role="region" aria-label="Products in this order" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col" className="number">Price</th>
                  <th scope="col" className="number">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((line) => (
                  <tr key={line.sku}>
                    <th scope="row">{line.name}</th>
                    <td className="number">{formatPrice(line.priceCents)}</td>
                    <td className="number">{line.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {order.coupon && <p>Coupon {order.coupon}</p>}
          <Totals quote={order} />
        </section>
        <section aria-labelledby="history-title">
          <h2 id="history-title">History</h2>
          <ol className="history">
            {order.history.map((event) => (
              <li key={event.at + event.status}>
                <strong>{event.status === "pending" ? "Placed" : statusName(event.status)}</strong> by {event.by}
                <br />
                {formatDate(event.at)}
                {event.reason && <p>Reason: {event.reason}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

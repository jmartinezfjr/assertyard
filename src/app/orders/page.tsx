import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { ORDER_STATUSES, orderQuery } from "@/contracts";
import { GuestEntry } from "@/components/guest-entry";
import { formatDate, OrderStatusBadge, statusName } from "@/components/order-status";
import { formatPrice } from "@/lib/money";
import { currentVisitor } from "@/server/current-user";
import { getDb } from "@/server/db";
import { listOrders } from "@/server/orders";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { user, ended } = await currentVisitor();
  if (!user) {
    return (
      <div className="band">
        <h1>Orders</h1>
        <GuestEntry ended={ended} />
      </div>
    );
  }
  const status = orderQuery.safeParse({ status: (await searchParams).status || undefined }).data?.status;
  const { items } = await listOrders(await getDb(), user, status);

  return (
    <div className="band">
      <div className="title">
        <h1>Orders</h1>
        <Link href="/orders/new" className="button">
          <Plus size={18} aria-hidden="true" />
          New order
        </Link>
      </div>
      <nav aria-label="Order status" className="tabs">
        <Link href="/orders" aria-current={status ? undefined : "page"}>
          All
        </Link>
        {ORDER_STATUSES.map((option) => (
          <Link key={option} href={`/orders?status=${option}`} aria-current={status === option ? "page" : undefined}>
            {statusName(option)}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <p className="empty">{status ? "No orders have this status." : "There are no orders yet. Place one to start the flow."}</p>
      ) : (
        <div className="scroll" role="region" aria-label="Order list" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Placed</th>
                <th scope="col">Customer</th>
                <th scope="col" className="number">Total</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((order) => (
                <tr key={order.id}>
                  <th scope="row">
                    <Link href={`/orders/${order.id}`}>Order {order.number}</Link>
                  </th>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>{order.customerName}</td>
                  <td className="number">{formatPrice(order.totalCents)}</td>
                  <td>
                    <OrderStatusBadge status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

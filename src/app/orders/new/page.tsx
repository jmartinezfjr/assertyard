import type { Metadata } from "next";
import { LIMITS, productQuery } from "@/contracts";
import { GuestEntry } from "@/components/guest-entry";
import { Shop } from "@/components/shop";
import { currentVisitor } from "@/server/current-user";
import { getDb } from "@/server/db";
import { listProducts } from "@/server/products";

export const metadata: Metadata = { title: "New order" };

export default async function NewOrderPage() {
  const { user, ended } = await currentVisitor();
  const catalog = user && (await listProducts(await getDb(), user.workspaceId, productQuery.parse({ pageSize: LIMITS.pageSize })));
  return (
    <div className="band">
      <h1>New order</h1>
      {!catalog ? (
        <GuestEntry ended={ended} />
      ) : (
        <>
          <p>Orders from $500 get 5% off, and from $1,000 they get 10% off. A coupon does not add to that: the better discount applies. Shipping is free from $200.</p>
          {catalog.total > catalog.items.length && <p>Showing the first {catalog.items.length} products.</p>}
          <Shop products={catalog.items} />
        </>
      )}
    </div>
  );
}

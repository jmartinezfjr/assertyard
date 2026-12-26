import { newOrder, orderQuery } from "@/contracts";
import { readBody, readQuery, signedInRoute } from "@/server/http";
import { listOrders, placeOrder } from "@/server/orders";

export const GET = signedInRoute(async ({ request, db, user }) =>
  Response.json(await listOrders(db, user, readQuery(request, orderQuery).status)),
);

export const POST = signedInRoute(async ({ request, db, user }) => {
  const order = await placeOrder(db, user, await readBody(request, newOrder));
  return Response.json(order, { status: 201, headers: { Location: `/api/v1/orders/${order.id}` } });
});

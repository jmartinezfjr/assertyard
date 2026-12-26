import { newOrder } from "@/contracts";
import { readBody, signedInRoute } from "@/server/http";
import { quoteOrder } from "@/server/orders";

export const POST = signedInRoute(async ({ request, db, user }) =>
  Response.json(await quoteOrder(db, user, await readBody(request, newOrder))),
);

import { orderTransition } from "@/contracts";
import { readBody, signedInRoute } from "@/server/http";
import { moveOrder } from "@/server/orders";

export const POST = signedInRoute(async ({ request, db, user, params }) =>
  Response.json(await moveOrder(db, user, params.id!, await readBody(request, orderTransition))),
);

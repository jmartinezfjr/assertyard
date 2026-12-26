import { signedInRoute } from "@/server/http";
import { getOrder } from "@/server/orders";

export const GET = signedInRoute(async ({ db, user, params }) => Response.json(await getOrder(db, user, params.id!)));

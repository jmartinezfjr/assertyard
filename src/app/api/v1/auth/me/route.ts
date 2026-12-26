import { signedInRoute } from "@/server/http";

export const GET = signedInRoute(async ({ user: { id, name, email, role } }) => Response.json({ id, name, email, role }));

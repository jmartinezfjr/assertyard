import { newUser } from "@/contracts";
import { adminRoute, readBody } from "@/server/http";
import { createUser, listUsers } from "@/server/users";

export const GET = adminRoute(async ({ db, user }) => Response.json(await listUsers(db, user.workspaceId)));

export const POST = adminRoute(async ({ request, db, user }) =>
  Response.json(await createUser(db, user.workspaceId, await readBody(request, newUser)), { status: 201 }),
);

import { userChange } from "@/contracts";
import { adminRoute, readBody } from "@/server/http";
import { changeUser } from "@/server/users";

export const PATCH = adminRoute(async ({ request, db, user, params }) =>
  Response.json(await changeUser(db, user.workspaceId, user.id, params.id!, await readBody(request, userChange))),
);

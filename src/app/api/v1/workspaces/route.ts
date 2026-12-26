import { limits, publicRoute } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { createWorkspace, deleteExpired } from "@/server/workspaces";

export const POST = publicRoute(async ({ db, ip }) => {
  await enforceLimit(db, limits().workspaces, ip);
  await deleteExpired(db);
  return Response.json(await createWorkspace(db), { status: 201 });
});

import { limits, publicRoute, sessionResponse } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { enterAsGuest } from "@/server/sessions";
import { deleteExpired } from "@/server/workspaces";

export const POST = publicRoute(async ({ request, db, ip }) => {
  await enforceLimit(db, limits().workspaces, ip);
  await deleteExpired(db);
  return sessionResponse(request, await enterAsGuest(db), 201);
});

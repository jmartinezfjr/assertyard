import { setTimeout as wait } from "node:timers/promises";
import { delayQuery } from "@/contracts";
import { publicRoute, readQuery } from "@/server/http";

export const GET = publicRoute(async ({ request }) => {
  const { ms } = readQuery(request, delayQuery);
  await wait(ms);
  return Response.json({ waitedMs: ms });
});

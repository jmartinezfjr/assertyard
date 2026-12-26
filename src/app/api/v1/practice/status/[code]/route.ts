import { ApiFailure } from "@/server/errors";
import { publicRoute } from "@/server/http";

// These answers cannot have a body.
const WITHOUT_BODY = [204, 205, 304];

export const GET = publicRoute(async ({ params }) => {
  const status = Number(params.code);
  if (!Number.isInteger(status) || status < 200 || status > 599) {
    throw new ApiFailure(400, "invalid_query", "Choose a status from 200 to 599", { fields: { code: "Use a number from 200 to 599" } });
  }
  return WITHOUT_BODY.includes(status) ? new Response(null, { status }) : Response.json({ status }, { status });
});

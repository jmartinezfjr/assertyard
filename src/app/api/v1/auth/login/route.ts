import { credentials } from "@/contracts";
import { ApiFailure } from "@/server/errors";
import { limits, publicRoute, readBody, sessionResponse } from "@/server/http";
import { enforceLimit } from "@/server/rate-limit";
import { logIn } from "@/server/sessions";

export const POST = publicRoute(async ({ request, db, ip }) => {
  const { email, password } = await readBody(request, credentials);
  // Checking a password is slow on purpose, so this has a lower limit than the rest.
  await enforceLimit(db, limits().logins, ip);
  const session = await logIn(db, email, password, ip);
  // The same answer for both cases, so nobody can find out which emails exist.
  if (!session) throw new ApiFailure(401, "unauthorized", "Email or password is incorrect");
  return sessionResponse(request, session, 200);
});

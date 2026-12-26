import { sessionCookie, signedInRoute } from "@/server/http";
import { logOut } from "@/server/sessions";

export const POST = signedInRoute(async ({ request, db, token }) => {
  await logOut(db, token);
  return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie(request, "", 0) } });
});

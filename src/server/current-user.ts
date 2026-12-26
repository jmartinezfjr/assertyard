import { cookies } from "next/headers";
import { getDb } from "./db";
import { SESSION_COOKIE } from "./http";
import { findUser } from "./sessions";

/** Who is using the page being rendered. `ended` is true when a session existed but is over. */
export async function currentVisitor() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = token ? await findUser(await getDb(), token) : null;
  return { user, ended: Boolean(token) && !user };
}

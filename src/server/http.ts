import type { z } from "zod";
import { fieldErrors, type ApiError } from "@/contracts";
import { getDb, type Db } from "./db";
import { ApiFailure } from "./errors";
import { sha256 } from "./password";
import { enforceLimit } from "./rate-limit";
import { findUser, type CurrentUser, type enterAsGuest } from "./sessions";

export const SESSION_COOKIE = "session";
const MAX_BODY_BYTES = 10_000;

interface Context {
  request: Request;
  db: Db;
  ip: string;
  params: Record<string, string>;
}
interface SignedInContext extends Context {
  user: CurrentUser;
  token: string;
}
type RouteArgs = { params: Promise<Record<string, string>> };
type Route = (request: Request, args: RouteArgs) => Promise<Response>;

const positive = (value: string | undefined, fallback: number) => (Number(value) > 0 ? Number(value) : fallback);

export const limits = () => ({
  requests: { name: "requests", max: positive(process.env.RATE_LIMIT_PER_MINUTE, 300), windowSeconds: 60 },
  logins: { name: "logins", max: positive(process.env.LOGINS_PER_MINUTE, 30), windowSeconds: 60 },
  workspaces: { name: "workspaces", max: positive(process.env.WORKSPACES_PER_HOUR, 60), windowSeconds: 3600 },
});

/** Vercel sets x-real-ip itself, so a client cannot forge it there. */
const clientIp = (request: Request) => sha256(request.headers.get("x-real-ip") ?? "local");

function readToken(request: Request): string | null {
  const bearer = /^Bearer (\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (bearer) return bearer;
  const cookies = (request.headers.get("cookie") ?? "").split("; ");
  return cookies.find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1) || null;
}

async function respond(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    const failure = error instanceof ApiFailure ? error : new ApiFailure(500, "internal_error", "Something went wrong");
    if (failure !== error) console.error(error);
    const body: ApiError = {
      error: { code: failure.code, message: failure.message, ...(failure.extra.fields && { fields: failure.extra.fields }) },
    };
    return Response.json(body, { status: failure.status, headers: failure.extra.headers });
  }
}

export function publicRoute(handler: (context: Context) => Promise<Response>): Route {
  return (request, args) =>
    respond(async () => {
      if (request.method !== "GET" && request.headers.get("sec-fetch-site") === "cross-site") {
        throw new ApiFailure(403, "forbidden", "Other sites cannot send this request");
      }
      const db = await getDb();
      const ip = clientIp(request);
      await enforceLimit(db, limits().requests, ip);
      return handler({ request, db, ip, params: await args.params });
    });
}

export function signedInRoute(handler: (context: SignedInContext) => Promise<Response>): Route {
  return publicRoute(async (context) => {
    const token = readToken(context.request);
    const user = token && (await findUser(context.db, token));
    if (!token || !user) throw new ApiFailure(401, "unauthorized", "Sign in to continue");
    return handler({ ...context, user, token });
  });
}

export function adminRoute(handler: (context: SignedInContext) => Promise<Response>): Route {
  return signedInRoute(async (context) => {
    if (context.user.role !== "admin") throw new ApiFailure(403, "forbidden", "Only admins can do this");
    return handler(context);
  });
}

/** Requiring JSON also stops other sites from submitting plain HTML forms to the API. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    throw new ApiFailure(415, "unsupported_media_type", "Send the body as application/json");
  }
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
    throw new ApiFailure(413, "payload_too_large", `The body must be at most ${MAX_BODY_BYTES} bytes`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiFailure(400, "invalid_json", "The body is not valid JSON");
  }
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiFailure(422, "validation_failed", "Check the highlighted fields", { fields: fieldErrors(result.error) });
  }
  return result.data;
}

export function readQuery<T extends z.ZodType>(request: Request, schema: T): z.output<T> {
  const result = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!result.success) {
    throw new ApiFailure(400, "invalid_query", "Check the query parameters", { fields: fieldErrors(result.error) });
  }
  return result.data;
}

export function sessionCookie(request: Request, token: string, maxAge: number): string {
  const secure = (request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol).startsWith("https");
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

export function sessionResponse(request: Request, session: Awaited<ReturnType<typeof enterAsGuest>>, status: number): Response {
  const maxAge = Math.floor((Date.parse(session.expiresAt) - Date.now()) / 1000);
  return Response.json(session, { status, headers: { "Set-Cookie": sessionCookie(request, session.token, maxAge) } });
}

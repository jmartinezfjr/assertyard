import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";
  try {
    await (await getDb()).query("select 1");
    return Response.json({ status: "ok", database: "up", version });
  } catch (error) {
    console.error(error);
    return Response.json({ status: "error", database: "down", version }, { status: 503 });
  }
}

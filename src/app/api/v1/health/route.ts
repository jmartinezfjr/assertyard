import { VERSION } from "@/lib/version";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const running = { version: VERSION, commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local" };
  try {
    await (await getDb()).query("select 1");
    return Response.json({ status: "ok", database: "up", ...running });
  } catch (error) {
    console.error(error);
    return Response.json({ status: "error", database: "down", ...running }, { status: 503 });
  }
}

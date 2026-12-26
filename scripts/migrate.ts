import { connect, migrate } from "../src/server/db.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not configured");

const db = await connect(url);
try {
  const applied = await migrate(db);
  console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date");
} finally {
  await db.close();
}

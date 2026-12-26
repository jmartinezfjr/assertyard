import { connect } from "../src/server/db.ts";
import { ensureOwner } from "../src/server/owner.ts";

const { DATABASE_URL, OWNER_EMAIL, OWNER_PASSWORD } = process.env;

if (!DATABASE_URL || !OWNER_EMAIL || !OWNER_PASSWORD) {
  console.log("No owner configured");
} else {
  const db = await connect(DATABASE_URL);
  try {
    console.log(`Owner ${await ensureOwner(db, OWNER_EMAIL, OWNER_PASSWORD)}`);
  } finally {
    await db.close();
  }
}

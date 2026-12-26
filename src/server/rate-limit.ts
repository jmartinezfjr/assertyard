import type { Db } from "./db";
import { ApiFailure } from "./errors";

export interface Limit {
  name: string;
  max: number;
  windowSeconds: number;
}

/** Counts one hit for `who` and fails once the fixed window is full. */
export async function enforceLimit(db: Db, limit: Limit, who: string, now = Date.now()): Promise<void> {
  const size = limit.windowSeconds * 1000;
  const start = Math.floor(now / size) * size;
  const [row] = await db.query<{ hits: number }>(
    `insert into rate_limits (key, window_start) values ($1, $2)
     on conflict (key, window_start) do update set hits = rate_limits.hits + 1
     returning hits`,
    [`${limit.name}:${who}`, new Date(start).toISOString()],
  );
  if (row && row.hits > limit.max) {
    throw new ApiFailure(429, "rate_limited", "Too many requests. Try again later.", {
      headers: { "Retry-After": String(Math.ceil((start + size - now) / 1000)) },
    });
  }
}

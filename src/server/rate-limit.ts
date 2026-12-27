import type { Db } from "./db";
import { ApiFailure } from "./errors";

export interface Limit {
  name: string;
  max: number;
  windowSeconds: number;
  /** What the person reads. `wait` is a time such as "12 minutes". */
  message?: (wait: string) => string;
}

const windowStart = (limit: Limit, now: number) => Math.floor(now / (limit.windowSeconds * 1000)) * limit.windowSeconds * 1000;
const rowOf = (limit: Limit, who: string, now: number) => [`${limit.name}:${who}`, new Date(windowStart(limit, now)).toISOString()];

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
/** Rounded up, so nobody comes back too early. */
export const waitText = (seconds: number) => (seconds > 60 ? plural(Math.ceil(seconds / 60), "minute") : plural(seconds, "second"));

/** Counts one hit for `who` and fails once the fixed window is full. */
export async function enforceLimit(db: Db, limit: Limit, who: string, now = Date.now()): Promise<void> {
  const [row] = await db.query<{ hits: number }>(
    `insert into rate_limits (key, window_start) values ($1, $2)
     on conflict (key, window_start) do update set hits = rate_limits.hits + 1
     returning hits`,
    rowOf(limit, who, now),
  );
  if (row && row.hits > limit.max) {
    const seconds = Math.ceil((windowStart(limit, now) + limit.windowSeconds * 1000 - now) / 1000);
    const { message = (wait) => `Too many requests. Try again in ${wait}.` } = limit;
    throw new ApiFailure(429, "rate_limited", message(waitText(seconds)), { headers: { "Retry-After": String(seconds) } });
  }
}

/** Forgets the hits of `who` in this window. */
export async function clearLimit(db: Db, limit: Limit, who: string, now = Date.now()): Promise<void> {
  await db.query("delete from rate_limits where key = $1 and window_start = $2", rowOf(limit, who, now));
}

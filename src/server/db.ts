import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

type Row = Record<string, unknown>;

export interface Db {
  query<T extends object = Row>(text: string, params?: unknown[]): Promise<T[]>;
  /** Runs a script with several statements and no parameters. */
  exec(sql: string): Promise<void>;
  transaction<T>(run: (tx: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Real Postgres when `url` is given, otherwise Postgres compiled to WebAssembly, in memory. */
export async function connect(url?: string): Promise<Db> {
  return url ? connectPostgres(url) : connectInMemory();
}

async function connectPostgres(url: string): Promise<Db> {
  const { default: postgres } = await import("postgres");
  // Prepared statements are off because connection poolers do not always support them.
  const pool = postgres(url, { max: 5, idle_timeout: 20, prepare: false, onnotice: () => {} });
  type Runner = Pick<typeof pool, "unsafe">;
  const wrap = (runner: Runner, transaction: Db["transaction"]): Db => ({
    query: async (text, params = []) => [...(await runner.unsafe(text, params as never[]))] as never,
    exec: async (sql) => void (await runner.unsafe(sql)),
    transaction,
    close: () => pool.end(),
  });
  return wrap(pool, (run) =>
    pool.begin((tx) => {
      const db: Db = wrap(tx, (nested) => nested(db));
      return run(db);
    }) as never,
  );
}

async function connectInMemory(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const lite = await PGlite.create();
  type Runner = Pick<typeof lite, "query" | "exec">;
  const wrap = (runner: Runner, transaction: Db["transaction"]): Db => ({
    query: async (text, params = []) => (await runner.query(text, params)).rows as never,
    exec: async (sql) => void (await runner.exec(sql)),
    transaction,
    close: () => lite.close(),
  });
  return wrap(lite, (run) =>
    lite.transaction((tx) => {
      const db: Db = wrap(tx, (nested) => nested(db));
      return run(db);
    }) as never,
  );
}

/** Applies the files in db/migrations that this database has not seen yet, in order. */
export async function migrate(db: Db): Promise<string[]> {
  const files = (await readdir(path.join(process.cwd(), "db", "migrations"))).filter((file) => file.endsWith(".sql")).sort();
  return db.transaction(async (tx) => {
    // Only one deploy migrates at a time.
    await tx.query("select pg_advisory_xact_lock(727274)");
    await tx.exec("create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())");
    const applied = new Set((await tx.query<{ name: string }>("select name from migrations")).map((row) => row.name));
    const pending = files.filter((file) => !applied.has(file));
    for (const file of pending) {
      await tx.exec(await readFile(path.join(process.cwd(), "db", "migrations", file), "utf8"));
      await tx.query("insert into migrations (name) values ($1)", [file]);
    }
    return pending;
  });
}

// Next.js bundles each route separately, so the connection lives on globalThis to be shared.
const shared = globalThis as typeof globalThis & { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  shared.__db ??= open().catch((error) => {
    shared.__db = undefined;
    throw error;
  });
  return shared.__db;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return connect(url);
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not configured");
  const db = await connect();
  await migrate(db);
  return db;
}

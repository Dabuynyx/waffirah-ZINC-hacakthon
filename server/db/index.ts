import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
pg.types.setTypeParser(20, Number); // bigint counters stay far below 2^53
export type Db = pg.Pool;
export type Q = Pick<pg.PoolClient, "query">;

export function createPool(url: string): Db {
  const pool = new pg.Pool({ connectionString: url, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
  // Managed PostgreSQL suspends when idle and drops connections. Without this handler that would crash the process.
  pool.on("error", (e) => log("db_idle_client_error", { message: e.message }));
  return pool;
}
export async function tx<T>(db: Db, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await db.connect();
  try { await c.query("BEGIN"); const out = await fn(c); await c.query("COMMIT"); return out; }
  catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; }
  finally { c.release(); }
}
export function log(event: string, data: Record<string, unknown> = {}) {
  if (process.env.LOG !== "off") console.log(JSON.stringify({ at: new Date().toISOString(), event, ...data }));
}
export async function migrate(db: Db, dir = join(process.cwd(), "server/db/migrations")) {
  await tx(db, async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(724001)");
    await c.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const done = new Set((await c.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
    for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(name)) continue;
      await c.query(readFileSync(join(dir, name), "utf8"));
      await c.query("INSERT INTO schema_migrations(name) VALUES ($1)", [name]);
      log("migration_applied", { name });
    }
  });
}

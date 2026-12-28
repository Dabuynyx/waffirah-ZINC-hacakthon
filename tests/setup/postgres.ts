import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import type { TestProject } from "vitest/node";
declare module "vitest" { interface ProvidedContext { pgUrl: string } }
/** A real PostgreSQL in a temporary folder. Set TEST_DATABASE_URL to use another server, such as Replit's. */
export default async function (project: TestProject) {
  if (process.env.TEST_DATABASE_URL) { project.provide("pgUrl", process.env.TEST_DATABASE_URL); return; }
  const port = await new Promise<number>((ok) => { const s = createServer().listen(0, "127.0.0.1", () => { const p = (s.address() as any).port; s.close(() => ok(p)); }); });
  const dir = mkdtempSync(join(tmpdir(), "waffirha-pg-"));
  const pg = new EmbeddedPostgres({ databaseDir: join(dir, "data"), port, user: "test", password: "test", persistent: false, initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: () => {}, onError: () => {} });
  await pg.initialise(); await pg.start();
  project.provide("pgUrl", `postgresql://test:test@127.0.0.1:${port}/postgres`);
  return async () => { await pg.stop(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); };
}

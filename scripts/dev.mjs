// One command for development. Uses DATABASE_URL if set. Otherwise starts a private PostgreSQL in .data/.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { needsEnv, writeEnv } from "./generate-secrets.mjs";
if (needsEnv(process.env)) { if (writeEnv()) console.log("Created .env with new development secrets. The PINs are at the top of that file."); process.loadEnvFile(".env"); }
let pg = null;
if (!process.env.DATABASE_URL) {
  const { default: Embedded } = await import("embedded-postgres");
  const port = Number(process.env.DEV_PG_PORT ?? 54329);
  pg = new Embedded({ databaseDir: ".data/pg", port, user: "waffirha", password: "local-only", persistent: true, initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: () => {}, onError: (e) => e && console.error(String(e)) });
  if (!existsSync(".data/pg/PG_VERSION")) await pg.initialise();
  await pg.start(); process.env.DATABASE_URL = `postgresql://waffirha:local-only@127.0.0.1:${port}/postgres`;
}
// The API stays on this machine. Pages and devices reach it through Vite on port 5173, so a host such as Replit shows only that port.
const run = (...args) => spawn(process.execPath, args, { stdio: "inherit", env: { ...process.env, PORT: "3000", API_HOST: "127.0.0.1" } });
const children = process.argv.includes("--production") ? [spawn(process.execPath, ["dist/server.js"], { stdio: "inherit", env: { ...process.env, NODE_ENV: "production" } })] : [run("node_modules/tsx/dist/cli.mjs", "watch", "server/index.ts")];
let stopping = false;
const stop = async () => { if (stopping) return; stopping = true; children.forEach((c) => c.kill()); await pg?.stop(); process.exit(0); };
process.on("SIGINT", stop); process.on("SIGTERM", stop); children.forEach((c) => c.on("exit", stop));
if (!process.argv.includes("--production")) {
  // Open the page only when the API can answer it.
  for (let i = 0; i < 60 && !stopping; i++) { if (await fetch("http://127.0.0.1:3000/healthz").then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 500)); }
  if (!stopping) { const web = run("node_modules/vite/bin/vite.js"); children.push(web); web.on("exit", stop); }
}

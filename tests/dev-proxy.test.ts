import { createServer } from "vite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ADMIN_PIN, type H, harness } from "./setup/harness";
let h: H, vite: Awaited<ReturnType<typeof createServer>>;
beforeAll(async () => {
  h = await harness(); vite = await createServer({ configFile: "vite.config.ts", logLevel: "silent", server: { port: 0, host: "127.0.0.1", hmr: false }, optimizeDeps: { noDiscovery: true, include: [] } });
  for (const p of Object.values(vite.config.server.proxy!)) (p as { target: string }).target = h.origin;
  await vite.listen();
}, 30_000);
afterAll(async () => { await vite.close(); await h.close(); });
it("login works through the development proxy, and other origins are still refused", async () => {
  const base = `http://127.0.0.1:${(vite.httpServer!.address() as { port: number }).port}`;
  const login = (Origin: string) => fetch(`${base}/api/v1/auth/session`, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "Waffirha", Origin }, body: JSON.stringify({ actor_id: "ADMIN-01", pin: ADMIN_PIN }) });
  expect((await login(base)).status).toBe(200); expect((await login("https://evil.example")).status).toBe(403);
});

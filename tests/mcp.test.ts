import { spawn } from "node:child_process";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ADMIN_PIN, type H, harness } from "./setup/harness";
let h: H; beforeAll(async () => { h = await harness(); }); afterAll(() => h.close());
async function ask(pin: string, calls: [string, object][]) {
  const p = spawn(process.execPath, ["mcp/server.mjs"], { env: { ...process.env, WAFFIRHA_API_URL: h.origin, WAFFIRHA_ADMIN_PIN: pin } }); const out = new Map<number, any>(); let buf = "";
  const done = new Promise<void>((ok) => p.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); out.set(m.id, m.result); } if (out.size === calls.length) ok(); }));
  calls.forEach(([name, args], id) => p.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } })}\n`)); await done; p.kill();
  return calls.map((_, i) => ({ error: !!out.get(i).isError, text: out.get(i).content[0].text }));
}
it("reads and plans through the real API", async () => { const [all, due, one, plan] = await ask(ADMIN_PIN, [["list_bins", {}], ["list_bins", { status: "due" }], ["get_bin", { bin_id: "BIN-02" }], ["optimize_route", {}]]); expect(JSON.parse(all.text).containers).toHaveLength(18); expect(JSON.parse(due.text).containers).toHaveLength(10); expect(JSON.parse(one.text).container.container_id).toBe("BIN-02"); expect(JSON.parse(plan.text).routes).toHaveLength(3); });
it("cannot change anything without a PIN", async () => { const [r] = await ask("", [["optimize_route", {}]]); expect(r.error).toBe(true); expect(r.text).toContain("WAFFIRHA_ADMIN_PIN"); });

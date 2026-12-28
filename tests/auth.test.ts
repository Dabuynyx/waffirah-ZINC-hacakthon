import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type H, harness } from "./setup/harness";
let h: H; beforeAll(async () => { h = await harness(); }); afterAll(() => h.close());
describe("sessions", () => {
  it("sets a hardened cookie and stores only its hash", async () => {
    const c = h.client(), r = await c.login("ADMIN-01");
    expect(r.status).toBe(200); expect(r.body).toMatchObject({ role: "ADMIN", actor_id: "ADMIN-01" });
    expect(r.setCookie).toMatch(/^waffirha_session=/); for (const a of ["HttpOnly", "Secure", "SameSite=Lax", "Path=/"]) expect(r.setCookie).toContain(a);
    const token = c.cookie.split("=")[1]; expect(Buffer.from(token, "base64url").length).toBe(32);
    expect(JSON.stringify((await h.db.query("SELECT * FROM sessions")).rows)).not.toContain(token);
  });
  it("rotates on login and revokes the old session", async () => {
    const c = h.client(); await c.login("DRV-01"); const old = c.cookie; await c.login("DRV-01"); expect(c.cookie).not.toBe(old);
    const stale = h.client(); stale.cookie = old; expect((await stale.get("/auth/me")).body.role).toBe("VIEWER"); expect((await c.get("/auth/me")).body).toMatchObject({ role: "DRIVER", vehicle_id: "VAN-01" });
  });
  it("logout works at once", async () => { const c = h.client(); await c.login("ADMIN-01"); const old = c.cookie; expect((await c.call("POST", "/auth/logout")).status).toBe(204); c.cookie = old; expect((await c.post("/routes/optimize")).status).toBe(401); });
  it("expired sessions stop working", async () => { const c = h.client(); await c.login("ADMIN-01"); await h.db.query("UPDATE sessions SET created_at = now() - interval '2 days', expires_at = now() - interval '1 second' WHERE revoked_at IS NULL"); expect((await c.post("/routes/optimize")).status).toBe(401); });
  it("purges sessions that ended over 7 days ago", async () => { await h.db.query("INSERT INTO sessions(session_token_hash, role, actor_id, created_at, expires_at) VALUES ('old','ADMIN','ADMIN-01', now() - interval '20 days', now() - interval '19 days')"); await h.client().login("ADMIN-01"); expect((await h.db.query("SELECT 1 FROM sessions WHERE session_token_hash='old'")).rowCount).toBe(0); });
  it("limits failed logins, also in parallel", async () => {
    const c = h.client(), bad = () => c.call("POST", "/auth/session", { actor_id: "ADMIN-01", pin: "wrong-pin" });
    const codes = (await Promise.all(Array.from({ length: 9 }, bad))).map((r) => r.status); expect(codes.filter((x) => x === 401)).toHaveLength(5); expect(codes.filter((x) => x === 429)).toHaveLength(4);
    const locked = await c.login("ADMIN-01"); expect(locked.status).toBe(429); expect(Number(locked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await h.client().login("ADMIN-01")).status).toBe(200);
  });
  it("gives the same answer for an unknown user and a wrong PIN", async () => { const c = h.client(); const a = await c.call("POST", "/auth/session", { actor_id: "NOBODY", pin: "wrong-pin" }), b = await c.call("POST", "/auth/session", { actor_id: "DRV-01", pin: "wrong-pin" }); expect(a.status).toBe(401); expect(a.body).toEqual(b.body); });
  it("a driver PIN does not open the admin account", async () => expect((await h.client().call("POST", "/auth/session", { actor_id: "ADMIN-01", pin: "driver-test-pin" })).status).toBe(401));
});
describe("CSRF", () => {
  it.each([["other site", { Origin: "https://evil.example" }], ["no origin", { Origin: "" }], ["null origin", { Origin: "null" }], ["missing header", { "X-Requested-With": "" }], ["other port", { Origin: "http://127.0.0.1:1" }]])("rejects %s", async (_n, headers) => { const c = h.client(); await c.login("ADMIN-01"); const r = await c.call("POST", "/admin/simulator", { enabled: true }, headers); expect(r.status).toBe(403); expect(r.body.error.code).toBe("CSRF_REJECTED"); });
  it("accepts a same-origin Referer", async () => { const c = h.client(); await c.login("ADMIN-01"); expect((await c.call("POST", "/admin/simulator", { enabled: true }, { Origin: "", Referer: `${h.origin}/` })).status).toBe(200); });
});
describe("roles and ownership", () => {
  const adminOnly: [string, string, unknown][] = [["POST", "/routes/optimize", {}], ["PATCH", "/containers/BIN-02", { fill_threshold_pct: 70 }], ["POST", "/admin/calibration/BIN-01", { empty_mm: 400, full_mm: 60 }], ["POST", "/admin/tare/BIN-01", {}], ["POST", "/admin/replay-mode", { enabled: false }], ["POST", "/admin/simulator", { enabled: true }], ["POST", "/admin/demo-reset", {}], ["POST", "/admin/settings", { driver_hourly_jod: 3 }]];
  it.each(adminOnly)("%s %s needs ADMIN", async (m, p, b) => { expect((await h.client().call(m, p, b)).status).toBe(401); const d = h.client(); await d.login("DRV-01"); expect((await d.call(m, p, b)).status).toBe(403); });
  it("an admin cannot touch another organization", async () => { await h.db.query("INSERT INTO actors VALUES ('ADMIN-99','ADMIN','ORG-OTHER')"); const c = h.client(); await c.login("ADMIN-99"); const r = await c.call("PATCH", "/containers/BIN-02", { fill_threshold_pct: 70 }); expect(r.status).toBe(403); expect(r.body.error.code).toBe("NOT_YOUR_ORGANIZATION"); });
});
describe("input limits", () => {
  it("rejects bad JSON, big bodies and unknown fields", async () => {
    const c = h.client(); await c.login("ADMIN-01");
    expect((await c.call("POST", "/admin/settings", "{oops")).status).toBe(400); expect((await c.call("POST", "/admin/settings", { x: "a".repeat(101 * 1024) })).status).toBe(413);
    expect((await c.call("PATCH", "/containers/BIN-02", { name_en: "x" })).status).toBe(400); expect((await c.get("/nothing")).status).toBe(404); expect((await c.get("/containers/NOPE")).status).toBe(404);
  });
  it("audits a stream change", async () => { const c = h.client(); await c.login("ADMIN-01"); expect((await c.call("PATCH", "/containers/BIN-18", { waste_stream: "ORGANIC" })).body.waste_stream).toBe("ORGANIC"); expect((await h.db.query("SELECT old_stream, new_stream, changed_by FROM waste_stream_audit_log WHERE container_id='BIN-18'")).rows).toEqual([{ old_stream: "GENERAL", new_stream: "ORGANIC", changed_by: "ADMIN-01" }]); });
  it("sends security headers", async () => { const r = await h.client().get("/snapshot"); expect(r.headers.get("content-security-policy")).toContain("default-src 'self'"); expect(r.headers.get("x-content-type-options")).toBe("nosniff"); expect(r.headers.get("x-powered-by")).toBeNull(); });
});

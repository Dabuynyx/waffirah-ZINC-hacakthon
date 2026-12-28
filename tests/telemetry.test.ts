import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { deviceKeyHash } from "../server/auth/crypto";
import { watchdog } from "../server/containers";
import { seed } from "../server/db/seed";
import { simulatorTick } from "../server/simulator";
import { bin, type H, harness } from "./setup/harness";
let h: H; beforeAll(async () => { h = await harness(); }); afterAll(() => h.close());
beforeEach(() => { h.clock.offset += 61_000; });
describe("POST /telemetry", () => {
  it("computes fill on the server and tags the source", async () => { const r = await h.packet({ raw_distance_mm: 230, weight_kg: 0.42 }); expect(r.status).toBe(200); expect(r.body).toMatchObject({ accepted: true, container_id: "BIN-01", fill_percent: 50, condition_state: "NORMAL", trigger_collection: false }); expect(await bin(h, "BIN-01")).toMatchObject({ data_source: "HARDWARE_LIVE", health: "ONLINE", weight_kg: 0.42, rssi_dbm: -58 }); });
  it("ignores a client that claims its own fill or source", async () => { await h.packet({ fill_percent: 99, data_source: "SIMULATED" }); expect(await bin(h, "BIN-01")).toMatchObject({ data_source: "HARDWARE_LIVE" }); expect((await bin(h, "BIN-01")).fill_percent).toBeLessThan(5); });
  it("rejects missing and wrong keys", async () => { expect((await h.packet({}, { "X-Device-Key": "" })).status).toBe(401); expect((await h.packet({}, { "X-Device-Key": "nope" })).status).toBe(401); expect((await h.packet({ device_id: "OTHER" })).status).toBe(401); });
  it.each([["negative distance", { raw_distance_mm: -1 }], ["text weight", { weight_kg: "heavy" }], ["missing status", { sensor_status: undefined }], ["fractional seq", { seq: 1.5 }]])("400 on %s", async (_n, o) => expect((await h.packet(o)).status).toBe(400));
  it("413 above 16 KB", async () => expect((await h.packet({ pad: "x".repeat(17 * 1024) })).status).toBe(413));
  it("rejects replays but accepts a reboot", async () => {
    await h.packet({ seq: 5000, uptime_s: 90000 }); const dup = await h.packet({ seq: 5000, uptime_s: 90004 }); expect(dup.status).toBe(422); expect(dup.body.error.code).toBe("REPLAYED_SEQUENCE");
    expect((await h.packet({ seq: 1, uptime_s: 4 })).status).toBe(200); expect((await h.packet({ seq: 1, uptime_s: 8 })).status).toBe(422); expect((await h.packet({ seq: 2, uptime_s: 12 })).status).toBe(200);
    await h.db.query("UPDATE devices SET last_seq = 0, last_uptime_s = 0");
  });
  it("allows one packet every 2 seconds", async () => { await h.packet(); const r = await h.packet({}, {}, 1500); expect(r.status).toBe(429); expect(r.headers.get("retry-after")).toBe("1"); expect((await h.packet({}, {}, 600)).status).toBe(200); });
  it("limits an address to 60 requests a minute", async () => { const c = h.client("10.7.7.7"); const codes = (await Promise.all(Array.from({ length: 65 }, () => c.call("POST", "/telemetry", {}, { "X-Device-Key": "x" })))).map((r) => r.status); expect(codes.filter((s) => s === 429)).toHaveLength(5); });
  it("two-object demo: box triggers volume, bottle triggers weight", async () => {
    for (let i = 0; i < 2; i++) await h.packet({ raw_distance_mm: 395, weight_kg: 0 });
    expect((await h.packet({ raw_distance_mm: 135, weight_kg: 0.15 })).body).toMatchObject({ condition_state: "HIGH_FILL", trigger_collection: true });
    await h.packet({ raw_distance_mm: 130, weight_kg: 2.15 }); expect(await bin(h, "BIN-01")).toMatchObject({ condition_state: "HIGH_WEIGHT", priority: 1, trigger_reasons: ["VOLUME", "WEIGHT"] });
  });
  it("a hand over the lens raises an alert and sends no truck", async () => { for (let i = 0; i < 2; i++) await h.packet({ raw_distance_mm: 395, weight_kg: 0 }); const r = await h.packet({ raw_distance_mm: 10, weight_kg: 0 }); expect(r.body).toMatchObject({ condition_state: "SENSOR_OBSTRUCTION", trigger_collection: false }); expect((await h.client().get("/snapshot")).body.alerts.some((a: any) => a.container_id === "BIN-01" && a.alert_type === "LENS_ANOMALY")).toBe(true); await h.packet(); });
  it("keeps the last valid fill when the lens fails", async () => { await h.packet({ raw_distance_mm: 230, weight_kg: 0.3 }); await h.packet({ raw_distance_mm: 8190, weight_kg: 0.4, sensor_status: { tof: "TOF_TIMEOUT", loadcell: "OK" } }); expect(await bin(h, "BIN-01")).toMatchObject({ fill_percent: 50, weight_kg: 0.4, condition_state: "INVALID_READING", confidence: "LOW" }); await h.packet({ raw_distance_mm: null, weight_kg: null, sensor_status: { tof: "TOF_TIMEOUT", loadcell: "HX711_TIMEOUT" } }); expect((await bin(h, "BIN-01")).weight_kg).toBe(0.4); });
  it("rotates keys with a 24 hour grace period", async () => {
    await seed(h.db, deviceKeyHash("new-key", h.cfg.deviceKeySalt)); expect((await h.packet({}, { "X-Device-Key": "new-key" })).status).toBe(200); expect((await h.packet()).status).toBe(200);
    await h.db.query("UPDATE devices SET previous_key_expires_at = $1", [new Date(Date.now() - 1000)]); expect((await h.packet()).status).toBe(401); await seed(h.db, h.cfg.deviceKeyHash); expect((await h.packet()).status).toBe(200);
  });
});
describe("staleness", () => {
  it("goes DELAYED, OFFLINE, then suspected failure, and recovers", async () => {
    await h.packet({ raw_distance_mm: 230, weight_kg: 0.2 });
    const after = async (ms: number) => { h.clock.offset += ms; await watchdog(h.ctx); return bin(h, "BIN-01"); };
    expect(await after(20_000)).toMatchObject({ health: "ONLINE" }); expect(await after(20_000)).toMatchObject({ health: "DELAYED", condition_state: "STALE_TELEMETRY", fill_percent: 50 });
    expect(await after(60_000)).toMatchObject({ health: "OFFLINE", confidence: "LOW" }); expect(await after(300_000)).toMatchObject({ condition_state: "SUSPECTED_DEVICE_FAILURE" });
    await h.packet({ raw_distance_mm: 230, weight_kg: 0.2 }); expect(await bin(h, "BIN-01")).toMatchObject({ health: "ONLINE", condition_state: "NORMAL" });
  });
});
describe("simulator", () => {
  it("moves BIN-02 to BIN-18 and never BIN-01", async () => {
    const before = (await h.client().get("/containers")).body.containers; await h.db.query("DELETE FROM telemetry_readings WHERE data_source='SIMULATED'"); await simulatorTick(h.ctx, 4 * 3_600_000);
    const after = (await h.client().get("/containers")).body.containers; expect(after[0]).toEqual(before[0]); expect(after.slice(1).every((c: any, i: number) => c.fill_percent > before[i + 1].fill_percent && c.data_source === "SIMULATED")).toBe(true);
    expect((await h.db.query("SELECT DISTINCT container_id FROM telemetry_readings WHERE data_source='SIMULATED'")).rowCount).toBe(17);
  });
  it("the database itself refuses simulated rows for BIN-01", async () => { await expect(h.db.query("INSERT INTO telemetry_readings(container_id, data_source) VALUES ('BIN-01','SIMULATED')")).rejects.toThrow(/not allowed/); await expect(h.db.query("UPDATE container_status SET data_source='SIMULATED' WHERE container_id='BIN-01'")).rejects.toThrow(/not allowed/); });
  it("stops while paused", async () => { const c = h.client(); await c.login("ADMIN-01"); await c.post("/admin/simulator", { enabled: false }); const b = await bin(h, "BIN-04"); await simulatorTick(h.ctx, 3_600_000); expect((await bin(h, "BIN-04")).fill_percent).toBe(b.fill_percent); await c.post("/admin/simulator", { enabled: true }); });
});
describe("calibration, tare and replay", () => {
  it("applies new calibration to the last packet", async () => { const c = h.client(); await c.login("ADMIN-01"); await h.packet({ raw_distance_mm: 230, weight_kg: 0.2 }); expect((await c.post("/admin/calibration/BIN-01", { empty_mm: 460, full_mm: 0 })).status).toBe(200); expect((await bin(h, "BIN-01")).fill_percent).toBeCloseTo(50, 5); expect((await c.post("/admin/calibration/BIN-01", { empty_mm: 60, full_mm: 400 })).status).toBe(422); await c.post("/admin/calibration/BIN-01", { empty_mm: 400, full_mm: 60 }); });
  it("tares from a live weight only", async () => { const c = h.client(); await c.login("ADMIN-01"); await h.packet({ weight_kg: 0.8 }); expect((await c.post("/admin/tare/BIN-01")).status).toBe(200); expect((await bin(h, "BIN-01")).weight_kg).toBe(0); await h.packet({ weight_kg: 1.0 }); expect((await bin(h, "BIN-01")).weight_kg).toBeCloseTo(0.2, 9); h.clock.offset += 60_000; expect((await c.post("/admin/tare/BIN-01")).status).toBe(422); expect((await c.post("/admin/tare/BIN-02")).status).toBe(422); await h.db.query("UPDATE containers SET tare_offset_kg = 0"); });
  it("labels replay honestly and restores real data afterwards", async () => {
    const c = h.client(); await c.login("ADMIN-01"); await h.packet({ raw_distance_mm: 230, weight_kg: 0.3 }); await h.db.query("DELETE FROM telemetry_readings WHERE container_id='BIN-01' AND received_at < $1", [new Date(Date.now() + h.clock.offset - 1000)]);
    await c.post("/admin/replay-mode", { enabled: true }); expect((await c.get("/snapshot")).body).toMatchObject({ replay_mode: true, replay_source: "SCRIPTED_SAMPLE" }); expect((await bin(h, "BIN-01")).data_source).toBe("REPLAY_FALLBACK");
    expect((await h.packet({ raw_distance_mm: 230, weight_kg: 0.3 })).status).toBe(200); expect((await bin(h, "BIN-01")).data_source).toBe("REPLAY_FALLBACK");
    await c.post("/admin/replay-mode", { enabled: false }); expect(await bin(h, "BIN-01")).toMatchObject({ data_source: "HARDWARE_LIVE", fill_percent: 50 });
  });
});
describe("restart and seeding", () => {
  it("seeding twice adds nothing", async () => { const count = async () => (await h.db.query("SELECT (SELECT count(*) FROM containers) c, (SELECT count(*) FROM vehicles) v, (SELECT count(*) FROM road_matrix_cache) m, (SELECT count(*) FROM telemetry_readings) t, (SELECT count(*) FROM vehicle_compartments) k")).rows[0]; const a = await count(); await seed(h.db, h.cfg.deviceKeyHash); expect(await count()).toEqual(a); expect(a).toMatchObject({ c: 18, v: 3, m: 380, k: 2 }); });
  it("a second server on the same database sees the same state", async () => { await h.packet({ raw_distance_mm: 200, weight_kg: 0.5 }); const a = (await h.client().get("/containers")).body, h2 = await harness({}, h.databaseUrl); expect((await h2.client().get("/containers")).body).toEqual(a); await h2.close(); });
});

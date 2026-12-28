import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { savings } from "../shared/roi";
import { bin, type H, harness } from "./setup/harness";
let h: H, ors: Server, mode = "ok", calls = 0;
let admin: ReturnType<H["client"]>;
beforeAll(async () => {
  ors = createServer((req, res) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => { calls++;
    if (mode === "hang") return; if (mode === "403") { res.statusCode = 403; return res.end("{}"); } if (mode === "garbage") return res.end("<html>");
    const q = JSON.parse(b); if (req.url !== "/optimization") return res.end(JSON.stringify({ routes: [{ geometry: "_p~iF~ps|U_ulLnnqC", summary: { distance: 1, duration: 1 } }] }));
    const ids = q.jobs.map((j: any) => j.id).reverse(); if (mode === "drop") ids.pop();
    res.end(JSON.stringify({ routes: [{ steps: [{ type: "start" }, ...ids.map((id: number) => ({ type: "job", id })), { type: "end" }] }] })); }); });
  await new Promise<void>((r) => ors.listen(0, "127.0.0.1", r));
  h = await harness({ orsBaseUrl: `http://127.0.0.1:${(ors.address() as AddressInfo).port}` });
});
afterAll(async () => { await h.close(); ors.closeAllConnections(); ors.close(); });
beforeEach(async () => { h.cfg.orsKey = null; mode = "ok"; h.clock.offset += 61_000; admin = h.client(); await admin.login("ADMIN-01"); expect((await admin.post("/admin/demo-reset")).status).toBe(200); });
const routes = async (c = admin) => (await c.get("/snapshot")).body.routes as any[];
const activeCount = async () => (await h.db.query("SELECT count(*) n FROM routes")).rows[0].n;
const driver = async (id: string) => { const c = h.client(); await c.login(id); return c; };

describe("optimize", () => {
  it("plans the demo story: 10 stops on 3 vehicles, 8 skipped", async () => {
    const r = await admin.post("/routes/optimize"); expect(r.status).toBe(200); expect(r.body).toMatchObject({ solver_source: "CACHED_2OPT", fallback_reason: "NO_ORS_KEY", unassigned: [] });
    expect(r.body.routes.map((x: any) => [x.vehicle_id, x.stops.length])).toEqual([["TRUCK-01", 4], ["TRUCK-02", 1], ["VAN-01", 5]]);
    for (const x of r.body.routes) { expect(x.geometry_quality).toBe("ROAD"); expect(x.geometry).toHaveLength(x.stops.length + 1); expect(x.geometry.every((l: any) => l.polyline.length > 5)).toBe(true); }
  });
  it("uses ORS when it answers", async () => { h.cfg.orsKey = "k"; const r = await admin.post("/routes/optimize"); expect(r.body).toMatchObject({ solver_source: "ORS_VROOM", fallback_reason: null }); expect(r.body.routes[2].stops.map((s: any) => s.container_id)).toEqual(["BIN-16", "BIN-10", "BIN-07", "BIN-06", "BIN-03"].sort((a, b) => r.body.routes[2].stops.findIndex((s: any) => s.container_id === a) - r.body.routes[2].stops.findIndex((s: any) => s.container_id === b))); });
  it.each([["hang", "ORS_TIMEOUT"], ["403", "ORS_HTTP_403"], ["garbage", "ORS_UNREACHABLE"], ["drop", "ORS_INCOMPLETE"]])("falls back when ORS does: %s", async (m, reason) => { h.cfg.orsKey = "k"; mode = m; const t = Date.now(), r = await admin.post("/routes/optimize"); expect(r.status).toBe(200); expect(r.body).toMatchObject({ solver_source: "CACHED_2OPT", fallback_reason: reason }); expect(Date.now() - t).toBeLessThan(3500); });
  it.each([
    ["mixed streams", "TRUCK-01", ["BIN-02", "BIN-14"], "MIXED_STREAMS_SINGLE_COMPARTMENT"], ["unsupported stream", "TRUCK-01", ["BIN-10"], "UNSUPPORTED_STREAM"],
  ])("422 and nothing saved: %s", async (_n, vehicle_id, container_ids, code) => { for (const key of [null, "k"]) { h.cfg.orsKey = key; const n = await activeCount(), r = await admin.post("/routes/optimize", { assignments: [{ vehicle_id, container_ids }] }); expect(r.status).toBe(422); expect(r.body.error.details.violations.map((v: any) => v.code)).toContain(code); expect(await activeCount()).toBe(n); } });
  it("422 on an unverified compartment, and the planner avoids it", async () => {
    await h.db.query("UPDATE vehicle_compartments SET is_physically_separated_verified = false WHERE compartment_id = 'VAN-01-B'");
    const r = await admin.post("/routes/optimize", { assignments: [{ vehicle_id: "VAN-01", container_ids: ["BIN-03"] }] }); expect(r.status).toBe(422); expect(r.body.error.details.violations[0].code).toBe("UNVERIFIED_COMPARTMENT");
    const p = await admin.post("/routes/optimize"); expect(p.body.unassigned.map((u: any) => u.container_id)).toEqual(["BIN-03", "BIN-06", "BIN-16"]); expect((await admin.get("/routes/comparison")).body.unserved_container_ids).toEqual(["BIN-03", "BIN-06", "BIN-16"]);
    await h.db.query("UPDATE vehicle_compartments SET is_physically_separated_verified = true");
  });
  it("marks a missing road shape instead of drawing a straight line", async () => { const leg = (await h.db.query("DELETE FROM route_polylines WHERE from_id = 'DEPOT-01' AND to_id = 'BIN-14' RETURNING *")).rows[0]; const r = await admin.post("/routes/optimize"), t = r.body.routes.find((x: any) => x.vehicle_id === "TRUCK-02"); expect(t.geometry_quality).toBe("DEGRADED_GEOMETRY"); expect(t.geometry[0]).toMatchObject({ polyline: null, quality: "DEGRADED_GEOMETRY" });
    h.cfg.orsKey = "k"; await admin.post("/routes/optimize"); expect((await h.db.query("SELECT source FROM route_polylines WHERE from_id='DEPOT-01' AND to_id='BIN-14'")).rows).toEqual([{ source: "OpenRouteService" }]); await h.db.query("UPDATE route_polylines SET polyline=$1, source=$2 WHERE from_id='DEPOT-01' AND to_id='BIN-14'", [leg.polyline, leg.source]); });
  it("503 when a road distance is missing", async () => { const c = (await h.db.query("DELETE FROM road_matrix_cache WHERE from_id='DEPOT-01' AND to_id='BIN-14' RETURNING *")).rows[0]; expect((await admin.post("/routes/optimize")).status).toBe(503); await h.db.query("INSERT INTO road_matrix_cache VALUES ($1,$2,$3,$4,$5,$6)", Object.values(c)); });
  it("handles parallel requests with one active route per vehicle", async () => { const rs = await Promise.all(Array.from({ length: 5 }, () => admin.post("/routes/optimize"))); expect(rs.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]); expect(await routes()).toHaveLength(3); });
});

describe("driver", () => {
  it("sees only their own route", async () => { const d = await driver("DRV-01"); const s = (await d.get("/snapshot")).body; expect(s.routes.map((r: any) => r.vehicle_id)).toEqual(["VAN-01"]); expect(s.vehicles).toHaveLength(1); expect(JSON.stringify(s)).not.toContain("assigned_driver_id"); });
  it("confirms, carries load, unloads, and closes the route", async () => {
    const d = await driver("DRV-03"), [r] = await routes(d), id = r.stops[0].stop_id; expect((await d.post(`/driver/stops/${id}/confirm`)).status).toBe(200);
    expect(await bin(h, "BIN-14")).toMatchObject({ collection_required: false, condition_state: "NORMAL" }); expect((await bin(h, "BIN-14")).fill_percent).toBeLessThanOrEqual(10);
    expect((await d.get("/snapshot")).body.vehicles[0].load[0]).toMatchObject({ waste_stream: "GENERAL", weight_kg: 38.4 });
    expect((await d.post(`/driver/stops/${id}/confirm`)).status).toBe(409); expect((await d.post("/driver/vehicles/TRUCK-02/unload")).status).toBe(200); expect(await routes(d)).toEqual([]); expect((await d.post("/driver/vehicles/TRUCK-02/unload")).status).toBe(409);
  });
  it("cannot touch another vehicle", async () => { const d = await driver("DRV-01"), other = (await routes()).find((r) => r.vehicle_id === "TRUCK-01"); expect((await d.post(`/driver/stops/${other.stops[0].stop_id}/confirm`)).status).toBe(403); expect((await d.post("/driver/vehicles/TRUCK-01/unload")).status).toBe(403); expect((await h.client().post(`/driver/stops/${other.stops[0].stop_id}/confirm`)).status).toBe(401); expect((await d.post("/driver/stops/999999/confirm")).status).toBe(404); expect((await d.post("/driver/stops/abc/confirm")).status).toBe(400); });
  it("double taps count once", async () => { const d = await driver("DRV-03"), id = (await routes(d))[0].stops[0].stop_id; const codes = (await Promise.all([1, 2, 3, 4].map(() => d.post(`/driver/stops/${id}/confirm`)))).map((r) => r.status).sort(); expect(codes).toEqual([200, 409, 409, 409]); expect((await d.get("/snapshot")).body.vehicles[0].load[0].weight_kg).toBe(38.4); });
  it("a missed pickup stays flagged until a manager clears it", async () => {
    const d = await driver("DRV-03"), id = (await routes(d))[0].stops[0].stop_id; expect((await d.post(`/driver/stops/${id}/exception`, { reason: "NOPE" })).status).toBe(400); expect((await d.post(`/driver/stops/${id}/exception`, { reason: "BLOCKED_ACCESS" })).status).toBe(200);
    expect(await bin(h, "BIN-14")).toMatchObject({ follow_up_exception: "BLOCKED_ACCESS", collection_required: true }); expect((await admin.get("/snapshot")).body.alerts.some((a: any) => a.alert_type === "MISSED_PICKUP")).toBe(true);
    await admin.call("PATCH", "/containers/BIN-14", { clear_follow_up: true }); expect((await bin(h, "BIN-14")).follow_up_exception).toBeNull();
  });
  it("replanning keeps finished stops and starts from the last one", async () => {
    const d = await driver("DRV-01"), before = (await routes(d))[0], first = before.stops[0]; await d.post(`/driver/stops/${first.stop_id}/confirm`); const r = await admin.post("/routes/optimize"), after = r.body.routes.find((x: any) => x.vehicle_id === "VAN-01");
    expect(after.stops[0]).toMatchObject({ container_id: first.container_id, stop_sequence: 1 }); expect(after.stops[0].picked_up_at).toBeTruthy(); expect(after.stops).toHaveLength(5); expect(after.geometry[1].from).toBe(first.container_id);
    expect((await d.post(`/driver/stops/${before.stops[1].stop_id}/confirm`)).body.error.code).toBe("ROUTE_REPLACED");
  });
  it("confirming BIN-01 never fakes its reading", async () => {
    await h.packet({ raw_distance_mm: 395, weight_kg: 0 }); await h.packet({ raw_distance_mm: 135, weight_kg: 0.15 }); await admin.post("/routes/optimize"); const d = await driver("DRV-01"), stop = (await routes(d))[0].stops.find((s: any) => s.container_id === "BIN-01"), before = await bin(h, "BIN-01");
    await d.post(`/driver/stops/${stop.stop_id}/confirm`); const after = await bin(h, "BIN-01"); expect([after.fill_percent, after.weight_kg, after.data_source, after.condition_state]).toEqual([before.fill_percent, before.weight_kg, "HARDWARE_LIVE", "HIGH_FILL"]);
    await admin.post("/routes/optimize"); const van = (await routes(d))[0]; expect(van.stops.filter((s: any) => s.container_id === "BIN-01")).toHaveLength(1);
  });
});

describe("comparison", () => {
  it("matches an independent calculation from the road matrix", async () => {
    const c = (await admin.get("/routes/comparison")).body, rs = await routes(), rate: any = { "VAN-01": [16, 0.05], "TRUCK-01": [70, 0.35], "TRUCK-02": [70, 0.35] };
    const m = new Map((await h.db.query("SELECT * FROM road_matrix_cache")).rows.map((r) => [`${r.from_id}>${r.to_id}`, r])); const km = (ids: string[]) => ["DEPOT-01", ...ids].reduce((a, x, i, p) => a + m.get(`${x}>${p[i + 1] ?? "DEPOT-01"}`)!.distance_m, 0) / 1000;
    const fixed: any = { "VAN-01": ["BIN-01", "BIN-03", "BIN-04", "BIN-06", "BIN-07", "BIN-10", "BIN-12", "BIN-13", "BIN-16"], "TRUCK-01": ["BIN-02", "BIN-05", "BIN-08", "BIN-11", "BIN-17"], "TRUCK-02": ["BIN-09", "BIN-14", "BIN-15", "BIN-18"] };
    const litres = (plan: any) => Object.entries<string[]>(plan).reduce((a, [v, ids]) => a + km(ids) * rate[v][0] / 100 + ids.length * rate[v][1], 0), total = (plan: any) => Object.values<string[]>(plan).reduce((a, ids) => a + km(ids), 0);
    const opt = Object.fromEntries(rs.map((r) => [r.vehicle_id, r.stops.map((s: any) => s.container_id)]));
    expect(c.baseline.distance_km).toBeCloseTo(total(fixed), 6); expect(c.optimized.distance_km).toBeCloseTo(total(opt), 6); expect(c.savings.diesel_saved_l).toBeCloseTo(litres(fixed) - litres(opt), 6); expect(c.savings.fuel_cost_saved_jod).toBeCloseTo((litres(fixed) - litres(opt)) * 0.9, 6); expect(c.savings.co2_avoided_kg).toBeCloseTo((litres(fixed) - litres(opt)) * 2.68, 6); expect(c.savings.skipped_stops).toBe(8); expect(c.baseline_best_order_km).toBeLessThanOrEqual(c.baseline.distance_km);
    console.log("Demo comparison:", JSON.stringify({ baseline_km: c.baseline.distance_km, best_order_km: c.baseline_best_order_km, optimized_km: c.optimized.distance_km, ...c.savings }));
  });
  it("takes a what-if diesel price without saving it", async () => { const a = (await admin.get("/routes/comparison")).body, b = (await h.client().get("/routes/comparison?diesel_price_jod_per_l=1.05")).body; expect(b.savings).toEqual(savings(b.baseline, b.optimized, 1.05, 3.5)); expect(b.savings.fuel_cost_saved_jod).not.toBe(a.savings.fuel_cost_saved_jod); expect((await admin.get("/snapshot")).body.settings.diesel_price_jod_per_l).toBe(0.9); expect((await admin.get("/routes/comparison?diesel_price_jod_per_l=-1")).status).toBe(400); });
  it("savings do not grow when a finished truck unloads mid-cycle", async () => { const before = (await admin.get("/routes/comparison")).body.savings.distance_saved_km, d = await driver("DRV-03"); await d.post(`/driver/stops/${(await routes(d))[0].stops[0].stop_id}/confirm`); await d.post("/driver/vehicles/TRUCK-02/unload"); await admin.post("/routes/optimize"); expect((await admin.get("/routes/comparison")).body.savings.distance_saved_km).toBeCloseTo(before, 6); });
});

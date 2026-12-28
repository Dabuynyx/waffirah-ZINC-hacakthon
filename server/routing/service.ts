import { randomUUID } from "node:crypto";
import type { Comparison, Compartment, RouteLeg, Route, SolverSource, Stop, Vehicle, WasteStream } from "../../shared/contract";
import { CONTRACT_VERSION } from "../../shared/contract";
import { planTotals, savings, SERVICE_MINUTES_PER_STOP } from "../../shared/roi";
import { type Ctx, HttpError } from "../context";
import { type Q, log, tx } from "../db";
import { roadCache } from "../db/seed";
import { estimateLoad, type Fleet, type Group, type Job, type Matrix, MatrixMissing, partition, tourCost, twoOpt, type Unassigned, validateRouteCompatibility } from "./core";
import { fetchLeg, type OrsOptions, solveWithOrs } from "./ors";

export async function listVehicles(q: Q, where = "true", args: unknown[] = []): Promise<(Vehicle & { assigned_driver_id: string | null })[]> {
  const vs = (await q.query(`SELECT *, supported_streams::text[] AS supported_streams FROM vehicles WHERE ${where} ORDER BY vehicle_id`, args)).rows;
  const cs = (await q.query("SELECT * FROM vehicle_compartments ORDER BY compartment_id")).rows as (Compartment & { vehicle_id: string })[];
  const ls = (await q.query("SELECT * FROM vehicle_loads ORDER BY waste_stream")).rows;
  return vs.map((v) => ({ ...v, compartments: cs.filter((c) => c.vehicle_id === v.vehicle_id), load: ls.filter((l) => l.vehicle_id === v.vehicle_id) }));
}
const toFleet = (v: Awaited<ReturnType<typeof listVehicles>>[number], start: string): Fleet => ({
  ...v, has_driver: !!v.assigned_driver_id, start_id: start, load: v.load.map((l) => ({ waste_stream: l.waste_stream, volume_l: l.volume_liters, weight_kg: l.weight_kg })),
});

export async function loadMatrix(q: Q): Promise<Matrix> {
  const m = new Map<string, { distance_m: number; duration_s: number }>();
  for (const r of (await q.query("SELECT * FROM road_matrix_cache")).rows) m.set(`${r.from_id}>${r.to_id}`, r);
  return { get(a, b) { if (a === b) return { distance_m: 0, duration_s: 0 }; const c = m.get(`${a}>${b}`); if (!c) throw new MatrixMissing(`No road distance for ${a} to ${b}`); return c; } };
}
async function legsFor(q: Q, path: string[]): Promise<RouteLeg[]> {
  const pairs = path.slice(1).map((to, i) => [path[i], to]);
  const found = new Map((await q.query("SELECT * FROM route_polylines p JOIN unnest($1::text[], $2::text[]) x(a,b) ON p.from_id = x.a AND p.to_id = x.b", [pairs.map((p) => p[0]), pairs.map((p) => p[1])])).rows.map((r) => [`${r.from_id}>${r.to_id}`, r.polyline as string]));
  return pairs.map(([from, to]) => { const polyline = found.get(`${from}>${to}`) ?? null; return { from, to, polyline, quality: polyline ? "ROAD" : "DEGRADED_GEOMETRY" }; });
}

const STOPS = `SELECT rs.*, c.name_en, c.name_ar, c.lat, c.lng FROM route_stops rs JOIN containers c USING (container_id)`;
export async function listRoutes(q: Q, where: string, args: unknown[] = []): Promise<Route[]> {
  const routes = (await q.query(`SELECT *, waste_streams::text[] AS waste_streams FROM routes WHERE ${where} ORDER BY vehicle_id, route_id`, args)).rows;
  const stops = (await q.query(`${STOPS} WHERE route_id = ANY($1) ORDER BY stop_sequence`, [routes.map((r) => r.route_id)])).rows;
  return routes.map((r) => ({ ...r, stops: stops.filter((s) => s.route_id === r.route_id) }));
}
const isDone = (s: Stop) => !!s.picked_up_at || !!s.exception;
const doneKey = (rs: Route[]) => rs.map((r) => `${r.vehicle_id}:${r.stops.filter(isDone).map((s) => s.stop_id)}`).join("|");

export interface OptimizeResult { run_id: string; solver_source: SolverSource; fallback_reason: string | null; routes: Route[]; unassigned: Unassigned[] }
export class Router {
  private queue: Promise<unknown> = Promise.resolve();
  private last = -Infinity; private timer: NodeJS.Timeout | null = null;
  constructor(private ctx: Ctx) {}

  /** Runs one at a time, so two requests can never both replace the same routes. */
  optimize(org: string, assignments?: { vehicle_id: string; container_ids: string[] }[]): Promise<OptimizeResult> {
    const run = this.queue.then(async () => {
      for (let attempt = 0; attempt < 3; attempt++) { const r = await this.attempt(org, assignments); if (r) return r; }
      throw new HttpError(409, "ROUTE_CHANGED", "Drivers updated the route while it was being planned. Try again.");
    });
    this.queue = run.catch(() => {});
    return run;
  }
  /** Automatic recalculation, at most once per cooldown. */
  request() {
    if (this.timer) return;
    const wait = Math.max(250, this.last + this.ctx.cfg.recalcCooldownMs - Date.now());
    this.timer = setTimeout(async () => {
      this.timer = null; this.last = Date.now();
      try { for (const { organization_id } of (await this.ctx.db.query("SELECT DISTINCT organization_id FROM vehicles")).rows) await this.optimize(organization_id); }
      catch (e) { log("auto_optimize_failed", { message: (e as Error).message }); }
    }, wait);
  }
  close() { if (this.timer) clearTimeout(this.timer); this.timer = null; }

  private async attempt(org: string, assignments?: { vehicle_id: string; container_ids: string[] }[]): Promise<OptimizeResult | null> {
    const { ctx } = this, { db, cfg } = ctx;
    const active = await listRoutes(db, "organization_id = $1 AND status = 'ACTIVE'", [org]);
    const kept = new Map(active.map((r) => [r.vehicle_id, r.stops.filter(isDone)]).filter(([, s]) => s.length) as [string, Stop[]][]);
    const visited = new Set([...kept.values()].flat().map((s) => s.container_id));
    const fleet = (await listVehicles(db, "organization_id = $1", [org])).map((v) => toFleet(v, kept.get(v.vehicle_id)?.at(-1)?.container_id ?? v.depot_id));
    const all = (await db.query("SELECT c.*, s.fill_percent, s.weight_kg, s.trigger_reasons, s.priority, s.collection_required, s.follow_up_exception, s.last_pickup_at, s.engine_state FROM containers c JOIN container_status s USING (container_id) WHERE organization_id = $1 ORDER BY container_id", [org])).rows;
    const info = new Map(all.map((c) => [c.container_id, { ...c, ...estimateLoad({ ...c, weight_valid: c.weight_kg !== null && !c.engine_state.invalid }) }]));
    const toJob = (c: any): Job => ({ container_id: c.container_id, waste_stream: c.waste_stream, volume_l: c.volume_l, weight_kg: c.weight_kg, priority: c.priority ?? 2 });

    let groups: Group[], unassigned: Unassigned[] = [];
    if (assignments) {
      const seen = new Set<string>();
      groups = assignments.map((a) => {
        const vehicle = fleet.find((v) => v.vehicle_id === a.vehicle_id);
        if (!vehicle) throw new HttpError(422, "UNKNOWN_VEHICLE", `No vehicle ${a.vehicle_id}`);
        if (!vehicle.is_available || !vehicle.has_driver) throw new HttpError(422, "VEHICLE_NOT_READY", `${a.vehicle_id} is unavailable or has no driver`);
        return { vehicle, jobs: a.container_ids.map((id) => {
          const c = info.get(id);
          if (!c) throw new HttpError(422, "UNKNOWN_CONTAINER", `No container ${id}`);
          if (seen.has(id) || visited.has(id)) throw new HttpError(422, "DUPLICATE_CONTAINER", `${id} is already on a route`);
          seen.add(id); return toJob(c);
        }) };
      });
      if (new Set(assignments.map((a) => a.vehicle_id)).size !== assignments.length) throw new HttpError(422, "DUPLICATE_VEHICLE", "Each vehicle can appear once");
    } else {
      const justCollected = (c: any) => c.last_pickup_at && ctx.now() - c.last_pickup_at.getTime() < 10 * 60_000;
      ({ groups, unassigned } = partition([...info.values()].filter((c) => c.collection_required && !c.follow_up_exception && !visited.has(c.container_id) && !justCollected(c)).map(toJob), fleet));
    }

    const matrix = await loadMatrix(db);
    const { orders, solver, reason } = await this.solve(groups, matrix);
    const plans = fleet.filter((v) => kept.has(v.vehicle_id) || groups.some((g) => g.vehicle === v)).map((vehicle) => {
      const g = groups.find((x) => x.vehicle === vehicle), order = g ? orders.get(vehicle.vehicle_id)! : [];
      if (g) {
        const byId = new Map(g.jobs.map((j) => [j.container_id, j]));
        const check = validateRouteCompatibility(vehicle, order.map((id) => byId.get(id)!));
        if (!check.valid) { log("route_rejected", { vehicle: vehicle.vehicle_id, codes: check.violations.map((v) => v.code) }); throw new HttpError(422, "ROUTE_INCOMPATIBLE", "This plan is unsafe and was not saved", { vehicle_id: vehicle.vehicle_id, violations: check.violations }); }
      }
      const done = kept.get(vehicle.vehicle_id) ?? [];
      const path = [vehicle.depot_id, ...done.map((s) => s.container_id), ...order, vehicle.depot_id];
      return { vehicle, done, order, path, cost: tourCost(matrix, path) };
    });
    if (solver === "ORS_VROOM") await this.fillGeometry(plans.map((p) => p.path));

    const run_id = randomUUID();
    const saved = await tx(db, async (c) => {
      await c.query("SELECT 1 FROM routes WHERE organization_id = $1 AND status = 'ACTIVE' FOR UPDATE", [org]);
      if (doneKey(await listRoutes(c, "organization_id = $1 AND status = 'ACTIVE'", [org])) !== doneKey(active)) return false;
      // Vehicles that already finished in this cycle stay in the comparison, so savings cannot grow by forgetting them.
      if (active.length) await c.query("UPDATE routes SET run_id = $1 WHERE run_id = $2 AND status = 'COMPLETED'", [run_id, active[0].run_id]);
      await c.query("UPDATE routes SET status = 'SUPERSEDED' WHERE organization_id = $1 AND status = 'ACTIVE'", [org]);
      for (const p of plans) {
        const legs = await legsFor(c, p.path), ids = [...p.done.map((s) => s.container_id), ...p.order];
        const streams = [...new Set([...p.done.map((s) => s.waste_stream), ...p.order.map((id) => info.get(id)!.waste_stream as WasteStream)])];
        const { route_id } = (await c.query(
          `INSERT INTO routes(run_id, organization_id, vehicle_id, waste_streams, total_distance_km, drive_minutes, service_minutes, solver_source, geometry_quality, geometry)
           VALUES ($1,$2,$3,$4::text[]::waste_stream[],$5,$6,$7,$8,$9,$10) RETURNING route_id`,
          [run_id, org, p.vehicle.vehicle_id, streams, p.cost.distance_m / 1000, p.cost.duration_s / 60, ids.length * SERVICE_MINUTES_PER_STOP, solver, legs.every((l) => l.quality === "ROAD") ? "ROAD" : "DEGRADED_GEOMETRY", JSON.stringify(legs)])).rows[0];
        const stop = (values: unknown[]) => c.query("INSERT INTO route_stops(route_id, stop_sequence, container_id, waste_stream, snapshot_fill_pct, snapshot_weight_kg, weight_is_estimated, trigger_reasons, priority, picked_up_at, exception, exception_at, completed_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)", [route_id, ...values]);
        let n = 0;
        for (const s of p.done as any[]) await stop([++n, s.container_id, s.waste_stream, s.snapshot_fill_pct, s.snapshot_weight_kg, s.weight_is_estimated, s.trigger_reasons, s.priority, s.picked_up_at, s.exception, s.exception_at, s.completed_by]);
        for (const id of p.order) { const x = info.get(id)!; await stop([++n, id, x.waste_stream, x.fill_percent, x.weight_kg, x.weight_is_estimated, x.trigger_reasons, x.priority ?? 2, null, null, null, null]); }
      }
      return true;
    });
    if (!saved) return null;
    log("routes_planned", { run_id, solver, reason, routes: plans.length, unassigned: unassigned.length });
    ctx.bus.emit({ type: "routes" });
    return { run_id, solver_source: solver, fallback_reason: reason, routes: await listRoutes(db, "run_id = $1", [run_id]), unassigned };
  }

  private ors(): OrsOptions | null {
    if (!this.ctx.cfg.orsKey) return null;
    const sites = new Map(roadCache().sites.map((s) => [s.id, s]));
    return { key: this.ctx.cfg.orsKey, baseUrl: this.ctx.cfg.orsBaseUrl, locate: (id) => { const s = sites.get(id); if (!s) throw new Error("ORS_UNKNOWN_SITE"); return s; } };
  }
  private async solve(groups: Group[], matrix: Matrix): Promise<{ orders: Map<string, string[]>; solver: SolverSource; reason: string | null }> {
    const ors = this.ors(); let reason: string | null = "NO_ORS_KEY";
    if (ors && groups.length) try {
      const signal = AbortSignal.timeout(this.ctx.cfg.orsTimeoutMs); // one budget for the whole run
      const orders = await Promise.all(groups.map(async (g) => [g.vehicle.vehicle_id, await solveWithOrs(g, ors, signal)] as const));
      return { orders: new Map(orders), solver: "ORS_VROOM", reason: null };
    } catch (e) {
      const err = e as Error; reason = err.name === "TimeoutError" ? "ORS_TIMEOUT" : err.message.startsWith("ORS_") ? err.message : "ORS_UNREACHABLE";
      log("ors_fallback", { reason });
    }
    return { solver: "CACHED_2OPT", reason, orders: new Map(groups.map((g) => [g.vehicle.vehicle_id, twoOpt(matrix, g.vehicle.start_id, g.vehicle.depot_id, g.jobs.map((j) => j.container_id))])) };
  }
  /** Write-through: saves road shapes that are not cached yet. A failure only leaves the leg marked as degraded. */
  private async fillGeometry(paths: string[][]) {
    const ors = this.ors()!, signal = AbortSignal.timeout(this.ctx.cfg.orsTimeoutMs);
    for (const path of paths) for (const leg of (await legsFor(this.ctx.db, path)).filter((l) => !l.polyline)) {
      try { const r = await fetchLeg(leg.from, leg.to, ors, signal); await this.ctx.db.query("INSERT INTO route_polylines VALUES ($1,$2,$3,'OpenRouteService',now()) ON CONFLICT DO NOTHING", [leg.from, leg.to, r.polyline]); }
      catch { return; }
    }
  }
}

export async function comparison(ctx: Ctx, dieselOverride?: number): Promise<Comparison> {
  const { db } = ctx, matrix = await loadMatrix(db);
  const s = (await db.query("SELECT diesel_price_jod_per_l, driver_hourly_jod, planning_horizon_hours FROM app_settings")).rows[0];
  const settings = { ...s, diesel_price_jod_per_l: dieselOverride ?? s.diesel_price_jod_per_l };
  const vehicles = await listVehicles(db), byVehicle = new Map(vehicles.map((v) => [v.vehicle_id, v]));
  const bins = (await db.query("SELECT c.container_id, c.waste_stream, s.collection_required FROM containers c JOIN container_status s USING (container_id) ORDER BY 1")).rows;
  // The baseline ignores fill level, load on board and availability: every bin, every run.
  const base = partition(bins.map((b) => ({ ...b, volume_l: 0, weight_kg: 0, priority: 2 as const })), vehicles.map((v) => ({ ...toFleet(v, v.depot_id), load: [], is_available: true, has_driver: true })));
  const plan = (v: Vehicle, ids: string[]) => { const c = tourCost(matrix, [v.depot_id, ...ids, v.depot_id]); return { distance_km: c.distance_m / 1000, drive_minutes: c.duration_s / 60, stops: ids.length, fuel_l_per_100km: v.fuel_l_per_100km, idle_pto_l_per_stop: v.idle_pto_l_per_stop }; };
  const fixed = base.groups.map((g) => { const v = byVehicle.get(g.vehicle.vehicle_id)!, ids = g.jobs.map((j) => j.container_id).sort(); return { v, ids, plan: plan(v, ids) }; });
  const baseline = planTotals(fixed.map((f) => f.plan));
  const last = (await db.query("SELECT run_id FROM routes WHERE status <> 'SUPERSEDED' ORDER BY (status = 'ACTIVE') DESC, computed_at DESC, route_id DESC LIMIT 1")).rows[0];
  const routes = last ? await listRoutes(db, "run_id = $1 AND status <> 'SUPERSEDED'", [last.run_id]) : [];
  const optimized = routes.length ? planTotals(routes.map((r) => ({ distance_km: r.total_distance_km, drive_minutes: r.drive_minutes, stops: r.stops.length, fuel_l_per_100km: byVehicle.get(r.vehicle_id)!.fuel_l_per_100km, idle_pto_l_per_stop: byVehicle.get(r.vehicle_id)!.idle_pto_l_per_stop }))) : null;
  const routed = new Set(routes.flatMap((r) => r.stops.map((x) => x.container_id)));
  return {
    contract_version: CONTRACT_VERSION, label: "Modeled Amman Road-Network Estimate", run_id: last?.run_id ?? null, solver_source: routes[0]?.solver_source ?? null, computed_at: routes[0]?.computed_at ?? null,
    baseline: { ...baseline, label: "Static Fixed Schedule (Modeled Baseline)", routes: await Promise.all(fixed.map(async (f) => ({ vehicle_id: f.v.vehicle_id, container_ids: f.ids, distance_km: f.plan.distance_km, geometry: await legsFor(db, [f.v.depot_id, ...f.ids, f.v.depot_id]) }))) },
    optimized: optimized && { ...optimized, label: "WAFFIRHA Dynamic Plan (Modeled Estimate)" },
    baseline_best_order_km: fixed.reduce((a, f) => a + tourCost(matrix, [f.v.depot_id, ...twoOpt(matrix, f.v.depot_id, f.v.depot_id, f.ids), f.v.depot_id]).distance_m, 0) / 1000,
    unserved_container_ids: bins.filter((b) => b.collection_required && !routed.has(b.container_id)).map((b) => b.container_id),
    savings: optimized && savings(baseline, optimized, settings.diesel_price_jod_per_l, settings.driver_hourly_jod), settings,
    assumptions: ["Free-flow road times without traffic", `${SERVICE_MINUTES_PER_STOP} minutes per stop`, "Fuel use per vehicle class from docs/05", "2.68 kg CO2e per litre of diesel", "One full round of each plan"],
  };
}

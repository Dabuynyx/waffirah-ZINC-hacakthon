import { existsSync } from "node:fs";
import { join } from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { z } from "zod";
import { CONTRACT_VERSION, PICKUP_EXCEPTIONS, type Snapshot, WASTE_STREAMS } from "../shared/contract";
import { csrf, loadSession, loginHandlers, me, requireRole } from "./auth/session";
import type { Config } from "./config";
import { listContainers, lockStatus, refreshForecasts, saveStatus, watchdog } from "./containers";
import { type Ctx, HttpError } from "./context";
import { type Db, log, tx } from "./db";
import { Bus } from "./events/bus";
import { sseHandler } from "./events/sse";
import { applyReading } from "./stateMachine/engine";
import { MatrixMissing } from "./routing/core";
import { confirmPickup, reportException, unload } from "./routing/driver";
import { comparison, listRoutes, listVehicles, Router } from "./routing/service";
import { demoReset, simulatorTick } from "./simulator";
import { Replay } from "./simulator/replay";
import { telemetryHandler } from "./telemetry";

function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const r = schema.safeParse(value);
  if (!r.success) throw new HttpError(400, "INVALID_INPUT", "Check the highlighted values", r.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
  return r.data;
}
const idParam = (req: Request) => { const n = Number(req.params.id); if (!Number.isSafeInteger(n) || n < 1) throw new HttpError(400, "INVALID_INPUT", "Stop ID must be a number"); return n; };

export async function createApp(cfg: Config, db: Db, now: () => number = Date.now) {
  const bus = new Bus();
  const ctx: Ctx = { cfg, db, bus, now, needsRoute: () => { if (cfg.background) router.request(); } };
  const router = new Router(ctx), replay = new Replay(ctx), sse = sseHandler(ctx), auth = loginHandlers(ctx), telemetry = telemetryHandler(ctx);
  const app = express();
  app.disable("x-powered-by"); app.set("trust proxy", cfg.trustProxy);
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], connectSrc: ["'self'"], fontSrc: ["'self'"], objectSrc: ["'none'"],
      imgSrc: ["'self'", "data:", "https://*.basemaps.cartocdn.com"], frameAncestors: ["'self'", "https://replit.com", "https://*.replit.com"], upgradeInsecureRequests: cfg.production ? [] : null,
    } },
    frameguard: false, referrerPolicy: { policy: "strict-origin-when-cross-origin" }, strictTransportSecurity: cfg.production,
  }));

  // Telemetry comes first: it uses a device key and a smaller body limit, never the cookie or CSRF check.
  const hits = new Map<string, { n: number; reset: number }>();
  app.post("/api/v1/telemetry", (req, _res, next) => {
    const ip = req.ip ?? "unknown", t = now(); let h = hits.get(ip);
    if (!h || h.reset <= t) { if (hits.size > 5000) hits.clear(); hits.set(ip, (h = { n: 0, reset: t + 60_000 })); }
    if (++h.n > 60) throw new HttpError(429, "RATE_LIMITED", "Too many requests", undefined, Math.ceil((h.reset - t) / 1000));
    next();
  }, express.json({ limit: "16kb" }), async (req, res) => { res.json(await telemetry(req.get("x-device-key"), req.body)); });

  const api = express.Router();
  api.use((_q, res, next) => { res.set("Cache-Control", "no-store"); next(); }, csrf(ctx), express.json({ limit: "100kb" }), loadSession(ctx));
  const admin = requireRole("ADMIN"), driver = requireRole("DRIVER", "ADMIN");
  const body = (req: Request) => req.body ?? {};

  api.post("/auth/session", (req, res) => { req.body = parse(z.object({ actor_id: z.string().min(1).max(32), pin: z.string().min(4).max(128) }), body(req)); return auth.login(req, res); });
  api.post("/auth/logout", auth.logout);
  api.get("/auth/me", (req, res) => { res.json(me(req.session)); });
  api.get("/events", sse.handler);

  api.get("/snapshot", async (req, res) => {
    const s = (await db.query("SELECT * FROM app_settings")).rows[0], own = req.session?.role === "DRIVER" ? req.session.vehicle_id ?? "" : null;
    const scope: [string, unknown[]] = own === null ? ["true", []] : ["vehicle_id = $1", [own]];
    const [containers, alerts, routes, vehicles] = await Promise.all([
      listContainers(db), db.query("SELECT id, container_id, alert_type, severity, data_source, message_en, message_ar, created_at FROM alerts WHERE resolved_at IS NULL ORDER BY severity DESC, created_at DESC LIMIT 100"),
      listRoutes(db, `status = 'ACTIVE' AND ${scope[0]}`, scope[1]), listVehicles(db, scope[0], scope[1])]);
    const out: Snapshot = {
      contract_version: CONTRACT_VERSION, server_time: new Date(now()).toISOString(), role: req.session?.role ?? "VIEWER", replay_mode: s.replay_mode, replay_source: s.replay_mode ? replay.source : null,
      simulator_running: s.simulator_running && cfg.simulatorEnabled, settings: { diesel_price_jod_per_l: s.diesel_price_jod_per_l, driver_hourly_jod: s.driver_hourly_jod, planning_horizon_hours: s.planning_horizon_hours },
      containers, alerts: alerts.rows, routes, vehicles: vehicles.map(({ assigned_driver_id: _hidden, ...v }) => v),
    };
    res.json(out);
  });
  api.get("/containers", async (req, res) => {
    const q = parse(z.object({ waste_stream: z.enum(WASTE_STREAMS).optional(), collection_required: z.enum(["true", "false"]).optional() }), req.query);
    res.json({ containers: await listContainers(db, "($1::text IS NULL OR c.waste_stream::text = $1) AND ($2::boolean IS NULL OR s.collection_required = $2)", [q.waste_stream ?? null, q.collection_required ? q.collection_required === "true" : null]) });
  });
  const one = async (id: string) => { const c = (await listContainers(db, "c.container_id = $1", [id]))[0]; if (!c) throw new HttpError(404, "CONTAINER_NOT_FOUND", "No such container"); return c; };
  api.get("/containers/:id", async (req, res) => {
    const container = await one(req.params.id);
    const readings = (await db.query(`SELECT * FROM (SELECT DISTINCT ON (floor(extract(epoch FROM received_at) / 300)) received_at, fill_percent, weight_kg, data_source FROM telemetry_readings
      WHERE container_id = $1 AND received_at > now() - interval '12 hours' ORDER BY floor(extract(epoch FROM received_at) / 300) DESC, received_at DESC LIMIT 144) x ORDER BY received_at`, [container.container_id])).rows;
    res.json({ container, readings });
  });
  const owned = async (req: Request, id: string, c: Parameters<typeof lockStatus>[0]) => {
    const row = await lockStatus(c, id);
    if (!row) throw new HttpError(404, "CONTAINER_NOT_FOUND", "No such container");
    if (row.organization_id !== req.session!.organization_id) throw new HttpError(403, "NOT_YOUR_ORGANIZATION", "This container belongs to another organization");
    return row;
  };
  api.patch("/containers/:id", admin, async (req, res) => {
    const b = parse(z.strictObject({ waste_stream: z.enum(WASTE_STREAMS).optional(), fill_threshold_pct: z.number().positive().max(100).optional(), weight_threshold_kg: z.number().positive().optional(), clear_follow_up: z.literal(true).optional() }).refine((v) => Object.keys(v).length > 0, "Nothing to change"), body(req));
    const id = String(req.params.id);
    const out = await tx(db, async (c) => {
      const row = await owned(req, id, c);
      if ((b.weight_threshold_kg ?? 0) > row.max_weight_kg) throw new HttpError(422, "THRESHOLD_TOO_HIGH", `The weight threshold cannot be above ${row.max_weight_kg} kg`);
      if (b.waste_stream && b.waste_stream !== row.waste_stream) {
        if ((await c.query("SELECT 1 FROM route_stops JOIN routes USING (route_id) WHERE status='ACTIVE' AND container_id=$1 AND picked_up_at IS NULL AND exception IS NULL", [id])).rowCount) throw new HttpError(422, "CONTAINER_ON_ROUTE", "A driver is on the way to this container. Change its stream after collection.");
        await c.query("INSERT INTO waste_stream_audit_log(container_id, old_stream, new_stream, changed_by) VALUES ($1,$2,$3,$4)", [id, row.waste_stream, b.waste_stream, req.session!.actor_id]);
      }
      await c.query("UPDATE containers SET waste_stream = COALESCE($2, waste_stream), fill_threshold_pct = COALESCE($3, fill_threshold_pct), weight_threshold_kg = COALESCE($4, weight_threshold_kg) WHERE container_id = $1", [id, b.waste_stream ?? null, b.fill_threshold_pct ?? null, b.weight_threshold_kg ?? null]);
      const fresh = await lockStatus(c, id), s = fresh.engine_state;
      const fill_latch = s.fill === null ? s.fill_latch : s.fill >= fresh.fill_threshold_pct || (s.fill_latch && s.fill > fresh.fill_threshold_pct - 7);
      const weight_latch = s.weight === null ? s.weight_latch : s.weight >= fresh.weight_threshold_kg || (s.weight_latch && s.weight > fresh.weight_threshold_kg * 0.9);
      return saveStatus(ctx, c, fresh, { ...s, fill_latch, weight_latch }, b.clear_follow_up ? { followUp: null } : {});
    });
    out.announce(); if (b.clear_follow_up) ctx.needsRoute();
    res.json(await one(id));
  });

  api.post("/routes/optimize", admin, async (req, res) => {
    const b = parse(z.strictObject({ assignments: z.array(z.object({ vehicle_id: z.string().max(64), container_ids: z.array(z.string().max(64)).min(1).max(50) })).min(1).max(20).optional() }), body(req));
    res.json(await router.optimize(req.session!.organization_id, b.assignments));
  });
  api.get("/routes/comparison", async (req, res) => {
    const q = parse(z.object({ diesel_price_jod_per_l: z.coerce.number().min(0.1).max(5).optional() }), req.query);
    res.json(await comparison(ctx, q.diesel_price_jod_per_l));
  });

  api.post("/driver/stops/:id/confirm", driver, async (req, res) => { await confirmPickup(ctx, req.session!, idParam(req)); res.json({ ok: true }); });
  api.post("/driver/stops/:id/exception", driver, async (req, res) => { const b = parse(z.object({ reason: z.enum(PICKUP_EXCEPTIONS) }), body(req)); await reportException(ctx, req.session!, idParam(req), b.reason); res.json({ ok: true }); });
  api.post("/driver/vehicles/:id/unload", driver, async (req, res) => { await unload(ctx, req.session!, String(req.params.id)); res.json({ ok: true }); });

  const enabled = z.object({ enabled: z.boolean() });
  /** Re-reads the last real packet with new calibration, so the screen changes at once. */
  const recompute = async (c: Parameters<typeof lockStatus>[0], id: string) => {
    const row = await lockStatus(c, id);
    const last = (await c.query("SELECT * FROM telemetry_readings WHERE container_id=$1 AND data_source <> 'SIMULATED' ORDER BY received_at DESC LIMIT 1", [id])).rows[0];
    if (!last) return saveStatus(ctx, c, row, row.engine_state);
    const clean = { ...row.engine_state, fill: null, weight: null, fill_latch: false, weight_latch: false, overflow_count: 0, overflow_latch: false, suspect: null, pinned: null, conflict: null, invalid_count: 0 };
    const { state } = applyReading(clean, { kind: "SENSOR", at: last.received_at.getTime(), distance_mm: last.raw_distance_mm, weight_kg: last.weight_kg, tof_ok: !last.quality_flags.includes("TOF_FAULT"), cell_ok: last.weight_kg !== null }, row);
    return saveStatus(ctx, c, row, state);
  };
  api.post("/admin/calibration/:containerId", admin, async (req, res) => {
    const b = parse(z.object({ empty_mm: z.number().int().min(1).max(4000), full_mm: z.number().int().min(0).max(4000) }), body(req)), id = String(req.params.containerId);
    if (b.empty_mm <= b.full_mm) throw new HttpError(422, "INVALID_CALIBRATION", "The empty distance must be larger than the full distance");
    const out = await tx(db, async (c) => { await owned(req, id, c); await c.query("UPDATE containers SET empty_mm=$2, full_mm=$3 WHERE container_id=$1", [id, b.empty_mm, b.full_mm]); return recompute(c, id); });
    out.announce(); res.json({ ok: true });
  });
  api.post("/admin/tare/:containerId", admin, async (req, res) => {
    const id = String(req.params.containerId);
    const out = await tx(db, async (c) => {
      const row = await owned(req, id, c);
      if (!row.is_hardware_bound) throw new HttpError(422, "NOT_HARDWARE", "Only a physical container can be tared");
      const last = (await c.query("SELECT weight_kg, quality_flags FROM telemetry_readings WHERE container_id=$1 AND data_source='HARDWARE_LIVE' AND received_at > $2 ORDER BY received_at DESC LIMIT 1", [id, new Date(now() - 30_000)])).rows[0];
      if (last?.weight_kg == null) throw new HttpError(422, "NO_LIVE_WEIGHT", "Tare needs a live weight from the last 30 seconds");
      await c.query("UPDATE containers SET tare_offset_kg=$2 WHERE container_id=$1", [id, last.weight_kg]);
      return recompute(c, id);
    });
    out.announce(); res.json({ ok: true });
  });
  api.post("/admin/replay-mode", admin, async (req, res) => { await replay.set(parse(enabled, body(req)).enabled); res.json({ ok: true }); });
  api.post("/admin/simulator", admin, async (req, res) => {
    const b = parse(enabled, body(req));
    if (b.enabled && !cfg.simulatorEnabled) throw new HttpError(422, "SIMULATOR_DISABLED", "The simulator is switched off by SIMULATOR_ENABLED");
    await db.query("UPDATE app_settings SET simulator_running=$1", [b.enabled]); bus.emit({ type: "settings" }); res.json({ ok: true });
  });
  api.post("/admin/demo-reset", admin, async (req, res) => { await demoReset(ctx); await refreshForecasts(ctx); await router.optimize(req.session!.organization_id); res.json({ ok: true }); });
  api.post("/admin/settings", admin, async (req, res) => {
    const b = parse(z.strictObject({ diesel_price_jod_per_l: z.number().min(0.1).max(5).optional(), driver_hourly_jod: z.number().min(0).max(100).optional(), planning_horizon_hours: z.number().min(1).max(48).optional() }).refine((v) => Object.keys(v).length > 0, "Nothing to change"), body(req));
    await db.query("UPDATE app_settings SET diesel_price_jod_per_l=COALESCE($1,diesel_price_jod_per_l), driver_hourly_jod=COALESCE($2,driver_hourly_jod), planning_horizon_hours=COALESCE($3,planning_horizon_hours)", [b.diesel_price_jod_per_l ?? null, b.driver_hourly_jod ?? null, b.planning_horizon_hours ?? null]);
    if (b.planning_horizon_hours) await refreshForecasts(ctx);
    bus.emit({ type: "settings" }); res.json({ ok: true });
  });
  api.use(() => { throw new HttpError(404, "NOT_FOUND", "No such endpoint"); });
  app.use("/api/v1", api);
  app.get("/healthz", async (_req, res) => { await db.query("SELECT 1"); res.json({ ok: true }); });

  const web = join(process.cwd(), "dist/public");
  if (existsSync(web)) {
    app.use("/assets", express.static(join(web, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(web, { index: false }));
    app.get(["/", "/driver"], (_req, res) => { res.set("Cache-Control", "no-cache").sendFile(join(web, "index.html")); });
  }
  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    let e = err;
    if (err instanceof MatrixMissing) e = new HttpError(503, "ROAD_MATRIX_MISSING", err.message);
    else if (err?.type === "entity.too.large") e = new HttpError(413, "BODY_TOO_LARGE", "Request is too large");
    else if (err?.type?.startsWith?.("entity.") || err?.type?.startsWith?.("encoding.") || err?.type?.startsWith?.("charset.")) e = new HttpError(400, "INVALID_JSON", "Request body is not valid JSON");
    else if (!(err instanceof HttpError)) { const status = err?.status >= 400 && err?.status < 500 ? err.status : 500; if (status === 500) log("unhandled_error", { message: err?.message }); e = new HttpError(status, status === 500 ? "INTERNAL" : "BAD_REQUEST", status === 500 ? "Something went wrong" : "Request could not be handled"); }
    if (e.retryAfter) res.set("Retry-After", String(e.retryAfter));
    res.status(e.status).json({ error: { code: e.code, message: e.message, ...(e.details === undefined ? {} : { details: e.details }) } });
  });

  const timers: NodeJS.Timeout[] = [];
  /** Runs a job on an interval and skips a beat if the last one is still going. */
  const every = (ms: number, name: string, fn: () => Promise<unknown>) => { let busy = false; timers.push(setInterval(async () => { if (busy) return; busy = true; try { await fn(); } catch (e) { log("job_failed", { name, message: (e as Error).message }); } finally { busy = false; } }, ms)); };
  async function start() {
    await replay.resume(); await watchdog(ctx); await refreshForecasts(ctx);
    if (!(await db.query("SELECT 1 FROM routes WHERE status='ACTIVE'")).rowCount) router.request();
    let last = now();
    every(10_000, "watchdog", () => watchdog(ctx));
    every(10_000, "simulator", () => { const t = now(), dt = Math.min(t - last, 60_000); last = t; return simulatorTick(ctx, dt); });
    every(60_000, "forecast", () => refreshForecasts(ctx));
    every(3_600_000, "retention", () => db.query("DELETE FROM telemetry_readings WHERE received_at < now() - interval '30 days'"));
  }
  const stop = () => { timers.forEach(clearInterval); replay.close(); router.close(); sse.closeAll(); };
  return { app, ctx, router, replay, sse, start, stop };
}

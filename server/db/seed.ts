import { readFileSync } from "node:fs";
import { join } from "node:path";
import { applyReading, decide, initialState, type EngineConfig } from "../stateMachine/engine";
import { activity } from "../simulator/profiles";
import { ACTORS, BINS, COMPARTMENTS, DEPOT, LOCATION_NOTE, ORG, STREAM_DEFAULTS, VEHICLES } from "./seedData";
import { type Db, type Q, tx } from "./index";

interface RoadCache { source: string; generated_at: string; sites: { id: string; lat: number; lng: number }[]; legs: Record<string, { distance_m: number; duration_s: number; polyline: string }> }
export const roadCache = (): RoadCache => JSON.parse(readFileSync(join(process.cwd(), "data/amman-road-cache.json"), "utf8"));

/** Safe to run on every start. Existing rows, calibration and live state are kept. */
export async function seed(db: Db, deviceKeyHash: string | null) {
  await tx(db, async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(724001)");
    for (const [id, role] of ACTORS) await c.query("INSERT INTO actors VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [id, role, ORG]);
    await c.query("INSERT INTO app_settings(id) VALUES (true) ON CONFLICT DO NOTHING");
    const cache = roadCache(), at = new Map(cache.sites.map((s) => [s.id, s]));
    const fresh: string[] = [];
    for (const [id, en, ar, zone, facility, stream, , , profile, rate] of BINS) {
      const hw = id === "BIN-01", d = STREAM_DEFAULTS[stream], p = at.get(id)!;
      const r = await c.query(
        `INSERT INTO containers VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,0,$15,$16,$17,$18,$19,$20) ON CONFLICT DO NOTHING`,
        [id, ORG, facility, en, ar, zone, p.lat, p.lng, LOCATION_NOTE, stream, hw ? 30 : 240, hw ? 5 : d.max, hw ? 400 : 1100, hw ? 60 : 100, d.fill, hw ? 1.5 : d.weight, d.hygiene, hw, profile, hw ? null : rate]);
      if (r.rowCount) fresh.push(id);
    }
    if (deviceKeyHash) await c.query(
      `INSERT INTO devices(device_id, container_id, active_key_hash) VALUES ('ESP32-BIN01-A','BIN-01',$1)
       ON CONFLICT (device_id) DO UPDATE SET previous_key_hash = devices.active_key_hash, previous_key_expires_at = now() + interval '24 hours', active_key_hash = EXCLUDED.active_key_hash
       WHERE devices.active_key_hash <> EXCLUDED.active_key_hash`, [deviceKeyHash]);
    for (const v of VEHICLES) await c.query(
      `INSERT INTO vehicles VALUES ($1,$2,$3,$4,$5,$6::text[]::waste_stream[],$7,$8,$9,$10,$11,$12,$13,true) ON CONFLICT DO NOTHING`,
      [v.id, ORG, v.en, v.ar, v.cls, v.streams, v.mode, v.vol, v.kg, v.fuel, v.idle, DEPOT, v.driver]);
    for (const k of COMPARTMENTS) await c.query(
      `INSERT INTO vehicle_compartments VALUES ($1,$2,$3,$4,$5,true,'DEMO-ILLUSTRATIVE (no physical inspection)',now()) ON CONFLICT DO NOTHING`, [k.id, k.vehicle, k.stream, k.vol, k.kg]);
    for (const [key, leg] of Object.entries(cache.legs)) {
      const [from, to] = key.split(">");
      await c.query("INSERT INTO road_matrix_cache VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING", [from, to, leg.distance_m, leg.duration_s, cache.source, cache.generated_at]);
      await c.query("INSERT INTO route_polylines VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING", [from, to, leg.polyline, cache.source, cache.generated_at]);
    }
    await storyState(c, fresh);
  });
}

/** Writes the starting story. BIN-01 only gets an empty status row, never a made-up reading. */
export async function storyState(c: Q, ids: string[], now = Date.now()) {
  const HOUR = 3_600_000;
  for (const [id, , , , , , fill, weight, profile, rate, hoursAgo] of BINS.filter((b) => ids.includes(b[0]))) {
    const pickup = now - hoursAgo * HOUR;
    if (id === "BIN-01") {
      await c.query("INSERT INTO container_status(container_id, condition_state, last_pickup_at, engine_state) VALUES ($1,'STALE_TELEMETRY',$2,$3) ON CONFLICT DO NOTHING", [id, new Date(pickup), initialState(pickup)]);
      continue;
    }
    const cfg = (await c.query("SELECT * FROM containers WHERE container_id=$1", [id])).rows[0] as EngineConfig;
    // Six hours of tagged history lets the forecast work from the first minute.
    const rows: [Date, number, number][] = [];
    let f = fill, w = weight;
    const perPoint = weight / Math.max(fill, 1);
    for (let k = 0; k <= 12; k++) {
      const t = now - k * HOUR / 2;
      if (t <= pickup) break;
      rows.push([new Date(t), f, w]);
      const step = (rate * activity(profile, new Date(t))) / 2;
      f = Math.max(0, f - step); w = Math.max(0, w - step * perPoint);
    }
    for (const [t, rf, rw] of rows) await c.query("INSERT INTO telemetry_readings(container_id,data_source,fill_percent,weight_kg,received_at) VALUES ($1,'SIMULATED',$2,$3,$4)", [id, rf, rw, t]);
    const { state } = applyReading(initialState(pickup), { kind: "SIM", at: now, fill, weight }, cfg);
    const d = decide(state, cfg, now);
    await c.query(
      `INSERT INTO container_status(container_id,data_source,fill_percent,weight_kg,condition_state,collection_required,trigger_reasons,priority,confidence,last_reading_at,last_pickup_at,engine_state)
       VALUES ($1,'SIMULATED',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING`,
      [id, fill, weight, d.state, d.collect, d.reasons, d.priority, d.confidence, new Date(now), new Date(pickup), state]);
  }
}

// The only place that writes container_status.
import type { Container } from "../shared/contract";
import type { Ctx } from "./context";
import { type Q, tx } from "./db";
import { forecast, forecastDue, type Sample } from "./forecast/eta";
import { applyReading, decide, type Decision, type EngineState, type Reading } from "./stateMachine/engine";

const COLUMNS = `c.container_id, c.name_en, c.name_ar, c.zone, c.facility_id, c.lat, c.lng, c.location_note, c.waste_stream, c.capacity_liters, c.max_weight_kg,
  c.empty_mm, c.full_mm, c.fill_threshold_pct, c.weight_threshold_kg, c.max_hygiene_hours, c.is_hardware_bound,
  s.data_source, s.fill_percent, s.weight_kg, s.condition_state, s.collection_required, s.trigger_reasons, s.priority, s.confidence, s.follow_up_exception,
  s.last_reading_at, s.last_pickup_at, s.eta_status, s.eta_hours_to_full, s.fill_rate_pct_per_hr, s.weight_rate_kg_per_hr, s.eta_confidence,
  CASE WHEN c.is_hardware_bound THEN COALESCE(d.health_state, 'OFFLINE') END AS health, d.last_rssi_dbm AS rssi_dbm`;
const FROM = "FROM containers c JOIN container_status s USING (container_id) LEFT JOIN devices d USING (container_id)";
export async function listContainers(q: Q, where = "true", args: unknown[] = []): Promise<Container[]> {
  return (await q.query(`SELECT ${COLUMNS} ${FROM} WHERE ${where} ORDER BY c.container_id`, args)).rows;
}
export async function lockStatus(q: Q, id: string) {
  return (await q.query("SELECT c.*, s.engine_state, s.collection_required, s.follow_up_exception, s.data_source, s.eta_status, s.eta_hours_to_full FROM containers c JOIN container_status s USING (container_id) WHERE container_id = $1 FOR UPDATE OF s", [id])).rows[0];
}

const ALERTS: Record<string, { severity: string; en: string; ar: string }> = {
  OVERFLOW: { severity: "CRITICAL", en: "Possible overflow. Collect first.", ar: "احتمال فيضان. يُجمع أولاً." },
  WEIGHT_LIMIT: { severity: "WARNING", en: "Weight limit reached.", ar: "وصل إلى حد الوزن." },
  LENS_ANOMALY: { severity: "WARNING", en: "Sensor may be blocked. Inspect the container.", ar: "قد يكون الحسّاس محجوباً. افحص الحاوية." },
  DEVICE_OFFLINE: { severity: "WARNING", en: "Device offline. The last reading is not live.", ar: "الجهاز غير متصل. آخر قراءة ليست مباشرة." },
  DEVICE_FAILURE: { severity: "CRITICAL", en: "Device may have failed. Maintenance needed.", ar: "قد يكون الجهاز معطلاً. يحتاج إلى صيانة." },
  CONFLICTING_DATA: { severity: "WARNING", en: "Weight dropped without a confirmed pickup.", ar: "انخفض الوزن دون تأكيد جمع." },
  MISSED_PICKUP: { severity: "WARNING", en: "Pickup was missed. Follow-up needed.", ar: "لم يتم الجمع. يحتاج إلى متابعة." },
};
async function syncAlerts(ctx: Ctx, q: Q, id: string, d: Decision, followUp: boolean, source: string | null) {
  const want = new Set<string>();
  if (d.state === "POSSIBLE_OVERFLOW") want.add("OVERFLOW");
  else if (d.reasons.includes("WEIGHT")) want.add("WEIGHT_LIMIT");
  if (d.state === "SENSOR_OBSTRUCTION") want.add("LENS_ANOMALY");
  if (d.state === "SUSPECTED_DEVICE_FAILURE") want.add("DEVICE_FAILURE"); else if (d.health === "OFFLINE") want.add("DEVICE_OFFLINE");
  if (d.state === "CONFLICTING_MEASUREMENTS") want.add("CONFLICTING_DATA");
  if (followUp) want.add("MISSED_PICKUP");
  const closed = await q.query("UPDATE alerts SET resolved_at = now() WHERE container_id = $1 AND resolved_at IS NULL AND NOT alert_type = ANY($2)", [id, [...want]]);
  let changed = !!closed.rowCount;
  for (const t of want) {
    const r = await q.query("INSERT INTO alerts(container_id, alert_type, severity, data_source, message_en, message_ar) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING", [id, t, ALERTS[t].severity, source, ALERTS[t].en, ALERTS[t].ar]);
    changed ||= !!r.rowCount;
  }
  return changed;
}

/** Saves state and returns what to announce after commit. */
export async function saveStatus(ctx: Ctx, q: Q, row: any, state: EngineState, opts: { source?: string | null; followUp?: string | null; now?: number; due?: boolean } = {}) {
  const now = opts.now ?? ctx.now();
  const horizon = (await q.query("SELECT planning_horizon_hours h FROM app_settings")).rows[0].h;
  // Between forecasts, keep the last forecast decision so the trigger does not flicker.
  const due = opts.due ?? (row.eta_status === "OK" && row.engine_state.forecast_due === true && row.eta_hours_to_full <= horizon);
  const d = decide(state, row, now, due);
  const source = opts.source === undefined ? row.data_source : opts.source;
  const followUp = opts.followUp === undefined ? row.follow_up_exception : opts.followUp;
  await q.query(
    `UPDATE container_status SET data_source=$2, fill_percent=$3, weight_kg=$4, condition_state=$5, collection_required=$6, trigger_reasons=$7, priority=$8, confidence=$9,
     follow_up_exception=$10, last_reading_at=$11, last_pickup_at=$12, engine_state=$13, updated_at=now() WHERE container_id=$1`,
    [row.container_id, source, state.fill, state.weight, d.state, d.collect, d.reasons, d.priority, d.confidence, followUp,
      state.last_at === null ? null : new Date(state.last_at), state.last_pickup_at === null ? null : new Date(state.last_pickup_at), { ...state, forecast_due: due }]);
  const alerts = await syncAlerts(ctx, q, row.container_id, d, !!followUp, source);
  return { decision: d, announce: () => {
    ctx.bus.emit({ type: "container", container_id: row.container_id });
    if (alerts) ctx.bus.emit({ type: "alerts" });
    if (d.collect && !row.collection_required && !followUp) ctx.needsRoute();
  } };
}

export async function ingest(ctx: Ctx, q: Q, id: string, reading: Reading, source: string, opts: { store: boolean; seq?: number | null }) {
  const row = await lockStatus(q, id);
  const { state, flags } = applyReading(row.engine_state, reading, row);
  const saved = await saveStatus(ctx, q, row, state, { source, now: reading.at });
  if (opts.store) await storeReading(q, id, reading, source, state, flags, opts.seq ?? null);
  return { ...saved, state };
}
export async function storeReading(q: Q, id: string, r: Reading, source: string, s: EngineState, flags: string[], seq: number | null) {
  const sensor = r.kind === "SENSOR";
  await q.query("INSERT INTO telemetry_readings(container_id,data_source,seq,raw_distance_mm,fill_percent,weight_kg,quality_flags,received_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [id, source, seq, sensor ? r.distance_mm : null, sensor && flags.some((f) => f === "TOF_FAULT" || f === "LENS_COVERED") ? null : s.fill,
      sensor ? r.weight_kg : s.weight, flags, new Date(r.at)]);
}

/** Every 10 s: flips silent hardware to DELAYED, then OFFLINE. */
export async function watchdog(ctx: Ctx) {
  const ids = (await ctx.db.query("SELECT container_id FROM containers WHERE is_hardware_bound")).rows;
  for (const { container_id } of ids) {
    const announce = await tx(ctx.db, async (c) => {
      const row = await lockStatus(c, container_id);
      const before = (await c.query("SELECT condition_state, confidence FROM container_status WHERE container_id=$1", [container_id])).rows[0];
      const health = (await c.query(`UPDATE devices d SET health_state = n.h FROM (SELECT device_id, (CASE WHEN last_seen_at IS NULL OR last_seen_at < $2::timestamptz - interval '90 seconds' THEN 'OFFLINE'
        WHEN last_seen_at < $2::timestamptz - interval '30 seconds' THEN 'DELAYED' ELSE 'ONLINE' END)::device_health h FROM devices WHERE container_id=$1) n WHERE d.device_id = n.device_id AND d.health_state <> n.h RETURNING 1`, [container_id, new Date(ctx.now())])).rowCount;
      const saved = await saveStatus(ctx, c, row, row.engine_state);
      return health || before.condition_state !== saved.decision.state || before.confidence !== saved.decision.confidence || saved.decision.collect !== row.collection_required ? saved.announce : null;
    });
    announce?.();
  }
}

/** Once a minute: refreshes ETA_full. Replayed rows are left out, and minute averages keep the query small. */
export async function refreshForecasts(ctx: Ctx, only?: string) {
  const now = ctx.now();
  const rows = (await ctx.db.query(
    `SELECT t.container_id, floor(extract(epoch FROM t.received_at) / 60) * 60000 AS at, avg(t.fill_percent) AS fill, avg(greatest(t.weight_kg - c.tare_offset_kg, 0)) FILTER (WHERE NOT 'LOADCELL_FAULT' = ANY(t.quality_flags)) AS weight
     FROM telemetry_readings t JOIN containers c USING (container_id) WHERE t.received_at > $1 AND t.data_source <> 'REPLAY_FALLBACK' AND ($2::text IS NULL OR t.container_id = $2) GROUP BY 1, 2 ORDER BY 1, 2`, [new Date(now - 12 * 3_600_000), only ?? null])).rows;
  const samples = new Map<string, Sample[]>();
  for (const r of rows) samples.set(r.container_id, [...(samples.get(r.container_id) ?? []), { at: Number(r.at), fill: r.fill, weight: r.weight }]);
  const horizon = (await ctx.db.query("SELECT planning_horizon_hours h FROM app_settings")).rows[0].h;
  for (const { container_id } of (await ctx.db.query("SELECT container_id FROM containers WHERE $1::text IS NULL OR container_id = $1 ORDER BY 1", [only ?? null])).rows) {
    const announce = await tx(ctx.db, async (c) => {
      const row = await lockStatus(c, container_id), s: EngineState = row.engine_state;
      const stale = row.is_hardware_bound && (row.data_source !== "HARDWARE_LIVE" || s.last_at === null || now - s.last_at > 30_000);
      const e = forecast(samples.get(container_id) ?? [], { now, last_pickup_at: s.last_pickup_at, max_weight_kg: row.max_weight_kg, stale });
      await c.query("UPDATE container_status SET eta_status=$2, eta_hours_to_full=$3, fill_rate_pct_per_hr=$4, weight_rate_kg_per_hr=$5, eta_confidence=$6 WHERE container_id=$1", [container_id, e.status, e.hours, e.fill_rate, e.weight_rate, e.confidence]);
      return (await saveStatus(ctx, c, row, s, { due: forecastDue(e, horizon) })).announce;
    });
    announce();
  }
}

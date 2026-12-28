// Pure 10-state engine. Rules and executable vectors: specs/telemetry-state-machine.md
import type { ConditionState, Confidence, Health, TriggerReason } from "../../shared/contract";

export interface EngineConfig {
  empty_mm: number; full_mm: number; tare_offset_kg: number; fill_threshold_pct: number; weight_threshold_kg: number;
  max_weight_kg: number; max_hygiene_hours: number; is_hardware_bound: boolean;
}
export interface EngineState {
  fill: number | null; weight: number | null; last_at: number | null; last_pickup_at: number | null;
  fill_latch: boolean; weight_latch: boolean; overflow_count: number; overflow_latch: boolean;
  invalid: boolean; invalid_count: number; covered: boolean;
  suspect: { base: number; fill: number; weight: number | null } | null;
  pinned: { base: number; weight: number | null } | null;
  conflict: { fill: number; weight: number } | null;
}
export type Reading =
  | { kind: "SENSOR"; at: number; distance_mm: number | null; weight_kg: number | null; tof_ok: boolean; cell_ok: boolean }
  | { kind: "SIM"; at: number; fill: number; weight: number };
export interface Decision {
  state: ConditionState; collect: boolean; reasons: TriggerReason[]; priority: 1 | 2 | 3 | null; confidence: Confidence; health: Health | null;
}

export const initialState = (last_pickup_at: number | null = null): EngineState => ({
  fill: null, weight: null, last_at: null, last_pickup_at, fill_latch: false, weight_latch: false, overflow_count: 0, overflow_latch: false,
  invalid: false, invalid_count: 0, covered: false, suspect: null, pinned: null, conflict: null,
});

const PICKUP_GRACE_MS = 10 * 60_000;
export function fillPercent(distance: number, cfg: Pick<EngineConfig, "empty_mm" | "full_mm">): number {
  return Math.min(100, Math.max(0, ((cfg.empty_mm - distance) / (cfg.empty_mm - cfg.full_mm)) * 100));
}

export function applyReading(prev: EngineState, r: Reading, cfg: EngineConfig): { state: EngineState; flags: string[] } {
  const s: EngineState = { ...prev };
  const flags: string[] = [];
  let fill: number | null = null, weight: number | null = null;

  if (r.kind === "SIM") { fill = r.fill; weight = r.weight; s.invalid = false; s.covered = false; }
  else {
    const tofOk = r.tof_ok && r.distance_mm !== null && Number.isFinite(r.distance_mm) && r.distance_mm <= 2000;
    s.covered = tofOk && r.distance_mm! < 25;
    if (!tofOk) flags.push("TOF_FAULT");
    else if (s.covered) flags.push("LENS_COVERED");
    else fill = fillPercent(r.distance_mm!, cfg);

    const net = r.weight_kg === null ? NaN : r.weight_kg - cfg.tare_offset_kg;
    const cellOk = r.cell_ok && Number.isFinite(net) && net >= -0.2 && net <= 6;
    if (!cellOk) flags.push("LOADCELL_FAULT");
    else { if (net < 0) flags.push("DRIFT_CLAMPED"); if (net > 5) flags.push("OVERLOAD_WARNING"); weight = Math.max(0, net); }
    s.invalid = !tofOk || !cellOk;
  }
  s.invalid_count = s.invalid ? prev.invalid_count + 1 : 0;

  const weightMoved = weight !== null && prev.weight !== null && Math.abs(weight - prev.weight) >= 0.02;
  if (r.kind === "SENSOR" && fill !== null) {
    if (s.pinned && ((weight !== null && s.pinned.weight !== null && Math.abs(weight - s.pinned.weight) >= 0.02) || fill <= s.pinned.base + 25)) s.pinned = null;
    if (s.suspect) {
      if (!weightMoved && Math.abs(fill - s.suspect.fill) <= 5) s.pinned = { base: s.suspect.base, weight: s.suspect.weight };
      s.suspect = null;
    } else if (!s.pinned && prev.fill !== null && prev.last_at !== null && weight !== null && !weightMoved && fill - prev.fill > 50 && r.at - prev.last_at <= 5000) {
      s.suspect = { base: prev.fill, fill, weight };
    }
  }

  if (r.kind === "SENSOR" && weight !== null && prev.weight !== null) {
    const recentPickup = s.last_pickup_at !== null && r.at - s.last_pickup_at < PICKUP_GRACE_MS;
    const newFill = fill ?? prev.fill;
    if (!s.conflict && !recentPickup && prev.weight >= 0.5 && weight < prev.weight * 0.5 && prev.fill !== null && newFill !== null && prev.fill - newFill < 10)
      s.conflict = { fill: prev.fill, weight: prev.weight };
  }
  if (s.conflict && ((fill !== null && s.conflict.fill - fill >= 10) || (weight !== null && weight >= s.conflict.weight * 0.8))) s.conflict = null;

  if (fill !== null) {
    s.fill = fill;
    if (fill >= cfg.fill_threshold_pct) s.fill_latch = true;
    else if (fill <= cfg.fill_threshold_pct - 7) s.fill_latch = false;
    s.overflow_count = fill >= 95 ? prev.overflow_count + 1 : 0;
  }
  if (weight !== null) {
    s.weight = weight;
    if (weight >= cfg.weight_threshold_kg) s.weight_latch = true;
    else if (weight <= cfg.weight_threshold_kg * 0.9) s.weight_latch = false;
  }
  if (s.overflow_count >= 3 || (s.weight ?? 0) >= cfg.max_weight_kg) s.overflow_latch = true;
  else if ((s.fill ?? 0) < 90 && (s.weight ?? 0) < cfg.max_weight_kg * 0.95) s.overflow_latch = false;
  s.last_at = r.at;
  return { state: s, flags };
}

// A pickup starts a new cycle. Hardware readings and latches are left alone: the sensor reports the emptied bin itself.
export const applyPickup = (s: EngineState, at: number): EngineState => ({ ...s, last_pickup_at: at, conflict: null });

export function decide(s: EngineState, cfg: EngineConfig, now: number, forecastDue = false): Decision {
  const age = s.last_at === null ? Infinity : (now - s.last_at) / 1000;
  const health: Health | null = !cfg.is_hardware_bound ? null : age <= 30 ? "ONLINE" : age <= 90 ? "DELAYED" : "OFFLINE";
  const obstructed = s.covered || s.pinned !== null;
  const overflow = s.overflow_latch && !(obstructed && !((s.weight ?? 0) >= cfg.max_weight_kg * 0.95));

  const reasons: TriggerReason[] = [];
  if (s.fill_latch && !obstructed && !s.suspect) reasons.push("VOLUME");
  if (s.weight_latch) reasons.push("WEIGHT");
  if (forecastDue && !obstructed) reasons.push("FORECAST");
  if (s.last_pickup_at !== null && now - s.last_pickup_at >= cfg.max_hygiene_hours * 3_600_000) reasons.push("HYGIENE");
  const collect = reasons.length > 0;

  const state: ConditionState =
    (health !== null && s.last_at !== null && age > 300) || s.invalid_count > 5 ? "SUSPECTED_DEVICE_FAILURE"
    : health !== null && health !== "ONLINE" ? "STALE_TELEMETRY"
    : s.invalid ? "INVALID_READING"
    : obstructed ? "SENSOR_OBSTRUCTION"
    : overflow ? "POSSIBLE_OVERFLOW"
    : s.conflict ? "CONFLICTING_MEASUREMENTS"
    : s.weight_latch ? "HIGH_WEIGHT"
    : reasons.includes("VOLUME") ? "HIGH_FILL"
    : collect ? "COLLECTION_REQUIRED" : "NORMAL";

  const priority = !collect ? null
    : overflow || reasons.includes("WEIGHT") || (reasons.includes("VOLUME") && (s.fill ?? 0) >= 90) ? 1
    : reasons.includes("VOLUME") || reasons.includes("HYGIENE") ? 2 : 3;
  const confidence: Confidence = s.last_at === null || s.invalid || (health !== null && health !== "ONLINE") ? "LOW"
    : obstructed || s.conflict || s.suspect ? "MEDIUM" : "HIGH";
  return { state, collect, reasons, priority, confidence, health };
}

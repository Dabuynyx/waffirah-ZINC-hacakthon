import type { ConditionState, Container, WasteStream } from "../../../shared/contract";
export type Provenance = "LIVE" | "SIMULATED" | "REPLAY" | "DELAYED" | "OFFLINE";
export const ageSeconds = (iso: string | null, now: number) => (iso === null ? null : Math.max(0, Math.round((now - Date.parse(iso)) / 1000)));
/** Works out age on the client too, so a lost connection can never leave BIN-01 looking live. */
export function provenance(c: Pick<Container, "data_source" | "is_hardware_bound" | "health" | "last_reading_at">, now: number): Provenance {
  if (c.data_source === "REPLAY_FALLBACK") return "REPLAY";
  if (c.data_source === "SIMULATED") return "SIMULATED";
  const age = ageSeconds(c.last_reading_at, now);
  if (c.data_source !== "HARDWARE_LIVE" || age === null || age > 90 || c.health === "OFFLINE") return "OFFLINE";
  return age > 30 || c.health === "DELAYED" ? "DELAYED" : "LIVE";
}
export const STREAM: Record<WasteStream, { color: string; letter: string }> = {
  ORGANIC: { color: "#0a8f6d", letter: "O" }, CARDBOARD: { color: "#c2620c", letter: "C" }, PLASTIC_METAL: { color: "#257de0", letter: "P" }, GENERAL: { color: "#8b2f8b", letter: "G" },
};
const PROBLEM: ConditionState[] = ["POSSIBLE_OVERFLOW", "SENSOR_OBSTRUCTION", "INVALID_READING", "STALE_TELEMETRY", "SUSPECTED_DEVICE_FAILURE", "CONFLICTING_MEASUREMENTS"];
export const needsAttention = (c: Container) => PROBLEM.includes(c.condition_state) || c.follow_up_exception !== null;
/** Decodes a precision-5 encoded polyline. */
export function decodePolyline(s: string): [number, number][] {
  const out: [number, number][] = []; let i = 0, lat = 0, lng = 0;
  const next = () => { let r = 0, shift = 0, b: number; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << shift; shift += 5; } while (b >= 32 && i <= s.length); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { lat += next(); lng += next(); out.push([lat / 1e5, lng / 1e5]); }
  return out;
}
export const fmt = (n: number | null | undefined, digits = 0) => (n === null || n === undefined ? "–" : n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }));
export function duration(seconds: number, t: (k: "s" | "min" | "h") => string) {
  return seconds < 90 ? `${seconds} ${t("s")}` : seconds < 5400 ? `${Math.round(seconds / 60)} ${t("min")}` : `${Math.round(seconds / 3600)} ${t("h")}`;
}

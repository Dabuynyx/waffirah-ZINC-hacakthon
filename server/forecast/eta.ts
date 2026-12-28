// Explainable time-to-full: weighted least squares over readings since the last pickup. No AI model.
import type { Confidence, EtaStatus } from "../../shared/contract";
export interface Sample { at: number; fill: number | null; weight: number | null }
export interface Eta {
  status: EtaStatus; hours: number | null; fill_rate: number | null; weight_rate: number | null; confidence: Confidence | null; r2: number;
}
const HOUR = 3_600_000;

function slope(points: { x: number; y: number }[]) {
  const latest = points[points.length - 1].x;
  let W = 0, X = 0, Y = 0;
  const w = points.map((p) => 0.5 ** ((latest - p.x) / 3)); // weight halves every 3 hours
  points.forEach((p, i) => { W += w[i]; X += w[i] * p.x; Y += w[i] * p.y; });
  X /= W; Y /= W;
  let sxx = 0, sxy = 0, syy = 0;
  points.forEach((p, i) => { sxx += w[i] * (p.x - X) ** 2; sxy += w[i] * (p.x - X) * (p.y - Y); syy += w[i] * (p.y - Y) ** 2; });
  return { rate: sxx ? sxy / sxx : 0, r2: sxx && syy ? (sxy * sxy) / (sxx * syy) : 0 };
}

export function forecast(samples: Sample[], opts: { now: number; last_pickup_at: number | null; max_weight_kg: number; stale: boolean }): Eta {
  const none = (status: EtaStatus): Eta => ({ status, hours: null, fill_rate: null, weight_rate: null, confidence: null, r2: 0 });
  if (opts.stale) return none("STALE_DATA");
  let s = samples.filter((p) => p.at <= opts.now && (opts.last_pickup_at === null || p.at > opts.last_pickup_at)).sort((a, b) => a.at - b.at);
  // A drop of 20 points means the bin was emptied, even if nobody confirmed it.
  for (let i = s.length - 1; i > 0; i--) if (s[i - 1].fill !== null && s[i].fill !== null && s[i - 1].fill! - s[i].fill! >= 20) { s = s.slice(i); break; }
  const fills = s.filter((p) => p.fill !== null).map((p) => ({ x: p.at / HOUR, y: p.fill! }));
  const weights = s.filter((p) => p.weight !== null).map((p) => ({ x: p.at / HOUR, y: p.weight! }));
  // Four samples are the minimum. They must also span 30 minutes, or a single dropped box would look like a trend.
  if (fills.length < 4 || fills[fills.length - 1].x - fills[0].x < 0.5) return none("INSUFFICIENT_DATA");
  const f = slope(fills), w = weights.length >= 4 ? slope(weights) : { rate: 0, r2: 0 };
  const byFill = f.rate > 0.05 ? (100 - fills[fills.length - 1].y) / f.rate : Infinity;
  const byWeight = w.rate > 0.005 && weights.length ? (opts.max_weight_kg - weights[weights.length - 1].y) / w.rate : Infinity;
  const hours = Math.max(0, Math.min(byFill, byWeight));
  const r2 = byWeight < byFill ? w.r2 : f.r2;
  const base = { fill_rate: f.rate, weight_rate: weights.length >= 4 ? w.rate : null, r2 };
  if (!Number.isFinite(hours)) return { ...base, status: "STABLE", hours: null, confidence: null };
  return { ...base, status: "OK", hours, confidence: r2 >= 0.9 && fills.length >= 8 ? "HIGH" : r2 >= 0.8 ? "MEDIUM" : "LOW" };
}
// A single step reaches R2 of at most 0.75 with equal weights, so 0.8 keeps one dropped box from sending a truck.
export const forecastDue = (e: Eta, horizonHours: number) => e.status === "OK" && e.r2 >= 0.8 && e.hours! <= horizonHours;

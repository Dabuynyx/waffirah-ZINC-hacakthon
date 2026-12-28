// Pure routing logic shared by both solvers. Spec: specs/routing-cvrp-fallback.md
import type { Compartment, WasteStream } from "../../shared/contract";

export interface Job { container_id: string; waste_stream: WasteStream; volume_l: number; weight_kg: number; priority: 1 | 2 | 3 }
export type LoadItem = Pick<Job, "waste_stream" | "volume_l" | "weight_kg">;
export interface Fleet {
  vehicle_id: string; supported_streams: WasteStream[]; compartment_mode: "SINGLE_STREAM" | "MULTI_COMPARTMENT_VERIFIED";
  max_volume_liters: number; max_weight_kg: number; depot_id: string; is_available: boolean; has_driver: boolean;
  compartments: Compartment[]; load: LoadItem[]; start_id: string;
}
export interface Violation { code: string; message: string; container_id?: string; compartment_id?: string }
export interface Group { vehicle: Fleet; jobs: Job[] }
export type Unassigned = { container_id: string; reason: "NO_COMPATIBLE_VEHICLE" | "CAPACITY" };
export interface Matrix { get(from: string, to: string): { distance_m: number; duration_s: number } }
export class MatrixMissing extends Error {}

export const DENSITY_KG_PER_L: Record<WasteStream, number> = { ORGANIC: 0.25, CARDBOARD: 0.05, PLASTIC_METAL: 0.035, GENERAL: 0.16 };
export const EPS = 1e-6;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const byId = (a: { container_id: string }, b: { container_id: string }) => (a.container_id < b.container_id ? -1 : a.container_id > b.container_id ? 1 : 0);

export function estimateLoad(c: { waste_stream: WasteStream; capacity_liters: number; fill_percent: number | null; weight_kg: number | null; weight_valid: boolean }) {
  const volume_l = ((c.fill_percent ?? 0) / 100) * c.capacity_liters;
  const measured = c.weight_valid && c.weight_kg !== null;
  return { volume_l, weight_kg: measured ? c.weight_kg! : volume_l * DENSITY_KG_PER_L[c.waste_stream], weight_is_estimated: !measured };
}

export function validateRouteCompatibility(
  v: Pick<Fleet, "compartment_mode" | "supported_streams" | "max_volume_liters" | "max_weight_kg" | "compartments"> & { load?: LoadItem[] },
  jobs: Omit<Job, "priority">[],
): { valid: boolean; violations: Violation[] } {
  const out: Violation[] = [];
  const all: LoadItem[] = [...(v.load ?? []).filter((l) => l.volume_l > EPS || l.weight_kg > EPS), ...jobs];
  for (const j of jobs) if (!v.supported_streams.includes(j.waste_stream))
    out.push({ code: "UNSUPPORTED_STREAM", message: `Vehicle does not accept ${j.waste_stream}`, container_id: j.container_id });
  const streams = [...new Set(all.map((j) => j.waste_stream))];
  if (v.compartment_mode === "SINGLE_STREAM") {
    if (streams.length > 1) out.push({ code: "MIXED_STREAMS_SINGLE_COMPARTMENT", message: `One compartment cannot carry ${streams.join(" and ")}` });
  } else for (const stream of streams) {
    const c = v.compartments.find((x) => x.assigned_waste_stream === stream);
    if (!c || !c.is_physically_separated_verified) {
      out.push({ code: "UNVERIFIED_COMPARTMENT", message: `No verified compartment for ${stream}`, compartment_id: c?.compartment_id });
      continue;
    }
    const mine = all.filter((j) => j.waste_stream === stream);
    if (sum(mine.map((j) => j.volume_l)) > c.max_volume_liters + EPS) out.push({ code: "COMPARTMENT_VOLUME_EXCEEDED", message: `${stream} compartment volume exceeded`, compartment_id: c.compartment_id });
    if (sum(mine.map((j) => j.weight_kg)) > c.max_weight_kg + EPS) out.push({ code: "COMPARTMENT_WEIGHT_EXCEEDED", message: `${stream} compartment weight exceeded`, compartment_id: c.compartment_id });
  }
  if (sum(all.map((j) => j.volume_l)) > v.max_volume_liters + EPS) out.push({ code: "VEHICLE_VOLUME_EXCEEDED", message: "Vehicle volume exceeded" });
  if (sum(all.map((j) => j.weight_kg)) > v.max_weight_kg + EPS) out.push({ code: "VEHICLE_WEIGHT_EXCEEDED", message: "Vehicle weight exceeded" });
  return { valid: out.length === 0, violations: out };
}

/** Streams a vehicle may take this cycle, given its compartments and what is already on board. */
export function eligibleStreams(v: Fleet): WasteStream[] {
  if (!v.is_available || !v.has_driver) return [];
  if (v.compartment_mode === "MULTI_COMPARTMENT_VERIFIED")
    return v.compartments.filter((c) => c.is_physically_separated_verified && v.supported_streams.includes(c.assigned_waste_stream)).map((c) => c.assigned_waste_stream);
  const onBoard = [...new Set(v.load.filter((l) => l.volume_l > EPS || l.weight_kg > EPS).map((l) => l.waste_stream))];
  if (onBoard.length > 1) return [];
  return onBoard.length === 1 ? v.supported_streams.filter((s) => s === onBoard[0]) : v.supported_streams;
}

/** Takes jobs by urgency while the vehicle stays valid. */
function pack(v: Fleet, jobs: Job[]): { taken: Job[]; left: Job[] } {
  const taken: Job[] = [], left: Job[] = [];
  for (const j of [...jobs].sort((a, b) => a.priority - b.priority || byId(a, b)))
    (validateRouteCompatibility(v, [...taken, j]).valid ? taken : left).push(j);
  return { taken, left };
}

export function partition(jobs: Job[], fleet: Fleet[]): { groups: Group[]; unassigned: Unassigned[] } {
  const vehicles = [...fleet].sort((a, b) => (a.vehicle_id < b.vehicle_id ? -1 : 1));
  const groups: Group[] = [], used = new Set<string>();
  let rest = [...jobs];
  const give = (v: Fleet, mine: Job[]) => {
    const { taken } = pack(v, mine);
    if (!taken.length) return;
    used.add(v.vehicle_id); groups.push({ vehicle: v, jobs: taken });
    const ids = new Set(taken.map((j) => j.container_id)); rest = rest.filter((j) => !ids.has(j.container_id));
  };
  for (const v of vehicles.filter((v) => v.compartment_mode === "MULTI_COMPARTMENT_VERIFIED")) {
    const ok = eligibleStreams(v); give(v, rest.filter((j) => ok.includes(j.waste_stream)));
  }
  for (;;) {
    const waiting = [...new Set(rest.map((j) => j.waste_stream))].map((stream) => {
      const mine = rest.filter((j) => j.waste_stream === stream);
      return { stream, mine, urgent: mine.filter((j) => j.priority === 1).length, volume: sum(mine.map((j) => j.volume_l)) };
    }).sort((a, b) => b.urgent - a.urgent || b.volume - a.volume || (a.stream < b.stream ? -1 : 1));
    let progressed = false;
    // A vehicle already loaded with this stream goes first, then the least flexible one.
    for (const { stream, mine } of waiting) {
      const others = waiting.map((w) => w.stream).filter((s) => s !== stream);
      const options = vehicles.filter((v) => !used.has(v.vehicle_id) && eligibleStreams(v).includes(stream))
        .sort((a, b) => eligibleStreams(a).filter((s) => others.includes(s)).length - eligibleStreams(b).filter((s) => others.includes(s)).length || (a.vehicle_id < b.vehicle_id ? -1 : 1));
      const before = rest.length;
      if (options.length) give(options[0], mine);
      if (rest.length < before) progressed = true;
    }
    if (!progressed) break;
  }
  const unassigned = rest.sort(byId).map((j): Unassigned => ({
    container_id: j.container_id,
    reason: vehicles.some((v) => eligibleStreams(v).includes(j.waste_stream) && (groups.find((g) => g.vehicle === v)?.jobs.some((x) => x.waste_stream === j.waste_stream) ?? true)) ? "CAPACITY" : "NO_COMPATIBLE_VEHICLE",
  }));
  return { groups, unassigned };
}

export function tourCost(m: Matrix, path: string[]) {
  let distance_m = 0, duration_s = 0;
  for (let i = 1; i < path.length; i++) { const c = m.get(path[i - 1], path[i]); distance_m += c.distance_m; duration_s += c.duration_s; }
  return { distance_m, duration_s };
}

/** Nearest neighbour, then 2-opt with full tour cost because road distances differ by direction. */
export function twoOpt(m: Matrix, start: string, end: string, ids: string[]): string[] {
  const left = [...ids].sort(), order: string[] = [];
  let at = start;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (m.get(at, left[i]).distance_m < m.get(at, left[best]).distance_m) best = i;
    at = left.splice(best, 1)[0]; order.push(at);
  }
  const cost = (o: string[]) => tourCost(m, [start, ...o, end]).distance_m;
  let current = order, value = cost(order), improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < current.length - 1; i++) for (let k = i + 1; k < current.length; k++) {
      const next = [...current.slice(0, i), ...current.slice(i, k + 1).reverse(), ...current.slice(k + 1)], c = cost(next);
      if (c < value) { current = next; value = c; improved = true; }
    }
  }
  return current;
}

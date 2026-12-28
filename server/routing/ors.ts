// OpenRouteService VROOM client. The key stays on the server and is never logged.
import type { Group } from "./core";
export interface OrsOptions { key: string; baseUrl: string; locate(id: string): { lat: number; lng: number } }
const deciliters = (l: number) => l * 10, grams = (kg: number) => kg * 1000;
const need = (x: number) => Math.ceil(x - 1e-6), room = (x: number) => Math.max(0, Math.floor(x + 1e-6));

export function vroomRequest(g: Group, locate: OrsOptions["locate"]) {
  const v = g.vehicle, multi = v.compartment_mode === "MULTI_COMPARTMENT_VERIFIED";
  const streams = [...new Set(g.jobs.map((j) => j.waste_stream))];
  const skill = (s: string) => ["ORGANIC", "CARDBOARD", "PLASTIC_METAL", "GENERAL"].indexOf(s) + 1;
  const slots = multi ? v.compartments.filter((c) => c.is_physically_separated_verified && streams.includes(c.assigned_waste_stream)) : [];
  const onBoard = (s?: string) => v.load.filter((l) => !s || l.waste_stream === s).reduce((a, l) => [a[0] + l.volume_l, a[1] + l.weight_kg], [0, 0]);
  const total = onBoard();
  const capacity = [room(deciliters(v.max_volume_liters - total[0])), room(grams(v.max_weight_kg - total[1])),
    ...slots.flatMap((c) => { const l = onBoard(c.assigned_waste_stream); return [room(deciliters(c.max_volume_liters - l[0])), room(grams(c.max_weight_kg - l[1]))]; })];
  const point = (id: string) => { const p = locate(id); return [p.lng, p.lat]; };
  return {
    jobs: g.jobs.map((j, i) => ({
      id: i + 1, location: point(j.container_id), service: 240, skills: [skill(j.waste_stream)], priority: j.priority === 1 ? 100 : j.priority === 2 ? 50 : 10,
      amount: [need(deciliters(j.volume_l)), need(grams(j.weight_kg)), ...slots.flatMap((c) => c.assigned_waste_stream === j.waste_stream ? [need(deciliters(j.volume_l)), need(grams(j.weight_kg))] : [0, 0])],
    })),
    vehicles: [{ id: 1, profile: "driving-car", start: point(v.start_id), end: point(v.depot_id), capacity, skills: streams.map(skill) }],
  };
}

export async function solveWithOrs(g: Group, o: OrsOptions, signal: AbortSignal): Promise<string[]> {
  const res = await fetch(`${o.baseUrl}/optimization`, {
    method: "POST", signal, headers: { "Content-Type": "application/json", Authorization: o.key }, body: JSON.stringify(vroomRequest(g, o.locate)),
  });
  if (!res.ok) throw new Error(`ORS_HTTP_${res.status}`);
  const body: any = await res.json();
  const steps: any[] = body?.routes?.[0]?.steps;
  if (!Array.isArray(steps)) throw new Error("ORS_MALFORMED");
  const order = steps.filter((s) => s.type === "job").map((s) => g.jobs[(s.id ?? s.job) - 1]?.container_id);
  if (order.length !== g.jobs.length || new Set(order).size !== order.length || order.includes(undefined as any)) throw new Error("ORS_INCOMPLETE");
  return order;
}

export async function fetchLeg(from: string, to: string, o: OrsOptions, signal: AbortSignal) {
  const a = o.locate(from), b = o.locate(to);
  const res = await fetch(`${o.baseUrl}/v2/directions/driving-car`, {
    method: "POST", signal, headers: { "Content-Type": "application/json", Authorization: o.key },
    body: JSON.stringify({ coordinates: [[a.lng, a.lat], [b.lng, b.lat]], instructions: false }),
  });
  if (!res.ok) throw new Error(`ORS_HTTP_${res.status}`);
  const r: any = (await res.json())?.routes?.[0];
  if (typeof r?.geometry !== "string") throw new Error("ORS_MALFORMED");
  return { polyline: r.geometry as string, distance_m: Math.round(r.summary?.distance ?? 0), duration_s: Math.round(r.summary?.duration ?? 0) };
}

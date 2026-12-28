import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BINS, COMPARTMENTS, DEPOT, STREAM_DEFAULTS, VEHICLES } from "../server/db/seedData";
import { type Fleet, type Job, partition, tourCost, twoOpt, validateRouteCompatibility } from "../server/routing/core";
import { vroomRequest } from "../server/routing/ors";
const fx = JSON.parse(readFileSync("specs/routing-test-fixtures.json", "utf8")), cache = JSON.parse(readFileSync("data/amman-road-cache.json", "utf8"));
const matrix = { get: (a: string, b: string) => (a === b ? { distance_m: 0, duration_s: 0 } : cache.legs[`${a}>${b}`]) };
const fleet: Fleet[] = VEHICLES.map((v) => ({ vehicle_id: v.id, supported_streams: v.streams as any, compartment_mode: v.mode as any, max_volume_liters: v.vol, max_weight_kg: v.kg, depot_id: DEPOT, start_id: DEPOT, is_available: true, has_driver: true, load: [],
  compartments: COMPARTMENTS.filter((c) => c.vehicle === v.id).map((c) => ({ compartment_id: c.id, assigned_waste_stream: c.stream as any, max_volume_liters: c.vol, max_weight_kg: c.kg, is_physically_separated_verified: true, verified_by: "x", verified_at: "x" })) }));
const job = (id: string): Job => { const b = BINS.find((x) => x[0] === id)!; return { container_id: id, waste_stream: b[5], volume_l: b[6] * 2.4, weight_kg: b[7], priority: b[7] >= STREAM_DEFAULTS[b[5]].weight || b[6] >= 90 ? 1 : 2 }; };
describe("fixtures: solve", () => {
  it.each<any[]>(fx.solve.map((f: any) => [f.id, f.name, f]))("%s %s", (_i: any, _n: any, f: any) => {
    const vs = f.vehicles ? fleet.filter((v) => f.vehicles.includes(v.vehicle_id)) : fleet, r = partition(f.containers.map(job), vs);
    const routes = Object.fromEntries(r.groups.map((g) => { const o = twoOpt(matrix, DEPOT, DEPOT, g.jobs.map((j) => j.container_id)); expect(validateRouteCompatibility(g.vehicle, g.jobs).valid).toBe(true); return [g.vehicle.vehicle_id, [...o].sort()]; }));
    expect(routes).toEqual(f.expect.routes); expect(r.unassigned).toEqual(f.expect.unassigned);
  });
});
describe("fixtures: hard rejection", () => {
  it.each<any[]>(fx.validate.map((f: any) => [f.id, f.name, f]))("%s %s", (_i: any, _n: any, f: any) => { const r = validateRouteCompatibility(f.vehicle, f.jobs); expect(r.valid).toBe(f.expect.valid); expect([...new Set(r.violations.map((v) => v.code))]).toEqual(f.expect.codes); });
});
describe("gate and solver", () => {
  const truck = fleet[1];
  it("locks a loaded single-stream truck to its stream", () => { const v = { ...truck, load: [{ waste_stream: "GENERAL" as const, volume_l: 10, weight_kg: 5 }] }; expect(partition([job("BIN-02")], [v])).toMatchObject({ groups: [], unassigned: [{ container_id: "BIN-02", reason: "NO_COMPATIBLE_VEHICLE" }] }); });
  it("skips vehicles without a driver", () => expect(partition([job("BIN-02")], [{ ...truck, has_driver: false }]).groups).toEqual([]));
  it("reports overflow instead of overloading", () => { const r = partition([job("BIN-02"), job("BIN-05")], [{ ...truck, max_weight_kg: 40 }]); expect(r.groups[0].jobs).toHaveLength(1); expect(r.unassigned[0].reason).toBe("CAPACITY"); });
  it("uses a second truck when one is full", () => { const r = partition([job("BIN-02"), job("BIN-05")], fleet.slice(1).map((v) => ({ ...v, max_weight_kg: 40 }))); expect(r.groups).toHaveLength(2); expect(r.unassigned).toEqual([]); });
  it("never loses a job", () => { for (let m = 0; m < 400; m++) { const ids = BINS.map((b) => b[0]).filter((_, i) => (m * 2654435761 >>> (i % 31)) & 1), r = partition(ids.map(job), fleet); expect([...r.groups.flatMap((g) => g.jobs.map((j) => j.container_id)), ...r.unassigned.map((u) => u.container_id)].sort()).toEqual(ids); } });
  it("is deterministic and within 5% of the true optimum on 6 stops", () => {
    const ids = ["BIN-02", "BIN-05", "BIN-08", "BIN-11", "BIN-17", "BIN-14"], cost = (o: string[]) => tourCost(matrix, [DEPOT, ...o, DEPOT]).distance_m;
    const perms = (a: string[]): string[][] => (a.length ? a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])) : [[]]);
    const best = Math.min(...perms(ids).map(cost)), a = twoOpt(matrix, DEPOT, DEPOT, ids), b = twoOpt(matrix, DEPOT, DEPOT, [...ids].reverse());
    expect(a).toEqual(b); expect(cost(a)).toBeLessThanOrEqual(best * 1.05);
  });
  it("scales small weights without losing them", () => { const r = vroomRequest({ vehicle: fleet[0], jobs: [{ container_id: "BIN-01", waste_stream: "CARDBOARD", volume_l: 0.01, weight_kg: 0.42, priority: 1 }] }, () => ({ lat: 1, lng: 2 })); expect(r.jobs[0].amount).toEqual([1, 420, 1, 420]); expect(r.vehicles[0].capacity).toEqual([30000, 800000, 15000, 400000]); });
});

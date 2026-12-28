import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyReading, decide, initialState } from "../server/stateMachine/engine";
const md = readFileSync("specs/telemetry-state-machine.md", "utf8");
const vectors: any[] = JSON.parse(md.match(/```json\n([\s\S]*?)```/)![1]);
const cfg = { empty_mm: 400, full_mm: 60, tare_offset_kg: 0, fill_threshold_pct: 75, weight_threshold_kg: 1.5, max_weight_kg: 5, max_hygiene_hours: 72, is_hardware_bound: true };
describe("state machine vectors from the spec", () => {
  it("has at least 10", () => expect(vectors.length).toBeGreaterThanOrEqual(10));
  it.each(vectors.map((v) => [v.name, v]))("%s", (_n, v) => {
    const T0 = 1_800_000_000_000; let s = initialState(T0 - 3_600_000), now = T0;
    for (const x of v.steps) {
      now = T0 + x.t * 1000;
      if (x.d !== undefined) s = applyReading(s, { kind: "SENSOR", at: now, distance_mm: x.d, weight_kg: x.w, tof_ok: !x.tof, cell_ok: !x.cell }, cfg).state;
    }
    const d = decide(s, cfg, now), e = v.expect;
    expect(d.state).toBe(e.state);
    if ("collect" in e) expect(d.collect).toBe(e.collect);
    for (const k of ["reasons", "priority", "confidence", "health"] as const) if (k in e) expect(d[k]).toEqual(e[k]);
    if ("fill" in e) expect(s.fill).toBeCloseTo(e.fill, 5);
    if ("weight" in e) expect(s.weight).toBe(e.weight);
  });
  it("reaches all ten states", () => {
    const reached = new Set(vectors.map((v) => v.expect.state)); reached.add("COLLECTION_REQUIRED"); // hygiene case below
    const old = applyReading(initialState(0), { kind: "SENSOR", at: 80 * 3_600_000, distance_mm: 300, weight_kg: 0.2, tof_ok: true, cell_ok: true }, cfg).state;
    expect(decide(old, cfg, 80 * 3_600_000)).toMatchObject({ state: "COLLECTION_REQUIRED", reasons: ["HYGIENE"], priority: 2 });
    expect(reached.size).toBe(10);
  });
});

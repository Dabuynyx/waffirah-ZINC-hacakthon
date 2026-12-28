import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pilot, planTotals, savings } from "../shared/roi";
const base = { containers: 20, runs_per_month: 13, baseline_km: 42, reduction_pct: 100 / 3, skipped_stops: 8, diesel_jod_per_l: 0.9, hours_saved_per_run: 0.8, driver_hourly_jod: 3.5, unit_capex_jod: 55, opex_jod_per_container: 1 };
describe("ROI against the worked example in docs/05 section 5", () => {
  it.each([["van", 16, 0.05, 34.3, 30.9, 47.3, 23.3, 92], ["compactor", 70, 0.35, 163.8, 147.4, 163.8, 6.7, 439]])("%s", (_n, fuel, idle, diesel, cost, net, months, co2) => {
    const r = pilot({ ...base, fuel_l_per_100km: fuel, idle_pto_l_per_stop: idle });
    expect(r.km).toBeCloseTo(182, 6); expect(Math.abs(r.diesel - diesel)).toBeLessThan(0.1); expect(Math.abs(r.fuel - cost)).toBeLessThan(0.1);
    expect(Math.abs(r.net - net)).toBeLessThan(0.1); expect(Math.abs(r.payback_months! - months)).toBeLessThan(0.1); expect(Math.abs(r.co2_kg - co2)).toBeLessThan(0.5);
  });
  it("matches a hand calculation at several diesel prices", () => {
    const b = planTotals([{ distance_km: 42, drive_minutes: 90, stops: 18, fuel_l_per_100km: 70, idle_pto_l_per_stop: 0.35 }]), o = planTotals([{ distance_km: 28, drive_minutes: 60, stops: 10, fuel_l_per_100km: 70, idle_pto_l_per_stop: 0.35 }]);
    for (const price of [0.7, 0.9, 1.05]) { const s = savings(b, o, price, 3.5); expect(s.diesel_saved_l).toBeCloseTo(14 * 0.7 + 8 * 0.35, 9); expect(s.fuel_cost_saved_jod).toBeCloseTo(12.6 * price, 9); expect(s.driver_hours_saved).toBeCloseTo((30 + 32) / 60, 9); expect(s.co2_avoided_kg).toBeCloseTo(12.6 * 2.68, 9); }
  });
  it("shows a loss as a loss", () => { const a = planTotals([{ distance_km: 10, drive_minutes: 10, stops: 1, fuel_l_per_100km: 16, idle_pto_l_per_stop: 0 }]), b = planTotals([{ distance_km: 20, drive_minutes: 20, stops: 1, fuel_l_per_100km: 16, idle_pto_l_per_stop: 0 }]); expect(savings(a, b, 0.9, 3.5).total_saved_jod).toBeLessThan(0); });
  it("recomputes every row of the sensitivity matrix independently", () => {
    const md = readFileSync("specs/roi-sensitivity-matrix.md", "utf8"); let rows = 0;
    md.split("## ").filter((s) => /^(Light|Heavy)/.test(s)).forEach((sec) => { const [l100, idle] = sec.startsWith("Light") ? [16, 0.05] : [70, 0.35];
      for (const line of sec.split("\n").filter((x) => /^\| (?!Case|:)/.test(x))) {
        const c = line.split("|").slice(1, -1).map((x) => x.trim()), [price, unit, cut] = [+c[1], +c[2], parseFloat(c[3]) / 100], f = cut / (1 / 3);
        const km = 42 * 13 * cut, L = km * l100 / 100 + 8 * f * 13 * idle, fuel = L * price, labor = 0.8 * f * 13 * 3.5, net = fuel + labor - 20;
        expect(Math.abs(+c[4] - km)).toBeLessThan(0.35); expect(Math.abs(+c[5] - L)).toBeLessThan(0.35); expect(Math.abs(+c[8] - net)).toBeLessThan(0.35); expect(c[9] === "never" ? net <= 0 : Math.abs(+c[9] - 20 * unit / net) < 0.5 * Math.max(1, 20 * unit / net / 50)).toBe(true); rows++;
      } });
    expect(rows).toBe(22);
  });
});

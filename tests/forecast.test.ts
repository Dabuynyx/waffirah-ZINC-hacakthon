import { describe, expect, it } from "vitest";
import { forecast, forecastDue } from "../server/forecast/eta";
const H = 3_600_000, now = 1_800_000_000_000;
const series = (fills: number[], stepH = 0.5) => fills.map((fill, i) => ({ at: now - (fills.length - 1 - i) * stepH * H, fill, weight: null }));
const opts = { now, last_pickup_at: null, max_weight_kg: 60, stale: false };
describe("ETA_full", () => {
  it("projects a steady rise", () => { const e = forecast(series([40, 45, 50, 55, 60, 65, 70, 75, 80]), opts); expect(e.status).toBe("OK"); expect(e.fill_rate).toBeCloseTo(10, 5); expect(e.hours).toBeCloseTo(2, 5); expect(e.confidence).toBe("HIGH"); expect(forecastDue(e, 6)).toBe(true); });
  it("needs four samples", () => expect(forecast(series([10, 40, 70]), opts).status).toBe("INSUFFICIENT_DATA"));
  it("needs four samples after the last pickup", () => expect(forecast(series([10, 20, 30, 40, 50, 60]), { ...opts, last_pickup_at: now - 1.2 * H }).status).toBe("INSUFFICIENT_DATA"));
  it("resets after an unconfirmed drop", () => { const e = forecast(series([60, 70, 80, 90, 5, 7, 9, 11, 13]), opts); expect(e.fill_rate).toBeCloseTo(4, 5); });
  it("reports flat bins as stable", () => expect(forecast(series([50, 50, 50, 50, 50, 50]), opts)).toMatchObject({ status: "STABLE", hours: null }));
  it("pauses on stale data", () => expect(forecast(series([10, 30, 50, 70, 90]), { ...opts, stale: true })).toMatchObject({ status: "STALE_DATA", hours: null }));
  it("tolerates noise", () => { const e = forecast(series([40, 46, 49, 56, 59, 66, 69, 76, 79]), opts); expect(e.fill_rate!).toBeGreaterThan(9); expect(e.fill_rate!).toBeLessThan(11); });
  it("does not send a truck for one dropped box", () => { for (let k = 1; k < 12; k++) expect(forecastDue(forecast(series(Array.from({ length: 12 }, (_, i) => (i < k ? 5 : 45)), 1 / 15), opts), 6)).toBe(false); });
  it("uses weight when weight fills first", () => { const s = [0, 1, 2, 3, 4].map((i) => ({ at: now - (4 - i) * H, fill: 20 + i, weight: 30 + 5 * i })); expect(forecast(s, opts).hours).toBeCloseTo(2, 5); });
});

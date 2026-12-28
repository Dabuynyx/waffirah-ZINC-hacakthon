// Pure Jordan fuel, labour and CO2 maths from docs/05 section 3. No rounding inside; callers round for display.
import type { PlanTotals, Savings } from "./contract";
export const CO2_KG_PER_L = 2.68;
export const SERVICE_MINUTES_PER_STOP = 4;

export interface VehiclePlan { distance_km: number; drive_minutes: number; stops: number; fuel_l_per_100km: number; idle_pto_l_per_stop: number }

export function planTotals(plans: VehiclePlan[]): PlanTotals {
  const t = { distance_km: 0, minutes: 0, stops: 0, diesel_driving_l: 0, diesel_idle_l: 0, diesel_l: 0 };
  for (const p of plans) {
    t.distance_km += p.distance_km;
    t.minutes += p.drive_minutes + p.stops * SERVICE_MINUTES_PER_STOP;
    t.stops += p.stops;
    t.diesel_driving_l += (p.distance_km * p.fuel_l_per_100km) / 100;
    t.diesel_idle_l += p.stops * p.idle_pto_l_per_stop;
  }
  t.diesel_l = t.diesel_driving_l + t.diesel_idle_l;
  return t;
}

// Savings can be negative. They are shown as they are, never clamped to zero.
export function savings(base: PlanTotals, opt: PlanTotals, dieselJodPerL: number, driverHourlyJod: number): Savings {
  const distance = base.distance_km - opt.distance_km;
  const diesel = base.diesel_l - opt.diesel_l;
  const hours = (base.minutes - opt.minutes) / 60;
  const fuelCost = diesel * dieselJodPerL;
  const labor = hours * driverHourlyJod;
  return {
    distance_saved_km: distance,
    distance_saved_pct: base.distance_km > 0 ? (distance / base.distance_km) * 100 : 0,
    skipped_stops: base.stops - opt.stops,
    diesel_driving_saved_l: base.diesel_driving_l - opt.diesel_driving_l,
    diesel_idle_saved_l: base.diesel_idle_l - opt.diesel_idle_l,
    diesel_saved_l: diesel,
    fuel_cost_saved_jod: fuelCost,
    driver_hours_saved: hours,
    labor_cost_saved_jod: labor,
    total_saved_jod: fuelCost + labor,
    co2_avoided_kg: diesel * CO2_KG_PER_L,
  };
}

export interface PilotInput {
  containers: number; runs_per_month: number; baseline_km: number; reduction_pct: number; skipped_stops: number;
  fuel_l_per_100km: number; idle_pto_l_per_stop: number; diesel_jod_per_l: number; hours_saved_per_run: number;
  driver_hourly_jod: number; unit_capex_jod: number; opex_jod_per_container: number;
}
export function pilot(i: PilotInput) {
  const km = i.baseline_km * (i.reduction_pct / 100) * i.runs_per_month;
  const diesel = (km * i.fuel_l_per_100km) / 100 + i.skipped_stops * i.runs_per_month * i.idle_pto_l_per_stop;
  const fuel = diesel * i.diesel_jod_per_l;
  const labor = i.hours_saved_per_run * i.runs_per_month * i.driver_hourly_jod;
  const net = fuel + labor - i.containers * i.opex_jod_per_container;
  const capex = i.containers * i.unit_capex_jod;
  return { km, diesel, fuel, labor, net, capex, payback_months: net > 0 ? capex / net : null, co2_kg: diesel * CO2_KG_PER_L };
}

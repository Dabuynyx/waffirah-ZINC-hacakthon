import type { PickupException } from "../../shared/contract";
import type { Session } from "../auth/session";
import { lockStatus, saveStatus } from "../containers";
import { type Ctx, HttpError } from "../context";
import { type Q, log, tx } from "../db";
import { afterPickup } from "../simulator";
import { estimateLoad } from "./core";

function mayUse(s: Session, r: { organization_id: string; vehicle_id: string }) {
  if (r.organization_id !== s.organization_id || (s.role === "DRIVER" && r.vehicle_id !== s.vehicle_id)) throw new HttpError(403, "NOT_YOUR_VEHICLE", "This belongs to another vehicle");
}
async function openStop(c: Q, s: Session, id: number) {
  const r = (await c.query("SELECT rs.*, r.vehicle_id, r.status, r.organization_id FROM route_stops rs JOIN routes r USING (route_id) WHERE stop_id = $1 FOR UPDATE", [id])).rows[0];
  if (!r) throw new HttpError(404, "STOP_NOT_FOUND", "No such stop");
  mayUse(s, r);
  if (r.status !== "ACTIVE") throw new HttpError(409, "ROUTE_REPLACED", "The route was updated. Refresh the stop list.");
  if (r.picked_up_at || r.exception) throw new HttpError(409, "ALREADY_DONE", "This stop is already completed");
  return r;
}
export async function confirmPickup(ctx: Ctx, s: Session, id: number) {
  const out = await tx(ctx.db, async (c) => {
    const stop = await openStop(c, s, id), row = await lockStatus(c, stop.container_id);
    const load = estimateLoad({ ...row, fill_percent: row.engine_state.fill, weight_kg: row.engine_state.weight, weight_valid: !row.engine_state.invalid });
    await c.query("UPDATE route_stops SET picked_up_at = $2, completed_by = $3, snapshot_fill_pct = $4, snapshot_weight_kg = $5, weight_is_estimated = $6 WHERE stop_id = $1", [id, new Date(ctx.now()), s.actor_id, row.engine_state.fill, load.weight_kg, load.weight_is_estimated]);
    await c.query("INSERT INTO vehicle_loads VALUES ($1,$2,$3,$4) ON CONFLICT (vehicle_id, waste_stream) DO UPDATE SET volume_liters = vehicle_loads.volume_liters + EXCLUDED.volume_liters, weight_kg = vehicle_loads.weight_kg + EXCLUDED.weight_kg", [stop.vehicle_id, stop.waste_stream, load.volume_l, load.weight_kg]);
    log("pickup_confirmed", { stop: id, container: stop.container_id, vehicle: stop.vehicle_id });
    return afterPickup(ctx, c, stop.container_id);
  });
  out.announce(); ctx.bus.emit({ type: "routes" });
}
export async function reportException(ctx: Ctx, s: Session, id: number, reason: PickupException) {
  const out = await tx(ctx.db, async (c) => {
    const stop = await openStop(c, s, id);
    await c.query("UPDATE route_stops SET exception = $2, exception_at = $3, completed_by = $4 WHERE stop_id = $1", [id, reason, new Date(ctx.now()), s.actor_id]);
    const row = await lockStatus(c, stop.container_id);
    log("pickup_missed", { stop: id, container: stop.container_id, reason });
    return saveStatus(ctx, c, row, row.engine_state, { followUp: reason });
  });
  out.announce(); ctx.bus.emit({ type: "routes" });
}
export async function unload(ctx: Ctx, s: Session, vehicleId: string) {
  await tx(ctx.db, async (c) => {
    const v = (await c.query("SELECT * FROM vehicles WHERE vehicle_id = $1", [vehicleId])).rows[0];
    if (!v) throw new HttpError(404, "VEHICLE_NOT_FOUND", "No such vehicle");
    mayUse(s, v);
    const route = (await c.query("SELECT route_id FROM routes WHERE vehicle_id = $1 AND status = 'ACTIVE' FOR UPDATE", [vehicleId])).rows[0];
    const t = (await c.query("WITH gone AS (DELETE FROM vehicle_loads WHERE vehicle_id = $1 RETURNING *) SELECT COALESCE(sum(volume_liters),0) v, COALESCE(sum(weight_kg),0) w FROM gone", [vehicleId])).rows[0];
    if (t.v <= 0 && t.w <= 0) throw new HttpError(409, "NOTHING_ON_BOARD", "There is no load to record");
    await c.query("INSERT INTO unload_events(vehicle_id, depot_id, volume_liters, weight_kg, unloaded_by, unloaded_at) VALUES ($1,$2,$3,$4,$5,$6)", [vehicleId, v.depot_id, t.v, t.w, s.actor_id, new Date(ctx.now())]);
    if (route) await c.query("UPDATE routes SET status = 'COMPLETED' WHERE route_id = $1 AND NOT EXISTS (SELECT 1 FROM route_stops WHERE route_id = $1 AND picked_up_at IS NULL AND exception IS NULL)", [route.route_id]);
    log("unloaded", { vehicle: vehicleId });
  });
  ctx.bus.emit({ type: "routes" });
  ctx.needsRoute(); // an empty truck may be able to take a waiting stream
}

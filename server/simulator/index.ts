import { ingest, lockStatus, saveStatus } from "../containers";
import type { Ctx } from "../context";
import { log, tx } from "../db";
import { storyState } from "../db/seed";
import { applyPickup, applyReading, type EngineState, initialState } from "../stateMachine/engine";
import { activity, type Profile } from "./profiles";

const STORE_EVERY_MS = 5 * 60_000;
/** One simulated step. Hardware-bound containers are excluded here and refused again by a database trigger. */
export async function simulatorTick(ctx: Ctx, elapsedMs: number) {
  if (!ctx.cfg.simulatorEnabled || !(await ctx.db.query("SELECT simulator_running r FROM app_settings")).rows[0].r) return;
  const now = ctx.now(), hours = (elapsedMs * ctx.cfg.simulatorSpeed) / 3_600_000;
  const rows = (await ctx.db.query(`SELECT c.container_id, c.sim_profile, c.sim_rate_pct_per_hr rate, c.max_weight_kg,
    (SELECT max(received_at) FROM telemetry_readings t WHERE t.container_id = c.container_id) AS stored FROM containers c WHERE NOT c.is_hardware_bound ORDER BY 1`)).rows;
  for (const r of rows) {
    const step = r.rate * activity(r.sim_profile as Profile, new Date(now)) * hours;
    const out = await tx(ctx.db, async (c) => {
      const s = (await lockStatus(c, r.container_id)).engine_state as EngineState;
      const fill = s.fill ?? 0, weight = s.weight ?? 0, density = fill > 1 ? weight / fill : 0.15;
      return ingest(ctx, c, r.container_id, { kind: "SIM", at: now, fill: Math.min(100, fill + step), weight: Math.min(r.max_weight_kg * 1.1, weight + step * density) }, "SIMULATED",
        { store: !r.stored || now - r.stored.getTime() >= STORE_EVERY_MS });
    });
    out.announce();
  }
}
/** After a confirmed pickup a simulated bin drops to 5-10%. Hardware keeps reporting its own truth. */
export async function afterPickup(ctx: Ctx, c: Parameters<typeof lockStatus>[0], id: string) {
  const row = await lockStatus(c, id), now = ctx.now();
  if (row.is_hardware_bound) return saveStatus(ctx, c, row, applyPickup(row.engine_state, now), { followUp: null, due: false });
  const old = row.engine_state as EngineState, fill = 5 + (Number(id.slice(-2)) % 6);
  const weight = old.fill ? (old.weight ?? 0) * (fill / Math.max(old.fill, fill)) : 0;
  const { state } = applyReading(initialState(now), { kind: "SIM", at: now, fill, weight }, row);
  return saveStatus(ctx, c, row, state, { followUp: null, due: false });
}
export async function demoReset(ctx: Ctx) {
  await tx(ctx.db, async (c) => {
    const ids = (await c.query("SELECT container_id FROM containers WHERE NOT is_hardware_bound")).rows.map((r) => r.container_id);
    await c.query("UPDATE routes SET status='SUPERSEDED' WHERE status='ACTIVE'");
    await c.query("DELETE FROM vehicle_loads");
    await c.query("DELETE FROM alerts WHERE container_id = ANY($1)", [ids]);
    await c.query("DELETE FROM telemetry_readings WHERE data_source='SIMULATED' AND container_id = ANY($1)", [ids]);
    await c.query("DELETE FROM container_status WHERE container_id = ANY($1)", [ids]);
    await storyState(c, ids, ctx.now());
    await c.query("UPDATE container_status SET follow_up_exception = NULL WHERE NOT container_id = ANY($1)", [ids]);
  });
  log("demo_reset"); ctx.bus.emit({ type: "settings" }); ctx.bus.emit({ type: "alerts" });
}

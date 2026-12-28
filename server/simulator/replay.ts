// REPLAY_FALLBACK for BIN-01. Replays the last real session if one exists. Otherwise plays a script and says so.
import { ingest, watchdog } from "../containers";
import type { Ctx } from "../context";
import { log, tx } from "../db";
import { applyReading, initialState } from "../stateMachine/engine";

type Frame = [distance: number | null, weight: number | null];
const SCRIPT: Frame[] = [...Array(4).fill([392, 0.01]), ...Array(6).fill([140, 0.16]), ...Array(8).fill([128, 2.17]), ...Array(3).fill([390, 0.02])];
export type ReplaySource = "RECORDED_HARDWARE" | "SCRIPTED_SAMPLE";

export class Replay {
  private frames: Frame[] = []; private i = 0; private timer: NodeJS.Timeout | null = null;
  source: ReplaySource | null = null;
  constructor(private ctx: Ctx, private everyMs = 4000) {}
  async set(on: boolean) {
    await this.ctx.db.query("UPDATE app_settings SET replay_mode = $1", [on]);
    on ? await this.start() : await this.stop();
    log("replay_mode", { on, source: this.source }); this.ctx.bus.emit({ type: "settings" });
  }
  async resume() { if ((await this.ctx.db.query("SELECT replay_mode r FROM app_settings")).rows[0].r) await this.start(); }
  close() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  private async start() {
    this.close();
    const rows = (await this.ctx.db.query("SELECT raw_distance_mm d, weight_kg w FROM telemetry_readings WHERE container_id='BIN-01' AND data_source='HARDWARE_LIVE' AND quality_flags = '{}' ORDER BY received_at DESC LIMIT 60")).rows.reverse();
    this.source = rows.length >= 10 ? "RECORDED_HARDWARE" : "SCRIPTED_SAMPLE";
    this.frames = rows.length >= 10 ? rows.map((r) => [r.d, r.w]) : SCRIPT;
    this.i = 0; await this.tick();
    this.timer = setInterval(() => void this.tick().catch((e) => log("replay_error", { message: e.message })), this.everyMs);
  }
  async tick() {
    const [distance_mm, raw] = this.frames[this.i++ % this.frames.length];
    // Script weights are net, so add the current tare back. Recorded packets are already raw.
    const tare = this.source === "SCRIPTED_SAMPLE" ? (await this.ctx.db.query("SELECT tare_offset_kg t FROM containers WHERE container_id='BIN-01'")).rows[0].t : 0;
    const weight_kg = raw === null ? null : raw + tare;
    const out = await tx(this.ctx.db, (c) => ingest(this.ctx, c, "BIN-01", { kind: "SENSOR", at: this.ctx.now(), distance_mm, weight_kg, tof_ok: true, cell_ok: true }, "REPLAY_FALLBACK", { store: true }));
    out.announce();
  }
  /** Drops replayed values and returns to the last real packet, or to "no data" if there never was one. */
  private async stop() {
    this.close(); this.source = null;
    await tx(this.ctx.db, async (c) => {
      const row = (await c.query("SELECT c.*, s.engine_state FROM containers c JOIN container_status s USING (container_id) WHERE container_id='BIN-01' FOR UPDATE OF s")).rows[0];
      const last = (await c.query("SELECT * FROM telemetry_readings WHERE container_id='BIN-01' AND data_source='HARDWARE_LIVE' ORDER BY received_at DESC LIMIT 1")).rows[0];
      let state = initialState(row.engine_state.last_pickup_at);
      if (last) state = applyReading(state, { kind: "SENSOR", at: last.received_at.getTime(), distance_mm: last.raw_distance_mm, weight_kg: last.weight_kg, tof_ok: !last.quality_flags.includes("TOF_FAULT"), cell_ok: !last.quality_flags.includes("LOADCELL_FAULT") }, row).state;
      await c.query("UPDATE container_status SET engine_state=$1, data_source=$2 WHERE container_id='BIN-01'", [state, last ? "HARDWARE_LIVE" : null]);
    });
    await watchdog(this.ctx); this.ctx.bus.emit({ type: "container", container_id: "BIN-01" });
  }
}

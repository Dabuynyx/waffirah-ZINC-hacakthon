import { z } from "zod";
import { deviceKeyHash, sameHash } from "../auth/crypto";
import { ingest, storeReading } from "../containers";
import { type Ctx, HttpError } from "../context";
import { log, tx } from "../db";
import { applyReading, type Reading } from "../stateMachine/engine";

export const Packet = z.object({
  device_id: z.string().min(1).max(64), seq: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  raw_distance_mm: z.number().int().min(0).max(65535).nullable(), weight_kg: z.number().min(-100).max(100).nullable(),
  rssi_dbm: z.number().int().min(-127).max(0), uptime_s: z.number().int().min(0).max(4294967295), free_heap_bytes: z.number().int().min(0).max(2147483647),
  sensor_status: z.object({ tof: z.enum(["OK", "TOF_TIMEOUT", "TOF_OUT_OF_RANGE"]), loadcell: z.enum(["OK", "HX711_TIMEOUT"]) }),
});

export function telemetryHandler(ctx: Ctx) {
  const last = new Map<string, number>();
  return async (key: string | undefined, body: unknown) => {
    if (!key) throw new HttpError(401, "DEVICE_KEY_REQUIRED", "X-Device-Key header is required");
    const parsed = Packet.safeParse(body);
    if (!parsed.success) throw new HttpError(400, "INVALID_PACKET", "Packet does not match the contract", parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })));
    const p = parsed.data, hash = deviceKeyHash(key, ctx.cfg.deviceKeySalt);
    const device = (await ctx.db.query("SELECT * FROM devices WHERE device_id = $1", [p.device_id])).rows[0];
    const now = ctx.now();
    if (!device || !(sameHash(hash, device.active_key_hash) || (device.previous_key_expires_at?.getTime() > now && sameHash(hash, device.previous_key_hash)))) {
      log("telemetry_auth_failed"); throw new HttpError(401, "INVALID_DEVICE_KEY", "Unknown device or key");
    }
    const since = now - (last.get(p.device_id) ?? -Infinity);
    if (since < 2000) throw new HttpError(429, "DEVICE_RATE_LIMITED", "At most one packet every 2 seconds", undefined, Math.ceil((2000 - since) / 1000));
    last.set(p.device_id, now);

    const reading: Reading = { kind: "SENSOR", at: now, distance_mm: p.raw_distance_mm, weight_kg: p.weight_kg, tof_ok: p.sensor_status.tof === "OK", cell_ok: p.sensor_status.loadcell === "OK" };
    const out = await tx(ctx.db, async (c) => {
      const d = (await c.query("SELECT * FROM devices WHERE device_id = $1 FOR UPDATE", [p.device_id])).rows[0];
      const rebooted = d.last_uptime_s !== null && p.uptime_s < d.last_uptime_s;
      if (d.last_seq !== null && p.seq <= d.last_seq && !rebooted) throw new HttpError(422, "REPLAYED_SEQUENCE", "seq must increase", { last_seq: d.last_seq });
      await c.query("UPDATE devices SET last_seq=$2, last_uptime_s=$3, last_rssi_dbm=$4, last_free_heap_bytes=$5, last_seen_at=$6, health_state='ONLINE' WHERE device_id=$1", [p.device_id, p.seq, p.uptime_s, p.rssi_dbm, p.free_heap_bytes, new Date(now)]);
      const replay = (await c.query("SELECT replay_mode FROM app_settings")).rows[0].replay_mode;
      if (!replay) return ingest(ctx, c, d.container_id, reading, "HARDWARE_LIVE", { store: true, seq: p.seq });
      // Replay is on screen. Keep the real packet on record without mixing it into the replayed state.
      const row = (await c.query("SELECT c.*, s.engine_state FROM containers c JOIN container_status s USING (container_id) WHERE container_id=$1", [d.container_id])).rows[0];
      const { state, flags } = applyReading(row.engine_state, reading, row);
      await storeReading(c, d.container_id, reading, "HARDWARE_LIVE", state, flags, p.seq);
      return null;
    });
    out?.announce();
    const s = (await ctx.db.query("SELECT fill_percent, condition_state, collection_required FROM container_status WHERE container_id=$1", [device.container_id])).rows[0];
    return { accepted: true as const, container_id: device.container_id, fill_percent: s.fill_percent, condition_state: s.condition_state, trigger_collection: s.collection_required, server_time: new Date(now).toISOString() };
  };
}

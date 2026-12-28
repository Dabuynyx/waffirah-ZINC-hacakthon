import { randomBytes } from "node:crypto";
import type { AddressInfo } from "node:net";
import pg from "pg";
import { inject } from "vitest";
import { createApp } from "../../server/app";
import { deviceKeyHash, hashPin } from "../../server/auth/crypto";
import type { Config } from "../../server/config";
import { createPool, migrate } from "../../server/db";
import { seed } from "../../server/db/seed";

export const ADMIN_PIN = "admin-test-pin", DRIVER_PIN = "driver-test-pin", DEVICE_KEY = "device-test-key";
export async function freshDb() {
  const name = `t_${randomBytes(6).toString("hex")}`, admin = new pg.Client(inject("pgUrl"));
  await admin.connect(); await admin.query(`CREATE DATABASE ${name}`); await admin.end();
  const url = new URL(inject("pgUrl")); url.pathname = `/${name}`; return url.toString();
}
export async function harness(over: Partial<Config> = {}, reuseUrl?: string) {
  const databaseUrl = reuseUrl ?? (await freshDb()), db = createPool(databaseUrl);
  const cfg: Config = {
    databaseUrl, port: 0, production: false, trustProxy: 1, publicOrigin: null, deviceKeySalt: "test-salt-0123456789", deviceKeyHash: deviceKeyHash(DEVICE_KEY, "test-salt-0123456789"),
    adminPinHash: await hashPin(ADMIN_PIN), driverPinHash: await hashPin(DRIVER_PIN), sessionSecret: "test-secret-test-secret-test-secret", orsKey: null, orsBaseUrl: "http://127.0.0.1:9", orsTimeoutMs: 3000,
    simulatorEnabled: true, simulatorSpeed: 1, sessionHours: 12, sseCheckMs: 200, recalcCooldownMs: 15_000, background: false, ...over,
  };
  await migrate(db); await seed(db, cfg.deviceKeyHash);
  const clock = { offset: 0 };
  const a = await createApp(cfg, db, () => Date.now() + clock.offset);
  const server = a.app.listen(0, "127.0.0.1"); await new Promise((r) => server.once("listening", r));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  let ipCounter = 1;
  const client = (ip = `10.0.0.${ipCounter++}`) => {
    let cookie = "";
    const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
      const res = await fetch(`${origin}/api/v1${path}`, { method, headers: { "X-Forwarded-For": ip, ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(method === "GET" ? {} : { Origin: origin, "X-Requested-With": "Waffirha" }), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
      const set = res.headers.get("set-cookie"); if (set) cookie = set.split(";")[0];
      const text = await res.text();
      return { status: res.status, headers: res.headers, setCookie: set, body: text ? JSON.parse(text) : null };
    };
    return { call, get: (p: string) => call("GET", p), post: (p: string, b: unknown = {}) => call("POST", p, b), login: (actor_id: string) => call("POST", "/auth/session", { actor_id, pin: actor_id.startsWith("ADMIN") ? ADMIN_PIN : DRIVER_PIN }), get cookie() { return cookie; }, set cookie(v) { cookie = v; } };
  };
  let seq = 0;
  /** Sends a packet 4 seconds after the previous one, using the test clock. */
  const packet = async (over: Record<string, unknown> = {}, headers: Record<string, string> = {}, advance = 4000) => {
    clock.offset += advance; seq++;
    const r = client("10.9.9.9");
    return r.call("POST", "/telemetry", { device_id: "ESP32-BIN01-A", seq, raw_distance_mm: 395, weight_kg: 0, rssi_dbm: -58, uptime_s: seq * 4, free_heap_bytes: 240000, sensor_status: { tof: "OK", loadcell: "OK" }, ...over }, { "X-Device-Key": DEVICE_KEY, ...headers });
  };
  const close = async () => { a.stop(); server.closeAllConnections(); await new Promise((r) => server.close(r)); await db.end(); };
  return { ...a, db, cfg, origin, client, packet, clock, close, databaseUrl };
}
export type H = Awaited<ReturnType<typeof harness>>;
export const bin = async (h: H, id: string) => (await h.client().get(`/containers/${id}`)).body.container;

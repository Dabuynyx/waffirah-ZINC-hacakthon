// Run beside `npm run dev`. Checks login, CSRF, roles, telemetry and live updates through the page port, with the private values in .env.
import { readFileSync } from "node:fs";
const env = readFileSync(".env", "utf8"), note = (k) => env.match(new RegExp(`# ${k}[^:]*: (\\S+)`))[1], base = "http://localhost:5173", h = { "Content-Type": "application/json", "X-Requested-With": "Waffirha", Origin: base };
const call = (p, body, headers = h) => fetch(base + "/api/v1" + p, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
const say = (n, ok, x = "") => console.log(ok ? "ok  " : "FAIL", n, x);
let r = await call("/auth/session", { actor_id: "ADMIN-01", pin: "wrong" }); say("wrong PIN refused", r.status === 401, r.status);
r = await call("/auth/session", { actor_id: "ADMIN-01", pin: note("ADMIN PIN") }, { ...h, Origin: "https://evil.example" }); say("other origin refused", r.status === 403, r.status);
r = await call("/auth/session", { actor_id: "ADMIN-01", pin: note("ADMIN PIN") }); const set = r.headers.get("set-cookie") ?? ""; say("admin login", r.ok, r.status); say("cookie flags", /HttpOnly/i.test(set) && /SameSite=Lax/i.test(set), set.replace(/=[^;]*/, "=(hidden)"));
const Cookie = set.split(";")[0]; r = await call("/routes/optimize", {}, { ...h, Cookie }); const plan = await r.json(); say("admin plans routes", r.ok, `${r.status} ${plan.routes?.length} routes`);
r = await call("/routes/optimize", {}); say("visitor cannot plan", r.status === 401, r.status);
const es = await fetch(base + "/api/v1/events"), rd = es.body.getReader(); let seen = ""; const t0 = Date.now();
const live = (async () => { while (Date.now() - t0 < 8000) { const { value, done } = await rd.read(); if (done) break; seen += new TextDecoder().decode(value); if (/"BIN-01"[^\n]*HARDWARE_LIVE/.test(seen)) return Date.now(); } })();
await new Promise((ok) => setTimeout(ok, 500)); const pkt = { device_id: "ESP32-BIN01-A", seq: Math.floor(Date.now() / 1000) % 1e6, raw_distance_mm: 135, weight_kg: 0.15, rssi_dbm: -58, uptime_s: 10, free_heap_bytes: 240000, sensor_status: { tof: "OK", loadcell: "OK" } };
r = await call("/telemetry", pkt, { "Content-Type": "application/json", "X-Device-Key": "wrong" }); say("wrong device key refused", r.status === 401, r.status);
const sent = Date.now(); r = await call("/telemetry", pkt, { "Content-Type": "application/json", "X-Device-Key": note("DEVICE KEY") }); say("test packet accepted (script, not a device)", r.ok, r.status);
const at = await Promise.race([live, new Promise((ok) => setTimeout(ok, 5000))]); say("live update reached the page stream", !!at && at - sent < 3000, at ? `${at - sent} ms` : "none"); process.exit(0);

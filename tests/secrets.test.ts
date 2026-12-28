import { parseEnv } from "node:util";
import { expect, it } from "vitest";
import { deviceKeyHash, verifyPin } from "../server/auth/crypto";
import { loadConfig } from "../server/config";
// @ts-expect-error plain JavaScript helper
import { make } from "../scripts/generate-secrets.mjs";
it("generated secrets work with the server", async () => {
  const text: string = make(), env = parseEnv(text) as Record<string, string>, note = (k: string) => text.match(new RegExp(`# ${k}[^:]*: (\\S+)`))![1];
  const cfg = loadConfig({ ...env, DATABASE_URL: "postgresql://x", NODE_ENV: "production" });
  expect(await verifyPin(note("ADMIN PIN"), cfg.adminPinHash!)).toBe(true); expect(await verifyPin(note("DRIVER PIN"), cfg.driverPinHash!)).toBe(true); expect(await verifyPin(note("DRIVER PIN"), cfg.adminPinHash!)).toBe(false);
  expect(deviceKeyHash(note("DEVICE KEY"), cfg.deviceKeySalt)).toBe(cfg.deviceKeyHash);
});
it("refuses to start in production with weak or missing secrets", () => { expect(() => loadConfig({ DATABASE_URL: "x", DEVICE_KEY_SALT: "x" })).toThrow(/SESSION_SECRET/); expect(() => loadConfig({ DATABASE_URL: "x", DEVICE_KEY_SALT: "x", SESSION_SECRET: "short", NODE_ENV: "production" })).toThrow(/32/); });

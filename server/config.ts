export interface Config {
  databaseUrl: string; port: number; production: boolean; trustProxy: number; publicOrigin: string | null;
  deviceKeySalt: string; deviceKeyHash: string | null; adminPinHash: string | null; driverPinHash: string | null; sessionSecret: string;
  orsKey: string | null; orsBaseUrl: string; orsTimeoutMs: number; simulatorEnabled: boolean; simulatorSpeed: number;
  sessionHours: number; sseCheckMs: number; recalcCooldownMs: number; background: boolean;
}
export function loadConfig(env = process.env): Config {
  const production = env.NODE_ENV === "production";
  const need = (k: string) => { const v = env[k]; if (!v) throw new Error(`Missing required environment variable ${k}. See .env.example.`); return v; };
  const number = (k: string, d: number) => { const n = Number(env[k] ?? d); if (!Number.isFinite(n) || n < 0) throw new Error(`${k} must be a positive number`); return n; };
  const sessionSecret = need("SESSION_SECRET"), deviceKeySalt = need("DEVICE_KEY_SALT");
  if (production && (sessionSecret.length < 32 || deviceKeySalt.length < 16)) throw new Error("SESSION_SECRET needs 32+ characters and DEVICE_KEY_SALT 16+");
  return {
    databaseUrl: need("DATABASE_URL"), port: number("PORT", 3000), production, trustProxy: number("TRUST_PROXY", production ? 1 : 0),
    publicOrigin: env.PUBLIC_ORIGIN || null, deviceKeySalt, deviceKeyHash: env.DEVICE_BIN01_KEY_HASH || null,
    adminPinHash: env.ADMIN_PIN_HASH || null, driverPinHash: env.DRIVER_PIN_HASH || null, sessionSecret,
    orsKey: env.ORS_API_KEY || null, orsBaseUrl: env.ORS_BASE_URL || "https://api.openrouteservice.org", orsTimeoutMs: 3000,
    simulatorEnabled: env.SIMULATOR_ENABLED !== "false", simulatorSpeed: number("SIMULATOR_SPEED", 1),
    sessionHours: number("SESSION_HOURS", 12), sseCheckMs: 60_000, recalcCooldownMs: 15_000, background: true,
  };
}

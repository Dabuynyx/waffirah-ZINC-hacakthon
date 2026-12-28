// Makes a full set of new secrets. Prints them, or with --write saves them to .env, which Git ignores.
import { createHash, randomBytes, randomInt, scryptSync } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const token = (n) => randomBytes(n).toString("base64url"), pin = () => String(randomInt(10 ** 7, 10 ** 8));
function hash(p) { const s = randomBytes(16); return ["scrypt", 32768, 8, 1, s.toString("base64url"), scryptSync(p, s, 32, { N: 32768, r: 8, p: 1, maxmem: 2 ** 26 }).toString("base64url")].join(":"); }
export function make() {
  const admin = pin(), driver = pin(), key = token(24), salt = token(18);
  return `# Give these to people and flash the device key. The server needs only the values below them.
# ADMIN PIN (ADMIN-01): ${admin}
# DRIVER PIN (DRV-01 to DRV-03): ${driver}
# DEVICE KEY (secrets.h): ${key}
SESSION_SECRET=${token(36)}
DEVICE_KEY_SALT=${salt}
ADMIN_PIN_HASH=${hash(admin)}
DRIVER_PIN_HASH=${hash(driver)}
DEVICE_BIN01_KEY_HASH=${createHash("sha256").update(`${salt}:${key}`).digest("hex")}
SIMULATOR_ENABLED=true
`;
}
/** Hosts such as Replit set SESSION_SECRET themselves, so that alone does not mean the app is configured. */
export const needsEnv = (env) => !env.SESSION_SECRET || !env.DEVICE_KEY_SALT;
export function writeEnv() { if (existsSync(".env")) return false; writeFileSync(".env", make(), { mode: 0o600 }); return true; }
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--write")) console.log(writeEnv() ? "Wrote .env" : ".env already exists, so nothing was changed"); else console.log(make());
}

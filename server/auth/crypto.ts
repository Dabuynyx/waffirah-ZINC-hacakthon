import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const N = 32768, R = 8, P = 1;
const derive = (pin: string, salt: Buffer, n: number, r: number, p: number) => new Promise<Buffer>((ok, no) =>
  scrypt(pin, salt, 32, { N: n, r, p, maxmem: 256 * n * r }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPin(pin: string) {
  const salt = randomBytes(16);
  return ["scrypt", N, R, P, salt.toString("base64url"), (await derive(pin, salt, N, R, P)).toString("base64url")].join(":");
}
export async function verifyPin(pin: string, stored: string) {
  const [kind, n, r, p, salt, hash] = stored.split(":");
  if (kind !== "scrypt" || !hash) return false;
  const want = Buffer.from(hash, "base64url"), got = await derive(pin, Buffer.from(salt, "base64url"), +n, +r, +p);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const newToken = () => randomBytes(32).toString("base64url");
export const tokenHash = (token: string, secret: string) => createHmac("sha256", secret).update(token).digest("hex");
export const deviceKeyHash = (key: string, salt: string) => createHash("sha256").update(`${salt}:${key}`).digest("hex");
export const sameHash = (a: string, b: string | null) => !!b && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

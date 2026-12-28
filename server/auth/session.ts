import type { CookieOptions, NextFunction, Request, Response } from "express";
import type { Me, Role } from "../../shared/contract";
import { type Ctx, HttpError } from "../context";
import { log } from "../db";
import { newToken, tokenHash, verifyPin } from "./crypto";

export const COOKIE = "waffirha_session";
export interface Session { session_id: number; role: Exclude<Role, "VIEWER">; actor_id: string; organization_id: string; vehicle_id: string | null; expires_at: Date }
declare global { namespace Express { interface Request { session: Session | null } } }

const cookieOptions: CookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };
function readCookie(req: Request) {
  for (const part of (req.headers.cookie ?? "").split(";")) { const i = part.indexOf("="); if (part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim(); }
  return null;
}
const SELECT = `SELECT s.session_id, s.role, s.actor_id, s.expires_at, a.organization_id, v.vehicle_id FROM sessions s JOIN actors a USING (actor_id)
  LEFT JOIN vehicles v ON v.assigned_driver_id = a.actor_id WHERE s.revoked_at IS NULL AND s.expires_at > now()`;

export const loadSession = (ctx: Ctx) => async (req: Request, _res: Response, next: NextFunction) => {
  const token = readCookie(req);
  req.session = token ? (await ctx.db.query(`${SELECT} AND s.session_token_hash = $1`, [tokenHash(token, ctx.cfg.sessionSecret)])).rows[0] ?? null : null;
  next();
};
export const sessionAlive = async (ctx: Ctx, id: number) => (await ctx.db.query(`${SELECT} AND s.session_id = $1`, [id])).rowCount === 1;

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.session) throw new HttpError(401, "UNAUTHENTICATED", "Log in to continue");
  if (!roles.includes(req.session.role)) throw new HttpError(403, "FORBIDDEN", "Your role cannot do this");
  next();
};
/** Same-origin check plus a header that a cross-site form cannot send. */
export const csrf = (ctx: Ctx) => (req: Request, _res: Response, next: NextFunction) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const source = req.get("origin") || req.get("referer");
  let host: string | null = null;
  try { host = source ? new URL(source).host : null; } catch { /* rejected below */ }
  const expected = ctx.cfg.publicOrigin ? new URL(ctx.cfg.publicOrigin).host : req.host;
  if (req.get("x-requested-with") !== "Waffirha" || !host || host !== expected) throw new HttpError(403, "CSRF_REJECTED", "Request did not come from this site");
  next();
};
export const me = (s: Session | null): Me => ({ role: s?.role ?? "VIEWER", actor_id: s?.actor_id ?? null, vehicle_id: s?.vehicle_id ?? null, expires_at: s?.expires_at.toISOString() ?? null });

export function loginHandlers(ctx: Ctx) {
  const WINDOW = 15 * 60_000, attempts = new Map<string, number[]>();
  const revoke = async (id: number) => { await ctx.db.query("UPDATE sessions SET revoked_at = now() WHERE session_id = $1 AND revoked_at IS NULL", [id]); ctx.bus.emit({ type: "session_ended", session_id: id }); };
  return {
    login: async (req: Request, res: Response) => {
      const { actor_id, pin } = req.body as { actor_id: string; pin: string };
      const ip = req.ip ?? "unknown", now = ctx.now();
      const recent = (attempts.get(ip) ?? []).filter((t) => now - t < WINDOW);
      if (recent.length >= 5) { log("login_rate_limited"); throw new HttpError(429, "TOO_MANY_ATTEMPTS", "Too many failed attempts. Try again later.", undefined, Math.ceil((recent[0] + WINDOW - now) / 1000)); }
      // Counted before the slow hash, so parallel guesses cannot slip past the limit.
      recent.push(now); attempts.set(ip, recent);
      if (attempts.size > 5000) for (const [k, v] of attempts) if (now - v[v.length - 1] >= WINDOW) attempts.delete(k);
      const actor = (await ctx.db.query("SELECT a.*, v.vehicle_id FROM actors a LEFT JOIN vehicles v ON v.assigned_driver_id = a.actor_id WHERE a.actor_id = $1", [actor_id])).rows[0];
      const stored = actor?.role === "ADMIN" ? ctx.cfg.adminPinHash : ctx.cfg.driverPinHash;
      const ok = stored ? await verifyPin(pin, stored) : false;
      if (!actor || !ok) { log("login_failed"); throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong ID or PIN"); }
      const mine = attempts.get(ip) ?? []; const i = mine.indexOf(now); if (i >= 0) mine.splice(i, 1);
      if (req.session) await revoke(req.session.session_id);
      const token = newToken(), expires = new Date(Date.now() + ctx.cfg.sessionHours * 3_600_000);
      await ctx.db.query("DELETE FROM sessions WHERE LEAST(expires_at, COALESCE(revoked_at, expires_at)) < now() - interval '7 days'");
      const row = (await ctx.db.query("INSERT INTO sessions(session_token_hash, role, actor_id, expires_at) VALUES ($1,$2,$3,$4) RETURNING session_id", [tokenHash(token, ctx.cfg.sessionSecret), actor.role, actor_id, expires])).rows[0];
      res.cookie(COOKIE, token, { ...cookieOptions, expires });
      res.json(me({ session_id: row.session_id, role: actor.role, actor_id, organization_id: actor.organization_id, vehicle_id: actor.vehicle_id, expires_at: expires }));
    },
    logout: async (req: Request, res: Response) => { if (req.session) await revoke(req.session.session_id); res.clearCookie(COOKIE, cookieOptions); res.status(204).end(); },
  };
}

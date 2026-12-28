import { useCallback, useEffect, useState } from "react";
import type { Me } from "../../../shared/contract";
import { api, post } from "../lib/api";
const VIEWER: Me = { role: "VIEWER", actor_id: null, vehicle_id: null, expires_at: null };
/** The session lives only in an HttpOnly cookie. This hook keeps the role, never a token. */
export function useAuth() {
  const [me, setMe] = useState<Me | null>(null);
  const [expired, setExpired] = useState(false);
  useEffect(() => { api<Me>("/auth/me").then(setMe, () => setMe(VIEWER)); }, []);
  const login = useCallback(async (actor_id: string, pin: string) => { const m = await post<Me>("/auth/session", { actor_id, pin }); setExpired(false); setMe(m); return m; }, []);
  const logout = useCallback(async () => { await post("/auth/logout"); setExpired(false); setMe(VIEWER); }, []);
  const expire = useCallback(() => { setMe((m) => { if (m && m.role !== "VIEWER") setExpired(true); return VIEWER; }); }, []);
  return { me, expired, dismissExpired: useCallback(() => setExpired(false), []), login, logout, expire };
}
export type Auth = ReturnType<typeof useAuth>;

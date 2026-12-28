import type { Key } from "../i18n";
export class ApiFailure extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }
/** Same-origin cookie auth. The custom header is the CSRF proof that the server checks. */
export async function api<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, { method: init.method ?? "GET", signal: init.signal, credentials: "same-origin", headers: { "X-Requested-With": "Waffirha", ...(init.body === undefined ? {} : { "Content-Type": "application/json" }) }, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  } catch (e) { if ((e as Error).name === "AbortError") throw e; throw new ApiFailure(0, "NETWORK", "No connection"); }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiFailure(res.status, data?.error?.code ?? "HTTP", data?.error?.message ?? res.statusText);
  return data as T;
}
export const post = <T = { ok: true }>(path: string, body: unknown = {}) => api<T>(path, { method: "POST", body });
/** Known problems are translated. Others show the server's own explanation. */
export function explain(e: unknown, t: (k: Key) => string): string {
  if (!(e instanceof ApiFailure)) return t("error");
  if (e.code === "NETWORK") return t("network");
  if (e.code === "INVALID_CREDENTIALS") return t("bad_login");
  if (e.code === "UNAUTHENTICATED") return t("session_expired");
  if (e.code === "ROUTE_REPLACED" || e.code === "ALREADY_DONE") return t("route_changed");
  if (e.status === 429) return t("rate");
  if (e.status === 403) return t("forbidden");
  return e.status >= 500 || !e.message ? t("error") : e.message;
}

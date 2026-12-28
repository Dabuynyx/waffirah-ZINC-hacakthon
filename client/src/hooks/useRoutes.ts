import { useEffect, useState } from "react";
import type { Comparison, Snapshot } from "../../../shared/contract";
import { api } from "../lib/api";
/** Fixed schedule against the current plan. `price` is a what-if value that is never saved. */
export function useRoutes(snapshot: Snapshot | null, price: number | null) {
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [failed, setFailed] = useState(false);
  const version = snapshot && [snapshot.settings.diesel_price_jod_per_l, snapshot.settings.driver_hourly_jod, ...snapshot.routes.map((r) => r.route_id), snapshot.containers.filter((c) => c.collection_required).length].join();
  useEffect(() => {
    if (version === null) return;
    const ac = new AbortController();
    const timer = setTimeout(() => api<Comparison>(`/routes/comparison${price === null ? "" : `?diesel_price_jod_per_l=${price}`}`, { signal: ac.signal }).then((c) => { setComparison(c); setFailed(false); }, (e) => { if (e.name !== "AbortError") setFailed(true); }), 250);
    return () => { clearTimeout(timer); ac.abort(); };
  }, [version, price]);
  return { comparison, failed };
}

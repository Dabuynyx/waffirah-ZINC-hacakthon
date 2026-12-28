import type { Comparison, Snapshot } from "../../../shared/contract";
import { useLang } from "../i18n";
import { post } from "../lib/api";
import { fmt } from "../lib/view";
import { useAction } from "./ui";
export function Savings({ c, failed, snapshot, price, setPrice, admin, refresh, onAuth }: { c: Comparison | null; failed: boolean; snapshot: Snapshot; price: string; setPrice: (v: string) => void; admin: boolean; refresh: () => Promise<unknown>; onAuth: () => void }) {
  const { t } = useLang(), action = useAction(refresh, onAuth);
  if (!c) return <p className="p-4 text-muted">{t(failed ? "error" : "loading")}</p>;
  const o = c.optimized, s = c.savings;
  const rows: [string, string, string, string][] = o && s ? [
    [t("distance"), `${fmt(c.baseline.distance_km, 1)} ${t("km")}`, `${fmt(o.distance_km, 1)} ${t("km")}`, `${fmt(s.distance_saved_km, 1)} ${t("km")}`], [t("stops"), fmt(c.baseline.stops), fmt(o.stops), fmt(s.skipped_stops)],
    [t("time_total"), `${fmt(c.baseline.minutes / 60, 1)} ${t("h")}`, `${fmt(o.minutes / 60, 1)} ${t("h")}`, `${fmt(s.driver_hours_saved, 1)} ${t("h")}`], [t("diesel"), `${fmt(c.baseline.diesel_l, 1)} ${t("L")}`, `${fmt(o.diesel_l, 1)} ${t("L")}`, `${fmt(s.diesel_saved_l, 1)} ${t("L")}`]] : [];
  return <section className="grid gap-4 p-4">
    <p className="text-sm font-semibold text-muted">{t("disclaimer")}</p>
    {o && s ? <>
      <table className="w-full text-sm tabular-nums"><thead><tr className="text-muted"><td /><th className="p-1 text-end font-medium">{t("fixed")}</th><th className="p-1 text-end font-medium">{t("plan")}</th><th className="p-1 text-end font-medium">{t("saved")}</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line"><th className="py-2 text-start font-medium">{r[0]}</th><td className="p-1 text-end">{r[1]}</td><td className="p-1 text-end">{r[2]}</td><td className="p-1 text-end font-bold">{r[3]}</td></tr>)}</tbody></table>
      <dl className="grid grid-cols-3 gap-2 text-sm">{[[t("fuel_cost"), `${fmt(s.fuel_cost_saved_jod, 2)} ${t("jod")}`], [t("total_value"), `${fmt(s.total_saved_jod, 2)} ${t("jod")}`], [t("co2"), `${fmt(s.co2_avoided_kg, 1)} ${t("kg")}`]].map(([k, v]) => <div key={k} className="rounded-lg bg-canvas p-2"><dt className="text-muted">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>)}</dl>
      <p className="text-sm text-muted">{t("best_order")} {fmt(c.baseline_best_order_km, 1)} {t("km")}. {c.solver_source && `${t(`solver_${c.solver_source}`)}.`}</p></> : <p>{t("no_plan")}</p>}
    {c.unserved_container_ids.length > 0 && <p role="status" className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950"><strong>{t("unserved")}:</strong> {c.unserved_container_ids.join(", ")}</p>}
    <label><span className="label">{t("diesel_price")}</span><input type="number" inputMode="decimal" min="0.1" max="5" step="0.005" className="field" value={price} placeholder={snapshot.settings.diesel_price_jod_per_l.toFixed(3)} onChange={(e) => setPrice(e.target.value)} /><span className="text-sm text-muted">{t("what_if")}</span></label>
    {admin && <button className="btn btn-primary" disabled={action.busy} onClick={() => action.run(() => post("/routes/optimize"), t("planned"))}>{t("plan_routes")}</button>}{action.note}
    <details className="text-sm" dir="ltr"><summary className="font-semibold">{t("assumptions")}</summary><ul className="mt-2 list-disc ps-5 text-muted">{c.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></details>
  </section>;
}

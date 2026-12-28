import { useState } from "react";
import { PICKUP_EXCEPTIONS, type Stop, type Vehicle } from "../../../shared/contract";
import { ConnectionStatus, Dialog, LoginForm, Meter, ReplayBanner, StreamTag, useAction } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { useTelemetryStream } from "../hooks/useTelemetryStream";
import { useLang } from "../i18n";
import { post } from "../lib/api";
import { fmt } from "../lib/view";
function Load({ v }: { v: Vehicle }) {
  const { t } = useLang(), sum = (k: "volume_liters" | "weight_kg") => v.load.reduce((a, l) => a + l[k], 0);
  const Bars = ({ L, kg, maxL, maxKg }: { L: number; kg: number; maxL: number; maxKg: number }) => <div className="grid grid-cols-2 gap-3 text-sm tabular-nums"><div><Meter value={L} max={maxL} label={t("L")} />{fmt(L)} / {fmt(maxL)} {t("L")}</div><div><Meter value={kg} max={maxKg} label={t("kg")} />{fmt(kg)} / {fmt(maxKg)} {t("kg")}</div></div>;
  return <section className="card grid gap-3 p-4"><h2 className="font-bold">{t("on_board")}</h2>{v.compartment_mode === "MULTI_COMPARTMENT_VERIFIED" ? v.compartments.map((c) => { const l = v.load.find((x) => x.waste_stream === c.assigned_waste_stream); return <div key={c.compartment_id} className="grid gap-1.5"><div className="flex justify-between"><StreamTag stream={c.assigned_waste_stream} /><span className="text-sm text-muted">{c.compartment_id}</span></div><Bars L={l?.volume_liters ?? 0} kg={l?.weight_kg ?? 0} maxL={c.max_volume_liters} maxKg={c.max_weight_kg} /></div>; }) : <>{v.load.map((l) => <StreamTag key={l.waste_stream} stream={l.waste_stream} />)}<Bars L={sum("volume_liters")} kg={sum("weight_kg")} maxL={v.max_volume_liters} maxKg={v.max_weight_kg} /></>}</section>;
}
export function Driver() {
  const { t, lang, toggle } = useLang(), auth = useAuth(), signedIn = auth.me !== null && auth.me.role !== "VIEWER";
  const { snapshot: s, connection, refresh } = useTelemetryStream(auth.me === null ? undefined : auth.me.actor_id, auth.expire), action = useAction(refresh, auth.expire);
  const [vehicleId, setVehicleId] = useState(""), [missed, setMissed] = useState<Stop | null>(null);
  const mine = signedIn && s?.role === auth.me?.role ? s : null, v = mine?.vehicles.find((x) => x.vehicle_id === vehicleId) ?? mine?.vehicles[0], route = mine?.routes.find((r) => r.vehicle_id === v?.vehicle_id);
  const open = route?.stops.filter((x) => !x.picked_up_at && !x.exception) ?? [], total = route?.stops.length ?? 0, loaded = v ? v.load.some((l) => l.volume_liters > 0 || l.weight_kg > 0) : false;
  return <div className="mx-auto flex min-h-screen max-w-xl flex-col">
    <header className="flex flex-wrap items-center gap-2 bg-brand-dark px-4 py-2 text-white"><img src="/logo.svg" alt="" className="size-9" /><h1 className="me-auto font-bold">Waffirha <span lang="ar">وفّرها</span></h1><button className="btn btn-big text-ink" onClick={toggle} lang={lang === "ar" ? "en" : "ar"}>{t("language")}</button>{signedIn && <button className="btn btn-big text-ink" onClick={() => auth.logout().catch(() => {})}>{t("logout")}</button>}{signedIn && <div className="w-full"><ConnectionStatus connection={connection} /></div>}</header>
    {s?.replay_mode && <ReplayBanner source={s.replay_source} />}
    <main className="grid flex-1 content-start gap-4 p-4">
      {auth.me === null ? <p>{t("loading")}</p> : !signedIn ? <section className="card p-5"><h2 className="mb-3 text-xl font-bold">{t("driver_login")}</h2><LoginForm auth={auth} big notice={auth.expired ? t("session_expired") : undefined} /><a className="mt-4 inline-block min-h-12 py-3 text-brand underline" href="/">{t("dashboard")}</a></section>
        : !mine ? <p>{t("loading")}</p> : !v ? <p>{t("not_driver")}</p> : <>
          {mine.vehicles.length > 1 ? <label><span className="label">{t("vehicle")}</span><select className="field min-h-12" value={v.vehicle_id} onChange={(e) => setVehicleId(e.target.value)}>{mine.vehicles.map((x) => <option key={x.vehicle_id} value={x.vehicle_id}>{x.vehicle_id} · {lang === "ar" ? x.label_ar : x.label_en}</option>)}</select></label> : <p className="font-semibold">{v.vehicle_id} · {lang === "ar" ? v.label_ar : v.label_en}</p>}
          {route && <div><p className="mb-1 text-sm text-muted">{fmt(total - open.length)} / {fmt(total)} {t("progress")} · {fmt(route.total_distance_km, 1)} {t("km")}</p><Meter value={total - open.length} max={total} label={t("stops")} /></div>}
          {action.note}
          {open.length === 0 && <p className="card p-4 text-lg">{t(loaded ? "all_done" : "no_route")}</p>}
          {route && <ol className="grid gap-3">{route.stops.map((x) => {
            const done = !!x.picked_up_at || !!x.exception, next = x.stop_id === open[0]?.stop_id, slot = v.compartments.find((c) => c.assigned_waste_stream === x.waste_stream);
            return <li key={x.stop_id} className={`card grid gap-3 p-4 ${next ? "border-2 border-brand" : ""} ${done ? "opacity-70" : ""}`}>
              <div className="flex items-start gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">{x.picked_up_at ? "✓" : x.exception ? "!" : x.stop_sequence}</span><div className="min-w-0"><p className="text-sm text-muted">{next ? t("next_stop") : t("stop")} · {x.container_id}</p><p className="text-lg font-bold leading-snug">{lang === "ar" ? x.name_ar : x.name_en}</p><p className="flex flex-wrap items-center gap-x-3 text-sm"><StreamTag stream={x.waste_stream} /><span className="tabular-nums">{x.snapshot_fill_pct !== null && `${fmt(x.snapshot_fill_pct)}% · `}{fmt(x.snapshot_weight_kg, 1)} {t("kg")}{x.weight_is_estimated && ` (${t("estimated")})`}</span></p>{slot && !done && <p className="text-sm font-semibold">{t("keep_separate")} {slot.compartment_id}</p>}{done && <p className="text-sm font-bold">{x.exception ? t(x.exception) : t("collected")}</p>}</div></div>
              {!done && <><div className="grid grid-cols-2 gap-2"><a className="btn btn-big" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}&travelmode=driving`}>{t("navigate")}</a><a className="btn btn-big" target="_blank" rel="noreferrer" href={`https://waze.com/ul?ll=${x.lat},${x.lng}&navigate=yes`}>{t("waze")}</a></div><button className={`btn btn-big ${next ? "btn-primary" : ""}`} disabled={action.busy} onClick={() => action.run(() => post(`/driver/stops/${x.stop_id}/confirm`), `${x.container_id}: ${t("collected")}`)}>{t("confirm")}</button><button className="btn btn-big" disabled={action.busy} onClick={() => setMissed(x)}>{t("missed")}</button></>}
            </li>; })}</ol>}
          <Load v={v} />{loaded && <div><button className="btn btn-big w-full" disabled={action.busy} onClick={() => action.run(() => post(`/driver/vehicles/${v.vehicle_id}/unload`))}>{t("unload")}</button><p className="mt-1 text-sm text-muted">{t("unload_hint")}</p></div>}</>}
    </main>
    {missed && <Dialog title={t("why_missed")} onClose={() => setMissed(null)}><p className="mb-3 text-muted">{missed.container_id}</p><div className="grid gap-2">{PICKUP_EXCEPTIONS.map((r) => <button key={r} className="btn btn-big" onClick={() => { const id = missed.stop_id; setMissed(null); void action.run(() => post(`/driver/stops/${id}/exception`, { reason: r })); }}>{t(r)}</button>)}</div></Dialog>}
  </div>;
}

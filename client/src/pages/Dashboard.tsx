import { useState } from "react";
import { WASTE_STREAMS, type WasteStream } from "../../../shared/contract";
import { Admin } from "../components/Admin";
import { ContainerDetail } from "../components/ContainerDetail";
import { MapView } from "../components/MapView";
import { Savings } from "../components/Savings";
import { ConnectionStatus, Dialog, LoginForm, Meter, ProvenanceBadge, ReplayBanner, StreamTag } from "../components/ui";
import { useAuth } from "../hooks/useAuth";
import { useNow } from "../hooks/useNow";
import { useRoutes } from "../hooks/useRoutes";
import { useTelemetryStream } from "../hooks/useTelemetryStream";
import { useLang } from "../i18n";
import { ageSeconds, duration, fmt, needsAttention, STREAM } from "../lib/view";
type Tab = "containers" | "alerts" | "savings" | "admin";
const SEVERITY = { CRITICAL: ["⛔", "border-s-red-600"], WARNING: ["⚠", "border-s-amber-500"], INFO: ["ℹ", "border-s-blue-500"] } as const;
export function Dashboard() {
  const { t, lang, toggle } = useLang(), auth = useAuth(), admin = auth.me?.role === "ADMIN";
  const { snapshot: s, connection, refresh, serverNow } = useTelemetryStream(auth.me === null ? undefined : auth.me.actor_id, auth.expire), now = useNow(serverNow);
  const [price, setPrice] = useState(""), p = Number(price), { comparison, failed } = useRoutes(s, price !== "" && p >= 0.1 && p <= 5 ? p : null);
  const [tab, setTab] = useState<Tab>("containers"), [selected, setSelected] = useState<string | null>(null), [stream, setStream] = useState<WasteStream | "">(""), [show, setShow] = useState<"all" | "collect" | "attention">("all");
  const [plan, setPlan] = useState(true), [fixed, setFixed] = useState(false), [login, setLogin] = useState(false);
  const askLogin = () => { auth.expire(); setLogin(true); };
  const list = (s?.containers ?? []).filter((c) => (!stream || c.waste_stream === stream) && (show === "all" || (show === "collect" ? c.collection_required : needsAttention(c))));
  const routes = (s?.routes ?? []).filter((r) => !stream || r.waste_streams.includes(stream));
  const chosen = s?.containers.find((c) => c.container_id === selected), due = s?.containers.filter((c) => c.collection_required).length ?? 0, sv = comparison?.savings;
  const tabs: Tab[] = admin ? ["containers", "alerts", "savings", "admin"] : ["containers", "alerts", "savings"], tabNow = tabs.includes(tab) ? tab : "containers";
  const kpis = [[t("kpi_collect"), s ? fmt(due) : "–", ""], [t("kpi_wait"), s ? fmt(s.containers.length - due) : "–", ""], [t("kpi_km"), sv ? `${fmt(sv.distance_saved_km, 1)} ${t("km")}` : "–", t("modeled")], [t("kpi_diesel"), sv ? `${fmt(sv.diesel_saved_l, 1)} ${t("L")}` : "–", t("modeled")]];
  return <div className="flex min-h-screen flex-col lg:h-screen">
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-brand-dark px-4 py-2 text-white"><img src="/logo.svg" alt="" className="size-10" /><div className="me-auto"><h1 className="text-lg font-bold leading-tight">Waffirha <span lang="ar">وفّرها</span></h1><p className="text-sm text-emerald-100">{t("tagline")}</p></div>
      <ConnectionStatus connection={connection} /><div className="flex flex-wrap items-center gap-2 text-ink"><button className="btn" onClick={toggle} lang={lang === "ar" ? "en" : "ar"}>{t("language")}</button><a className="btn" href="/driver">{t("driver_app")}</a>{auth.me && auth.me.role !== "VIEWER" ? <button className="btn" onClick={() => auth.logout().catch(() => {})}>{t("logout")} <span dir="ltr">{auth.me.actor_id}</span></button> : <button className="btn" onClick={() => setLogin(true)}>{t("login")}</button>}</div></header>
    {s?.replay_mode && <ReplayBanner source={s.replay_source} />}{connection === "offline" && <p role="alert" className="bg-red-700 px-4 py-2 text-center font-semibold text-white">{t("conn_offline")}</p>}
    <dl className="grid grid-cols-2 border-b border-line bg-white sm:grid-cols-4">{kpis.map(([k, v, n]) => <div key={k} className="px-4 py-2"><dt className="text-sm text-muted">{k}</dt><dd className="text-2xl font-bold tabular-nums">{v}</dd>{n && <dd className="text-xs text-muted">{n}</dd>}</div>)}</dl>
    <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <section className="flex min-h-0 min-w-0 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-2 text-sm">
          <select aria-label={t("stream")} className="field !w-auto" value={stream} onChange={(e) => setStream(e.target.value as WasteStream | "")}><option value="">{t("all_streams")}</option>{WASTE_STREAMS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>
          <select aria-label={t("show")} className="field !w-auto" value={show} onChange={(e) => setShow(e.target.value as typeof show)}><option value="all">{t("all_states")}</option><option value="collect">{t("needs_collection")}</option><option value="attention">{t("attention")}</option></select>
          <label className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-4 accent-brand" checked={plan} onChange={(e) => setPlan(e.target.checked)} /><span aria-hidden className="w-5 border-t-4 border-ink" />{t("show_plan")}</label>
          <label className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-4 accent-brand" checked={fixed} onChange={(e) => setFixed(e.target.checked)} /><span aria-hidden className="w-5 border-t-4 border-dashed border-[#6b7772]" />{t("show_fixed")}</label></div>
        <div className="h-[46vh] min-h-72 lg:h-auto lg:flex-1"><MapView containers={list} routes={routes} fixed={fixed ? comparison?.baseline.routes ?? null : null} showPlan={plan} selected={selected} onSelect={setSelected} now={now} /></div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line bg-white px-4 py-2" aria-label={t("legend")}>{WASTE_STREAMS.map((x) => <StreamTag key={x} stream={x} />)}<span className="inline-flex items-center gap-1.5 text-sm"><span aria-hidden className="size-4 rounded-full border-[3px] border-ink" />{t("needs_collection")}</span></div>
      </section>
      <aside className="min-h-0 min-w-0 border-line bg-white max-lg:border-t lg:overflow-y-auto lg:border-s">
        {chosen ? <ContainerDetail container={chosen} now={now} admin={admin} onClose={() => setSelected(null)} refresh={refresh} onAuth={askLogin} /> : <>
          <div role="tablist" className="sticky top-0 z-10 flex border-b border-line bg-white">{tabs.map((x) => <button key={x} role="tab" id={`tab-${x}`} aria-selected={x === tabNow} aria-controls="panel" onClick={() => setTab(x)} className={`min-h-12 flex-1 border-b-3 px-1 text-sm font-semibold ${x === tabNow ? "border-brand text-brand" : "border-transparent text-muted"}`}>{t(x)}{x === "alerts" && s && s.alerts.length > 0 && ` (${s.alerts.length})`}</button>)}</div>
          <div role="tabpanel" id="panel" aria-labelledby={`tab-${tabNow}`}>{!s ? <p className="p-4 text-muted">{t("loading")}</p> : tabNow === "containers" ? <ul>{list.length === 0 && <li className="p-4 text-muted">{t("no_match")}</li>}{list.map((c) => <li key={c.container_id} className="border-b border-line"><button onClick={() => setSelected(c.container_id)} className="grid w-full gap-1.5 px-4 py-3 text-start hover:bg-canvas"><span className="flex items-start justify-between gap-2"><strong className="min-w-0">{lang === "ar" ? c.name_ar : c.name_en}</strong><ProvenanceBadge container={c} now={now} /></span><Meter value={c.fill_percent ?? 0} max={100} mark={c.fill_threshold_pct} label={t("fill")} /><span className="flex flex-wrap items-center justify-between gap-x-3 text-sm"><span className="inline-flex items-center gap-2"><span aria-hidden className="grid size-5 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: STREAM[c.waste_stream].color }}>{STREAM[c.waste_stream].letter}</span>{c.container_id}</span><span className={c.collection_required || needsAttention(c) ? "font-bold" : "text-muted"}>{t(c.condition_state)}</span><span className="tabular-nums">{c.fill_percent === null ? t("no_reading") : `${fmt(c.fill_percent)}% · ${fmt(c.weight_kg, 1)} ${t("kg")}`}</span></span></button></li>)}</ul>
            : tabNow === "alerts" ? <ul>{s.alerts.length === 0 && <li className="p-4 text-muted">{t("no_alerts")}</li>}{s.alerts.map((a) => <li key={a.id} className={`border-b border-s-4 border-b-line ${SEVERITY[a.severity][1]}`}><button className="w-full px-4 py-3 text-start hover:bg-canvas" onClick={() => setSelected(a.container_id)}><strong><span aria-hidden>{SEVERITY[a.severity][0]}</span> {a.container_id}</strong><p>{lang === "ar" ? a.message_ar : a.message_en}</p><p className="text-sm text-muted">{duration(ageSeconds(a.created_at, now) ?? 0, t)} {t("ago")}{a.data_source && ` · ${t(a.data_source === "HARDWARE_LIVE" ? "LIVE" : a.data_source === "SIMULATED" ? "SIMULATED" : "REPLAY")}`}</p></button></li>)}</ul>
            : tabNow === "savings" ? <Savings c={comparison} failed={failed} snapshot={s} price={price} setPrice={setPrice} admin={admin} refresh={refresh} onAuth={askLogin} /> : <Admin snapshot={s} refresh={refresh} onAuth={askLogin} />}</div></>}
      </aside>
    </main>
    {(login || auth.expired) && <Dialog title={t("login")} onClose={() => { setLogin(false); auth.dismissExpired(); }}><LoginForm auth={auth} notice={auth.expired ? t("session_expired") : undefined} onDone={() => setLogin(false)} /></Dialog>}
  </div>;
}

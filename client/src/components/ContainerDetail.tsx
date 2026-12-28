import { type ReactNode, useEffect, useRef } from "react";
import { type Container, WASTE_STREAMS } from "../../../shared/contract";
import { useLang } from "../i18n";
import { api } from "../lib/api";
import { ageSeconds, duration, fmt } from "../lib/view";
import { History } from "./History";
import { Meter, ProvenanceBadge, StreamTag, useAction } from "./ui";

const Row = ({ k, children }: { k: string; children: ReactNode }) => <div className="flex justify-between gap-3 border-t border-line py-2"><dt className="text-muted">{k}</dt><dd className="text-end font-semibold">{children}</dd></div>;
export function ContainerDetail({ container: c, now, admin, onClose, refresh, onAuth }: { container: Container; now: number; admin: boolean; onClose: () => void; refresh: () => Promise<unknown>; onAuth: () => void }) {
  const { t, lang } = useLang(), action = useAction(refresh, onAuth), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus(), [c.container_id]);
  const ago = (iso: string | null) => { const a = ageSeconds(iso, now); return a === null ? t("never") : `${duration(a, t)} ${t("ago")}`; };
  const patch = (body: object) => action.run(() => api(`/containers/${c.container_id}`, { method: "PATCH", body }));
  return <section className="grid gap-4 p-4" aria-label={c.container_id}>
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm text-muted">{c.container_id} · {c.zone}</p><h2 ref={head} tabIndex={-1} className="text-lg font-bold outline-none">{lang === "ar" ? c.name_ar : c.name_en}</h2></div><button className="btn px-3" onClick={onClose} aria-label={t("close")}>✕</button></div>
    <div className="flex flex-wrap items-center gap-2"><ProvenanceBadge container={c} now={now} /><strong className="text-sm">{t(c.condition_state)}</strong></div>
    {c.fill_percent === null && c.weight_kg === null ? <p className="rounded-lg bg-canvas p-3"><strong>{t("no_reading")}</strong><br />{c.is_hardware_bound && t("waiting_hw")}</p> : <>
      <div><div className="mb-2 flex items-baseline justify-between"><span className="text-4xl font-bold tabular-nums">{fmt(c.fill_percent)}%</span><span className="text-xl font-semibold tabular-nums">{fmt(c.weight_kg, c.max_weight_kg < 10 ? 2 : 1)} {t("kg")}</span></div><Meter value={c.fill_percent ?? 0} max={100} mark={c.fill_threshold_pct} label={t("fill")} /></div>
      <History id={c.container_id} threshold={c.fill_threshold_pct} version={c.last_reading_at} /></>}
    <dl className="text-sm">
      {c.trigger_reasons.length > 0 && <Row k={t("collect_because")}>{c.trigger_reasons.map((r) => t(r)).join(lang === "ar" ? "، " : ", ")}</Row>}
      {c.follow_up_exception && <Row k={t("follow_up")}>{t(c.follow_up_exception)}</Row>}
      <Row k={t("updated")}>{ago(c.last_reading_at)}</Row><Row k={t("confidence")}>{t(c.confidence)}</Row>
      <Row k={t("eta")}>{c.eta_status === "OK" ? `${t("full_in")} ${fmt(c.eta_hours_to_full, 1)} ${t("h")}` : t(`eta_${c.eta_status}`)}</Row>
      {c.rssi_dbm !== null && <Row k={t("signal")}><span dir="ltr">{c.rssi_dbm} dBm</span></Row>}
      <Row k={t("last_pickup")}>{ago(c.last_pickup_at)}</Row><Row k={t("stream")}><StreamTag stream={c.waste_stream} /></Row>
    </dl>
    <p className="text-sm text-muted">{t("stream_note")}{c.location_note && ` ${t("location_note")}`}</p>
    {admin && <form key={`${c.container_id}${c.waste_stream}${c.fill_threshold_pct}${c.weight_threshold_kg}`} className="grid gap-3 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void patch({ waste_stream: f.get("stream"), fill_threshold_pct: Number(f.get("fill")), weight_threshold_kg: Number(f.get("weight")) }); }}>
      {c.follow_up_exception && <button type="button" className="btn" disabled={action.busy} onClick={() => patch({ clear_follow_up: true })}>{t("clear_follow_up")}</button>}
      <label><span className="label">{t("stream")}</span><select name="stream" defaultValue={c.waste_stream} className="field">{WASTE_STREAMS.map((s) => <option key={s} value={s}>{t(s)}</option>)}</select></label>
      <div className="grid grid-cols-2 gap-3"><label><span className="label">{t("fill_trigger")}</span><input name="fill" type="number" min="1" max="100" step="any" required defaultValue={c.fill_threshold_pct} className="field" /></label><label><span className="label">{t("weight_trigger")}</span><input name="weight" type="number" min="0.01" max={c.max_weight_kg} step="any" required defaultValue={c.weight_threshold_kg} className="field" /></label></div>
      <button className="btn btn-primary" disabled={action.busy}>{t("save")}</button></form>}
    {action.note}
  </section>;
}

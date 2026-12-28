import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import type { Container, WasteStream } from "../../../shared/contract";
import type { Auth } from "../hooks/useAuth";
import type { Connection } from "../hooks/useTelemetryStream";
import { useLang } from "../i18n";
import { explain } from "../lib/api";
import { type Provenance, provenance, STREAM } from "../lib/view";

const BADGE: Record<Provenance, { cls: string; icon: string }> = {
  LIVE: { cls: "bg-green-100 text-green-900 border-green-700", icon: "●" }, SIMULATED: { cls: "bg-blue-50 text-blue-900 border-blue-300", icon: "◇" },
  REPLAY: { cls: "bg-amber-200 text-amber-950 border-amber-600", icon: "↻" }, DELAYED: { cls: "bg-amber-50 text-amber-900 border-amber-500", icon: "◷" }, OFFLINE: { cls: "bg-red-50 text-red-900 border-red-500", icon: "✕" },
};
export function ProvenanceBadge({ container, now }: { container: Container; now: number }) {
  const { t } = useLang(), p = provenance(container, now), b = BADGE[p];
  return <span data-provenance={p} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-bold ${b.cls}`}><span aria-hidden className={p === "LIVE" ? "live-dot text-green-700" : ""}>{b.icon}</span>{t(p)}</span>;
}
export function StreamTag({ stream }: { stream: WasteStream }) {
  const { t } = useLang();
  return <span className="inline-flex items-center gap-1.5 text-sm"><span aria-hidden className="grid size-5 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: STREAM[stream].color }}>{STREAM[stream].letter}</span>{t(stream)}</span>;
}
export function Meter({ value, max, label, mark }: { value: number; max: number; label: string; mark?: number }) {
  const pct = Math.min(100, max ? (value / max) * 100 : 0);
  return <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} className="relative h-2 rounded bg-line"><div className="h-2 rounded bg-brand" style={{ width: `${pct}%` }} />{mark !== undefined && <span aria-hidden className="absolute -top-1 h-4 w-0.5 bg-ink" style={{ insetInlineStart: `${mark}%` }} />}</div>;
}
export function ConnectionStatus({ connection }: { connection: Connection }) {
  const { t } = useLang(), s = { live: ["text-emerald-300", "conn_live"], polling: ["text-amber-300", "conn_polling"], offline: ["text-red-300", "conn_offline"] } as const;
  return <span role="status" data-connection={connection} className="inline-flex items-center gap-1.5 text-sm"><span aria-hidden className={s[connection][0]}>●</span>{t(s[connection][1])}</span>;
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), { t } = useLang();
  useEffect(() => { const d = ref.current!; d.showModal?.(); return () => d.close?.(); }, []);
  return <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-xl p-5 text-ink backdrop:bg-black/50">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{title}</h2><button className="btn px-2" onClick={onClose} aria-label={t("close")}>✕</button></div>{children}
  </dialog>;
}
export function LoginForm({ auth, notice, onDone, big }: { auth: Auth; notice?: string; onDone?: () => void; big?: boolean }) {
  const { t } = useLang(), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setError("");
    try { await auth.login(String(f.get("id")).trim().toUpperCase(), String(f.get("pin"))); onDone?.(); } catch (x) { setError(explain(x, t)); } finally { setBusy(false); }
  };
  return <form onSubmit={submit} className="grid gap-3">
    {notice && <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-950">{notice}</p>}
    <label><span className="label">{t("id")}</span><input name="id" required autoComplete="username" autoCapitalize="characters" dir="ltr" className={`field ${big ? "min-h-12" : ""}`} /></label>
    <label><span className="label">{t("pin")}</span><input name="pin" type="password" required minLength={4} autoComplete="current-password" dir="ltr" className={`field ${big ? "min-h-12" : ""}`} /></label>
    <p className="text-sm text-muted">{t("login_hint")}</p>
    {error && <p role="alert" className="text-sm font-semibold text-red-800">{error}</p>}
    <button className={`btn btn-primary ${big ? "btn-big" : ""}`} disabled={busy}>{t("login")}</button>
  </form>;
}
export function ReplayBanner({ source }: { source: "RECORDED_HARDWARE" | "SCRIPTED_SAMPLE" | null }) {
  const { t } = useLang(); return <p role="status" className="bg-amber-300 px-4 py-2 text-center font-bold text-amber-950">{t(source === "RECORDED_HARDWARE" ? "replay_recorded" : "replay_script")}</p>;
}
/** Runs a request and keeps its result on screen next to the control. */
export function useAction(after: () => Promise<unknown>, onAuth: () => void) {
  const { t } = useLang(), [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async (fn: () => Promise<unknown>, ok = t("done")) => {
    setBusy(true); setNote(null);
    try { await fn(); setNote({ ok: true, text: ok }); } catch (e) { setNote({ ok: false, text: explain(e, t) }); if ((e as { status?: number }).status === 401) onAuth(); }
    finally { await after().catch(() => {}); setBusy(false); }
  };
  return { busy, run, note: note && <p role={note.ok ? "status" : "alert"} className={`text-sm font-semibold ${note.ok ? "text-green-800" : "text-red-800"}`}>{note.text}</p> };
}

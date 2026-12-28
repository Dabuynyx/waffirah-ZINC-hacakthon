import { useEffect, useState } from "react";
import { useLang } from "../i18n";
import { api } from "../lib/api";
import { fmt } from "../lib/view";
interface Point { received_at: string; fill_percent: number | null }
const W = 320, H = 96, P = 6;
export function History({ id, threshold, version }: { id: string; threshold: number; version: string | null }) {
  const { t } = useLang(), [points, setPoints] = useState<Point[]>([]), [hover, setHover] = useState<number | null>(null);
  const slot = version && Math.floor(Date.parse(version) / 300_000);
  useEffect(() => { let on = true; setHover(null); api<{ readings: Point[] }>(`/containers/${id}`).then((r) => { if (on) setPoints(r.readings.filter((p) => p.fill_percent !== null)); }, () => {}); return () => { on = false; }; }, [id, slot]);
  if (points.length < 2) return null;
  const time = points.map((p) => Date.parse(p.received_at)), t0 = time[0], span = Math.max(1, time[time.length - 1] - t0);
  const x = (i: number) => P + ((time[i] - t0) / span) * (W - 2 * P), y = (v: number) => H - P - (v / 100) * (H - 2 * P), clock = (i: number) => new Date(time[i]).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Amman" });
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; setHover(points.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0)); };
  const end = points.length - 1, at = hover ?? end;
  return <figure dir="ltr">
    <figcaption className="mb-1 flex justify-between gap-2 text-sm text-muted"><span>{t("history")}</span><span className="tabular-nums text-ink">{clock(at)} · {fmt(points[at].fill_percent)}%</span></figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" role="img" aria-label={`${t("history")}: ${fmt(points[0].fill_percent)}% → ${fmt(points[end].fill_percent)}%`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
      <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="#dbe4df" /><line x1={P} x2={W - P} y1={y(threshold)} y2={y(threshold)} stroke="#55665e" strokeDasharray="4 4" /><text x={P} y={y(threshold) + 12} fontSize="10" fill="#55665e">{t("threshold")} {fmt(threshold)}%</text>
      <polyline fill="none" stroke="#0b5a42" strokeWidth="2" strokeLinejoin="round" points={points.map((p, i) => `${x(i)},${y(p.fill_percent!)}`).join(" ")} />
      {hover !== null && <line x1={x(at)} x2={x(at)} y1={P} y2={H - P} stroke="#55665e" />}<circle cx={x(at)} cy={y(points[at].fill_percent!)} r="4" fill="#0b5a42" stroke="#fff" strokeWidth="2" />
    </svg>
    <details className="text-sm"><summary className="text-muted">{t("history_table")}</summary><div className="max-h-40 overflow-auto"><table className="w-full tabular-nums"><thead><tr><th className="text-start">{t("time")}</th><th className="text-end">{t("fill")}</th></tr></thead><tbody>{points.map((p, i) => <tr key={p.received_at}><td>{clock(i)}</td><td className="text-end">{fmt(p.fill_percent)}%</td></tr>)}</tbody></table></div></details>
  </figure>;
}

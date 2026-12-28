import { useCallback, useEffect, useRef, useState } from "react";
import type { Container, Snapshot } from "../../../shared/contract";
import { api } from "../lib/api";
export type Connection = "live" | "polling" | "offline";
const POLL_MS = 5000, SILENCE_MS = 40_000;
/** Snapshot plus live events. If the stream fails, it polls every 5 s until the stream is back. `actor` reopens the stream on login and logout. */
export function useTelemetryStream(actor: string | null | undefined, onAuthExpired: () => void) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [connection, setConnection] = useState<Connection>("polling");
  const offset = useRef(0), expired = useRef(onAuthExpired); expired.current = onAuthExpired;
  const latest = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++latest.current;
    const s = await api<Snapshot>("/snapshot");
    if (n !== latest.current) return; // a newer request is on its way
    offset.current = Date.parse(s.server_time) - Date.now(); setSnapshot(s);
  }, []);
  useEffect(() => {
    if (actor === undefined) return;
    let es: EventSource | null = null, poll: ReturnType<typeof setInterval> | null = null, soon: ReturnType<typeof setTimeout> | null = null, retry: ReturnType<typeof setTimeout> | null = null, closed = false, heard = Date.now();
    const pull = () => refresh().then(() => { if (!closed && poll) setConnection("polling"); }, () => { if (!closed && poll) setConnection("offline"); });
    const startPolling = () => { if (!poll && !closed) { poll = setInterval(pull, POLL_MS); void pull(); } };
    const stopPolling = () => { if (poll) clearInterval(poll); poll = null; };
    const pullSoon = () => { if (!soon) soon = setTimeout(() => { soon = null; void refresh().catch(startPolling); }, 150); };
    const open = () => {
      if (closed) return;
      es?.close(); es = new EventSource("/api/v1/events"); heard = Date.now();
      const on = (type: string, fn: (e: MessageEvent) => void) => es!.addEventListener(type, (e) => { heard = Date.now(); fn(e as MessageEvent); });
      es.onopen = () => { heard = Date.now(); stopPolling(); setConnection("live"); pullSoon(); };
      es.onerror = () => { startPolling(); if (es?.readyState === 2 && !retry) retry = setTimeout(() => { retry = null; open(); }, 10_000); };
      on("container", (e) => { const c = JSON.parse(e.data) as Container; setSnapshot((s) => s && { ...s, containers: s.containers.map((x) => (x.container_id === c.container_id ? c : x)) }); });
      for (const k of ["alerts", "routes", "settings"]) on(k, pullSoon);
      on("ping", () => {});
      on("auth_expired", () => { es?.close(); expired.current(); startPolling(); });
    };
    void pull(); open();
    // A proxy can hold a dead stream open. The server pings every 15 s, so long silence means it is gone.
    const watch = setInterval(() => { if (Date.now() - heard > SILENCE_MS) { startPolling(); open(); } }, 5000);
    const visible = () => { if (document.visibilityState === "visible") pullSoon(); };
    document.addEventListener("visibilitychange", visible);
    return () => { closed = true; es?.close(); stopPolling(); clearInterval(watch); if (soon) clearTimeout(soon); if (retry) clearTimeout(retry); document.removeEventListener("visibilitychange", visible); };
  }, [actor, refresh]);
  return { snapshot, connection, refresh, serverNow: useCallback(() => Date.now() + offset.current, []) };
}

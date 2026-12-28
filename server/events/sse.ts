import type { Request, Response } from "express";
import { sessionAlive } from "../auth/session";
import { listContainers } from "../containers";
import { type Ctx, HttpError } from "../context";
import { log } from "../db";

const MAX_PER_IP = 10;
/** Only `container` events carry data, and that data is public. Everything else tells the client to refetch with its own role. */
export function sseHandler(ctx: Ctx) {
  const perIp = new Map<string, number>(), open = new Set<Response>();
  const handler = (req: Request, res: Response) => {
    const ip = req.ip ?? "unknown", count = perIp.get(ip) ?? 0;
    if (count >= MAX_PER_IP) throw new HttpError(429, "TOO_MANY_STREAMS", "Too many live connections from this address", undefined, 30);
    perIp.set(ip, count + 1); open.add(res);
    const session = req.session;
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    const send = (event: string, data: unknown) => { if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
    res.write("retry: 3000\n\n"); send("ping", { role: session?.role ?? "VIEWER" });
    const expire = () => { send("auth_expired", {}); res.end(); };
    const off = ctx.bus.on((e) => {
      if (e.type === "session_ended") { if (session?.session_id === e.session_id) expire(); }
      else if (e.type === "container") listContainers(ctx.db, "c.container_id = $1", [e.container_id]).then(([c]) => c && send("container", c)).catch((x) => log("sse_error", { message: x.message }));
      else send(e.type, {});
    });
    const ping = setInterval(() => send("ping", {}), 15_000);
    const check = session && setInterval(() => sessionAlive(ctx, session.session_id).then((ok) => { if (!ok) expire(); }).catch(() => {}), ctx.cfg.sseCheckMs);
    res.on("close", () => {
      off(); clearInterval(ping); if (check) clearInterval(check); open.delete(res);
      const n = (perIp.get(ip) ?? 1) - 1; n > 0 ? perIp.set(ip, n) : perIp.delete(ip);
    });
  };
  return { handler, closeAll: () => open.forEach((r) => r.end()), openCount: () => open.size };
}

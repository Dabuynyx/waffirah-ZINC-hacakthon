import { EventEmitter } from "node:events";
export type BusEvent = { type: "container"; container_id: string } | { type: "alerts" | "routes" | "settings" } | { type: "session_ended"; session_id: number };
export class Bus {
  private e = new EventEmitter().setMaxListeners(0);
  emit(v: BusEvent) { this.e.emit("e", v); }
  on(fn: (v: BusEvent) => void) { this.e.on("e", fn); return () => { this.e.off("e", fn); }; }
}

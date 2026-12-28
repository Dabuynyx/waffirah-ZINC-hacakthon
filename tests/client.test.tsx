// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LanguageProvider } from "../client/src/i18n";
import { decodePolyline, provenance } from "../client/src/lib/view";
import { useTelemetryStream } from "../client/src/hooks/useTelemetryStream";
import L from "leaflet";
import { MapView } from "../client/src/components/MapView";
import { Driver } from "../client/src/pages/Driver";
import cache from "../data/amman-road-cache.json";

const T = 1_800_000_000_000, hw = (age: number | null, over = {}) => ({ data_source: "HARDWARE_LIVE" as const, is_hardware_bound: true, health: "ONLINE" as const, last_reading_at: age === null ? null : new Date(T - age * 1000).toISOString(), ...over });
it.each([[0, "LIVE"], [30, "LIVE"], [31, "DELAYED"], [90, "DELAYED"], [91, "OFFLINE"], [null, "OFFLINE"]] as [number | null, string][])("hardware reading aged %s s shows %s, even if the server state is frozen", (age, want) => expect(provenance(hw(age), T)).toBe(want));
it("other sources never look live", () => { expect(provenance(hw(0, { data_source: "SIMULATED" }), T)).toBe("SIMULATED"); expect(provenance(hw(0, { data_source: "REPLAY_FALLBACK" }), T)).toBe("REPLAY"); expect(provenance(hw(null, { data_source: null }), T)).toBe("OFFLINE"); expect(provenance(hw(1, { health: "DELAYED" }), T)).toBe("DELAYED"); });
it("decodes every cached road, ending near the right site", () => { const at = new Map(cache.sites.map((s) => [s.id, s])); for (const [k, l] of Object.entries(cache.legs)) { const p = decodePolyline((l as any).polyline), to = at.get(k.split(">")[1])!; expect(Math.hypot(p.at(-1)![0] - to.lat, p.at(-1)![1] - to.lng)).toBeLessThan(0.001); } });

class FakeES { static all: FakeES[] = []; readyState = 0; onopen: any; onerror: any; l: Record<string, any> = {}; closed = false; constructor(public url: string) { FakeES.all.push(this); } addEventListener(t: string, f: any) { this.l[t] = f; } close() { this.closed = true; this.readyState = 2; } }
let calls: [string, RequestInit][] = [], role = "DRIVER", fail = false;
const stop = { stop_id: 7, container_id: "BIN-03", stop_sequence: 1, name_en: "Cafe", name_ar: "مقهى", lat: 31.95, lng: 35.9, waste_stream: "ORGANIC", snapshot_fill_pct: 80, snapshot_weight_kg: 30, weight_is_estimated: false, trigger_reasons: ["VOLUME"], priority: 1, picked_up_at: null, exception: null };
const snap = () => ({ contract_version: "1.0.0", server_time: new Date().toISOString(), role, replay_mode: false, replay_source: null, simulator_running: true, settings: {}, containers: [{ container_id: "BIN-01", fill_percent: 1 }], alerts: [], routes: [{ route_id: 1, vehicle_id: "VAN-01", total_distance_km: 9, stops: [stop] }], vehicles: [{ vehicle_id: "VAN-01", label_en: "Van", label_ar: "فان", compartment_mode: "SINGLE_STREAM", compartments: [], load: [], max_volume_liters: 100, max_weight_kg: 100 }] });
beforeEach(() => {
  calls = []; role = "DRIVER"; fail = false; FakeES.all = []; vi.stubGlobal("EventSource", FakeES); localStorage.clear();
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => { calls.push([url, init]); if (fail) throw new TypeError("offline"); const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status }); if (url.endsWith("/auth/me")) return json({ role, actor_id: role === "VIEWER" ? null : "DRV-01" }); if (url.endsWith("/snapshot")) return json(snap()); return json({ ok: true }); });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const count = (p: string) => calls.filter(([u]) => u.endsWith(p)).length;

it("falls back to 5 s polling, reports offline, and returns to live", async () => {
  vi.useFakeTimers(); const expired = vi.fn();
  function Probe() { const s = useTelemetryStream(null, expired); return <p>{s.connection} {s.snapshot?.containers[0].fill_percent}</p>; }
  const { container } = render(<Probe />); const es = FakeES.all[0]; expect(es.url).toBe("/api/v1/events");
  await act(async () => { es.onopen(); await vi.advanceTimersByTimeAsync(200); }); expect(container.textContent).toBe("live 1"); const n = count("/snapshot"); await act(() => vi.advanceTimersByTimeAsync(20_000)); expect(count("/snapshot")).toBe(n);
  act(() => es.l.container({ data: '{"container_id":"BIN-01","fill_percent":42}' })); expect(container.textContent).toBe("live 42");
  await act(async () => { es.onerror(); await vi.advanceTimersByTimeAsync(10_100); }); expect(container.textContent).toContain("polling"); expect(count("/snapshot")).toBe(n + 3);
  fail = true; await act(() => vi.advanceTimersByTimeAsync(5000)); expect(container.textContent).toContain("offline");
  fail = false; await act(async () => { FakeES.all.at(-1)!.onopen(); await vi.advanceTimersByTimeAsync(200); }); expect(container.textContent).toContain("live");
  const before = FakeES.all.length; await act(() => vi.advanceTimersByTimeAsync(46_000)); expect(FakeES.all.length).toBeGreaterThan(before); // silent stream is replaced
  act(() => FakeES.all.at(-1)!.l.auth_expired({ data: "{}" })); expect(expired).toHaveBeenCalled();
});
it("driver page: confirm and missed pickup use the documented endpoints with the CSRF header, and store no token", async () => {
  render(<LanguageProvider><Driver /></LanguageProvider>); fireEvent.click(await screen.findByText("Confirm pickup")); await waitFor(() => expect(count("/driver/stops/7/confirm")).toBe(1));
  const [, init] = calls.find(([u]) => u.endsWith("/confirm"))!; expect(init.method).toBe("POST"); expect((init.headers as any)["X-Requested-With"]).toBe("Waffirha");
  expect((screen.getByText("Google Maps") as HTMLAnchorElement).href).toBe("https://www.google.com/maps/dir/?api=1&destination=31.95,35.9&travelmode=driving");
  await waitFor(() => expect((screen.getByText("Can't collect") as HTMLButtonElement).disabled).toBe(false)); fireEvent.click(screen.getByText("Can't collect")); fireEvent.click(screen.getByText("Access blocked")); await waitFor(() => expect(count("/driver/stops/7/exception")).toBe(1)); expect(calls.find(([u]) => u.endsWith("/exception"))![1].body).toBe('{"reason":"BLOCKED_ACCESS"}');
  expect(Object.keys(localStorage)).toEqual(["lang"]); fireEvent.click(screen.getByText("العربية")); expect(document.documentElement.dir).toBe("rtl"); expect(screen.getByText("مقهى")).toBeTruthy();
});
it("asks for login again when the session ends mid-shift", async () => { render(<LanguageProvider><Driver /></LanguageProvider>); await screen.findByText("Confirm pickup"); role = "VIEWER"; act(() => FakeES.all.at(-1)!.l.auth_expired({ data: "{}" })); expect(await screen.findByText(/Your session ended/)).toBeTruthy(); });
it("map keeps Leaflet's classes when images fail and come back", () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }); const make = vi.spyOn(L, "tileLayer");
  render(<LanguageProvider><MapView containers={[]} routes={[]} fixed={null} showPlan selected={null} onSelect={() => {}} now={T} /></LanguageProvider>);
  const box = screen.getByRole("region"), tiles = make.mock.results[0].value as L.TileLayer; make.mockRestore(); expect(box.className).toContain("leaflet-container");
  act(() => { for (let i = 0; i < 3; i++) tiles.fire("tileerror"); }); expect(screen.getByRole("status").textContent).toContain("Map images are unavailable"); expect(box.className).toContain("leaflet-container");
  act(() => { tiles.fire("tileload"); }); expect(screen.queryByRole("status")).toBeNull(); expect(box.className).toContain("leaflet-container");
});

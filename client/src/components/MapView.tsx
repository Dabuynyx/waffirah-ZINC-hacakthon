import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import type { Comparison, Container, Route, RouteLeg } from "../../../shared/contract";
import { useLang } from "../i18n";
import { decodePolyline, provenance, STREAM } from "../lib/view";

// OpenStreetMap standard tiles: fine for a demo or small pilot, not for heavy traffic (operations.osmfoundation.org/policies/tiles).
// CARTO tiles now need an API key. The server's img-src policy must allow whichever host is used here.
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
interface Props { containers: Container[]; routes: Route[]; fixed: Comparison["baseline"]["routes"] | null; showPlan: boolean; selected: string | null; onSelect: (id: string) => void; now: number }
export function MapView({ containers, routes, fixed, showPlan, selected, onSelect, now }: Props) {
  const { t, lang } = useLang(), box = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), pins = useRef<L.LayerGroup | null>(null), lines = useRef<L.LayerGroup | null>(null), fitted = useRef(false);
  const [noTiles, setNoTiles] = useState(false), pick = useRef(onSelect); pick.current = onSelect;
  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, center: [31.96, 35.88], zoom: 12, scrollWheelZoom: true }); map.current = m;
    L.control.zoom({ position: "bottomright" }).addTo(m);
    let failed = 0; // Leaflet adds its own classes to this element, so its className must never change.
    const tiles = L.tileLayer(TILE_URL, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' });
    tiles.on("tileload", () => { failed = 0; setNoTiles(false); }); tiles.on("tileerror", () => { if (++failed >= 3) setNoTiles(true); });
    tiles.addTo(m); lines.current = L.layerGroup().addTo(m); pins.current = L.layerGroup().addTo(m);
    const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(box.current!);
    return () => { ro.disconnect(); m.remove(); map.current = null; fitted.current = false; };
  }, []);
  // The age check runs every second, but the pins are redrawn only when what they show changes.
  const look = containers.map((c) => [c.container_id, c.waste_stream, c.collection_required, provenance(c, now), c.condition_state, Math.round(c.fill_percent ?? -1)].join()).join("|");
  useEffect(() => {
    const g = pins.current!; g.clearLayers();
    for (const c of containers) {
      const s = STREAM[c.waste_stream], p = provenance(c, now), hw = c.is_hardware_bound, size = hw ? 36 : 28, name = lang === "ar" ? c.name_ar : c.name_en;
      const cls = ["pin", c.collection_required ? "collect" : "idle", hw ? "hardware" : "", p === "LIVE" ? "live" : "", c.container_id === selected ? "selected" : ""].join(" ");
      const text = `${c.container_id} ${name} · ${t(p)} · ${t(c.condition_state)}${c.fill_percent === null ? "" : ` · ${Math.round(c.fill_percent)}%`}`;
      const m = L.marker([c.lat, c.lng], { icon: L.divIcon({ className: "", iconSize: [size, size], html: `<div class="${cls}" style="background:${s.color};width:${size}px;height:${size}px">${s.letter}</div>` }), alt: text, title: text, keyboard: true, zIndexOffset: hw ? 1000 : c.collection_required ? 500 : 0 }).on("click", () => pick.current(c.container_id));
      if (noTiles) m.bindTooltip(c.container_id, { permanent: true, direction: "bottom", offset: [0, 12] });
      g.addLayer(m);
    }
    if (!fitted.current && containers.length) { map.current!.fitBounds(L.latLngBounds(containers.map((c) => [c.lat, c.lng])), { padding: [44, 44] }); fitted.current = true; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [look, selected, lang, noTiles]);
  const version = routes.map((r) => `${r.route_id}:${r.stops.map((s) => !!s.picked_up_at)}`).join() + showPlan + (fixed?.map((f) => f.distance_km).join() ?? "");
  useEffect(() => {
    const g = lines.current!; g.clearLayers();
    const draw = (l: RouteLeg, o: L.PolylineOptions) => { if (l.polyline) g.addLayer(L.polyline(decodePolyline(l.polyline), { interactive: false, ...o })); };
    let depot: [number, number] | null = null;
    fixed?.forEach((f) => f.geometry.forEach((l) => draw(l, { color: "#6b7772", weight: 3, dashArray: "6 7", opacity: 0.85 })));
    for (const r of routes) {
      const stream = new Map(r.stops.map((s) => [s.container_id, s]));
      if (showPlan) r.geometry.forEach((l) => { const s = stream.get(l.to); draw(l, { color: "#fff", weight: 7, opacity: 0.9 }); draw(l, { color: s ? STREAM[s.waste_stream].color : "#15231d", weight: 4, opacity: s?.picked_up_at || s?.exception ? 0.35 : 0.95 }); });
      const first = r.geometry[0]?.polyline; if (first) depot = decodePolyline(first)[0];
    }
    if (depot) g.addLayer(L.marker(depot, { interactive: false, title: t("depot"), alt: t("depot"), icon: L.divIcon({ className: "", iconSize: [26, 26], html: '<div class="pin" style="background:#15231d;width:26px;height:26px;border-radius:5px">⌂</div>' }) }));
  }, [version, lang]);
  const missing = showPlan && routes.some((r) => r.geometry_quality === "DEGRADED_GEOMETRY");
  return <div className="relative h-full">
    <div ref={box} dir="ltr" role="region" aria-label={t("map")} data-no-tiles={noTiles || undefined} className="map h-full w-full" />
    {(noTiles || missing) && <p role="status" className="absolute inset-x-3 top-3 z-[500] rounded-lg bg-white/95 px-3 py-2 text-sm shadow">{t(noTiles ? "map_fallback" : "missing_road")}</p>}
  </div>;
}

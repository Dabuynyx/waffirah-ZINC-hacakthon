// Builds data/amman-road-cache.json: a 20x20 road matrix plus one road polyline per ordered pair.
// Source: public OSRM server over OpenStreetMap (ODbL). Needs no key. ~11 requests at 1 per second.
// Production refresh with an ORS key: scripts/precache-ors.ts.
import { readFileSync, writeFileSync } from "node:fs";
const BASE = "https://router.project-osrm.org";
const { sites, verification } = JSON.parse(readFileSync("data/amman-sites.json", "utf8"));
const n = sites.length;
const coord = (s) => `${s.lng},${s.lat}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path) {
  const res = await fetch(BASE + path, { headers: { "User-Agent": "road-cache-builder/1.0" }, signal: AbortSignal.timeout(20000) });
  const body = await res.json();
  if (body.code !== "Ok") throw new Error(`OSRM ${res.status} ${body.code} ${body.message ?? ""}`);
  return body;
}
function encode(points) {
  let out = "", pLat = 0, pLng = 0;
  const enc = (v) => { v = v < 0 ? ~(v << 1) : v << 1; let s = ""; while (v >= 32) { s += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } return s + String.fromCharCode(v + 63); };
  for (const [lng, lat] of points) { const a = Math.round(lat * 1e5), b = Math.round(lng * 1e5); out += enc(a - pLat) + enc(b - pLng); pLat = a; pLng = b; }
  return out;
}
// Douglas-Peucker in degrees; 0.00006 is about 6 m, invisible at city zoom.
function simplify(p, eps = 0.00006) {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1]; let max = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const [x, y] = p[i], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    const d = Math.hypot(x - ax - t * dx, y - ay - t * dy); if (d > max) { max = d; at = i; }
  }
  return max <= eps ? [p[0], p[p.length - 1]] : [...simplify(p.slice(0, at + 1), eps).slice(0, -1), ...simplify(p.slice(at), eps)];
}
const table = await get(`/table/v1/driving/${sites.map(coord).join(";")}?annotations=distance,duration`);
// Eulerian circuit over the complete digraph covers all n(n-1) ordered legs exactly once.
const next = sites.map((_, i) => sites.map((_, j) => j).filter((j) => j !== i));
const stack = [0], circuit = [];
while (stack.length) { const v = stack[stack.length - 1]; next[v].length ? stack.push(next[v].pop()) : circuit.push(stack.pop()); }
circuit.reverse();
const legs = {};
for (let i = 0; i < circuit.length - 1; i += 39) {
  await sleep(1100);
  const part = circuit.slice(i, i + 40);
  const { routes } = await get(`/route/v1/driving/${part.map((k) => coord(sites[k])).join(";")}?steps=true&geometries=geojson&overview=false&continue_straight=false`);
  routes[0].legs.forEach((leg, k) => {
    const a = part[k], b = part[k + 1], pts = [];
    for (const s of leg.steps) for (const c of s.geometry.coordinates) { const l = pts[pts.length - 1]; if (!l || l[0] !== c[0] || l[1] !== c[1]) pts.push(c); }
    legs[`${sites[a].id}>${sites[b].id}`] = { distance_m: Math.round(leg.distance), duration_s: Math.round(leg.duration), polyline: encode(simplify(pts)) };
  });
  console.log(`legs ${Object.keys(legs).length}/${n * (n - 1)}`);
}
const snapped = sites.map((s, i) => ({ id: s.id, lat: +table.sources[i].location[1].toFixed(6), lng: +table.sources[i].location[0].toFixed(6), snap_m: Math.round(table.sources[i].distance) }));
let worst = 0;
for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) worst = Math.max(worst, Math.abs(table.distances[i][j] - legs[`${sites[i].id}>${sites[j].id}`].distance_m));
console.log("max table-vs-leg difference (m):", Math.round(worst), "| max snap (m):", Math.max(...snapped.map((s) => s.snap_m)));
writeFileSync("data/amman-road-cache.json", JSON.stringify({ source: "OSRM public server / OpenStreetMap contributors (ODbL)", profile: "driving (car, no live traffic)", generated_at: new Date().toISOString(), verification, sites: snapped, legs }) + "\n");

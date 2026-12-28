// Rebuilds data/amman-road-cache.json with OpenRouteService. Needs ORS_API_KEY and takes about 11 minutes (40 requests a minute).
// The committed cache came from OSRM and works without a key. New databases use the new file. Existing ones keep their rows until those are cleared.
import { writeFileSync } from "node:fs";
import { roadCache } from "../server/db/seed";
import { fetchLeg } from "../server/routing/ors";
const key = process.env.ORS_API_KEY; if (!key) throw new Error("ORS_API_KEY is required");
const cache = roadCache(), sites = new Map(cache.sites.map((s) => [s.id, s])), legs: typeof cache.legs = {};
const options = { key, baseUrl: process.env.ORS_BASE_URL || "https://api.openrouteservice.org", locate: (id: string) => sites.get(id)! };
let n = 0;
for (const name of Object.keys(cache.legs)) {
  const [from, to] = name.split(">"), started = Date.now();
  legs[name] = await fetchLeg(from, to, options, AbortSignal.timeout(15_000));
  if (++n % 20 === 0) console.log(`${n} of ${Object.keys(cache.legs).length}`);
  await new Promise((r) => setTimeout(r, Math.max(0, 1600 - (Date.now() - started))));
}
// Written only when every leg succeeded, so a failure never leaves half a cache.
writeFileSync("data/amman-road-cache.json", JSON.stringify({ ...cache, source: "OpenRouteService", generated_at: new Date().toISOString(), legs }));

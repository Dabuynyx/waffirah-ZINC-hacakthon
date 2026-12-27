# 04 — Routing Optimization, Mapping & Operational Intelligence

> **Core Engineering Principle:** Drawing straight lines between map pins is **not** route optimization. WAFFIRHA models a true **Selective Heterogeneous Capacitated Vehicle Routing Problem with Skills (CVRP-S)** over Amman's real road network—and uses deterministic math/OR instead of forced "AI."

---

## 1. Multi-Waste Collection Problem Formulation (`CVRP-S`)

A credible multi-waste optimizer must model four operational constraints simultaneously:

1. **Waste-Stream Compatibility (`skills`):**
   - Separated recyclables (`CARDBOARD`, `PLASTIC_METAL`) **must not** be mixed into a wet `ORGANIC` / `GENERAL` compactor (prevents cross-contamination and preserves recycling resale value).
   - Modeled as numeric/categorical skill tags on both jobs (containers) and vehicles: e.g., `1 = ORGANIC`, `2 = CARDBOARD`, `3 = PLASTIC_METAL`, `4 = GENERAL`.
2. **Dual-Trigger + Hygiene Stop Selection (Selective Routing):**
   Container $i$ is included in today's optimization run if **any** of the following triggers fires:
   - **Volume Trigger:** `fill_percent >= fill_threshold_pct` (e.g., ≥75% for recyclables, ≥80% for general)
   - **Weight Trigger:** `weight_kg >= weight_threshold_kg` (e.g., heavy wet organics / glass reaching lift or payload limits even at 40% fill)
   - **Predictive Trigger:** `eta_hours_to_full <= planning_horizon_hours` (e.g., forecasted to overflow within 6–8 hours—bundle it *now* instead of sending a second emergency trip)
   - **Hygiene / Odor Trigger:** `hours_since_last_pickup >= max_hygiene_hours` (critical for wet organic waste in Amman's hot summers, e.g., max 24–36 hours even if only 35% full!)
3. **Multi-Dimensional Vehicle Capacity (`capacity: [volume_L, weight_kg]`):**
   - Bulky cardboard exhausts **volume** first; wet organic/glass waste exhausts **weight** first. Every vehicle declares `[max_volume_liters, max_weight_kg]`.
4. **Operational Realism:**
   - **Start/End Depot** (e.g., private contractor yard or GAM transfer station / Al-Ghabawi corridor).
   - **Stop Service Duration** (e.g., 180–300 s per bin for lifting/loading/compaction).
   - **Priority Scoring** for tight shift windows: `P1 Critical` (overflow/heavy), `P2 Scheduled` (≥75%), `P3 Proactive` (forecasted soon).

---

## 2. Routing Engine & Mapping Provider Comparison

| Platform / Engine | Free Tier & Limits | Multi-Dimensional Capacities | Waste-Stream Skills | Self-Hostable Post-Hackathon | Real Road Network | Verdict |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **OpenRouteService (ORS) Optimization API (`VROOM`)** | **Free Standard tier:** **500 req/day, 40 req/min**; max **50 jobs / 3 vehicles** per request *(Matrix V2: 500/day, max 3,500 elements; Directions V2: 2,000/day, max 50 waypoints)* | **Yes** (`[vol, wt]`) | **Yes** (`skills[]`) | **Yes** (Docker: ORS + VROOM) | Yes (OpenStreetMap) | **PRIMARY CHOICE** *(18 bins, 2–3 vehicles, 20×20 = 400 matrix elements fits comfortably!)* |
| **OSRM** | Free open-source (no official hosted SLA; demo server rate-limited) | No *(TSP `trip` only)* | No *(needs VROOM wrapper)* | Yes (C++) | Yes (OSM) | Skip hosted; viable paired with VROOM post-hackathon. |
| **Mapbox Optimization API** | Free monthly credits (higher stop count ~100+) | Limited / Basic | Limited / Custom | No (Proprietary) | Yes (Proprietary + traffic) | Stronger visual maps, weaker native multi-waste VRP. |
| **Google Routes / Cloud Fleet Routing** | $200/mo free credit (card required), expensive at scale | Yes (Enterprise) | Yes (Enterprise) | No (Proprietary) | Yes (Live Google traffic) | Overkill & billing risk for a 14-day hackathon. |

### Mapping UI Layer Recommendation
- **Leaflet + OpenStreetMap / CARTO Voyager tiles** (client-side rendering).
- **Why:** Zero API billing card required, lightweight on mobile drivers' browsers, crisp English/Arabic Amman street & neighborhood coverage, native GeoJSON polyline rendering for comparing **Fixed Baseline** (dashed grey) vs. **Optimized Route** (solid color per waste stream).

---

## 3. Resilience Strategy: Cached Amman Road Matrix + Cached Route Geometry

> [!CAUTION]
> **Never make your live hackathon pitch depend solely on an external free-tier API call succeeding during judging—and NEVER draw straight lines between pins in offline fallback!** A distance matrix alone cannot reproduce realistic road routes on a map.

During Day 8, pre-fetch and store **two artifacts** in PostgreSQL:
1. **The 20×20 Amman Road Distance & Duration Matrix** (from ORS Matrix API) across all 18 demo containers + 2 depots.
2. **Usable Road-Network Route Geometry (Encoded Polylines / GeoJSON)** (from ORS Directions API) for the Fixed Baseline route and key pairwise road legs between adjacent Amman zone hubs.

### Distance & Time Distinction (Must Be Explicit in UI)
- **Straight-line (Haversine) distance:** Never used for routing or savings claims.
- **Road-network distance (km):** Computed over OpenStreetMap Amman roads via ORS (used for both Baseline and Optimized routes).
- **Estimated driving + service time (min):** Road travel time + fixed service duration per stop (e.g., 4 min/bin).
- **Actual traveled distance:** Only available post-hackathon via real truck GPS/odometer telemetry (never claimed during demo).

### Two-Tier Execution Flow on Every Route Recalculation
1. **Primary (`ORS_VROOM`):** Call ORS Optimization API with a **3-second timeout**. Persist routes + decoded road polylines (`solver_source = 'ORS_VROOM'`). Strict rule: **never assign a container to a vehicle unless the vehicle's `waste_skills` explicitly includes the container's `waste_stream`.**
2. **Automatic Fallback (`CACHED_2OPT`):** If ORS times out, rate-limits, or venue internet hiccups, run an in-backend deterministic **Waste-Stream Partitioned Capacitated Nearest-Neighbor + 2-Opt** solver over the cached real Amman road matrix, stitching the **cached road-network polylines** so the map still displays real Amman streets (`solver_source = 'CACHED_2OPT'`).

---

## 4. Honest Fixed vs. Optimized Route Comparison Methodology

To avoid rigged "apples-to-oranges" charts, enforce these exact rules:

| Comparison Control | Fixed Baseline Route | WAFFIRHA Optimized Route |
| :--- | :--- | :--- |
| **Underlying Distance/Time Matrix** | Same Amman road matrix (ORS) | Same Amman road matrix (ORS) |
| **Start / End Depot** | Same depot coordinates | Same depot coordinates |
| **Vehicle Class & Fuel Profile** | Same `fuel_l_per_100km` & `idle_pto_l_per_stop` | Same `fuel_l_per_100km` & `idle_pto_l_per_stop` |
| **Stop Service Time** | Same minutes/bin (e.g., 4 min) | Same minutes/bin (e.g., 4 min) |
| **Stops Visited** | **All $N$ containers** in static zone order (regardless of fill) | **Only triggered containers** (volume / weight / forecast / hygiene), grouped by waste stream |
| **Dashboard Label** | *"Static Fixed Schedule (Modeled Baseline)"* | *"WAFFIRHA Dynamic Plan (Modeled Estimate)"* |

---

## 5. AI vs. Deterministic Engineering (Anti-AI-Washing Verdict)

The brief asks whether AI/ML meaningfully improves this platform. **Engineering verdict: do NOT force an LLM or heavy neural network into the critical path.** Deterministic Operations Research + lightweight statistical forecasting beats hype-driven AI inside a 14-day build:

| Capability | Recommended Technique | Should We Build in 14 Days? | Honest Rationale |
| :--- | :--- | :---: | :--- |
| **Fill % & Weight Thresholding** | Deterministic rules | **Yes (Core)** | Exact, explainable, auditable, zero hallucinations. |
| **Multi-Waste Priority & Routing** | VROOM (`CVRP-S`) + 2-Opt fallback | **Yes (Core)** | LLMs are notoriously poor at TSP/VRP arithmetic; OR solvers find optimal/near-optimal routes in milliseconds. |
| **Fuel, JOD & CO₂ Accounting** | Explicit parametric formulas | **Yes (Core)** | Financial numbers must be 100% reproducible and auditable. |
| **Time-to-Overflow Forecasting (`ETA_full`)** | **Weighted Linear Regression / EMA** over recent readings | **Yes (High Value)** | Smooth, fast, interpretable per-bin fill rate (`%/hr`, `kg/hr`). Needs no GPU training dataset—works live within minutes on demo data and historical curves! |
| **Anomaly Detection** | **Physics-based Rules + Z-Score** | **Yes (High Value)** | Catches: (a) *fill jumps >40% with Δweight ≈ 0* → dusty/blocked ToF lens or hanging bag; (b) *weight drops sharply without driver pickup confirmation* → unauthorized dumping/scavenging; (c) *heartbeat timeout* → dead node. |
| **Deep Learning (LSTM / Prophet / Computer Vision)** | Neural networks | **NO — Skip** | Requires months of labeled real-world Jordanian bin history or an extra camera sensor; adds cost & complexity with zero verifiable lift in 14 days. |
| **LLM Natural-Language Shift Briefing** | Read-only prompt over pre-computed SQL JSON | **Optional (Day 11+ only)** | Nice UX bonus (*"Summarize today's Amman North shift in Arabic"*), strictly grounded in SQL outputs — **never** allowed to calculate routes, weights, or JOD savings. |

### Post-Hackathon AI Roadmap (Once 6+ Months of Real Data Exist)
- **Seasonal & Event Demand Forecasting:** Predict Ramadan, Eid, university exam weeks, and weekend spikes (when GAM notes dramatic surges to 3,000–4,000+ tons/day).
- **Dynamic Waste-Composition Estimation:** Infer approximate material class from multi-reading density curves ($\Delta \text{mass} / \Delta \text{volume}$).

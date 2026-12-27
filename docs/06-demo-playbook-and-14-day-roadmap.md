# 06 — Live Demo Playbook & 14-Day Execution Roadmap

> **Hackathon Reality:** A live IoT demonstration fails most often not because of code bugs, but because of **venue Wi-Fi, sleeping cloud containers, black trash bags, power-bank auto-shutoff, or loose jumper wires**. This playbook neutralizes every failure mode ahead of time.

---

## 1. Feasibility & Failure-Mode Matrix (7-Step Live Demo Sequence)

**Target End-to-End Latency (Object Drop → Updated Route & Savings on Screen):** **3–8 seconds**.

| # | Live Demo Step | Target Timing | Likely Failure Mode | Concrete Mitigation |
| :---: | :--- | :---: | :--- | :--- |
| **1** | Judge places object inside physical prototype (`BIN-01`) | ~0.5 s | Crumpled object tilts off to side outside VL53L0X cone; dark bag absorbs 940 nm IR | **White/light liner** inside bin; **20–25 cm narrow opening**; demo with **light-colored cardboard box** + **water bottle**. |
| **2** | `VL53L0X` + `HX711` measure fill & weight | ~1.0–1.5 s | Load cell plates touch (bypass); zero drift from warm-up; jittery Wi-Fi spike | Z-cantilever standoff check on setup; **10-min warm-up**; 10 Hz HX711 + **10-sample median filter**; **100 nF cap**; one-click admin Tare button. |
| **3** | `ESP32` posts JSON over HTTPS to Replit | ~0.3–1.0 s | **Venue Wi-Fi is 5 GHz-only or captive-portal blocked!** Or Replit Autoscale sleeps (timeout) | **Mandatory dedicated 2.4 GHz mobile hotspot** (phone #1) for ESP32 + demo laptop; **Replit Reserved VM** active 48h prior; retry backoff loop; USB wall adapter (no power-bank shutoff!). |
| **4** | Dashboard updates `BIN-01` card & map pin via SSE | ~0.2–0.5 s | Venue proxy kills SSE stream | Native `EventSource` reconnect + automatic **5 s REST polling fallback**. |
| **5** | Platform evaluates multi-waste collection trigger | <50 ms | Misconfigured threshold keeps bin "OK" after dropping box | Verify `empty_mm` / `full_mm` calibration **server-side** in PostgreSQL during booth setup without reflashing ESP32. |
| **6** | Route optimizer recalculates dynamic multi-waste route | ~0.5–2.0 s | ORS free-tier API slow, down, or rate-limited | **3 s timeout** → seamless automatic fallback to **cached 20×20 Amman road matrix + local 2-Opt solver**. |
| **7** | Dashboard updates modeled fuel, JOD & CO₂ savings | <50 ms | Judges question whether numbers are real | Clear UI badge: ***"Modeled Amman Road-Network Estimate (0.900 JOD/L Diesel)"*** + `BIN-01` green **`LIVE HARDWARE`** vs. `BIN-02..18` blue **`SIMULATED`**. |

### Total Outage Escape Hatch (`REPLAY_FALLBACK`)
If hardware is physically damaged or cellular signal dies completely inside the venue, an admin-only toggle switches `BIN-01` to **`REPLAY_FALLBACK`** (replays a real pre-recorded hardware session) with an **honest amber banner** stating replay mode is active. *Never disguise simulated replay data as live hardware.*

---

## 2. Two-Object Physical Judging Script (90 Seconds)

Designed to make WAFFIRHA's **multi-waste volume-vs-mass intelligence** unforgettable in front of judges:

1. **Empty State (Baseline):** Point to `BIN-01` on the dashboard showing pulsing green **`LIVE HARDWARE`**, ~0–5% fill, ~0.00 kg, status **`OK`** (skipped by today's route!).
2. **Action 1 — Bulky, Lightweight Waste (Volume Trigger):** Drop a **lightweight empty white/brown cardboard box** into `BIN-01`.
   - *Result (~4–6 s later):* Fill jumps to **~70–80%**, Weight moves only **+0.15 kg**.
   - *Dashboard Story:* Classifies **`Bulky Lightweight`**, triggers **Volume-Based Pickup**, dynamically adds `BIN-01` to the **Recyclables Van** route on the live Amman map!
3. **Action 2 — Dense, Heavy Waste (Weight Trigger):** Add an **unopened 2.0 L water bottle** (representing wet organic/glass waste).
   - *Result (~4–6 s later):* Weight jumps **+2.00 kg** (crossing the weight threshold!).
   - *Dashboard Story:* Escalates priority to **`P1 Urgent (Weight Threshold)`**, recalculates optimal route order, updates driver's mobile PWA stop list live, and displays updated **modeled fuel/JOD/CO₂ delta**.
4. **Bonus Anomaly Moment (Optional):** Hold a flat hand right below the lid without adding weight. Fill jumps toward ~95% while weight stays unchanged → fires **`LENS_ANOMALY / Inspect Container`** alert instead of blindly dispatching a truck!

---

## 3. Designed 18-Container Amman Demo Network

> **Note:** Exact street-pin coordinates (`lat`/`lng`) should be picked cleanly on OpenStreetMap/Leaflet on Day 1 so every pin sits on a valid road-accessible entrance. Only `BIN-01` is bound to physical hardware; `BIN-02`–`BIN-18` are clearly labeled **`SIMULATED`**.

| Bin ID | Amman Zone / Landmark | Waste Stream | Provenance | Initial Demo Fill % | Initial Weight | Collection Trigger State |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **`BIN-01`** | **ZINC / King Hussein Business Park** | `CARDBOARD` | 🟢 **LIVE HARDWARE** | ~5% (live) | ~0.0 kg (live) | Ready for judge drop! |
| `BIN-02` | KHBP Building 23 Courtyard | `ORGANIC` | 🔵 Simulated | 84% | 29.5 kg | Triggered (Vol + Wt) |
| `BIN-03` | University of Jordan — Main Gate | `PLASTIC_METAL` | 🔵 Simulated | 78% | 6.8 kg | Triggered (Bulky Vol) |
| `BIN-04` | University of Jordan — Engineering | `CARDBOARD` | 🔵 Simulated | 32% | 3.1 kg | **Skipped** (Low) |
| `BIN-05` | University of Jordan — Cafeteria | `ORGANIC` | 🔵 Simulated | 48% | 34.0 kg | **Triggered (Weight!)** |
| `BIN-06` | Abdali Boulevard — North Plaza | `PLASTIC_METAL` | 🔵 Simulated | 88% | 8.2 kg | Triggered (Vol) |
| `BIN-07` | Abdali Mall — Service Dock | `CARDBOARD` | 🔵 Simulated | 91% | 14.5 kg | Triggered (Urgent) |
| `BIN-08` | Abdali Mall — Food Court | `ORGANIC` | 🔵 Simulated | 36% | 11.2 kg | **Skipped** (Low) |
| `BIN-09` | Mecca Street — Commercial Hub A | `GENERAL` | 🔵 Simulated | 28% | 10.4 kg | **Skipped** (Low) |
| `BIN-10` | Mecca Street — Electronics Row | `CARDBOARD` | 🔵 Simulated | 76% | 9.0 kg | Triggered (Vol) |
| `BIN-11` | Taj Mall — Abdoun Rear Bay | `ORGANIC` | 🔵 Simulated | 82% | 31.8 kg | Triggered (Urgent) |
| `BIN-12` | Taj Mall — Parking Level 1 | `PLASTIC_METAL` | 🔵 Simulated | 41% | 3.6 kg | **Skipped** (Low) |
| `BIN-13` | City Mall — Dabouq West | `CARDBOARD` | 🔵 Simulated | 22% | 2.4 kg | **Skipped** (Low) |
| `BIN-14` | Al-Hussein Medical City Area | `GENERAL` | 🔵 Simulated | 86% | 38.4 kg | Triggered (Urgent) |
| `BIN-15` | Khalda Main St — Plaza | `GENERAL` | 🔵 Simulated | 34% | 12.1 kg | **Skipped** (Low) |
| `BIN-16` | Sweifieh — Wakalat St | `PLASTIC_METAL` | 🔵 Simulated | 79% | 7.1 kg | Triggered (Vol) |
| `BIN-17` | Rainbow St — Jabal Amman | `ORGANIC` | 🔵 Simulated | 55% | 26.5 kg | Triggered (Hygiene/Wt) |
| `BIN-18` | 7th Circle — Business Strip | `GENERAL` | 🔵 Simulated | 19% | 6.8 kg | **Skipped** (Low) |

*Resulting demo story:* Out of **18 total containers**, only **10 containers** initially need pickup (**8 skipped** — clearly demonstrating why fixed schedules waste fuel!). Partitioned across **2–3 simulated vehicles**:
- **Vehicle 1 — Recycling Van** (`CARDBOARD`, `PLASTIC_METAL`, `16 L/100km`)
- **Vehicle 2 — Compactor Truck** (`ORGANIC`, `GENERAL`, `70 L/100km`)
- **Depot:** Amman Central Yard (e.g., Sports City / Sahab transfer corridor)

---

## 4. Feature Prioritization (MoSCoW — 14-Day Scope Control)

**North Star:** *Collect only the containers that actually need collection, group them by waste type, and help fleets reduce unnecessary trips and costs.*

| Priority | Features |
| :--- | :--- |
| **MUST HAVE** *(Core Demo)* | 18-bin Amman map (Leaflet + OSM) with waste-stream filter; `POST /api/v1/telemetry` + `X-Device-Key` auth + server-side calibration; live `BIN-01` ESP32 (`VL53L0X` + `HX711`) integration; strict `LIVE HARDWARE` vs `SIMULATED` vs `OFFLINE` badges; `ORS VROOM` multi-waste routing + cached matrix/polyline fallback; Fixed vs. Optimized route comparison + transparent JOD/L/CO₂ calculator; Driver Mobile PWA (`/driver`) with Google Maps deep link + Confirm/Missed Pickup; Replit `Reserved VM` deployment. |
| **SHOULD HAVE** *(High Value)* | 10-state condition & lens-obstruction anomaly badges; linear-regression `ETA_full` overflow forecast; vehicle capacity tracking (`kg` + `L`) + depot unload button; Arabic/English key labels for drivers; `REPLAY_FALLBACK` admin escape hatch; ≥10-person real-user testing fixes. |
| **COULD HAVE** *(If Ahead on Day 11)* | CSV export of route comparisons; read-only Arabic/English LLM shift summary strictly grounded in SQL aggregates; historical 7-day fill trend charts. |
| **DEFER** *(Post-Hackathon)* | Native iOS/Android apps; computer-vision waste sorting; MQTT/LoRaWAN outdoor hardware; live driver GPS tracking; multi-tenant enterprise billing. |

## 5. Demonstration Validation Checklist (Run on Day 13)

Before judging, verify every single check passes with zero manual faking:
- [ ] **Check 1 (Sensor → Correct Bin):** Placing box in physical `BIN-01` updates *only* `BIN-01` in PostgreSQL and UI within 3–8 s.
- [ ] **Check 2 (Trigger Accuracy):** Crossing `fill_threshold` (box) or `weight_threshold` (2 L bottle) flips `BIN-01` to `COLLECTION_REQUIRED` with the right trigger reason.
- [ ] **Check 3 (Route Recalculation):** Optimizer adds `BIN-01` **only** to a waste-compatible vehicle and updates road polylines (verified both online via `ORS_VROOM` and with ORS blocked via `CACHED_2OPT`).
- [ ] **Check 4 (Savings Math Integrity):** Displayed `Distance_Saved_km`, `Diesel_Saved_L`, `Fuel_Cost_Saved_JOD`, and `CO2_Avoided_kg` match the exact formulas in `docs/05` to ±0.1.
- [ ] **Check 5 (Pickup Accountability):** Confirming pickup in `/driver` logs `picked_up_at`, updates manager view via SSE, and never fakes `BIN-01`'s physical sensor reading.
- [ ] **Check 6 (Provenance Isolation):** Unplugging ESP32 flips `BIN-01` to `DELAYED` (>30 s) then `OFFLINE` (>90 s); simulated bins never overwrite `BIN-01`.

## 6. Pre-Hackathon Preparation Checklist (Complete BEFORE Day 1)

- [ ] Purchase bench kit in Amman (MikroElectron Queen Rania St / Waslleh / Abela Electronics) — confirm **`GY-VL53L0XV2`**, NOT `GY-53`!
- [ ] Buy 1× backup **`HC-SR04` + 1kΩ/2kΩ resistors** and 1× **100 nF ceramic capacitor**.
- [ ] Acquire 2× rigid plates + M4/M5 bolts + spacers + 35–45 cm indoor bin + white liner.
- [ ] Verify a **2.4 GHz mobile hotspot** works cleanly on a spare phone/SIM (test Zain/Orange/Umniah coverage inside ZINC if possible).
- [ ] Register free **OpenRouteService API key** (`openrouteservice.org`).
- [ ] Confirm **Replit Core credits** cover a `Reserved VM` (~$15/mo) for Days 4–14.
- [ ] Confirm team role split (Hardware/IoT Lead, Backend/Routing Lead, Frontend/Driver PWA Lead, Product/Pitch/ROI Lead).

---

## 7. Realistic 14-Day Development & Testing Plan (Balanced — Not 14 Days of Coding)

| Days | Phase & Milestone | Core Tasks & Testing Activities | Definition of Done (Exit Gate) |
| :---: | :--- | :--- | :--- |
| **1 – 2** | **Foundation & Software-Only MVP** | Scaffold Replit app; PostgreSQL schema + migrations; seed 18 Amman bins; `POST /api/v1/telemetry` + `X-Device-Key` + `seq` replay check; Virtual Simulator (`SIMULATED`). *Test:* Automated `curl`/API validation & bounds tests. | Software-only API & DB pass all valid/invalid/401/429 test cases. |
| **3 – 4** | **Parallel Track: Dashboard/SSE + Hardware Bench** | *Software track (unblocked even if parts ship late!):* Leaflet Amman map, waste-stream filters, SSE + 5 s poll fallback, `LIVE`/`SIMULATED`/`OFFLINE` badges. *Hardware track (parallel):* Assemble Z-cantilever + `VL53L0X` + `HX711`, run Individual Tests A & B, calibrate with 1 L/1.5 L water bottle. | Software demo works end-to-end on `SIMULATED` data; sensors validated individually on bench. |
| **5 – 6** | **Hardware-to-Replit Link + Recruit Test Users** | Switch Replit to **`Reserved VM`**; flash ESP32 & run 30-min HTTPS soak test over 2.4 GHz hotspot; wire 10-state condition & lens-anomaly badges. **Non-coding task:** Confirm & schedule **10–13 real-user participants** now (don't wait until Day 9!). | **Milestone:** Live physical drop updates UI in <8 s; ≥10 test participants scheduled. |
| **7 – 8** | **Routing Engine + Cached Fallback** | Integrate `ORS VROOM` (`skills` + `[vol, wt]` capacities); cache 20×20 Amman road matrix (400 elements, ≪ 3,500 ORS limit) **+ road polylines**; build `CACHED_2OPT` fallback; Fixed vs. Optimized comparison + transparent ROI calculator. *Test:* Offline ORS-blocked fallback test. | **Milestone:** Multi-waste routing & offline polyline fallback verified. |
| **9** | **Driver Mobile PWA + First User Tests (Wave 1a)** | Build `/driver` PWA (stop list, Google Maps deep link, Confirm/Missed Pickup, depot unload) in morning; run first 3–4 mobile user tests in afternoon per [08 — Real-User Testing Plan](08-real-user-testing-plan.md). | Driver PWA functional on real Android/iOS phones; first user feedback logged. |
| **10** | **Real-User Testing (Wave 1b)** | Run 3–4 more real manager/cleaning staff/driver sessions (6–8 cumulative); triage all `P0`/`P1` usability issues into a fix list. | ≥6 real-user sessions logged; prioritized `P0`/`P1` list locked. |
| **11** | **Usability Fixes, Forecasting & Hardening** | Fix all `P0`/`P1` user-testing bugs; add linear-regression `ETA_full` forecast & RBAC PIN/token guards ([09 — Security](09-security-and-reliability.md)); verify Production DB migrations & Deployment Secrets. | All `P0`/`P1` usability bugs closed; security checklist passes. |
| **12** | **Real-User Retest (Wave 2) + Regression + FEATURE FREEZE** | Test 4–5 new real participants (reaching **≥10 total**) to verify fixes; run full regression across all 6 Demo Validation Checks; **HARD FEATURE FREEZE at EOD**. | ≥10 real users tested (≥80% 30s grasp); zero `P0` bugs; code frozen. |
| **13** | **Full Dress Rehearsals & Failure Drills** | Run the 90-second Two-Object Judging Script **5× in a row**; drill hotspot outage (`REPLAY_FALLBACK`), ORS outage (`CACHED_2OPT`), and Tare reset; record 90-second backup video. | 5/5 clean rehearsals + backup video saved offline. |
| **14** | **Pitch & Live Demo** | Zero code changes; arrive early for 10-min HX711 warm-up & hotspot signal check; deliver live ZINC × Replit demo! | Live demo delivered cleanly. |

### Unrealistic Dependencies Removed in This Schedule Review
1. **Hardware no longer blocks Software:** Previously, Days 3–4 blocked UI progress if Amman parts were out of stock; Dashboard/SSE now runs in parallel on `SIMULATED` data.
2. **Routing & Driver PWA are no longer crammed into 48 hours:** Previously, Days 7–8 packed `ORS VROOM`, matrix + polyline caching, `CACHED_2OPT`, ROI UI, *and* `/driver` PWA together; `/driver` now has a dedicated Day 9 morning slot.
3. **User recruitment no longer starts on Day 9:** Scheduling 10+ real managers/drivers cold takes days—recruitment now starts on **Day 5–6**.

---

## 8. Final Hackathon Readiness Assessment

- **Overall Verdict:** **CONDITIONAL GO — Ready for the 14-Day Build Phase** once the 3 pre-Day-1 physical blockers below are cleared:
  1. **Local Hardware Procurement:** Purchase `ESP32 DevKit`, `GY-VL53L0XV2` (not `GY-53`), `5 kg Load Cell + HX711`, `100 nF` cap, cantilever plates, and backup `HC-SR04` in Amman.
  2. **Replit Reserved VM & ORS Key:** Confirm Replit credits cover a `Reserved VM` (~$15/mo) and register a free OpenRouteService API key.
  3. **2.4 GHz Hotspot Check:** Confirm a team smartphone provides a stable 2.4 GHz hotspot with strong cellular data.
- **Top 3 Remaining Risks:** (1) Load-cell mechanical bypass/drift during transport, (2) indoor cellular/Wi-Fi signal at the ZINC demo booth, and (3) scope creep into non-essential AI/charts starving Days 9–12 real-user testing.

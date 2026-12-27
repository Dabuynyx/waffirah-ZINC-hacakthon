# 03 — System Architecture & IoT Communication Protocol

> **Design Principle:** Separate **hardware truth** from **simulated demo fleet**, keep Replit as a single clean runtime, and eliminate silent failure modes before writing a line of code on Day 1.

---

## 1. End-to-End System Architecture

```mermaid
flowchart LR
    subgraph Field["Field & Demo Layer"]
        ESP["ESP32 Prototype (BIN-01)<br/>VL53L0X + HX711"]
        SIM["Virtual Fleet Simulator<br/>(BIN-02 .. BIN-18)"]
    end

    subgraph Replit["Replit Reserved VM (Always-On)"]
        API["REST & IoT Ingestion API<br/>POST /api/v1/telemetry"]
        LOGIC["Trigger, Priority, Forecast<br/>& Savings Engine"]
        SSE["SSE Broadcaster<br/>GET /api/v1/events"]
        FALLBACK["Cached Matrix +<br/>2-Opt Fallback Solver"]
        DB[("Replit Managed<br/>PostgreSQL")]
    end

    subgraph External["External Services"]
        ORS["OpenRouteService<br/>VROOM Optimization API"]
        TILES["OSM / CARTO<br/>Map Tiles"]
    end

    subgraph Clients["Web & Mobile Clients"]
        MGR["Manager Dashboard<br/>(Live Map, KPIs, Alerts)"]
        DRV["Driver Mobile PWA<br/>(Stop List + Maps Deep Link)"]
    end

    ESP -->|"HTTPS POST + X-Device-Key<br/>(every 3-5s)"| API
    SIM -->|"In-process tagged<br/>SIMULATED ticks"| LOGIC
    API --> LOGIC
    LOGIC <--> DB
    LOGIC <-->|"VRP Request (3s timeout)"| ORS
    LOGIC -->|"On ORS failure"| FALLBACK
    LOGIC --> SSE
    SSE -->|"Live Event Stream<br/>(5s poll fallback)"| MGR
    SSE --> DRV
    TILES -.-> MGR
    TILES -.-> DRV
    DRV -->|"Confirm Pickup<br/>REST POST"| API
```

---

## 2. Independent Technology Stack Evaluation (Not Prematurely Locked)

We intentionally keep the final choice open until Day 1 team composition is confirmed, while providing a clear **primary recommendation**:

| Layer | **Option A — Primary Recommendation (TypeScript Full-Stack)** | **Option B — Python Alternative** | Why Option A Wins on Replit (14-Day Window) |
| :--- | :--- | :--- | :--- |
| **Frontend (Dashboard + Driver PWA)** | React + Vite + Tailwind CSS + Leaflet + Recharts | React/Vite *or* HTMX + Jinja + Leaflet | Shared TypeScript types across telemetry payloads, API, and UI — zero schema drift bugs. |
| **Backend API & SSE** | Node.js + Express (or Fastify) | FastAPI + Uvicorn | **Replit Agent's strongest golden path** — fastest scaffolding, fewer CORS/build issues, effortless SSE streaming. |
| **Database & ORM** | Replit PostgreSQL + **Drizzle ORM** (`drizzle-kit`) | Replit PostgreSQL + SQLAlchemy / Alembic | Replit Docs explicitly integrate Drizzle migrations cleanly with the Dev → Prod Publish flow. |
| **Routing Fallback / Linear Forecast** | ~120 lines pure TypeScript (weighted linear regression + NN/2-Opt) | Python / NumPy / SciPy *(or OR-Tools)* | Math needed for 20 bins is trivial; no Python C-wheel install overhead. *Pick Option B only if the team is strictly Python-native or insists on Google OR-Tools.* |
| **Hardware Firmware** *(Out of Scope Here)* | Arduino C++ / PlatformIO (`ESP32`) | Same | Uses `RobTillaart/HX711`, `pololu/vl53l0x-arduino`, `ArduinoJson`. |

---

## 3. Upgraded IoT Telemetry Contract (`POST /api/v1/telemetry`)

### Critique of the Brief's Draft Endpoint (`POST /api/update-bin`)

| Brief's Draft Field / Behavior | Production & Demo Risk | Upgrade in WAFFIRHA `v1` |
| :--- | :--- | :--- |
| `POST /api/update-bin` (unauthenticated) | Anyone scanning the public `.replit.app` URL can spoof bin data or corrupt live demo readings. | **`X-Device-Key` header** verified against a salted SHA-256 hash stored in `devices` table. |
| Client-sent `fill_percent: 85` | If the demo bin changes height at the venue, firmware must be recompiled & reflashed. | ESP sends **`raw_distance_mm`**; server computes `fill_percent` from `containers.empty_mm` / `full_mm`! |
| Missing `device_id` & `bin_id` mapping | Cannot detect swapped boards or multi-device collisions. | Require `device_id`; server resolves the bound `bin_id` and enforces `data_source = 'HARDWARE_LIVE'` server-side. |
| No timestamp / sequence counter | Reordered retries or duplicate packets corrupt fill-rate trend slopes. | Add `seq` (monotonic counter) + **server-assigned `received_at` UTC** (immune to ESP clock/NTP failure!). |
| No diagnostics / health flags | Silent sensor disconnect looks like `0 kg / 0% full` empty bin! | Include `rssi_dbm`, `uptime_s`, `sensor_status` (`OK` / `TOF_TIMEOUT` / `HX711_TIMEOUT`), `free_heap_bytes`. |

### Request Example

```http
POST /api/v1/telemetry HTTP/1.1
Host: <your-app>.replit.app
Content-Type: application/json
X-Device-Key: <per-device-secret-token>
```

```json
{
  "device_id": "ESP32-BIN01-A",
  "seq": 1482,
  "raw_distance_mm": 112,
  "weight_kg": 0.42,
  "rssi_dbm": -58,
  "uptime_s": 4450,
  "free_heap_bytes": 241920,
  "sensor_status": {
    "tof": "OK",
    "loadcell": "OK"
  }
}
```

### Server-Side Validation & Response Rules

1. **Sanity Bounds (Reject Bad Reads Without Corrupting Charts):**
   - `raw_distance_mm`: `0`–`4000` (if `sensor_status.tof != "OK"` or `> 2000` on VL53L0X → record packet for heartbeat, set quality flag `TOF_OUT_OF_RANGE`, **do not overwrite last valid fill %**).
   - `weight_kg`: `-0.2` to `6.0` for the 5 kg demo cell (clamp `-0.2..0.0` micro-drift to `0.00 kg`; flag `> 5.0` as `OVERLOAD_WARNING`).
2. **Server-Computed Fill Percentage:**
   $$\text{fill\_percent} = \operatorname{clamp}\left(\frac{\text{empty\_mm} - \text{raw\_distance\_mm}}{\text{empty\_mm} - \text{full\_mm}} \times 100,\; 0,\; 100\right)$$
3. **Server-Enforced Provenance:** `data_source` is **never** accepted from the request body. Authenticated physical keys write `HARDWARE_LIVE`; the internal simulator writes `SIMULATED`; admin replay writes `REPLAY_FALLBACK`.
4. **Rate Limiting, Replay Protection & HTTP vs. MQTT Trade-Off:**
   - **Why HTTP(S) over MQTT for the Hackathon:** For 1 physical ESP32 posting every 3–5 seconds (and small pilots <50 bins), stateless HTTPS `POST /api/v1/telemetry` runs natively on Replit's `Reserved VM` with zero external broker setup, zero firewall port-1883/8883 blocks on venue networks, and trivial debugging via `curl`. *Upgrade path:* Migrate to **MQTT / CoAP** over NB-IoT/LoRaWAN when scaling to 200+ battery-powered outdoor bins.
   - **Replay & Duplicate Protection:** Reject packets where `seq <= last_seq` (unless `uptime_s < last_uptime_s`, indicating a clean ESP reboot).
   - **Credential Rotation:** Support dual active keys (`active_key_hash`, `previous_key_hash` with 24h grace window) in `devices` so keys can be rotated without bricking field units.
   - **ESP32 Offline Buffering & Retry Backoff:** If Wi-Fi or Replit drops, the ESP32 stores the last 10–20 timestamped/sequenced readings in a small RAM ring buffer and retries with exponential backoff (`2s → 4s → 8s → 30s max`) so brief glitches never lose events.
   - **HTTP Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `422 Unprocessable Entity`, `429 Too Many Requests` (>1 req / 2 s per device).

---

## 3B. Physical Measurement Validation & 10-State Condition Classification

> [!IMPORTANT]
> **Sensors Do NOT Identify Waste Material.** `VL53L0X` measures single-point distance to the top surface; `HX711` measures total mass. Neither can tell plastic from cardboard or organic waste.
> - **Waste Category Assignment:** Every container's `waste_stream` (`ORGANIC`, `CARDBOARD`, `PLASTIC_METAL`, `GENERAL`) is **configured at the facility/container record level** by a manager, with a manual-change audit log (`changed_by`, `old_stream`, `new_stream`, `changed_at`).
> - **Distance ≠ True Volume:** A single top-down laser reading is a **calibrated height approximation**—conical piles, tilted boxes, or shifting bags introduce ±10–20% volume error. Mitigate with **10-sample median filtering** on firmware and display a **Measurement Confidence** indicator (`HIGH` / `MEDIUM` / `LOW`).

### Sensible 10-State Condition Classification (Normal Behavior vs. Real Faults)

*Never treat legitimate low-density waste (e.g., cardboard raising fill % with tiny weight gain) as a sensor fault!*

| Condition State | Trigger Logic (Deterministic unless noted) | System Action |
| :--- | :--- | :--- |
| **`NORMAL`** | `fill < fill_threshold`, `weight < weight_threshold`, sensors `OK`, fresh `< 30 s` | Skip on next route |
| **`HIGH_FILL`** | `fill >= fill_threshold` (e.g., ≥75%) with low/normal weight (legitimate for cardboard/plastic!) | Mark `COLLECTION_REQUIRED` (volume trigger) |
| **`HIGH_WEIGHT`** | `weight >= weight_threshold` even if `fill < 75%` (legitimate for wet organics/glass!) | Mark `COLLECTION_REQUIRED` (weight trigger) |
| **`COLLECTION_REQUIRED`** | `HIGH_FILL`, `HIGH_WEIGHT`, `ETA_full <= planning_horizon`, or `hours_since_pickup >= max_hygiene_hours` | Include in next VROOM optimization |
| **`POSSIBLE_OVERFLOW`** | `fill >= 95%` sustained for ≥3 consecutive readings OR `weight >= max_weight_kg` | Fire `CRITICAL` overflow alert + Priority P1 |
| **`SENSOR_OBSTRUCTION`** | `raw_distance_mm < 25 mm` (lens covered/dirty) OR `fill` jumps >50% in <5 s with `Δweight == 0` **and stays pinned** | Fire `WARNING` lens-inspection alert (do **not** auto-dispatch truck) |
| **`INVALID_READING`** | `raw_distance_mm` out of physical range (`> 2000` / `8190`) or `NaN` / `HX711_TIMEOUT` | Log packet for heartbeat; preserve last valid reading; drop confidence to `LOW` |
| **`STALE_TELEMETRY`** | No packet received from hardware-bound bin for `31–90 s` (`DELAYED`) or `> 90 s` (`OFFLINE`) | Flip badge to `DELAYED`/`OFFLINE`; stop treating as live |
| **`SUSPECTED_DEVICE_FAILURE`** | `OFFLINE > 5 min` OR >5 consecutive `INVALID_READING` packets | Fire `CRITICAL` maintenance alert |
| **`CONFLICTING_MEASUREMENTS`** | Statistical/rule check: e.g., `weight` drops >50% with no pickup confirmation (possible scavenging/emptying) while `fill` stays high | Flag for manager review (logged as `INFO/WARNING`, not hard failure) |

---

## 4. Conceptual Data Model (PostgreSQL)

```mermaid
erDiagram
    CONTAINERS ||--o| DEVICES : "bound_to"
    CONTAINERS ||--o{ TELEMETRY_READINGS : "logs"
    CONTAINERS ||--o{ ALERTS : "triggers"
    CONTAINERS ||--o{ ROUTE_STOPS : "visited_in"
    VEHICLES ||--o{ ROUTES : "assigned"
    ROUTES ||--o{ ROUTE_STOPS : "contains"

    CONTAINERS {
        text id PK "e.g. BIN-01"
        text name "e.g. ZINC KHBP Station"
        text zone "e.g. King Hussein Business Park"
        float lat
        float lng
        text waste_stream "ORGANIC | CARDBOARD | PLASTIC_METAL | GENERAL"
        float capacity_liters
        float max_weight_kg
        int empty_mm "Calibration zero"
        int full_mm "Calibration 100%"
        float fill_threshold_pct "Default 75-80"
        float weight_threshold_kg "Stream-specific"
        int max_hygiene_hours "e.g. 24h organics"
        boolean is_hardware_bound
        text status "OK | NEEDS_PICKUP | URGENT | OFFLINE | ANOMALY"
    }

    DEVICES {
        text device_id PK
        text container_id FK
        text api_key_hash "SHA-256 salted"
        text firmware_version
        int last_rssi_dbm
        timestamp last_seen_at
        text health_state "ONLINE | DELAYED | OFFLINE"
    }

    TELEMETRY_READINGS {
        bigserial id PK
        text container_id FK
        text data_source "HARDWARE_LIVE | SIMULATED | REPLAY_FALLBACK"
        int seq
        int raw_distance_mm
        float fill_percent
        float weight_kg
        text quality_flag "OK | TOF_FAULT | OVERLOAD | DRIFT_CLAMPED"
        timestamp received_at
    }

    VEHICLES {
        text id PK
        text label "e.g. Recycling Van 01"
        text waste_skills "JSON array of compatible streams"
        float max_volume_liters
        float max_weight_kg
        float fuel_l_per_100km
        float idle_pto_l_per_stop
        float depot_lat
        float depot_lng
    }

    ROUTES {
        serial id PK
        text route_type "FIXED_BASELINE | OPTIMIZED"
        text vehicle_id FK
        float total_distance_km
        float total_duration_min
        float est_diesel_l
        float est_cost_jod
        float est_co2_kg
        text solver_source "ORS_VROOM | CACHED_2OPT"
        timestamp computed_at
    }

    ROUTE_STOPS {
        serial id PK
        int route_id FK
        text container_id FK
        int stop_sequence
        float snapshot_fill_pct
        float snapshot_weight_kg
        text trigger_reason "VOLUME | WEIGHT | FORECAST | HYGIENE | BASELINE"
        timestamp picked_up_at "Nullable until driver confirms"
    }

    ALERTS {
        serial id PK
        text container_id FK
        text alert_type "OVERFLOW | WEIGHT_LIMIT | LENS_ANOMALY | DEVICE_OFFLINE"
        text severity "INFO | WARNING | CRITICAL"
        text message
        boolean resolved
        timestamp created_at
    }
```

---

## 5. Hardware vs. Simulation Coexistence & Data Integrity Rules

To remain credible in front of technical judges, **simulated containers must NEVER be confused with the physical prototype**:

1. **Strict Provenance Badges on Every Map Pin & Card:**
   - 🟢 **`LIVE HARDWARE`** (pulsing dot + live RSSI dBm + *"Updated 3s ago"*): shown **only** when `BIN-01` receives `HARDWARE_LIVE` telemetry within the last 30 seconds.
   - 🔵 **`SIMULATED`**: clearly labeled on `BIN-02` through `BIN-18` (and inside exported CSVs / analytics headers).
   - 🟡 **`REPLAY DEMO`**: shown with a top banner if an admin activates fallback replay during a hotspot/venue outage.
2. **Staleness Watchdog (Runs every 10 s on Reserved VM):**
   - `≤ 30 s` since last packet → `ONLINE`
   - `31–90 s` → `DELAYED` (amber dot, keeps last reading grayed)
   - `> 90 s` → `OFFLINE` (red badge, fires `DEVICE_OFFLINE` alert — never freezes silently claiming "LIVE"!).
3. **One-Click Admin Tare & Calibration Panel:** Protected by an admin demo token, allowing the team to update `empty_mm` / `full_mm`, reset virtual containers between judge visits, or manually trigger `REPLAY_FALLBACK` cleanly without touching firmware.
4. **Resetting Simulated State After Demo:** When a driver taps **"Confirm Pickup"** on a simulated bin, it drops to `5–10%` fill and resumes gradual growth. When confirming pickup on `BIN-01` (hardware), the UI logs the pickup event **without faking the sensor reading**—the real hardware weight/distance updates on its own when the physical object is removed!

---

## 6. Driver Mobile Experience (Responsive PWA vs. Native App)

| Approach | 14-Day Feasibility | Hardware/OS Friction | Verdict |
| :--- | :---: | :---: | :--- |
| **Mobile-First Responsive Web / PWA** (`/driver`) | **High** (1 codebase on Replit) | Zero App Store install; opens via QR code on any judge's Android/iPhone browser | **PRIMARY CHOICE** |
| Native Flutter / React Native App | Low (splits focus, build/signing overhead) | TestFlight/APK sideload issues on demo day | Skip for hackathon |

### Core Driver Workflow (Designed for One-Handed Use)
1. **Select Vehicle / Stream** (e.g., *Recycling Van — Cardboard & Plastic* or *Compactor — Organic & General*).
2. **Ordered Stop Checklist** with large ≥48 px tap targets, Arabic + English names, waste-stream color badge, fill % / kg, and trigger reason (*"Bulky Volume"*, *"Heavy Weight"*, *"Overflow Risk"*).
3. **"Navigate" Button** → deep links straight into **Google Maps** (`https://www.google.com/maps/dir/?api=1&destination={lat},{lng}`) or Waze for turn-by-turn Amman traffic navigation. *Never waste hackathon days building turn-by-turn voice navigation.*
4. **"Confirm Pickup" & Exception Accountability** →
   - **Confirm Pickup:** Logs `picked_up_at`, saves pre-pickup fill/weight snapshot, adds estimated load (`weight_kg` if valid, otherwise `fill_percent × capacity_liters × stream_default_density` fallback!) to the vehicle's running load, and advances to the next stop.
   - **Missed / Failed Pickup:** One-tap exception (`BLOCKED_ACCESS`, `OVERWEIGHT`, `CONTAMINATED_STREAM`, `BIN_MISSING`) keeps the bin flagged for manager follow-up instead of silently marking it collected.
   - **Disposal / Unloading Event:** When a vehicle reaches capacity or finishes its shift, driver taps **"Log Unload at Depot / Transfer Station"** to reset vehicle load to `0 kg / 0 L` and close the shift record.

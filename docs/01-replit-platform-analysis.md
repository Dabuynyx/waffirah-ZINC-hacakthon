# 01 — Replit Platform Analysis & IoT Suitability

> **Research Basis:** Official Replit documentation (`docs.replit.com`), Replit pricing/deployment guides, and ESP8266/ESP32 BearSSL/mbedTLS constraints reviewed as of December 2026.

## Verdict Summary

**Can Replit reliably run WAFFIRHA's web dashboard, REST/IoT ingestion API, PostgreSQL database, and live demo for 15–30 concurrent viewers?**
**Yes — with one mandatory condition:** you must publish the backend on a **Reserved VM (`Always-On`) deployment**, *not* the default **Autoscale** deployment, and you should use **Server-Sent Events (SSE)** with a polling fallback rather than relying on fragile WebSocket setups.

---

## 1. Deployment Models Comparison

| Deployment Type | Runtime Behavior | Published Pricing (Replit Docs) | IoT Ingestion Suitability | Live SSE / WebSocket Suitability | Verdict for WAFFIRHA |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Autoscale** *(Default)* | Scales up on HTTP traffic; **scales down to zero** after ~15 min idle. | **$1/mo base fee** *(up to $2 on some tiers)* + **$0.60 / M compute units** (1 RAM·s = 2 CU, 1 CPU·s = 18 CU) + **$0.40 / M requests** *(post-Aug 2026 rates)* | **Poor.** Cold-start boot takes several seconds and exceeds default ESP HTTP client timeouts (~5 s), dropping sensor packets. | **Poor.** Sleeping/restarting containers break persistent streaming connections. | Use **only** during early UI prototyping if saving credits. Do **not** demo on Autoscale. |
| **Reserved VM** *(Always-On)* | Dedicated/shared container that **never sleeps**. | Shared `0.5 vCPU / 2 GiB RAM`: **$0.0208/hr (~$15/mo)**. Dedicated `1 vCPU / 4 GiB`: **$0.0486/hr (~$35/mo)**; `2 vCPU / 8 GiB`: **$0.0694/hr (~$50/mo)**. | **Excellent.** Instant response (<100–300 ms typical), zero cold starts for ESP32 POSTs. | **Excellent.** Keeps in-memory SSE client lists and simulator loop alive continuously. | **REQUIRED** for hardware integration (Day 4+) and demo days (Days 12–14). |
| **Scheduled Deployments** | Spins up, runs a single command on a cron schedule, then terminates. | Billed strictly per active execution duration. | Not applicable (cannot receive inbound HTTP). | Not applicable. | Optional post-hackathon for daily KPI rollups or DB backups. Unnecessary inside the 14-day build if Reserved VM is active. |

> [!WARNING]
> **Critical Demo-Day Risk:** Many hackathon teams test inside the Replit **workspace preview**, which behaves differently from a published deployment and sleeps/resets unexpectedly. Enable and test your **Published Reserved VM** at least **48 hours before judging**.

---

## 2. Database Options & the Dev/Prod Split (Major Gotcha)

Replit offers a built-in, fully managed **PostgreSQL** database (serverless/Neon-backed infrastructure):

| Aspect | Development Database | Production Database |
| :--- | :--- | :--- |
| **Provisioning** | Auto-created with the Replit app | Auto-created on Publish (if Dev DB contains data) |
| **Cost** | Included free (20 GB standard / 50 GB Pro tier) | **$0.16 / active compute hour** *(auto-suspends 5 min after last request)* + **$0.35 / GiB / month** *(post-Aug 2026 rate)* |
| **Safety Features** | "Time Travel" rollback tied to Agent checkpoints | Isolated from workspace experiments |
| **Replit Agent Access** | Full read/write + schema edits | **Read-only replica only — Agent CANNOT modify prod schema or data** |

### Practical Implications for a 14-Day Build
1. **Schema migrations must be code-driven.** Never hand-edit Dev DB tables in the UI expecting Production to match. Use declarative migrations (e.g., `drizzle-kit` for TypeScript or Alembic for Python) that run reproducibly on publish.
2. **Seed data awareness.** If you create demo containers in the Dev DB only, remember to write an **idempotent seed routine** that populates the 18 Amman demo containers safely in Production without overwriting `BIN-01` hardware calibration or live telemetry.
3. **Watch Production DB compute hours.** Because Production PostgreSQL bills **$0.16 / active compute hour**, aggressive 1-second background polling from forgotten open browser tabs or a 24/7 aggressive simulator loop will keep the database continuously awake (~$3.84/day). During quiet build days, pause the simulator or run it only in Dev; enable continuous simulation + live polling during testing and judging.

---

## 3. Real-Time Telemetry Push: SSE vs. WebSockets vs. Polling

The brief requires live dashboard updates when an object is placed in the physical bin. Compare the three real-time transports on Replit:

| Transport | Direction | Proxy / Venue Wi-Fi Resilience | Auto-Reconnect | Implementation Complexity | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Server-Sent Events (SSE)** | Server → Browser (unidirectional) | **High** (plain HTTP/1.1 or HTTP/2 `text/event-stream`) | **Native** in browser `EventSource` | **Low** (~25 lines server + ~15 lines client) | **PRIMARY CHOICE** |
| **WebSockets (`ws`/`wss`)** | Bidirectional | Moderate (some corporate/event proxies strip `Upgrade` headers) | Manual reconnect + heartbeat logic | Medium (needs connection state, ping/pong, framing) | Unnecessary — browsers only *receive* telemetry; rare mutations use normal REST POSTs. |
| **Short Polling (3–5 s REST)** | Client → Server | **Highest** (stateless HTTP GET) | Built-in via query/timer | **Lowest** | **AUTOMATIC FALLBACK** when SSE disconnects or errors. |

**Recommended Pattern:**
- ESP32 → Server: **HTTP(S) `POST /api/v1/telemetry`** every 3–5 seconds (or immediately on ≥5% fill / ≥0.15 kg weight delta).
- Server → Dashboard Browsers: **SSE `GET /api/v1/events`** broadcasting validated readings, alerts, and route recalculations.
- Client safety net: If `EventSource` drops for >5 seconds, fall back transparently to **5-second `GET /api/v1/snapshot` polling** until SSE reconnects.

---

## 4. Replit Agent Capabilities, Limitations & Guardrails

### Official Strengths
- Rapid multi-file scaffolding (UI, REST API, Drizzle/ORM schema, Auth, Tailwind layouts) from natural-language prompts.
- Automatic dependency installation and runtime environment setup.
- Built-in reflection and browser-based self-testing loops.
- **Agent Checkpoints** create automatic Git-backed snapshots for one-click rollbacks when an edit breaks working behavior.

### Documented Limitations & Failure Modes
1. **Autonomous Overreach:** Vague prompts (e.g., *"fix the sensor page"* or *"make routing work"*) can trigger unintended refactors across database schemas, API contracts, and working dashboard views.
2. **Context Bloat & Credit Burn:** Long single chat threads re-process large histories on every turn, draining monthly Replit credits rapidly and degrading instruction accuracy.
3. **Workspace ≠ Production:** Code running happily in the editor can fail after Publish due to missing deployment secrets, unmigrated Production DB schemas, or hardcoded `localhost` origins.

### Recommended Team Operating Rules on Replit
- **Lock contracts first:** Paste the API JSON schemas from [03 — System Architecture](03-system-architecture-and-iot-protocol.md) into prompts so Agent doesn't invent conflicting field names.
- **One subsystem per prompt/thread:** Start a fresh Agent chat after completing each milestone (DB → Telemetry API → Map UI → Routing → Driver PWA).
- **Explicit negative constraints:** Always tell Agent what *not* to touch (e.g., *"Do not modify `telemetry_readings` schema or `POST /api/v1/telemetry`"*).
- **Commit and push to GitHub after every working milestone** via Replit's **Tools → Git** pane (two-way GitHub OAuth sync).

---

## 5. Secrets, Custom Domains, HTTPS/TLS & Hardware Connectivity

### Secrets Management
- Replit encrypts **Secrets** and injects them as environment variables (`process.env` / `os.environ`).
- **Workspace secrets and Production deployment secrets are stored separately.**
- **Critical Gotcha:** Replit documentation notes that unpublishing an app or **switching deployment types** (e.g., Autoscale → Reserved VM) can clear deployment secrets, requiring re-entry. Keep a non-secret `.env.example` checklist listing every required key name (`DATABASE_URL`, `DEVICE_API_KEY_HASH`, `ORS_API_KEY`, `ADMIN_TOKEN`, etc.).

### Public Access, Custom Domains & TLS Termination
- Every published Replit deployment gets a public HTTPS URL (`https://<app>.replit.app`) with **automatic Let's Encrypt TLS** (and supports custom domains mapped via **Tools → Domains** or external DNS `A`/`TXT`/`CNAME` records).
- Access controls support *Public*, *Password Protected*, *Workspace Only*, or *Invite Only*.
  - **Crucial IoT rule:** The web app must remain **Public** (or expose `/api/v1/telemetry` publicly with `X-Device-Key` authentication). Enabling global "Password Protected" or "Invite Only" will block the physical ESP32 from posting readings!

### The ESP8266 vs. ESP32 HTTPS/TLS Trap on Replit
Because Replit deployments **enforce HTTPS** (and Let's Encrypt certificates rotate periodically), the microcontroller **must perform TLS handshakes**:
- **ESP8266 (BearSSL):** ~80 KB total heap (~35–45 KB free after Wi-Fi). BearSSL consumes **~28 KB** (~6 KB secondary stack + ~22 KB TLS buffers). Result: frequent **Out-Of-Memory (OOM) crashes** and watchdog resets unless heavily tuned (160 MHz CPU, scoped `std::unique_ptr<BearSSL::WiFiClientSecure>`, `setInsecure()`, minimal JSON buffers).
- **ESP32 (mbedTLS + hardware crypto):** ~520 KB SRAM (~200–300 KB free heap after Wi-Fi). Handles HTTPS POST to `*.replit.app` reliably with standard Arduino/PlatformIO libraries and clean retry timeouts.

*Note on Certificate Pinning:* Avoid hardcoding a SHA-1 leaf fingerprint on the ESP for Replit—Let's Encrypt rotates certificates automatically every ~60–90 days, which could silently brick telemetry before demo day. Use root CA validation (ISRG Root X1 with NTP sync on ESP32) or, for a short hackathon prototype with a dedicated device key, document the trade-off of `setInsecure()`.

---

## 6. Background Processing, Logging & Collaboration

- **Background Loops:** On a **Reserved VM**, a lightweight `setInterval` / async background task inside the main server process can cleanly drive (a) virtual bin simulation ticks, (b) device staleness watchdogs (>30s `DELAYED`, >90s `OFFLINE`), and (c) alert evaluation — no Redis, Celery, or external queue needed for 14 days.
- **Logging & Debugging:** Replit deployment logs stream stdout/stderr. Log structured single-line JSON for every `/api/v1/telemetry` event (`device_id`, `bin_id`, `status`, `fill_pct`, `weight_kg`, `rssi`, `latency_ms`) so hardware debugging during booth testing takes seconds.
- **Collaboration & GitHub:** Replit supports real-time multiplayer editing and bidirectional **GitHub sync**. Assign clear ownership (e.g., 1 member focused on ESP32 hardware/calibration, 1–2 on Replit web/API, 1 on pitch/Jordan ROI/testing) and pull/merge via GitHub branches to avoid overwriting live Agent edits.

---

## 7. What Runs on Replit vs. External Services

| Component | Where It Runs | Rationale |
| :--- | :--- | :--- |
| Manager Dashboard & Mobile Driver PWA | **Replit (Reserved VM)** | Single origin, fast deployment, mobile-responsive, shared API/types. |
| IoT Ingestion API (`POST /api/v1/telemetry`) | **Replit (Reserved VM)** | Direct HTTPS endpoint for ESP32, no cold starts. |
| SSE Stream & Watchdog / Simulation Engine | **Replit (Reserved VM)** | Simple in-process state; zero extra broker infra. |
| PostgreSQL Time-Series & Operational Store | **Replit Managed PostgreSQL** | Zero external setup, Time Travel backups in dev, SQL reliability. |
| Real Road Routing & VRP Optimization | **OpenRouteService (ORS) / VROOM API** *(External)* | Offloads heavy OSM road-graph RAM/CPU; free tier fits 50 jobs / 3 vehicles. |
| Cached Amman Road Matrix + 2-Opt Fallback | **Replit (Reserved VM + PostgreSQL)** | Protects live demo from ORS downtime or rate limits. |
| Map Tiles | **OpenStreetMap / CARTO** *(Client-side CDN)* | Zero server load on Replit; no billing card lock-in. |
| Source Control & Research Archive | **GitHub** | Version history, team collaboration, judge inspection. |
| Optional AI Shift Briefing *(Post-MVP)* | **External LLM API** *(Optional)* | Read-only summary of SQL metrics only; never critical path. |

---

## 8. Hackathon Cloud Cost Estimate (2 Weeks, Low Traffic)

| Resource | Pricing Basis (Replit Docs) | Estimated 14-Day Demo Cost |
| :--- | :--- | :--- |
| Replit Core Plan (credits included) | Standard subscription tier | Existing / ~1 month |
| Reserved VM (`0.5 vCPU / 2 GiB RAM`) | ~$15/mo (~$0.0208/hr) — active Days 4–14 (~10 days) | **~$5.00** (or $15 full month) |
| Production PostgreSQL Compute | $0.16 / active compute hr (assume ~40–100 active hrs over testing + demo) | **~$6.40 – $16.00** |
| Production PostgreSQL Storage | $0.35 / GiB-month (<1 GiB demo dataset) | **<$0.35** |
| OpenRouteService + OSM/CARTO Tiles | Free tier (within daily quota) | **$0.00** |
| **Total Incremental Hosting Cost** | *(Excl. Agent AI credits)* | **~$12 – $31** |

*Tip:* Monitor Replit usage dashboards daily during the build; avoid leaving continuous 1-second DB writes running overnight in Production.

---

## 9. Post-Hackathon Scaling Limits on Replit

Replit is ideal for the hackathon MVP and small pilots (up to ~50–100 HTTP-connected commercial bins). For **city-scale municipal deployments (1,000+ battery/cellular bins)**, plan to migrate the ingestion layer outside Replit to:
- **MQTT / LwM2M / CoAP** broker (e.g., EMQX or AWS IoT Core) for ultra-low-power NB-IoT/LoRaWAN packets.
- Dedicated time-series store (**TimescaleDB** / PostgreSQL partitioning).
- **Self-hosted ORS + VROOM** containers (bypassing public API's 50-job / 3-vehicle cap).

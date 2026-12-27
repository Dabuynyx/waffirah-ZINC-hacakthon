# 09 — Security, Privacy & Operational Reliability

> **Philosophy:** Do not overengineer an enterprise IAM suite inside a 14-day hackathon—implement the **minimum credible security and reliability controls** that protect the live demo, prevent spoofed telemetry or unauthorized pickups, and define a clear upgrade path for commercial pilots.

---

## 1. Project-Specific Threat Model

| # | Threat / Failure Scenario | Impact on WAFFIRHA | Minimum Hackathon Control (Build in 14 Days) | Production Pilot Control (Post-Hackathon) |
| :---: | :--- | :--- | :--- | :--- |
| **T1** | **Unauthorized / Spoofed Telemetry** (`POST /api/v1/telemetry` hit by stranger scanning `.replit.app`) | Corrupts `BIN-01` live demo, triggers fake routes/alerts | Per-device `X-Device-Key` header verified against **salted SHA-256 hash** in `devices` table; server derives `bin_id` & `data_source` (never trusted from body). | Mutual TLS (mTLS) or per-device X.509 / HMAC-SHA256 signed payloads with hardware secure element. |
| **T2** | **Replayed or Duplicate Sensor Packets** | Corrupts fill-rate trends & triggers false rapid-fill alerts | Monotonic `seq` counter check per `device_id` (reject `seq <= last_seq` unless `uptime_s < last_uptime_s` indicating clean reboot) + server-assigned UTC `received_at`. | Nonce / timestamp window (±60 s) + HMAC over `(device_id, seq, timestamp, payload)`. |
| **T3** | **API Flood / DB Compute Drain** | Runaway ESP loop or external flood exhausts Replit PostgreSQL compute hours | Per-device & per-IP in-memory rate limit (e.g., **max 1 telemetry POST / 2 s per device**, 60 req/min per IP) returning `429 Too Many Requests`. | Edge WAF / Cloudflare rate limiting + MQTT broker throttling. |
| **T4** | **Credential Exposure** (hardcoded keys in GitHub or client JS bundle) | Leaks `ORS_API_KEY`, `DATABASE_URL`, or `DEVICE_API_KEY` | Store all secrets in **Replit Secrets** (never in client bundle or Git); keep `.env.example` placeholder-only; commit `.gitignore`. | Automated secret scanning (GitHub Push Protection) + 90-day key rotation. |
| **T5** | **Unauthorized Pickup Confirmation / Admin Reset** | Viewer or judge accidentally clears active route or toggles `REPLAY_FALLBACK` | Lightweight **Role-Based Access Control (RBAC)** via signed session/PIN tokens separating `VIEWER` (read-only), `DRIVER` (pickup confirm/exception only), and `ADMIN` (calibration, tare, replay toggle). | Full OAuth2 / OIDC + organization multi-tenancy + audit log. |
| **T6** | **Malformed / Out-of-Range Payloads** | NaN/negative/huge numbers break charts or SQL inserts | Strict server-side schema validation (e.g., Zod / Pydantic) + physical bounds clamping before DB write. | Same + dead-letter queue for malformed device frames. |

---

## 2. Role-Based Access Control (RBAC) Matrix

| Role | View Map & KPIs | Filter & Inspect Routes | Confirm / Report Missed Pickup | Edit Calibration / Tare / Diesel Price | Toggle `REPLAY_FALLBACK` | Post Hardware Telemetry |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Public / Judge (`VIEWER`)** | Yes | Yes | No | No | No | No |
| **Driver (`DRIVER` PIN/Token)** | Assigned route | Assigned route | **Yes (assigned stops only)** | No | No | No |
| **Manager / Admin (`ADMIN` Token)** | Yes | Yes | Yes | **Yes** | **Yes** | No |
| **Physical Node (`DEVICE` Key)** | No | No | No | No | No | **Yes (bound `bin_id` only)** |

---

## 3. Operational Reliability, Restarts & Recovery

1. **Deployment Restarts:** On Replit `Reserved VM`, any restart clears in-memory SSE client lists and rate-limit buckets. **Design rule:** All authoritative state (latest bin status, calibration, active routes, pickup confirmations, cached Amman road matrix) lives in **Replit PostgreSQL**—never rely solely on RAM. Browsers auto-reconnect SSE via `EventSource` and re-fetch `/api/v1/snapshot` on reconnect.
2. **Logging:** Emit single-line structured JSON logs for telemetry ingestion, auth failures (`401`), rate limits (`429`), ORS fallback events (`CACHED_2OPT`), and pickup confirmations—never log raw `X-Device-Key` or `ADMIN` tokens!
3. **Backup & Recovery:**
   - Dev DB: Replit PostgreSQL **Time Travel** checkpoints.
   - Prod DB: Idempotent seed script (`containers`, `vehicles`, cached Amman road matrix/polylines) can reconstruct the entire 18-bin demo state in <10 seconds if needed.
4. **Service Outage Degradation:**
   - ORS API down → automatic `CACHED_2OPT` over cached Amman road matrix + cached road polylines.
   - ESP32 offline >90 s → `OFFLINE` badge + alert (and optional admin-triggered `REPLAY_FALLBACK` with honest amber banner).
   - Replit temporarily unreachable → ESP32 buffers recent readings in a small RAM ring buffer and retries with exponential backoff (see [03 — System Architecture](03-system-architecture-and-iot-protocol.md)).

---

## 4. Data Retention & Privacy

- **Personal Data Minimization (Hackathon):** Do **not** store real drivers' personal phone numbers, national IDs, or home addresses. Use anonymized demo driver IDs (`DRV-01`, `DRV-02`).
- **Location Data Handling:** Container coordinates represent fixed commercial/public waste stations (not private residences). Driver GPS tracking is **not** required for the hackathon—drivers tap deep links to Google Maps/Waze on their own phone without streaming continuous personal GPS back to Replit.
- **Retention Policy (Production):** Keep raw high-frequency telemetry for 30–90 days, roll up into hourly/daily bin summaries for long-term forecasting, and purge expired raw rows via a Scheduled Deployment.

# CLAUDE — Primary Software Engineer & Main Application Builder (Workflow V2)

**Agent Role:** Full-stack primary builder — owns **ALL specs (`TASK-001`–`004`) AND full application, firmware & forecasting implementation (`TASK-005`–`009`)** in **one continuous run**.  
**Target Contract Baseline:** `v1.0.0` — **Self-locked on `TASK-001` completion (do NOT stop to wait for external approval before continuing to `TASK-002`–`009`).**  
**Last Updated:** `2026-12-27`

> [!IMPORTANT]
> **1-Day Single-Run Full-Build Mode ACTIVE:**  
> - **Build ALL 9 tasks (`TASK-001` → `TASK-009`) continuously end-to-end in a single session / single day.**  
> - **Do NOT stop between tasks, do NOT wait for Antigravity approval between tasks, do NOT wait for Replit, and do NOT wait for physical hardware or Day 1–14 schedule gates.**  
> - Proceed cleanly in order: `TASK-001` → `TASK-002` → `TASK-003` → `TASK-004` → `TASK-005` → `TASK-006` → `TASK-007` → `TASK-008` → `TASK-009`, running automated tests and builds as you go, and submit **one consolidated handover at the end** when the full repo is working.  
> - Keep all technical, security, waste-segregation, and honesty rules (explicitly label simulated sensors/data vs. physical hardware; never claim an unrun test passed).

---

## Assigned Tasks (Claude Only)

### Phase 1 — Specifications (Run Continuously, No Stops)
| Task ID | Title | Priority | Status | Dependencies (`Dev` / `Int` / `Deploy`) |
| :--- | :--- | :---: | :---: | :--- |
| [`TASK-001`](./TASK-001.md) | `v1.0.0` PostgreSQL DDL, OpenAPI 3.1, Security/CSRF/Cookie Spec & 10-State Hysteresis | CRITICAL | `READY` | Dev: `docs/03`, `docs/09` |
| [`TASK-002`](./TASK-002.md) | Waste-Segregated `ORS VROOM` + `CACHED_2OPT`, Hard Validator, Polyline Caching & Fixtures | CRITICAL | `READY` | Dev: `TASK-001` (same run) |
| [`TASK-003`](./TASK-003.md) | Flexible ESP32 Sensor-Abstraction, Signal Processing, Calibration & Ring-Buffer Spec | HIGH | `READY` | Dev: `TASK-001` (same run) |
| [`TASK-004`](./TASK-004.md) | 18-Container Amman Demo Dataset, Diurnal Fill Curves & ROI Sensitivity Audit | MEDIUM | `READY` | Dev: `TASK-001`, `TASK-002` (same run) |

### Phase 2 — Full Application, Firmware & Tests (Continue Immediately, No Stops)
| Task ID | Title | Priority | Status | Dependencies (`Dev` / `Int` / `Deploy`) |
| :--- | :--- | :---: | :---: | :--- |
| [`TASK-005`](./TASK-005.md) | Core Backend, PG 15+ Migrations, Security/CSRF/Cookie Auth, Telemetry, 10-State & Simulator | CRITICAL | `READY` | Dev: `TASK-001` (same run — no Replit wait) |
| [`TASK-006`](./TASK-006.md) | Multi-Waste Routing (`ORS VROOM` + `CACHED_2OPT` + Hard Rejection) & Jordan ROI/CO₂ Engine | CRITICAL | `READY` | Dev: `TASK-002` + `TASK-005` (same run; `CACHED_2OPT` works without `ORS_API_KEY`) |
| [`TASK-007`](./TASK-007.md) | Pluggable ESP32 Firmware (`IFillSensor`/`IWeightSensor`, Sim Mode & Ring Buffer) | HIGH | `READY` | Dev: `TASK-003` (same run — host/sim mode needs no hardware) |
| [`TASK-008`](./TASK-008.md) | Frontend Core: Manager Dashboard, Leaflet Map, Cookie SSE Client (+ CSRF) & `/driver` PWA | CRITICAL | `READY` | Dev: `TASK-005` + `TASK-006` (same run) |
| [`TASK-009`](./TASK-009.md) | `ETA_full` Linear-Regression Forecasting & Hardening / Bug Fixes | MEDIUM | `READY` | Dev: `TASK-008` (same run — no Day 10 wait) |

## Git Workflow & Single-Branch Mode
- You may build all of `TASK-001`–`TASK-009` on a **single feature branch** (e.g. `claude/full-build-v1`) or directly on the current working branch, committing cleanly per logical milestone as you go.
- **Do NOT wait for Antigravity approval between tasks or merge gates.** Build, test, and verify everything end-to-end, then write **one consolidated handover summary** at the end.
- **Local ↔ Replit DB Parity:** Develop `TASK-005` against standard **PostgreSQL 15+** using declarative migrations (no Replit-only SQL assumptions) so Replit can deploy it later with zero rewrites.
- **Honesty rule:** Never claim a test passed if not executed; never claim physical hardware was tested if only `SimulatedSensorDriver` / host tests were run.

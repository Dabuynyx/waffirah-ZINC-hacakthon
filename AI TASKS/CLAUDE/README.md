# CLAUDE — Primary Software Engineer & Main Application Builder (Workflow V2)

**Agent Role:** Primary software engineer — owns **pre-hackathon formal specs** (`TASK-001`–`004`) **AND** **Day 1+ core application & sensor-abstracted firmware implementation** (`TASK-005`–`009`).  
**Reporting Authority / Final Reviewer:** Antigravity (Chief Architect & Final QA Authority)  
**Target Contract Baseline:** `v1.0.0` — **DRAFT (pending `TASK-001` delivery & Antigravity approval)**  
**Last Updated:** `2026-12-26`

> [!IMPORTANT]
> **Follow the Master Schedule:** Read [`../EXECUTION-SCHEDULE.md`](../EXECUTION-SCHEDULE.md) **before starting any work**. Do **not** independently pick tasks out of this folder.  
> - [`EXECUTION-SCHEDULE.md`](../EXECUTION-SCHEDULE.md) determines **`WHEN`** tasks execute and which milestone gate authorizes progression.  
> - Individual `TASK-*.md` files determine **`WHAT`** each task requires.  
> - Work in your assigned batch, self-validate against Acceptance Criteria before submitting **one consolidated handover**, and escalate to Antigravity only on exceptions (contract change, architectural contradiction, security decision, cross-agent block, unresolved blocker, or scope change).

---

## Assigned Tasks (Claude Only)

### Pre-Hackathon Specifications
| Task ID | Title | Priority | Status | Dependencies (`Dev` / `Int` / `Deploy`) |
| :--- | :--- | :---: | :---: | :--- |
| [`TASK-001`](./TASK-001.md) | Draft `v1.0.0` PostgreSQL DDL, OpenAPI 3.1, Security/CSRF/Cookie Spec & 10-State Hysteresis | CRITICAL | `READY` | Dev: `docs/03`, `docs/09` |
| [`TASK-002`](./TASK-002.md) | Waste-Segregated `ORS VROOM` + `CACHED_2OPT`, Hard Validator, Polyline Caching & Fixtures | CRITICAL | `BLOCKED` | Dev: Approved `v1.0.0` (`TASK-001`) |
| [`TASK-003`](./TASK-003.md) | Flexible ESP32 Sensor-Abstraction, Signal Processing, Calibration & Ring-Buffer Spec | HIGH | `BLOCKED` | Dev: Approved `v1.0.0` (`TASK-001`) |
| [`TASK-004`](./TASK-004.md) | 18-Container Amman Demo Dataset, Diurnal Fill Curves & ROI Sensitivity Audit | MEDIUM | `BACKLOG` | Dev: `TASK-001`, `TASK-002` |

### Day 1+ Primary Application & Firmware Engineering
| Task ID | Title | Priority | Status | Dependencies (`Dev` / `Int` / `Deploy`) |
| :--- | :--- | :---: | :---: | :--- |
| [`TASK-005`](./TASK-005.md) | Core Backend, PG 15+ Migrations, Security/CSRF/Cookie Auth, Telemetry, 10-State & Simulator | CRITICAL | `BLOCKED` | **Dev:** Day 1 + Approved `v1.0.0` *(no Replit wait!)* · **Int:** `REPLIT/TASK-001` · **Deploy:** `REPLIT/TASK-002` |
| [`TASK-006`](./TASK-006.md) | Multi-Waste Routing (`ORS VROOM` + `CACHED_2OPT` + Hard Rejection) & Jordan ROI/CO₂ Engine | CRITICAL | `BLOCKED` | **Dev:** `TASK-002` + `TASK-005` · **Int:** `ORS_API_KEY` · **Deploy:** `REPLIT/TASK-002` |
| [`TASK-007`](./TASK-007.md) | Pluggable ESP32 Firmware (`IFillSensor`/`IWeightSensor`, Sim Mode & Ring Buffer) | HIGH | `BLOCKED` | **Dev:** Day 1 + `TASK-003` *(no hardware wait!)* · **Int:** Hardware Purchase + Bench Validation + `REPLIT/TASK-002` |
| [`TASK-008`](./TASK-008.md) | Frontend Core: Manager Dashboard, Leaflet Map, Cookie SSE Client (+ CSRF) & `/driver` PWA | CRITICAL | `BLOCKED` | **Dev:** `TASK-005` · **Int:** `TASK-006` + `REPLIT/TASK-002` |
| [`TASK-009`](./TASK-009.md) | `ETA_full` Linear-Regression Forecasting & Complex Functional Fixes (≥10 User Tests) | MEDIUM | `BACKLOG` | **Dev:** `TASK-008` + Days 9–10 User Testing (`docs/08`) |

## Git Workflow, Branching & Local PostgreSQL Parity
- Follow the **12-step Git workflow** in [`AI TASKS/README.md`](../README.md) §4 on branch **`claude/task-xxx-description`**.
- **Never** force-push, overwrite Replit's uncommitted work, or merge directly to `main` without Antigravity authorization.
- **Local ↔ Replit DB Parity:** Develop `TASK-005` against standard local **PostgreSQL 15+** using declarative migrations (no Replit-only SQL assumptions); Replit validates those exact migrations on Managed PostgreSQL during `REPLIT/TASK-002`.
- **Replit MCP Connector:** Optional (`https://mcp.replit.com/server/mcp`) for targeted status queries/prompts only—it has no raw filesystem/shell access and consumes Replit Credits. Primary mode is **Claude Code + GitHub**.

## Standardized 9-Field Handover Protocol
Every task submitted for `REVIEW` must report all 9 fields in Section 9 (see [`AI TASKS/README.md`](../README.md) §8). **Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.** Leave Section 10 blank for Antigravity.

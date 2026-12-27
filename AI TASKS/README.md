# WAFFIRHA — Multi-Agent Engineering Control Hub (Workflow V2)

**Orchestration Authority:** Antigravity (Chief Architect, Engineering Manager & Final QA Authority)  
**Repository:** https://github.com/Dabuynyx/waffirha (`main`)  
**Project Phase:** **Hackathon Started — 1-Day Full-Build Mode ACTIVE** *(Claude is authorized to execute the ENTIRE build end-to-end in a single continuous run)*  
**Target Contract Baseline:** `v1.0.0` — **SELF-LOCKED ON `TASK-001` COMPLETION** *(Claude writes `specs/database-schema.sql`, `specs/openapi-v1.yaml`, and `specs/telemetry-state-machine.md` and proceeds straight through `TASK-002`–`TASK-009` without stopping for intermediate approvals)*  
**Last Updated:** `2026-12-27`

> [!IMPORTANT]
> **OVERRIDE — Single-Run Full-Build Mode (Mandatory Reading):**  
> - **Claude is explicitly authorized to execute `CLAUDE/TASK-001` through `CLAUDE/TASK-009` continuously end-to-end in one session / one day** to produce the complete working application (specs, backend, DB migrations, auth/security, routing/ROI, ESP32 firmware with `SimulatedSensorDriver`, frontend dashboard, `/driver` PWA, `ETA_full` forecasting, and automated tests).  
> - **Do NOT stop between tasks, do NOT wait for Antigravity approval between tasks, do NOT wait for Hackathon Day 1–14 calendar gates, and do NOT wait for Replit or physical hardware to begin coding.**  
> - [`EXECUTION-SCHEDULE.md`](./EXECUTION-SCHEDULE.md) is kept only as historical reference for the optional 14-day multi-agent plan. **Individual `CLAUDE/TASK-*.md` files define `WHAT` to build — build ALL of them together as one coherent codebase.**  
> - Replit (`REPLIT/TASK-001`–`004`) is only for later cloud hosting/deployment & optional UI polish once Claude finishes the full codebase.  
> - Keep **all** technical, security, waste-segregation, and honesty rules (never claim physical hardware was tested if only simulated; never claim a test passed without running it).

---

## 1. Contract Lifecycle Rule (`v1.0.0` Draft → Approved)

1. **`v1.0.0` is self-locked as soon as `CLAUDE/TASK-001` writes the three spec files** — Claude proceeds immediately to `TASK-002`–`009` in the same run without stopping.
2. **Claude** produces the three canonical artifacts in `CLAUDE/TASK-001`: `specs/database-schema.sql`, `specs/openapi-v1.yaml`, and `specs/telemetry-state-machine.md`.
3. **Claude** reviews and explicitly marks `v1.0.0` self-locked inline (Antigravity may review after the full build finishes).
4. All downstream tasks implement/reference the approved contract version.
5. Any change after lock requires a written **Architecture Deviation** approved by Antigravity and a semantic version bump (`v1.0.1` patch / `v1.1.0` additive / `v2.0.0` breaking).

---

## 2. Workflow V2 Agent Responsibilities & Allocation

| Agent | Role | Target Share | Core Responsibilities | Hard Boundaries |
| :--- | :--- | :---: | :--- | :--- |
| **Antigravity** *(Lead / Final Authority)* | Chief Architect, Orchestrator & QA Lead | Governance + Direct High-Leverage Work | Canonical architecture & contract approval, task sequencing, deviation approvals, conflict resolution, PR/deliverable reviews, consistency/security audits, GitHub merges & release control. | Never mark unfinished work `COMPLETED`; never merge unverified code or bypass tests. |
| **Claude** *(Full-Stack Solo Builder)* | Primary Software Engineer & End-to-End Application Builder | ~100% of code/specs | **Build everything (`TASK-001`–`009`) continuously in one pass:** formal specs (`TASK-001`–`004`), backend, PostgreSQL migrations, auth/security, IoT telemetry, `CVRP-S` routing & fallback, sensor-abstracted ESP32 firmware (+ `SimulatedSensorDriver`), frontend/PWA core, ROI, `ETA_full` forecasting & automated tests. | Keep all security, segregation, and honesty rules; clearly label simulated data/tests vs. physical hardware. Do **not** stop between tasks to wait for approvals. |
| **Replit** *(Environment + Secondary Builder)* | Integrated Cloud Environment, Deployment & Secondary Builder | ~35–40% | Cloud hosting (`Reserved VM`), Managed PostgreSQL provisioning, Dev/Deployment Secrets, GitHub sync, running/previewing Claude's code, HTTPS/CSRF/SSE/mobile integration testing, visual/UI polish, independent UX critique, and Day-12 freeze deployment. | Never silently replace Claude's approved code; never alter contracts/schemas/segregation/auth unilaterally; never deploy live demo on `Autoscale`. |
| **Gemini** *(Emergency Only)* | Last-Resort Backup & Independent Second Opinion | **≤ 10%** *(0% routine)* | Quota exhaustion failover, deadlock unblocking, critical second opinions, or crunch capacity. | Zero routine work; activated only via Antigravity entry in `GEMINI/EMERGENCY-TASKS.md`. |

---

## 3. Dependency Types & Local-to-Replit PostgreSQL Parity

Every task explicitly separates:
- **Development dependencies:** Genuinely required before local coding/spec work begins.
- **Integration dependencies:** Required before connecting to Replit cloud, external APIs, or physical hardware.
- **Deployment dependencies:** Required before production publishing on Replit `Reserved VM` / live demo.

> **Local PostgreSQL ↔ Replit Managed PostgreSQL Consistency:**  
> Claude develops `CLAUDE/TASK-005` locally against standard **PostgreSQL 15+** using **declarative migrations** (zero Replit-only SQL extensions). Both environments read connection strings from environment variables matching `.env.example` (never committed). No backend task is finally accepted until those exact migrations run cleanly on **Replit Managed PostgreSQL** during `REPLIT/TASK-002`.

---

## 4. Explicit 12-Step Git Workflow, Branch Rules & Recovery Playbook

### Required 12-Step Workflow (Every Code/Spec Task)
1. Clone or sync the canonical repository (`Dabuynyx/waffirha`, latest `main`).
2. Create the assigned feature branch from latest `main`.
3. Inspect existing code/specs before making edits.
4. Implement **only** the assigned task scope.
5. Run relevant automated tests.
6. Run build and type checks where applicable.
7. Commit with a clear, descriptive message.
8. Push the feature branch to GitHub.
9. Open a Pull Request or submit a reviewable handover (all 9 fields in Section 9).
10. In 1-Day Full-Build Mode, **do not stop here** — continue straight through `TASK-001`–`009` on one branch (e.g., `claude/full-build-v1`) and submit one consolidated handover at the end.
11. Merge into `main` once tests/build pass (no intermediate Antigravity wait required).
12. Verify `main` (clean tree, checks/build green) after merging.

### Branch Conventions
- `claude/task-xxx-description`
- `replit/task-xxx-description`
- `antigravity/task-xxx-description`

### Conflict Prevention Rules
1. Never overwrite another agent's uncommitted changes.
2. Never force-push over another agent's work.
3. In 1-Day Full-Build Mode, Claude may work continuously on one branch (`claude/full-build-v1`) or directly on the working branch without waiting for intermediate merge approvals.
4. If multiple tasks touch the same files, Antigravity determines sequencing.
5. Always inspect the latest `main` before starting a new task.

### Recovery Playbook
- **Failed merge:** Run `git merge --abort` (or rebase on latest `main`), resolve with Antigravity sequencing—never force-push past conflicts.
- **Conflicting DB migrations:** Use linear sequential/timestamped migration files owned by Claude (`CLAUDE/TASK-005`+); never edit an already-merged migration—add a forward fix migration instead.
- **Broken `main` build:** Immediately `git revert <bad-sha>` on `main` to keep `main` green, reopen the originating task as `REJECTED`, and fix on a fresh branch.

---

## 5. Claude–Replit Integration Modes & Validated Boundaries

| Mode | Verified Capabilities | Permissions / Limits / Separate Credits | Role in WAFFIRHA |
| :--- | :--- | :--- | :--- |
| **1. Claude Code + GitHub** | Full multi-file editing, local terminal tests, debugging, Git branching & commits directly on `Dabuynyx/waffirha`. | Uses **Anthropic plan/API quota** only; no built-in Replit cloud DB or preview URL. | **Normal development workflow** for `CLAUDE/TASK-005`–`009`. |
| **2. Official Replit MCP Connector (`https://mcp.replit.com/server/mcp`)** | OAuth-authenticated bridge exposing high-level **Replit Agent** delegation (`create_app_from_prompt`, `update_app_using_prompt`, `ask_question`). | **NO unrestricted filesystem or shell access inside Replit.** Delegates to Replit Agent and consumes **Replit Credits** *plus* Claude usage. Requires Org Owner enablement on Team/Enterprise. | **Selective delegation only** (`ask_question` status checks or bounded env/preview prompts). |
| **3. Replit Workspace + Replit Agent** | Cloud IDE, Managed PostgreSQL (Dev/Prod), Secrets, `Reserved VM`, live preview, **Tools → Git** sync, visual/UI polish. | Consumes **Replit Credits**; Agent has read-only access to Prod DB; switching deployment type can clear Deployment Secrets. | **Environment, integration, UI polish, mobile preview & deployment** (`REPLIT/TASK-001`–`004`). |

- **How Claude's changes reach Replit:** Merged to GitHub `main` → Replit pulls via **Tools → Git**.
- **How Replit's changes return to GitHub:** Committed to `replit/task-xxx-description` → pushed → Antigravity review & merge to `main`.
- **Preventing duplicate work:** Never run Claude Code and Replit Agent on the same task/files simultaneously.
- **Manual OAuth Authorizations Still Required *(NOT Yet Connected)*:**
  - [ ] Authorize **Replit OAuth connector** inside Claude *(optional CLI: `claude mcp add --transport http replit https://mcp.replit.com/server/mcp`)*.
  - [ ] Authorize **GitHub OAuth** inside Replit **Tools → Git** on Day 1.
  - [ ] Register free **OpenRouteService API key** and confirm **Replit Core `Reserved VM` credits**.

---

## 6. Master Task Overview

| Task ID | Description | Owner | Supporting | Priority | Status | Dependencies (`Dev` / `Int` / `Deploy`) |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| [`CLAUDE/TASK-001`](./CLAUDE/TASK-001.md) | `v1.0.0` PostgreSQL DDL, OpenAPI 3.1, Cookie/CSRF/Security Spec & 10-State Hysteresis | **Claude** | — | CRITICAL | `READY` | Proceed directly (continuous run 1/9) |
| [`CLAUDE/TASK-002`](./CLAUDE/TASK-002.md) | Waste-Segregated `ORS VROOM` + `CACHED_2OPT`, Hard Validator, Polyline Caching & Fixtures | **Claude** | — | CRITICAL | `READY` | After `TASK-001` in same run (2/9) |
| [`CLAUDE/TASK-003`](./CLAUDE/TASK-003.md) | Flexible ESP32 Sensor-Abstraction, Signal Processing, Calibration & Ring-Buffer Spec | **Claude** | — | HIGH | `READY` | After `TASK-001` in same run (3/9) |
| [`CLAUDE/TASK-004`](./CLAUDE/TASK-004.md) | 18-Container Amman Demo Dataset, Diurnal Fill Curves & ROI Sensitivity Audit | **Claude** | — | MEDIUM | `READY` | After `TASK-002` in same run (4/9) |
| [`CLAUDE/TASK-005`](./CLAUDE/TASK-005.md) | Core Backend, PG 15+ Migrations, Security/CSRF/Cookie Auth, Telemetry, 10-State & Simulator | **Claude** | — | CRITICAL | `READY` | After `TASK-001` in same run (5/9) — no Replit wait |
| [`CLAUDE/TASK-006`](./CLAUDE/TASK-006.md) | Multi-Waste Routing (`ORS VROOM` + `CACHED_2OPT` + Hard Rejection) & Jordan ROI/CO₂ Engine | **Claude** | — | CRITICAL | `READY` | After `TASK-005` in same run (6/9) — `CACHED_2OPT` works without `ORS_API_KEY` |
| [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) | Pluggable ESP32 Firmware (`IFillSensor`/`IWeightSensor`, Sim Mode & Ring Buffer) | **Claude** | — | HIGH | `READY` | After `TASK-003` in same run (7/9) — host/sim mode needs no hardware |
| [`CLAUDE/TASK-008`](./CLAUDE/TASK-008.md) | Frontend Core: Manager Dashboard, Leaflet Map, Cookie SSE Client (+ CSRF) & `/driver` PWA | **Claude** | — | CRITICAL | `READY` | After `TASK-005`/`006` in same run (8/9) |
| [`CLAUDE/TASK-009`](./CLAUDE/TASK-009.md) | `ETA_full` Linear-Regression Forecasting & Hardening / Bug Fixes | **Claude** | — | MEDIUM | `READY` | After `TASK-008` in same run (9/9) — no Day 10 wait |
| [`REPLIT/TASK-001`](./REPLIT/TASK-001.md) | Replit Environment Bootstrap, Managed PostgreSQL, Secrets & GitHub Sync | **Replit** | Antigravity | CRITICAL | `BLOCKED` | **Dev:** Day 1 *(parallel w/ `CLAUDE/TASK-005`)* · **Int:** Approved `v1.0.0` keys · **Deploy:** `Reserved VM` credits |
| [`REPLIT/TASK-002`](./REPLIT/TASK-002.md) | `Reserved VM` Publishing, DB Migration Parity, CSRF/Cookie/SSE Live Integration Test | **Replit** | Claude | CRITICAL | `BLOCKED` | **Dev:** `REPLIT/TASK-001` + `CLAUDE/TASK-005` + `CLAUDE/TASK-008` |
| [`REPLIT/TASK-003`](./REPLIT/TASK-003.md) | Visual Refinement, Bilingual EN/AR Mobile UI Polish & Independent UX Review | **Replit** | Claude | HIGH | `BLOCKED` | **Dev:** `CLAUDE/TASK-006` + `CLAUDE/TASK-008` + `REPLIT/TASK-002` |
| [`REPLIT/TASK-004`](./REPLIT/TASK-004.md) | Post-User-Testing UI/Copy Polish & Day-12 Feature-Freeze Production Deployment | **Replit** | Antigravity | HIGH | `BACKLOG` | **Dev:** Days 9–10 User Testing + `CLAUDE/TASK-009` |
| [`GEMINI/EMERGENCY-TASKS`](./GEMINI/EMERGENCY-TASKS.md) | Emergency-Only Escalation Queue (0 Active Tasks) | **Gemini** | Antigravity | — | `BACKLOG` | Emergency Policy Trigger Only |

---

## 7. Live Status Board

- **Ready Now (1-Day Continuous Run):** `CLAUDE/TASK-001` through `CLAUDE/TASK-009` — **ALL `READY`**, execute continuously in order without stopping.
- **In Progress:** *None yet*
- **Optional Post-Build (Replit Hosting & Polish):** `REPLIT/TASK-001`–`004`
- **Emergency Only:** `GEMINI/EMERGENCY-TASKS`
- **Completed:** Foundation research (`README.md`, `docs/01`–`09`, `081ce0c`) + `AI TASKS/` audit (`588f708`) + V2 restructure (`d0595f0`) + final V2 engineering audit (`b8b9fd7`) + master 14-day execution schedule ([`EXECUTION-SCHEDULE.md`](./EXECUTION-SCHEDULE.md))

---

## 8. Integration Approval Gate & 9-Field Handover Protocol

1. Antigravity owns the canonical architecture and approves every contract version before lock.
2. No agent may unilaterally change approved contracts, schemas, segregation rules, or auth/CSRF policies.
3. No task is `COMPLETED` until both acceptance criteria **and** integration compatibility are verified by Antigravity.

Every task submitted for `REVIEW` must report **9 fields** in Section 9 (**Handover**):
1. Task ID & final status · 2. Exact files created/modified/deleted · 3. GitHub branch & commit hash · 4. Spec/contract version used · 5. Tests executed & actual results · 6. Acceptance criteria passed/failed (*Must-Pass / Graceful-Degradation / Optional*) · 7. Known limitations & unresolved issues · 8. External dependencies & config required · 9. Remaining work & recommended next task.
*(Strict honesty rule: never claim a test passed if not executed; never claim hardware was tested if only simulated data was used; never claim an account/deployment is connected without verification.)*

---

## 9. Locked Architectural Decisions (Preserved Hackathon Constraints)

1. **Hackathon Started — Build Full App Immediately:** All `CLAUDE/TASK-001`–`009` specs and production code may be built right now in a single continuous run. Real-user phone testing and physical hardware bench checks remain tracked separately as follow-up verification once the app is built.
2. **Flexible Hardware Architecture:** Recommended prototype is `ESP32 DevKit (38-pin)` + `VL53L0X` + `5 kg Load Cell & HX711` (**unpurchased & unverified until bench-tested!**). Firmware must use pluggable sensor interfaces + `SimulatedSensorDriver`.
3. **Measurement Honesty:** Distance + weight sensors never identify waste materials; waste streams live on container records with an audit trail.
4. **Strict Provenance Isolation:** Server-tagged `HARDWARE_LIVE`, `SIMULATED`, or `REPLAY_FALLBACK`; simulated data never overwrites `BIN-01`.
5. **Waste Segregation & Hard Rejection:** One stream per vehicle trip by default; multi-stream requires `is_physically_separated_verified = true`. Pre-solve partitioning + shared post-solve **hard rejection (`validateRouteCompatibility()`, HTTP `422`)** run on both `ORS_VROOM` and `CACHED_2OPT`.
6. **Security, Cookie SSE & CSRF:** Same-origin `HttpOnly; Secure; SameSite=Lax` cookie (`waffirha_session`, ≥256-bit hashed in `sessions`, rotated on login), `Argon2id`/`scrypt` PIN hashing, login rate limiting, CSRF `Origin` + `X-Requested-With: Waffirha` check on cookie mutations, RBAC + facility/driver ownership checks, body size limits (`16 KB` / `100 KB`), zero query-param tokens. `ESP32` uses `X-Device-Key` + dual-key rotation + `seq` replay check.
7. **Replit Hosting & Resilient Routing:** `Reserved VM` (~$15/mo), SSE + 5 s poll fallback, `ORS VROOM` + `CACHED_2OPT` over **cached Amman road matrix AND road polylines**.
8. **Jordan Financial Honesty:** Default diesel **`0.900 JOD/L`** (editable), CO₂ **`2.68 kg CO₂e/L`**, outdoor production BOM **`~38–68 JOD`**.

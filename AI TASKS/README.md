# WAFFIRHA — Multi-Agent Engineering Control Hub (Workflow V2)

**Orchestration Authority:** Antigravity (Chief Architect, Engineering Manager & Final QA Authority)  
**Repository:** https://github.com/Dabuynyx/waffirha (`main`)  
**Project Phase:** Pre-Hackathon Preparation *(Zero production code or firmware built yet — preparing for the 14-day ZINC × Replit Hackathon)*  
**Target Contract Baseline:** `v1.0.0` — **DRAFT (Not Yet Produced or Approved)** *(becomes **APPROVED & LOCKED** only after `CLAUDE/TASK-001` delivers all three artifacts and Antigravity explicitly approves them)*  
**Last Updated:** `2026-12-26`

> [!IMPORTANT]
> **Master Execution Schedule (Mandatory Reading):** [`EXECUTION-SCHEDULE.md`](./EXECUTION-SCHEDULE.md) is the **single central 14-day operating plan** for WAFFIRHA.  
> - **All agents MUST follow [`EXECUTION-SCHEDULE.md`](./EXECUTION-SCHEDULE.md) rather than independently choosing tasks from their folders.**  
> - **`EXECUTION-SCHEDULE.md` determines `WHEN` tasks happen** (order, day, parallelism, milestone gates). **Individual task files determine `WHAT` tasks require.**  
> - **Antigravity Supervision Model:** Execute in assigned batches, self-validate against task Acceptance Criteria, and submit **one consolidated handover per batch/milestone**. Antigravity reviews at milestone gates and architectural/integration boundaries — escalate immediately only on defined exceptions (contract change, architectural contradiction, security decision, cross-agent block, unresolved blocker, or scope change).

---

## 1. Contract Lifecycle Rule (`v1.0.0` Draft → Approved)

1. **`v1.0.0` is currently a target baseline (`DRAFT`), NOT an approved release.** Do not treat it as locked until `CLAUDE/TASK-001` completes.
2. **Claude** produces the three canonical artifacts in `CLAUDE/TASK-001`: `specs/database-schema.sql`, `specs/openapi-v1.yaml`, and `specs/telemetry-state-machine.md`.
3. **Antigravity** reviews and explicitly approves all three artifacts before changing `v1.0.0` to **APPROVED & LOCKED**.
4. All downstream tasks implement/reference the approved contract version.
5. Any change after lock requires a written **Architecture Deviation** approved by Antigravity and a semantic version bump (`v1.0.1` patch / `v1.1.0` additive / `v2.0.0` breaking).

---

## 2. Workflow V2 Agent Responsibilities & Allocation

| Agent | Role | Target Share | Core Responsibilities | Hard Boundaries |
| :--- | :--- | :---: | :--- | :--- |
| **Antigravity** *(Lead / Final Authority)* | Chief Architect, Orchestrator & QA Lead | Governance + Direct High-Leverage Work | Canonical architecture & contract approval, task sequencing, deviation approvals, conflict resolution, PR/deliverable reviews, consistency/security audits, GitHub merges & release control. | Never mark unfinished work `COMPLETED`; never merge unverified code or bypass tests. |
| **Claude** *(Primary Builder)* | Primary Software Engineer & Main Application Builder | ~50–55% | Formal specs (`TASK-001`–`004`) **AND** Day 1+ core engineering (`TASK-005`–`009`): backend, PostgreSQL migrations, auth/security, IoT telemetry, `CVRP-S` routing & fallback, sensor-abstracted ESP32 firmware, frontend/PWA core, ROI, forecasting & automated tests. | Zero production code before Hackathon Day 1; never execute `BLOCKED` tasks; never overwrite Replit's uncommitted work. |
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
10. **Antigravity** reviews and approves (or rejects with concrete fix items).
11. Merge approved branch into `main` (Antigravity authorization required).
12. Verify `main` (clean tree, checks/build green) after merging.

### Branch Conventions
- `claude/task-xxx-description`
- `replit/task-xxx-description`
- `antigravity/task-xxx-description`

### Conflict Prevention Rules
1. Never overwrite another agent's uncommitted changes.
2. Never force-push over another agent's work.
3. Never independently merge to `main` without Antigravity authorization.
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
| [`CLAUDE/TASK-001`](./CLAUDE/TASK-001.md) | Draft `v1.0.0` PostgreSQL DDL, OpenAPI 3.1, Cookie/CSRF/Security Spec & 10-State Hysteresis | **Claude** | Antigravity | CRITICAL | `READY` | Dev: `docs/03`, `docs/09` |
| [`CLAUDE/TASK-002`](./CLAUDE/TASK-002.md) | Waste-Segregated `ORS VROOM` + `CACHED_2OPT`, Hard Validator, Polyline Caching & Fixtures | **Claude** | Antigravity | CRITICAL | `BLOCKED` | Dev: Approved `v1.0.0` (`CLAUDE/TASK-001`) |
| [`CLAUDE/TASK-003`](./CLAUDE/TASK-003.md) | Flexible ESP32 Sensor-Abstraction, Signal Processing, Calibration & Ring-Buffer Spec | **Claude** | Antigravity | HIGH | `BLOCKED` | Dev: Approved `v1.0.0` (`CLAUDE/TASK-001`) |
| [`CLAUDE/TASK-004`](./CLAUDE/TASK-004.md) | 18-Container Amman Demo Dataset, Diurnal Fill Curves & ROI Sensitivity Audit | **Claude** | Antigravity | MEDIUM | `BACKLOG` | Dev: `CLAUDE/TASK-001`, `CLAUDE/TASK-002` |
| [`CLAUDE/TASK-005`](./CLAUDE/TASK-005.md) | Core Backend, PG 15+ Migrations, Security/CSRF/Cookie Auth, Telemetry, 10-State & Simulator | **Claude** | Replit | CRITICAL | `BLOCKED` | **Dev:** Day 1 + Approved `v1.0.0` · **Int:** `REPLIT/TASK-001` · **Deploy:** `REPLIT/TASK-002` |
| [`CLAUDE/TASK-006`](./CLAUDE/TASK-006.md) | Multi-Waste Routing (`ORS VROOM` + `CACHED_2OPT` + Hard Rejection) & Jordan ROI/CO₂ Engine | **Claude** | Replit | CRITICAL | `BLOCKED` | **Dev:** `CLAUDE/TASK-002` + `CLAUDE/TASK-005` · **Int:** `ORS_API_KEY` · **Deploy:** `REPLIT/TASK-002` |
| [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) | Pluggable ESP32 Firmware (`IFillSensor`/`IWeightSensor`, Sim Mode & Ring Buffer) | **Claude** | Antigravity | HIGH | `BLOCKED` | **Dev:** Day 1 + `CLAUDE/TASK-003` · **Int:** Hardware Purchase + Bench Validation + `REPLIT/TASK-002` |
| [`CLAUDE/TASK-008`](./CLAUDE/TASK-008.md) | Frontend Core: Manager Dashboard, Leaflet Map, Cookie SSE Client (+ CSRF) & `/driver` PWA | **Claude** | Replit | CRITICAL | `BLOCKED` | **Dev:** `CLAUDE/TASK-005` · **Int:** `CLAUDE/TASK-006` + `REPLIT/TASK-002` |
| [`CLAUDE/TASK-009`](./CLAUDE/TASK-009.md) | `ETA_full` Linear-Regression Forecasting & Complex Functional Fixes (≥10 User Tests) | **Claude** | Replit | MEDIUM | `BACKLOG` | **Dev:** `CLAUDE/TASK-008` + Days 9–10 User Testing (`docs/08`) |
| [`REPLIT/TASK-001`](./REPLIT/TASK-001.md) | Replit Environment Bootstrap, Managed PostgreSQL, Secrets & GitHub Sync | **Replit** | Antigravity | CRITICAL | `BLOCKED` | **Dev:** Day 1 *(parallel w/ `CLAUDE/TASK-005`)* · **Int:** Approved `v1.0.0` keys · **Deploy:** `Reserved VM` credits |
| [`REPLIT/TASK-002`](./REPLIT/TASK-002.md) | `Reserved VM` Publishing, DB Migration Parity, CSRF/Cookie/SSE Live Integration Test | **Replit** | Claude | CRITICAL | `BLOCKED` | **Dev:** `REPLIT/TASK-001` + `CLAUDE/TASK-005` + `CLAUDE/TASK-008` |
| [`REPLIT/TASK-003`](./REPLIT/TASK-003.md) | Visual Refinement, Bilingual EN/AR Mobile UI Polish & Independent UX Review | **Replit** | Claude | HIGH | `BLOCKED` | **Dev:** `CLAUDE/TASK-006` + `CLAUDE/TASK-008` + `REPLIT/TASK-002` |
| [`REPLIT/TASK-004`](./REPLIT/TASK-004.md) | Post-User-Testing UI/Copy Polish & Day-12 Feature-Freeze Production Deployment | **Replit** | Antigravity | HIGH | `BACKLOG` | **Dev:** Days 9–10 User Testing + `CLAUDE/TASK-009` |
| [`GEMINI/EMERGENCY-TASKS`](./GEMINI/EMERGENCY-TASKS.md) | Emergency-Only Escalation Queue (0 Active Tasks) | **Gemini** | Antigravity | — | `BACKLOG` | Emergency Policy Trigger Only |

---

## 7. Live Status Board

- **Ready Now (Wave 1 — Pre-Hackathon):** `CLAUDE/TASK-001` *(CRITICAL — execute FIRST to draft `v1.0.0`)*
- **In Progress:** *None yet*
- **Blocked:** `CLAUDE/TASK-002`, `CLAUDE/TASK-003` *(on Antigravity approval of `CLAUDE/TASK-001`)*; `CLAUDE/TASK-005`–`008` & `REPLIT/TASK-001`–`003` *(on Hackathon Day 1 + upstream gates)*
- **Backlog:** `CLAUDE/TASK-004`, `CLAUDE/TASK-009`, `REPLIT/TASK-004`, `GEMINI/EMERGENCY-TASKS`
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

1. **No Production Code Before Hackathon Day 1** (preserve 14-day schedule, parallel software/hardware tracks, early tester recruitment on Days 5–6, ≥10 real-user phone tests, and Day-12 feature freeze).
2. **Flexible Hardware Architecture:** Recommended prototype is `ESP32 DevKit (38-pin)` + `VL53L0X` + `5 kg Load Cell & HX711` (**unpurchased & unverified until bench-tested!**). Firmware must use pluggable sensor interfaces + `SimulatedSensorDriver`.
3. **Measurement Honesty:** Distance + weight sensors never identify waste materials; waste streams live on container records with an audit trail.
4. **Strict Provenance Isolation:** Server-tagged `HARDWARE_LIVE`, `SIMULATED`, or `REPLAY_FALLBACK`; simulated data never overwrites `BIN-01`.
5. **Waste Segregation & Hard Rejection:** One stream per vehicle trip by default; multi-stream requires `is_physically_separated_verified = true`. Pre-solve partitioning + shared post-solve **hard rejection (`validateRouteCompatibility()`, HTTP `422`)** run on both `ORS_VROOM` and `CACHED_2OPT`.
6. **Security, Cookie SSE & CSRF:** Same-origin `HttpOnly; Secure; SameSite=Lax` cookie (`waffirha_session`, ≥256-bit hashed in `sessions`, rotated on login), `Argon2id`/`scrypt` PIN hashing, login rate limiting, CSRF `Origin` + `X-Requested-With: Waffirha` check on cookie mutations, RBAC + facility/driver ownership checks, body size limits (`16 KB` / `100 KB`), zero query-param tokens. `ESP32` uses `X-Device-Key` + dual-key rotation + `seq` replay check.
7. **Replit Hosting & Resilient Routing:** `Reserved VM` (~$15/mo), SSE + 5 s poll fallback, `ORS VROOM` + `CACHED_2OPT` over **cached Amman road matrix AND road polylines**.
8. **Jordan Financial Honesty:** Default diesel **`0.900 JOD/L`** (editable), CO₂ **`2.68 kg CO₂e/L`**, outdoor production BOM **`~38–68 JOD`**.

# WAFFIRHA — Master Agent Execution Schedule (14-Day Operating Plan)

> [!IMPORTANT]
> **OVERRIDE (2026-12-27) — 1-DAY SINGLE-AGENT FULL-BUILD MODE ACTIVE:**  
> This 14-day multi-agent schedule is **superseded** for software implementation. **Claude is authorized to execute ALL of `CLAUDE/TASK-001` through `CLAUDE/TASK-009` continuously end-to-end in a single day / single session** without stopping between tasks, without waiting for Antigravity milestone gates, without waiting for Day 1–14 calendar dates, without waiting for Replit (`REPLIT/TASK-001`–`004`), and without waiting for physical hardware (`TASK-007` uses `SimulatedSensorDriver` + host unit tests).  
> Keep this document only as reference for optional post-build Replit hosting, physical bench testing, and real-user phone testing.

**Repository:** https://github.com/Dabuynyx/waffirha (`main`)  
**Authority:** Antigravity (Chief Architect, Project Manager & Final QA Authority)  
**Agents & Allocation:**  
- **Claude — Primary Builder (~50–55%):** Formal specs (`TASK-001`–`004`), backend/DB/auth/telemetry/simulator (`TASK-005`), multi-waste routing & ROI/CO₂ (`TASK-006`), pluggable ESP32 firmware (`TASK-007`), frontend core & `/driver` PWA (`TASK-008`), `ETA_full` forecasting & complex `P0`/`P1` functional fixes (`TASK-009`).  
- **Replit — Environment, Integration & Secondary Builder (~35–40%):** Cloud workspace, Managed PostgreSQL, Secrets & GitHub sync (`TASK-001`), `Reserved VM` publishing & live HTTPS/Cookie/CSRF/SSE integration (`TASK-002`), visual/mobile EN-AR polish & independent UX review (`TASK-003`), post-testing UI/copy polish & Day-12 freeze deployment (`TASK-004`).  
- **Antigravity — Chief Architect & Coordinator:** Owns `v1.0.0` contract lock, sequencing, milestone reviews, branch merges, security/reliability audit, real-user triage, Day-12 feature freeze, and demo readiness sign-off.  
- **Gemini — Emergency Backup Only (≤10%; 0% routine):** No routine assignments. Activated **only** by Antigravity under [`GEMINI/EMERGENCY-TASKS.md`](./GEMINI/EMERGENCY-TASKS.md).  

**Duration:** 14 Days *(Hackathon Build, ≥10 Real-User Phone Tests, Feature Freeze & Live Demo)*  
**Status Convention:** `NOT STARTED → IN PROGRESS → REVIEW → ACCEPTED` *(Rejected work returns to its assigned agent with concrete fix items before re-submission.)*  
**Last Updated:** `2026-12-26`

> **Core Operating Rule (`WHEN` vs. `WHAT`):**  
> - **This master schedule determines `WHEN` tasks execute, in what order, and which gate authorizes progression.**  
> - **Individual task files ([`CLAUDE/TASK-*.md`](./CLAUDE/), [`REPLIT/TASK-*.md`](./REPLIT/)) determine `WHAT` each task requires** *(do not duplicate full task specs here)*.  
> - **Agents MUST follow this schedule rather than independently picking tasks from their folders.**  
> - **Strict honesty rule:** Never claim a test passed if it was not executed; never claim physical hardware was verified using only simulated or `curl` data; never claim external accounts/deployments are connected without verification.

---

## 1. Master 14-Day At-a-Glance Summary

| Day | Phase | Who Starts | Active Task ID(s) / Track | Mode | Milestone Gate | Status |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| **1** | Contract Lock, Specs & Cloud Bootstrap | Claude → Antigravity → Claude + Replit | `CLAUDE/TASK-001`, then `CLAUDE/TASK-002`–`004` + `REPLIT/TASK-001` | Sequential → `PARALLEL` | **Gate #1:** `v1.0.0` Contract & Architecture Lock | `NOT STARTED` |
| **2** | Backend & DB Foundation | Antigravity → Claude + Hardware Lead | `CLAUDE/TASK-005` (Part 1) + Team Hardware Bench Assembly (`docs/02`) | Sequential → `PARALLEL` | **Gate #2:** Specs (`TASK-002`–`004`) & Cloud Env (`REPLIT/TASK-001`) | `NOT STARTED` |
| **3** | Backend Verification & Routing Kickoff | Claude + Hardware Lead | `CLAUDE/TASK-005` (Part 2) → `CLAUDE/TASK-006` (Part 1) + Sensor Bench Tests (`docs/02`) | Sequential → `PARALLEL` | **Gate #3:** Core Backend & DB (`CLAUDE/TASK-005`) | `NOT STARTED` |
| **4** | Routing/ROI & Firmware Host Build | Claude | `CLAUDE/TASK-006` (Part 2) + `CLAUDE/TASK-007` (Part 1, host build) | `PARALLEL` *(disjoint dirs)* | **Gate #4:** Routing/ROI & Firmware Host Build | `NOT STARTED` |
| **5** | Frontend Core, `/driver` PWA & Recruitment | Claude + Product/Ops Lead | `CLAUDE/TASK-008` (Part 1) + Real-User Recruitment (`docs/08` §2) | `PARALLEL` | *(Self-validated batch in progress)* | `NOT STARTED` |
| **6** | Frontend Sign-Off & Live `Reserved VM` | Claude → Antigravity → Replit + Ops Lead | `CLAUDE/TASK-008` (Part 2) → `REPLIT/TASK-002` + Recruitment Confirm (`docs/08`) | Sequential + `PARALLEL` ops | **Gate #5:** Frontend Core (`CLAUDE/TASK-008`) | `NOT STARTED` |
| **7** | Live Hardware Link & Visual/Mobile Polish | Antigravity → Hardware Lead + Replit | `CLAUDE/TASK-007` (Part 2, physical soak) + `REPLIT/TASK-003` (UI polish) | Sequential → `PARALLEL` | **Gate #6:** Live Cloud Integration (`REPLIT/TASK-002`) | `NOT STARTED` |
| **8** | Security Audit & User-Testing Prep | Antigravity → Replit → Team | Security/Reliability Audit (`docs/09`), Pre-Test Publish, Dry Run (`docs/08` §5) | Sequential *(+ buffer)* | **Gate #7:** Full System, Hardware & Security Review | `NOT STARTED` |
| **9** | Real-User Phone Testing (Wave 1a) | Human Facilitators | Wave 1a: 4–5 Amman participants (`docs/08`) | Sequential *(no routine code)* | *(Exception-only evening health check)* | `NOT STARTED` |
| **10** | Real-User Phone Testing (Wave 1b) & Triage | Human Facilitators → Antigravity | Wave 1b: 6–8 cumulative (`docs/08`) → Triage | Sequential | **Gate #8:** Real-User Evaluation & `P0`/`P1` Triage | `NOT STARTED` |
| **11** | Functional Fixes, `ETA_full` & UI Copy PR | Claude → Antigravity → Replit | `CLAUDE/TASK-009` → `REPLIT/TASK-004` (Part 1, UI/copy PR) | Sequential | **Gate #9:** Fixes & `ETA_full` (`CLAUDE/TASK-009`) | `NOT STARTED` |
| **12** | Freeze Deploy, Wave 2 (≥10 Users) & FREEZE | Antigravity + Replit → Team | `REPLIT/TASK-004` (Part 2) → Wave 2 (4–5 new users) + Regression (`docs/06` §5) | Sequential → `PARALLEL` | **Gate #10:** **DAY-12 HARD FEATURE FREEZE (EOD)** | `NOT STARTED` |
| **13** | 5× Dress Rehearsals & Failure Drills | Human Team → Antigravity | 6 Demo Checks, 5× Two-Object Script, Drills & 90 s Video (`docs/06`) | Sequential *(zero code)* | **Gate #11:** Final Demo Readiness (`GO`) | `NOT STARTED` |
| **14** | Production Check, Warm-Up & Live Pitch | Replit / Team → Antigravity | T-90 Health Check, T-60 Booth Warm-Up, Live Demo & Closure | Sequential *(zero code)* | Final Delivery Acceptance | `NOT STARTED` |

---

## 2. Antigravity Supervision Model, Escalation & Credit Management

> **Core Principle:** Antigravity manages **outcomes, architecture, and milestones** — it does **not** micromanage implementation between small steps.

### 2.1 Batch Execution & Consolidated Handovers
- Agents execute assigned tasks in meaningful batches, following the 12-step Git workflow in [`AI TASKS/README.md`](./README.md) §4 (`claude/task-xxx-*` / `replit/task-xxx-*` branches; never force-push or merge to `main` without Antigravity authorization).
- Before submitting a handover, the owning agent self-validates against every Acceptance Criterion in the task file (`Must-Pass`, `Graceful-Degradation`, `Optional`).
- Submit **one consolidated handover per completed task batch or milestone** (using the 12-field template in Section 5 plus the 9-field Section 9 record inside each task file) — never one handover per tiny commit.

### 2.2 When Antigravity MUST Intervene (11 Consolidated Milestone Gates)
1. **Architecture & `v1.0.0` contract approval** *(Gate #1, Day 1; Gate #2, Day 2)*
2. **Major engineering milestones** *(Gate #4, Day 4; Gate #5, Day 6; Gate #9, Day 11)*
3. **Backend & PostgreSQL integration** *(Gate #3, Day 3; Gate #6, Day 6–7)*
4. **Hardware-to-platform integration** *(Gate #7, Day 8)*
5. **Full application integration** *(Gate #6, Day 7; Gate #7, Day 8)*
6. **Security & reliability review (`docs/09`)** *(Gate #7, Day 8)*
7. **Real-user testing evaluation & triage (`docs/08`)** *(Gate #8, Day 10)*
8. **Day-12 hard feature freeze** *(Gate #10, Day 12)*
9. **Day-13 final demo readiness** *(Gate #11, Day 13)*

### 2.3 When Antigravity MUST NOT Intervene
Do **not** wait for Antigravity approval:
- After every individual task commit or small implementation step.
- Between sub-tasks inside an authorized batch (e.g., `CLAUDE/TASK-002` → `TASK-003` → `TASK-004` inside Day 1 Step 3).
- For routine bug fixes that stay within approved task specifications.
- For normal unit/integration test runs and documentation updates.
- When one agent can independently proceed on non-blocking work inside its approved boundaries.

### 2.4 Exception-Based Escalation (6 Mandatory Triggers)
Stop and escalate to Antigravity **only** when an agent encounters:
1. An **architectural contradiction** between docs, specs, or runtime behavior.
2. A required change to an **approved API, DB, auth/CSRF, or segregation contract** (requires written Architecture Deviation + semver bump).
3. A **security issue** requiring an architectural decision.
4. A **cross-agent dependency block** preventing progress.
5. An **unresolved technical blocker** (after reasonable investigation, no looping).
6. A requested **scope or dependency change** outside the assigned task file.

### 2.5 Credit, Usage & Time Management Rules
- **Claude credits (~50–55%):** Batch coherent implementation modules (`TASK-005`, `TASK-006`, `TASK-007`, `TASK-008`, `TASK-009`) with clear acceptance criteria. Read specs once per batch — avoid repeatedly re-inspecting unchanged files. Run local tests before pushing.
- **Replit credits (~35–40%):** Reserve Replit Agent/workspace for what only Replit provides: Managed PostgreSQL, Dev/Deployment Secrets, `Reserved VM` publishing, live HTTPS/Cookie/CSRF/SSE integration testing, visual/mobile EN-AR preview polish, and final deployment smoke checks. **Never** duplicate Claude's approved backend, routing, or hook code in Replit.
- **Gemini quota (≤10%, 0% routine):** Do not assign routine tasks. Trigger only via Antigravity entry in [`GEMINI/EMERGENCY-TASKS.md`](./GEMINI/EMERGENCY-TASKS.md) (`EMG-QUOTA-CLAUDE`, `EMG-QUOTA-REPLIT`, `EMG-SECOND-OPINION`, or `EMG-DEMO-RECOVERY`).
- **Built-in buffers:** Margin hours are preserved on **Day 2** (backend build absorb), **Day 8** (integration/security buffer ahead of real-user testing), and **Day 11** (fix buffer ahead of Day-12 freeze). If behind schedule, cut `Optional` / `COULD HAVE` items first — **never** cut waste segregation, security/CSRF controls, `CACHED_2OPT`, ≥10 real-user phone tests, or the Day-12 freeze.

### 2.6 Pre-Hackathon Readiness Gate (Day 0 — Non-Coding Prep per [`docs/06`](../docs/06-demo-playbook-and-14-day-roadmap.md) §6)
Complete **before Day 1 kickoff** (zero production code or firmware):
- Purchase local bench kit in Amman: `ESP32 DevKit (38-pin)`, **`GY-VL53L0XV2`** *(NOT `GY-53`)*, `5 kg Load Cell + HX711`, `100 nF` ceramic capacitor, backup `HC-SR04` + `1kΩ/2kΩ` resistors, rigid cantilever plates/M4–M5 hardware, and 35–45 cm indoor bin with white/light liner.
- Register free **OpenRouteService API key** (`ORS_API_KEY`).
- Confirm **Replit Core credits** cover a **`Reserved VM` (`0.5 vCPU / 2 GiB`, ~$15/mo)** for the build & demo period.
- Verify a dedicated **2.4 GHz mobile hotspot** (spare phone/SIM) with strong indoor cellular data.
- Prepare manual **GitHub OAuth** access for Replit **Tools → Git** *(and optional Claude–Replit MCP OAuth if desired)*.
- **Fast-Track Note:** Per [`AI TASKS/README.md`](./README.md) §9, zero production code may exist before Hackathon Day 1. However, if `CLAUDE/TASK-001`–`004` (specifications only) are completed and approved by Antigravity prior to Day 1, Day 1 starts directly at **Day 2 Step 2 (`CLAUDE/TASK-005`)** in parallel with **Day 1 Step 4 (`REPLIT/TASK-001`)**, gifting the team an extra full day of integration & testing buffer.

---

## 3. Chronological 14-Day Execution Schedule

### DAY 1 — Architecture Finalization, `v1.0.0` Contract Lock, Remaining Specs & Cloud Bootstrap
**Starts with:** Claude (`CLAUDE/TASK-001`) | **Active Tasks:** `CLAUDE/TASK-001`–`004`, `REPLIT/TASK-001` | **Milestone Gate:** Gate #1 (`v1.0.0` Contract Lock) | **Day Status:** `NOT STARTED`

**Step 1 — Claude**
- **Mode:** `ENTRY POINT` *(Day 1 start — no upstream task prerequisite; Day 0 physical/account prep in progress or complete).*
- **Starting Condition:** Hackathon Day 1 authorized *(or pre-hackathon spec kickoff)*; `docs/03` and `docs/09` available on `main`.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-001`](./CLAUDE/TASK-001.md)
- **Est. Time & Credit Focus:** ~3–4 h (single focused spec batch).
- **Expected Output:** Canonical `v1.0.0` draft artifacts on `claude/task-001-v1-contract`: `specs/database-schema.sql`, `specs/openapi-v1.yaml`, and `specs/telemetry-state-machine.md`, plus completed handover.
- **Testing Requirements:** Validate YAML syntax and every `$ref` in `specs/openapi-v1.yaml`; verify PG 15+ DDL consistency (`sessions`, `vehicle_compartments`, `CHECK` constraints, no unsupported extensions); hand-trace all ≥10 state-machine JSON vectors (including cardboard high-fill/low-weight ≠ sensor fault).
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 1 Step 2 (`Milestone Gate #1`).

**Step 2 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 1 Step 1 (CLAUDE/TASK-001) handover is submitted.`
- **Starting Condition:** `CLAUDE/TASK-001` in `REVIEW` with all 3 deliverable files pushed.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #1 — v1.0.0 Contract & Architecture Approval` *(reviews [`CLAUDE/TASK-001`](./CLAUDE/TASK-001.md))*
- **Est. Time & Credit Focus:** ~1 h (single consolidated contract review).
- **Expected Output:** Written approval changing `v1.0.0` from `DRAFT` → **`APPROVED & LOCKED`**, merge `claude/task-001-v1-contract` into `main`, `CLAUDE/TASK-001` marked `ACCEPTED`, and authorization for Day 1 Steps 3 & 4 in parallel.
- **Testing Requirements:** Audit cookie/CSRF/SSE security hardening, `vehicle_compartments` segregation schema, zero query-param tokens, and zero contradictions with `docs/03` & `docs/09`.
- **Handover Recipient:** Claude (Step 3) **and** Replit (Step 4)
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 1 Step 3 (`Claude`) **and** Day 1 Step 4 (`Replit`) in `PARALLEL`.

**Step 3 — Claude**
- **Mode:** `BLOCKED — cannot start until Step 2 approves v1.0.0.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(runs alongside Step 4, Replit cloud bootstrap).*
- **Starting Condition:** Approved & locked `v1.0.0` merged to `main` (Step 2). Inside this batch, `CLAUDE/TASK-004` starts only after `CLAUDE/TASK-002` artifacts are finalized.
- **Responsible Agent:** Claude
- **Exact Task ID:** Consolidated Spec Batch — [`CLAUDE/TASK-002`](./CLAUDE/TASK-002.md) + [`CLAUDE/TASK-003`](./CLAUDE/TASK-003.md) → then [`CLAUDE/TASK-004`](./CLAUDE/TASK-004.md)
- **Est. Time & Credit Focus:** ~4–5 h (one consolidated batch across `specs/` — zero production code/firmware).
- **Expected Output:**
  - `TASK-002`: `specs/routing-cvrp-fallback.md`, `specs/polyline-caching-strategy.md`, `specs/routing-test-fixtures.json`.
  - `TASK-003`: `specs/esp32-firmware-architecture.md`, `specs/sensor-filtering-test-vectors.json`.
  - `TASK-004`: `specs/amman-demo-dataset.md`, `specs/roi-sensitivity-matrix.md`.
  - ONE consolidated batch handover (with 9-field records in each task file).
- **Testing Requirements:** Parse both JSON fixture/vector files; hand-trace routing Scenarios (4), (6), (7), and (8) (all 3 hard-rejection traps); verify ORS free-tier quota math; verify sensor median/outlier vectors; recompute every ROI sensitivity row against `docs/05`.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(reviewed at Day 2 Step 1, Gate #2 — do not stop between `TASK-002`, `003`, and `004` unless hitting an escalation trigger)*.
- **Next Execution Step:** Day 2 Step 1 (`Milestone Gate #2`).

**Step 4 — Replit**
- **Mode:** `BLOCKED — cannot start until Step 2 approves v1.0.0 env-key baseline.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(runs alongside Step 3, Claude spec batch).*
- **Starting Condition:** Approved `v1.0.0` (Step 2) + manual GitHub OAuth ready in Replit **Tools → Git** + Replit Core `Reserved VM` credits confirmed.
- **Responsible Agent:** Replit
- **Exact Task ID:** [`REPLIT/TASK-001`](./REPLIT/TASK-001.md)
- **Est. Time & Credit Focus:** ~1.5–2 h (infrastructure only; do not scaffold app code).
- **Expected Output:** Replit workspace synced to `Dabuynyx/waffirha`, Managed PostgreSQL Dev DB provisioned, Dev Secrets populated matching `.env.example` names (zero values committed/printed), Deployment Secrets checklist documented, runtime/port (`0.0.0.0:${PORT}`, trust-proxy) notes recorded, handover submitted.
- **Testing Requirements:** Non-destructive PostgreSQL connection ping, `git status` / `git diff` clean of secrets, confirm Replit global "Password Protected" mode is OFF.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(reviewed at Day 2 Step 1, Gate #2)*.
- **Next Execution Step:** Day 2 Step 1 (`Milestone Gate #2`).

#### Day 1 Completion Gate
- **Must be completed:** `CLAUDE/TASK-001` accepted & `v1.0.0` locked; `CLAUDE/TASK-002`–`004` spec batch and `REPLIT/TASK-001` submitted for consolidated review.
- **Tests that must pass:** OpenAPI `$ref` validation, state-machine ≥10 hand-traces, JSON parsing of routing fixtures & sensor vectors, ROI arithmetic check, Replit DB ping & secret-free `git status`.
- **Deliverables that must exist:** 10 spec files under `specs/`, linked Replit workspace with Dev DB & Dev Secrets, consolidated handovers.
- **Reviewer & progression authority:** Antigravity (`Gate #1` on Day 1; `Gate #2` opens Day 2).
- **Blocks next day:** Coding (`CLAUDE/TASK-005`) cannot begin until `Gate #2` approves specs & cloud env.
- **If behind schedule:** Finish `CLAUDE/TASK-004` during the first 2 h of Day 2 without blocking `CLAUDE/TASK-005` scaffolding; escalate manual OAuth/credit blockers immediately.
- **Gate Status:** `NOT STARTED`

---

### DAY 2 — Consolidated Spec Sign-Off & Core Backend + Database Foundation
**Starts with:** Antigravity (`Gate #2`) → Claude (`CLAUDE/TASK-005` Part 1) | **Active Tasks:** `CLAUDE/TASK-005` (Part 1), Team Hardware Bench Assembly | **Milestone Gate:** Gate #2 | **Day Status:** `NOT STARTED`

**Step 1 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 1 Steps 3 and 4 handovers are submitted.`
- **Starting Condition:** `CLAUDE/TASK-002`–`004` and `REPLIT/TASK-001` in `REVIEW`.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #2 — Remaining Specs & Cloud Environment Approval` *(reviews [`CLAUDE/TASK-002`](./CLAUDE/TASK-002.md), [`CLAUDE/TASK-003`](./CLAUDE/TASK-003.md), [`CLAUDE/TASK-004`](./CLAUDE/TASK-004.md), [`REPLIT/TASK-001`](./REPLIT/TASK-001.md))*
- **Est. Time & Credit Focus:** ~1 h (one consolidated review across 4 tasks).
- **Expected Output:** Merge approved spec branches to `main`; mark `CLAUDE/TASK-002`, `CLAUDE/TASK-003`, `CLAUDE/TASK-004`, and `REPLIT/TASK-001` as `ACCEPTED`; formally authorize `CLAUDE/TASK-005` (and host-build `CLAUDE/TASK-007` slot on Day 4).
- **Testing Requirements:** Cross-check `TASK-002`–`004` alignment with locked `v1.0.0`, verify hard-rejection validator rules (`422`), verify `REPLIT/TASK-001` Dev DB/Secrets checklist (no claimed unverified OAuth).
- **Handover Recipient:** Claude
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 2 Step 2 (`CLAUDE/TASK-005` Part 1) and Day 2 Step 3 (`Team Hardware Track`) in `PARALLEL`.

**Step 2 — Claude**
- **Mode:** `BLOCKED — cannot start until Gate #2 (Step 1) is ACCEPTED.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(runs alongside Step 3 physical hardware assembly).*
- **Starting Condition:** `CLAUDE/TASK-001`–`004` merged on `main`; `v1.0.0` locked. *(Local PG 15+ development does NOT wait on Replit.)*
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-005`](./CLAUDE/TASK-005.md) *(Part 1 of 2 — Core Implementation Batch)*
- **Est. Time & Credit Focus:** ~6–8 h (substantial single-branch build on `claude/task-005-core-backend`).
- **Expected Output:** Backend scaffold (`auth/`, `telemetry/`, `stateMachine/`, `simulator/`, `db/`), declarative PG 15+ migrations matching `specs/database-schema.sql`, idempotent 18-bin Amman seed (verifying/snapping `PLACEHOLDER_VERIFY_ON_OSM_DAY1` coordinates cleanly onto OSM Amman roads), placeholder-only `.env.example`, hardened cookie/CSRF/RBAC/rate-limit auth, `POST /api/v1/telemetry` (`X-Device-Key` dual-key + `seq` replay/reboot + `1 req/2 s`), `GET /api/v1/events` SSE (60 s expiry/revocation, per-IP cap, `VIEWER` scoping), 10-state hysteresis engine, staleness watchdog, and `SIMULATED` fleet engine (`BIN-02..18` only).
- **Testing Requirements:** Incremental local compile/type-check; smoke-test migrations from empty local PG 15+ DB *(full automated test suite executes on Day 3 Step 1)*.
- **Handover Recipient:** Claude *(self-continues to Day 3 Step 1 — no Antigravity stop required)*
- **Approval Authority:** Antigravity *(at Day 3 Step 2, Gate #3)*
- **Next Execution Step:** Day 3 Step 1 (`CLAUDE/TASK-005` Part 2).

**Step 3 — Human Hardware Lead**
- **Mode:** **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(physical hardware assembly does not touch repository code or block Claude).*
- **Starting Condition:** Day 0 hardware kit procured in Amman.
- **Responsible Agent:** Human Hardware Lead *(non-agent team track; Antigravity oversight only on blocker)*
- **Exact Task ID:** `Team Hardware Track — Bench Assembly (docs/02)` *(supports later [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) physical integration)*
- **Est. Time & Credit Focus:** ~2–3 h (0 AI credits).
- **Expected Output:** Assembled Z-cantilever load-cell rig + `VL53L0X` mount on indoor demo bin with white/light liner, `100 nF` cap across HX711 pins, wiring checked against `docs/02` (`GPIO 21/22`, `GPIO 18/19`, **avoid `GPIO 12`**).
- **Testing Requirements:** Physical standoff clearance check (no plate bypass touching), continuity/voltage check (3.3 V logic; 1kΩ/2kΩ divider prepared if using backup `HC-SR04`).
- **Handover Recipient:** Human Hardware Lead *(continues to Day 3 Step 4)*
- **Approval Authority:** Antigravity *(physical verification logged later on Day 7–8, Gate #7)*
- **Next Execution Step:** Day 3 Step 4 (Individual Sensor Bench Tests A & B).

#### Day 2 Completion Gate
- **Must be completed:** `Gate #2` signed off (`v1.0.0` + specs + Replit env ready); core `CLAUDE/TASK-005` implementation drafted and compiling locally; hardware rig assembled.
- **Tests that must pass:** Spec review checks (`Gate #2`); local PG 15+ migration runs cleanly on an empty database; physical Z-cantilever clearance check.
- **Deliverables that must exist:** Merged `specs/` on `main`, `claude/task-005-core-backend` branch in progress, assembled demo bin hardware.
- **Reviewer & progression authority:** Antigravity (`Gate #2` only; Day 2→3 backend continuation requires no intermediate gate).
- **Blocks next day:** `CLAUDE/TASK-005` Part 2 needs Part 1 compiling; hardware shipping delays do **not** block software.
- **If behind schedule:** Prioritize core auth, `POST /api/v1/telemetry`, migrations, seed, and SSE over optional session-purge cron; use Day 2 buffer hours before Day 3.
- **Gate Status:** `NOT STARTED`

---

### DAY 3 — Backend Automated Verification, Milestone Sign-Off & Routing Engine Kickoff
**Starts with:** Claude (`CLAUDE/TASK-005` Part 2) | **Active Tasks:** `CLAUDE/TASK-005` (Part 2), `CLAUDE/TASK-006` (Part 1), Sensor Bench Tests | **Milestone Gate:** Gate #3 (`CLAUDE/TASK-005`) | **Day Status:** `NOT STARTED`

**Step 1 — Claude**
- **Mode:** `BLOCKED — cannot start until Day 2 Step 2 (CLAUDE/TASK-005 Part 1) completes implementation.`
- **Starting Condition:** `claude/task-005-core-backend` feature-complete locally.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-005`](./CLAUDE/TASK-005.md) *(Part 2 of 2 — Verification & Consolidated Handover)*
- **Est. Time & Credit Focus:** ~3–4 h (test suite + bug fixes + single handover).
- **Expected Output:** Passing automated API/integration test suite, clean build, pushed `claude/task-005-core-backend` branch, and consolidated handover (with actual executed test output + 9-field record in task file).
- **Testing Requirements:** Empty-DB migration + double-seed idempotency; `200/400/401/403/422/429`; cookie `HttpOnly; Secure; SameSite=Lax` issuance, rotation, and immediate logout `401`; CSRF `403` enforcement; replay rejection & clean-reboot `seq` reset; `1 req/2 s` rate limit; all ≥10 state-machine vectors (incl. cardboard ≠ fault); simulator never touches `BIN-01`; staleness `DELAYED`/`OFFLINE`; SSE scoping & 60 s expiry/revocation.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 3 Step 2 (`Milestone Gate #3`).

**Step 2 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 3 Step 1 handover is submitted.`
- **Starting Condition:** `CLAUDE/TASK-005` in `REVIEW` with green automated tests.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #3 — Core Backend, Security & DB Foundation Approval` *(reviews [`CLAUDE/TASK-005`](./CLAUDE/TASK-005.md))*
- **Est. Time & Credit Focus:** ~1 h.
- **Expected Output:** Review code & executed test evidence; verify zero Replit-only SQL assumptions and zero secrets/tokens in URLs or logs; merge `claude/task-005-core-backend` into `main`; mark `CLAUDE/TASK-005` `ACCEPTED`; authorize `CLAUDE/TASK-006` *(noting Replit Managed PostgreSQL parity will be verified in `REPLIT/TASK-002`)*.
- **Testing Requirements:** Inspect automated test outputs, `specs/openapi-v1.yaml` parity, CSRF/cookie/RBAC logic, and `BIN-01` simulator isolation.
- **Handover Recipient:** Claude
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 3 Step 3 (`CLAUDE/TASK-006` Part 1).

**Step 3 — Claude**
- **Mode:** `BLOCKED — cannot start until Gate #3 (Step 2) marks CLAUDE/TASK-005 ACCEPTED.` *(requires `CLAUDE/TASK-002` + `CLAUDE/TASK-005`)*
- **Starting Condition:** `CLAUDE/TASK-002` and `CLAUDE/TASK-005` both `ACCEPTED` on `main`.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-006`](./CLAUDE/TASK-006.md) *(Part 1 of 2 — Routing & ROI Implementation)*
- **Est. Time & Credit Focus:** ~4–5 h (single focused branch `claude/task-006-routing-roi`).
- **Expected Output:** Pre-solve eligibility & compartment gate; waste-segregated `ORS VROOM` client (3 s timeout, integer scaling, verified multi-compartment slices); Amman 20×20 matrix + polyline pre-cache script (throttled under ORS `40 req/min`, `2,000/day`); deterministic `CACHED_2OPT` fallback stitching cached polylines (`DEGRADED_GEOMETRY` for uncached legs); shared hard **`validateRouteCompatibility()`** (`422`, never persists); `GET /api/v1/routes/comparison`; pure Jordan ROI/CO₂ engine (`0.900 JOD/L`, `2.68 kg CO₂e/L`).
- **Testing Requirements:** Unit-level checks as modules are written *(full fixture suite executes Day 4 Step 1)*.
- **Handover Recipient:** Claude *(self-continues to Day 4 Step 1)*
- **Approval Authority:** Antigravity *(at Day 4 Step 3, Gate #4)*
- **Next Execution Step:** Day 4 Step 1 (`CLAUDE/TASK-006` Part 2).

**Step 4 — Human Hardware Lead**
- **Mode:** **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(physical bench work; runs independently of Claude's backend/routing work).*
- **Starting Condition:** Day 2 Step 3 bench assembly complete.
- **Responsible Agent:** Human Hardware Lead
- **Exact Task ID:** `Team Hardware Track — Individual Sensor Bench Tests A & B (docs/02)`
- **Est. Time & Credit Focus:** ~2–3 h (0 AI credits).
- **Expected Output:** Recorded Test A (`VL53L0X` vs. tape measure across empty/mid/full) and Test B (`HX711` 10 Hz stability + known-weight `scale_factor` using 1.0 L / 1.5 L water bottle), plus measured `empty_mm`, `full_mm`, `scale_factor`, and zero-drift notes ready for Day 7.
- **Testing Requirements:** 5 repeated drops verifying repeatable readings; confirm `100 nF` noise suppression & no I2C lockups; note exact sensor model verified (mark unverified if backup `HC-SR04` substituted).
- **Handover Recipient:** Human Hardware Lead *(holds calibration constants for Day 7 live integration)*
- **Approval Authority:** Antigravity *(reviewed at Day 8 Gate #7)*
- **Next Execution Step:** Wait for Day 7 Step 2 (`CLAUDE/TASK-007` physical flashing).

#### Day 3 Completion Gate
- **Must be completed:** `CLAUDE/TASK-005` `ACCEPTED` and merged to `main`; `CLAUDE/TASK-006` core implementation written; Sensor Bench Tests A & B logged.
- **Tests that must pass:** 100% of `CLAUDE/TASK-005` automated API/security/state-machine tests; physical Sensor Tests A & B *(if hardware arrived)*.
- **Deliverables that must exist:** Merged backend on `main`, `claude/task-006-routing-roi` branch in progress, calibration worksheet.
- **Reviewer & progression authority:** Antigravity (`Gate #3`).
- **Blocks next day:** `CLAUDE/TASK-006` Part 2 continues from Part 1; `CLAUDE/TASK-007` host build is unblocked independently (`TASK-003` already accepted).
- **If behind schedule:** Test `CLAUDE/TASK-006` with `CACHED_2OPT` first and verify `ORS_VROOM` live calls once `ORS_API_KEY` is populated in Replit (`REPLIT/TASK-002`); escalate immediately if any `CLAUDE/TASK-005` security test fails.
- **Gate Status:** `NOT STARTED`

---

### DAY 4 — Complete Routing/ROI (`CLAUDE/TASK-006`) & Pluggable ESP32 Firmware Host Build (`CLAUDE/TASK-007`)
**Starts with:** Claude (`CLAUDE/TASK-006` Part 2 + `CLAUDE/TASK-007` Part 1) | **Active Tasks:** `CLAUDE/TASK-006` (Part 2), `CLAUDE/TASK-007` (Part 1, host build) | **Milestone Gate:** Gate #4 | **Day Status:** `NOT STARTED`

**Step 1 — Claude**
- **Mode:** `BLOCKED — cannot start until Day 3 Step 3 completes routing/ROI code.`
- **Starting Condition:** `claude/task-006-routing-roi` ready for fixture verification.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-006`](./CLAUDE/TASK-006.md) *(Part 2 of 2 — Fixture Suite & Handover)*
- **Est. Time & Credit Focus:** ~3–4 h.
- **Expected Output:** Passing test suite covering all ≥8 scenarios in `specs/routing-test-fixtures.json` + ORS timeout fallback verification + `docs/05` ROI check; pushed `claude/task-006-routing-roi` branch + handover.
- **Testing Requirements:** All 8 fixtures pass (including all 3 hard-rejection traps returning `422` without persisting); simulated ORS timeout switches to `CACHED_2OPT` in <3.5 s; ROI math matches `docs/05` (±0.1) across `0.70–1.05 JOD/L` & both vehicle classes; zero `ORS_API_KEY` in client bundle/Git.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(at Day 4 Step 3, Gate #4)*
- **Next Execution Step:** Day 4 Step 3 (`Milestone Gate #4`).

**Step 2 — Claude**
- **Mode:** **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(isolated directory `firmware/esp32-bin01/` on its own branch; `CLAUDE/TASK-003` already `ACCEPTED` on Day 2 — does NOT wait on hardware purchase).*
- **Starting Condition:** Day 1+ and `CLAUDE/TASK-003` `ACCEPTED` (Gate #2). Execute directly after Step 1 if single Claude session.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) *(Part 1 of 2 — Pluggable Firmware & Host-Simulated Unit Tests)*
- **Est. Time & Credit Focus:** ~4–5 h.
- **Expected Output:** `firmware/esp32-bin01/` on `claude/task-007-esp32-firmware`: `IFillSensor` / `IWeightSensor` interfaces, pluggable drivers (`VL53L0XDriver`, `HCSR04Driver`, `VL53L1XDriver`, `HX711Driver`, `SimulatedSensorDriver`), `config.h`, `secrets.h.example` (zero real credentials), dual-core FreeRTOS (`Core 1` sensors / `Core 0` TLS POST), 10-sample median/outlier filter, 9-pulse SCL recovery, 20-entry RAM ring buffer (`2→4→8→16→30 s` backoff), bench calibration guide, and handover **explicitly labeled `HOST-SIMULATED ONLY` (physical bench-to-cloud pending Day 7)**.
- **Testing Requirements:** Clean compile for `esp32dev`; host-runnable C++ unit tests pass every vector in `specs/sensor-filtering-test-vectors.json` + ring-buffer drop-oldest/drain logic; verify payload fields & `X-Device-Key` match `v1.0.0`.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(host build at Gate #4; final `ACCEPTED` only after Day 7 physical soak at Gate #7)*
- **Next Execution Step:** Day 4 Step 3 (`Milestone Gate #4`), then Day 7 Step 2 (Physical Integration).

**Step 3 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 4 Steps 1 and 2 handovers are submitted.`
- **Starting Condition:** `CLAUDE/TASK-006` and `CLAUDE/TASK-007` (Part 1) submitted in `REVIEW`.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #4 — Routing/ROI & Firmware Host Build Approval` *(reviews [`CLAUDE/TASK-006`](./CLAUDE/TASK-006.md), [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) Part 1)*
- **Est. Time & Credit Focus:** ~1 h (one consolidated milestone review).
- **Expected Output:** Merge both branches to `main`; mark `CLAUDE/TASK-006` **`ACCEPTED`**; mark `CLAUDE/TASK-007` **`IN PROGRESS (Host-Verified; awaiting Day 7 Physical Hardware Integration)`**; authorize `CLAUDE/TASK-008`.
- **Testing Requirements:** Verify all 3 segregation rejection traps, `CACHED_2OPT` fallback, ROI formula parity, `esp32dev` compile output, host vector test results, and zero committed credentials.
- **Handover Recipient:** Claude
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 5 Step 1 (`CLAUDE/TASK-008` Part 1).

#### Day 4 Completion Gate
- **Must be completed:** `CLAUDE/TASK-006` `ACCEPTED` and merged; `CLAUDE/TASK-007` host-verified and merged; `CLAUDE/TASK-008` authorized.
- **Tests that must pass:** All ≥8 routing fixtures, ORS timeout fallback test, `docs/05` ROI check, `esp32dev` compile, host sensor-filter & ring-buffer vector tests.
- **Deliverables that must exist:** Merged routing/ROI backend + `firmware/esp32-bin01/` on `main` (zero real secrets).
- **Reviewer & progression authority:** Antigravity (`Gate #4`).
- **Blocks next day:** `CLAUDE/TASK-008` full integration build requires `CLAUDE/TASK-005` + `CLAUDE/TASK-006` merged.
- **If behind schedule:** Keep optional multi-trip depot-return extension deferred; if `esp32dev` toolchain install drags, run pure-C++ host tests immediately and finish PlatformIO compile before Day 7 flashing.
- **Gate Status:** `NOT STARTED`

---

### DAY 5 — Frontend Core & Driver PWA (`CLAUDE/TASK-008`) + Early Real-User Recruitment (`docs/08`)
**Starts with:** Claude (`CLAUDE/TASK-008` Part 1) + Human Product/Ops Lead | **Active Tasks:** `CLAUDE/TASK-008` (Part 1), Real-User Recruitment | **Milestone Gate:** None *(batch in progress)* | **Day Status:** `NOT STARTED`

**Step 1 — Claude**
- **Mode:** `BLOCKED — cannot start until Gate #4 (Day 4 Step 3) authorizes CLAUDE/TASK-008.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(runs alongside Step 2 non-coding recruitment).*
- **Starting Condition:** `CLAUDE/TASK-005` and `CLAUDE/TASK-006` both `ACCEPTED` on `main`.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-008`](./CLAUDE/TASK-008.md) *(Part 1 of 2 — Functional Dashboard, Map, SSE & `/driver` PWA)*
- **Est. Time & Credit Focus:** ~6–8 h (substantial batch on `claude/task-008-frontend-core`; separate data hooks from presentational components so Replit `TASK-003` never touches hooks).
- **Expected Output:** React/Vite/Tailwind frontend with:
  - Separated hooks (`hooks/useTelemetryStream.ts`, `hooks/useRoutes.ts`, `hooks/useAuth.ts`).
  - Manager Dashboard (`/`): native `EventSource('/api/v1/events')` (cookie auth, zero `?token=`) + 5 s `GET /api/v1/snapshot` fallback + `auth_expired` prompt; `X-Requested-With: Waffirha` CSRF header on cookie mutations; Leaflet Amman map + waste/status filters + tile-blocked fallback grid; unmistakable provenance badges (`LIVE HARDWARE`, `SIMULATED`, `REPLAY DEMO`, `DELAYED`, `OFFLINE`); container detail drawer + 10-state alerts; Fixed-vs-Optimized route & ROI comparison (`0.900 JOD/L`, *Modeled Estimate* disclaimer); `ADMIN` panel (calibration, tare, replay, simulator).
  - Driver Mobile PWA (`/driver`): `manifest.json` + icon (`docs/images/logo.svg`), cookie login/logout (zero tokens in `localStorage`), vehicle/compartment capacity bars, ordered checklist (≥48 px tap targets, EN/AR labels), Google Maps / Waze deep links, Confirm/Missed Pickup, Depot Unload.
- **Testing Requirements:** Incremental TypeScript type-checks & dev build *(full responsive/hook test pass on Day 6 Step 1)*.
- **Handover Recipient:** Claude *(self-continues to Day 6 Step 1)*
- **Approval Authority:** Antigravity *(at Day 6 Step 2, Gate #5)*
- **Next Execution Step:** Day 6 Step 1 (`CLAUDE/TASK-008` Part 2).

**Step 2 — Human Product / Ops Lead**
- **Mode:** **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(non-coding outreach; starts early per `docs/06` §7 so Days 9–12 are never starved).*
- **Starting Condition:** Recruitment targets defined in [`docs/08`](../docs/08-real-user-testing-plan.md) §2.
- **Responsible Agent:** Human Product / Ops Lead
- **Exact Task ID:** `Team Real-User Recruitment (docs/08 §2)`
- **Est. Time & Credit Focus:** ~2–3 h (0 AI credits).
- **Expected Output:** Outreach & initial booking sheet for **10–14 real Amman participants** *(3–4 facility/ops managers, 2–3 café/restaurant managers, 2–3 campus cleaning staff, 2–3 waste/delivery drivers)* — 3–4 in-person at ZINC/KHBP (with physical `BIN-01`) and 6–9 remote/field on their own phones.
- **Testing Requirements:** Verify 50/50 split across Manager Track (M1–M4) and Driver Track (D1–D4); mix of Android & iOS phones.
- **Handover Recipient:** Human Product / Ops Lead *(confirmations locked on Day 6 Step 4)*
- **Approval Authority:** Antigravity *(audited at Day 8 & Day 10 Gate #8)*
- **Next Execution Step:** Day 6 Step 4 (Confirm ≥10 calendar slots).

#### Day 5 Completion Gate
- **Must be completed:** Core Manager Dashboard, Leaflet map, SSE client, and `/driver` PWA drafted on `claude/task-008-frontend-core`; outreach launched for 10–14 real Amman test participants.
- **Tests that must pass:** Clean incremental TypeScript compilation; outreach list covers all 4 participant cohorts in `docs/08` §2.
- **Deliverables that must exist:** `claude/task-008-frontend-core` branch in progress; recruitment tracker spreadsheet.
- **Reviewer & progression authority:** Self-validated (no intermediate Antigravity stop required; reviewed at Day 6 Gate #5).
- **Blocks next day:** Day 6 Step 1 finalizes & tests `CLAUDE/TASK-008`.
- **If behind schedule:** Keep optional EN/AR switcher toggle minimal in Claude (`REPLIT/TASK-003` polishes EN/AR RTL on Day 7); recruit extra backup participants (+2–3) to absorb Day 9–12 no-shows.
- **Gate Status:** `NOT STARTED`

---

### DAY 6 — Frontend Completion & Live Replit `Reserved VM` Cloud Integration (`REPLIT/TASK-002`)
**Starts with:** Claude (`CLAUDE/TASK-008` Part 2) → Antigravity (`Gate #5`) → Replit (`REPLIT/TASK-002`) | **Active Tasks:** `CLAUDE/TASK-008` (Part 2), `REPLIT/TASK-002`, Recruitment Confirmations | **Milestone Gate:** Gate #5 | **Day Status:** `NOT STARTED`

**Step 1 — Claude**
- **Mode:** `BLOCKED — cannot start until Day 5 Step 1 completes core frontend implementation.`
- **Starting Condition:** `claude/task-008-frontend-core` feature-complete.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-008`](./CLAUDE/TASK-008.md) *(Part 2 of 2 — Build, Tests & Handover)*
- **Est. Time & Credit Focus:** ~2–3 h.
- **Expected Output:** Clean production build, passing hook/component tests, verified `375×812` zero overflow, pushed branch, and consolidated handover.
- **Testing Requirements:** TypeScript check, Vite production build, unit/component tests for SSE 5 s poll fallback, provenance badges, zero `?token=` query params, zero `localStorage` auth tokens, RBAC `401`/`403` handling, tile-blocked fallback.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 6 Step 2 (`Milestone Gate #5`).

**Step 2 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 6 Step 1 handover is submitted.`
- **Starting Condition:** `CLAUDE/TASK-008` in `REVIEW`.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #5 — Frontend Core & Driver PWA Approval` *(reviews [`CLAUDE/TASK-008`](./CLAUDE/TASK-008.md))*
- **Est. Time & Credit Focus:** ~45 min.
- **Expected Output:** Review frontend architecture (hooks decoupled from presentation), SSE/CSRF compliance, provenance honesty, and build/test output; merge `claude/task-008-frontend-core` to `main`; mark `CLAUDE/TASK-008` `ACCEPTED`; authorize `REPLIT/TASK-002`.
- **Testing Requirements:** Verify zero `?token=` URLs, zero tokens in `localStorage`, CSRF header present on mutations, clean production build.
- **Handover Recipient:** Replit
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 6 Step 3 (`REPLIT/TASK-002`).

**Step 3 — Replit**
- **Mode:** `BLOCKED — cannot start until Gate #5 (Step 2) marks CLAUDE/TASK-008 ACCEPTED.` *(requires `REPLIT/TASK-001`, `CLAUDE/TASK-005`, `CLAUDE/TASK-006`, and `CLAUDE/TASK-008` all `ACCEPTED` on `main`)*
- **Starting Condition:** Approved full-stack `main` ready to pull via **Tools → Git**.
- **Responsible Agent:** Replit
- **Exact Task ID:** [`REPLIT/TASK-002`](./REPLIT/TASK-002.md)
- **Est. Time & Credit Focus:** ~4–5 h (real cloud environment + production DB + live security/SSE tests).
- **Expected Output:** Live published **`Reserved VM` (`0.5 vCPU / 2 GiB`, ~$15/mo)** URL (`https://<app>.replit.app`), verified Production DB declarative migrations + idempotent 18-bin seed parity, populated Amman 20×20 matrix & polyline caches (`ORS` throttled), Deployment Secrets configured separately from Dev Secrets (global Password Protection OFF), any env fix committed to `replit/task-002-env-integration`, and handover *(explicitly distinguishing `curl` tests from physical ESP32 testing)*.
- **Testing Requirements:** Live HTTPS `curl` `POST /api/v1/telemetry` (valid & invalid `X-Device-Key`, `<3 s` SSE update); DevTools check of `waffirha_session` (`HttpOnly; Secure; SameSite=Lax`); CSRF `403` on headerless/cross-origin cookie mutations; login rate limit `429` after 5 bad attempts; session rotation on login; ≥5 concurrent viewer tabs over SSE; `BIN-01` `ONLINE → DELAYED → OFFLINE` when stopped; `SIMULATED` never touches `BIN-01`; `ORS` blank/blocked → `CACHED_2OPT`; `Reserved VM` restart state persistence.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(at Day 7 Step 1, Gate #6)*
- **Next Execution Step:** Day 7 Step 1 (`Milestone Gate #6`).

**Step 4 — Human Product / Ops Lead**
- **Mode:** **`PARALLEL — independent tasks with no shared-file or dependency conflict.`**
- **Starting Condition:** Day 5 Step 2 outreach responses.
- **Responsible Agent:** Human Product / Ops Lead
- **Exact Task ID:** `Team Real-User Recruitment Confirmation (docs/08 §2)`
- **Est. Time & Credit Focus:** ~1 h (0 AI credits).
- **Expected Output:** Locked calendar slots for **≥10 confirmed real Amman participants** (target 12–13 for no-show buffer) split across Wave 1 (Days 9–10) and Wave 2 (Day 12).
- **Testing Requirements:** Verify balance of Managers (M1–M4) & Drivers/Cleaning Staff (D1–D4), Android + iOS coverage, and 3–4 in-person KHBP/ZINC slots.
- **Handover Recipient:** Antigravity *(checked at Day 8 Gate #7)*
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 8 Step 3 (Dry Run & Script Prep).

#### Day 6 Completion Gate
- **Must be completed:** `CLAUDE/TASK-008` `ACCEPTED` and merged; `REPLIT/TASK-002` live `Reserved VM` deployed, migrated, seeded, cached, and integration-tested; ≥10 real-user slots confirmed.
- **Tests that must pass:** Frontend build & hook tests (`Gate #5`); all live HTTPS/Cookie/CSRF/SSE/rate-limit/restart/`CACHED_2OPT` checks on `https://<app>.replit.app`.
- **Deliverables that must exist:** Live `Reserved VM` URL, Production DB with 18 bins + road caches, `REPLIT/TASK-002` handover, confirmed participant calendar.
- **Reviewer & progression authority:** Antigravity (`Gate #5` on Day 6; `Gate #6` opens Day 7).
- **Blocks next day:** Physical ESP32 live soak and `REPLIT/TASK-003` live preview polish cannot start until `Gate #6` accepts `REPLIT/TASK-002`.
- **If behind schedule:** If `ORS_API_KEY` hits quota or is delayed, run `REPLIT/TASK-002` verification against `CACHED_2OPT` and run polyline pre-cache the next morning; report complex backend bugs straight to Claude instead of patching silently inside Replit.
- **Gate Status:** `NOT STARTED`

---

### DAY 7 — Hardware-to-Platform Live Integration (`CLAUDE/TASK-007`) & Visual/Mobile UI Polish (`REPLIT/TASK-003`)
**Starts with:** Antigravity (`Gate #6`) → Hardware Lead + Replit in `PARALLEL` | **Active Tasks:** `CLAUDE/TASK-007` (Part 2), `REPLIT/TASK-003` | **Milestone Gate:** Gate #6 | **Day Status:** `NOT STARTED`

**Step 1 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 6 Step 3 (REPLIT/TASK-002) handover is submitted.`
- **Starting Condition:** `REPLIT/TASK-002` in `REVIEW` with live `Reserved VM` evidence.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #6 — Live Cloud Integration Approval` *(reviews [`REPLIT/TASK-002`](./REPLIT/TASK-002.md))*
- **Est. Time & Credit Focus:** ~45 min.
- **Expected Output:** Merge any `replit/task-002-env-integration` fix PR; mark `REPLIT/TASK-002` **`ACCEPTED`**; authorize **parallel** physical ESP32 integration (`CLAUDE/TASK-007` Part 2) and visual/mobile UI polish (`REPLIT/TASK-003`).
- **Testing Requirements:** Verify live Prod DB parity, cookie flags behind TLS proxy, CSRF `403`, rate-limit `429`, `SIMULATED` isolation, and zero global Password Protection.
- **Handover Recipient:** Human Hardware Lead (+ Claude on standby) **and** Replit
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 7 Step 2 **and** Day 7 Step 3 in `PARALLEL`.

**Step 2 — Human Hardware Lead *(+ Claude for targeted firmware fixes if needed)***
- **Mode:** `BLOCKED — cannot start until Gate #6 (Step 1) accepts live Reserved VM URL.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(firmware/hardware only — zero overlap with Replit CSS/layout polish).*
- **Starting Condition:** Live `Reserved VM` URL + `X-Device-Key` + Day 3 bench calibration constants + 2.4 GHz mobile hotspot.
- **Responsible Agent:** Human Hardware Lead *(Claude only if a firmware bug requires a patch on `claude/task-007-esp32-firmware`)*
- **Exact Task ID:** [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) *(Part 2 of 2 — Physical Hardware-to-Replit Integration & 30-Min Soak)*
- **Est. Time & Credit Focus:** ~3–4 h (mostly live hardware bench/soak time).
- **Expected Output:** Gitignored `secrets.h` populated; flashed physical ESP32 connected over 2.4 GHz hotspot to live `Reserved VM`; updated `CLAUDE/TASK-007` handover appending **physical hardware test evidence** (explicitly distinguishing from Day 4 host-simulated tests).
- **Testing Requirements:** Physical cardboard box drop (~70–80% fill, low weight → `HIGH_FILL` / `CARDBOARD` route trigger) + 2.0 L water bottle drop (+2.00 kg → `P1` weight escalation) updating live dashboard in **3–8 s**; **30-minute continuous HTTPS soak test** (flat free heap `>120 KB`, latency `<500 ms`); 60 s hotspot drop → RAM ring buffer queues & drains cleanly without reboot; unplug → `DELAYED` (`>30 s`) → `OFFLINE` (`>90 s`). *(If hardware has not arrived yet, record honestly as `PENDING HARDWARE` and keep `REPLAY_FALLBACK` verified.)*
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(at Day 8 Step 1, Gate #7)*
- **Next Execution Step:** Day 8 Step 1 (`Milestone Gate #7`).

**Step 3 — Replit**
- **Mode:** `BLOCKED — cannot start until Gate #6 (Step 1) accepts REPLIT/TASK-002.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(presentation/CSS/layout only on `replit/task-003-ui-polish` — never touch `hooks/`, routing math, or backend).*
- **Starting Condition:** Live `Reserved VM` preview running approved `CLAUDE/TASK-008` + `CLAUDE/TASK-006`.
- **Responsible Agent:** Replit
- **Exact Task ID:** [`REPLIT/TASK-003`](./REPLIT/TASK-003.md)
- **Est. Time & Credit Focus:** ~4–5 h (Replit's high-leverage visual & mobile preview task).
- **Expected Output:** Branch `replit/task-003-ui-polish` with refined Manager Dashboard (`1440×900` projector clarity) and Driver Mobile PWA (`/driver` `375×812`, ≥48 px tap targets, Arabic/English RTL alignment, unmistakable `LIVE HARDWARE` / `SIMULATED` / `REPLAY DEMO` / `DELAYED` / `OFFLINE` badges & *Modeled Estimate* disclosure), plus a concise **independent UX critique** inside the handover for Day 10 triage.
- **Testing Requirements:** Production build clean; visual & layout check at `375×812` (zero horizontal scroll), `768×1024`, and `1440×900`; real smartphone spot-check; degraded tile-blocked & `OFFLINE` `BIN-01` states verified legible; zero regressions to SSE or RBAC.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(at Day 8 Step 1, Gate #7)*
- **Next Execution Step:** Day 8 Step 1 (`Milestone Gate #7`).

#### Day 7 Completion Gate
- **Must be completed:** `Gate #6` signed off; physical `BIN-01` 30-min live HTTPS soak completed; `REPLIT/TASK-003` UI polish + UX critique submitted.
- **Tests that must pass:** 3–8 s box/bottle live update, 30-min heap-stable soak, 60 s hotspot drop recovery, unplug `OFFLINE` transition; `375×812` / `768×1024` / `1440×900` visual check & clean build.
- **Deliverables that must exist:** Updated `CLAUDE/TASK-007` physical evidence handover, `replit/task-003-ui-polish` PR + independent UX critique.
- **Reviewer & progression authority:** Antigravity (`Gate #6` opens Day 7; `Gate #7` closes hardware + polish on Day 8).
- **Blocks next day:** Real-user testing (Day 9) must run on the polished, security-audited `main` build deployed on Day 8.
- **If behind schedule:** Prioritize mobile `/driver` tap targets, EN/AR clarity, and provenance badges over decorative desktop animations; if ESP32 hits a physical bug, keep `SIMULATED` fleet + `REPLIT/TASK-003` moving and escalate only the specific firmware fault to Claude (or Gemini `EMG-SECOND-OPINION` if deadlocked).
- **Gate Status:** `NOT STARTED`

---

### DAY 8 — Full System, Hardware & Security/Reliability Sign-Off + Real-User Testing Prep (`docs/08` §5)
**Starts with:** Antigravity (`Gate #7`) → Replit (pre-test publish) → Human Team (dry run) | **Active Tasks:** Security/Reliability Audit (`docs/09`), Pre-Test Publish, `docs/08` Prep & Buffer | **Milestone Gate:** Gate #7 | **Day Status:** `NOT STARTED`

**Step 1 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 7 Steps 2 and 3 handovers are submitted.`
- **Starting Condition:** `CLAUDE/TASK-007` (physical soak) and `REPLIT/TASK-003` (UI polish) in `REVIEW`.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #7 — Full System, Hardware & Security/Reliability Review` *(audits [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md), [`REPLIT/TASK-003`](./REPLIT/TASK-003.md), and [`docs/09`](../docs/09-security-and-reliability.md))*
- **Est. Time & Credit Focus:** ~1.5–2 h (consolidated system + security audit).
- **Expected Output:**
  - Verify `CLAUDE/TASK-007` physical 30-min soak evidence → mark `ACCEPTED` *(or keep `PENDING HARDWARE` honestly if delayed)*.
  - Verify `REPLIT/TASK-003` changes are presentation-only (zero altered hooks/auth/disclosures), merge `replit/task-003-ui-polish` to `main`, mark `ACCEPTED`, log UX critique items for Day 10 triage.
  - Complete **live `docs/09` Security & Reliability Audit** on `Reserved VM` (Threat Model T1–T6: `X-Device-Key` + `seq` replay, rate limit `429`, secret scan, RBAC, CSRF `403`, cookie attributes, SSE caps/cleanup, `CACHED_2OPT`, `REPLAY_FALLBACK`, restart persistence).
- **Testing Requirements:** Spot-verify all T1–T6 checks on the live `Reserved VM` URL; confirm zero hardcoded secrets in Git history or client JS bundle.
- **Handover Recipient:** Replit (Step 2)
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 8 Step 2.

**Step 2 — Replit**
- **Mode:** `BLOCKED — cannot start until Gate #7 (Step 1) merges replit/task-003-ui-polish to main.`
- **Starting Condition:** Merged `main` ready on GitHub.
- **Responsible Agent:** Replit
- **Exact Task ID:** `Pre-Test Publish of Merged main` *(operational completion of [`REPLIT/TASK-003`](./REPLIT/TASK-003.md))*
- **Est. Time & Credit Focus:** ~30 min.
- **Expected Output:** Pull merged `main` via **Tools → Git** and re-publish `Reserved VM`; confirm Deployment Secrets survived and live `/` & `/driver` render cleanly on mobile.
- **Testing Requirements:** Quick mobile load check (`375×812`) + `BIN-01` heartbeat + live SSE tick.
- **Handover Recipient:** Human Team (Step 3)
- **Approval Authority:** Self-validated *(escalate only if publish fails or secrets drop)*
- **Next Execution Step:** Day 8 Step 3.

**Step 3 — Human Team**
- **Mode:** `BLOCKED — cannot start until Step 2 publishes the polished URL.`
- **Starting Condition:** Polished `Reserved VM` URL live; ≥10 participants booked (Day 6 Step 4).
- **Responsible Agent:** Human Team *(Facilitators)*
- **Exact Task ID:** `Team Real-User Testing Prep & Internal Dry Run (docs/08 §5)`
- **Est. Time & Credit Focus:** ~2–3 h *(remainder of Day 8 held as **integration contingency buffer**)*.
- **Expected Output:** Loaded bilingual facilitator script (60 s opener), `docs/08` §6 observation log spreadsheet, 5-question feedback form, and 1 completed internal dry run on real Android + iOS phones over cellular data.
- **Testing Requirements:** Walk through all 8 tasks (`M1–M4`, `D1–D4`) over mobile data; verify Google Maps/Waze deep links launch cleanly; confirm upfront disclosure script clearly labels `BIN-02..18` as simulated.
- **Handover Recipient:** Human Facilitators *(start Day 9 Wave 1a)*
- **Approval Authority:** Antigravity *(exception-only check before Wave 1a)*
- **Next Execution Step:** Day 9 Step 1 (`Wave 1a`).

#### Day 8 Completion Gate
- **Must be completed:** `Gate #7` signed off (`CLAUDE/TASK-007`, `REPLIT/TASK-003`, `docs/09` security audit); polished `main` live on `Reserved VM`; internal mobile dry run complete; ≥10 real participants confirmed.
- **Tests that must pass:** T1–T6 security checks (`docs/09`), mobile load over cellular data, internal `M1–M4`/`D1–D4` dry run.
- **Deliverables that must exist:** Live polished `Reserved VM` URL, security audit notes, ready `docs/08` test kit & participant schedule.
- **Reviewer & progression authority:** Antigravity (`Gate #7`).
- **Blocks next day:** Real-user Wave 1a must not start on an unaudited/broken URL.
- **If behind schedule:** Use the Day 8 integration buffer to close any remaining `P0` hardware/security issue before Day 9 morning; postpone non-critical desktop polish to Day 11 (`REPLIT/TASK-004`).
- **Gate Status:** `NOT STARTED`

---

### DAY 9 — Real-User Phone Testing: Wave 1a (4–5 Participants — `docs/08`)
**Starts with:** Human Facilitators | **Active Tasks:** Team Real-User Testing Wave 1a (`docs/08`) | **Milestone Gate:** None *(exception-only health check)* | **Day Status:** `NOT STARTED`

**Step 1 — Human Facilitators**
- **Mode:** `BLOCKED — cannot start until Day 8 Completion Gate is ACCEPTED.`
- **Starting Condition:** Polished `Reserved VM` URL live; dry run complete; `docs/08` log sheet ready.
- **Responsible Agent:** Human Facilitators *(non-agent field testing — zero routine AI edits)*
- **Exact Task ID:** `Team Real-User Testing — Wave 1a (docs/08)`
- **Est. Time & Credit Focus:** ~4–5 h (0 AI credits).
- **Expected Output:** **4–5 completed individual phone sessions** (10–15 min each) on participants' own Android/iOS phones *(2–3 in-person at ZINC/KHBP beside live `BIN-01`; 2 field/remote on clearly disclosed simulated fleet)* covering Track A (`M1–M4`) and Track B (`D1–D4`), with verbatim observation logs & 5-question survey responses.
- **Testing Requirements:** Measure 30 s comprehension (Y/N), unassisted completion (Y/Hint/N), stopwatch task time, wrong taps, confusing AR/EN jargon, and 1–5 confidence score. **Integrity rule:** zero fabricated rows or hints disguised as passes.
- **Handover Recipient:** Human Facilitators *(continues to Day 10 Step 1)*
- **Approval Authority:** Antigravity *(reviewed in bulk at Day 10 Gate #8)*
- **Next Execution Step:** Day 9 Step 2 (exception-only evening check).

**Step 2 — Human Facilitators / Antigravity**
- **Mode:** `BLOCKED — runs after Day 9 Step 1 sessions finish.`
- **Starting Condition:** Wave 1a logged.
- **Responsible Agent:** Human Facilitators *(escalate to Antigravity **only** for a live `P0` outage)*
- **Exact Task ID:** `Wave 1a Operational Health Check (Exception-Only)`
- **Est. Time & Credit Focus:** ~30 min.
- **Expected Output:** Quick confirmation that `Reserved VM` stayed up, DB healthy, `BIN-01` honest; note any `P0` blockers requiring emergency fix prior to Wave 1b. **No routine feature/UI changes mid-Wave 1.**
- **Testing Requirements:** Live URL load + SSE tick + DB error-log scan.
- **Handover Recipient:** Human Facilitators
- **Approval Authority:** Self-validated *(Antigravity intervenes only on `P0` outage)*
- **Next Execution Step:** Day 10 Step 1 (`Wave 1b`).

#### Day 9 Completion Gate
- **Must be completed:** 4–5 honest real-user phone sessions logged across both tracks; live `Reserved VM` healthy for Wave 1b.
- **Tests that must pass:** Live session completion (`M1–M4` / `D1–D4`) recorded verbatim; evening uptime check green.
- **Deliverables that must exist:** Populated `docs/08` §6 observation rows `P-01`–`P-05` + survey responses.
- **Reviewer & progression authority:** Self-validated (consolidated evaluation happens at Day 10 Gate #8).
- **Blocks next day:** If a live `P0` outage occurs, stabilize `Reserved VM` before Day 10 Wave 1b.
- **If behind schedule:** Pull 1–2 backup participants into Day 10 morning to guarantee ≥6–8 cumulative before triage.
- **Gate Status:** `NOT STARTED`

---

### DAY 10 — Real-User Phone Testing: Wave 1b (6–8 Cumulative) & Consolidated Usability Triage
**Starts with:** Human Facilitators → Antigravity (`Gate #8`) | **Active Tasks:** Wave 1b (`docs/08`), Usability Triage | **Milestone Gate:** Gate #8 | **Day Status:** `NOT STARTED`

**Step 1 — Human Facilitators**
- **Mode:** `BLOCKED — cannot start until Day 9 Step 2 confirms live environment healthy.`
- **Starting Condition:** 4–5 Wave 1a sessions completed.
- **Responsible Agent:** Human Facilitators
- **Exact Task ID:** `Team Real-User Testing — Wave 1b (docs/08)`
- **Est. Time & Credit Focus:** ~3–4 h (0 AI credits).
- **Expected Output:** **2–3+ additional real-user phone sessions** (reaching **≥6–8 cumulative** across Manager & Driver cohorts), completed observation spreadsheet + feedback forms + summary of `REPLIT/TASK-003` UX critique cross-references.
- **Testing Requirements:** Same strict `docs/08` §3–4 protocol (no leading hints, exact timings, honest failures).
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 10 Step 2 (`Milestone Gate #8`).

**Step 2 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 10 Step 1 delivers ≥6 cumulative real-user logs.`
- **Starting Condition:** Wave 1a + 1b observation logs + `REPLIT/TASK-003` UX critique submitted.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #8 — Real-User Testing Evaluation & Fix Triage` *(evaluates [`docs/08`](../docs/08-real-user-testing-plan.md) §4)*
- **Est. Time & Credit Focus:** ~1.5 h.
- **Expected Output:** Scored Wave 1 report vs. `docs/08` §4 targets (≥80% 30 s grasp, ≥85% unassisted completion, ≤20 s D1/D4 & ≤45 s M2/M4, ≤1 wrong tap, ≥4.0/5 confidence); locked `P0`/`P1`/`P2`/`P3` backlog splitting:
  - **Complex `P0`/`P1` functional fixes + `ETA_full`** → [`CLAUDE/TASK-009`](./CLAUDE/TASK-009.md)
  - **`P0`/`P1` UI/copy/EN-AR tweaks** → [`REPLIT/TASK-004`](./REPLIT/TASK-004.md)
  - `P3` feature requests → deferred post-hackathon (strict scope protection!).
- **Testing Requirements:** Verify every logged session is genuine (device/OS, timestamps, verbatim friction notes); prioritize all `P0`/`P1` issues ahead of `ETA_full` polish.
- **Handover Recipient:** Claude (Day 11 Step 1)
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 11 Step 1 (`CLAUDE/TASK-009`).

#### Day 10 Completion Gate
- **Must be completed:** ≥6–8 real-user sessions logged; `Gate #8` triage locked and split cleanly between `CLAUDE/TASK-009` and `REPLIT/TASK-004`.
- **Tests that must pass:** Honest metrics tallied against `docs/08` §4 benchmarks.
- **Deliverables that must exist:** Populated Wave 1 observation log (`P-01`–`P-08`), prioritized `P0`/`P1`/`P2`/`P3` fix list, formal authorization for `CLAUDE/TASK-009`.
- **Reviewer & progression authority:** Antigravity (`Gate #8`).
- **Blocks next day:** `CLAUDE/TASK-009` cannot start without the locked Day 10 triage list.
- **If behind schedule:** Run remote phone sessions with confirmed backups to hit ≥6 before EOD; if Wave 1 exposes an overwhelming list of `P0`/`P1` bugs, defer `ETA_full` optional sparkline and cut `P2` items immediately.
- **Gate Status:** `NOT STARTED`

---

### DAY 11 — Functional Fixes & `ETA_full` Forecasting (`CLAUDE/TASK-009`) + UI/Copy Polish (`REPLIT/TASK-004` Part 1)
**Starts with:** Claude (`CLAUDE/TASK-009`) → Antigravity (`Gate #9`) → Replit (`REPLIT/TASK-004` Part 1) | **Active Tasks:** `CLAUDE/TASK-009`, `REPLIT/TASK-004` (Part 1) | **Milestone Gate:** Gate #9 | **Day Status:** `NOT STARTED`

**Step 1 — Claude**
- **Mode:** `BLOCKED — cannot start until Gate #8 (Day 10 Step 2) locks the P0/P1 triage list.`
- **Starting Condition:** `CLAUDE/TASK-008` `ACCEPTED`; Day 10 triage assigned.
- **Responsible Agent:** Claude
- **Exact Task ID:** [`CLAUDE/TASK-009`](./CLAUDE/TASK-009.md)
- **Est. Time & Credit Focus:** ~5–6 h (plus ~1–2 h buffer before Day 12; **fix `P0`/`P1` functional bugs FIRST** — cut `ETA_full` polish before ever cutting `P0`/`P1` fixes).
- **Expected Output:** Branch `claude/task-009-forecasting-fixes` containing verified fixes for every assigned `P0`/`P1` functional bug + pure linear-regression `ETA_full` forecasting engine (`≥4` post-pickup samples, pickup-drop reset, `INSUFFICIENT_DATA` / `STALE_DATA` guards, wired to `COLLECTION_REQUIRED` labeled *"Est. Time to Full (Linear Trend)"*) + unit/regression tests + handover.
- **Testing Requirements:** `ETA_full` unit tests (flat, rising, post-pickup-drop, sparse `<4`, noisy, stale `BIN-01`); zero regressions across `CLAUDE/TASK-005`–`008` suites, waste segregation, and cookie SSE/CSRF auth.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 11 Step 2 (`Milestone Gate #9`).

**Step 2 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 11 Step 1 (CLAUDE/TASK-009) handover is submitted.`
- **Starting Condition:** `CLAUDE/TASK-009` in `REVIEW` with green regression outputs.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #9 — Functional Fixes & ETA_full Forecasting Approval` *(reviews [`CLAUDE/TASK-009`](./CLAUDE/TASK-009.md))*
- **Est. Time & Credit Focus:** ~45 min.
- **Expected Output:** Verify all assigned `P0`/`P1` functional bugs closed and zero regressions; merge `claude/task-009-forecasting-fixes` to `main`; mark `CLAUDE/TASK-009` **`ACCEPTED`**; authorize `REPLIT/TASK-004`.
- **Testing Requirements:** Inspect executed `ETA_full` tests and regression outputs; confirm waste segregation and cookie SSE/CSRF invariants remain intact.
- **Handover Recipient:** Replit
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 11 Step 3 (`REPLIT/TASK-004` Part 1).

**Step 3 — Replit**
- **Mode:** `BLOCKED — cannot start until Gate #9 (Step 2) merges CLAUDE/TASK-009 to main.`
- **Starting Condition:** Merged `main` ready to pull via **Tools → Git**; UI/copy `P0`/`P1` items assigned from Gate #8.
- **Responsible Agent:** Replit
- **Exact Task ID:** [`REPLIT/TASK-004`](./REPLIT/TASK-004.md) *(Part 1 of 2 — Final UI/Copy Fixes PR)*
- **Est. Time & Credit Focus:** ~2–3 h.
- **Expected Output:** Branch `replit/task-004-freeze-deploy` implementing all triaged `P0`/`P1` UI/copy/EN-AR clarity tweaks (preserving `SIMULATED`, `LIVE HARDWARE`, and *Modeled Estimate* disclosures), verified build & `375×812` mobile viewport, pushed PR ready for Day 12 morning merge & publish.
- **Testing Requirements:** Clean build; `375×812` mobile layout check; confirm zero unrequested changes to API contracts or hooks.
- **Handover Recipient:** Antigravity *(for quick merge + Day 12 Step 1 final publish)*
- **Approval Authority:** Antigravity *(merged & verified at Day 12 Step 1 & Gate #10)*
- **Next Execution Step:** Day 12 Step 1 (`REPLIT/TASK-004` Part 2).

#### Day 11 Completion Gate
- **Must be completed:** `CLAUDE/TASK-009` `ACCEPTED` and merged; `REPLIT/TASK-004` Part 1 UI/copy PR pushed cleanly.
- **Tests that must pass:** All `CLAUDE/TASK-009` `ETA_full` unit tests, full `CLAUDE/TASK-005`–`008` regression suite, `REPLIT/TASK-004` build & `375×812` check.
- **Deliverables that must exist:** Merged functional fixes + `ETA_full` on `main`; ready `replit/task-004-freeze-deploy` PR.
- **Reviewer & progression authority:** Antigravity (`Gate #9`).
- **Blocks next day:** Day 12 freeze publish & Wave 2 retest require all `P0`/`P1` fixes merged.
- **If behind schedule:** Cut `ETA_full` sparkline/polish completely (keep simple `P0`/`P1` fixes!); activate `GEMINI/EMERGENCY-TASKS.md` (`EMG-QUOTA-CLAUDE`) **only** if Claude hits a hard quota limit mid-fix.
- **Gate Status:** `NOT STARTED`

---

### DAY 12 — Freeze Deployment (`REPLIT/TASK-004` Part 2), Wave 2 Real-User Retest (≥10 Total), Regression & HARD FEATURE FREEZE
**Starts with:** Antigravity + Replit (`REPLIT/TASK-004` Part 2) → Human Team (Wave 2 + Regression) | **Active Tasks:** `REPLIT/TASK-004` (Part 2), Wave 2 Testing (`docs/08`), Full Regression (`docs/06` §5) | **Milestone Gate:** **Gate #10 — HARD FEATURE FREEZE** | **Day Status:** `NOT STARTED`

**Step 1 — Antigravity + Replit**
- **Mode:** `BLOCKED — cannot start until Day 11 Step 3 PR (replit/task-004-freeze-deploy) is pushed.`
- **Starting Condition:** `CLAUDE/TASK-009` merged; `replit/task-004-freeze-deploy` ready.
- **Responsible Agent:** Antigravity *(merge)* → Replit *(final `Reserved VM` publish & live smoke test)*
- **Exact Task ID:** [`REPLIT/TASK-004`](./REPLIT/TASK-004.md) *(Part 2 of 2 — Frozen `main` Production Publish & Smoke Test)*
- **Est. Time & Credit Focus:** ~1.5–2 h.
- **Expected Output:** Merged `main` published cleanly to Production **`Reserved VM`**; Deployment Secrets intact; `SIMULATOR_ENABLED=true` active; recorded commit SHA, timestamp, DB row counts, RAM/CPU sanity, and handover submitted.
- **Testing Requirements:** Smoke-test `/` & `/driver` on desktop (`1440×900`) and real mobile (`375×812`); cookie login/logout; SSE live stream + 5 s poll fallback; `ORS_VROOM` / `CACHED_2OPT` toggle; ROI (`0.900 JOD/L`); `REPLAY_FALLBACK` amber banner toggle + clean restore to `HARDWARE_LIVE`; `BIN-01` heartbeat (explicitly noting physical vs. `curl`).
- **Handover Recipient:** Human Facilitators (Step 2) & Regression Testers (Step 3)
- **Approval Authority:** Antigravity *(final sign-off at Step 4, Gate #10)*
- **Next Execution Step:** Day 12 Step 2 **and** Step 3 in `PARALLEL`.

**Step 2 — Human Facilitators**
- **Mode:** `BLOCKED — cannot start until Step 1 publishes the fixed main release.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`** *(runs alongside Step 3 when physical `BIN-01` access doesn't collide).*
- **Starting Condition:** Fixed `main` live on `Reserved VM`; 4–5 **new** participants confirmed.
- **Responsible Agent:** Human Facilitators
- **Exact Task ID:** `Team Real-User Testing — Wave 2 Retest (docs/08)`
- **Est. Time & Credit Focus:** ~3–4 h (0 AI credits).
- **Expected Output:** **4–5 fresh real-user phone tests** (bringing cumulative total to **≥10 completed real-user sessions**), verifying Wave 1 `P0`/`P1` fixes eliminated friction and finalizing `docs/08` §4 metrics summary.
- **Testing Requirements:** Strict `docs/08` protocol (new participants, real phones, honest timing & confidence ratings).
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(at Step 4, Gate #10)*
- **Next Execution Step:** Day 12 Step 4 (`Milestone Gate #10`).

**Step 3 — Replit + Human Hardware Lead**
- **Mode:** `BLOCKED — cannot start until Step 1 publishes the fixed main release.` / **`PARALLEL — independent tasks with no shared-file or dependency conflict.`**
- **Starting Condition:** Frozen-candidate `main` live on `Reserved VM` + physical `BIN-01` connected over 2.4 GHz hotspot.
- **Responsible Agent:** Replit *(live URL checks)* + Human Hardware Lead *(physical `BIN-01` drops)*
- **Exact Task ID:** `Pre-Freeze Full Regression — 6 Demo Validation Checks (docs/06 §5 + docs/09)`
- **Est. Time & Credit Focus:** ~1–1.5 h.
- **Expected Output:** Pass/fail checklist across all **6 Demo Validation Checks** (`docs/06` §5): (1) Sensor → Correct Bin (`BIN-01` only, 3–8 s), (2) Trigger Accuracy (box + 2 L bottle), (3) Route Recalculation (`ORS_VROOM` + blocked `CACHED_2OPT`, waste-compatible only), (4) Savings Math Integrity (`docs/05` ±0.1), (5) Pickup Accountability (`/driver` never fakes `BIN-01` reading), (6) Provenance Isolation (unplug → `DELAYED` → `OFFLINE`, simulated never overwrites `BIN-01`), plus `docs/09` security spot-check.
- **Testing Requirements:** Run with physical `BIN-01` on live `Reserved VM` URL; zero manual faking.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity *(at Step 4, Gate #10)*
- **Next Execution Step:** Day 12 Step 4 (`Milestone Gate #10`).

**Step 4 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 12 Steps 1, 2, and 3 finish.`
- **Starting Condition:** `REPLIT/TASK-004` smoke report, ≥10 real-user logs, and 6/6 Demo Validation Checks submitted.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** **`Milestone Gate #10 — DAY-12 HARD FEATURE FREEZE (EOD)`** *(marks [`REPLIT/TASK-004`](./REPLIT/TASK-004.md) `ACCEPTED`)*
- **Est. Time & Credit Focus:** ~1 h.
- **Expected Output:** Verify ≥10 honest real-user tests (target ≥80% 30 s grasp), zero open `P0` bugs, 6/6 Demo Checks passing; mark `REPLIT/TASK-004` **`ACCEPTED`**; **tag/record the frozen `main` release commit SHA**. **Effective EOD Day 12: ZERO feature/code edits permitted** *(only an Antigravity-approved `P0` blocker hotfix)*.
- **Testing Requirements:** Audit release SHA matches live `Reserved VM`, honest participant count ≥10, and clean `git status`.
- **Handover Recipient:** Human Team (Day 13 rehearsals)
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 13 Step 1 (`5× Dress Rehearsals`).

#### Day 12 Completion Gate
- **Must be completed:** `REPLIT/TASK-004` `ACCEPTED`; **≥10 total real-user phone tests** completed honestly; 6/6 Demo Validation Checks passing; **HARD FEATURE FREEZE declared EOD**.
- **Tests that must pass:** Wave 2 retest confirms `P0`/`P1` fixes; 6/6 `docs/06` §5 checks; `docs/09` security spot-check; live smoke test on frozen URL.
- **Deliverables that must exist:** Frozen `main` SHA on Replit `Reserved VM`, `REPLIT/TASK-004` handover, ≥10-participant `docs/08` report, regression pass log.
- **Reviewer & progression authority:** Antigravity (`Gate #10 — Hard Feature Freeze`).
- **Blocks next day:** Day 13 rehearsals must run exclusively on the **frozen** SHA — no moving targets.
- **If behind schedule:** If a `P0` regression appears during Wave 2/regression, freeze all other work immediately, fix *only* the `P0` bug with targeted review, re-run affected Demo Checks, and record the new frozen SHA before Day 13 Step 1.
- **Gate Status:** `NOT STARTED`

---

### DAY 13 — Demo Validation, 5× Dress Rehearsals, Failure Drills & Offline Backup Video (`docs/06`)
**Starts with:** Human Team | **Active Tasks:** 5× Two-Object Rehearsals, Failure Drills, 90 s Backup Video, Pitch Deck | **Milestone Gate:** Gate #11 (`GO FOR DEMO DAY`) | **Day Status:** `NOT STARTED`

**Step 1 — Human Team**
- **Mode:** `BLOCKED — cannot start until Day 12 Gate #10 locks the frozen main release SHA.` *(zero code changes!)*
- **Starting Condition:** Frozen `Reserved VM` live; physical `BIN-01` + USB wall adapter + dedicated 2.4 GHz hotspot ready.
- **Responsible Agent:** Human Team *(Pitch Lead + Hardware Lead + Operator)*
- **Exact Task ID:** `Team Demo Validation & 5× Two-Object Rehearsals (docs/06 §2 & §5)`
- **Est. Time & Credit Focus:** ~3–4 h (0 AI credits).
- **Expected Output:** **5 consecutive clean runs** of the 90-second Two-Object Judging Script *(Empty baseline → lightweight cardboard box → 2.0 L water bottle → optional flat-hand `LENS_ANOMALY`)* hitting **3–8 s** end-to-end latency, plus re-confirmation of all 6 Demo Validation Checks on the exact demo-day hardware setup (USB wall adapter, white liner, laptop + phone #1 hotspot).
- **Testing Requirements:** Record actual latency & outcome for all 5 runs (`5/5 PASS` required); verify tare/empty state resets cleanly between runs.
- **Handover Recipient:** Human Team (Step 2)
- **Approval Authority:** Antigravity *(reviewed at Step 3, Gate #11)*
- **Next Execution Step:** Day 13 Step 2 (Failure Drills & Backup Video).

**Step 2 — Human Team**
- **Mode:** `BLOCKED — cannot start until Step 1 completes 5/5 clean rehearsals.`
- **Starting Condition:** Hardware & frozen URL stable.
- **Responsible Agent:** Human Team *(Contingency ONLY: if a critical `P0` demo blocker appears, Antigravity may invoke [`GEMINI/EMERGENCY-TASKS.md`](./GEMINI/EMERGENCY-TASKS.md) `EMG-DEMO-RECOVERY`)*
- **Exact Task ID:** `Team Failure-Mode Drills & 90 s Backup Video (docs/06 §1)`
- **Est. Time & Credit Focus:** ~2–3 h (0 AI credits).
- **Expected Output:**
  - Verified drills: (a) ORS blocked → `CACHED_2OPT` fallback, (b) hotspot/ESP32 loss → `DELAYED` / `OFFLINE` → `REPLAY_FALLBACK` amber banner → clean restore to `HARDWARE_LIVE`, (c) one-click admin Tare reset, (d) `Reserved VM` restart state persistence.
  - One uninterrupted **90-second backup video** of the live two-object demo saved offline (laptop + USB drive).
  - Finalized pitch deck honestly reporting `docs/05` modeled ROI (`0.900 JOD/L`, `2.68 kg CO₂e/L`, `~38–68 JOD` outdoor production BOM) and actual `docs/08` ≥10-user test findings.
- **Testing Requirements:** Play back backup video offline to confirm audio/video clarity; verify zero fabricated metrics or customer claims on slides.
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 13 Step 3 (`Milestone Gate #11`).

**Step 3 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Day 13 Steps 1 and 2 finish.`
- **Starting Condition:** Rehearsal log (`5/5`), drill log, offline backup video, and pitch deck ready.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Milestone Gate #11 — Final Demo Readiness Sign-Off`
- **Est. Time & Credit Focus:** ~45 min.
- **Expected Output:** Formal **`GO FOR DEMO DAY`** sign-off confirming frozen SHA untouched since Gate #10, 5/5 clean rehearsals, 6/6 Demo Checks, failure drills passed, backup video saved offline, and honest slide disclosures.
- **Testing Requirements:** Verify backup video exists locally & zero unapproved code commits after Day 12 freeze SHA.
- **Handover Recipient:** Human Team & Replit (Day 14 T-90 check)
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 14 Step 1 (`T-90 Production Health Check`).

#### Day 13 Completion Gate
- **Must be completed:** 5/5 clean rehearsals, 6/6 checks, all failure drills passed, offline 90 s backup video recorded, pitch deck honest & final, `GO` issued.
- **Tests that must pass:** 5 consecutive Two-Object runs (3–8 s latency), `CACHED_2OPT`, `REPLAY_FALLBACK`, Tare reset, restart persistence.
- **Deliverables that must exist:** Rehearsal & drill log, offline backup video (laptop + USB), final pitch deck, `Gate #11` sign-off.
- **Reviewer & progression authority:** Antigravity (`Gate #11`).
- **Blocks next day:** Demo Day proceeds only with `GO` and backup video saved.
- **If behind schedule:** Keep running rehearsals until 5/5 pass cleanly; if hardware suffers physical damage, prepare to present transparently with `REPLAY_FALLBACK` + offline video while honestly disclosing the fault.
- **Gate Status:** `NOT STARTED`

---

### DAY 14 — Final Deployment Readiness Check, Venue Setup & Live Presentation
**Starts with:** Replit / Team (T-90 check) → Human Team (booth + live pitch) → Antigravity (closure) | **Active Tasks:** Read-Only Health Check, Hardware Warm-Up, Live Demo & Closure | **Milestone Gate:** Final Delivery Acceptance | **Day Status:** `NOT STARTED`

**Step 1 — Replit / Team**
- **Mode:** `BLOCKED — cannot start until Day 13 Gate #11 issues GO.` *(read-only; zero code changes!)*
- **Starting Condition:** Demo Day `T-90 min`.
- **Responsible Agent:** Replit / Team Operator
- **Exact Task ID:** `Final Read-Only Production Health & Pre-Warm Check (T-90 min)`
- **Est. Time & Credit Focus:** ~20 min.
- **Expected Output:** Confirmation that frozen `Reserved VM` SHA is live and healthy, DB warm, Deployment Secrets intact, `SIMULATOR_ENABLED=true`, `BIN-01` set to `HARDWARE_LIVE` (not left in `REPLAY_FALLBACK`), and `ORS_API_KEY` responding (with `CACHED_2OPT` verified ready).
- **Testing Requirements:** Read-only check of `/`, `/driver`, `GET /api/v1/snapshot`, and live SSE heartbeat.
- **Handover Recipient:** Human Team (Step 2)
- **Approval Authority:** Self-validated *(escalate only for a `P0` outage)*
- **Next Execution Step:** Day 14 Step 2 (Booth Setup & Warm-Up).

**Step 2 — Human Team**
- **Mode:** `BLOCKED — cannot start until Step 1 confirms production healthy.`
- **Starting Condition:** Demo Day `T-60 min` on-site at ZINC / KHBP.
- **Responsible Agent:** Human Team *(Hardware Lead + Operator)*
- **Exact Task ID:** `ZINC Booth Setup & 10-Min Hardware Warm-Up (docs/06 §8)`
- **Est. Time & Credit Focus:** ~40 min (0 AI credits).
- **Expected Output:** `BIN-01` mechanically inspected (no plate bypass), powered via **USB wall adapter** (no auto-shutoff power bank), white liner seated, dedicated **2.4 GHz mobile hotspot** tested at booth, **10-min `HX711` warm-up** complete, server-side `empty_mm` / `full_mm` verified, one-click Tare executed on empty bin, 1 quick cardboard + bottle sanity test performed and reset to empty.
- **Testing Requirements:** Confirm live `LIVE HARDWARE` green pulsing dot, ~0–5% fill, ~0.00 kg, and 3–8 s response before judges arrive; keep offline 90 s video queued in a second tab as silent safety net.
- **Handover Recipient:** Human Team (Step 3)
- **Approval Authority:** Self-validated
- **Next Execution Step:** Day 14 Step 3 (Live Pitch & Demo).

**Step 3 — Human Team**
- **Mode:** `BLOCKED — cannot start until Step 2 sanity check passes.`
- **Starting Condition:** Judging slot begins.
- **Responsible Agent:** Human Team
- **Exact Task ID:** `Live ZINC × Replit Pitch & Demo Delivery`
- **Est. Time & Credit Focus:** Demo slot (0 AI credits).
- **Expected Output:** Live 90-second physical Two-Object Demo (`BIN-01` + Amman 18-bin multi-waste network + Fixed-vs-Optimized ROI + `/driver` PWA), honest `SIMULATED` / `Modeled Estimate` disclosures, and real ≥10-user testing results. *(If venue signal drops, activate `REPLAY_FALLBACK` with its honest amber banner or play offline backup video transparently.)*
- **Testing Requirements:** N/A (live delivery).
- **Handover Recipient:** Antigravity
- **Approval Authority:** Antigravity
- **Next Execution Step:** Day 14 Step 4 (Final Closure).

**Step 4 — Antigravity**
- **Mode:** `BLOCKED — cannot start until Step 3 concludes.`
- **Starting Condition:** Live pitch & judging delivered.
- **Responsible Agent:** Antigravity
- **Exact Task ID:** `Final Hackathon Delivery Acceptance & Archive`
- **Est. Time & Credit Focus:** ~15 min.
- **Expected Output:** Final closure record capturing live frozen commit SHA, real-user test archive (`docs/08`), Demo Validation results (`docs/06`), and post-hackathon backlog notes (`P3` items from Day 10 triage).
- **Testing Requirements:** Verify documentation & repo state clean.
- **Handover Recipient:** Team / Stakeholders
- **Approval Authority:** Antigravity
- **Next Execution Step:** Project Complete (Post-Hackathon Pilot Phase).

#### Day 14 Completion Gate
- **Must be completed:** Frozen `Reserved VM` verified healthy, 10-min `HX711` warm-up + booth sanity check passed, live demo delivered cleanly, closure archived.
- **Tests that must pass:** T-90 read-only health check, T-60 2.4 GHz hotspot + 2-object sanity test.
- **Deliverables that must exist:** Live delivered demo, archived `docs/08` testing & Day 13 rehearsal evidence, final frozen SHA record.
- **Reviewer & progression authority:** Antigravity.
- **Blocks next day:** None — hackathon complete.
- **If behind schedule:** If booth cellular drops or hardware breaks during setup, immediately switch to `REPLAY_FALLBACK` (with honest amber banner) or offline 90 s backup video — never scramble live code on Demo Day.
- **Gate Status:** `NOT STARTED`

---

## 4. Dependency & Critical-Path Verification Matrix

Every task in `AI TASKS/` is accounted for below, verifying zero missing tasks, zero premature scheduling, and zero circular dependencies:

| Task ID | Owner | Scheduled Day(s) | Required Task Prerequisites | Prereq Accepted At | Order Valid? |
| :--- | :---: | :---: | :--- | :--- | :---: |
| [`CLAUDE/TASK-001`](./CLAUDE/TASK-001.md) | Claude | Day 1 (Step 1) | `docs/03`, `docs/09` | Existing on `main` | ✅ |
| [`CLAUDE/TASK-002`](./CLAUDE/TASK-002.md) | Claude | Day 1 (Step 3) | `CLAUDE/TASK-001` (`v1.0.0`) | Day 1 Gate #1 | ✅ |
| [`CLAUDE/TASK-003`](./CLAUDE/TASK-003.md) | Claude | Day 1 (Step 3) | `CLAUDE/TASK-001` (`v1.0.0`) | Day 1 Gate #1 | ✅ |
| [`CLAUDE/TASK-004`](./CLAUDE/TASK-004.md) | Claude | Day 1 (Step 3, after `002`) | `CLAUDE/TASK-001`, `CLAUDE/TASK-002` | Gate #1 + batch completion of `002` *(approved Gate #2)* | ✅ |
| [`REPLIT/TASK-001`](./REPLIT/TASK-001.md) | Replit | Day 1 (Step 4, `PARALLEL`) | Day 1 + approved `v1.0.0` keys | Day 1 Gate #1 | ✅ |
| [`CLAUDE/TASK-005`](./CLAUDE/TASK-005.md) | Claude | Days 2–3 | Day 1 + `CLAUDE/TASK-001` *(Int: `REPLIT/TASK-001`; Deploy: `REPLIT/TASK-002`)* | Day 1 Gate #1 / Day 2 Gate #2 | ✅ |
| [`CLAUDE/TASK-006`](./CLAUDE/TASK-006.md) | Claude | Days 3–4 | `CLAUDE/TASK-002` + `CLAUDE/TASK-005` *(Int: `ORS_API_KEY`; Deploy: `REPLIT/TASK-002`)* | Day 2 Gate #2 + Day 3 Gate #3 | ✅ |
| [`CLAUDE/TASK-007`](./CLAUDE/TASK-007.md) | Claude | Day 4 (host) + Day 7 (phys.) | Dev: Day 1 + `CLAUDE/TASK-003` · Int: Hardware + `REPLIT/TASK-002` | Day 2 Gate #2 / Day 7 Gate #6 | ✅ |
| [`CLAUDE/TASK-008`](./CLAUDE/TASK-008.md) | Claude | Days 5–6 | Dev: `CLAUDE/TASK-005` · Int: `CLAUDE/TASK-006` + `REPLIT/TASK-002` | Day 3 Gate #3 + Day 4 Gate #4 | ✅ |
| [`REPLIT/TASK-002`](./REPLIT/TASK-002.md) | Replit | Day 6 (Step 3) | `REPLIT/TASK-001` + `CLAUDE/TASK-005` + `CLAUDE/TASK-008` | Gate #2 + Gate #3 + Gate #5 | ✅ |
| [`REPLIT/TASK-003`](./REPLIT/TASK-003.md) | Replit | Day 7 (Step 3, `PARALLEL`) | `CLAUDE/TASK-006` + `CLAUDE/TASK-008` + `REPLIT/TASK-002` | Gate #4 + Gate #5 + Gate #6 | ✅ |
| [`CLAUDE/TASK-009`](./CLAUDE/TASK-009.md) | Claude | Day 11 (Step 1) | `CLAUDE/TASK-008` + Days 9–10 User Testing (`docs/08`) | Gate #5 + Day 10 Gate #8 | ✅ |
| [`REPLIT/TASK-004`](./REPLIT/TASK-004.md) | Replit | Days 11–12 | Days 9–10 User Testing (`docs/08`) + `CLAUDE/TASK-009` | Day 10 Gate #8 + Day 11 Gate #9 | ✅ |
| [`GEMINI/EMERGENCY-TASKS`](./GEMINI/EMERGENCY-TASKS.md) | Gemini | *None (0% routine)* | Antigravity Emergency Activation Only | — | ✅ |

**Critical Path:** `CLAUDE/TASK-001` → `CLAUDE/TASK-002`/`003`/`004` → `CLAUDE/TASK-005` → `CLAUDE/TASK-006` → `CLAUDE/TASK-008` → `REPLIT/TASK-002` → `REPLIT/TASK-003` → Days 9–10 Wave 1 (`docs/08`) → `CLAUDE/TASK-009` → `REPLIT/TASK-004` → Day-12 Freeze → Day 13 Rehearsals → Day 14 Demo.

---

## 5. Reusable Daily / Milestone Handover Template

Copy and submit **one consolidated handover per completed task batch or milestone** *(in addition to updating the 9-field Section 9 inside each completed task file)*. Leave `Antigravity decision` blank until reviewed.

```markdown
### Consolidated Handover
- **Date / Day:** <YYYY-MM-DD / Day N>
- **Agent:** <Claude | Replit | Human Team | Gemini (Emergency)>
- **Task ID:** <e.g., CLAUDE/TASK-005 or Batch: CLAUDE/TASK-002..004>
- **Work completed:** <Concise summary of deliverables completed against task Acceptance Criteria>
- **Files changed:** <Exact paths created / modified / deleted>
- **Commit / PR:** <branch name, commit SHA, PR link if opened>
- **Tests executed:** <Exact commands or manual/phone/hardware tests run — mark HOST-SIMULATED vs. PHYSICAL HARDWARE vs. CURL honestly>
- **Test results:** <Actual pass/fail outputs; never claim unexecuted tests passed>
- **Outstanding issues:** <Known limitations, deferred P2/P3 items, or blockers — write "None" only if verified>
- **Next responsible agent:** <Claude | Replit | Human Team | Antigravity>
- **Antigravity decision:** <(Reserved for Antigravity — APPROVE / REJECT with fix items / ESCALATE)>
- **Status:** <NOT STARTED | IN PROGRESS | REVIEW | ACCEPTED | REJECTED>
```

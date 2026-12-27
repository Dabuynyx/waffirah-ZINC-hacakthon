# TASK-004 — Post-User-Testing UI/Copy Polish & Day-12 Feature-Freeze Production Deployment

**Task ID:** `REPLIT/TASK-004`  
**Owner:** Replit  
**Supporting Agent:** Antigravity *(Final Demo Validation Sign-Off)*  
**Priority:** HIGH  
**Status:** BACKLOG  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` — **DRAFT (uses approved contract version)**  
**Dependencies:**  
- **Development:** Days 9–10 Real-User Testing (`docs/08`, ≥10 Participants) + `CLAUDE/TASK-009` (`COMPLETED`)  
- **Integration:** All 6 Demo Validation Checks (`docs/06` §5) on live URL  
- **Deployment:** Day-12 EOD Hard Feature Freeze on Replit `Reserved VM`  
**Expected Deliverables:** Final UI/copy tweaks from real-user testing (`replit/task-004-freeze-deploy`), clean production `Reserved VM` deployment of frozen `main`, and verified live smoke-test report ahead of Day 13 rehearsals  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Apply final **UI/copy clarity fixes** surfaced by real Jordanian users (`docs/08`), publish the **frozen `main` release** (after `CLAUDE/TASK-009` merges) to Replit Production **`Reserved VM`**, verify all Deployment Secrets and live smoke checks, and lock the environment for Day 13–14 judging.

## 2. Background
This final Replit milestone bridges Days 11–12 into the **Hard Feature Freeze**: zero risky changes after EOD Day 12, verified live URL, and tested fallback readiness so Day 13 can focus purely on 5× end-to-end pitch rehearsals and recording a 90-second backup video.

## 3. Scope
- Minor UI/copy/label fixes assigned by Antigravity from `docs/08` triage (complex functional fixes stay in `CLAUDE/TASK-009`).
- Final Publish of merged `main` to Replit **`Reserved VM`** (verify Deployment Secrets survived!).
- Full live smoke test on the production URL:
  - Manager Dashboard (`/`), Driver PWA (`/driver`), `HttpOnly` cookie login/logout, SSE live stream + 5 s poll fallback, `ORS_VROOM` / `CACHED_2OPT` route toggle, ROI calculator (`0.900 JOD/L`), and `BIN-01` hardware heartbeat.
- Record **final pre-freeze deployment health** (URL, commit SHA, DB row counts, free RAM/CPU sanity).

## 4. Requirements
- Work on `replit/task-004-freeze-deploy` for any UI/copy edits; merge via Antigravity before final Publish.
- **Zero code edits after Day 12 EOD Feature Freeze** unless Antigravity approves a `P0` blocker hotfix.
- Preserve all `SIMULATED` / `LIVE HARDWARE` / `Modeled Estimate` disclosures.

## 5. Constraints
- **DO NOT START** while `BACKLOG`.
- Do **not** skip or fabricate the ≥10 real-user phone testing commitment (`docs/08`).
- Never claim `BIN-01` physical hardware passed unless tested live with the physical ESP32!

## 6. Execution Guidance
Double-check `SIMULATOR_ENABLED=true` is active for demo days (so `BIN-02..18` behave realistically) and verify the admin `REPLAY_FALLBACK` button works cleanly and shows its amber banner before reverting to `HARDWARE_LIVE`.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Final production `Reserved VM` deployment matches the approved frozen `main` commit SHA.
2. All 6 Demo Validation Checks (`docs/06` §5) pass against the live production URL (explicitly flagging any check awaiting physical booth hardware).
3. All assigned `P0`/`P1` UI/copy fixes from `docs/08` are verified live on mobile (`375×812`).
4. Deployment Secrets intact and zero credentials leaked in logs/client JS.

### Graceful-Degradation Requirements
1. Admin `REPLAY_FALLBACK` toggle verified cleanly (with amber banner) and switched back to `HARDWARE_LIVE`.
2. Simulated ORS failure triggers `CACHED_2OPT` cleanly on the live production URL.

### Optional Enhancements
1. Pre-warm production DB & verify cold-cache latency 30 minutes before Day 13 dress rehearsals.

## 8. Testing and Verification
- Run live smoke tests across desktop (`1440×900`) and real phones (`375×812`) against the final published `Reserved VM` URL.
- Paste exact commit SHA, deployment timestamp, and pass/fail checklist in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:**
2. **Exact files created, modified, or deleted:**
3. **GitHub branch and commit hash:**
4. **Specification or contract version used:**
5. **Tests executed and their actual results:**
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):**
7. **Known limitations and unresolved issues:**
8. **External dependencies and configuration required:**
9. **Remaining work and recommended next task:**

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

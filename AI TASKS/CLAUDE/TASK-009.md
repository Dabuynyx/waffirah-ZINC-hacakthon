# TASK-009 — `ETA_full` Linear-Regression Forecasting & Complex Functional Fixes from User Testing

**Task ID:** `CLAUDE/TASK-009`  
**Owner:** Claude *(Primary Builder)*  
**Supporting Agent:** Replit *(UI Polish & Post-Fix Live Verification)*  
**Priority:** MEDIUM  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` from the same run)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-008` *(same run — build `ETA_full` linear-regression forecasting and tests right away; do **NOT** wait for Day 10 user-testing triage!)*  
- **Integration:** `REPLIT/TASK-004` (live production smoke verification)  
- **Deployment:** Day-12 Feature Freeze  
**Expected Deliverables:** Pure weighted linear-regression `ETA_full` forecasting engine + unit tests + all complex `P0`/`P1` functional bug fixes triaged from Wave 1 real-user testing  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Implement explainable **time-to-overflow (`ETA_full`) forecasting** and resolve every complex **`P0` / `P1` functional issue** uncovered by real-user phone testing (`docs/08`) ahead of the **Day 12 Feature Freeze** (moved from Replit V1 `TASK-005` under Workflow V2).

## 2. Background
Real Jordanian managers, cleaning staff, and drivers testing on their own phones always catch functional edge cases and confusing logic. Functional fixes take strict priority over visual polish or extra features.

## 3. Scope
- All `P0`/`P1` functional bugs assigned by Antigravity from Day 10 usability triage (`docs/08`).
- Pure weighted linear-regression / EMA helper computing `fill_rate_pct_per_hr`, `weight_rate_kg_per_hr`, `eta_hours_to_full` (requiring ≥4 samples post-pickup before projecting).
- Wire `eta_hours_to_full <= planning_horizon_hours` into `COLLECTION_REQUIRED` trigger (labeled *"Est. Time to Full (Linear Trend)"* + confidence).

## 4. Requirements
- Zero regressions against `CLAUDE/TASK-005`–`008` tests, waste segregation, or cookie SSE auth.
- Zero LLM/GPU dependencies required.

## 5. Constraints
- Proceed directly after `TASK-008` in the same continuous run (single branch e.g. `claude/full-build-v1` or `claude/task-009-forecasting-fixes`) — do **NOT** wait for Day 10 triage. User-testing bug fixes can be applied in a follow-up pass once real users test the live app.
- Cut `ETA_full` polish before ever cutting `P0`/`P1` user-testing fixes.

## 6. Execution Guidance
Keep regression logic ~40 lines pure and deterministic, resetting the trend window after every confirmed pickup.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. All assigned `P0`/`P1` functional user-testing bugs resolved and verified with tests.
2. `ETA_full` returns `INSUFFICIENT_DATA` for <4 samples, resets after pickup drop, and flags steep rising series accurately.
3. Zero regressions across `CLAUDE/TASK-005`–`008` test suites.

### Graceful-Degradation Requirements
1. Stale/offline `BIN-01` pauses `ETA_full` (`STALE_DATA`) rather than projecting bogus overflow times.
2. Routing works normally when a container lacks enough history for `ETA_full`.

### Optional Enhancements
1. Optional lightweight sparkline data feed showing recent fill trend slope.

## 8. Testing and Verification
- Run unit tests on flat, rising, post-pickup-drop, sparse, and noisy synthetic fill series.
- Re-run impacted regression tests and paste actual output in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-009`: `REVIEW`
2. **Exact files created, modified, or deleted:** `server/forecast/eta.ts`, `server/containers.ts`, `client/src/components/History.tsx`, `tests/forecast.test.ts`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** Covers too few samples, reset after pickup, noise, stable bins, stale data and weight filling first. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 2 and 3 passed. Must-Pass 1 does not apply yet: no user testing has taken place. Graceful 1 and 2 passed. Optional 1 passed.
7. **Known limitations and unresolved issues:** Forecasts were checked only on simulated data.
8. **External dependencies and configuration required:** none
9. **Remaining work and recommended next task:** User testing (`docs/08`)

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

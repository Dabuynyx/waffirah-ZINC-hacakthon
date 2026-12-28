# TASK-006 — Multi-Waste Routing Engine (`ORS VROOM` + `CACHED_2OPT` + Hard Validator) & ROI Engine

**Task ID:** `CLAUDE/TASK-006`  
**Owner:** Claude *(Primary Builder)*  
**Supporting Agent:** Replit *(Secrets, Live Preview & Integration Testing)*  
**Priority:** CRITICAL  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` & `TASK-002` from the same run)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-002` + `CLAUDE/TASK-005` *(same run — do **NOT** wait for external approval or `ORS_API_KEY`; `CACHED_2OPT` works offline)*  
- **Integration:** `ORS_API_KEY` configured in Replit Secrets *(fallback `CACHED_2OPT` testable without it!)*  
- **Deployment:** `REPLIT/TASK-002` (`Reserved VM`)  
**Expected Deliverables:** Pre-solve eligibility gate, waste-segregated `ORS VROOM` client, matrix/polyline caching script, deterministic `CACHED_2OPT` fallback, shared hard `validateRouteCompatibility()` validator, Fixed-vs-Optimized comparison API, Jordan ROI/CO₂ engine, and passing fixture tests  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Implement physically segregated multi-waste fleet routing (`CVRP-S`) and the transparent Jordan ROI/CO₂ calculation engine on branch `claude/task-006-routing-roi`, strictly matching `CLAUDE/TASK-002` and `docs/05` (moved from Replit V1 ownership under Workflow V2).

## 2. Background
Because VROOM lacks native MCVRP/product-incompatibility rules, segregation must be enforced identically across both `ORS_VROOM` and `CACHED_2OPT` via pre-solve stream partitioning and a shared **hard post-solve rejection validator (`validateRouteCompatibility()`)**. Automated fixture execution belongs directly with Claude.

## 3. Scope
- **Pre-solve eligibility & compartment validation gate** (availability, driver, `compartment_mode`, `is_physically_separated_verified`, remaining capacity, stream compatibility).
- **Pre-caching CLI script/endpoint** populating `road_matrix_cache` (20×20 = 400 elements) and `route_polylines` throttled safely under ORS `40 req/min` and `2,000 req/day`.
- **`POST /api/v1/routes/optimize`:**
  - `SINGLE_STREAM` default → isolated per-stream `ORS VROOM` solves (3 s timeout) with integer scaling from `CLAUDE/TASK-002`.
  - `MULTI_COMPARTMENT_VERIFIED` → per-compartment capacity slices only when `is_physically_separated_verified = true`.
  - Write-through polyline cache + seamless fallback to deterministic **`CACHED_2OPT`** stitching cached Amman road polylines (marking missing legs explicitly as `DEGRADED_GEOMETRY`).
- **Shared `validateRouteCompatibility()`** hard-rejecting (HTTP `422`, never persisting!) any stream-mixing, unverified-compartment, unsupported-stream, or capacity violation across **both** solvers.
- **`GET /api/v1/routes/comparison`** + pure **Jordan ROI/CO₂ engine** (`0.900 JOD/L` default editable diesel, `2.68 kg CO₂e/L`, vehicle-class fuel burn, separate `idle_pto_l_per_stop`, `driver_hourly_jod`, labeled *Modeled Amman Road-Network Estimate*).
- Automated test suite executing every fixture in `specs/routing-test-fixtures.json`.

## 4. Requirements
- Zero Haversine straight-line distance used for routing or savings math.
- Respect ≥15 s cooldown on automatic recalculations; keep explicit manual trigger.
- `ORS_API_KEY` read server-side from env only (never bundled in frontend).
- Strict parity with `CLAUDE/TASK-002` and `docs/05` ROI formulas (±0.1 rounding).

## 5. Constraints
- Proceed directly after `TASK-005` in the same continuous run (single branch e.g. `claude/full-build-v1` or `claude/task-006-routing-roi`).
- Never relax waste-stream segregation or turn hard rejection into a warning flag.

## 6. Execution Guidance
Keep `CACHED_2OPT`, `validateRouteCompatibility()`, and the ROI calculator as pure, side-effect-free modules with fast deterministic unit tests.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. All ≥8 scenarios in `specs/routing-test-fixtures.json` pass—including all 3 hard-rejection traps (single-compartment multi-skill mix, unverified compartment, per-compartment overflow).
2. `validateRouteCompatibility()` runs identically on both `ORS_VROOM` and `CACHED_2OPT` and rejects violations with HTTP `422` without persisting.
3. ROI formulas match `docs/05` across varying diesel prices (`0.70–1.05 JOD/L`) and both vehicle classes.
4. `ORS_API_KEY` absent from client bundles and Git history.

### Graceful-Degradation Requirements
1. With ORS blocked, invalid-keyed, or timed out (>3 s), optimization switches to `CACHED_2OPT` in <3.5 s, labels `solver_source = 'CACHED_2OPT'`, and stitches real cached Amman road polylines (marking uncached legs `DEGRADED_GEOMETRY`).
2. Temporary external ORS outage does **not** fail acceptance; failure of `CACHED_2OPT` or `validateRouteCompatibility()` **does** fail acceptance.

### Optional Enhancements
1. Unit test covering optional multi-trip depot-return split documentation.

## 8. Testing and Verification
- Run full `specs/routing-test-fixtures.json` automated test suite and paste actual output.
- Simulate ORS timeout/block and confirm `CACHED_2OPT` + cached polyline response.
- Verify one complete Fixed-vs-Optimized ROI calculation against `docs/05`.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-006`: `REVIEW`
2. **Exact files created, modified, or deleted:** `server/routing/`, `shared/roi.ts`, `tests/routing-core.test.ts`, `tests/routing-api.test.ts`, `tests/roi.test.ts`, `scripts/precache-ors.ts`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** A mock ORS that hangs, returns 403, returns garbage or drops a stop always leads to `CACHED_2OPT` in under 3.5 s. Unsafe plans return 422 and save nothing, with and without ORS. ROI matches `docs/05`. The built client contains no ORS key name. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 4 passed. Graceful 1 and 2 passed. Optional 1 not done.
7. **Known limitations and unresolved issues:** **The real ORS service was never called.** Demo result: 132.0 km for the fixed schedule, 80.8 km planned. The fixed schedule visits bins in ID order. In its best order it would need 98.9 km, and the app shows that number too. Everything is a modeled estimate.
8. **External dependencies and configuration required:** optional `ORS_API_KEY`
9. **Remaining work and recommended next task:** One live check with a real ORS key

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

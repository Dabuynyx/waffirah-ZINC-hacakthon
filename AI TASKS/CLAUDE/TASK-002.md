# TASK-002 — Waste-Segregated `ORS VROOM` + `CACHED_2OPT` Fallback, Hard Validator & Polyline Cache

**Task ID:** `CLAUDE/TASK-002`  
**Owner:** Claude  
**Supporting Agent:** Antigravity  
**Priority:** CRITICAL  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` from the same run — do not wait for external approval)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-001` *(complete inline in the same run, no stop)*  
- **Integration:** None  
- **Deployment:** None  
**Expected Deliverables:** `specs/routing-cvrp-fallback.md`, `specs/polyline-caching-strategy.md`, `specs/routing-test-fixtures.json`  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Specify WAFFIRHA's **physically safe multi-waste routing engine** (`ORS VROOM` primary + deterministic `CACHED_2OPT` offline fallback), enforcing **one waste stream per vehicle trip by default**, verified-compartment-only multi-stream trips, a **shared hard post-solve rejection validator**, quota-safe Amman road-polyline caching, and automated test fixtures.

## 2. Background — Verified VROOM Limitation
VROOM **does not natively support Multi-Compartment VRP (MCVRP) or product-incompatibility rules**. Its `skills` array only checks capability membership (`job.skills ⊆ vehicle.skills`); putting multiple skills on one vehicle allows VROOM to **mix incompatible waste streams on the same trip**, and its multidimensional `capacity` array treats space as one shared pool rather than physically separated compartments. Therefore, segregation **must** be enforced *outside* VROOM via pre-solve partitioning and post-solve hard rejection—identically in both `ORS_VROOM` and `CACHED_2OPT`.

## 3. Scope
Create three artifacts under `specs/`:
1. **`specs/routing-cvrp-fallback.md`** — Pre-solve eligibility gate, per-stream VROOM isolation, verified multi-compartment mapping, integer scaling, shared `validateRouteCompatibility()` hard-rejection spec, deterministic `CACHED_2OPT` pseudocode, and Fixed-vs-Optimized comparison rules.
2. **`specs/polyline-caching-strategy.md`** — Quota-safe Amman road-polyline caching plan staying strictly within ORS Standard free limits (`Directions V2`: 2,000 req/day, 40 req/min; `Matrix V2`: 500/day, 3,500 elements; `Optimization`: 500/day, 50 jobs, 3 vehicles).
3. **`specs/routing-test-fixtures.json`** — Deterministic scenarios including **explicit compatibility-violation rejection cases**.

## 4. Requirements
- **Enforce Physical Waste Segregation (Identical Rules in `ORS_VROOM` AND `CACHED_2OPT`):**
  1. **Default — One Waste Stream Per Trip:** Vehicles with `compartment_mode = 'SINGLE_STREAM'` (default) may carry **at most one** `waste_stream` per trip. Enforce in VROOM via **pre-solve stream partitioning** (separate VROOM solve per stream, locking each single-compartment vehicle to at most one active stream per dispatch cycle).
  2. **Multi-Compartment Opt-In Only:** Multiple streams on one trip are allowed **only** when `compartment_mode = 'MULTI_COMPARTMENT_VERIFIED'` AND every assigned compartment in `vehicle_compartments` has `is_physically_separated_verified = true` (with `verified_by`, `verified_at`, and per-compartment `max_volume_liters` / `max_weight_kg`). Model each verified compartment as its own capacity slice.
  3. **Pre-Solve Eligibility Gate:** Validate vehicle availability, driver assignment, compartment verification, remaining capacity, and stream compatibility *before* invoking `ORS_VROOM` or `CACHED_2OPT`.
  4. **Shared Hard Post-Solve Rejection Validator (`validateRouteCompatibility()`):** Runs on **BOTH** `ORS_VROOM` and `CACHED_2OPT` outputs. **Hard-reject** (return error / HTTP `422`, **never** persist and **never** merely warn/flag!) any route that: (a) mixes incompatible streams on a single-compartment trip, (b) assigns a stream to an unverified compartment, (c) assigns an unsupported stream, or (d) exceeds vehicle or per-compartment weight/volume capacity.
- **Integer Scaling & Weight Fallback:**
  - Define exact integer scaling for VROOM `amount` / `capacity` arrays (so `0.42 kg` demo weights never round to `0`).
  - When a bin lacks a valid load-cell reading: `estimated_weight_kg = (fill_percent / 100) * capacity_liters * stream_default_density_kg_per_l`, flagged as estimated.
- **Polyline Caching Strategy (`specs/polyline-caching-strategy.md`):**
  - Prove total pre-cache requests fit comfortably under ORS `2,000 req/day` and `40 req/min` (include throttling schedule).
  - Specify lazy write-through caching on live `ORS_VROOM` calls and exact leg stitching during `CACHED_2OPT` (never claim straight-line fallback is exact road geometry!).
- **Test Fixtures (`specs/routing-test-fixtures.json` — ≥8 scenarios):**
  1. `0` bins triggered
  2. `1` bin triggered (`BIN-01` cardboard)
  3. All `18` bins triggered
  4. Demo mix (`10` triggered, `8` skipped from `docs/06`)
  5. **Incompatibility guard:** organic bin MUST NOT enter recycling van even if closer
  6. **Single-compartment multi-skill trap (HARD REJECT):** candidate route mixing `CARDBOARD` + `PLASTIC_METAL` on a `SINGLE_STREAM` vehicle carrying both skills → `validateRouteCompatibility()` MUST **reject**
  7. **Unverified compartment trap (HARD REJECT):** multi-stream route on vehicle with `is_physically_separated_verified = false` → MUST **reject**
  8. **Verified multi-compartment pass + per-compartment overflow reject:** 2-compartment verified vehicle passes when within each compartment's limit, rejects when one compartment exceeds its slice even if total truck space remains!

## 5. Constraints
- Continue straight into implementation (`TASK-005`/`TASK-006`) after writing these 3 specs — do **not** stop to wait for approvals.
- Do **not** use Haversine straight-line distance for routing or savings math.
- Match `docs/05` ROI formulas (`0.900 JOD/L` default diesel, `2.68 kg CO₂e/L`, vehicle-class fuel burn, separate `idle_pto_l_per_stop`).

## 6. Execution Guidance
Keep the post-solve validator spec language-agnostic and crystal clear (pure predicate rules returning `{ valid: boolean, violations: [...] }`) so Replit can run it identically on both solvers and test every rejection fixture directly.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. All three deliverables exist under `specs/` and align cleanly with `CLAUDE/TASK-001` `v1.0.0` (`vehicles.compartment_mode`, `vehicle_compartments`).
2. VROOM's native MCVRP/incompatibility limitation is explicitly addressed via pre-solve partitioning + shared `validateRouteCompatibility()` hard rejection (never flag-only).
3. Integer scaling prevents fractional demo weight truncation.
4. `specs/routing-test-fixtures.json` is valid JSON covering all 8 required scenarios including all 3 rejection traps.
5. Specs are aligned for direct implementation in `CLAUDE/TASK-006` during the same run.

### Graceful-Degradation Requirements
1. `specs/polyline-caching-strategy.md` proves offline `CACHED_2OPT` stitches real cached Amman road polylines within ORS free-tier quotas, and explicitly marks any uncached leg as `DEGRADED_GEOMETRY` rather than disguising straight lines as road routes.
2. Fallback solver enforces the **exact same** compatibility & rejection rules as `ORS_VROOM`.

### Optional Enhancements
1. Document a clean multi-trip depot-return extension post-hackathon if fleet capacity overflows exceed a single shift.

## 8. Testing and Verification
- Validate `specs/routing-test-fixtures.json` parses cleanly as JSON.
- Hand-trace Scenarios (4), (6), (7), and (8) through both the pre-solve gate and `validateRouteCompatibility()`.
- Verify ORS quota math (`20×20 = 400` elements vs. `3,500` limit; pre-cache Directions calls vs. `2,000/day`).

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-002`: `REVIEW`
2. **Exact files created, modified, or deleted:** `specs/routing-cvrp-fallback.md`, `specs/polyline-caching-strategy.md`, `specs/routing-test-fixtures.json`, `data/amman-sites.json`, `data/amman-road-cache.json`, `scripts/build-road-cache.mjs`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** All 11 fixtures pass, including the rejection traps. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 5 passed. Graceful 1 and 2 passed.
7. **Known limitations and unresolved issues:** The committed road cache comes from the public OSRM server over OpenStreetMap, not from ORS, because there is no ORS key. `scripts/precache-ors.ts` can replace it and has not been run.
8. **External dependencies and configuration required:** optional `ORS_API_KEY`
9. **Remaining work and recommended next task:** TASK-006

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

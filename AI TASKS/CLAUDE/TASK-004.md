# TASK-004 — 18-Container Amman Demo Dataset, Diurnal Fill Curves & ROI Sensitivity Audit

**Task ID:** `CLAUDE/TASK-004`  
**Owner:** Claude  
**Supporting Agent:** Antigravity  
**Priority:** MEDIUM  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` & `TASK-002` from the same run)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-001`, `CLAUDE/TASK-002` *(complete inline in the same run, no stop)*  
- **Integration:** OSM road-snapping check on Day 1 for `PLACEHOLDER_VERIFY_ON_OSM_DAY1` coordinates  
- **Deployment:** None  
**Expected Deliverables:** `specs/amman-demo-dataset.md`, `specs/roi-sensitivity-matrix.md`  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Produce a schema-compliant seed specification for the 18-container Amman demonstration network (`BIN-01` live hardware at KHBP/ZINC + `BIN-02..18` simulated), vehicles defaulting to **`compartment_mode = 'SINGLE_STREAM'`**, realistic diurnal fill-rate curves, and an honest best/base/worst Jordan ROI sensitivity matrix.

## 2. Background
Demo credibility collapses if simulated containers have nonsensical capacities, impossible fill rates, unsegregated vehicles, or cherry-picked savings assumptions. Aligning all seed records to `CLAUDE/TASK-001` and `TASK-002` makes Replit's seed script effortless and defensible under judge Q&A.

## 3. Scope
Create two artifacts under `specs/`:
1. **`specs/amman-demo-dataset.md`** — Complete seed spec for 18 containers, 2–3 vehicles (`SINGLE_STREAM` default; optional 1 `MULTI_COMPARTMENT_VERIFIED` illustrative example only if flagged with explicit verification metadata), depots, stream default densities, and diurnal fill curves.
2. **`specs/roi-sensitivity-matrix.md`** — Sensitivity table testing Jordan diesel (`0.70–1.05 JOD/L`), vehicle classes (`16` vs `70 L/100 km`), outdoor BOM (`38–68 JOD/unit`), and distance reduction (`15%–40%`).

## 4. Requirements
- Every column and enum matches `specs/database-schema.sql` (`v1.0.0`).
- Preserve `BIN-01` (`ZINC / KHBP`, `CARDBOARD`, `is_hardware_bound = true`) and the initial 10-triggered / 8-skipped story from `docs/06`.
- **No fabricated street coordinates:** Any unverified coordinate must be flagged `PLACEHOLDER_VERIFY_ON_OSM_DAY1`.
- Label simulated data as `SIMULATED` and ROI figures as `Modeled projection`.

## 5. Constraints
- Complete right after `TASK-002` in the same continuous run — do **not** stop or wait for external approval.
- Do **not** claim any named Amman mall, university, or municipality is a signed customer or partner.
- Preserve `docs/05` base diesel (`0.900 JOD/L`) and CO₂ factor (`2.68 kg CO₂e/L`).

## 6. Execution Guidance
Model realistic Amman schedules (university cafeteria lunch organic spikes 12:00–15:00; mall cardboard spikes evenings/weekends; business park quiet Friday–Saturday).

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Every container, vehicle, and compartment row validates against `CLAUDE/TASK-001` `CHECK` bounds and `CLAUDE/TASK-002` segregation rules.
2. Unverified coordinates carry `PLACEHOLDER_VERIFY_ON_OSM_DAY1`.
3. Every ROI sensitivity row computes cleanly with exact `docs/05` equations (zero arithmetic errors).

### Graceful-Degradation Requirements
1. Dataset supports demoing cleanly even with `BIN-01` offline (clearly showing `OFFLINE` on `BIN-01` while `BIN-02..18` remain demonstrably `SIMULATED`).

### Optional Enhancements
1. Include a Ramadan/Eid peak-surge multiplier profile clearly labeled as a scenario preset.

## 8. Testing and Verification
- Independently recompute each sensitivity matrix row with `docs/05` formulas.
- Confirm triggered demo bins satisfy vehicle `SINGLE_STREAM` / verified compartment capacities.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-004`: `REVIEW`
2. **Exact files created, modified, or deleted:** `specs/amman-demo-dataset.md`, `specs/roi-sensitivity-matrix.md`, `scripts/generate-specs.ts`, `server/db/seedData.ts`, `server/simulator/profiles.ts`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** All rows load under the database constraints. All 22 ROI rows were recalculated independently and match. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 3 passed. Graceful 1 passed. The Ramadan preset is documented only.
7. **Known limitations and unresolved issues:** All coordinates are `PLACEHOLDER_VERIFY_ON_OSM_DAY1`. The light van's worst case pays back only after 189 months. Do not pitch the best case as typical.
8. **External dependencies and configuration required:** none
9. **Remaining work and recommended next task:** Check all 18 pins on a map

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

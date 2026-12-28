# TASK-001 — Draft `v1.0.0` PostgreSQL DDL, OpenAPI 3.1, Security/CSRF/Cookie Auth & 10-State Spec

**Task ID:** `CLAUDE/TASK-001`  
**Owner:** Claude  
**Supporting Agent:** Antigravity  
**Priority:** CRITICAL  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` — **Self-locked upon completing `TASK-001` (proceed directly to `TASK-002`–`009` in the same run)**  
**Dependencies:**  
- **Development:** `docs/03-system-architecture-and-iot-protocol.md`, `docs/09-security-and-reliability.md`  
- **Integration:** None  
- **Deployment:** None  
**Expected Deliverables:** `specs/database-schema.sql`, `specs/openapi-v1.yaml`, `specs/telemetry-state-machine.md`  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Produce WAFFIRHA's **canonical `v1.0.0` integration contract**—executable PostgreSQL DDL, OpenAPI 3.1 YAML, **same-origin `HttpOnly` cookie SSE authentication spec**, **`vehicle_compartments` segregation schema**, and a 10-state hysteresis/debounce state machine—so downstream Claude specs and implementation tasks (`CLAUDE/TASK-005`–`008` and `REPLIT/TASK-002`–`003`) share one locked source of truth with zero schema or auth drift.

## 2. Background
Native browser `EventSource` cannot send arbitrary `Authorization: Bearer` headers, and long-lived tokens/secrets must **never** appear in URL query parameters. Additionally, VROOM `skills` alone cannot guarantee physical waste segregation on a multi-skill vehicle. Locking `sessions`, `vehicle_compartments`, `openapi-v1.yaml`, and hysteresis math first prevents conflicts across every downstream task.

## 3. Scope
Create three specification artifacts under `specs/`:
1. **`specs/database-schema.sql`** — Executable PostgreSQL 15+ DDL covering all entities, enums, `sessions`, `vehicle_compartments`, audit logs, indexes, `CHECK` constraints, and route caches.
2. **`specs/openapi-v1.yaml`** — Complete OpenAPI 3.1 (`v1.0.0`) contract including cookie-based session auth, SSE stream contract, REST mutations, and error schemas.
3. **`specs/telemetry-state-machine.md`** — Formal 10-state transition table, hysteresis/debounce thresholds, route-recalc cooldown, and ≥10 JSON test vectors.

## 4. Requirements
- **PostgreSQL DDL (`specs/database-schema.sql`):**
  - Enums: `waste_stream` (`ORGANIC`, `CARDBOARD`, `PLASTIC_METAL`, `GENERAL`), `data_source` (`HARDWARE_LIVE`, `SIMULATED`, `REPLAY_FALLBACK`), `condition_state` (10 states from `docs/03` §3B), `compartment_mode` (`SINGLE_STREAM`, `MULTI_COMPARTMENT_VERIFIED`), `pickup_exception` (`BLOCKED_ACCESS`, `OVERWEIGHT`, `CONTAMINATED_STREAM`, `BIN_MISSING`), `solver_source` (`ORS_VROOM`, `CACHED_2OPT`), `user_role` (`VIEWER`, `DRIVER`, `ADMIN`).
  - Core tables: `containers`, `waste_stream_audit_log`, `devices` (dual-key rotation: `active_key_hash`, `previous_key_hash`, `previous_key_expires_at`), `telemetry_readings` (indexed `(container_id, received_at DESC)`), `vehicles` (incl. `compartment_mode DEFAULT 'SINGLE_STREAM'`), **`vehicle_compartments`** (`compartment_id`, `vehicle_id`, `assigned_waste_stream`, `max_volume_liters`, `max_weight_kg`, `is_physically_separated_verified`, `verified_by`, `verified_at`), **`sessions`** (`session_id`, `role`, `actor_id`, `expires_at`, `revoked_at`, `created_at`), `routes`, `route_stops`, `unload_events`, `alerts`, `road_matrix_cache`, and `route_polylines`.
  - Enforce `CHECK` constraints (`fill_percent BETWEEN 0 AND 100`, `empty_mm > full_mm`, `capacity_liters > 0`, verified compartment metadata required when `is_physically_separated_verified = true`).
- **Security Hardening Spec (Authentication, API, CSRF, SSE & Data Protection):**
  - **Authentication:** Hash PINs/passwords with **`Argon2id` or `scrypt`/`bcrypt`** (never plain SHA-256 for user PINs). Add **login rate limiting** (5 failed attempts / IP / 15 min → `429`). Generate **≥256-bit CSPRNG opaque `session_id`**, store **hashed** (`session_token_hash`) in `sessions`. **Session rotation & fixation prevention:** always revoke any prior session cookie and issue a brand-new `session_id` on login. Cookie attributes: **`HttpOnly; Secure; SameSite=Lax`** (`waffirha_session`). Explicit expiry + immediate logout revocation.
  - **API Security:** Auth + RBAC + **facility/organization ownership checks** (`organization_id`/`facility_id` scoping + driver assigned-vehicle check). Strict schema validation + **request body size limits** (`16 KB` on `/api/v1/telemetry`, `100 KB` on standard JSON endpoints). Device auth via `X-Device-Key` (dual-key rotation) + `seq` replay protection + rate limiting.
  - **CSRF & SSE:** Explicit **CSRF protection** on all cookie-authenticated state-changing requests (`Origin`/`Referer` strict same-origin verification **plus** required `X-Requested-With: Waffirha` custom header). SSE `GET /api/v1/events` enforces connection auth, **per-IP concurrent connection cap** (max 10), `res.on('close')` cleanup, 60 s heartbeat expiry/revocation check, zero tokens in query URLs, and safe reconnect.
  - **Data Protection:** Zero secrets in Git; minimal personal data (no real personal driver phones, family/home addresses, or national IDs); document DB backup & recovery procedure.
- **Canonical SSE Authentication Spec (in `specs/openapi-v1.yaml`):**
  - **Selected Approach (Locked by Antigravity):** Same-origin **`HttpOnly; Secure; SameSite=Lax` cookie (`waffirha_session`)** backed by PostgreSQL `sessions` table.
  - Endpoints: `POST /api/v1/auth/session` (validates `DRIVER` or `ADMIN` PIN/token, creates session row, sets cookie), `POST /api/v1/auth/logout` (sets `revoked_at = NOW()`, clears cookie), `GET /api/v1/auth/me` (returns role/expiry).
  - **Forbidden:** Long-lived tokens or permanent secrets in URL query parameters (`?token=...`).
  - **Native `EventSource('/api/v1/events')` behavior:** Sends cookie automatically on connect and browser auto-reconnect. Unauthenticated `VIEWER` connections receive **non-sensitive public operational telemetry only** (rate-limited per IP/connection cap; zero admin events/PII). Authenticated `DRIVER`/`ADMIN` cookies receive role-appropriate events.
  - **Expiration & Revocation:** Server checks `expires_at` & `revoked_at` on SSE open, every **60 s heartbeat**, and on every protected REST mutation—sending an `auth_expired` event and closing revoked/expired streams cleanly.
  - Physical `ESP32` authenticates exclusively via **`X-Device-Key` header** on `POST /api/v1/telemetry` (never cookies).
- **All Core OpenAPI 3.1 Endpoints:**
  - `POST /api/v1/telemetry`, `GET /api/v1/events` (SSE), `GET /api/v1/snapshot`, `GET /api/v1/containers`, `GET/PATCH /api/v1/containers/{id}`, `POST /api/v1/routes/optimize`, `GET /api/v1/routes/comparison`, `POST /api/v1/driver/stops/{id}/confirm`, `POST /api/v1/driver/stops/{id}/exception`, `POST /api/v1/driver/vehicles/{id}/unload`, `POST /api/v1/admin/calibration/{containerId}`, `POST /api/v1/admin/tare/{containerId}`, `POST /api/v1/admin/replay-mode`, plus auth endpoints above. Include exact `400`, `401`, `403`, `422`, `429` error schemas.
- **10-State Hysteresis Spec (`specs/telemetry-state-machine.md`):**
  - Transition table, enter/exit hysteresis (e.g., enter `HIGH_FILL` ≥75%, exit ≤68%; `N=3` consecutive readings for `POSSIBLE_OVERFLOW`; ≥15 s route-recalc cooldown), clean-reboot `seq` reset (`uptime_s < last_uptime_s`), and ≥10 JSON test vectors (explicitly proving high-fill/low-weight cardboard = `HIGH_FILL`, NOT a sensor fault!).

## 5. Constraints
- Note: In **1-Day Full-Build Mode**, proceed straight into implementing `TASK-002`–`TASK-009` immediately after writing these 3 spec files — do **not** stop here.
- Sensors **never** identify waste materials—streams live on `containers` with audited changes.
- Compatible with **Replit Managed PostgreSQL** (no unsupported exotic extensions like PostGIS).
- Preserve all locked architectural decisions in `AI TASKS/README.md` §6.

## 6. Execution Guidance
Use consistent `snake_case` across SQL and JSON payloads for zero translation drift with ESP32 telemetry. Document clearly how `sessions` rows expire/purge safely without requiring extra infrastructure (e.g., lazy check + lightweight cleanup on login).

## 7. Acceptance Criteria

### Must-Pass Requirements
1. All three deliverable files exist under `specs/` with matching enums, columns, endpoints, and `contract_version: "1.0.0"`.
2. `sessions` table, cookie auth (`HttpOnly; Secure; SameSite=Lax`), expiry/revocation rules, public `VIEWER` SSE scoping, and zero query-param tokens are fully specified.
3. `vehicles.compartment_mode` (`SINGLE_STREAM` default) and `vehicle_compartments` (`is_physically_separated_verified`) are modeled with `CHECK` constraints.
4. `specs/telemetry-state-machine.md` includes hysteresis thresholds, reboot-safe `seq` logic, and ≥10 hand-traceable JSON test vectors (including cardboard high-fill/low-weight ≠ fault).
5. All 3 specs are consistent and ready for immediate downstream implementation in the same run.

### Graceful-Degradation Requirements
1. SSE spec explicitly defines `auth_expired` close handling, browser `EventSource` auto-reconnect, and 5 s `GET /api/v1/snapshot` polling fallback semantics.
2. OpenAPI specifies explicit `422` rejection response for incompatible waste-stream routes and `503`/`200 (solver_source: CACHED_2OPT)` behavior when ORS is unreachable.

### Optional Enhancements
1. Include a Mermaid state diagram visualizing the 10-state transitions inside `specs/telemetry-state-machine.md`.

## 8. Testing and Verification
- Validate YAML syntax and confirm every `$ref` resolves cleanly in `specs/openapi-v1.yaml`.
- Verify PostgreSQL DDL consistency manually (or via dry-run parser if already present locally — do not install Postgres).
- Hand-trace all ≥10 state-machine test vectors against the transition rules and confirm zero ambiguous transitions.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-001`: `REVIEW`
2. **Exact files created, modified, or deleted:** `specs/database-schema.sql`, `specs/openapi-v1.yaml`, `specs/telemetry-state-machine.md`, `shared/contract.ts`, `tests/specs.test.ts`, `tests/state-machine.test.ts`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** All `$ref`s resolve. Database enums, OpenAPI and TypeScript match. Documented and served endpoints match exactly. All 20 state vectors pass. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 5 passed. Graceful 1 and 2 passed.
7. **Known limitations and unresolved issues:** `v1.0.0` is self-locked under the single-run override. Antigravity has not reviewed it.
8. **External dependencies and configuration required:** none
9. **Remaining work and recommended next task:** Antigravity contract review

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

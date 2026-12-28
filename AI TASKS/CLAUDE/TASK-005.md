# TASK-005 — Core Backend, PG 15+ Migrations, Security/CSRF/Cookie Auth, Telemetry & Simulator

**Task ID:** `CLAUDE/TASK-005`  
**Owner:** Claude *(Primary Builder)*  
**Supporting Agent:** Replit *(Integration/Cloud PostgreSQL & Secrets)*  
**Priority:** CRITICAL  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` from the same run — do not wait for external approval)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-001` *(same run — do **NOT** wait on Day 1 gate, Antigravity approval, or `REPLIT/TASK-001`!)*  
- **Integration:** `REPLIT/TASK-001` (`COMPLETED` — Replit Managed PostgreSQL & Secrets)  
- **Deployment:** `REPLIT/TASK-002` (`Reserved VM`)  
**Expected Deliverables:** Full backend scaffold, declarative PG 15+ migrations, hardened security/CSRF/cookie auth, idempotent 18-bin seed script, `POST /api/v1/telemetry`, 10-state hysteresis engine, staleness watchdog, `SIMULATED` fleet engine, backup/recovery note, and automated API test suite  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Implement WAFFIRHA's production-ready backend and PostgreSQL layer on branch `claude/task-005-core-backend` implementing the approved **`v1.0.0` contract** from `CLAUDE/TASK-001` exactly (migrated from Replit V1 ownership under Workflow V2 so Claude writes and tests the core engineering directly).

## 2. Background
Every dashboard view, routing solve, driver pickup action, and physical ESP32 packet depends on this backend. Putting Claude on direct multi-file coding with automated terminal tests cuts rework and preserves Replit credits for hosting, preview, UI polish, and deployment.

## 3. Scope
- TypeScript full-stack backend scaffold (Express/Fastify + Drizzle ORM recommended per `docs/03`; confirm Day 1).
- Declarative PostgreSQL migrations matching `specs/database-schema.sql` (`sessions`, `vehicle_compartments`, `waste_stream_audit_log`, `road_matrix_cache`, `route_polylines`, all enums & `CHECK` constraints).
- Idempotent seed loader for 18 Amman containers (`BIN-01` hardware-bound, `BIN-02..18` simulated) and `SINGLE_STREAM` default vehicles.
- **Canonical Security, Cookie Auth & CSRF:**
  - `Argon2id`/`scrypt`/`bcrypt` PIN hashing (never plain SHA-256); login rate limit (5 failed attempts / IP / 15 min → `429`).
  - ≥256-bit CSPRNG opaque `session_id` stored **hashed** in `sessions`; **session rotation on login** (anti-fixation: revoke prior cookie, issue new ID).
  - `POST /api/v1/auth/session` (`HttpOnly; Secure; SameSite=Lax` cookie `waffirha_session`), `POST /api/v1/auth/logout` (`revoked_at = NOW()`, clear cookie), `GET /api/v1/auth/me`.
  - **CSRF middleware** on all cookie-authenticated state-changing requests (`Origin`/`Referer` same-origin check + required `X-Requested-With: Waffirha` header).
  - **Facility/org & driver ownership checks**, **body size limits** (`16 KB` telemetry, `100 KB` standard JSON), and SSE per-IP cap (max 10) + `res.on('close')` cleanup.
- **Local ↔ Replit PostgreSQL Parity:** Use standard PostgreSQL 15+ SQL and identical declarative migrations reading `DATABASE_URL` from env (zero Replit-only SQL assumptions); mandatory integration run on Replit Managed PostgreSQL in `REPLIT/TASK-002` before final acceptance.
- `POST /api/v1/telemetry` (`X-Device-Key` salted SHA-256 + dual-key rotation, `seq` replay check w/ clean-reboot detection, `1 req / 2 s` rate limit, server-side `fill_percent` & `data_source`).
- `GET /api/v1/snapshot`, `GET /api/v1/containers`, `PATCH /api/v1/containers/:id` (audited stream updates), `GET /api/v1/events` (SSE endpoint with 60 s expiry/revocation check, public `VIEWER` scoping).
- In-process 10-state hysteresis engine, staleness watchdog (`31–90 s → DELAYED`, `>90 s → OFFLINE`, `>5 min → SUSPECTED_DEVICE_FAILURE`), and pausable `SIMULATED` fleet engine (never writes to `is_hardware_bound = true`).
- Placeholder-only `.env.example` documenting every secret needed by Replit.

## 4. Requirements
- Strict parity with `specs/openapi-v1.yaml` and `specs/database-schema.sql` (`v1.0.0`).
- Zero tokens/permanent secrets in URL query parameters or logs.
- Exact error schemas: `400`, `401`, `403`, `422`, `429`.
- Clean modular code (`auth/`, `telemetry/`, `stateMachine/`, `simulator/`, `db/`).
- Automated integration test suite verifying every vector from `specs/telemetry-state-machine.md`.

## 5. Constraints
- Proceed directly after `TASK-001`–`004` in the same continuous run (single branch e.g. `claude/full-build-v1` or `claude/task-005-core-backend`). Never force-push `main` or overwrite Replit uncommitted files.
- Never silently weaken `v1.0.0` security or segregation rules; document any contract tweak directly in `specs/`.
- Never classify high-fill/low-weight cardboard as a sensor fault.

## 6. Execution Guidance
Keep database connection pooling compatible with Replit Managed PostgreSQL (auto-suspends 5 min after idle). Provide a single `SIMULATOR_ENABLED` env flag so overnight compute hours stay low.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Migrations run cleanly from an empty DB; re-running seed produces zero duplicates.
2. `POST /api/v1/auth/session` sets `HttpOnly; Secure; SameSite=Lax` cookie; `logout` revokes it immediately (`401` on next protected call).
3. `POST /api/v1/telemetry` passes auth, replay, clean-reboot `seq` reset, rate-limit, physical bounds, and server-side `fill_percent` / `data_source` tests.
4. Simulator updates `BIN-02..18` only and demonstrably never writes to `BIN-01`.
5. All ≥10 state-machine vectors pass; SSE endpoint enforces public `VIEWER` scoping and 60 s expiry/revocation check.

### Graceful-Degradation Requirements
1. Staleness watchdog cleanly flips `BIN-01` to `DELAYED` (>30 s) and `OFFLINE` (>90 s) when telemetry stops while keeping simulated fleet running honestly.
2. Server restart recovers authoritative state cleanly from PostgreSQL without data loss.

### Optional Enhancements
1. Scheduled lazy cleanup purging expired/revoked `sessions` older than 7 days.

## 8. Testing and Verification
- Run automated API/integration tests covering `200/400/401/403/422/429`, cookie issuance/revocation, SSE scoping, replay rejection, reboot reset, cardboard vector, and staleness timeout.
- Confirm clean build and paste actual executed test outputs in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-005`: `REVIEW`
2. **Exact files created, modified, or deleted:** `server/` (except `server/routing/`), `.env.example`, `package.json`, `scripts/migrate.ts`, `scripts/generate-secrets.mjs`, `scripts/dev.mjs`, `tests/auth.test.ts`, `tests/telemetry.test.ts`, `tests/events.test.ts`, `tests/secrets.test.ts`, `tests/dev-proxy.test.ts`, `scripts/check-dev.mjs`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** Covers cookies, rotation, revocation, expiry, login limits (also in parallel), CSRF, roles, a second organization, replay, reboot, rate limits, staleness, seeding twice and a restart on the same data. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 5 passed. Graceful 1 and 2 passed. Optional 1 passed.
7. **Known limitations and unresolved issues:** Deviations: plain SQL migrations with `pg` instead of the recommended Drizzle, so the schema file is exactly what runs. One extra variable, `DEVICE_BIN01_KEY_HASH`. Rate limits are kept in memory, so run one instance. Migrations and seed ran on Replit's development PostgreSQL, not yet on a production one.
8. **External dependencies and configuration required:** the secrets in `docs/10`
9. **Remaining work and recommended next task:** REPLIT/TASK-002 on a published app

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

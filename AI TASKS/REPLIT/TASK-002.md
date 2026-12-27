# TASK-002 — `Reserved VM` Publishing, Dev→Prod DB Migration & Live SSE/HTTPS Integration Test

**Task ID:** `REPLIT/TASK-002`  
**Owner:** Replit  
**Supporting Agent:** Claude *(Complex Backend/Bug Fixes if Needed)*  
**Priority:** CRITICAL  
**Status:** BLOCKED  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` — **DRAFT (uses approved contract version)**  
**Dependencies:**  
- **Development:** `REPLIT/TASK-001` (`COMPLETED`) + `CLAUDE/TASK-005` (`COMPLETED`) + `CLAUDE/TASK-008` (`COMPLETED`)  
- **Integration:** Deployment Secrets configured separately from Dev Secrets; local↔Replit PG 15+ migration parity check  
- **Deployment:** `Reserved VM` (`0.5 vCPU / 2 GiB`) live publish  
**Expected Deliverables:** Live published Replit **`Reserved VM`** URL (`https://<app>.replit.app`), verified Production DB migrations & seed, configured Deployment Secrets, and verified end-to-end HTTPS/Cookie/CSRF/SSE integration report  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Pull Claude's approved backend and frontend (`main`) into Replit, publish on an always-on **`Reserved VM`**, verify declarative Dev→Prod PostgreSQL migrations and Deployment Secrets, and run real cloud **HTTPS + `HttpOnly` cookie + `EventSource` SSE + `POST /api/v1/telemetry` integration tests**.

## 2. Background
Running cleanly on a developer laptop does not guarantee working on Replit Production (where Agent cannot edit Prod DB directly, `Secure` cookies require TLS/trust-proxy awareness, and `Autoscale` sleeps break ESP32 HTTPS requests).

## 3. Scope
- Pull approved `main` into Replit via **Tools → Git**.
- Configure **Deployment Secrets** separately from Dev Secrets (double-check after choosing `Reserved VM`).
- Publish on **`Reserved VM` (`0.5 vCPU / 2 GiB`, ~$15/mo)** — never `Autoscale`.
- Confirm declarative PostgreSQL migrations + idempotent 18-bin seed ran cleanly in Production DB.
- Execute live integration checks against the real `https://<app>.replit.app` URL:
  - `POST /api/v1/telemetry` with valid/invalid `X-Device-Key` (external `curl` + physical ESP32 once `CLAUDE/TASK-007` is ready!).
  - Browser DevTools check confirming `waffirha_session` is **`HttpOnly; Secure; SameSite=Lax`** behind Replit's proxy and sent on `EventSource('/api/v1/events')` connect/reconnect.
  - **Security Checks on Live Prod:** Confirm **CSRF enforcement** (`Origin` + `X-Requested-With: Waffirha` rejects cross-origin/headerless cookie mutations with `403`), **login rate limit** returns `429` after 5 bad attempts, **session rotation** issues a fresh `HttpOnly` cookie on login, and SSE closes/cleans up connections cleanly on disconnect/logout.
  - **Concurrent multi-viewer SSE check** (at least 5 browser tabs/phones viewing live updates).
  - Confirm `SIMULATED` ticks never touch `BIN-01` and `ORS` fallback switches cleanly when key is blank/blocked.

## 4. Requirements
- Zero global Replit Password Protection blocking `/api/v1/telemetry`.
- Zero secrets printed in logs or committed to Git.
- Any environment-specific fix goes on branch `replit/task-002-env-integration` — report complex backend bugs back to Claude (`CLAUDE/TASK-005`/`006`).

## 5. Constraints
- **DO NOT START** while `BLOCKED`.
- Never silently rewrite Claude's approved architecture, API schemas, or `validateRouteCompatibility()`.
- Never claim physical ESP32 testing succeeded if only `curl` was used!

## 6. Execution Guidance
Keep Replit logs open during the first live ESP32 soak test (30 min) and verify response latencies stay under 300–500 ms with zero cold starts.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Published `Reserved VM` URL serves Dashboard (`/`), Driver PWA (`/driver`), and `POST /api/v1/telemetry` publicly over valid HTTPS.
2. Prod DB contains all migrated tables, enums, and seeded 18 Amman containers (zero duplicate rows).
3. `waffirha_session` cookie sets `HttpOnly; Secure; SameSite=Lax` in real browser DevTools and works across `EventSource` connect & reconnect.
4. External `curl` POST to `BIN-01` updates live browser tabs via SSE in <3 s.

### Graceful-Degradation Requirements
1. Stopping `BIN-01` telemetry transitions badge `ONLINE` → `DELAYED` → `OFFLINE` in live Prod.
2. Restarting the `Reserved VM` preserves all authoritative PostgreSQL state cleanly.

### Optional Enhancements
1. Map custom domain with automatic Replit Let's Encrypt TLS (only if available; default `.replit.app` is fully sufficient).

## 8. Testing and Verification
- Run live `curl` checks against `https://<app>.replit.app`, browser DevTools cookie/SSE check, restart persistence test, and mobile phone load check.
- Clearly distinguish `curl`/simulated tests from real physical ESP32 tests in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim deployment/hardware succeeded without verification.)*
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

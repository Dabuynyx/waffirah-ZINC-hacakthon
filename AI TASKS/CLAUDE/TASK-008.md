# TASK-008 — Frontend Core: Manager Live Dashboard, Map, SSE Client & Driver PWA (`/driver`)

**Task ID:** `CLAUDE/TASK-008`  
**Owner:** Claude *(Primary Builder)*  
**Supporting Agent:** Replit *(Live Preview, Visual/Mobile Polish & Independent UX Review)*  
**Priority:** CRITICAL  
**Status:** REVIEW  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` *(use `CLAUDE/TASK-001` from the same run)*  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-005` + `CLAUDE/TASK-006` *(same run — do **NOT** wait for external approval or Replit preview)*  
- **Integration:** `CLAUDE/TASK-006` (`COMPLETED`) + `REPLIT/TASK-002` (`Reserved VM` live preview)  
- **Deployment:** `REPLIT/TASK-003` (`COMPLETED` UI polish)  
**Expected Deliverables:** Functional React/Vite/Tailwind frontend covering Manager Dashboard, Leaflet Amman map, cookie-auth `EventSource` SSE client + 5 s poll fallback, CSRF header on all mutations, Fixed-vs-Optimized route/ROI views, Admin panel, and `/driver` Mobile PWA core workflows  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Implement the complete **functional frontend core** for both the **Manager Live Operations Dashboard** and the **one-handed Driver Mobile PWA (`/driver`)** on branch `claude/task-008-frontend-core`, ready for Replit to host, preview, visually refine, and mobile-polish (`REPLIT/TASK-002` & `TASK-003`).

## 2. Background
Consolidating core UI logic, state management, SSE cookie auth, Leaflet GeoJSON overlays, and `/driver` RBAC workflows in Claude avoids splitting interconnected TypeScript API types across two agents while letting Replit shine at live preview and visual polish.

## 3. Scope
- **Manager Live Dashboard (`/`):**
  - Native `EventSource('/api/v1/events')` (same-origin `HttpOnly` cookie `waffirha_session`, zero `?token=` query params!) + automatic **5 s `GET /api/v1/snapshot` polling fallback** + `auth_expired` prompt. Include **`X-Requested-With: Waffirha`** CSRF header on all cookie-authenticated state-changing `fetch` calls.
  - **Leaflet + OSM / CARTO** Amman map with waste-stream filters, status filters, and degraded local grid fallback when map tiles fail.
  - Unmissable provenance badges (`LIVE HARDWARE` green pulsing + RSSI + age, `SIMULATED` blue, `REPLAY DEMO` amber banner, `DELAYED` amber, `OFFLINE` red).
  - Container detail drawer (fill %, weight kg, confidence, update age, explicit *"facility-configured stream"* note) + 10-state alert feed.
  - Route comparison & ROI overlay hooks (`Fixed Baseline` dashed grey vs. `Optimized` solid per stream, `solver_source` badge, editable diesel price `0.900 JOD/L`, *"Modeled Estimate"* disclaimer).
  - `ADMIN`-cookie-protected calibration/tare/replay/simulator panel.
- **Driver Mobile PWA (`/driver`):**
  - Cookie login/logout (`POST /api/v1/auth/session`, `logout`), zero tokens in `localStorage`.
  - Vehicle selector + capacity bars (`kg`/`L` + compartment slice when `MULTI_COMPARTMENT_VERIFIED`).
  - Ordered stop checklist (≥48 px tap targets, EN/AR labels), Google Maps / Waze deep links, **Confirm Pickup**, **Missed Pickup** exceptions, **Log Unload at Depot**.
  - `manifest.json` + icon referencing `docs/images/logo.svg`.

## 4. Requirements
- Responsive down to **`375×812`** with zero horizontal overflow.
- Strict TypeScript types aligned with `CLAUDE/TASK-001` `v1.0.0` OpenAPI contract.
- Zero continuous background driver GPS tracking; anonymized driver IDs only.
- Never silently freeze a disconnected `BIN-01` as live green; never overwrite `BIN-01` hardware reading on driver pickup confirm.

## 5. Constraints
- Proceed directly after `TASK-005`/`006` in the same continuous run (single branch e.g. `claude/full-build-v1` or `claude/task-008-frontend-core`).
- Keep backend API contracts and cookie SSE auth consistent with `specs/openapi-v1.yaml`.
- Keep styling clean and modular so Replit (`REPLIT/TASK-003`) can iterate visually without rewriting data hooks.

## 6. Execution Guidance
Separate data/API hooks (`hooks/useTelemetryStream.ts`, `hooks/useRoutes.ts`, `hooks/useAuth.ts`) from presentational components so Replit visual polish touches presentation only.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Type-checks and production-builds cleanly with zero errors.
2. Native `EventSource('/api/v1/events')` sends zero `?token=` query params and stores zero auth tokens in `localStorage`.
3. Provenance badges clearly distinguish `LIVE HARDWARE`, `SIMULATED`, `REPLAY DEMO`, `DELAYED`, and `OFFLINE`.
4. `/driver` workflows (login, Google Maps deep link, Confirm/Missed Pickup, Depot Unload) call the exact `v1.0.0` endpoints and respect RBAC (`401`/`403` handled cleanly).
5. `375×812` mobile viewport has zero horizontal overflow.

### Graceful-Degradation Requirements
1. Blocking `/api/v1/events` triggers automatic 5 s polling fallback cleanly.
2. Blocking external map tiles renders a usable fallback coordinate list / local grid instead of a blank screen.
3. Mid-shift `auth_expired` event prompts clean re-login without losing visible error context.

### Optional Enhancements
1. Bilingual EN/AR switcher toggle across manager dashboard headings (polished further by Replit in `REPLIT/TASK-003`).

## 8. Testing and Verification
- Run frontend type-check, build, and automated component/hook tests (e.g., SSE fallback + provenance badge logic).
- Confirm clean build and paste actual executed outputs in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*
1. **Task ID and final status:** `CLAUDE/TASK-008`: `REVIEW`
2. **Exact files created, modified, or deleted:** `client/`, `vite.config.ts`, `tests/client.test.tsx`
3. **GitHub branch and commit hash:** `claude/full-build-v1`, code at `8be3ae0`
4. **Specification or contract version used:** `v1.0.0`
5. **Tests executed and their actual results:** Checked by hand in a browser on the production build: dashboard at 1280x800, and dashboard and driver app at 375x812 with no sideways scrolling. Driver login, confirm and unload, Arabic, savings, the replay banner, and BIN-01 going LIVE, DELAYED, then OFFLINE (packets sent with `curl`, not a device). The 5-second fallback, session expiry and missed pickup are covered by automated tests. `npm run typecheck`: 0 errors. `npm test`: 158 of 158 passed in 14 files, against a real temporary PostgreSQL. The first 156 also passed in a Replit workspace against its PostgreSQL 16.10.
6. **Acceptance criteria passed and failed (Must-Pass / Graceful-Degradation / Optional):** Must-Pass 1 to 5 passed. Graceful 1 and 3 passed in automated tests. Graceful 2 passed in a browser: with map images blocked, pins and roads stay, and the images return afterwards. Optional 1 passed.
7. **Known limitations and unresolved issues:** CARTO tiles now show an "API KEY REQUIRED" watermark, so the map uses OpenStreetMap tiles, which are for light use only. The driver app can be added to a home screen but does not work offline. Not tested on a real phone, and the Arabic has not been reviewed by a native speaker.
8. **External dependencies and configuration required:** none
9. **Remaining work and recommended next task:** REPLIT/TASK-003 and `docs/08` user tests

## 10. Final Review
*(Reserved for Antigravity — do not edit.)*

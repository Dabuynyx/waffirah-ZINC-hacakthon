# TASK-001 — Replit Environment Bootstrap, Managed PostgreSQL, Secrets & GitHub Sync

**Task ID:** `REPLIT/TASK-001`  
**Owner:** Replit  
**Supporting Agent:** Antigravity *(Approval & Secrets Checklist Check)*  
**Priority:** CRITICAL  
**Status:** BLOCKED  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` — **DRAFT (pending `CLAUDE/TASK-001` approval for final `.env.example` keys)**  
**Dependencies:**  
- **Development:** Hackathon Day 1 *(runs **in parallel** with `CLAUDE/TASK-005` — does NOT block Claude's local dev!)*  
- **Integration:** Approved `v1.0.0` (`CLAUDE/TASK-001`) + Manual GitHub OAuth in Replit **Tools → Git**  
- **Deployment:** Replit Core `Reserved VM` credits confirmed  
**Expected Deliverables:** Linked GitHub-synced Replit workspace, provisioned Managed PostgreSQL (Dev DB), configured Dev Secrets, verified runtime environment ready for Claude's `TASK-005` integration  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Prepare the **Replit cloud development environment** on Hackathon Day 1—linking the canonical GitHub repository `Dabuynyx/waffirha`, provisioning Managed PostgreSQL, configuring Dev Secrets, and verifying runtime/port setup—so Claude's backend and frontend (`CLAUDE/TASK-005`–`008`) integrate smoothly with zero environment surprises.

## 2. Background
Under Workflow V2, Replit serves as our cloud runtime, database host, preview server, and deployment platform. Bootstrapping the environment cleanly on Day 1 prevents wasting Days 5–6 chasing missing env vars, port mismatches, or unlinked Git remotes.

## 3. Scope
- Create/open the Replit project and link **Tools → Git** to `https://github.com/Dabuynyx/waffirha` (OAuth authorization performed manually by user).
- Provision **Replit Managed PostgreSQL** (Dev DB) and verify `DATABASE_URL` connectivity.
- Populate **Dev Secrets** from `.env.example` checklist (`DATABASE_URL`, `ORS_API_KEY`, `DEVICE_KEY_SALT`, `ADMIN_PIN_HASH`, `DRIVER_PIN_HASH`, `SESSION_SECRET`, `SIMULATOR_ENABLED`).
- Confirm Node.js / runtime version and Replit Core plan credits cover a **`Reserved VM` (`0.5 vCPU / 2 GiB`, ~$15/mo)**.
- Document the workspace URL & GitHub sync state in handover without modifying Claude's specs.

## 4. Requirements
- Maintain a placeholder-only `.env.example` checklist if any env key name needs alignment (never commit real secret values!).
- Document any Replit-specific constraints (e.g., port binding on `0.0.0.0:${PORT}`, trust-proxy settings for `Secure` cookies behind Replit's TLS proxy).
- Never enable global Replit "Password Protected" mode on the app (it blocks physical `ESP32` POSTs!).

## 5. Constraints
- **DO NOT START** while `BLOCKED` (**no Replit app provisioning/code before Hackathon Day 1**).
- Do **not** alter `CLAUDE/TASK-001` schemas or API contracts.
- Never claim OAuth/GitHub sync or Secrets are configured until verified in the live Replit pane.

## 6. Execution Guidance
Keep this task strictly focused on infrastructure & environment readiness—do not ask Replit Agent to scaffold application features that belong to `CLAUDE/TASK-005`–`008`.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Replit workspace cleanly linked to `Dabuynyx/waffirha` via **Tools → Git** with working pull/status check.
2. Managed PostgreSQL Dev DB provisioned and reachable via `DATABASE_URL`.
3. Every required Dev Secret configured (names verified against `.env.example`, zero values printed/committed).
4. `Reserved VM` plan/credits confirmed available for integration and demo days.

### Graceful-Degradation Requirements
1. Written checklist documenting every Deployment Secret name in case switching `Autoscale` → `Reserved VM` clears Deployment Secrets (`docs/01`).

### Optional Enhancements
1. Verify optional Claude–Replit MCP connector (`https://mcp.replit.com/server/mcp`) responds to `ask_question`.

## 8. Testing and Verification
- Run a quick non-destructive DB connection ping & Git status check inside Replit Shell.
- Verify no real secrets appear in `git status` / `git diff`.
- Record actual results in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim deployment/hardware was tested without verification.)*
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

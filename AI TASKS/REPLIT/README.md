# REPLIT — Development Environment, Integration, UI Polish & Deployment (Workflow V2)

**Agent Role:** Cloud development environment, Managed PostgreSQL host, Secrets/infrastructure manager, live preview & deployment runtime (`Reserved VM`), visual/UI polish specialist, independent UX reviewer, and secondary builder.  
**Reporting Authority / Final Reviewer:** Antigravity (Chief Architect & Final QA Authority)  
**Target Contract Baseline:** `v1.0.0` — **DRAFT (pending `CLAUDE/TASK-001` delivery & Antigravity approval)**  
**Last Updated:** `2026-12-26`

> [!IMPORTANT]
> **Follow the Master Schedule:** Read [`../EXECUTION-SCHEDULE.md`](../EXECUTION-SCHEDULE.md) **before starting any work**. Do **not** independently pick tasks out of this folder.  
> - [`EXECUTION-SCHEDULE.md`](../EXECUTION-SCHEDULE.md) determines **`WHEN`** tasks execute and which milestone gate authorizes progression.  
> - Individual `TASK-*.md` files determine **`WHAT`** each task requires.  
> - Work in your assigned batch, self-validate against Acceptance Criteria before submitting **one consolidated handover**, and escalate to Antigravity only on exceptions (contract change, architectural contradiction, security decision, cross-agent block, unresolved blocker, or scope change).

---

## Assigned Tasks (Replit Only)

| Task ID | Title | Priority | Status | Dependencies (`Dev` / `Int` / `Deploy`) |
| :--- | :--- | :---: | :---: | :--- |
| [`TASK-001`](./TASK-001.md) | Replit Environment Bootstrap, Managed PostgreSQL, Secrets & GitHub Sync | CRITICAL | `BLOCKED` | **Dev:** Day 1 *(parallel w/ `CLAUDE/TASK-005`)* · **Int:** Approved `v1.0.0` keys · **Deploy:** `Reserved VM` credits |
| [`TASK-002`](./TASK-002.md) | `Reserved VM` Publishing, DB Migration Parity, CSRF/Cookie/SSE Live Integration Test | CRITICAL | `BLOCKED` | **Dev:** `REPLIT/TASK-001` + `CLAUDE/TASK-005` + `CLAUDE/TASK-008` |
| [`TASK-003`](./TASK-003.md) | Visual Refinement, Bilingual EN/AR Mobile UI Polish & Independent UX Review | HIGH | `BLOCKED` | **Dev:** `CLAUDE/TASK-006` + `CLAUDE/TASK-008` + `REPLIT/TASK-002` |
| [`TASK-004`](./TASK-004.md) | Post-User-Testing UI/Copy Polish & Day-12 Feature-Freeze Production Deployment | HIGH | `BACKLOG` | **Dev:** Days 9–10 User Testing + `CLAUDE/TASK-009` |

## Sync & Collaboration Rules
- **How Claude's changes reach Replit:** Merged to GitHub `main` → Replit pulls via **Tools → Git**.
- **How Replit's changes return to GitHub:** Committed to **`replit/task-xxx-description`** → pushed → Antigravity review & merge to `main`.
- **Parallel Day 1:** `REPLIT/TASK-001` runs **in parallel** with Claude's local `CLAUDE/TASK-005` development—Replit never blocks Claude's local coding, and Replit never silently overwrites Claude's approved code.
- **Deploy Safety:** Publish exclusively on **`Reserved VM` (`0.5 vCPU / 2 GiB`, ~$15/mo)** for integration/demos; keep Deployment Secrets separate from Dev Secrets; never enable global Replit Password Protection that blocks `POST /api/v1/telemetry`.

## Standardized 9-Field Handover Protocol
Every task submitted for `REVIEW` must report all 9 fields in Section 9 (see [`AI TASKS/README.md`](../README.md) §8). **Never claim a test passed if not executed; never claim deployment/hardware succeeded without verification.** Leave Section 10 blank for Antigravity.

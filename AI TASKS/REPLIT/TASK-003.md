# TASK-003 — Visual Refinement, Bilingual EN/AR Mobile UI Polish & Independent UX Review

**Task ID:** `REPLIT/TASK-003`  
**Owner:** Replit  
**Supporting Agent:** Claude *(Functional/Hook Fixes if Needed)*  
**Priority:** HIGH  
**Status:** BLOCKED  
**Created:** `2026-12-26`  
**Contract Version:** Target Baseline `v1.0.0` — **DRAFT (uses approved contract version)**  
**Dependencies:**  
- **Development:** `CLAUDE/TASK-006` (`COMPLETED`) + `CLAUDE/TASK-008` (`COMPLETED`) + `REPLIT/TASK-002` (`COMPLETED`)  
- **Integration:** Live preview & physical smartphone viewport check (`375×812`)  
- **Deployment:** Merged into `main` ahead of Days 9–10 real-user testing (`docs/08`)  
**Expected Deliverables:** Visually polished Manager Dashboard & Driver Mobile PWA (`/driver`) on branch `replit/task-003-ui-polish`, verified EN/AR RTL layout & 375 px mobile ergonomics, and an independent UX critique of Claude's UI  
**Final Reviewer:** Antigravity  

---

## 1. Objective
Use Replit's live visual preview and mobile testing workflow to elevate the **visual clarity, contrast, Arabic/English RTL polish, and 30-second judge/driver comprehension** of Claude's frontend (`CLAUDE/TASK-008`) **without changing API contracts, hooks, or business logic**, plus deliver an independent UX review.

## 2. Background
This is where Replit shines: fast visual iteration against the real live preview on desktop projector (`1440×900`) and real phones (`375×812`) right before Days 9–10 real-user testing (`docs/08`).

## 3. Scope
- Refine visual hierarchy, spacing, typography, dark/light outdoor contrast, and color-coded waste-stream badges (`ORGANIC`, `CARDBOARD`, `PLASTIC_METAL`, `GENERAL`).
- Make provenance badges (`LIVE HARDWARE`, `SIMULATED`, `REPLAY DEMO`, `DELAYED`, `OFFLINE`) unmistakable from across a hackathon pitch table.
- Polish **Arabic + English labels & RTL alignment** on `/driver` stop cards (≥48 px tap targets, crisp numeric display next to Arabic text).
- Refine **Fixed vs. Optimized** map legend, `solver_source` badge, and *"Modeled Amman Road-Network Estimate"* disclaimer so judges instantly understand the comparison.
- Write a concise **independent UX critique** inside Section 9 flagging any functional confusion for Claude (`CLAUDE/TASK-009`) or Antigravity.

## 4. Requirements
- Presentation/CSS/layout changes only on branch `replit/task-003-ui-polish`.
- Preserve all data hooks, `HttpOnly` cookie SSE logic, RBAC guards, and API endpoints untouched.
- Zero horizontal scroll on `375×812` mobile viewport.

## 5. Constraints
- **DO NOT START** while `BLOCKED`.
- Never silently rewrite Claude's `hooks/`, routing math, or backend files.
- Never hide/soften the `SIMULATED` or `Modeled Estimate` disclosures to make the UI look "cooler."

## 6. Execution Guidance
Test both bright-room projector readability (`1440×900`) and one-handed thumb reach (`375×812`) inside Replit's live preview and on at least one physical smartphone.

## 7. Acceptance Criteria

### Must-Pass Requirements
1. Zero horizontal overflow on `375×812` (mobile) and clean hierarchy on `1440×900` (projector).
2. All `/driver` primary action buttons ≥48 px height with readable EN/AR RTL text.
3. Provenance badges and *"Modeled Estimate"* disclaimers remain unmistakably visible.
4. Zero regressions to `CLAUDE/TASK-008` build, SSE stream, or RBAC behavior.

### Graceful-Degradation Requirements
1. Degraded tile-blocked view and `OFFLINE` `BIN-01` state remain visually clean, legible, and calm (no overlapping broken widgets).

### Optional Enhancements
1. Subtle pulse animation on `LIVE HARDWARE` dot only (respect `prefers-reduced-motion`).

## 8. Testing and Verification
- Confirm clean build and verify live preview at `375×812`, `768×1024`, and `1440×900`.
- Verify EN/AR labels and verify `LIVE HARDWARE`/`SIMULATED`/`OFFLINE` badges visually.
- Attach actual verification notes (and screenshot paths if captured) in Section 9.

## 9. Handover
*(Report all 9 fields before setting status to `REVIEW`. Never claim a test passed if not executed; never claim real-user testing was performed during polish.)*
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

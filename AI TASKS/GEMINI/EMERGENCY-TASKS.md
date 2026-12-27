# GEMINI — Emergency Escalation Log & Playbook (Workflow V2)

**Policy:** Emergency use only (≤10% total delegated work; 0% routine). No tasks are currently active.  
**Escalation Authority:** Antigravity only.  
**Last Updated:** `2026-12-26`

---

## 1. Active Emergency Tasks

*None.* All planned work is covered by Antigravity, Claude (`TASK-001`–`009`), and Replit (`TASK-001`–`004`).

---

## 2. Pre-Approved Emergency Trigger Scenarios (Contingency Only)

When activated, Antigravity creates `GEMINI/EMERGENCY-00X.md` using the 10-section task standard (3-tier Acceptance Criteria + 9-field Handover Protocol):

| Trigger Code | Scenario | Bounded Emergency Scope for Gemini |
| :--- | :--- | :--- |
| `EMG-QUOTA-CLAUDE` | Claude reaches quota limit while a critical spec or core build (`CLAUDE/TASK-001`–`008`) is mid-flight | Complete remaining bounded module strictly adhering to `v1.0.0` contract and `docs/01`–`09`. |
| `EMG-QUOTA-REPLIT` | Replit Agent stalls or hits credit cap during integration, UI polish, or deployment (`REPLIT/TASK-001`–`004`) | Generate targeted env/UI patch modules or deployment checklists for Antigravity review. |
| `EMG-SECOND-OPINION` | Disagreement or subtle bug in waste segregation, cookie SSE auth, ROI JOD/CO₂ math, or ESP32 crash | Independent root-cause audit and minimal verified fix proposal. |
| `EMG-DEMO-RECOVERY` | Day 12–13 critical demo blocker (e.g., venue hotspot failure or sensor anomaly misfire) | Rapid diagnostic review and fallback verification. |

---

## 3. Escalation History Log

| Emergency ID | Date | Trigger Code | Original Owner | Summary | Status | Antigravity Sign-Off |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| *(None yet)* | — | — | — | — | — | — |

---

## 4. Standardized Handover Checklist (Required on Any Escalation)
1. Task ID & final status · 2. Exact files created/modified/deleted · 3. GitHub branch & commit hash · 4. Spec/contract version used · 5. Tests executed & actual results · 6. Acceptance criteria passed/failed (*Must-Pass / Graceful-Degradation / Optional*) · 7. Known limitations & unresolved issues · 8. External dependencies & config required · 9. Remaining work & recommended next task.
*(Never claim a test passed if not executed; never claim hardware was tested if only simulated data was used.)*

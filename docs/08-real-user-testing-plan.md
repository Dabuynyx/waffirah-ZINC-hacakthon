# 08 — Real-User Testing Plan (≥10 Participants)

> **Status:** Mandatory Hackathon QA Protocol (Execution Window: Days 9–12 of the 14-Day Build).  
> **Integrity Rule:** Developer testing is **not** a substitute for real-user testing. Do not fabricate participants, timings, or survey scores.

---

## 1. Objective & Scope

Validate on **real participants' own smartphones** (Android & iOS, over mobile data or Wi-Fi) that both primary user groups—**Facility/Operations Managers** and **Collection Drivers / Cleaning Staff**—can understand WAFFIRHA within **30 seconds** and complete core workflows without assistance.

---

## 2. Recruitment Plan (Target: 10–14 Real Participants)

| Participant Group | Target Count | Where to Recruit in Amman (Zero Budget) | Primary Role Tested |
| :--- | :---: | :--- | :--- |
| **Facility / Operations Managers** | 3–4 | King Hussein Business Park / ZINC office admins, mall/building supervisors, coworking space leads | Manager Dashboard |
| **Café / Restaurant Managers** | 2–3 | Local cafés/restaurants near Dabouq, Sweifieh, Abdali, or University St | Manager Dashboard |
| **Campus Cleaning / Maintenance Staff** | 2–3 | University campus / office building cleaning supervisors | Driver / Collector Mobile PWA |
| **Waste Collection / Delivery Drivers** | 2–3 | Local commercial pickup/delivery drivers or private contractor staff | Driver / Collector Mobile PWA |
| **Total** | **10–13** | *Minimum 10 completed sessions required* | Balanced 50/50 split |

### Handling Participants Without Access to the Physical Prototype
- **In-person at ZINC / KHBP (3–4 participants):** Test with the live physical `BIN-01` prototype beside them (drop box → watch phone update).
- **Field / Remote on Participant's Phone (6–9 participants):** Open the published Replit URL (`https://<app>.replit.app` or `/driver`) on their phone. Use the clearly labeled **Interactive Demo Network** (`BIN-02..18` simulated + optional live feed from `BIN-01` if running at base) and disclose upfront which bins are simulated vs. live hardware.

---

## 3. Core Mobile Testing Scenarios (8 Tasks)

### Track A — Manager Dashboard (Tasks M1–M4)
- **M1 (30-Second Comprehension):** Open the home dashboard on mobile. Without tapping anything yet, explain in your own words: *What does this app do, which bin is real hardware, and which bins need pickup right now?*
- **M2 (Waste-Stream Filtering):** Filter the map/list to show **only `CARDBOARD` containers**, then identify which cardboard bins are triggered for collection vs. skipped.
- **M3 (Overflow / Anomaly Alert Response):** Locate an active **Alert** (e.g., overflow risk or sensor obstruction), explain what it means, and identify what action should be taken.
- **M4 (Operational Savings Inspection):** Open the **Fixed vs. Optimized Route Comparison** and read the modeled distance saved, diesel saved (L), and cost saved (JOD). Ask: *Do you understand these are modeled estimates?*

### Track B — Driver / Collector Mobile PWA (Tasks D1–D4)
- **D1 (30-Second Comprehension):** Open `/driver` on mobile and select your assigned vehicle (e.g., *Recycling Van*). Identify your **next collection stop**.
- **D2 (Understanding Container Status):** For Stop #1, state the **waste category**, **fill level / weight**, and **why** it is on your route.
- **D3 (Navigation Launch):** Tap **"Navigate"** to verify it opens Google Maps / Waze with the right Amman destination.
- **D4 (Pickup Confirmation & Exception):** Tap **"Confirm Pickup"** on Stop #1 and verify it advances to Stop #2. Then locate how to report a **Missed / Blocked Pickup** (e.g., locked gate or blocked access).

---

## 4. Usability Evaluation Metrics & Pass Thresholds

| Metric | Target Benchmark | How Measured |
| :--- | :---: | :--- |
| **30-Second Comprehension Rate** | ≥ 80% (≥ 8/10) | Participant accurately describes core purpose & status within 30 s |
| **Task Completion Rate (Unassisted)** | ≥ 85% across all 8 tasks | Binary pass / pass-with-hint / fail per task |
| **Time to Complete Core Task** | ≤ 20 s for D1/D4; ≤ 45 s for M2/M4 | Stopwatch from prompt end to task completion |
| **Navigation / Tap Errors** | ≤ 1 wrong tap per task | Observer tallies wrong screens/buttons tapped |
| **Label Clarity (Arabic / English)** | Zero critical misinterpretations | Note any jargon (e.g., `CVRP`, `ToF`, `SSE`) that confuses users |
| **User Confidence Score (1–5)** | ≥ 4.0 / 5.0 average | Post-test 1–5 rating: *"How confident would you feel using this on shift?"* |

---

## 5. Execution Schedule (Integrated into 14-Day Plan)

- **Day 8 (Prep):** Finalize mobile URLs, print/load bilingual test script & Google Form / sheet, run 1 internal dry run.
- **Days 9–10 (Wave 1 — 6–7 Participants):** Run 10–15 minute individual phone sessions. Log every friction point immediately.
- **Day 11 (Triage & Fix):** Prioritize all `P0` (blocker) and `P1` (major confusion) usability bugs; ship UI/copy fixes.
- **Day 12 (Wave 2 — 4–5 New Participants + Retest):** Verify fixes with fresh participants and confirm ≥10 total completed real-user tests before **Feature Freeze**.

---

## 6. Participant Script & Observation Templates

### Facilitator Script (Read Aloud — 60 Seconds)
> *"We are testing the app, not you. There are no wrong answers—if something is confusing, that is our design flaw, not your mistake. Please think aloud as you tap through the screen on your phone. Note that 17 of the 18 bins shown are simulated for testing, and 1 is connected to a physical sensor."*

### Observation & Results Log Template (Copy to Spreadsheet)

| Participant ID | Role | Device / OS | 30s Grasp (Y/N) | Task ID | Completed (Y/Hint/N) | Time (s) | Wrong Taps | Confusing Labels / Friction Notes | Confidence (1–5) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :---: |
| `P-01` | Café Manager | iPhone / Safari | | M1–M4 | | | | | |
| `P-02` | Driver | Android / Chrome | | D1–D4 | | | | | |

### Post-Test Feedback Form (5 Short Questions)
1. What was the **most useful** thing you saw?
2. What was the **most confusing** button, label, or number?
3. Would you trust this route list on a real shift in Amman? Why or why not?
4. Is there any information missing that you need before visiting a bin?
5. Overall confidence score (**1 = Lost** to **5 = Ready to use today**).

### Issue Prioritization Rubric
- **`P0 — Blocker`:** User cannot complete core task (e.g., cannot find Confirm Pickup, map unusable on small Android screen). **Fix immediately on Day 11.**
- **`P1 — High Friction`:** User completes task only after hint or >2 wrong taps (e.g., unclear `SIMULATED` vs `LIVE` badge, English-only jargon for Arabic-first drivers). **Fix on Day 11.**
- **`P2 — Polish`:** Minor visual alignment or wording tweak. **Fix if time permits before Day 12 freeze.**
- **`P3 — Defer`:** Feature request outside hackathon scope. **Log for post-hackathon backlog.**

<div align="center">

<img src="./docs/images/logo.svg" alt="WAFFIRHA logo" width="112"/>

# وفّرها · WAFFIRHA

### *Smarter Waste. Less Wasteful Collection.*

**Smart trash-can monitoring and targeted garbage-truck routing across Jordan — instead of trucks visiting every trash can on fixed routes, they go only to the targeted cans that actually need pickup.**

[![Hackathon](https://img.shields.io/badge/ZINC_%C3%97_Replit-Jordan_Hackathon-0a4a36?style=for-the-badge&labelColor=06281e)](./docs/06-demo-playbook-and-14-day-roadmap.md)
[![Phase](https://img.shields.io/badge/Phase-Research_%26_Discovery_Only-0f6b4e?style=for-the-badge&labelColor=06281e)](#scope-notice)
[![Build Window](https://img.shields.io/badge/Build_Window-14_Days-15803d?style=for-the-badge&labelColor=06281e)](./docs/06-demo-playbook-and-14-day-roadmap.md)
[![Market](https://img.shields.io/badge/Market-Jordan_(Amman)-059669?style=for-the-badge&labelColor=06281e)](./docs/05-jordan-market-and-roi-model.md)

[![MCU](https://img.shields.io/badge/MCU-ESP32_DevKit_(38--pin)-0a4a36?style=for-the-badge&labelColor=06281e&logo=espressif&logoColor=white)](./docs/02-hardware-and-sensor-selection.md)
[![Fill Sensor](https://img.shields.io/badge/Fill_Sensor-VL53L0X_ToF_(I2C)-0f6b4e?style=for-the-badge&labelColor=06281e)](./docs/02-hardware-and-sensor-selection.md)
[![Weight Sensor](https://img.shields.io/badge/Weight-5kg_Load_Cell_%2B_HX711-15803d?style=for-the-badge&labelColor=06281e)](./docs/02-hardware-and-sensor-selection.md)
[![Prototype BOM](https://img.shields.io/badge/Demo_BOM-~22--31_JOD-059669?style=for-the-badge&labelColor=06281e)](./docs/02-hardware-and-sensor-selection.md)
[![Production BOM](https://img.shields.io/badge/Outdoor_Pilot_BOM-~38--68_JOD-0d9488?style=for-the-badge&labelColor=06281e)](./docs/02-hardware-and-sensor-selection.md)

[![Hosting](https://img.shields.io/badge/Replit-Reserved_VM_(Always--On)-0a4a36?style=for-the-badge&labelColor=06281e&logo=replit&logoColor=white)](./docs/01-replit-platform-analysis.md)
[![Database](https://img.shields.io/badge/Database-Replit_PostgreSQL-0f6b4e?style=for-the-badge&labelColor=06281e&logo=postgresql&logoColor=white)](./docs/03-system-architecture-and-iot-protocol.md)
[![Realtime](https://img.shields.io/badge/Live_Stream-SSE_%2B_5s_Poll_Fallback-15803d?style=for-the-badge&labelColor=06281e)](./docs/01-replit-platform-analysis.md)
[![Routing](https://img.shields.io/badge/Routing-ORS_VROOM_(CVRP--S)-059669?style=for-the-badge&labelColor=06281e)](./docs/04-routing-mapping-and-intelligence.md)
[![Maps](https://img.shields.io/badge/Maps-Leaflet_%2B_OpenStreetMap-0d9488?style=for-the-badge&labelColor=06281e&logo=leaflet&logoColor=white)](./docs/04-routing-mapping-and-intelligence.md)

[![Diesel](https://img.shields.io/badge/Jordan_Diesel-0.900_JOD%2FL_(Late_2026)-0a4a36?style=for-the-badge&labelColor=06281e)](./docs/05-jordan-market-and-roi-model.md)
[![CO2 Factor](https://img.shields.io/badge/CO2_Factor-2.68_kg_CO2e%2FL-0f6b4e?style=for-the-badge&labelColor=06281e)](./docs/05-jordan-market-and-roi-model.md)
[![Legislation](https://img.shields.io/badge/Jordan_Law-Framework_Law_16%2F2020-15803d?style=for-the-badge&labelColor=06281e)](./docs/05-jordan-market-and-roi-model.md)
[![Demo Network](https://img.shields.io/badge/Demo_Network-18_Amman_Bins_(1_Live)-059669?style=for-the-badge&labelColor=06281e)](./docs/06-demo-playbook-and-14-day-roadmap.md)

[30s TL;DR](#30-second-tldr) · [Engineering Verdicts](#engineering-verdicts) · [Why It Matters](#why-it-matters) · [System Flow](#system-flow) · [Key Numbers](#key-numbers-at-a-glance) · [Research Dossier](#research-dossier)

</div>

---

## 30-second TL;DR

| Question | Answer |
| :--- | :--- |
| **What is it?** | **وفّرها (WAFFIRHA)** puts low-cost retrofit sensors on **trash cans across Jordan** to measure **fill level + weight**—so instead of garbage trucks stopping at tons of empty or half-full trash cans, they go **only to targeted trash cans that actually need pickup**, grouped by waste stream over real Jordanian roads. |
| **Who is it for?** | Operators managing **trash cans across Jordan**: **commercial facilities, malls, universities, and business parks** (e.g., KHBP/ZINC, UJ, Abdali, Taj Mall) and **private waste & recycling contractors** enabled by **Jordan Law No. 16 of 2020** (Phase 1 beachhead), plus **municipalities & street trash-can fleets** (Phase 2). |
| **What is different?** | Dual-sensor **volume + mass** intelligence separates bulky lightweight waste (cardboard/plastic) from dense heavy waste (wet organics), paired with real multi-waste **CVRP-S routing** (OpenRouteService VROOM + cached Amman matrix fallback) and strict `LIVE HARDWARE` vs. `SIMULATED` provenance. |
| **What happens on demo day?** | A judge drops an empty cardboard box (volume trigger) and a 2 L water bottle (weight trigger) into physical `BIN-01` (`ESP32` + `VL53L0X` + `5 kg Load Cell/HX711`). Within 3–8 seconds, Replit's `Reserved VM` updates the live map via SSE, recalculates the Amman route, and updates modeled JOD/CO₂ savings. |
| **How is it proven?** | Every hardware, cloud, and market assumption was audited before Day 1 against Replit docs, Amman retail listings (MikroElectron, Waslleh, Abela), late-2026 MEMR diesel (`0.900 JOD/L`), IPCC/EPA factors (`2.68 kg CO₂e/L`), and GAM/EDAMA data. No savings are claimed as measured until a 30-day shadow pilot. |
| **Where does AI fit?** | Deterministic Operations Research (`VROOM`) handles routing and exact formulas handle JOD/CO₂ math. Lightweight **weighted linear regression** forecasts `ETA_full` overflow times and physics rules catch dusty/blocked lenses—zero forced LLM math or AI-washing. |
| **Why does it save money?** | Fixed schedules send trucks to bins that are often only 24–45% full—burning **0.900 JOD/L** diesel (`60–85 L/100 km` for heavy compactors), wasting hydraulic idle fuel, and paying driver hours on empty stops. WAFFIRHA skips half-empty bins, cuts emergency overflow trips, and keeps waste streams uncontaminated so recyclables keep their resale value (*modeled 20–40% savings on dispersed, variable-fill routes—not daily-full residential streets*). See [Jordan Market & ROI Model](./docs/05-jordan-market-and-roi-model.md). |
| **How does it make money?** | Low-cost retrofit hardware (~**38–68 JOD/unit** at 100+ outdoor pilot scale, 8–30× cheaper than imported 500–2,000+ JOD smart dumpsters) plus recurring SaaS/connectivity per container—targeting 20–40% collection cost reduction on dispersed, variable-fill commercial routes. See [Jordan Market & ROI Model](./docs/05-jordan-market-and-roi-model.md). |
| **Where can I read the details?** | This repository is **pre-hackathon research only** (zero code or firmware yet) for our 14-day **ZINC × Replit Hackathon** build. Start with [Hardware Selection](./docs/02-hardware-and-sensor-selection.md), [Replit Analysis](./docs/01-replit-platform-analysis.md), or the [14-Day Roadmap](./docs/06-demo-playbook-and-14-day-roadmap.md). |

---

## Scope Notice

> [!IMPORTANT]
> **Pre-Hackathon Preparation Only.** This repository contains **zero production code, zero firmware, zero installed dependencies, and no locked-in application scaffold**. Every decision below is grounded in primary Replit documentation, Amman retail component listings, hardware electrical constraints, routing API limits, and verified Jordan waste & fuel data (December 2026) so the team enters Day 1 ready to build cleanly within 14 days.

---

## Why It Matters

Waste collection fleets in Jordan typically run **fixed schedules and static routes**—sending trucks to empty or half-full containers while others overflow. **WAFFIRHA (وفّرها)** pairs low-cost retrofit sensors (measuring **volume + mass** where appropriate) with a centralized web platform and mobile driver PWA to replace blind schedules with demand-driven, multi-stream collection.

| For | The problem today | What changes with WAFFIRHA |
| :--- | :--- | :--- |
| **Commercial facilities, malls & campuses** | 30–40% of Amman's waste is commercial, yet formal recycling sits at only 7–10%; bins overflow unpredictably on peak days | **Multi-stream visibility & volume-vs-mass intelligence.** Bulky cardboard triggers volume pickup; dense wet organics trigger weight/hygiene pickup |
| **Private waste & recycling contractors** | Fixed loops burn 0.900 JOD/L diesel visiting containers that are often only 24–45% full | **Dynamic CVRP-S routing.** Only eligible bins are dispatched, partitioned by compatible waste streams over real Amman roads |
| **Collection drivers** | Paper lists, guesswork, and wasted stops in Amman traffic | **One-handed mobile PWA.** Ordered stop checklist, Google Maps / Waze deep links, and one-tap pickup confirmation |
| **Judges & pilot stakeholders** | Smart-waste demos often fake live hardware or quote inflated savings | **Strict data provenance.** `LIVE HARDWARE` (`BIN-01`) is never mixed with `SIMULATED` bins, and every JOD/CO₂ figure is labeled as a transparent modeled estimate |

**What makes this technical plan stand out**

- **Challenged every weak assumption before Day 1.** Replaced `ESP8266` with `ESP32` (same Amman price, eliminates BearSSL TLS RAM crashes) and audited the `15–17 JOD` retrofit claim honestly against outdoor IP67/LPWAN reality.
- **Zero single points of failure on demo day.** Replit `Reserved VM` prevents cold-start timeouts, a dedicated `2.4 GHz` hotspot bypasses venue Wi-Fi captive portals, and a pre-cached 20×20 Amman road matrix + local 2-Opt solver backs up OpenRouteService VROOM.
- **No AI-washing.** Deterministic OR (`VROOM`) and exact formulas handle routing and ROI; lightweight linear regression handles `ETA_full` overflow forecasting; physics rules catch dusty/blocked sensor lenses.

---

## System Flow

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'fontFamily': 'Inter, Segoe UI, sans-serif', 'primaryColor': '#f0fdf7', 'primaryBorderColor': '#0f6b4e', 'primaryTextColor': '#06281e', 'secondaryColor': '#ecfdf5', 'tertiaryColor': '#f8fafc', 'lineColor': '#0f6b4e', 'edgeLabelBackground': '#ffffff'}}}%%
flowchart LR
    HW(["ESP32 + VL53L0X + HX711<br/>BIN-01 Live Hardware"]):::hw
    SIM(["Virtual Fleet Simulator<br/>BIN-02 .. BIN-18"]):::sim
    API["Replit Reserved VM<br/>POST /api/v1/telemetry<br/>+ PostgreSQL"]:::core
    OPT["ORS VROOM (CVRP-S)<br/>+ Cached 2-Opt Fallback"]:::core
    UI["Manager Dashboard<br/>& Driver Mobile PWA<br/>(SSE + 5s Poll)"]:::client

    HW -->|"HTTPS + X-Device-Key"| API
    SIM -->|"Tagged SIMULATED"| API
    API <--> OPT
    API -->|"Live Events"| UI

    classDef hw fill:#0f6b4e,stroke:#06281e,color:#ffffff
    classDef sim fill:#0d9488,stroke:#06281e,color:#ffffff
    classDef core fill:#f0fdf7,stroke:#0f6b4e,color:#06281e
    classDef client fill:#ecfdf5,stroke:#0a4a36,color:#06281e
```

---

## Engineering Verdicts

| Brief Assumption | Independent Research Verdict | Primary Evidence & Reason |
| :--- | :--- | :--- |
| **Microcontroller: `ESP8266`** | **Switch to `ESP32 DevKit (38-pin)`** | Virtually the same Amman retail price (3.50–5.00 JOD vs. 3.00–5.50 JOD). Eliminates ESP8266's ~28 KB BearSSL TLS RAM cliff on a ~35–45 KB free heap and GPIO boot-strapping traps. |
| **Retrofit Cost: `15–17 JOD / container`** | **Unrealistic for outdoor production** | Tabletop demo BOM is **~22.00–31.00 JOD** (electronics alone **~17.00–22.00 JOD**). Outdoor pilot BOM (IP67, sealed sensor, NB-IoT/LoRaWAN, battery) is **~38–68 JOD/unit at 100+ scale**—still 8–30× cheaper than imported 500–2,000+ JOD smart dumpsters. |
| **Replit Hosting: Default `Autoscale`** | **Use `Reserved VM` (~$15/mo) for integration & demos** | Autoscale scales to zero after ~15 min idle, triggering ESP HTTPS cold-start timeouts and dropping persistent SSE streams. |
| **Sensor Combination** | **`ESP32 + VL53L0X (GY-VL53L0XV2) + 5kg Load Cell & HX711`** | Proves multi-waste volume-vs-mass differentiation with clean 3.3 V wiring and narrow optical beam. Keep `HC-SR04` + 1kΩ/2kΩ divider as a ~2 JOD spare; **reject `KY-008`** laser tripwire. |
| **Routing Engine** | **`OpenRouteService VROOM` + cached matrix fallback** | Free hosted tier covers **50 jobs / 3 vehicles** with native multi-dimensional capacity and waste-stream skills—ideal for an 18-bin, 2–3 vehicle Amman demo. |
| **Savings & Market: `20–40%` municipal** | **Conditional savings; commercial beachhead first** | 20–40% holds for **dispersed, variable-fill bins** (commercial, recycling, campuses, malls)—*not* dense daily-full residential streets. Enabled by **Jordan Law No. 16 of 2020**. |

---

## Key Numbers at a Glance

| Metric | Value | Classification |
| :--- | :--- | :--- |
| Al-Ghabawi Landfill daily intake | 3,200–4,000 tons/day (~40 km east of Amman) | **Verified** (GAM / EcoMENA / GIHUB) |
| Commercial share of Amman waste | 30–40% | **Verified** (GAM / EDAMA) |
| Amman formal recycling rate | 7–10% | **Verified** (EDAMA / USAID) |
| Jordan retail diesel price (Oct–Dec 2026) | **0.900 JOD / L** | **Verified** (MEMR / GlobalPetrolPrices) |
| Diesel combustion factor (Scope 1 TTW) | **2.68 kg CO₂e / L** | **Verified** (IPCC / EPA / GLEC) |
| Replit Reserved VM (`0.5 vCPU / 2 GiB`) | ~$15 / month (~$0.0208 / hr) | **Verified** (Replit Docs) |
| Replit Production PostgreSQL | $0.16 / compute hr + $0.35 / GiB-month | **Verified** (Replit Docs) |
| Tabletop demo BOM (ESP32 + VL53L0X + 5kg/HX711 + bin/mounts) | ~22.00–31.00 JOD | **Estimate** (Amman retail ranges) |
| Production outdoor retrofit BOM (100+ unit scale) | ~38–68 JOD / unit (excl. load cell) | **Estimate** (Engineering BOM) |
| Expected collection fuel/cost reduction | 20–40% (commercial, variable-fill only) | **Modeled / Benchmark** (Sensoneo, Enevo) |

---

## Research Dossier

| # | Document | What It Covers |
| :---: | :--- | :--- |
| **01** | [Replit Platform Analysis](./docs/01-replit-platform-analysis.md) | `Autoscale` vs. `Reserved VM`, PostgreSQL Dev/Prod split, Agent guardrails, SSE vs. WebSockets, TLS/custom domains, secrets, concurrency, and 14-day budget. |
| **02** | [Hardware & Sensor Selection](./docs/02-hardware-and-sensor-selection.md) | All 12 hardware deliverables: 6-sensor matrix, overlap & fusion logic, `ESP32` vs. `ESP8266`, Amman shopping list (JOD), pinout & wiring diagram, calibration protocol, and local backups. |
| **03** | [System Architecture & IoT Protocol](./docs/03-system-architecture-and-iot-protocol.md) | End-to-end architecture, stack comparison (not prematurely locked), upgraded `POST /api/v1/telemetry` contract, PostgreSQL ER diagram, hardware-vs-simulation isolation, and Driver PWA. |
| **04** | [Routing, Mapping & Intelligence](./docs/04-routing-mapping-and-intelligence.md) | `CVRP-S` formulation, ORS VROOM vs. OSRM/Mapbox/Google, cached-matrix offline fallback, honest fixed-vs-optimized comparison, and anti-AI-washing assessment. |
| **05** | [Jordan Market & ROI Model](./docs/05-jordan-market-and-roi-model.md) | GAM & Al-Ghabawi verified stats, Law No. 16 of 2020, late-2026 MEMR diesel (`0.900 JOD/L`), `2.68 kg CO₂e/L`, explicit formulas, audit of 20–40% claim, worked pilot example, and adoption barriers. |
| **06** | [Demo Playbook & 14-Day Roadmap](./docs/06-demo-playbook-and-14-day-roadmap.md) | 7-step failure-mode matrix, 18-container Amman demo network, MoSCoW prioritization, 6-point Demo Validation Checklist, balanced 14-day dev/testing roadmap, and Readiness Assessment. |
| **07** | [Source & Verification Register](./docs/07-references-and-verification-log.md) | Direct-URL primary source register (accessed `2026-12-26`), technical review of open-source GitHub repos, claim taxonomy, and unverified assumptions log. |
| **08** | [Real-User Testing Plan (≥10 Users)](./docs/08-real-user-testing-plan.md) | Mandatory mobile usability testing protocol: recruiting ≥10 real managers/cleaning staff/drivers, 8 scenarios, 30s comprehension metrics, scripts, templates, and retest loop. |
| **09** | [Security, Privacy & Operational Reliability](./docs/09-security-and-reliability.md) | Project-specific threat model, RBAC matrix (`VIEWER`/`DRIVER`/`ADMIN`/`DEVICE`), replay protection, restart/recovery behavior, and location/user privacy. |
| **—** | [Multi-Agent Engineering Tasks (`AI TASKS/`)](./AI%20TASKS/README.md) | Workflow V2 control hub (**Antigravity** lead, **Claude** primary builder, **Replit** environment/integration/polish, **Gemini** ≤10% emergency backup) with 13 formal 10-section task specs, MCP integration findings, and dependency tracking. |
